/* COLONIA LUCAS · FuturMovil · servidor del juego (Apps Script)
   Cuentas, partida en la nube, ranking y panel de administrador.
   Implementar como aplicación web · Ejecutar como: Yo · Acceso: Cualquier usuario */

var APP_NAME = 'COLONIA LUCAS';
var SHEET_ID = '1c_gbr8rkQg5b8o5sjlc6ayFjrrqBxzDT5GYrVKyV6l8';
var PUBLIC_BASE_URL = 'https://puntofibra.github.io/colonialucas/';
var ADMIN_EMAIL = 'futurmovil.com@gmail.com';
var GOOGLE_CLIENT_ID = '454055120059-nuhaop4r62urc3u036cc3grpqo71ulg7.apps.googleusercontent.com';
var TZ = 'Europe/Madrid';

var AJUSTES_DEF = {
  banner: '',          // aviso que sale en el menú
  mant: false,         // modo mantenimiento
  mantMsg: 'Lucas está en el taller. Vuelve en un rato.'
};

/* ═════════════════ ENTRADA ═════════════════ */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.accion) return responder_(manejar_(p), p.callback);
  return HtmlService.createHtmlOutput('<meta http-equiv="refresh" content="0;url=' + PUBLIC_BASE_URL + '">COLONIA LUCAS');
}
function doPost(e) {
  var p = {};
  try { p = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { }
  return responder_(manejar_(p));
}
function responder_(out, cb) {
  var j = JSON.stringify(out);
  if (cb && /^[\w.]+$/.test(cb)) return ContentService.createTextOutput(cb + '(' + j + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(j).setMimeType(ContentService.MimeType.JSON);
}

function manejar_(p) {
  try {
    var a = String(p.accion || ''), r;
    switch (a) {
      case 'config':      r = { cfg: cfgPub_() }; break;
      case 'registro':    r = registrar_(p); break;
      case 'entrar':      r = entrar_(p); break;
      case 'google':      r = google_(p); break;
      case 'yo':          r = { user: pubUser_(sesion_(p.ses)) }; break;
      case 'salir':       r = salir_(p); break;
      case 'recuperar':   r = recuperar_(p); break;
      case 'restablecer': r = restablecer_(p); break;
      case 'cargar':      r = cargar_(p); break;
      case 'guardar':     r = guardar_(p); break;
      case 'ranking':     r = ranking_(p); break;
      case 'borrarCuenta': r = borrarCuenta_(p); break;
      case 'admLlave':    r = adminLlave_(p); break;
      case 'admTotp':     r = adminTotp_(p); break;
      case 'adm':         r = admin_(p); break;
      default: throw new Error('Acción desconocida');
    }
    r = r || {};
    if (r.ok === undefined) r.ok = true;
    return r;
  } catch (e) {
    return { ok: false, error: String(e && e.message || e).replace(/^Error:\s*/, '') };
  }
}

/* ═════════════════ AJUSTES ═════════════════ */

function cfg_() {
  var c = {}; try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty('cfg') || '{}'); } catch (e) { }
  return Object.assign({}, AJUSTES_DEF, c);
}
function guardaCfg_(c) { PropertiesService.getScriptProperties().setProperty('cfg', JSON.stringify(c)); }
function cfgPub_() { var c = cfg_(); return { banner: c.banner, mant: c.mant, mantMsg: c.mantMsg }; }

/* ═════════════════ UTILIDADES ═════════════════ */

function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function hoja_(nombre, cab) {
  var ss = ss_(), sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.appendRow(cab); sh.getRange(1, 1, 1, cab.length).setFontWeight('bold').setBackground('#0b1328').setFontColor('#17ff5f');
    sh.setFrozenRows(1);
  }
  return sh;
}
function hoy_(d) { return Utilities.formatDate(d || new Date(), TZ, 'yyyy-MM-dd'); }
function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function limpiaEmail_(e) { return String(e || '').trim().toLowerCase(); }
function emailOk_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function freno_(clave, max, seg) {
  var c = CacheService.getScriptCache(), k = 'fr_' + clave, n = Number(c.get(k) || 0);
  if (n >= max) throw new Error('Demasiados intentos. Espera unos minutos.');
  c.put(k, String(n + 1), seg);
}
function lockU_(fn) { var l = LockService.getScriptLock(); l.waitLock(15000); try { return fn(); } finally { l.releaseLock(); } }
function err_(m) { throw new Error(m); }

