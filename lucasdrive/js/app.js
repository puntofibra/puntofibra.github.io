/* LUCAS DRIVE — app */
(function () {
  'use strict';
  const TC = window.TeslaCore, U = TC.util;
  const $ = (id) => document.getElementById(id);
  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem('ld.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('ld.' + k, JSON.stringify(v)); } catch (e) {} },
    del: (k) => { try { localStorage.removeItem('ld.' + k); } catch (e) {} }
  };
  // URL del backend (Apps Script). Se puede cambiar guardando ld.api.
  const API_DEFAULT = 'https://script.google.com/macros/s/AKfycbxcG8TRqQkzGaKfd8hlbo1BE4AG_KJdfDELyJDvjUsEwxtywnJhNbCdrrZJLIp8KwS_/exec';
  const API = () => LS.get('api', API_DEFAULT);
  const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');
  const SVC = '00000211-b2d1-43f0-9b88-960cebf8b91e', TX = '00000212-b2d1-43f0-9b88-960cebf8b91e', RX = '00000213-b2d1-43f0-9b88-960cebf8b91e';
  const D = TC.DOMAIN;

  let ready = false, mode = 'net';
  ['bleKey', 'blePaired', 'mode'].forEach(k => { try { localStorage.removeItem('ld.' + k); } catch (e) {} });

  // ---------- UI: Lucas, bocadillo, log ----------
  const IMG = { idle: 'img/lucas-ojos-1.webp', busy: 'img/lucas-llave.webp', ok: 'img/lucas-cargador.webp', bad: 'img/lucas-error.webp' };
  // Boca de los 3 cañones en cada pose (% del ancho y alto de la imagen). null = la imagen ya trae fuego
  const FIRE = {
    idle: { w: 9, p: [[34.5, 97.7], [48.1, 99.8], [61.8, 97.7]] },
    busy: { w: 7.5, p: [[44.2, 91.1], [55.5, 94.5], [68.5, 92.7]] },
    ok: { w: 8, p: [[34.5, 92.0], [47.9, 94.0], [61.0, 91.9]] },
    bad: { w: 8, p: [[37.5, 90.2], [49.7, 92.1], [61.8, 90.2]] }
  };
  // Parpadeo aleatorio en reposo: ojos abiertos (img principal) + medio cerrados + cerrados encima
  let idleTimer = null, idleOn = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function eyes(n) { $('ojo2').style.opacity = n === 2 ? 1 : 0; $('ojo3').style.opacity = n === 3 ? 1 : 0; }
  function blinkOnce(closedMs, done) {
    eyes(2); setTimeout(() => { eyes(3); setTimeout(() => { eyes(2); setTimeout(() => { eyes(1); done && done(); }, rnd(45, 75)); }, closedMs); }, rnd(45, 75));
  }
  function nextBlink() {
    if (!idleOn) return;
    idleTimer = setTimeout(() => {
      if (!idleOn) return;
      const r = Math.random();
      if (r < 0.22) blinkOnce(rnd(80, 120), () => { idleTimer = setTimeout(() => idleOn && blinkOnce(rnd(80, 120), nextBlink), rnd(120, 220)); });   // doble
      else if (r < 0.32) blinkOnce(rnd(280, 450), nextBlink);   // lento, como pensando
      else blinkOnce(rnd(80, 140), nextBlink);                  // normal
    }, Math.random() < 0.15 ? rnd(600, 1400) : rnd(2200, 6500));
  }
  function startIdle() { $('lucasImg').src = IMG.idle; eyes(1); $('lucas').classList.add('idle'); if (idleOn) return; idleOn = true; clearTimeout(idleTimer); nextBlink(); }
  function stopIdle() { idleOn = false; clearTimeout(idleTimer); eyes(1); $('lucas').classList.remove('idle'); }
  // Boca de Lucas en cada pose: máscara con la forma exacta de la boca + caja (x, y, ancho, alto en %)
  const BOCA = {
    idle: [23.66, 31.33, 9.6, 10.0], busy: [38.28, 29.69, 5.94, 9.06],
    ok: [25.16, 29.38, 9.69, 10.78], bad: [29.69, 37.28, 4.05, 5.66]
  };
  let moodActual = 'idle';
  function placeBoca(mood) {
    const m = BOCA[mood] ? mood : 'idle', p = BOCA[m];
    ['bocaLuz', 'bocaHalo'].forEach(id => {
      const el = $(id), url = 'url(img/boca-' + m + (id === 'bocaHalo' ? '-glow' : '') + '.png)';
      el.style.webkitMaskImage = url; el.style.maskImage = url;
    });
    const b = $('boca'); b.style.left = p[0] + '%'; b.style.top = p[1] + '%'; b.style.width = p[2] + '%'; b.style.height = p[3] + '%';
  }
  // Analizador de la voz para mover la boca
  let actx = null, analizador = null, bocaRAF = 0;
  function animarBoca(audio) {
    try {
      if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); analizador = actx.createAnalyser(); analizador.fftSize = 256; analizador.smoothingTimeConstant = .55; analizador.connect(actx.destination); }
      if (actx.state === 'suspended') actx.resume();
      actx.createMediaElementSource(audio).connect(analizador);
    } catch (e) { return; }
    const b = $('boca'), capa = $('bocaCapa'), barras = [...b.children], datos = new Uint8Array(analizador.frequencyBinCount);
    const bandas = [[2, 5], [5, 9], [9, 15], [15, 26], [26, 45]];
    cancelAnimationFrame(bocaRAF);
    const paso = () => {
      analizador.getByteFrequencyData(datos);
      let total = 0;
      bandas.forEach(([i0, i1], k) => {
        let s = 0; for (let i = i0; i < i1; i++) s += datos[i]; const v = s / (i1 - i0) / 255;
        total += v; barras[k].style.transform = 'scaleY(' + (0.15 + Math.min(1, v * 1.6) * 0.85).toFixed(3) + ')';
      });
      capa.style.setProperty('--brillo', Math.min(1, total / 2.2).toFixed(3));
      if (!audio.paused && !audio.ended) bocaRAF = requestAnimationFrame(paso);
      else { capa.classList.remove('on'); $('lucas').classList.remove('habla'); }
    };
    audio.addEventListener('play', () => { capa.classList.add('on'); $('lucas').classList.add('habla'); paso(); }, { once: true });
  }
  document.addEventListener('pointerdown', () => { try { if (actx && actx.state === 'suspended') actx.resume(); } catch (e) {} });

  function placeFire(mood) {
    const f = $('fire'), pos = FIRE[mood];
    f.classList.toggle('off', !pos);
    if (pos) { f.style.setProperty('--fw', pos.w + '%'); [...f.children].forEach((el, i) => { el.style.left = pos.p[i][0] + '%'; el.style.top = pos.p[i][1] + '%'; }); }
  }
  let moodTimer;
  // ── Voz de Lucas ──
  let vozES = null;
  function cargarVoz() {
    try {
      const vs = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang));
      vozES = vs.find(v => /es-ES/i.test(v.lang) && /google/i.test(v.name)) || vs.find(v => /es-ES/i.test(v.lang)) || vs[0] || null;
    } catch (e) {}
  }
  try { cargarVoz(); speechSynthesis.onvoiceschanged = cargarVoz; } catch (e) {}
  const FRASES = {"¿Algo más, jefe?": "v00", "Primero pon el VIN en Ajustes": "v01", "Despertando el coche": "v02", "El coche duerme, lo despierto": "v03", "¡Aquí tienes el estado, jefe!": "v04", "Conectando con Tesla": "v05", "¡Conectado con tu Tesla por internet!": "v06", "¡Este móvil ya es un mando!": "v07", "¡Bienvenido! Te uno al mando": "v08", "¡Hola, jefe! Empieza en Ajustes": "v09", "¡Hola, jefe! Ya puedo hablar.": "v10", "Preparando para conducir": "v11", "Abriendo": "v12", "Cerrando": "v13", "Abriendo maletero": "v14", "Abriendo frunk": "v15", "Pitando": "v16", "Encendiendo luces": "v17", "Encendiendo clima": "v18", "Apagando clima": "v19", "Activando carga": "v20", "Parando carga": "v21", "Soltando cable": "v22", "¡Coche listo! Pisa el freno y a rodar": "v23", "¡Abierto!": "v24", "¡Cerrado y seguro!": "v25", "¡Maletero abierto!": "v26", "¡Frunk abierto!": "v27", "¡Pi-piii!": "v28", "¡Luces!": "v29", "Clima en marcha": "v30", "Clima apagado": "v31", "¡Cargando!": "v32", "Carga parada": "v33", "¡Cable suelto! Ya puedes quitarlo": "v34", "Ya estaba cargando": "v35", "No estaba cargando": "v36", "La batería ya está cargada": "v37", "Algo ha fallado": "v38", "El coche no despierta. Puede tener poca cobertura, prueba en un momento": "v39", "El coche no responde": "v40", "El coche está ocupado, prueba otra vez": "v41", "El coche no respondió a tiempo": "v42", "El coche no reconoce esta llave (¿está emparejada?)": "v43", "Esta llave no tiene permiso para esto": "v44", "La orden caducó": "v45", "No se pudo sincronizar con el coche": "v46", "*rechazada": "v47", "Sesión de Tesla caducada, vuelve a intentarlo": "v48", "No tienes permiso para arrancar el coche. Pídeselo al dueño": "v49", "Tu acceso al coche está pausado ahora mismo. Pídeselo al dueño": "v50", "Este móvil ha sido revocado": "v51", "Este móvil no está dado de alta": "v52", "El QR ha caducado. Genera otro en el móvil principal": "v53", "Contraseña incorrecta": "v54", "Ese código no es de LUCAS DRIVE": "v55", "Solo el móvil principal puede hacer esto": "v56", "Desbloquea primero": "v57", "*sinred": "v58", "Cerrando maletero": "v59", "¡Maletero cerrado!": "v60"};
  const normFrase = t => t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/…/g, '').replace(/\s+/g, ' ').trim();
  let audioLucas = null;
  function fraseGrabada(t) {
    const k = normFrase(t);
    if (FRASES[k]) return FRASES[k];
    if (/^(El coche dice|El coche rechazó|Error del coche|Operación de llave)/.test(k)) return FRASES['*rechazada'];
    if (/fetch|network|red|conexión|internet/i.test(k) && !/Tesla por internet/.test(k)) return FRASES['*sinred'];
    if (/^(Tesla|Algo)/.test(k)) return FRASES['Algo ha fallado'];
    return null;
  }
  function hablar(t) {
    if (LS.get('voz', true) === false || !t) return;
    const f = fraseGrabada(t);
    if (f) {
      try { speechSynthesis.cancel(); } catch (e) {}
      try { if (audioLucas) audioLucas.pause(); audioLucas = new Audio('voz/' + f + '.mp3'); audioLucas.volume = 1; animarBoca(audioLucas); audioLucas.play().catch(() => {}); } catch (e) {}
      return;
    }
    // sin frase grabada: solo se escribe, no se habla (así no cambia de voz)
  }

  function lucas(mood, text, callado) {
    const m = IMG[mood] ? mood : 'idle';
    if (m === 'idle') startIdle(); else { stopIdle(); $('lucasImg').src = IMG[m]; }
    placeFire(m); placeBoca(m); moodActual = m;
    $('lucas').classList.toggle('go', mood === 'busy');
    if (text) { $('bubble').textContent = text; if (!callado) hablar(text); }
    $('bubble').classList.toggle('err', mood === 'bad');
    clearTimeout(moodTimer);
    if (mood === 'ok' || mood === 'bad') moodTimer = setTimeout(() => lucas('idle', '¿Algo más, jefe?', true), mood === 'bad' ? 7000 : 4000);
  }
  function log(t, cls) {
    const d = document.createElement('div'); d.textContent = new Date().toLocaleTimeString('es-ES').slice(0, 5) + '  ' + t; if (cls) d.className = cls;
    $('log').prepend(d); while ($('log').children.length > 30) $('log').lastChild.remove();
  }
  // ── Diálogos propios (sustituyen confirm/prompt del navegador) ──
  function dialogo({ titulo, texto, ok = 'Aceptar', cancelar = 'Cancelar', tipo = '', campo = null, icono = '', img = 'img/lucas-llave.webp' }) {
    return new Promise(res => {
      const d = $('dlg'); d.className = 'dlg show ' + tipo;
      $('dlgImg').src = img; $('dlgTit').textContent = titulo || ''; $('dlgTxt').textContent = texto || '';
      const inp = $('dlgIn'); inp.classList.toggle('hidden', !campo);
      if (campo) { inp.type = campo.tipo || 'text'; inp.value = campo.valor || ''; inp.placeholder = campo.placeholder || ''; setTimeout(() => inp.focus(), 80); }
      $('dlgOk').textContent = ok; if (icono) $('dlgOk').insertAdjacentHTML('afterbegin', icono); $('dlgNo').textContent = cancelar; $('dlgNo').classList.toggle('hidden', !cancelar);
      const fin = v => { d.className = 'dlg'; $('dlgOk').onclick = $('dlgNo').onclick = inp.onkeydown = null; res(v); };
      $('dlgOk').onclick = () => fin(campo ? inp.value : true);
      $('dlgNo').onclick = () => fin(campo ? null : false);
      inp.onkeydown = e => { if (e.key === 'Enter') $('dlgOk').click(); };
    });
  }
  const confirmar = (titulo, texto, o = {}) => dialogo({ titulo, texto, ...o });
  const preguntar = (titulo, texto, campo, o = {}) => dialogo({ titulo, texto, campo, ...o });

  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 3200); }
  function link(kind, txt, busy) { const c = $('linkChip'); c.className = 'link ' + (kind || '') + (busy ? ' busy' : ''); $('linkTxt').textContent = txt; }

  // ---------- llaves ----------
  const keys = {};
  async function getKey(name, create) {
    if (keys[name]) return keys[name];
    const saved = LS.get(name + 'Key');
    if (saved) return (keys[name] = await TC.importKeyJwk(saved));
    if (!create) return null;
    const pair = await TC.generateKey();
    LS.set(name + 'Key', await TC.exportKeyJwk(pair));
    return (keys[name] = pair);
  }

  // ---------- backend ----------
  async function api(accion, data) {
    if (!API()) throw new Error('Falta la dirección del servidor (Apps Script)');
    const body = Object.assign({ accion, token: LS.get('devToken', '') }, data || {});
    const r = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (j.error) { const e = new Error(j.error); e.code = j.code; throw e; }
    return j;
  }

  // ---------- enlace Bluetooth ----------
  const BLE = {
    dev: null, tx: null, buf: new Uint8Array(0), lastRx: 0, listeners: new Set(),
    supported: () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice),
    connected() { return !!(this.dev && this.dev.gatt && this.dev.gatt.connected && this.tx); },
    async connect(vin) {
      if (this.connected()) return;
      if (!this.supported()) throw new Error('Este navegador no tiene Bluetooth web (usa Chrome en Android)');
      const name = await TC.bleName(vin);
      link('ble', 'Buscando…', true);
      let dev = null;
      if (navigator.bluetooth.getDevices) { try { dev = (await navigator.bluetooth.getDevices()).find(d => d.name === name) || null; } catch (e) {} }
      if (!dev && BLE.todo) { BLE.todo = false; dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [SVC] }); }
      if (!dev) {
        try { dev = await navigator.bluetooth.requestDevice({ filters: [{ name }, { namePrefix: 'S' }], optionalServices: [SVC] }); }
        catch (e) {
          if (e.name !== 'NotFoundError') throw e;
          if (!await confirmar('¿No sale el coche?', 'Busco todos los aparatos Bluetooth cercanos y eliges tú el coche (se llama S…C).', { ok: 'Buscar todo' })) throw e;
          dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [SVC] });
        }
      }
      log('Coche esperado: ' + name + ' · elegido: ' + (dev.name || '?'));
      if (dev.name && dev.name !== name) {
        if (/^S[0-9a-f]{16}C$/.test(dev.name)) toast('⚠️ Ese Tesla no coincide con el VIN puesto en Ajustes. Revisa el VIN.');
        else log('⚠️ El nombre no parece de Tesla, lo intento igualmente');
      }
      this.dev = dev;
      dev.addEventListener('gattserverdisconnected', () => { this.tx = null; refreshLink(); log('Bluetooth desconectado'); });
      const server = await withTimeout(dev.gatt.connect(), 15000, 'No encuentro el coche por Bluetooth (¿estás cerca?)');
      const svc = await server.getPrimaryService(SVC);
      this.tx = await svc.getCharacteristic(TX);
      const rx = await svc.getCharacteristic(RX);
      rx.addEventListener('characteristicvaluechanged', (ev) => this.onData(new Uint8Array(ev.target.value.buffer)));
      await rx.startNotifications();
      this.buf = new Uint8Array(0);
      log('Bluetooth conectado', 'o'); refreshLink();
      setTimeout(() => leerEstado(false), 300);
    },
    onData(chunk) {
      if (Date.now() - this.lastRx > 1000) this.buf = new Uint8Array(0);
      this.lastRx = Date.now();
      this.buf = U.concat(this.buf, chunk);
      while (this.buf.length >= 2) {
        const len = this.buf[0] * 256 + this.buf[1];
        if (len > 1024) { this.buf = new Uint8Array(0); return; }
        if (this.buf.length < 2 + len) return;
        const frame = this.buf.slice(2, 2 + len); this.buf = this.buf.slice(2 + len);
        let rm = null; try { rm = TC.T.RM.decode(frame); } catch (e) {}
        if (rm) this.listeners.forEach(fn => fn(rm));
      }
    },
    async send(bytes) {
      const out = U.concat(new Uint8Array([bytes.length >> 8, bytes.length & 255]), bytes);
      for (let i = 0; i < out.length; i += 20) {
        const part = out.slice(i, i + 20);
        if (this.tx.writeValueWithResponse) await this.tx.writeValueWithResponse(part); else await this.tx.writeValue(part);
      }
    },
    // Envía y espera respuestas dirigidas a nuestra dirección. handler devuelve {done, value}
    roundtrip(bytes, handler, timeout) {
      const req = TC.T.RM.decode(bytes);
      const addr = req.fromDestination && req.fromDestination.routingAddress;
      return new Promise((resolve, reject) => {
        let finished = false;
        const t = setTimeout(() => { done(); reject(timeoutErr()); }, timeout || 6000);
        const done = () => { finished = true; clearTimeout(t); this.listeners.delete(fn); };
        const fn = async (rm) => {
          const to = rm.toDestination && rm.toDestination.routingAddress;
          if (addr && to && to.length && !U.eq(U.bytes(to), U.bytes(addr))) return;
          try { const r = await handler(rm); if (r && r.done && !finished) { done(); resolve(r.value); } }
          catch (e) { if (!finished) { done(); reject(e); } }
        };
        this.listeners.add(fn);
        this.send(bytes).catch(e => { done(); reject(e); });
      });
    },
    rawSend(bytes) { return this.send(bytes); }
  };
  function timeoutErr() { const e = new Error('El coche no responde'); e.timeout = true; return e; }
  function withTimeout(p, ms, msg) { return Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error(msg)), ms))]); }

  // ---------- enlace internet ----------
  const NET = {
    usable: () => !!(API() && LS.get('devToken') && LS.get('netKey')),
    async roundtrip(bytes, handler) {
      const j = await api('comando', { vin: LS.get('vin'), msg: U.b64(bytes) });
      if (j.offline) { const e = new Error('offline'); e.offline = true; throw e; }
      const rm = TC.T.RM.decode(U.unb64(j.response));
      const r = await handler(rm);
      return r && r.done ? r.value : undefined;
    }
  };

  // ---------- sesiones ----------
  const sessions = {};
  async function getSession(kind, domain) {
    const id = kind + domain, vin = LS.get('vin');
    if (sessions[id] && sessions[id].vin === vin) return sessions[id];
    const pair = await getKey(kind === 'ble' ? 'ble' : 'net', false);
    if (!pair) throw new Error(kind === 'ble' ? 'Este móvil aún no está emparejado por Bluetooth' : 'Este móvil no tiene la llave de internet');
    const s = new TC.Session(pair, vin, domain);
    if (kind === 'net') { const c = LS.get('sess' + domain); if (c && c.vin === vin) await importSession(s, c); }
    return (sessions[id] = s);
  }
  async function importSession(s, c) {
    try {
      s.vehiclePub = U.unhex(c.vp); s.K = await TC.sharedK(s.pair, s.vehiclePub); s.epoch = U.unhex(c.ep);
      s.counter = c.ct; s.timeZero = c.tz; s.setTime = c.st; s.supportsDetached = c.dt; s.ready = true;
    } catch (e) { s.ready = false; }
  }
  function saveSession(s) {
    LS.set('sess' + s.domain, { vin: s.vin, vp: U.hex(s.vehiclePub), ep: U.hex(s.epoch), ct: s.counter, tz: s.timeZero, st: s.setTime, dt: s.supportsDetached });
  }

  async function hello(linkObj, s, timeout) {
    const h = await s.helloRequest();
    await linkObj.roundtrip(h.bytes, async (rm) => {
      if (rm.sessionInfo && rm.sessionInfo.length) { await s.applySessionInfo(rm, h.uuid); return { done: true }; }
      const f = rm.signedMessageStatus && rm.signedMessageStatus.signedMessageFault;
      if (f) throw new Error(TC.faultText(f));
    }, timeout);
  }

  // Ejecuta una orden firmada por un enlace concreto
  async function run(kind, cmdName, opts) {
    if (BIO.bloqueado) { BIO.pedir(); throw new Error('Desbloquea primero 🔒'); }
    const cmd = TC.CMD[cmdName], linkObj = kind === 'ble' ? BLE : NET;
    const s = await getSession(kind, cmd.domain);
    const method = kind === 'ble' ? 'gcm' : (cmd.domain === D.INFOTAINMENT && s.supportsDetached ? 'detached' : 'hmac');
    if (!s.ready) await hello(linkObj, s, opts && opts.helloTimeout);
    for (let attempt = 0; attempt < 2; attempt++) {
      const m = kind === 'ble' ? 'gcm' : (cmd.domain === D.INFOTAINMENT && s.supportsDetached ? 'detached' : 'hmac');
      const signed = await s.sign(cmd.payload(), m || method);
      let resync = false;
      const result = await linkObj.roundtrip(signed.bytes, async (rm) => {
        const f = (rm.signedMessageStatus && rm.signedMessageStatus.signedMessageFault) || 0;
        if (f) {
          if (TC.RESYNC.has(f) && rm.sessionInfo && rm.sessionInfo.length) { await s.applySessionInfo(rm, signed.uuid); resync = true; return { done: true }; }
          throw new Error(TC.faultText(f));
        }
        const st = rm.signedMessageStatus && rm.signedMessageStatus.operationStatus;
        if (st === 1 && !(rm.protobufMessageAsBytes && rm.protobufMessageAsBytes.length)) return; // espera
        const pt = await s.openResponse(rm, signed.reqHash);
        const d = TC.describePayload(cmd.domain, pt);
        if (!d.ok) throw new Error(d.error);
        if (d.final || kind === 'net') return { done: true, value: d };
      }, opts && opts.timeout);
      if (kind === 'net') saveSession(s);
      if (!resync) return result;
      log('Sesión resincronizada, reintento…');
    }
    throw new Error('No se pudo sincronizar con el coche');
  }

  // ---------- orquestación ----------
  const LABEL = { drive: 'Preparando para conducir', unlock: 'Abriendo', lock: 'Cerrando', trunk: 'Abriendo maletero', frunk: 'Abriendo frunk', honk: 'Pitando', flash: 'Encendiendo luces', climaOn: 'Encendiendo clima', climaOff: 'Apagando clima', cargaOn: 'Activando carga', cargaOff: 'Parando carga', soltarCable: 'Soltando cable' };
  const DONE = { drive: '¡Coche listo! Pisa el freno y a rodar 🚗💨', unlock: '¡Abierto! 🔓', lock: '¡Cerrado y seguro! 🔒', trunk: '¡Maletero abierto!', frunk: '¡Frunk abierto!', honk: '¡Pi-piii! 📯', flash: '¡Luces! ✨', climaOn: 'Clima en marcha ❄️🔥', climaOff: 'Clima apagado', cargaOn: '¡Cargando! ⚡', cargaOff: 'Carga parada 🔌', soltarCable: '¡Cable suelto! Ya puedes quitarlo 🔓' };
  let busy = false;
  // El maletero trasero abre y cierra con la misma orden: el texto depende de cómo estaba
  const maleteroAbierto = () => !!(ultimo && ultimo.maletero);
  const txtBusy = (c) => c === 'trunk' && maleteroAbierto() ? 'Cerrando maletero' : LABEL[c];
  const txtDone = (c) => c === 'trunk' && maleteroAbierto() ? '¡Maletero cerrado!' : DONE[c];

  async function exec(cmdName, btn) {
    if (busy) return;
    if (cmdName === 'drive' && !await confirmar('¿Arrancar el coche?', 'El coche quedará listo para conducir sin llave. Pisa el freno y en marcha.', { ok: 'ARRANCAR', icono: '<svg viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>', tipo: 'rojo', img: 'img/lucas-cargador.webp' })) return;
    if (!LS.get('vin')) { lucas('bad', 'Primero pon el VIN en Ajustes ⚙️'); openSheet(); return; }
    busy = true; btn && btn.classList.add('busy');
    lucas('busy', txtBusy(cmdName) + '…');
    try {
      const order = pickOrder();
      if (!order.length) throw new Error('No hay ninguna vía lista: empareja por Bluetooth o activa internet en Ajustes');
      let lastErr;
      for (const kind of order) {
        try {
          if (kind === 'ble') await runBle(cmdName); else await runNet(cmdName);
          log((kind === 'ble' ? 'BT' : 'NET') + ' ✓ ' + LABEL[cmdName], 'o');
          anotar(cmdName, kind, true, '');
          success(cmdName, btn);
          if (['unlock', 'lock', 'trunk', 'frunk', 'climaOn', 'climaOff', 'cargaOn', 'cargaOff'].includes(cmdName)) { setTimeout(() => leerEstado(false), 2500); if (cmdName === 'trunk' || cmdName === 'frunk') setTimeout(() => leerEstado(false), 9000); }
          return;
        } catch (e) {
          const bien = benigno(cmdName, e.message);
          if (bien) {
            log('NET ✓ ' + e.message, 'o'); anotar(cmdName, kind, true, '');
            btn && flashBtn(btn, 'ok'); lucas('ok', bien); return;
          }
          if (e.offline) e.message = NO_DESPIERTA;
          lastErr = e; log((kind === 'ble' ? 'BT' : 'NET') + ' ✗ ' + e.message, 'e');
          if (e.name === 'NotFoundError' && mode === 'auto') continue; // canceló el selector
        }
      }
      throw lastErr;
    } catch (e) {
      anotar(cmdName, pickOrder().join('+') || '-', false, e.message || '');
      btn && flashBtn(btn, 'bad');
      lucas('bad', e.message || 'Algo ha fallado');
    } finally { busy = false; btn && btn.classList.remove('busy'); refreshLink(); }
  }
  const invitado = () => !!LS.get('devToken') && !LS.get('admin');
  function pickOrder() {
    return NET.usable() ? ['net'] : []; // solo internet
    const bleOk = BLE.supported() && !!LS.get('bleKey'), netOk = NET.usable();
    if (mode === 'ble') return ['ble'];
    if (mode === 'net') return ['net'];
    const o = []; if (bleOk) o.push('ble'); if (netOk) o.push('net'); return o;
  }
  async function runBle(cmdName) {
    await BLE.connect(LS.get('vin'));
    link('ble', 'Bluetooth', true);
    const cmd = TC.CMD[cmdName];
    if (cmd.domain === D.INFOTAINMENT) {
      try { return await run('ble', cmdName, { helloTimeout: 5000, timeout: 8000 }); }
      catch (e) {
        if (!e.timeout) throw e;
        lucas('busy', 'Despertando el coche…'); log('Infotainment dormido, despertando');
        await run('ble', 'wake');
        await sleep(6000);
        sessions['ble' + D.INFOTAINMENT] = null;
        return await run('ble', cmdName, { helloTimeout: 12000, timeout: 10000 });
      }
    }
    return run('ble', cmdName, { timeout: 8000 });
  }
  async function runNet(cmdName) {
    link('net', 'Internet', true);
    try { return await run('net', cmdName, { timeout: 30000 }); }
    catch (e) {
      if (!e.offline) throw e;
      lucas('busy', 'El coche duerme, lo despierto…'); log('Coche dormido, despertando por internet');
      if (!await despertarCoche()) throw new Error(NO_DESPIERTA);
      lucas('busy', txtBusy(cmdName) + '…');
      return await run('net', cmdName, { timeout: 30000 });
    }
  }
  const NO_DESPIERTA = 'El coche no despierta. Puede tener poca cobertura, prueba en un momento';
  async function despertarCoche() {
    const vin = LS.get('vin');
    try { await api('despertar', { vin }); } catch (e) { log('Despertar: ' + e.message, 'e'); }
    const t0 = Date.now();
    for (let i = 0; i < 30; i++) {
      await sleep(3000);
      const st = await api('estadoCoche', { vin }).catch(() => ({}));
      $('bubble').textContent = 'Despertando el coche… ' + Math.round((Date.now() - t0) / 1000) + ' s';
      if (st.state === 'online') { log('Coche despierto en ' + Math.round((Date.now() - t0) / 1000) + ' s', 'o'); return true; }
      if (i === 10) { try { await api('despertar', { vin }); } catch (e) {} } // segundo intento
    }
    return false;
  }
  // Respuestas del coche que no son un fallo de verdad
  function benigno(cmdName, msg) {
    msg = msg || '';
    if (/ALREADY_ON/.test(msg) && cmdName === 'drive') return DONE.drive;
    if (/is_charging/.test(msg)) return 'Ya estaba cargando';
    if (/not_charging/.test(msg)) return 'No estaba cargando';
    if (/complete/.test(msg) && cmdName === 'cargaOn') return 'La batería ya está cargada';
    return null;
  }
  function success(cmdName, btn) {
    btn && flashBtn(btn, 'ok');
    const cerrandoMaletero = cmdName === 'trunk' && maleteroAbierto();
    lucas('ok', txtDone(cmdName));
    if (cmdName === 'trunk' && ultimo) { ultimo = Object.assign({}, ultimo, { maletero: !cerrandoMaletero, t: Date.now() }); LS.set('ultimoEstado', ultimo); pintarEstado(ultimo, false); }
    const car = $('car');
    if (cmdName === 'flash') { let n = 0; const iv = setInterval(() => { car.classList.toggle('lights'); if (++n >= 6) { clearInterval(iv); car.classList.remove('lights'); } }, 300); }
    if (cmdName === 'trunk') car.classList.toggle('trunk', !cerrandoMaletero);
    if (cmdName === 'climaOn' || cmdName === 'unlock') { car.classList.add('lights'); setTimeout(() => car.classList.remove('lights'), 1500); }
    if (cmdName === 'honk') { car.classList.remove('honk'); void car.offsetWidth; car.classList.add('honk'); beep(); }
    if (cmdName === 'unlock') $('lockBadge').classList.add('open');
    if (cmdName === 'lock') $('lockBadge').classList.remove('open');
    if (navigator.vibrate) navigator.vibrate(cmdName === 'lock' ? [40, 60, 40] : 50);
  }
  function flashBtn(b, cls) { b.classList.add(cls); setTimeout(() => b.classList.remove(cls), 1600); }
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  function beep() {
    try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain();
      o.type = 'square'; o.frequency.value = 440; g.gain.value = .05; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .25); } catch (e) {}
  }
  function refreshLink() {
    if (BLE.connected()) return link('ble', 'Bluetooth');
    if (NET.usable()) return link('net', 'Internet');
    if (LS.get('bleKey') && BLE.supported()) return link('', 'BT listo');
    link('', 'Sin conexión');
  }

  // ---------- historial ----------
  function anotar(cmd, via, ok, err) {
    if (!API() || !LS.get('devToken')) return;
    const q = LS.get('pend', []); q.push({ t: Date.now(), cmd, via: via === 'ble' ? 'Bluetooth' : via === 'net' ? 'Internet' : via, ok, err: (err || '').slice(0, 120) });
    LS.set('pend', q.slice(-200)); subirPendientes();
  }
  let subiendo = false;
  async function subirPendientes() {
    const q = LS.get('pend', []); if (!q.length || subiendo || !navigator.onLine) return;
    subiendo = true;
    try { await api('anotar', { items: q }); LS.set('pend', LS.get('pend', []).slice(q.length)); } catch (e) {} finally { subiendo = false; }
  }
  window.addEventListener('online', subirPendientes);
  const NOMBRE_CMD = { drive: 'Arrancar', unlock: 'Abrir', lock: 'Cerrar', trunk: 'Maletero', frunk: 'Frunk', honk: 'Pitar', flash: 'Luces', climaOn: 'Clima ON', climaOff: 'Clima OFF', cargaOn: 'Carga ON', cargaOff: 'Carga OFF', soltarCable: 'Soltar cable' };
  async function verHistorial() {
    const box = $('listaHist'); box.innerHTML = '<p class="hint">Cargando…</p>';
    try {
      const j = await api('historial');
      box.innerHTML = j.items.length ? '' : '<p class="hint">Aún no hay nada.</p>';
      j.items.forEach(h => {
        const it = document.createElement('div'); it.className = 'it';
        it.innerHTML = '<span></span><small></small>';
        it.querySelector('span').textContent = (h.ok ? '✔ ' : '✗ ') + h.disp + ' · ' + (NOMBRE_CMD[h.cmd] || h.cmd) + ' · ' + h.via;
        it.querySelector('small').textContent = new Date(h.t).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        if (!h.ok && h.err) it.title = h.err;
        box.appendChild(it);
      });
      if (j.hoja) { const a = document.createElement('a'); a.href = j.hoja; a.target = '_blank'; a.className = 'btn ghost'; a.textContent = 'Abrir hoja completa'; box.appendChild(a); }
    } catch (e) { box.innerHTML = '<p class="hint"></p>'; box.firstChild.textContent = e.message; }
  }

  // ---------- estado del coche ----------
  let ultimo = LS.get('ultimoEstado', null), dormido = false;
  function hace(t) {
    const m = Math.round((Date.now() - t) / 60000);
    return m < 1 ? 'ahora' : m < 60 ? 'hace ' + m + ' min' : m < 1440 ? 'hace ' + Math.round(m / 60) + ' h' : 'hace ' + Math.round(m / 1440) + ' d';
  }
  function pintarEstado(e, esDormido) {
    if (!e) return;
    // mezcla lo nuevo con lo anterior (Bluetooth no trae batería)
    ultimo = Object.assign({}, ultimo || {}, e); LS.set('ultimoEstado', ultimo);
    dormido = !!esDormido;
    const u = ultimo, box = $('estado'); box.classList.remove('hidden');
    const chips = [];
    chips.push(u.cerrado ? ['ok', '🔒 Cerrado'] : ['warn', '🔓 Abierto']);
    if (u.maletero) chips.push(['warn', '🧳 Maletero abierto']);
    if (u.frunk) chips.push(['warn', '🧳 Frunk abierto']);
    if (u.puertas) chips.push(['warn', '🚪 Puerta abierta']);
    if (u.ventanas) chips.push(['warn', '🪟 Ventanilla abierta']);
    if (u.bateria != null) chips.push(['', '🔋 ' + u.bateria + '%' + (u.autonomia ? ' · ' + u.autonomia + ' km' : '')]);
    if (u.cargando) chips.push(['ok', '⚡ Cargando' + (u.minCarga ? ' · ' + Math.round(u.minCarga / 6) / 10 + ' h' : '')]);
    if (u.clima) chips.push(['ok', '❄️ Clima ' + (u.tempDentro != null ? Math.round(u.tempDentro) + '°' : 'ON')]);
    if (u.centinela) chips.push(['', '👁️ Centinela']);
    $('chips').innerHTML = '';
    chips.forEach(([cls, txt]) => { const s = document.createElement('span'); s.className = 'chip ' + cls; s.textContent = txt; $('chips').appendChild(s); });
    $('estadoHora').textContent = (dormido ? '😴 Dormido · ' : '') + (u.t ? hace(u.t) : '');
    $('lockBadge').classList.toggle('open', !u.cerrado);
    $('car').classList.toggle('trunk', !!u.maletero);
    actualizarConduccion(u);
  }
  // ── Modo en marcha: velocidad en tiempo real + animación ──
  let pollMarcha = null, veloMostrada = 0, veloAnim = 0;
  // Solo se lee la velocidad si alguien está mirando: app visible y tocada en los últimos 2 minutos
  let ultimoToque = Date.now();
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => {
    const estabaPausado = Date.now() - ultimoToque >= 60000; ultimoToque = Date.now();
    if (estabaPausado && pollMarcha) { $('velo').classList.remove('pausa'); if (NET.usable()) leerEstado(false); }
  }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ultimoToque = Date.now(); });
  function actualizarConduccion(u) {
    const enMarcha = !dormido && u && (['D', 'R', 'N'].includes(u.marcha) || (u.velocidad || 0) > 0) && (Date.now() - (u.t || 0) < 60000);
    const car = $('car'), velo = $('velo');
    car.classList.toggle('moviendo', !!enMarcha);
    car.classList.toggle('atras', !!enMarcha && u.marcha === 'R');
    velo.classList.toggle('hidden', !enMarcha);
    if (!enMarcha) { if (pollMarcha) { clearInterval(pollMarcha); pollMarcha = null; } return; }
    const v = Math.max(0, u.velocidad || 0);
    $('veloMarcha').textContent = u.marcha || 'D';
    // ruedas y viento más rápidos cuanto más corre
    const giro = v < 1 ? 3 : Math.max(0.07, 2.2 / Math.sqrt(v));
    car.style.setProperty('--giro', giro.toFixed(3) + 's');
    car.style.setProperty('--viento', (v < 1 ? 3 : Math.max(0.25, 5 / Math.sqrt(v + 4))).toFixed(3) + 's');
    car.style.setProperty('--vfuerza', (v < 1 ? 0.15 : Math.min(1, 0.35 + v / 140)).toFixed(2));
    // número que sube o baja suave
    cancelAnimationFrame(veloAnim);
    const ini = veloMostrada, t0 = performance.now();
    const paso = (t) => { const k = Math.min(1, (t - t0) / 900); veloMostrada = Math.round(ini + (v - ini) * (1 - Math.pow(1 - k, 3))); $('veloNum').textContent = veloMostrada; if (k < 1) veloAnim = requestAnimationFrame(paso); };
    veloAnim = requestAnimationFrame(paso);
    if (!pollMarcha) pollMarcha = setInterval(() => {
      const activo = !document.hidden && Date.now() - ultimoToque < 60000;
      $('velo').classList.toggle('pausa', !activo);
      if (activo && NET.usable()) leerEstado(false);
    }, 30000);
  }
  async function leerEstado(despertar) {
    if (false && BLE.connected()) {
      try { const rm = await BLE.roundtrip(TC.statusRequest(), async (r) => { const st = TC.parseStatus(r); if (st) return { done: true, value: st }; }, 4000); pintarEstado(rm, rm.dormido); if (!NET.usable()) return; } catch (e) {}
    }
    if (!NET.usable()) return;
    $('btnRefrescar').classList.add('girando');
    try {
      const j = await api('estadoCompleto', { vin: LS.get('vin'), despertar: !!despertar });
      if (j.ultimo) pintarEstado(j.ultimo, j.dormido); else if (j.dormido) { dormido = true; $('estado').classList.remove('hidden'); $('estadoHora').textContent = '😴 Dormido · sin datos aún'; }
    } catch (e) { log('Estado: ' + e.message, 'e'); }
    finally { $('btnRefrescar').classList.remove('girando'); }
  }
  async function refrescar() {
    if (dormido && NET.usable() && !BLE.connected()) {
      if (!await confirmar('😴 El coche está dormido', '¿Lo despierto para ver el estado actual? Gasta un poco de crédito.', { ok: 'Despertar' })) return;
      lucas('busy', 'Despertando el coche…');
      $('btnRefrescar').classList.add('girando');
      const ok = await despertarCoche();
      await leerEstado(false);
      if (ok && !dormido) lucas('ok', '¡Aquí tienes el estado, jefe!'); else lucas('bad', NO_DESPIERTA);
    } else leerEstado(false);
  }

  // ---------- consumo (solo admin) ----------
  async function verUso() {
    try {
      const u = await api('uso');
      const pct = Math.max(0, Math.min(100, u.gasto / u.credito * 100));
      $('usoBox').innerHTML = '<div class="uso-barra"><i style="width:' + pct + '%"></i></div>' +
        '<p class="st ' + (u.queda > 2 ? 'ok' : 'no') + '">Te quedan unos ' + u.queda.toFixed(2) + ' $ de ' + u.credito + ' $ este mes</p>' +
        '<p class="hint">Órdenes: ' + u.cmd + ' · Consultas: ' + u.data + ' · Despertadas: ' + u.wake + ' · Gastado: ' + u.gasto.toFixed(3) + ' $</p>' +
        '<p class="hint">Es una estimación de LUCAS DRIVE. La cifra oficial está en developer.tesla.com → Ver facturación y uso.</p>';
    } catch (e) { $('usoBox').textContent = e.message; }
  }

  // ---------- emparejar Bluetooth ----------
  async function pairBle() {
    const vin = LS.get('vin'); if (!vin) return toast('Primero guarda el VIN');
    const btn = $('btnEmparejarBle'); btn.disabled = true;
    try {
      const pair = await getKey('ble', true);
      await BLE.connect(vin);
      lucas('busy', 'Toca la tarjeta-llave en la consola central 💳');
      $('stBle').textContent = 'Toca la tarjeta en la consola y acepta en la pantalla del coche…';
      await BLE.rawSend(await TC.addKeyRequest(pair, 3 /* conductor */, 7 /* Android */));
      // Comprueba cada 3 s si el coche ya conoce la llave
      for (let i = 0; i < 25; i++) {
        await sleep(3000);
        try {
          const s = new TC.Session(pair, vin, D.VCSEC);
          await hello(BLE, s, 2500);
          sessions['ble' + D.VCSEC] = s;
          LS.set('blePaired', true);
          lucas('ok', '¡Emparejado! Ya soy tu llave 🔑'); log('Llave Bluetooth emparejada', 'o');
          refreshSettings(); return;
        } catch (e) { if (!/KEY_NOT_ON_WHITELIST|no responde/.test(e.message)) log(e.message, 'e'); }
      }
      throw new Error('No se confirmó a tiempo. Vuelve a intentarlo');
    } catch (e) { lucas('bad', e.message); $('stBle').textContent = e.message; }
    finally { btn.disabled = false; }
  }

  // ---------- internet: configuración ----------
  async function configurar() {
    const clientId = $('inClientId').value.trim(), clientSecret = $('inClientSecret').value.trim();
    if (!clientId || !clientSecret) return toast('Rellena los dos campos');
    if (/^[A-Z]{2}\d{2}[\s\d]{10,}$/i.test(clientId) || /\s/.test(clientId)) return toast('Eso no parece un Client ID de Tesla (¿lo ha rellenado el navegador?)');
    try {
      const j = await api('configurar', { clientId, clientSecret, nombre: await pedirNombre() });
      if (j.token) LS.set('devToken', j.token);
      LS.set('admin', true);
      await getKey('net', true);
      $('inClientSecret').value = '';
      toast('Guardado en tu servidor ✔'); refreshSettings();
    } catch (e) { toast(e.message); }
  }
  function loginTesla() {
    const st = U.hex(U.rnd(12)); sessionStorage.setItem('ld.oauth', st);
    api('clientId').then(j => {
      const q = new URLSearchParams({ response_type: 'code', client_id: j.clientId, redirect_uri: REDIRECT, state: st, locale: 'es-ES', prompt_missing_scopes: 'true',
        scope: 'openid offline_access vehicle_device_data vehicle_location vehicle_cmds vehicle_charging_cmds' });
      location.href = 'https://auth.tesla.com/oauth2/v3/authorize?' + q;
    }).catch(e => toast(e.message));
  }
  async function oauthReturn() {
    const p = new URLSearchParams(location.search);
    if (!p.get('code') && !p.get('error')) return;
    history.replaceState(null, '', REDIRECT);
    if (p.get('error')) return toast('Tesla: ' + p.get('error'));
    if (p.get('state') !== sessionStorage.getItem('ld.oauth')) return toast('Respuesta de Tesla no válida');
    try {
      lucas('busy', 'Conectando con Tesla…');
      await api('loginTesla', { code: p.get('code'), redirect: REDIRECT });
      const v = await api('vehiculos');
      if (v.vehiculos && v.vehiculos.length && !LS.get('vin')) LS.set('vin', v.vehiculos[0].vin);
      lucas('ok', '¡Conectado con tu Tesla por internet! 🌐');
    } catch (e) { lucas('bad', e.message); }
    refreshSettings(); refreshLink();
  }
  async function verPem() {
    const pair = await getKey('net', true);
    const pem = await TC.publicPem(pair);
    $('pemBox').textContent = pem; $('pemBox').classList.remove('hidden');
    try { await navigator.clipboard.writeText(pem); toast('Llave pública copiada. Pégasela a Claude para publicarla'); } catch (e) {}
  }
  async function registrarDominio() {
    try { await api('registrarDominio'); toast('Dominio registrado en Tesla ✔'); } catch (e) { toast(e.message); }
  }
  async function cambiarLlave() {
    if (!await confirmar('¿Crear llave nueva?', 'Habrá que publicarla, registrar el dominio, emparejarla otra vez y volver a añadir los demás móviles.', { ok: 'Crear llave', tipo: 'rojo', img: 'img/lucas-error.webp' })) return;
    LS.del('netKey'); keys.net = null; LS.del('sess2'); LS.del('sess3'); sessions.net2 = sessions.net3 = null;
    await verPem(); toast('Llave nueva creada. Cópiala y pásamela para publicarla');
  }

  // ---------- dispositivos ----------
  async function listarDisp() {
    const box = $('listaDisp'); box.innerHTML = '';
    if (!LS.get('admin') || !LS.get('devToken')) { box.innerHTML = '<p class="hint">Solo el móvil principal ve la lista.</p>'; return; }
    try {
      const j = await api('dispositivos');
      j.dispositivos.forEach(d => {
        const it = document.createElement('div'); it.className = 'it';
        it.innerHTML = '<span></span><small></small>';
        it.querySelector('span').textContent = d.nombre + (d.admin ? ' ⭐' : '') + (d.yo ? ' (este)' : '');
        it.querySelector('small').textContent = d.ultimo ? new Date(d.ultimo).toLocaleDateString('es-ES') : '';
        if (!d.yo) {
          const p = document.createElement('button'); p.className = 'pausa' + (d.pausado ? ' off' : '');
          p.textContent = d.pausado ? '⏸ Pausado' : '▶ Activo';
          p.onclick = async () => { try { await api('pausar', { id: d.id, on: !d.pausado }); toast(d.pausado ? d.nombre + ' activado' : d.nombre + ' pausado'); listarDisp(); } catch (e) { toast(e.message); } };
          it.appendChild(p);
          const k = document.createElement('button'); k.className = 'pausa' + (d.arrancar ? '' : ' off');
          k.textContent = d.arrancar ? '🚗 Arranca: Sí' : '🚗 Arranca: No';
          k.onclick = async () => { try { await api('permisoArrancar', { id: d.id, on: !d.arrancar }); toast(d.nombre + (d.arrancar ? ' ya no puede arrancar' : ' ya puede arrancar')); listarDisp(); } catch (e) { toast(e.message); } };
          it.appendChild(k);
          const b = document.createElement('button'); b.textContent = 'Revocar';
          b.onclick = async () => { if (!await confirmar('¿Revocar ' + d.nombre + '?', 'Este móvil dejará de abrir el coche. Para volver a usarlo necesitará un QR nuevo.', { ok: 'Revocar', tipo: 'rojo', img: 'img/lucas-error.webp' })) return; try { await api('revocar', { id: d.id }); toast('Revocado'); listarDisp(); } catch (e) { toast(e.message); } };
          it.appendChild(b);
        }
        box.appendChild(it);
      });
    } catch (e) { box.innerHTML = '<p class="hint"></p>'; box.firstChild.textContent = e.message; }
  }
  async function nuevoDisp() {
    try {
      const pass = await preguntar('🔑 Contraseña para el invitado', 'Elige una contraseña. Se la pedirá el otro móvil al escanear el QR.', { tipo: 'text', placeholder: 'Mínimo 4 caracteres' }, { ok: 'Crear QR' });
      if (pass === null) return;
      if (pass.length < 4) return toast('Contraseña de 4 caracteres o más');
      const j = await api('crearAlta');
      const net = LS.get('netKey');
      const payload = { api: API(), code: j.code, vin: LS.get('vin'), key: net ? await TC.wrapSecret(net, pass) : null };
      const txt = REDIRECT + '#unir=' + encodeURIComponent('LDJ.' + btoa(JSON.stringify(payload)));
      const qr = qrcode(0, 'L'); qr.addData(txt); qr.make();
      $('qrBox').innerHTML = qr.createImgTag(6, 8) + '<p>Que lo escanee con la cámara de su móvil (válido 10 minutos)</p>';
      $('qrBox').classList.remove('hidden');
      try { await navigator.clipboard.writeText(txt); } catch (e) {}
    } catch (e) { toast(e.message); }
  }
  async function unirse(txt) {
    try {
      txt = (txt || '').trim();
      const m = txt.match(/#unir=(.+)$/); if (m) txt = decodeURIComponent(m[1]);
      if (!txt.startsWith('LDJ.')) throw new Error('Ese código no es de LUCAS DRIVE');
      const p = JSON.parse(atob(txt.slice(4)));
      if (p.api) LS.set('api', p.api);
      if (p.vin) LS.set('vin', p.vin);
      if (p.key) {
        const pass = await preguntar('🔑 Contraseña', 'Escribe la contraseña que te han dado para este mando.', { tipo: 'password', placeholder: 'Contraseña' }, { ok: 'Entrar' });
        if (pass === null) return;
        const jwk = await TC.unwrapSecret(p.key, pass || '');
        LS.set('netKey', jwk); keys.net = null;
      }
      const nombre = await pedirNombre(); LS.set('nombre', nombre);
      const j = await api('alta', { code: p.code, nombre });
      LS.set('devToken', j.token); LS.set('admin', false); LS.del('bleKey'); LS.del('blePaired'); LS.del('bioId'); aplicarRol();
      if (await BIO.registrar(LS.get('nombre') || deviceName())) toast('🔒 Mando protegido con tu huella o PIN');
      lucas('ok', '¡Este móvil ya es un mando! 🎮'); refreshSettings(); refreshLink();
    } catch (e) { toast(e.message); }
  }
  let camStream;
  async function escanear() {
    const v = $('cam');
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      v.srcObject = camStream; v.classList.remove('hidden'); await v.play();
      const det = ('BarcodeDetector' in window) ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
      if (!det && !window.jsQR) await loadScript('js/vendor/jsQR.js');
      const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      const tick = async () => {
        if (!camStream) return;
        let val = null;
        if (det) { const r = await det.detect(v).catch(() => []); if (r[0]) val = r[0].rawValue; }
        else if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); const d = cx.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height); if (r) val = r.data; }
        if (val) { pararCam(); unirse(val); } else requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { toast('No puedo abrir la cámara'); }
  }
  function pararCam() { if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; $('cam').classList.add('hidden'); }
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function pedirNombre() { const n = await preguntar('📱 Nombre de este móvil', 'Saldrá en el historial para saber quién usó el coche.', { valor: deviceName(), placeholder: 'Ej: Móvil de Ana' }, { ok: 'Guardar', cancelar: '' }); return (n || deviceName()).trim().slice(0, 40); }
  function deviceName() {
    const ua = navigator.userAgent;
    const m = ua.match(/Android [\d.]+; ([^;)]+)/); if (m) return m[1].replace(/Build.*/, '').trim();
    if (/iPhone/.test(ua)) return 'iPhone'; if (/iPad/.test(ua)) return 'iPad';
    if (/Windows/.test(ua)) return 'PC Windows'; if (/Mac/.test(ua)) return 'Mac'; return 'Dispositivo';
  }

  // ---------- ajustes ----------
  function openSheet() { $('sheet').classList.add('open'); refreshSettings(); }
  function closeSheet() { $('sheet').classList.remove('open'); pararCam(); }
  // ── Bloqueo con huella / PIN del propio móvil (admin e invitados) ──
  const protegido = () => !!(LS.get('devToken') || LS.get('bleKey') || LS.get('netKey'));
  const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const ub64u = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/') + '==='.slice((s.length+3)%4)), c => c.charCodeAt(0));
  const BIO = {
    bloqueado: false, ocultoDesde: 0, pidiendo: false,
    async disponible() { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; } },
    async registrar(nombre) {
      if (!await this.disponible()) return false;
      try {
        const c = await navigator.credentials.create({ publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: 'LUCAS DRIVE' },
          user: { id: crypto.getRandomValues(new Uint8Array(16)), name: nombre || 'invitado', displayName: nombre || 'Invitado' },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
          timeout: 60000 } });
        LS.set('bioId', b64u(c.rawId)); return true;
      } catch (e) { return false; }
    },
    bloquear() { if (!protegido() || !LS.get('bioId')) return; this.bloqueado = true; $('candado').classList.remove('hidden'); },
    async pedir() {
      if (!this.bloqueado || this.pidiendo) return;
      this.pidiendo = true; $('candadoMsg').textContent = 'Usa tu huella, cara o PIN del móvil';
      try {
        await navigator.credentials.get({ publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          allowCredentials: [{ type: 'public-key', id: ub64u(LS.get('bioId')) }],
          userVerification: 'required', timeout: 60000 } });
        this.bloqueado = false; $('candado').classList.add('hidden');
      } catch (e) { $('candadoMsg').textContent = 'No se ha podido comprobar. Toca para intentarlo otra vez'; }
      this.pidiendo = false;
    },
    async asegurar() {
      // invitados antiguos sin huella registrada: la registramos una vez
      if (!protegido()) return;
      if (!LS.get('bioId')) { if (await this.registrar(LS.get('nombre') || deviceName())) toast('🔒 Mando protegido con tu huella o PIN'); return; }
      this.bloquear(); this.pedir();
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) BIO.ocultoDesde = Date.now();
    else if (BIO.ocultoDesde && Date.now() - BIO.ocultoDesde > 60000) { BIO.bloquear(); BIO.pedir(); }
  });

  function aplicarRol() {
    const inv = invitado();
    $('btnArrancar').classList.toggle('hidden', inv && !LS.get('puedeArrancar'));
    const secBle = $('btnEmparejarBle').closest('.sec'); if (secBle) secBle.classList.add('hidden');
    $('seg').classList.add('hidden');
    const secVin = $('inVin').closest('.sec'); if (secVin) secVin.classList.toggle('hidden', inv);
    const secUnir = $('btnEscanear').closest('.sec'); if (secUnir) secUnir.classList.toggle('hidden', !!LS.get('devToken'));
  }
  async function refreshSettings() {
    aplicarRol();
    $('inVin').value = LS.get('vin', '');
    const bleOk = LS.get('blePaired');
    $('stBle').textContent = !BLE.supported() ? 'Este navegador no tiene Bluetooth web' : bleOk ? '✔ Este móvil está emparejado' : 'Sin emparejar';
    $('stBle').className = 'st ' + (bleOk ? 'ok' : 'no');
    const tok = LS.get('devToken'), admin = LS.get('admin');
    $('netSetup').classList.toggle('hidden', !!tok);
    $('netAdmin').classList.toggle('hidden', !(tok && admin));
    $('secDisp').classList.toggle('hidden', !(tok && admin));
    $('secHist').classList.toggle('hidden', !(tok && admin));
    if (!API()) { $('stNet').textContent = 'Servidor sin configurar'; $('stNet').className = 'st no'; return; }
    if (!tok) { $('stNet').textContent = 'Sin activar'; $('stNet').className = 'st no'; return; }
    try {
      const e = await api('estado');
      LS.set('puedeArrancar', !!e.arrancar); aplicarRol();
      $('stNet').textContent = e.tesla ? '✔ Conectado con Tesla' + (e.vehiculo ? ' · ' + e.vehiculo : '') : 'Falta iniciar sesión con Tesla';
      $('stNet').className = 'st ' + (e.tesla ? 'ok' : 'no');
    } catch (err) {
      $('stNet').textContent = err.message; $('stNet').className = 'st no';
      if (err.code === 'revocado') { LS.del('devToken'); LS.del('netKey'); refreshSettings(); }
    }
    if (admin) { listarDisp(); verUso(); }
  }

  // ---------- instalar y compartir ----------
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
  async function instalar() {
    if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; return; }
    if (/iPhone|iPad/.test(navigator.userAgent)) return toast('En iPhone: pulsa Compartir ⬆️ y luego «Añadir a pantalla de inicio»');
    if (matchMedia('(display-mode: standalone)').matches) return toast('Ya está instalada 👍');
    toast('Abre el menú ⋮ del navegador y pulsa «Instalar app»');
  }
  async function compartir() {
    const url = 'https://puntofibra.github.io/lucasdrive/', text = 'LUCAS DRIVE — mi mando neón para el coche 🚗⚡';
    if (navigator.share) { try { await navigator.share({ title: 'LUCAS DRIVE', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank');
  }

  // ---------- eventos ----------
  document.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => exec(b.dataset.cmd, b)));
  document.querySelectorAll('#seg button').forEach(b => {
    b.classList.toggle('on', b.dataset.mode === mode);
    b.addEventListener('click', () => { mode = b.dataset.mode; LS.set('mode', mode); document.querySelectorAll('#seg button').forEach(x => x.classList.toggle('on', x === b)); });
  });
  $('btnAjustes').onclick = openSheet; $('btnCerrarAjustes').onclick = closeSheet;
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
  $('btnGuardarVin').onclick = () => {
    const v = $('inVin').value.trim().toUpperCase();
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(v)) return toast('El VIN tiene 17 caracteres (sin I, O ni Q)');
    LS.set('vin', v); Object.keys(sessions).forEach(k => sessions[k] = null); toast('VIN guardado ✔');
  };
  $('btnEmparejarBle').onclick = pairBle;
  // ── Actualización automática ──
  const APP_V = 47;
  async function buscarActualizacion(manual) {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const j = await r.json();
      if (j.v > APP_V && sessionStorage.getItem('ld.upd') !== String(j.v)) {
        sessionStorage.setItem('ld.upd', String(j.v));
        toast('⬆️ Actualizando a la versión ' + j.v + '…');
        try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
        try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(x => x.update())); } catch (e) {}
        setTimeout(() => location.replace(REDIRECT + '?v=' + j.v + '#'), 800);
      } else if (manual) toast('✔ Ya tienes la última versión (v' + APP_V + ')');
    } catch (e) { if (manual) toast('No he podido comprobarlo, ¿hay internet?'); }
  }
  buscarActualizacion(false);
  setInterval(() => buscarActualizacion(false), 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarActualizacion(false); });
  $('btnActualizar').onclick = () => buscarActualizacion(true);
  const pintarVoz = () => { $('btnVoz').textContent = LS.get('voz', true) === false ? '🔇 Voz de Lucas: apagada' : '🔊 Voz de Lucas: encendida'; };
  pintarVoz();
  $('btnVoz').onclick = () => { LS.set('voz', LS.get('voz', true) === false); pintarVoz(); if (LS.get('voz', true)) hablar('¡Hola, jefe! Ya puedo hablar.'); else try { if (audioLucas) audioLucas.pause(); } catch (e) {} };
  $('btnBuscarTodo').onclick = () => { BLE.todo = true; pairBle(); };
  $('btnConfigurar').onclick = configurar;
  $('btnLoginTesla').onclick = loginTesla;
  $('btnVerPem').onclick = verPem;
  $('btnRegistrarDominio').onclick = registrarDominio;
  $('btnCambiarLlave').onclick = cambiarLlave;
  $('btnNuevoDisp').onclick = nuevoDisp;
  $('btnHistorial').onclick = verHistorial;
  $('btnRefrescar').onclick = refrescar;
  $('btnEscanear').onclick = escanear;
  $('btnUnirCodigo').onclick = () => unirse($('inCodigo').value);
  ['btnInstalar', 'btnInstalarMain'].forEach(id => $(id).onclick = instalar);
  ['btnCompartir', 'btnCompartirMain'].forEach(id => $(id).onclick = compartir);
  placeFire('idle'); startIdle();
  ['img/lucas-llave.webp', 'img/lucas-cargador.webp', 'img/lucas-error.webp', 'img/coche-2.webp', 'img/coche-3.webp'].forEach(u => { const i = new Image(); i.src = u; });
  if (/iPhone|iPad/.test(navigator.userAgent)) $('iosHint').textContent = 'En iPhone se instala desde Safari: Compartir ⬆️ → «Añadir a pantalla de inicio». El Bluetooth no funciona en iPhone; usa internet.';

  // ---------- arranque ----------
  (async () => {
    try {
      const j = await (await fetch('js/protos.json')).json();
      TC.init(j); ready = true;
    } catch (e) { lucas('bad', 'No pude cargar el protocolo'); return; }
    aplicarRol();
    $('candado').onclick = () => BIO.pedir();
    await BIO.asegurar();
    if (ultimo) pintarEstado(ultimo, false);
    if (LS.get('vin') && NET.usable()) leerEstado(false);
    if (invitado() && API()) api('estado').then(e => { LS.set('puedeArrancar', !!e.arrancar); aplicarRol(); }).catch(err => { if (err.code === 'revocado') { LS.del('devToken'); } });
    refreshLink();
    subirPendientes();
    await oauthReturn();
    if (location.hash.startsWith('#unir=')) {
      const code = location.hash; history.replaceState(null, '', REDIRECT);
      if (!LS.get('devToken') || await confirmar('Este móvil ya es un mando', '¿Unirlo de nuevo con este QR?', { ok: 'Unir de nuevo' })) { lucas('idle', '¡Bienvenido! Te uno al mando 🎮'); await unirse(code); }
    }
    if (!LS.get('vin')) lucas('idle', '¡Hola, jefe! Empieza en Ajustes ⚙️');
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
