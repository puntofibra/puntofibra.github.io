/**
 * @OnlyCurrentDoc
 * JAQUEBOT · FuturMovil · API para puntofibra.github.io/jaquebot
 * Cuentas (correo y contraseña, o Google), progreso, ranking y emparejamiento a dobles.
 * Va dentro de la hoja «jaquebot». Implementar > Aplicación web > Ejecutar como: Yo · Acceso: Cualquier usuario
 */
var APP = 'JAQUEBOT', WEB = 'https://puntofibra.github.io/jaquebot/', TZ = 'Europe/Madrid';
var GOOGLE_ID = '454055120059-nuhaop4r62urc3u036cc3grpqo71ulg7.apps.googleusercontent.com';

function doGet() { return HtmlService.createHtmlOutput('<a href="' + WEB + '" target="_top">JAQUEBOT</a>'); }
function doPost(e) {
  var r;
  try {
    var p = JSON.parse(e.postData.contents), A = { registro: registro_, entrar: entrar_, google: google_, salir: salir_, recuperar: recuperar_, restablecer: restablecer_,
      nombre: nombre_, sync: sync_, ranking: ranking_, borrar: borrar_, salaCrear: salaCrear_, salaVer: salaVer_, salaUnir: salaUnir_ };
    if (!A.hasOwnProperty(p.accion)) throw new Error('Acción desconocida');
    r = A[p.accion](p); r.ok = true;
  } catch (x) { r = { ok: false, error: String(x && x.message || x).replace(/^Error:\s*/, '') }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- utilidades ---------- */
var CAB = ['Id', 'Correo', 'Jugador', 'Clave', 'Sal', 'Google', 'Creado', 'Último acceso', 'Bloqueado', 'Sesiones', 'Estrellas', 'Supervivencia', 'Victorias online', 'Rivales ganados', 'Monedas', 'Progreso'];
var U = { id: 0, mail: 1, nom: 2, clave: 3, sal: 4, goo: 5, cre: 6, ult: 7, bloq: 8, ses: 9, est: 10, sup: 11, onl: 12, riv: 13, mon: 14, prog: 15 };
function hoja_(n, cab) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), h = ss.getSheetByName(n);
  if (!h) { h = ss.insertSheet(n); h.appendRow(cab); h.getRange(1, 1, 1, cab.length).setFontWeight('bold').setBackground('#0b1c20').setFontColor('#2df08c'); h.setFrozenRows(1); }
  return h;
}
function lee_(h, n) { var f = h.getLastRow(); return f > 1 ? h.getRange(2, 1, f - 1, n).getValues() : []; }
function hoy_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function dia_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v); }
function sha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function clave_(sal, pass) { var h = sal + pass; for (var i = 0; i < 150; i++) h = sha_(sal + h); return h; }
function mail_(e) { e = String(e || '').trim().toLowerCase(); if (!/^[a-z0-9][^\s@<>"',;]*@[^\s@<>"',;]+\.[a-z]{2,}$/.test(e) || e.length > 120) throw new Error('Ese correo no es válido'); return e; }
/* sin signos raros: así un nombre nunca se convierte en fórmula en la hoja */
function limpio_(n) { return String(n || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ._]/g, '').replace(/\s+/g, ' ').replace(/^[ ._]+/, '').trim().slice(0, 14); }
function pass_(p) { p = String(p || ''); if (p.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres'); if (p.length > 100) throw new Error('Contraseña demasiado larga'); return p; }
function freno_(k, max, seg) { var c = CacheService.getScriptCache(), n = Number(c.get('f_' + k) || 0); if (n >= max) throw new Error('Demasiados intentos. Espera unos minutos.'); c.put('f_' + k, String(n + 1), seg); }
function turno_(f) { var l = LockService.getScriptLock(); l.waitLock(20000); try { return f(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function num_(v, max) { v = Math.round(Number(v)); return v >= 0 ? Math.min(v, max) : 0; }

/* ---------- cuentas ---------- */
function tabla_() { var h = hoja_('Jugadores', CAB); return { h: h, f: lee_(h, CAB.length) }; }
function busca_(f, col, v) { v = String(v).toLowerCase(); for (var i = 0; i < f.length; i++) if (String(f[i][col]).toLowerCase() === v) return i; return -1; }
function guarda_(t, i) { t.h.getRange(i + 2, 1, 1, CAB.length).setValues([t.f[i]]); }
function abre_(t, i) {
  var r = t.f[i], s = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''), l = [];
  if (r[U.bloq]) throw new Error('Esta cuenta está bloqueada');
  try { l = JSON.parse(r[U.ses] || '[]'); } catch (x) { }
  l.push(sha_(s)); r[U.ses] = JSON.stringify(l.slice(-6)); r[U.ult] = new Date(); guarda_(t, i);
  return { ses: s, nombre: String(r[U.nom]), prog: prog_(r) };
}
function sesion_(s) {
  s = String(s || ''); if (s.length < 40) throw new Error('SESION');
  var h = sha_(s), t = tabla_();
  for (var i = 0; i < t.f.length; i++) if (String(t.f[i][U.ses]).indexOf(h) >= 0) { if (t.f[i][U.bloq]) throw new Error('Esta cuenta está bloqueada'); t.i = i; t.r = t.f[i]; return t; }
  throw new Error('SESION');
}
function alta_(t, mail, nom, clave, sal, goo) {
  t.f.push([Utilities.getUuid().slice(0, 13), mail, nom, clave, sal, goo ? 'g' + goo : '', new Date(), new Date(), '', '[]', 0, 0, 0, 0, 0, '{}']);
  t.h.appendRow(t.f[t.f.length - 1]); return t.f.length - 1;
}
function registro_(p) {
  var mail = mail_(p.email), nom = limpio_(p.nombre), pass = pass_(p.pass);
  if (nom.length < 2) throw new Error('Escribe un nombre de jugador de 2 letras o más');
  freno_('reg', 60, 3600);
  return turno_(function () {
    var t = tabla_();
    if (busca_(t.f, U.mail, mail) >= 0) throw new Error('Ya hay una cuenta con ese correo. Entra o recupera la contraseña.');
    if (busca_(t.f, U.nom, nom) >= 0) throw new Error('Ese nombre ya lo tiene otro jugador. Prueba con otro.');
    var sal = Utilities.getUuid(); return abre_(t, alta_(t, mail, nom, clave_(sal, pass), sal, ''));
  });
}
function entrar_(p) {
  var mail = mail_(p.email), pass = String(p.pass || '').slice(0, 100); freno_('in_' + sha_(mail), 10, 900);
  return turno_(function () {
    var t = tabla_(), i = busca_(t.f, U.mail, mail);
    if (i >= 0 && !t.f[i][U.clave]) throw new Error('Esta cuenta se creó con Google. Usa el botón de Google.');
    if (i < 0 || clave_(t.f[i][U.sal], pass) !== t.f[i][U.clave]) throw new Error('El correo o la contraseña no coinciden');
    return abre_(t, i);
  });
}
function google_(p) {
  freno_('goo', 200, 600);
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(p.credential || '')), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Google no ha podido confirmar tu cuenta');
  var g = JSON.parse(r.getContentText());
  if (g.aud !== GOOGLE_ID || String(g.email_verified) !== 'true') throw new Error('Cuenta de Google no válida');
  var mail = mail_(g.email);
  return turno_(function () {
    var t = tabla_(), i = busca_(t.f, U.mail, mail);
    if (i < 0) { var b = limpio_(g.given_name || g.name).slice(0, 11) || 'Jugador', nom = b, n = 2; while (busca_(t.f, U.nom, nom) >= 0) nom = b + (n++); i = alta_(t, mail, nom, '', '', g.sub); }
    else t.f[i][U.goo] = 'g' + g.sub;
    return abre_(t, i);
  });
}
function salir_(p) { return turno_(function () { var t; try { t = sesion_(p.ses); } catch (x) { return {}; } var h = sha_(p.ses); t.r[U.ses] = JSON.stringify(JSON.parse(t.r[U.ses] || '[]').filter(function (x) { return x !== h; })); guarda_(t, t.i); return {}; }); }
function recuperar_(p) {
  var mail = mail_(p.email); freno_('rec_' + sha_(mail), 4, 1800); freno_('rec', 60, 3600);
  if (busca_(tabla_().f, U.mail, mail) >= 0) {
    var c = String(100000 + parseInt(sha_(Utilities.getUuid()).slice(0, 8), 16) % 900000); CacheService.getScriptCache().put('rec_' + sha_(mail), c, 900);
    MailApp.sendEmail({ to: mail, name: APP, subject: 'Tu código de JAQUEBOT: ' + c, body: 'Tu código para cambiar la contraseña de JAQUEBOT es ' + c + '. Caduca en 15 minutos.',
      htmlBody: '<div style="font-family:Arial,sans-serif;background:#062328;color:#e2fff0;padding:32px;border-radius:18px;text-align:center"><h1 style="margin:0 0 14px">JAQUEBOT</h1><p>Tu código para cambiar la contraseña:</p><p style="font-size:40px;font-weight:bold;letter-spacing:9px;color:#2df08c;margin:12px 0">' + c + '</p><p>Caduca en 15 minutos. Si no lo has pedido tú, no hagas nada.</p></div>' });
  }
  return {};
}
function restablecer_(p) {
  var mail = mail_(p.email), pass = pass_(p.pass), k = 'rec_' + sha_(mail), c = CacheService.getScriptCache(); freno_('res_' + sha_(mail), 6, 1800);
  if (!c.get(k) || c.get(k) !== String(p.codigo || '').trim()) throw new Error('El código no es correcto o ha caducado');
  return turno_(function () { var t = tabla_(), i = busca_(t.f, U.mail, mail); if (i < 0) throw new Error('Cuenta no encontrada'); c.remove(k); t.f[i][U.sal] = Utilities.getUuid(); t.f[i][U.clave] = clave_(t.f[i][U.sal], pass); t.f[i][U.ses] = '[]'; return abre_(t, i); });
}
function nombre_(p) {
  var nom = limpio_(p.nombre); if (nom.length < 2) throw new Error('Escribe un nombre de 2 letras o más');
  return turno_(function () {
    var t = sesion_(p.ses), j = busca_(t.f, U.nom, nom); if (j >= 0 && j !== t.i) throw new Error('Ese nombre ya lo tiene otro jugador. Prueba con otro.');
    t.r[U.nom] = nom; guarda_(t, t.i); olvida_(); return { nombre: nom };
  });
}
function borrar_(p) {
  return turno_(function () { var t = sesion_(p.ses); t.h.deleteRow(t.i + 2); olvida_(); return {}; });
}

/* ---------- progreso: a aventura {'mundo-nivel':estrellas} · p peques · r practicados · d retos del día · s supervivencia · c rivales · o online · m monedas · k colección · e piezas y tablero puestos ---------- */
function prog_(r) { var p = {}; try { p = JSON.parse(r[U.prog] || '{}'); } catch (x) { } return { a: p.a || {}, p: p.p || {}, r: p.r || {}, d: p.d || {}, s: p.s || 0, c: p.c || {}, o: p.o || [0, 0, 0], m: p.m || 0, k: p.k || [], e: p.e || ['real', 'esmeralda'] }; }
function junta_(q, x, re, max) { for (var k in (x || {})) if (re.test(k)) { var v = num_(x[k], max); if (v) q[k] = Math.max(q[k] || 0, v); } }
function sync_(p) {
  var x = p.prog || {};
  return turno_(function () {
    var t = sesion_(p.ses), q = prog_(t.r); freno_('syn_' + t.r[U.id], 80, 600);
    junta_(q.a, x.a, /^[0-7]-\d{1,2}$/, 3); junta_(q.p, x.p, /^\d{1,2}$/, 3); junta_(q.r, x.r, /^(m[123]|t)$/, 99999); junta_(q.d, x.d, /^20\d\d-\d\d-\d\d$/, 3); junta_(q.c, x.c, /^\d{1,2}$/, 99999);
    var ds = Object.keys(q.d).sort(); while (ds.length > 400) delete q.d[ds.shift()];
    q.s = Math.max(q.s, num_(x.s, 9999)); if (Array.isArray(x.o)) q.o = [0, 1, 2].map(function (i) { return Math.max(q.o[i] || 0, num_(x.o[i], 99999)); });
    q.m = num_(x.m, 999999); if (Array.isArray(x.k)) x.k.slice(0, 60).forEach(function (i) { if (/^[a-z_]{1,20}$/.test(i) && q.k.indexOf(i) < 0) q.k.push(i); });
    if (Array.isArray(x.e) && /^[a-z]{1,20}$/.test(x.e[0]) && /^[a-z]{1,20}$/.test(x.e[1])) q.e = [x.e[0], x.e[1]];
    var su = function (o) { return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); };
    t.r[U.est] = su(q.a) + su(q.p); t.r[U.sup] = q.s; t.r[U.onl] = q.o[0]; t.r[U.riv] = Object.keys(q.c).length; t.r[U.mon] = q.m; t.r[U.prog] = JSON.stringify(q); t.r[U.ult] = new Date(); guarda_(t, t.i);
    olvida_(); return { prog: q, nombre: String(t.r[U.nom]) };
  });
}

/* ---------- ranking: solo salen nombre de jugador y marcas, nunca el correo ---------- */
function olvida_() { CacheService.getScriptCache().remove('rk'); }
function listas_() {
  var c = CacheService.getScriptCache(), g = c.get('rk'); if (g) return JSON.parse(g); var f = tabla_().f.filter(function (r) { return !r[U.bloq]; });
  var l = function (k) { return f.filter(function (r) { return Number(r[k]) > 0; }).map(function (r) { return [r[U.id], String(r[U.nom]), Number(r[k])]; }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 500); };
  g = { general: l(U.est), super: l(U.sup), online: l(U.onl) }; try { c.put('rk', JSON.stringify(g), 120); } catch (x) { } return g;
}
function ranking_(p) {
  var L = listas_(), id = '', f = function (l) { var i = -1; if (id) l.some(function (r, k) { if (r[0] === id) { i = k; return true; } }); return { top: l.slice(0, 10).map(function (r) { return r.slice(1); }), yo: i < 0 ? null : { p: i + 1, r: l[i].slice(1) }, de: l.length }; };
  if (p.ses) try { id = sesion_(p.ses).r[U.id]; } catch (x) { }
  return { general: f(L.general), super: f(L.super), online: f(L.online) };
}

/* ---------- a dobles: solo guarda la invitación; la partida va directa entre los dos móviles ---------- */
function sdp_(s) { s = String(s || ''); if (s.length < 50 || s.length > 45000) throw new Error('Datos de conexión no válidos'); return s; }
function cod_(c) { return 'sala_' + String(c || '').toUpperCase().replace(/[^A-Z]/g, ''); }
function sala_(c) { var s = CacheService.getScriptCache().get(cod_(c)); if (!s) throw new Error('Esa partida no existe o ha caducado'); return JSON.parse(s); }
function salaCrear_(p) {
  freno_('sala', 200, 600); var s = sdp_(p.sdp), c = CacheService.getScriptCache(), abc = 'ABDEFGHJKLMNPQRSTUVWXYZ', k;
  do { k = ''; for (var i = 0; i < 4; i++) k += abc[Math.floor(Math.random() * abc.length)]; } while (c.get(cod_(k)));
  c.put(cod_(k), JSON.stringify({ o: s, hn: limpio_(p.nombre), a: '', gn: '' }), 900); return { code: k };
}
function salaVer_(p) { var s = sala_(p.code); if (p.rol === 'host') return { a: s.a, gn: s.gn }; if (s.a) throw new Error('Esa partida ya está completa'); return { o: s.o, hn: s.hn }; }
function salaUnir_(p) { freno_('salaU', 200, 600); var d = sdp_(p.sdp); return turno_(function () { var s = sala_(p.code); if (s.a) throw new Error('Esa partida ya está completa'); s.a = d; s.gn = limpio_(p.nombre); CacheService.getScriptCache().put(cod_(p.code), JSON.stringify(s), 900); return {}; }); }

/* Ejecutar una vez desde el editor: crea las hojas y pide los permisos */
function preparar() { tabla_(); MailApp.getRemainingDailyQuota(); UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true }); }