/* ═════════════════ USUARIOS ═════════════════ */

var U = { Id: 0, Email: 1, Nombre: 2, Hash: 3, Sal: 4, Google: 5, Creado: 6, Ultimo: 7, Bloqueado: 8, Tokens: 9,
          Nivel: 10, Combate: 11, Poder: 12, Rev: 13, Guardado: 14 };
var U_CAB = ['Id', 'Email', 'Nombre', 'Hash', 'Sal', 'Google', 'Creado', 'Último acceso', 'Bloqueado', 'Sesiones',
             'Nivel colonia', 'Combate', 'Poder', 'Revisión', 'Último guardado'];

function usuarios_() {
  var sh = hoja_('Usuarios', U_CAB), n = sh.getLastRow();
  if (sh.getLastColumn() < U_CAB.length) sh.getRange(1, 1, 1, U_CAB.length).setValues([U_CAB]);
  var rows = n > 1 ? sh.getRange(2, 1, n - 1, U_CAB.length).getValues() : [];
  return { sh: sh, rows: rows };
}
function guardaFila_(sh, i, row) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); }
function buscar_(rows, col, v) { for (var i = 0; i < rows.length; i++) if (String(rows[i][col]).toLowerCase() === String(v).toLowerCase()) return i; return -1; }
function nuevaFila_(email, nombre, hash, sal, google) {
  return ['U' + Date.now().toString(36), email, nombre, hash, sal, google, new Date(), new Date(), '', '[]', 0, 0, 0, 0, ''];
}
function nombreLibre_(rows, nombre, salvo) {
  for (var i = 0; i < rows.length; i++) if (i !== salvo && String(rows[i][U.Nombre]).toLowerCase() === nombre.toLowerCase()) return false;
  return true;
}

function nuevaSesion_(sh, i, row) {
  var t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().slice(0, 8);
  var list = []; try { list = JSON.parse(row[U.Tokens] || '[]'); } catch (e) { }
  list.push(t); if (list.length > 6) list = list.slice(-6);
  row[U.Tokens] = JSON.stringify(list);
  row[U.Ultimo] = new Date();
  guardaFila_(sh, i, row);
  CacheService.getScriptCache().put('ses_' + t, row[U.Email], 21600);
  return { ses: t, user: pubUser_(userObj_(row)) };
}
function userObj_(row) {
  return { email: row[U.Email], nombre: String(row[U.Nombre]), bloqueado: !!row[U.Bloqueado], nivel: Number(row[U.Nivel] || 0),
           combate: Number(row[U.Combate] || 0), poder: Number(row[U.Poder] || 0), rev: Number(row[U.Rev] || 0) };
}
function pubUser_(u) { return { email: u.email, nombre: u.nombre, admin: u.email === ADMIN_EMAIL, nivel: u.nivel, combate: u.combate, poder: u.poder }; }

function sesion_(t) {
  t = String(t || '');
  if (t.length < 20) throw new Error('SESION');
  var email = CacheService.getScriptCache().get('ses_' + t);
  var f = usuarios_(), i = -1;
  if (email) i = buscar_(f.rows, U.Email, email);
  if (i < 0) {
    for (var k = 0; k < f.rows.length; k++) { if (String(f.rows[k][U.Tokens] || '').indexOf(t) >= 0) { i = k; break; } }
    if (i < 0) throw new Error('SESION');
    CacheService.getScriptCache().put('ses_' + t, f.rows[i][U.Email], 21600);
  }
  var u = userObj_(f.rows[i]);
  if (u.bloqueado) throw new Error('Tu cuenta está bloqueada');
  u.fila = i; u.f = f;
  return u;
}

