/**
 * @OnlyCurrentDoc
 * LUCASDOKU · FuturMovil · API para puntofibra.github.io/lucasdoku
 * Cuentas (correo y contraseña, o Google), progreso, ranking y emparejamiento multijugador.
 * Va dentro de la hoja «lucasdoku». Implementar > Aplicación web > Ejecutar como: Yo · Acceso: Cualquier usuario
 */
var APP = 'LUCASDOKU', WEB = 'https://puntofibra.github.io/lucasdoku/', TZ = 'Europe/Madrid', NIVELES = 1000;
var GOOGLE_ID = '454055120059-nuhaop4r62urc3u036cc3grpqo71ulg7.apps.googleusercontent.com';

function doGet() { return HtmlService.createHtmlOutput('<a href="' + WEB + '" target="_top">LUCASDOKU</a>'); }
function doPost(e) {
  var r;
  try {
    var p = JSON.parse(e.postData.contents), A = { registro: registro_, entrar: entrar_, google: google_, salir: salir_, recuperar: recuperar_, restablecer: restablecer_,
      nombre: nombre_, sync: sync_, ranking: ranking_, borrar: borrar_, salaCrear: salaCrear_, salaVer: salaVer_, salaUnir: salaUnir_, salaOferta: salaOferta_, salaCerrar: salaCerrar_ };
    if (!A.hasOwnProperty(p.accion)) throw new Error('Acción desconocida');
    r = A[p.accion](p); r.ok = true;
  } catch (x) { r = { ok: false, error: String(x && x.message || x).replace(/^Error:\s*/, '') }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- utilidades ---------- */
var CAB = ['Id', 'Correo', 'Jugador', 'Clave', 'Sal', 'Google', 'Creado', 'Último acceso', 'Bloqueado', 'Sesiones', 'Estrellas', 'Niveles', 'Tiempo total (s)', 'Racha máx', 'Duelos ganados', 'Progreso'];
var U = { id: 0, mail: 1, nom: 2, clave: 3, sal: 4, goo: 5, cre: 6, ult: 7, bloq: 8, ses: 9, est: 10, niv: 11, tie: 12, rac: 13, due: 14, prog: 15 };
var CABR = ['Día', 'Id', 'Jugador', 'Tiempo (s)', 'Fallos', 'Pistas', 'Marca (s)', 'Hora'];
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
    MailApp.sendEmail({ to: mail, name: APP, subject: 'Tu código de LUCASDOKU: ' + c, body: 'Tu código para cambiar la contraseña de LUCASDOKU es ' + c + '. Caduca en 15 minutos.',
      htmlBody: '<div style="font-family:Arial,sans-serif;background:#062328;color:#e2fff0;padding:32px;border-radius:18px;text-align:center"><h1 style="margin:0 0 14px">LUCASDOKU</h1><p>Tu código para cambiar la contraseña:</p><p style="font-size:40px;font-weight:bold;letter-spacing:9px;color:#2df08c;margin:12px 0">' + c + '</p><p>Caduca en 15 minutos. Si no lo has pedido tú, no hagas nada.</p></div>' });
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
    t.r[U.nom] = nom; guarda_(t, t.i); var h = hoja_('Retos', CABR); lee_(h, 3).forEach(function (r, i) { if (r[1] === t.r[U.id]) h.getRange(i + 2, 3).setValue(nom); }); olvida_(); return { nombre: nom };
  });
}
function borrar_(p) {
  return turno_(function () { var t = sesion_(p.ses), id = t.r[U.id], h = hoja_('Retos', CABR), f = lee_(h, 2); for (var i = f.length - 1; i >= 0; i--) if (f[i][1] === id) h.deleteRow(i + 2); t.h.deleteRow(t.i + 2); olvida_(); return {}; });
}

