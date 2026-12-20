/* LUCAS DRIVE — núcleo del protocolo de comandos de Tesla (vehicle-command)
   Implementa: llaves ECDH P-256, handshake de sesión, firma AES-GCM (Bluetooth),
   HMAC (internet, dominio VCSEC) y AES-GCM separado (internet, infotainment),
   y descifrado/validación de respuestas. Basado en pkg/protocol/protocol.md de teslamotors/vehicle-command. */
(function (G) {
  'use strict';
  const subtle = (G.crypto || require('crypto').webcrypto).subtle;
  const cryptoObj = G.crypto || require('crypto').webcrypto;
  let protobuf = G.protobuf;
  let ROOT = null;

  const DOMAIN = { VCSEC: 2, INFOTAINMENT: 3 };
  const SIG = { HMAC: 6, GCM: 5, HMAC_P: 8, GCM_RESP: 9, DETACHED: 10 };
  const TAG = { SIGTYPE: 0, DOMAIN: 1, PERSO: 2, EPOCH: 3, EXPIRES: 4, COUNTER: 5, CHALLENGE: 6, FLAGS: 7, REQHASH: 8, FAULT: 9, PREFIX: 10 };
  const FLAG_ENCRYPT_RESPONSE = 2;
  const EXPIRES_IN = 5; // segundos, igual que el SDK oficial

  const FAULTS = {
    1: 'El coche está ocupado, prueba otra vez', 2: 'El coche no respondió a tiempo', 3: 'El coche no reconoce esta llave (¿está emparejada?)',
    4: 'Esta llave está desactivada en el coche', 5: 'Firma incorrecta', 6: 'Contador repetido', 7: 'Esta llave no tiene permiso para esto',
    8: 'Sistema del coche no reconocido', 9: 'Orden no reconocida', 10: 'No se pudo leer la orden', 11: 'Error interno del coche (¿está arrancando?)',
    12: 'Orden enviada a otro VIN', 13: 'Parámetro incorrecto', 14: 'El llavero del coche está lleno: borra una llave', 15: 'Sesión caducada',
    16: 'IV incorrecto', 17: 'La orden caducó', 18: 'Coche sin VIN', 19: 'Error interno', 20: 'Caducidad demasiado larga'
  };
  const RESYNC = new Set([5, 6, 15, 17]);

  // ---------- utilidades ----------
  const enc = new TextEncoder();
  const concat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0); const o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  const u32 = (v) => new Uint8Array([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
  const rnd = (n) => cryptoObj.getRandomValues(new Uint8Array(n));
  const hex = (b) => Array.from(b || [], x => x.toString(16).padStart(2, '0')).join('');
  const unhex = (h) => new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16)));
  const b64 = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const eq = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
  const bytes = (x) => x instanceof Uint8Array ? x : new Uint8Array(x || []);

  async function sha1(b) { return new Uint8Array(await subtle.digest('SHA-1', b)); }
  async function sha256(b) { return new Uint8Array(await subtle.digest('SHA-256', b)); }
  async function hmac(keyRaw, data) {
    const k = await subtle.importKey('raw', keyRaw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await subtle.sign('HMAC', k, data));
  }

  // Metadatos TLV ordenados por etiqueta + 0xFF
  class Meta {
    constructor() { this.parts = []; this.last = -1; }
    add(tag, value) {
      if (value == null) return this;
      if (tag < this.last) throw new Error('metadatos fuera de orden');
      value = bytes(value); if (value.length > 255) throw new Error('metadato demasiado largo');
      this.last = tag; this.parts.push(new Uint8Array([tag, value.length]), value); return this;
    }
    addU32(tag, v) { return this.add(tag, u32(v)); }
    bytes(tail) { return concat(...this.parts, new Uint8Array([255]), tail || new Uint8Array(0)); }
  }

  // ---------- protobuf ----------
  function init(json) {
    if (!protobuf) protobuf = require('protobufjs/light');
    ROOT = protobuf.Root.fromJSON(json);
    T.RM = ROOT.lookupType('UniversalMessage.RoutableMessage');
    T.SI = ROOT.lookupType('Signatures.SessionInfo');
    T.UM = ROOT.lookupType('VCSEC.UnsignedMessage');
    T.TO = ROOT.lookupType('VCSEC.ToVCSECMessage');
    T.FROM = ROOT.lookupType('VCSEC.FromVCSECMessage');
    T.ACT = ROOT.lookupType('CarServer.Action');
    T.RESP = ROOT.lookupType('CarServer.Response');
  }
  const T = {};
  const encode = (type, obj) => type.encode(type.fromObject(obj)).finish();

  // ---------- llaves ----------
  async function generateKey() {
    return subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  }
  async function exportKeyJwk(pair) { return { priv: await subtle.exportKey('jwk', pair.privateKey), pub: hex(await publicRaw(pair)) }; }
  async function importKeyJwk(o) {
    const privateKey = await subtle.importKey('jwk', o.priv, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const pubJwk = { kty: 'EC', crv: 'P-256', x: o.priv.x, y: o.priv.y, ext: true };
    const publicKey = await subtle.importKey('jwk', pubJwk, { name: 'ECDH', namedCurve: 'P-256' }, true, []);
    return { privateKey, publicKey };
  }
  async function publicRaw(pair) { return new Uint8Array(await subtle.exportKey('raw', pair.publicKey)); }
  async function publicPem(pair) {
    const spki = new Uint8Array(await subtle.exportKey('spki', pair.publicKey));
    return '-----BEGIN PUBLIC KEY-----\n' + b64(spki).match(/.{1,64}/g).join('\n') + '\n-----END PUBLIC KEY-----\n';
  }
  async function sharedK(pair, vehiclePubRaw) {
    const vk = await subtle.importKey('raw', vehiclePubRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const sx = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: vk }, pair.privateKey, 256));
    return (await sha1(sx)).slice(0, 16);
  }

  // ---------- sesión por dominio ----------
  class Session {
    constructor(pair, vin, domain) {
      this.pair = pair; this.vin = vin; this.vinBytes = enc.encode(vin); this.domain = domain;
      this.ready = false; this.counter = 0; this.epoch = null; this.timeZero = 0; this.K = null; this.vehiclePub = null;
      this.supportsDetached = false; this.setTime = 0;
    }
    clock() { return Math.floor((Date.now() - this.timeZero) / 1000); }

    async helloRequest() {
      const uuid = rnd(16);
      this.pendingChallenge = uuid;
      const msg = {
        toDestination: { domain: this.domain },
        fromDestination: { routingAddress: rnd(16) },
        sessionInfoRequest: { publicKey: await publicRaw(this.pair) },
        uuid
      };
      return { bytes: encode(T.RM, msg), uuid };
    }

    async sessionInfoTag(challenge, info) {
      const key = await hmac(this.K, enc.encode('session info'));
      const m = new Meta().add(TAG.SIGTYPE, [SIG.HMAC]).add(TAG.PERSO, this.vinBytes).add(TAG.CHALLENGE, challenge);
      return hmac(key, m.bytes(info));
    }

    // Procesa session_info (respuesta al hola o dentro de un error). Devuelve true si se aplicó.
    async applySessionInfo(rm, challenge) {
      const infoBytes = bytes(rm.sessionInfo);
      const tag = bytes(rm.signatureData && rm.signatureData.sessionInfoTag && rm.signatureData.sessionInfoTag.tag);
      const info = T.SI.decode(infoBytes);
      if (info.status === 1) throw new Error('El coche no tiene esta llave (KEY_NOT_ON_WHITELIST)');
      const vpub = bytes(info.publicKey);
      if (!this.K || !eq(vpub, this.vehiclePub)) { this.K = await sharedK(this.pair, vpub); this.vehiclePub = vpub; this.ready = false; }
      const want = await this.sessionInfoTag(challenge, infoBytes);
      if (!eq(want, tag)) throw new Error('Respuesta de sesión no auténtica (HMAC)');
      const epoch = bytes(info.epoch), clock = info.clockTime >>> 0;
      if (!this.ready || !eq(epoch, this.epoch) || this.setTime <= clock) {
        if (!this.ready || !eq(epoch, this.epoch)) this.counter = info.counter >>> 0;
        else if (this.counter < (info.counter >>> 0)) this.counter = info.counter >>> 0;
        this.epoch = epoch; this.setTime = clock; this.timeZero = Date.now() - clock * 1000;
      }
      this.supportsDetached = ((info.flags >>> 0) & 1) !== 0;
      this.ready = true;
      return true;
    }

    baseMeta(sigType, flags, counter, expiresAt) {
      const m = new Meta().add(TAG.SIGTYPE, [sigType]).add(TAG.DOMAIN, [this.domain]).add(TAG.PERSO, this.vinBytes)
        .add(TAG.EPOCH, this.epoch).addU32(TAG.EXPIRES, expiresAt).addU32(TAG.COUNTER, counter);
      if (flags > 0) m.addU32(TAG.FLAGS, flags);
      return m;
    }

    // method: 'gcm' (Bluetooth), 'hmac' (internet VCSEC), 'detached' (internet infotainment)
    async sign(payload, method) {
      if (!this.ready) throw new Error('sesión no iniciada');
      this.counter = (this.counter + 1) >>> 0;
      const counter = this.counter, flags = FLAG_ENCRYPT_RESPONSE, expiresAt = this.clock() + EXPIRES_IN;
      const signerIdentity = { publicKey: await publicRaw(this.pair) };
      const msg = { toDestination: { domain: this.domain }, fromDestination: { routingAddress: rnd(16) }, flags, uuid: rnd(16) };
      let reqHash;
      const key = await subtle.importKey('raw', this.K, 'AES-GCM', false, ['encrypt', 'decrypt']);
      if (method === 'gcm') {
        const aad = await sha256(this.baseMeta(SIG.GCM, flags, counter, expiresAt).bytes());
        const nonce = rnd(12);
        const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: aad, tagLength: 128 }, key, payload));
        const tag = ct.slice(ct.length - 16);
        msg.protobufMessageAsBytes = ct.slice(0, ct.length - 16);
        msg.signatureData = { signerIdentity, AES_GCM_PersonalizedData: { epoch: this.epoch, nonce, counter, expiresAt, tag } };
        reqHash = concat([SIG.GCM], tag);
      } else if (method === 'detached') {
        const { prefix, inner } = splitDetached(payload, this.domain === DOMAIN.INFOTAINMENT ? 2 : 1);
        const aad = await sha256(this.baseMeta(SIG.DETACHED, flags, counter, expiresAt).add(TAG.PREFIX, prefix).bytes());
        const nonce = rnd(12);
        const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: aad, tagLength: 128 }, key, inner));
        const tag = ct.slice(ct.length - 16);
        msg.protobufMessageAsBytes = ct.slice(0, ct.length - 16);
        msg.signatureData = { signerIdentity, AES_GCM_DetachedData: { nonce, counter, expiresAt, tag, prefix } };
        reqHash = concat([SIG.DETACHED], tag);
      } else {
        const k2 = await hmac(this.K, enc.encode('authenticated command'));
        const tag = await hmac(k2, this.baseMeta(SIG.HMAC_P, flags, counter, expiresAt).bytes(payload));
        msg.protobufMessageAsBytes = payload;
        msg.signatureData = { signerIdentity, HMAC_PersonalizedData: { epoch: this.epoch, counter, expiresAt, tag } };
        reqHash = concat([SIG.HMAC_P], this.domain === DOMAIN.VCSEC ? tag.slice(0, 16) : tag);
      }
      return { bytes: encode(T.RM, msg), reqHash, uuid: msg.uuid };
    }

    // Descifra una respuesta. Devuelve los bytes de la carga útil (o null).
    async openResponse(rm, reqHash) {
      const rd = rm.signatureData && rm.signatureData.AES_GCM_ResponseData;
      const payload = bytes(rm.protobufMessageAsBytes);
      if (!rd) return payload.length ? payload : null;
      const fault = (rm.signedMessageStatus && rm.signedMessageStatus.signedMessageFault) || 0;
      const fromDomain = (rm.fromDestination && rm.fromDestination.domain) || this.domain;
      const m = new Meta().add(TAG.SIGTYPE, [SIG.GCM_RESP]).add(TAG.DOMAIN, [fromDomain]).add(TAG.PERSO, this.vinBytes)
        .addU32(TAG.COUNTER, rd.counter >>> 0).addU32(TAG.FLAGS, (rm.flags || 0) >>> 0).add(TAG.REQHASH, reqHash).addU32(TAG.FAULT, fault);
      const aad = await sha256(m.bytes());
      const key = await subtle.importKey('raw', this.K, 'AES-GCM', false, ['decrypt']);
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: bytes(rd.nonce), additionalData: aad, tagLength: 128 }, key, concat(payload, bytes(rd.tag)));
      return new Uint8Array(pt);
    }
  }

  // Separa una orden en prefijo (en claro) y contenido interno (cifrado). depth: 2 infotainment, 1 VCSEC
  function splitDetached(p, depth) {
    const fields = [];
    for (let i = 0; i < depth; i++) {
      let pos = 0, tag = 0, shift = 0, b;
      do { b = p[pos++]; tag |= (b & 127) << shift; shift += 7; } while (b & 128);
      if ((tag & 7) !== 2) throw new Error('orden no compatible con cifrado separado');
      let len = 0; shift = 0;
      do { b = p[pos++]; len |= (b & 127) << shift; shift += 7; } while (b & 128);
      if (pos + len !== p.length) throw new Error('orden con datos fuera del sobre');
      fields.push(tag >>> 3); p = p.slice(pos, pos + len);
    }
    let prefix = new Uint8Array(0);
    for (let i = fields.length - 1; i >= 0; i--) {
      const t = varint((fields[i] << 3) | 2), l = varint(prefix.length);
      prefix = concat(t, l, prefix);
    }
    return { prefix, inner: p };
  }
  function varint(v) { const o = []; while (v > 127) { o.push((v & 127) | 128); v >>>= 7; } o.push(v); return new Uint8Array(o); }

  // ---------- órdenes ----------
  const CMD = {
    unlock: { domain: DOMAIN.VCSEC, payload: () => encode(T.UM, { RKEAction: 0 }) },
    lock: { domain: DOMAIN.VCSEC, payload: () => encode(T.UM, { RKEAction: 1 }) },
    wake: { domain: DOMAIN.VCSEC, payload: () => encode(T.UM, { RKEAction: 30 }) },
    drive: { domain: DOMAIN.VCSEC, payload: () => encode(T.UM, { RKEAction: 20 }) },
    trunk: { domain: DOMAIN.VCSEC, payload: () => encode(T.UM, { closureMoveRequest: { rearTrunk: 1 } }) },
    frunk: { domain: DOMAIN.VCSEC, payload: () => encode(T.UM, { closureMoveRequest: { frontTrunk: 3 } }) },
    honk: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { vehicleControlHonkHornAction: {} } }) },
    flash: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { vehicleControlFlashLightsAction: {} } }) },
    climaOn: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { hvacAutoAction: { powerOn: true } } }) },
    climaOff: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { hvacAutoAction: { powerOn: false } } }) },
    cargaOn: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { chargingStartStopAction: { start: {} } } }) },
    cargaOff: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { chargingStartStopAction: { stop: {} } } }) },
    soltarCable: { domain: DOMAIN.INFOTAINMENT, payload: () => encode(T.ACT, { vehicleAction: { chargePortDoorOpen: {} } }) }
  };

  // Mensaje para pedir que el coche añada esta llave (se confirma con la tarjeta). Va sin RoutableMessage, solo por Bluetooth.
  async function addKeyRequest(pair, role, formFactor) {
    const um = encode(T.UM, {
      WhitelistOperation: {
        addKeyToWhitelistAndAddPermissions: { key: { PublicKeyRaw: await publicRaw(pair) }, keyRole: role },
        metadataForKey: { keyFormFactor: formFactor }
      }
    });
    return encode(T.TO, { signedMessage: { protobufMessageAsBytes: um, signatureType: 2 } });
  }

  // Petición de estado sin firmar (solo Bluetooth): puertas, maletero, cierre, si duerme
  function statusRequest() {
    const msg = { toDestination: { domain: DOMAIN.VCSEC }, fromDestination: { routingAddress: rnd(16) },
      protobufMessageAsBytes: encode(T.UM, { InformationRequest: { informationRequestType: 0 } }), uuid: rnd(16) };
    return encode(T.RM, msg);
  }
  function parseStatus(rm) {
    const p = bytes(rm.protobufMessageAsBytes); if (!p.length) return null;
    const f = T.FROM.toObject(T.FROM.decode(p), { enums: Number, defaults: true });
    const v = f.vehicleStatus; if (!v) return null;
    const c = v.closureStatuses || {}, open = (x) => x === 1 || x === 2 || x === 5;
    return { t: Date.now(), cerrado: v.vehicleLockState === 1 || v.vehicleLockState === 2, maletero: open(c.rearTrunk), frunk: open(c.frontTrunk),
      puertas: [c.frontDriverDoor, c.frontPassengerDoor, c.rearDriverDoor, c.rearPassengerDoor].some(open), dormido: v.vehicleSleepStatus === 2, bt: true };
  }

  // Interpreta la carga útil de una respuesta
  function describePayload(domain, pt) {
    if (!pt || !pt.length) return { ok: true, final: true };
    if (domain === DOMAIN.VCSEC) {
      const f = T.FROM.toObject(T.FROM.decode(pt), { enums: String, defaults: false });
      if (f.nominalError) return { ok: false, final: true, error: 'El coche rechazó la orden: ' + (f.nominalError.genericError || 'error') };
      if (f.commandStatus) {
        const st = f.commandStatus.operationStatus;
        if (f.commandStatus.whitelistOperationStatus) {
          const w = f.commandStatus.whitelistOperationStatus;
          const info = w.whitelistOperationInformation;
          if (st === 'OPERATIONSTATUS_WAIT' || w.operationStatus === 'OPERATIONSTATUS_WAIT') return { ok: true, final: false, wait: true };
          if (!info || info === 'WHITELISTOPERATION_INFORMATION_NONE') return { ok: true, final: true };
          return { ok: false, final: true, error: 'Operación de llave: ' + info };
        }
        if (st === 'OPERATIONSTATUS_WAIT') return { ok: true, final: false, wait: true };
        return { ok: true, final: false };
      }
      return { ok: true, final: true, data: f };
    }
    const r = T.RESP.toObject(T.RESP.decode(pt), { enums: String, defaults: false });
    const as = r.actionStatus || {};
    if (as.result && as.result !== 'OPERATIONSTATUS_OK') {
      const why = (as.resultReason && as.resultReason.plainText) || as.result;
      return { ok: false, final: true, error: 'El coche dice: ' + why };
    }
    return { ok: true, final: true, data: r };
  }

  function faultText(code) { return FAULTS[code] || ('Error del coche ' + code); }

  // ---------- cifrado de la llave para pasarla a otros móviles ----------
  async function wrapSecret(obj, password) {
    const salt = rnd(16), iv = rnd(12);
    const base = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    const k = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(obj))));
    return 'LD1.' + b64(concat(salt, iv, ct));
  }
  async function unwrapSecret(code, password) {
    if (!code.startsWith('LD1.')) throw new Error('Código no válido');
    const all = unb64(code.slice(4).trim()); const salt = all.slice(0, 16), iv = all.slice(16, 28), ct = all.slice(28);
    const base = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    const k = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    try { return JSON.parse(new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv }, k, ct))); }
    catch (e) { throw new Error('Contraseña incorrecta'); }
  }

  async function bleName(vin) { return 'S' + hex((await sha1(enc.encode(vin))).slice(0, 8)) + 'C'; }

  G.TeslaCore = {
    init, T, DOMAIN, CMD, RESYNC, Session, generateKey, exportKeyJwk, importKeyJwk, publicRaw, publicPem, sharedK,
    addKeyRequest, statusRequest, parseStatus, describePayload, faultText, wrapSecret, unwrapSecret, bleName, splitDetached, Meta, hmac, sha256,
    util: { hex, unhex, b64, unb64, concat, rnd, bytes, eq }
  };
  if (typeof module !== 'undefined') module.exports = G.TeslaCore;
})(typeof window !== 'undefined' ? window : globalThis);