function registrar_(p) {
  var email = limpiaEmail_(p.email), nombre = String(p.nombre || '').replace(/[<>"]/g, '').replace(/^[=+\-@'\s]+/, '').trim().slice(0, 16), pass = String(p.pass || '');
  if (!emailOk_(email)) throw new Error('Correo no válido');
  if (nombre.length < 2) throw new Error('Elige un nombre de jugador');
  if (pass.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres');
  freno_('reg', 30, 3600);
  return lockU_(function () {
    var f = usuarios_();
    if (buscar_(f.rows, U.Email, email) >= 0) throw new Error('Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.');
    if (!nombreLibre_(f.rows, nombre, -1)) throw new Error('Ese nombre de jugador ya existe. Prueba con otro.');
    var sal = Utilities.getUuid();
    var row = nuevaFila_(email, nombre, sha_(sal + pass), sal, '');
    f.sh.appendRow(row);
    return nuevaSesion_(f.sh, f.rows.length, row);
  });
}
function entrar_(p) {
  var email = limpiaEmail_(p.email), pass = String(p.pass || '');
  freno_('in_' + email, 10, 900);
  return lockU_(function () {
    var f = usuarios_(), i = buscar_(f.rows, U.Email, email);
    if (i < 0) throw new Error('No hay ninguna cuenta con ese correo');
    var row = f.rows[i];
    if (!row[U.Hash]) throw new Error('Esta cuenta se creó con Google: usa el botón de Google o recupera la contraseña');
    if (sha_(row[U.Sal] + pass) !== row[U.Hash]) throw new Error('Contraseña incorrecta');
    if (row[U.Bloqueado]) throw new Error('Tu cuenta está bloqueada');
    return nuevaSesion_(f.sh, i, row);
  });
}
function google_(p) {
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(p.credential || ''), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('No se pudo verificar tu cuenta de Google');
  var info = JSON.parse(r.getContentText());
  if (info.aud !== GOOGLE_CLIENT_ID || String(info.email_verified) !== 'true') throw new Error('Cuenta de Google no válida');
  var email = limpiaEmail_(info.email);
  return lockU_(function () {
    var f = usuarios_(), i = buscar_(f.rows, U.Email, email);
    if (i >= 0) {
      if (f.rows[i][U.Bloqueado]) throw new Error('Tu cuenta está bloqueada');
      f.rows[i][U.Google] = info.sub; return nuevaSesion_(f.sh, i, f.rows[i]);
    }
    var base = String(info.given_name || info.name || email.split('@')[0]).replace(/[<>"]/g, '').replace(/^[=+\-@'\s]+/, '').slice(0, 13) || 'Jugador', nombre = base, n = 2;
    while (!nombreLibre_(f.rows, nombre, -1)) nombre = base + (n++);
    var row = nuevaFila_(email, nombre, '', '', info.sub);
    f.sh.appendRow(row);
    return nuevaSesion_(f.sh, f.rows.length, row);
  });
}
function salir_(p) {
  CacheService.getScriptCache().remove('ses_' + p.ses);
  try {
    lockU_(function () {
      var f = usuarios_();
      for (var i = 0; i < f.rows.length; i++) {
        var s = String(f.rows[i][U.Tokens] || '');
        if (s.indexOf(p.ses) >= 0) {
          var l = JSON.parse(s).filter(function (x) { return x !== p.ses; });
          f.sh.getRange(i + 2, U.Tokens + 1).setValue(JSON.stringify(l)); break;
        }
      }
    });
  } catch (e) { }
  return {};
}
function recuperar_(p) {
  var email = limpiaEmail_(p.email);
  freno_('rec_' + email, 4, 1800);
  var f = usuarios_();
  if (buscar_(f.rows, U.Email, email) < 0) throw new Error('No hay ninguna cuenta con ese correo');
  var code = String(100000 + Math.floor(Math.random() * 900000));
  CacheService.getScriptCache().put('rec_' + email, code, 900);
  MailApp.sendEmail({
    to: email, name: APP_NAME, subject: 'Tu código para COLONIA LUCAS: ' + code,
    htmlBody: '<div style="font-family:Arial;background:#05060f;color:#e9f4ff;padding:30px;border-radius:16px;text-align:center">' +
      '<h1 style="color:#17ff5f;letter-spacing:3px">COLONIA LUCAS</h1><p>Tu código para cambiar la contraseña es:</p>' +
      '<div style="font-size:38px;font-weight:bold;letter-spacing:10px;color:#22e4ff">' + code + '</div>' +
      '<p style="color:#8aa0bf">Caduca en 15 minutos. Si no lo has pedido tú, ignora este correo.</p></div>'
  });
  return {};
}
function restablecer_(p) {
  var email = limpiaEmail_(p.email), pass = String(p.pass || '');
  freno_('res_' + email, 8, 1800);
  var code = CacheService.getScriptCache().get('rec_' + email);
  if (!code || code !== String(p.codigo || '').trim()) throw new Error('Código incorrecto o caducado');
  if (pass.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres');
  return lockU_(function () {
    var f = usuarios_(), i = buscar_(f.rows, U.Email, email);
    if (i < 0) throw new Error('Cuenta no encontrada');
    var sal = Utilities.getUuid();
    f.rows[i][U.Sal] = sal; f.rows[i][U.Hash] = sha_(sal + pass);
    CacheService.getScriptCache().remove('rec_' + email);
    return nuevaSesion_(f.sh, i, f.rows[i]);
  });
}

/* ═════════════════ LA COLONIA EN LA NUBE ═════════════════ */

var C_CAB = ['Email', 'Datos', 'Actualizado'];
var EDIF = ['base','gen1','cha1','alm','min1','tal','lab','gen2','cha2','min2','gen3','cha3','min3','han','min4','cha4','gen4'];
var HER = { lucas: [560, 44, 1.15], chispas: [820, 28, 1.3], byte: [430, 32, 1.35], rojo: [420, 58, 1], blue: [640, 50, 1.15], dorado: [560, 74, 1.05] };

function colonias_() { return hoja_('Colonias', C_CAB); }
function filaColonia_(sh, email) {
  var n = sh.getLastRow(); if (n < 2) return 0;
  var v = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).toLowerCase() === email) return i + 2;
  return 0;
}
function leeColonia_(email) {
  var sh = colonias_(), i = filaColonia_(sh, email); if (!i) return null;
  try { return JSON.parse(sh.getRange(i, 2).getValue()); } catch (e) { return null; }
}
function num_(x, max) { x = Number(x); if (!isFinite(x) || x < 0 || x > max) err_('Partida no válida'); return x; }
function ent_(x, max) { x = num_(x, max); if (x !== Math.floor(x)) err_('Partida no válida'); return x; }

/* Comprueba la partida que manda el móvil y se queda solo con lo que conocemos */
function limpiaDatos_(d) {
  if (typeof d === 'string') { if (d.length > 20000) err_('Partida demasiado grande'); d = JSON.parse(d); }
  if (!d || d.v !== 1 || !d.b || !d.b.base) err_('Partida no válida');
  var base = ent_(d.b.base.l, 20), b = {}, h = {}, ids = Object.keys(HER); if (base < 1) err_('Partida no válida');
  EDIF.forEach(function (id) {
    var e = d.b[id]; if (!e) return; var o = { l: ent_(e.l, id === 'base' ? 20 : base), t: num_(e.t, 9e12) };
    if (e.up) { o.up = num_(e.up, 9e12); o.d = num_(e.d, 9e9); } b[id] = o;
  });
  ids.forEach(function (id) { var e = (d.h || {})[id]; if (e) { h[id] = { l: ent_(e.l, base * 5), s: ent_(e.s, 5), f: ent_(e.f, 1e6) }; if (h[id].l < 1) err_('Partida no válida'); } });
  if (!h.lucas) err_('Partida no válida');
  var eq = (d.eq || []).filter(function (id, i, a) { return h[id] && a.indexOf(id) === i; }).slice(0, 5); if (!eq.length) eq = ['lucas'];
  return { v: 1, ch: num_(d.ch, 1e15), en: num_(d.en, 1e15), cr: num_(d.cr, 1e15), b: b,
    z: [0, 1, 2, 3, 4].filter(function (i) { return i === 0 || (d.z || []).indexOf(i) >= 0; }),
    m: ent_(d.m || 0, 999), dia: String(d.dia || '').slice(0, 10), racha: ent_(d.racha || 0, 1e5), son: d.son ? 1 : 0, rec: ent_(d.rec || 0, 1e9), met: ent_(d.met || 0, 1e9),
    ult: num_(d.ult || 0, 9e12), h: h, eq: eq, et: ent_(d.et || 0, 999), auto: d.auto ? 1 : 0, vel: d.vel === 2 ? 2 : 1 };
}
function poder_(d) {
  var han = d.b.han ? d.b.han.l : 0;
  return Math.round(d.eq.reduce(function (a, id) {
    var x = HER[id], y = d.h[id], k = Math.pow(1.09, y.l - 1) * (1 + y.s * 0.15) * (1 + han * 0.04);
    return a + Math.sqrt(x[0] * k * x[1] * k / x[2]) * 2;
  }, 0));
}
function cargar_(p) { var u = sesion_(p.ses); return { user: pubUser_(u), rev: u.rev, datos: u.rev ? leeColonia_(u.email) : null }; }

function guardar_(p) {
  var u = sesion_(p.ses), d = limpiaDatos_(p.datos);
  freno_('gu_' + u.email, 60, 600);
  return lockU_(function () {
    var f = usuarios_(), i = buscar_(f.rows, U.Email, u.email); if (i < 0) err_('SESION');
    var row = f.rows[i], rev = Number(row[U.Rev] || 0);
    if (rev && !p.forzar && Number(p.rev) !== rev) return { conflicto: true, rev: rev, datos: leeColonia_(u.email) };
    if (rev && row[U.Guardado] instanceof Date) {   // nadie supera cien combates en un minuto
      var seg = Math.max(0, (Date.now() - row[U.Guardado].getTime()) / 1000);
      if (!p.forzar && d.et - Number(row[U.Combate] || 0) > 5 + seg / 3) err_('Partida no válida');
    }
    var sh = colonias_(), n = filaColonia_(sh, u.email), fila = [u.email, JSON.stringify(d), new Date()];
    if (n) sh.getRange(n, 1, 1, 3).setValues([fila]); else sh.appendRow(fila);
    f.sh.getRange(i + 2, U.Nivel + 1, 1, 5).setValues([[d.b.base.l, d.et, poder_(d), rev + 1, new Date()]]);
    return { rev: rev + 1 };
  });
}
function borrarCuenta_(p) {
  var u = sesion_(p.ses); if (u.email === ADMIN_EMAIL) err_('La cuenta del administrador no se puede borrar desde el juego');
  return lockU_(function () {
    var sh = colonias_(), n = filaColonia_(sh, u.email); if (n) sh.deleteRow(n);
    var f = usuarios_(), i = buscar_(f.rows, U.Email, u.email); if (i >= 0) f.sh.deleteRow(i + 2);
    var c = CacheService.getScriptCache(); c.remove('ses_' + p.ses); c.remove('rk'); return {};
  });
}

/* ═════════════════ RANKING ═════════════════ */

function ranking_(p) {
  var c = CacheService.getScriptCache(), raw = c.get('rk'), rk = null, yo = null;
  if (raw) { try { rk = JSON.parse(raw); } catch (e) { } }
  if (!rk || p.ses) {
    var l = usuarios_().rows.filter(function (r) { return Number(r[U.Rev]) > 0 && !r[U.Bloqueado]; })
      .map(function (r) { return { e: r[U.Email], n: String(r[U.Nombre]), l: Number(r[U.Nivel] || 0), c: Number(r[U.Combate] || 0), p: Number(r[U.Poder] || 0) }; });
    var orden = { c: function (a, b) { return b.c - a.c || b.p - a.p; }, p: function (a, b) { return b.p - a.p || b.c - a.c; }, l: function (a, b) { return b.l - a.l || b.p - a.p; } };
    var mail = ''; if (p.ses) { try { mail = sesion_(p.ses).email; } catch (e) { } }
    rk = { total: l.length }; yo = {};
    Object.keys(orden).forEach(function (k) {
      l.sort(orden[k]); rk[k] = l.slice(0, 50).map(function (x) { return { n: x.n, l: x.l, c: x.c, p: x.p }; });
      if (mail) for (var i = 0; i < l.length; i++) if (l[i].e === mail) { yo[k] = i + 1; break; }
    });
    try { c.put('rk', JSON.stringify(rk), 60); } catch (e) { }
  }
  return { ranking: rk, yo: yo };
}

/* ═════════════════ PANEL ADMIN ═════════════════ */

function tokenAdmin_() {
  var t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().slice(0, 8);
  CacheService.getScriptCache().put('adm_' + t, '1', 14400);
  return t;
}
function esAdminTk_(t) { return !!t && CacheService.getScriptCache().get('adm_' + t) === '1'; }
function llaves_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('llaves') || '[]'); } catch (e) { return []; } }
function compruebaLlave_(llave, ses) {
  llave = String(llave || '').toLowerCase().replace(/[^0-9a-f]/g, '');
  if (llave.length < 6) throw new Error('Llave no válida');
  var list = llaves_(), h = sha_('colonialucas|' + llave);
  if (!list.length) {
    var esAdm = false; try { esAdm = sesion_(ses).email === ADMIN_EMAIL; } catch (e) { }
    if (!esAdm) throw new Error('Para registrar tu primera llave, inicia sesión antes con ' + ADMIN_EMAIL);
    list.push(h); PropertiesService.getScriptProperties().setProperty('llaves', JSON.stringify(list));
    return 'nueva';
  }
  if (list.indexOf(h) < 0) throw new Error('Esta llave no está autorizada');
  return 'ok';
}
function adminLlave_(p) {
  freno_('admllave', 10, 600);
  var r = compruebaLlave_(p.llave, p.ses);
  return { adm: tokenAdmin_(), nueva: r === 'nueva' };
}
function adminTotp_(p) {
  freno_('admtotp', 8, 600);
  var sec = PropertiesService.getScriptProperties().getProperty('totp');
  if (!sec) throw new Error('Google Authenticator aún no está configurado (actívalo desde el panel)');
  if (!totpOk_(sec, String(p.codigo || '').trim())) throw new Error('Código incorrecto');
  return { adm: tokenAdmin_() };
}
function b32bytes_(s) {
  var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bits = '', out = [];
  s.replace(/=+$/, '').toUpperCase().split('').forEach(function (ch) { var v = abc.indexOf(ch); if (v >= 0) bits += ('00000' + v.toString(2)).slice(-5); });
  for (var i = 0; i + 8 <= bits.length; i += 8) { var v = parseInt(bits.substr(i, 8), 2); out.push(v > 127 ? v - 256 : v); }
  return out;
}
function totpOk_(sec, code) {
  if (!/^\d{6}$/.test(code)) return false;
  var key = b32bytes_(sec), t = Math.floor(Date.now() / 30000);
  for (var d = -1; d <= 1; d++) {
    var c = t + d, msg = [];
    for (var i = 7; i >= 0; i--) { var v = c & 255; msg[i] = v > 127 ? v - 256 : v; c = Math.floor(c / 256); }
    var h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg, key).map(function (b) { return b & 255; });
    var o = h[19] & 15;
    var n = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000;
    if (('000000' + n).slice(-6) === code) return true;
  }
  return false;
}