/* ---------- progreso: {n:{nivel:[estrellas,segundos]}, d:{fecha:[estrellas,segundos,fallos,pistas]}, b:[ganados,empatados,perdidos], s:[skin,cuándo se eligió], k:100 + niveles hechos en Modo Peques} ---------- */
function prog_(r) { var p = {}; try { p = JSON.parse(r[U.prog] || '{}'); } catch (x) { } return { n: p.n || {}, d: p.d || {}, b: p.b || [0, 0, 0], s: p.s || ['lucas', 0], k: p.k || 0 }; }
function rachaMax_(d) { var m = 0, r = 0, a = 0; Object.keys(d).sort().forEach(function (k) { var t = Date.parse(k + 'T00:00:00Z') / 864e5; r = t === a + 1 ? r + 1 : 1; a = t; m = Math.max(m, r); }); return m; }
function sync_(p) {
  var x = p.prog || {}, hoy = hoy_();
  return turno_(function () {
    var t = sesion_(p.ses), q = prog_(t.r), k, v;
    freno_('syn_' + t.r[U.id], 60, 600);
    for (k in (x.n || {})) if (/^\d{1,3}$/.test(k) && +k < NIVELES && Array.isArray(v = x.n[k])) { var s = Math.max(1, num_(v[0], 3)), g = Math.max(3, num_(v[1], 86400)), a = q.n[+k]; q.n[+k] = a ? [Math.max(a[0], s), Math.min(a[1], g)] : [s, g]; }
    for (k in (x.d || {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && k >= '2026-12-30' && k <= Utilities.formatDate(new Date(Date.now() + 864e5), TZ, 'yyyy-MM-dd') && !q.d[k] && Array.isArray(v = x.d[k])) q.d[k] = [Math.max(1, num_(v[0], 3)), Math.max(5, num_(v[1], 86400)), num_(v[2], 99), num_(v[3], 99)];
    var ds = Object.keys(q.d).sort(); while (ds.length > 400) delete q.d[ds.shift()];
    if (Array.isArray(x.b)) q.b = [0, 1, 2].map(function (i) { return Math.max(q.b[i] || 0, num_(x.b[i], 99999)); });
    if (Array.isArray(x.s) && /^[a-z0-9]{1,20}$/.test(x.s[0]) && num_(x.s[1], Date.now() + 6e4) > q.s[1]) q.s = [x.s[0], num_(x.s[1], Date.now() + 6e4)];
    q.k = Math.max(q.k, num_(x.k, 160));
    var ks = Object.keys(q.n); t.r[U.est] = ks.reduce(function (s, i) { return s + q.n[i][0]; }, 0); t.r[U.niv] = ks.length; t.r[U.tie] = ks.reduce(function (s, i) { return s + q.n[i][1]; }, 0);
    t.r[U.rac] = rachaMax_(q.d); t.r[U.due] = q.b[0]; t.r[U.prog] = JSON.stringify(q); t.r[U.ult] = new Date(); guarda_(t, t.i);
    v = q.d[hoy]; if (v) { var h = hoja_('Retos', CABR), id = t.r[U.id]; if (!lee_(h, 2).some(function (r) { return r[1] === id && dia_(r[0]) === hoy; })) h.appendRow(["'" + hoy, id, t.r[U.nom], v[1], v[2], v[3], v[1] + 30 * (v[2] + v[3]), new Date()]); }
    olvida_(); return { prog: q, nombre: String(t.r[U.nom]) };
  });
}

/* ---------- ranking: solo salen nombre de jugador y marcas, nunca el correo ---------- */
function olvida_() { CacheService.getScriptCache().removeAll(['rk']); }
function listas_() {
  var c = CacheService.getScriptCache(), g = c.get('rk'), hoy = hoy_(); if (g) { g = JSON.parse(g); if (g.hoy === hoy) return g; }
  var bl = {}, G = tabla_().f.filter(function (r) { if (r[U.bloq]) bl[r[U.id]] = 1; return !r[U.bloq] && Number(r[U.niv]) > 0; }).map(function (r) { return [r[U.id], String(r[U.nom]), Number(r[U.est]), Number(r[U.niv]), Number(r[U.tie])]; })
    .sort(function (a, b) { return b[2] - a[2] || b[3] - a[3] || a[4] - b[4]; });
  var D = lee_(hoja_('Retos', CABR), CABR.length).filter(function (r) { return dia_(r[0]) === hoy && !bl[r[1]]; }).map(function (r) { return [r[1], String(r[2]), Number(r[6]), Number(r[3]), Number(r[4]), Number(r[5])]; })
    .sort(function (a, b) { return a[2] - b[2]; });
  g = { hoy: hoy, G: G, D: D }; try { c.put('rk', JSON.stringify(g), 120); } catch (x) { } return g;
}
function ranking_(p) {
  var L = listas_(), id = '', f = function (l) { var i = -1; if (id) l.some(function (r, k) { if (r[0] === id) { i = k; return true; } }); return { top: l.slice(0, 10).map(function (r) { return r.slice(1); }), yo: i < 0 ? null : { p: i + 1, r: l[i].slice(1) }, de: l.length }; };
  if (p.ses) try { id = sesion_(p.ses).r[U.id]; } catch (x) { }
  return { general: f(L.G), reto: f(L.D) };
}

/* ---------- multijugador: solo guarda la invitación; la partida va directa entre los móviles ----------
   Una sala tiene hasta 3 huecos (4 jugadores con el anfitrión). Cada hueco: oferta (o), respuesta (a), nombre (g) y cuándo se ofreció (t). */
function sdp_(s) { s = String(s || ''); if (s.length < 50 || s.length > 15000) throw new Error('Datos de conexión no válidos'); return s; }
function cod_(c) { return 'sala_' + String(c || '').toUpperCase().replace(/[^A-Z]/g, ''); }
function sala_(c) { var s = CacheService.getScriptCache().get(cod_(c)); if (!s) throw new Error('Esa partida no existe o ha caducado'); return JSON.parse(s); }
function salaPon_(c, s) { CacheService.getScriptCache().put(cod_(c), JSON.stringify(s), 900); }
function salaCrear_(p) {
  freno_('sala', 200, 600); var c = CacheService.getScriptCache(), abc = 'ABDEFGHJKLMNPQRSTUVWXYZ', k;
  var o = (Array.isArray(p.sdps) ? p.sdps.slice(0, 3) : [p.sdp]).map(sdp_), ll = Utilities.getUuid();
  if (!o.length) throw new Error('Datos de conexión no válidos');
  do { k = ''; for (var i = 0; i < 4; i++) k += abc[Math.floor(Math.random() * abc.length)]; } while (c.get(cod_(k)));
  salaPon_(k, { hn: limpio_(p.nombre), ll: ll, o: o, a: o.map(function () { return ''; }), g: o.map(function () { return ''; }), t: o.map(function () { return 0; }) });
  return { code: k, llave: ll };
}
function salaVer_(p) {
  if (p.rol === 'host') { var s = sala_(p.code); return { a: s.a[0], gn: s.g[0], A: s.a, GN: s.g }; }
  return turno_(function () {
    var s = sala_(p.code), h = -1; if (s.fin) throw new Error('Esa partida ya ha empezado');
    s.a.forEach(function (a, i) { if (!a && (h < 0 || s.t[i] < s.t[h])) h = i; });
    if (h < 0) throw new Error('Esa partida ya está completa');
    s.t[h] = Date.now(); salaPon_(p.code, s); return { o: s.o[h], h: h, hn: s.hn };
  });
}
function salaUnir_(p) {
  freno_('salaU', 200, 600); var d = sdp_(p.sdp);
  return turno_(function () {
    var s = sala_(p.code), h = Math.floor(Number(p.h) || 0); if (s.fin) throw new Error('Esa partida ya ha empezado');
    if (!(h >= 0 && h < s.o.length)) throw new Error('Datos de conexión no válidos');
    if (s.a[h]) throw new Error('Hueco ocupado'); s.a[h] = d; s.g[h] = limpio_(p.nombre); salaPon_(p.code, s); return {};
  });
}
function salaMia_(p) { var s = sala_(p.code); if (!s.ll || s.ll !== p.llave) throw new Error('Esa partida no es tuya'); return s; }
/* el anfitrión vuelve a abrir un hueco cuando alguien se va o no logra entrar */
function salaOferta_(p) {
  freno_('salaO', 200, 600); var d = sdp_(p.sdp);
  return turno_(function () { var s = salaMia_(p), h = Math.floor(Number(p.h)); if (!(h >= 0 && h < s.o.length)) throw new Error('Datos de conexión no válidos'); s.o[h] = d; s.a[h] = s.g[h] = ''; s.t[h] = 0; salaPon_(p.code, s); return {}; });
}
function salaCerrar_(p) { return turno_(function () { var s = salaMia_(p); salaPon_(p.code, { fin: 1, ll: s.ll, hn: s.hn, o: [], a: [], g: [], t: [] }); return {}; }); }

/* Ejecutar una vez desde el editor: crea las hojas y pide los permisos */
function preparar() { tabla_(); hoja_('Retos', CABR); MailApp.getRemainingDailyQuota(); UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true }); }