function admin_(p) {
  if (!esAdminTk_(p.adm)) throw new Error('ADMIN');
  var op = String(p.op || ''), d = p.d || {}, c = cfg_(), pr = PropertiesService.getScriptProperties();
  if (op === 'resumen') {
    return { ajustes: c, llaves: llaves_().length, totp: !!pr.getProperty('totp'),
      usuarios: usuarios_().rows.map(function (r) { var u = userObj_(r); return { email: u.email, nombre: u.nombre, nivel: u.nivel, combate: u.combate, poder: u.poder, bloq: u.bloqueado, ultimo: r[U.Ultimo] }; }).sort(function (a, b) { return b.combate - a.combate; }) };
  }
  if (op === 'ajustes') { c.banner = String(d.banner || '').slice(0, 200); c.mant = !!d.mant; c.mantMsg = String(d.mantMsg || '').slice(0, 200) || AJUSTES_DEF.mantMsg; guardaCfg_(c); return { ajustes: c }; }
  if (op === 'bloquear') {
    return lockU_(function () {
      var f = usuarios_(), i = buscar_(f.rows, U.Email, limpiaEmail_(d.email));
      if (i < 0) throw new Error('Usuario no encontrado');
      if (f.rows[i][U.Email] === ADMIN_EMAIL) throw new Error('No puedes bloquear al administrador');
      f.sh.getRange(i + 2, U.Bloqueado + 1).setValue(d.bloq ? 'SI' : '');
      CacheService.getScriptCache().remove('rk'); return {};
    });
  }
  if (op === 'totpNuevo') {
    var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', s = '';
    var az = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
    for (var i = 0; i < 32; i++) s += abc[az[i] & 31];
    pr.setProperty('totp', s); return { secreto: s };
  }
  if (op === 'totpQuitar') { pr.deleteProperty('totp'); return {}; }
  if (op === 'llavesBorrar') { pr.deleteProperty('llaves'); return {}; }
  throw new Error('Operación desconocida');
}

/* Ejecutar una vez desde el editor para crear las hojas y dar permisos */
function setupInicial() {
  usuarios_(); colonias_();
  Logger.log('Hojas listas · correos disponibles hoy: ' + MailApp.getRemainingDailyQuota() + ' · Google: ' + UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true }).getResponseCode());
}
