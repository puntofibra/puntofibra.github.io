/* ═════════ CONFIGURACIÓN ═════════ */
const API = window.API_PRUEBA || 'https://script.google.com/macros/s/AKfycbyoGCuGml-FdpfR02Vq_WSRtCTafqGBGmoyKwf1mceJE3tizBn7EMEY_p6r2sW_XP0bCw/exec';
const URL_APP = 'https://puntofibra.github.io/inventario/';

/* ═════════ UTILIDADES ═════════ */
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => Number(n || 0).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const fecha = i => new Date(i).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dia = i => new Date(i).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const pon = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const uds = n => n + (Math.abs(n) === 1 ? ' unidad' : ' unidades');
const ancho = () => matchMedia('(min-width:761px)').matches;
const P = {
  casa: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', caja: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  esc: '<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8 8v8M12 8v8M16 8v8"/>',
  mov: '<path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l4-4M17 20l-4-4"/>', aj: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  tel: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>', acc: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', lupa: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  ent: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', sal: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', ojo: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.1"/>',
  sale: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', luz: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

const S = { token: lee('inv_t') || '', D: null, v: 'inicio', q: '', f: 'todo', fm: 'todo' };
try { S.D = S.token ? JSON.parse(lee('inv_d')) : null; } catch (e) {}
const admin = () => S.D && S.D.yo.rol === 'admin';
const prod = id => S.D.productos.find(p => p.id === id);
const bajos = () => S.D.productos.filter(p => p.minimo > 0 && p.stock <= p.minimo).sort((a, b) => a.stock - b.stock);
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true });

// El servidor a veces tarda o devuelve una página de error: se reintenta solo, sin repetir lo que escribe (rid)
async function call(action, data = {}) {
  const body = JSON.stringify({ action, token: S.token, rid: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), ...data });
  let j = null, red = false;
  for (let i = 0; i < 4 && !j; i++) {
    if (i) await new Promise(r => setTimeout(r, 800 * i));
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
    try { j = JSON.parse(await (await fetch(API, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, signal: ctl.signal })).text()); }
    catch (e) { red = !(e instanceof SyntaxError); } finally { clearTimeout(t); }
  }
  if (!j) throw new Error(red ? 'Sin conexión. Comprueba internet y prueba otra vez' : 'El servidor está saturado. Prueba en unos segundos');
  if (!j.ok) { if (/Sesión caducada/.test(j.error) && S.token) fuera(); throw new Error(j.error); }
  if (j.data && j.data.datos) toma(j.data.datos);
  return j.data;
}
function toma(d) { S.D = d; pon('inv_d', JSON.stringify(d)); if (S.token) pinta(); }
function fuera() { S.token = ''; S.D = null; pon('inv_t', null); pon('inv_d', null); cierra(); acceso(); }
function aviso(t, c = '') { const d = document.createElement('div'); d.className = c; d.textContent = t; $('#toast').replaceChildren(d); setTimeout(() => d.remove(), 3800); }
async function hace(b, fn, err) {
  const h = b.innerHTML; if (b.disabled) return; b.disabled = true; b.innerHTML = '<span class="spin"></span>'; if (err) err.textContent = '';
  try { await fn(); } catch (e) { err && err.isConnected ? err.textContent = e.message : aviso(e.message, 'ko'); } finally { b.disabled = false; b.innerHTML = h; }
}

/* ═════════ VENTANAS ═════════ */
let alCerrar = null, volverA = null;
function ventana(tit, html) {
  cierra(true); volverA = volverA || document.activeElement;
  const o = document.createElement('div'); o.className = 'ov';
  o.innerHTML = `<div class="ven" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><header><h1>${esc(tit)}</h1><button class="ib" data-x aria-label="Cerrar">${ic('x')}</button></header><div class="cu">${html}</div></div>`;
  let en = false; o.onpointerdown = e => { en = e.target === o; }; o.onclick = e => { if ((e.target === o && en) || e.target.closest('[data-x]')) cierra(); };
  document.body.append(o); document.body.style.overflow = 'hidden'; $('.ib', o).focus({ preventScroll: true }); return $('.cu', o);
}
function cierra(cambio) {
  if (alCerrar) { const f = alCerrar; alCerrar = null; f(); }
  $$('.ov').forEach(o => o.remove()); document.body.style.overflow = '';
  if (!cambio) { if (volverA && volverA.isConnected) volverA.focus({ preventScroll: true }); volverA = null; }
}
addEventListener('keydown', e => { if (e.key === 'Escape') cierra(); });
function confirma(tit, txt, bot, fn) {
  const c = ventana(tit, `<p class="mut">${esc(txt)}</p><div class="err"></div><div class="pi"><button class="btn s" data-x>Cancelar</button><button class="btn" id="si">${esc(bot)}</button></div>`);
  $('#si', c).onclick = e => hace(e.currentTarget, async () => { await fn(); cierra(); }, $('.err', c));
}

/* ═════════ ACCESO ═════════ */
function acceso(m = 'entrar', correo = '') {
  const T = { entrar: 'Entrar', alta: 'Crear cuenta', olvido: 'Recuperar contraseña', codigo: 'Contraseña nueva' };
  $('#raiz').innerHTML = `<div id="auth"><div class="abox"><div class="marca"><img src="icon-192.png" alt=""><div><h1>Inventario</h1><p class="mut ch">FuturMovil</p></div></div>
  <form class="card" novalidate><h2 style="font-size:16px">${T[m]}</h2>
  ${m === 'olvido' ? '<p class="mut ch" style="margin-top:6px">Te mandamos un código de 6 cifras al correo.</p>' : m === 'codigo' ? `<p class="mut ch" style="margin-top:6px">Si ${esc(correo)} está registrado, ya tiene el código. Mira también en spam.</p>` : ''}
  ${m === 'alta' ? '<label class="f"><span>Nombre</span><input id="nom" autocomplete="name" maxlength="60"></label>' : ''}
  <label class="f" ${m === 'codigo' ? 'hidden' : ''}><span>Correo</span><input id="cor" type="email" autocomplete="username" inputmode="email" value="${esc(correo)}"></label>
  ${m === 'codigo' ? '<label class="f"><span>Código</span><input id="cod" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>' : ''}
  ${m !== 'olvido' ? `<label class="f"><span>${m === 'entrar' ? 'Contraseña' : 'Contraseña (8 caracteres o más)'}</span><input id="cla" type="password" autocomplete="${m === 'entrar' ? 'current-password' : 'new-password'}"></label>` : ''}
  <button class="btn w" id="entrar"><span>${{ entrar: 'Entrar', alta: 'Crear cuenta', olvido: 'Enviar código', codigo: 'Guardar y entrar' }[m]}</span></button><div class="err" role="alert"></div>
  <div style="display:flex;flex-wrap:wrap;justify-content:space-between">${m === 'entrar' ? '<button type="button" class="lnk" data-m="olvido">He olvidado la contraseña</button><button type="button" class="lnk" data-m="alta">Crear cuenta</button>' : '<button type="button" class="lnk" data-m="entrar">Volver a entrar</button>'}</div></form>
  <div class="pie"><button class="btn s" onclick="instala()">Instalar app</button><button class="btn s" onclick="comparte()">Compartir</button></div></div></div>`;
  $$('[data-m]').forEach(b => b.onclick = () => acceso(b.dataset.m, $('#cor').value));
  const b = $('#entrar'), er = $('.err'); if (m === 'entrar') { pulsaLargo(b); sinRelleno(correo); }
  $('form').onsubmit = e => {
    e.preventDefault(); if (b._largo) return;
    const c = $('#cor').value.trim(), k = $('#cla') ? $('#cla').value : '';
    hace(b, async () => {
      if (m === 'olvido') { await call('recuperar', { correo: c }); return acceso('codigo', c); }
      const r = m === 'entrar' ? await call('login', { correo: c, clave: k }) : m === 'alta' ? await call('alta', { nombre: $('#nom').value, correo: c, clave: k }) : await call('restablecer', { correo, codigo: $('#cod').value.trim(), clave: k });
      if (r.pendiente) { acceso('entrar', c || correo); return ventana('Falta un paso', '<p>El administrador tiene que aprobar tu cuenta. En cuanto lo haga podrás entrar con tu correo y contraseña.</p><div class="pi"><button class="btn" data-x>Entendido</button></div>'); }
      await dentro(r.token);
    }, er);
  };
}
/* Chrome no debe meter solo la cuenta guardada de otra web: al tocar un campo sí la ofrece */
function sinRelleno(correo) {
  const l = [$('#cor'), $('#cla')]; let toca = false; const on = () => { toca = true; l.forEach(i => i.readOnly = false); };
  l.forEach(i => { i.readOnly = true; ['pointerdown', 'focus', 'keydown'].forEach(k => i.addEventListener(k, on)); });
  [50, 300, 1000].forEach(t => setTimeout(() => { if (!toca) { l[0].value = correo; l[1].value = ''; } }, t));
}
async function dentro(t) { S.token = t; pon('inv_t', t); const d = await call('datos'); S.v = 'inicio'; cierra(); toma(d); }

/* Mantener «Entrar» 3 segundos: llave NFC. La lectura empieza sola. */
function pulsaLargo(b) {
  let t = null; const para = () => { clearTimeout(t); b.classList.remove('lp'); if (b._largo) setTimeout(() => { b._largo = false; }, 400); };
  b.onpointerdown = e => { if (e.button > 0) return; b.classList.add('lp'); t = setTimeout(() => { b._largo = true; b.classList.remove('lp'); navigator.vibrate && navigator.vibrate(60); llave(); }, 3000); };
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, para)); b.oncontextmenu = e => e.preventDefault();
}
function llave(par) {
  if (!('NDEFReader' in window)) { if (!par) return llaveQr(); ventana('Llave NFC', '<p>Este móvil no puede leer la llave. Abre el enlace en un Android con Chrome y NFC.</p>'); return; }
  const c = ventana('Llave NFC', `<div style="text-align:center;padding:18px 0"><div class="ic" style="width:72px;height:72px;margin:0 auto 14px;border-radius:18px">${ic('luz')}</div><p id="ls" role="status">Acerca la llave a la parte de atrás del móvil</p></div>`);
  const ls = $('#ls', c), ctl = new AbortController(); alCerrar = () => ctl.abort(); let oc = false;
  const activa = async () => {
    const r = new NDEFReader();
    r.onreadingerror = () => { ls.textContent = 'No se ha leído bien, acércala otra vez'; };
    r.onreading = async ev => {
      if (oc) return; oc = true; navigator.vibrate && navigator.vibrate(80); ls.textContent = 'Comprobando la llave…';
      try {
        const x = await call(par ? 'llaveParLeer' : 'llaveNfc', { llave: ev.serialNumber, codigo: par || '' });
        ctl.abort(); if (x.nueva) aviso('Llave guardada: desde ahora solo vale esta', 'ok');
        if (par) { ls.textContent = 'Llave correcta. Ya puedes mirar el otro dispositivo.'; history.replaceState(null, '', location.pathname); } else await dentro(x.token);
      } catch (e) { oc = false; ls.textContent = e.message; }
    };
    await r.scan({ signal: ctl.signal });
  };
  // si Chrome exige un toque para activar el lector, vale con levantar el dedo del botón
  activa().catch(() => {
    if (ctl.signal.aborted) return;
    addEventListener('pointerup', () => activa().catch(x => { if (!ctl.signal.aborted) ls.textContent = x.name === 'NotAllowedError' ? 'Permite el NFC para esta página y vuelve a mantener pulsado «Entrar»' : 'Activa el NFC del móvil y vuelve a intentarlo'; }), { once: true, signal: ctl.signal });
    if (par) ls.textContent = 'Toca la pantalla y acerca la llave';
  });
}
async function llaveQr() {
  const c = ventana('Llave NFC', '<p class="mut">Escanea este código con el Android de la llave y pásala por detrás del móvil. Esta pantalla entrará sola.</p><div id="qr"></div><p id="ls" role="status" style="text-align:center">Preparando el código…</p>');
  let vivo = true; alCerrar = () => { vivo = false; }; const ls = $('#ls', c);
  try {
    const { codigo } = await call('llavePar'); if (!vivo) return;
    new QRCode($('#qr', c), { text: location.origin + location.pathname + '?llave=' + codigo, width: 200, height: 200 }); ls.textContent = 'Esperando la llave…';
    while (vivo) {
      await new Promise(r => setTimeout(r, 1800)); if (!vivo) return; let r; try { r = await call('llaveEstado', { codigo }); } catch (e) { continue; } if (!vivo) return;
      if (r.estado === 'ok') { await dentro(r.token); return; }
      if (r.estado === 'caducado') { ls.textContent = 'El código ha caducado. Cierra y vuelve a mantener pulsado «Entrar».'; return; }
    }
  } catch (e) { ls.textContent = e.message; }
}

/* ═════════ PANTALLAS ═════════ */
const VIS = [['inicio', 'Inicio', 'casa'], ['inventario', 'Inventario', 'caja'], ['movimientos', 'Movimientos', 'mov'], ['ajustes', 'Ajustes', 'aj']];
function ve(v, f) { S.v = v; if (f !== undefined) { S.f = f; S.q = ''; } pinta(); scrollTo(0, 0); }
function pinta() {
  if (!S.D) return;
  if (!$('#app')) $('#raiz').innerHTML = '<div id="app"><aside></aside><main></main><nav id="nav"></nav></div>';
  const nb = bajos().length, pen = admin() ? S.D.equipo.filter(e => e.estado === 'pendiente').length : 0;
  const mar = v => v === 'inventario' && nb ? `<span class="pill am" title="Con stock bajo">${nb}</span>` : v === 'ajustes' && pen ? `<span class="pill ko" title="Cuentas por aprobar">${pen}</span>` : '';
  $('aside').innerHTML = `<div class="marca"><img src="icon-192.png" alt=""><div><b>Inventario</b><span class="mut" style="font-size:12px">FuturMovil</span></div></div>`
    + VIS.map(([v, t, i]) => `<button class="nv ${S.v === v ? 'on' : ''}" onclick="ve('${v}')">${ic(i)}${t}${mar(v)}</button>`).join('')
    + `<button class="btn" style="margin-top:12px" onclick="escaner()">${ic('esc')}Escanear</button>`;
  const n = VIS.map(([v, t, i]) => `<button class="${S.v === v ? 'on' : ''}" onclick="ve('${v}')">${ic(i)}${t}</button>`); n.splice(2, 0, `<button class="esc" onclick="escaner()">${ic('esc')}Escanear</button>`); $('#nav').innerHTML = n.join('');
  const b = $('#bus'), foco = b && document.activeElement === b ? b.selectionStart : null, a = document.activeElement, M = $('main');
  if (S.v === 'ajustes' && M.dataset.v === 'ajustes' && a && a.matches('main input')) return;   // no borrar lo que se está escribiendo
  M.dataset.v = S.v; M.innerHTML = { inicio, inventario, movimientos, ajustes }[S.v]();
  if (foco !== null && $('#bus')) { $('#bus').focus(); $('#bus').setSelectionRange(foco, foco); }
}
const TM = { entrada: ['Entrada', 'ok'], venta: ['Venta', ''], salida: ['Salida', 'am'], devolucion: ['Devolución', 'ok'], recuento: ['Recuento', 'g'] };
const filaMov = m => `<div class="fil mv"><span class="pill ${TM[m.tipo][1]}">${TM[m.tipo][0]}</span><span class="c"><b>${esc(m.producto)}</b><span class="mut ch">${m.imei ? 'IMEI ' + esc(m.imei) + ' · ' : ''}${esc([m.usuario !== 'Caja' && m.usuario, m.motivo, m.ref].filter(Boolean).join(' · '))}</span></span><span class="stk num"><b>${m.cantidad > 0 ? '+' : '−'}${Math.abs(m.cantidad)}</b><span class="mut" style="font-size:12px;white-space:nowrap">${fecha(m.fecha)}</span></span></div>`;
const filaProd = (p, que = `onclick="ficha('${p.id}')"`) => {
  const r = p.minimo > 0 && p.stock <= p.minimo;
  return `<button class="fil" ${que}><span class="ic">${ic(p.tipo === 'movil' ? 'tel' : 'acc')}</span><span class="c"><b>${esc(p.nombre)}</b><span class="mut ch">${esc([p.marca, p.categoria, p.precio ? eur(p.precio) : ''].filter(Boolean).join(' · ') || (p.tipo === 'movil' ? 'Móvil' : 'Accesorio'))}</span></span><span class="stk num"><b>${p.stock}</b>${r ? `<span class="pill ${p.stock ? 'am' : 'ko'}">${p.stock ? 'Quedan pocos' : 'Agotado'}</span>` : '<span class="mut" style="font-size:12px">en stock</span>'}</span></button>`;
};
const chips = (l, act, pone) => `<div class="chips">${l.map(([v, t]) => `<button class="${act === v ? 'on' : ''}" aria-pressed="${act === v}" onclick="S.${pone}='${v}';pinta()">${t}</button>`).join('')}</div>`;

function inicio() {
  const D = S.D, h = new Date(), sum = t => D.productos.filter(p => p.tipo === t).reduce((a, p) => a + p.stock, 0), b = bajos();
  const vend = d => Math.max(0, -D.movimientos.filter(m => new Date(m.fecha).toDateString() === d && (m.tipo === 'venta' || m.tipo === 'devolucion')).reduce((a, m) => a + m.cantidad, 0));
  const dias = [...Array(7)].map((_, i) => { const x = new Date(h); x.setDate(h.getDate() - 6 + i); return [x.toLocaleDateString('es-ES', { weekday: 'narrow' }), vend(x.toDateString())]; }), mx = Math.max(1, ...dias.map(x => x[1]));
  const k = (t, n, f) => `<button class="card" onclick="${f}"><span class="mut ch">${t}</span><b class="num">${n}</b></button>`;
  return `<div class="cab"><div><p class="mut ch">${h.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())}</p><h1>${h.getHours() < 14 ? 'Buenos días' : h.getHours() < 21 ? 'Buenas tardes' : 'Buenas noches'}, ${esc(D.yo.nombre.split(' ')[0])}</h1></div>
  <div class="acc"><button class="btn s" onclick="elige('salida')">${ic('sal')}Salida</button><button class="btn" onclick="elige('entrada')">${ic('ent')}Entrada</button></div></div>
  ${D.revisar.map(r => `<div class="card avi">${ic('ojo')}<span class="c"><b style="font-weight:600">Revisa el ticket ${esc(r.ref)} de la Caja</b><br><span class="ch">${esc(r.detalle)}</span></span>${admin() ? `<button class="btn s" onclick="hace(this,()=>call('revisado',{fila:${r.fila}}))">Revisado</button>` : ''}</div>`).join('')}
  <section class="kpi">${k('Móviles en stock', sum('movil'), "ve('inventario','movil')")}${k('Accesorios en stock', sum('accesorio'), "ve('inventario','accesorio')")}${k('Con stock bajo', b.length, "ve('inventario','bajo')")}${k('Vendidos hoy', dias[6][1], "S.fm='venta';ve('movimientos')")}</section>
  <div class="dos"><section class="card sec"><header><h2>Hay que reponer</h2>${b.length > 6 ? `<button class="lnk" onclick="ve('inventario','bajo')">Ver los ${b.length}</button>` : ''}</header>${b.slice(0, 6).map(p => filaProd(p)).join('') || `<div class="vac">${D.productos.length ? 'Todo por encima del mínimo.' : 'Aún no hay productos. <button class="lnk" onclick="editar()">Crear el primero</button>'}</div>`}</section>
  <section class="card sec" style="padding-bottom:14px"><header><h2>Vendidos esta semana</h2></header><div class="bar num" role="img" aria-label="Unidades vendidas en los últimos 7 días: ${dias.map(x => x[1]).join(', ')}">${dias.map((x, i) => `<div class="${i === 6 ? 'h' : ''}">${x[1] || ''}<i style="height:${Math.round(x[1] / mx * 92)}px"></i>${x[0]}</div>`).join('')}</div><p class="mut ch" style="padding:10px 16px 0">${uds(dias.reduce((a, x) => a + x[1], 0))} en los últimos 7 días.</p></section></div>
  <section class="card sec"><header><h2>Últimos movimientos</h2><button class="lnk" onclick="S.fm='todo';ve('movimientos')">Ver todos</button></header>${D.movimientos.slice(0, 6).map(filaMov).join('') || '<div class="vac">Las entradas y salidas aparecerán aquí.</div>'}</section>`;
}
function listaProd() {
  const q = plano(S.q).trim(), ims = q.length > 3 ? S.D.unidades.filter(u => u.imei.includes(q) || (u.imei2 || '').includes(q) || plano(u.detalle).includes(q)).map(u => u.idProducto) : [];
  const l = S.D.productos.filter(p => (S.f === 'todo' || (S.f === 'bajo' ? p.minimo > 0 && p.stock <= p.minimo : p.tipo === S.f)) && (!q || ims.includes(p.id) || q.split(/\s+/).every(w => plano([p.nombre, p.marca, p.categoria, p.codigo].join(' ')).includes(w)))).sort(porNombre);
  return l.map(p => filaProd(p)).join('') || `<div class="vac">${S.D.productos.length ? 'No hay nada que coincida.' : 'Crea tu primer producto o escanea su código de barras.'}</div>`;
}
function inventario() {
  return `<div class="cab"><h1>Inventario</h1><div class="acc"><button class="btn" onclick="editar()">${ic('mas')}Producto nuevo</button></div></div>
  <div class="busca">${ic('lupa')}<input id="bus" type="search" placeholder="Nombre, marca, código o IMEI" aria-label="Buscar" value="${esc(S.q)}" oninput="S.q=this.value;$('#lp').innerHTML=listaProd()"></div>
  ${chips([['todo', 'Todo'], ['movil', 'Móviles'], ['accesorio', 'Accesorios'], ['bajo', 'Stock bajo']], S.f, 'f')}
  <section class="card sec" id="lp" style="overflow:hidden">${listaProd()}</section>`;
}
function movimientos() {
  const l = S.D.movimientos.filter(m => S.fm === 'todo' || m.tipo === S.fm);
  return `<div class="cab"><h1>Movimientos</h1><div class="acc"><button class="btn s" onclick="csv()">Descargar para Excel</button></div></div>
  ${chips([['todo', 'Todos'], ...Object.entries(TM).map(([k, v]) => [k, v[0]])], S.fm, 'fm')}
  <section class="card sec" style="overflow:hidden">${l.map(filaMov).join('') || '<div class="vac">No hay movimientos.</div>'}</section>${S.D.movimientos.length >= 400 ? '<p class="mut ch">Se muestran los últimos 400. Los anteriores siguen en la hoja y en la ficha de cada producto.</p>' : ''}`;
}
function csv() {
  const c = v => { v = String(v ?? ''); if (/^[=+@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const t = '\ufeff' + [['Fecha', 'Tipo', 'Producto', 'Cantidad', 'IMEI', 'Stock después', 'Motivo', 'Ticket', 'Importe', 'Usuario'], ...S.D.movimientos.filter(m => S.fm === 'todo' || m.tipo === S.fm).map(m => [new Date(m.fecha).toLocaleString('es-ES'), TM[m.tipo][0], m.producto, m.cantidad, m.imei ? '\t' + m.imei : '', m.tras, m.motivo, m.ref, String(m.importe).replace('.', ','), m.usuario])].map(f => f.map(c).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'movimientos-inventario.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ═════════ FICHA Y PRODUCTO ═════════ */
function ficha(id) {
  const p = prod(id); if (!p) return cierra(); const un = S.D.unidades.filter(u => u.idProducto === id), mv = p.tipo === 'movil';
  const dato = (t, v) => `<div><span class="mut ch">${t}</span><div style="font-size:24px;font-weight:600;line-height:1.3">${v}</div></div>`;
  const c = ventana(p.nombre, `<p class="mut">${esc([p.marca, p.categoria].filter(Boolean).join(' · '))}</p>
  <div style="display:flex;gap:28px;margin:14px 0 6px" class="num">${dato('En stock', p.stock)}${dato('Precio', p.precio ? eur(p.precio) : '—')}${dato('Avisar con', p.minimo || '—')}</div>
  ${p.codigo ? `<p class="ch mut">Código ${esc(p.codigo)}</p>` : ''}${p.nota ? `<p style="margin-top:8px">${esc(p.nota)}</p>` : ''}
  <div class="pi"><button class="btn s" id="sa" ${p.stock ? '' : 'disabled'}>${ic('sal')}Salida</button><button class="btn" id="en">${ic('ent')}Entrada</button></div>
  ${mv && un.length ? `<h2 style="margin-top:20px">IMEI en stock</h2><div class="lis" style="max-height:260px">${un.map(u => `<div><span class="c num"><b style="font-weight:500">${esc(u.imei)}</b><br><span class="mut ch">${esc([u.detalle, 'desde el ' + dia(u.entrada)].filter(Boolean).join(' · '))}</span></span><button class="lnk" data-i="${u.imei}">Dar salida</button></div>`).join('')}</div>` : ''}
  <div style="display:flex;flex-wrap:wrap;margin:12px -6px 0"><button class="lnk" id="ed">Editar</button><button class="lnk" id="hi">Historial</button>${admin() && !mv ? '<button class="lnk" id="re">Recuento</button>' : ''}${admin() ? '<button class="lnk" id="bo" style="color:var(--ko)">Borrar</button>' : ''}</div><div id="hh"></div>`);
  const cl = (s, f) => { const b = $(s, c); if (b) b.onclick = f; };
  cl('#en', () => entrada(p)); cl('#sa', () => salida(p)); cl('#ed', () => editar(p)); $$('[data-i]', c).forEach(b => b.onclick = () => salida(p, b.dataset.i));
  cl('#hi', e => hace(e.currentTarget, async () => { const l = await call('historial', { id }); $('#hh', c).innerHTML = `<div class="card" style="margin-top:8px;overflow:hidden">${l.map(filaMov).join('') || '<div class="vac">Sin movimientos.</div>'}</div>`; }));
  cl('#re', () => { const w = ventana('Recuento', `<p class="mut">${esc(p.nombre)}. ¿Cuántas unidades hay de verdad?</p><div class="cant"><input id="n" type="number" inputmode="numeric" min="0" aria-label="Unidades" value="${p.stock}"></div><div class="err"></div><div class="pi"><button class="btn" id="ok">Guardar recuento</button></div>`); $('#n', w).select(); $('#ok', w).onclick = e => hace(e.currentTarget, async () => { await call('recuento', { id, stock: $('#n', w).value === '' ? -1 : $('#n', w).value }); aviso('Recuento guardado', 'ok'); ficha(id); }, $('.err', w)); });
  cl('#bo', () => confirma('Borrar producto', `«${p.nombre}» dejará de salir en el inventario. Sus movimientos se conservan.`, 'Borrar', () => call('borrarProducto', { id })));
}
function editar(p, pre = {}, luego) {
  const n = !p, x = p || { tipo: pre.imei ? 'movil' : 'accesorio', ...pre }, dl = k => [...new Set(S.D.productos.map(q => q[k]).filter(Boolean))].map(q => `<option value="${esc(q)}">`).join(''), solo = p && !admin() ? 'disabled' : '';
  const c = ventana(n ? 'Producto nuevo' : 'Editar producto', `<form novalidate>${n ? `<div class="opc" role="radiogroup" aria-label="Tipo"><label><input type="radio" name="t" value="movil" ${x.tipo === 'movil' ? 'checked' : ''}>${ic('tel')}Móvil</label><label><input type="radio" name="t" value="accesorio" ${x.tipo !== 'movil' ? 'checked' : ''}>${ic('acc')}Accesorio</label></div>` : ''}
  <label class="f"><span>Nombre</span><input id="no" maxlength="100" value="${esc(x.nombre)}" placeholder="Galaxy A16 128 GB, Funda iPhone 15…"></label>
  <div class="g2"><label class="f"><span>Marca</span><input id="ma" list="lm" maxlength="40" value="${esc(x.marca)}"></label><label class="f"><span>Categoría</span><input id="ca" list="lc" maxlength="40" value="${esc(x.categoria)}"></label>
  <label class="f"><span>Precio de venta (€)</span><input id="pr" inputmode="decimal" ${solo} value="${x.precio ? String(x.precio).replace('.', ',') : ''}"></label><label class="f"><span>Avisar si quedan</span><input id="mi" type="number" inputmode="numeric" min="0" ${solo} value="${x.minimo || ''}" placeholder="Sin aviso"></label></div>
  <label class="f" for="co"><span>Código de barras</span></label><div style="display:flex;gap:8px"><input id="co" maxlength="40" value="${esc(x.codigo)}"><button type="button" class="btn s" id="es" aria-label="Escanear código">${ic('esc')}</button></div>
  <label class="f"><span>Nota</span><input id="nt" maxlength="300" value="${esc(x.nota)}"></label>
  <datalist id="lm">${dl('marca')}</datalist><datalist id="lc">${dl('categoria')}</datalist><div class="err" role="alert"></div><div class="pi"><button class="btn">${n ? 'Crear producto' : 'Guardar'}</button></div></form>`);
  const junta = () => ({ id: p && p.id, tipo: n ? $('[name=t]:checked', c).value : p.tipo, nombre: $('#no', c).value, marca: $('#ma', c).value, categoria: $('#ca', c).value, precio: $('#pr', c).value.trim().replace(/\.(?=\d{3}(,|$))/g, '').replace(',', '.') || 0, minimo: $('#mi', c).value || 0, codigo: $('#co', c).value, nota: $('#nt', c).value });
  $('#es', c).onclick = () => { const g = junta(); escaner(cod => { p ? editar({ ...p, ...g, codigo: cod }, {}, luego) : editar(null, { ...pre, ...g, codigo: cod }, luego); }); };
  $('form', c).onsubmit = e => { e.preventDefault(); hace($('.pi .btn', c), async () => { const r = await call('guardarProducto', { producto: junta() }); aviso(n ? 'Producto creado' : 'Producto guardado', 'ok'); const y = r.id ? prod(r.id) : p; if (!y) return cierra(); luego ? luego(y) : n ? entrada(y) : ficha(y.id); }, $('.err', c)); };
  if (n && ancho()) $('#no', c).focus();
}

/* ═════════ ENTRADAS Y SALIDAS ═════════ */
function elige(que) {
  const c = ventana(que === 'entrada' ? '¿Qué ha entrado?' : '¿Qué sale?', `<div style="display:flex;gap:8px"><div class="busca" style="flex:1">${ic('lupa')}<input id="eb" type="search" placeholder="Buscar producto" aria-label="Buscar producto"></div><button class="btn s" id="ee" aria-label="Escanear">${ic('esc')}</button></div><div id="el" style="margin:10px -20px 0"></div>`);
  const pin = () => {
    const q = plano($('#eb', c).value).split(/\s+/), l = S.D.productos.filter(p => (que === 'entrada' || p.stock) && q.every(w => plano([p.nombre, p.marca, p.codigo].join(' ')).includes(w))).sort(porNombre).slice(0, 40);
    $('#el', c).innerHTML = l.map(p => filaProd(p, `data-p="${p.id}"`)).join('') + (que === 'entrada' ? `<button class="fil" onclick="editar()"><span class="ic">${ic('mas')}</span><span class="c"><b>Crear un producto nuevo</b></span></button>` : l.length ? '' : '<div class="vac">No hay nada en stock que coincida.</div>');
    $$('[data-p]', c).forEach(b => b.onclick = () => (que === 'entrada' ? entrada : salida)(prod(b.dataset.p)));
  };
  $('#eb', c).oninput = pin; $('#ee', c).onclick = () => escaner(); pin(); if (ancho()) $('#eb', c).focus();
}
const MAS = '<button type="button" class="btn s" data-d="-1" aria-label="Quitar uno">−</button><input id="n" type="number" inputmode="numeric" min="1" value="1" aria-label="Cantidad"><button type="button" class="btn s" data-d="1" aria-label="Añadir uno">+</button>';
const masmenos = c => $$('[data-d]', c).forEach(b => b.onclick = () => { const n = $('#n', c); n.value = Math.max(1, (Number(n.value) || 0) + Number(b.dataset.d)); });
function luhn(s) { let t = 0; for (let i = 0; i < 15; i++) { let n = +s[i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; }
const esImei = s => /^\d{15}$/.test(s) && luhn(s);
const NOTA = '<label class="f"><span>Nota (opcional)</span><input id="mo" maxlength="120" placeholder="Pedido, proveedor…"></label><div class="err" role="alert"></div>';
const titulo = p => `<p><b style="font-weight:600">${esc(p.nombre)}</b> <span class="mut">· hay ${p.stock}</span></p>`;

function entrada(p, lista = []) {
  if (p.tipo !== 'movil') {
    const c = ventana('Entrada', `${titulo(p)}<div class="cant">${MAS}</div>${NOTA}<div class="pi"><button class="btn" id="ok">Meter en stock</button></div>`);
    masmenos(c); $('#ok', c).onclick = e => hace(e.currentTarget, async () => { const n = $('#n', c).value; await call('entrada', { id: p.id, cantidad: n, motivo: $('#mo', c).value }); aviso(`Entrada guardada: ${uds(+n)}`, 'ok'); cierra(); }, $('.err', c)); return;
  }
  const c = ventana('Entrada de móviles', `${titulo(p)}<button class="btn w" id="es" style="margin-top:14px">${ic('esc')}Escanear IMEI</button><form id="fi" style="display:flex;gap:8px;margin-top:10px"><input id="im" inputmode="numeric" placeholder="O escribe o pega los IMEI" aria-label="IMEI"><button class="btn s">Añadir</button></form>
  <div class="lis"></div>${NOTA}<div class="pi"><button class="btn" id="ok"></button></div>`), er = $('.err', c);
  const pin = () => { $('.lis', c).innerHTML = lista.map((x, i) => `<div><span class="c num">${x.imei}</span><input data-k="${i}" value="${esc(x.detalle)}" placeholder="Color…" aria-label="Color o detalle" maxlength="60"><button class="ib" data-q="${i}" aria-label="Quitar">${ic('x')}</button></div>`).join(''); $$('[data-q]', c).forEach(b => b.onclick = () => { lista.splice(b.dataset.q, 1); pin(); }); $$('[data-k]', c).forEach(b => b.oninput = () => { lista[b.dataset.k].detalle = b.value; }); $('#ok', c).textContent = lista.length ? `Meter ${lista.length} en stock` : 'Meter en stock'; $('#ok', c).disabled = !lista.length; };
  $('#fi', c).onsubmit = e => { e.preventDefault(); const s = $('#im', c).value.match(/\d{15}/g) || []; er.textContent = s.length ? '' : 'Un IMEI tiene 15 cifras'; const mal = s.filter(i => { const m = nuevoImei(i, lista); if (m) er.textContent = m; else lista.push({ imei: i, detalle: '' }); return m; }); $('#im', c).value = mal.join(' '); pin(); };
  $('#es', c).onclick = () => escaner(i => { const m = nuevoImei(i, lista); if (m) return { mal: m }; lista.push({ imei: i, detalle: '' }); return { bien: `${lista.length} ${lista.length === 1 ? 'leído' : 'leídos'} · ${i}` }; }, { imei: true, seguido: true, fin: () => entrada(p, lista) });
  $('#ok', c).onclick = e => hace(e.currentTarget, async () => { await call('entrada', { id: p.id, imeis: lista, motivo: $('#mo', c).value }); aviso(`Entrada guardada: ${lista.length} ${lista.length === 1 ? 'móvil' : 'móviles'}`, 'ok'); cierra(); }, er); pin();
}
function nuevoImei(i, l) { return !esImei(i) ? `El IMEI ${i} no es correcto` : l.some(x => x.imei === i) ? 'Ese ya está en la lista' : S.D.unidades.some(u => u.imei === i || u.imei2 === i) ? `El ${i} ya está en stock` : ''; }

function salida(p, imei) {
  const mv = p.tipo === 'movil', un = S.D.unidades.filter(u => u.idProducto === p.id);
  const c = ventana('Salida', `${titulo(p)}
  ${mv ? `<label class="f" for="im"><span>IMEI</span></label><div style="display:flex;gap:8px"><select id="im"><option value="">Elige cuál sale</option>${un.map(u => `<option value="${u.imei}" ${u.imei === imei ? 'selected' : ''}>${u.imei}${u.detalle ? ' · ' + esc(u.detalle) : ''}</option>`).join('')}</select><button class="btn s" id="es" aria-label="Escanear IMEI">${ic('esc')}</button></div>` : `<div class="cant">${MAS}</div>`}
  <label class="f"><span>Motivo</span><select id="mo"><option>Venta sin pasar por la Caja</option><option>Roto o defectuoso</option><option>Uso de la tienda</option><option>Regalo a cliente</option><option>Devuelto al proveedor</option><option>Otro</option></select></label>
  <p class="mut ch" style="margin-top:10px">Lo que se cobra en la Caja eligiendo el producto se descuenta solo: no hace falta apuntarlo aquí.</p><div class="err" role="alert"></div><div class="pi"><button class="btn" id="ok">Dar salida</button></div>`);
  masmenos(c); if (mv) $('#es', c).onclick = () => escaner(i => { const u = S.D.unidades.find(q => q.imei === i || q.imei2 === i); if (!u) { aviso('Ese IMEI no está en stock', 'ko'); return salida(p); } salida(prod(u.idProducto), u.imei); }, { imei: true });
  $('#ok', c).onclick = e => hace(e.currentTarget, async () => {
    const m = $('#mo', c), d = { motivo: m.value, venta: m.selectedIndex === 0 }; if (mv) { d.imei = $('#im', c).value; if (!d.imei) throw new Error('Elige el IMEI que sale'); } else { d.id = p.id; d.cantidad = $('#n', c).value; }
    await call('salida', d); aviso('Salida guardada', 'ok'); cierra();
  }, $('.err', c));
}

/* ═════════ ESCÁNER ═════════
   Sin fn: reconoce solo si es un IMEI o un código de barras y abre lo que toca. */
function escaner(fn, op = {}) {
  const c = ventana(op.imei ? 'Escanear IMEI' : 'Escanear', `<div id="vid"><p>Abriendo la cámara…</p></div><p id="ec" role="status" style="min-height:22px;margin-top:10px" class="ch mut">${op.imei ? 'Apunta al código de barras del IMEI, en la caja del móvil.' : 'Apunta al código de barras del accesorio o al IMEI de un móvil.'}</p>
  <form style="display:flex;gap:8px;margin-top:8px"><input id="ma" autocomplete="off" placeholder="O escríbelo aquí" aria-label="Código"><button class="btn s">Usar</button></form>${op.seguido ? '<div class="pi"><button class="btn" id="fi">Terminar</button></div>' : ''}`);
  const v = $('#vid', c), ec = $('#ec', c); let vivo = true, st = null, h5 = null, ult = '', tu = 0;
  alCerrar = () => { vivo = false; st && st.getTracks().forEach(t => t.stop()); if (h5) { try { h5.stop().catch(() => {}); } catch (e) {} } };
  const di = (t, mal) => { ec.textContent = t; ec.style.color = mal ? 'var(--ko)' : 'var(--ok)'; };
  const leido = (s, mano) => {
    s = String(s).trim(); if (!vivo || !s) return; const t = Date.now(); if (!mano && s === ult && t - tu < 2500) return; ult = s; tu = t;
    const n = s.replace(/\D/g, ''), im = esImei(n) && n.length >= s.length - 6 ? n : ''; if (op.imei && !im) { if (mano) di('Eso no es un IMEI de 15 cifras correcto', 1); return; }
    pita(); const x = im || s;
    if (!fn) return busca(x, !!im); if (!op.seguido) return fn(x); const r = fn(x); di(r.mal || r.bien, r.mal); $('#ma', c).value = '';
  };
  $('form', c).onsubmit = e => { e.preventDefault(); leido($('#ma', c).value, 1); }; if (op.seguido) $('#fi', c).onclick = () => op.fin();
  if (ancho()) $('#ma', c).focus();   // en el PC sirve también una pistola lectora
  (async () => {
    const V = { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } };
    try {
      const F = ['code_128', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_39', 'qr_code']; let det = null;
      if ('BarcodeDetector' in window) { const ok = await BarcodeDetector.getSupportedFormats(), f = F.filter(x => ok.includes(x)); if (f.includes('code_128')) det = new BarcodeDetector({ formats: f }); }
      if (det) {
        st = await navigator.mediaDevices.getUserMedia({ video: V });
        if (!vivo) return st.getTracks().forEach(t => t.stop()); const w = document.createElement('video'); w.playsInline = w.muted = true; w.srcObject = st; v.replaceChildren(w); v.classList.add('on'); await w.play(); linterna(st.getVideoTracks()[0], v);
        while (vivo) { try { for (const r of await det.detect(w)) { leido(r.rawValue); if (!vivo) break; } } catch (e) {} await new Promise(r => setTimeout(r, 120)); }
      } else {
        if (!window.Html5Qrcode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'html5-qrcode.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
        if (!vivo) return; v.replaceChildren(); h5 = new Html5Qrcode('vid', { verbose: false, formatsToSupport: [0, 3, 5, 9, 10, 14, 15] }); await h5.start({ facingMode: 'environment' }, { fps: 12, videoConstraints: V }, t => leido(t), () => {}); if (!vivo) h5.stop().catch(() => {});
      }
    } catch (e) { if (vivo) v.innerHTML = `<p>${e && e.name === 'NotAllowedError' ? 'Da permiso a la cámara para escanear, o escribe el código debajo.' : 'No se ha podido abrir la cámara. Escribe el código debajo.'}</p>`; }
  })();
}
function linterna(t, v) { if (!t.getCapabilities || !t.getCapabilities().torch) return; let on = false; const b = document.createElement('button'); b.className = 'ib'; b.style.cssText = 'position:absolute;right:8px;bottom:8px;background:rgba(16,24,40,.6);color:#fff'; b.setAttribute('aria-label', 'Linterna'); b.innerHTML = ic('luz'); b.onclick = () => { on = !on; t.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); }; v.append(b); }
let au = null; function pita() { navigator.vibrate && navigator.vibrate(50); try { au = au || new (window.AudioContext || webkitAudioContext)(); const o = au.createOscillator(), g = au.createGain(); o.frequency.value = 1250; g.gain.value = .08; o.connect(g).connect(au.destination); o.start(); o.stop(au.currentTime + .08); } catch (e) {} }
async function busca(x, im) {
  if (!im) { const p = S.D.productos.find(q => q.codigo && q.codigo.replace(/^0+/, '') === x.replace(/^0+/, '')); if (p) return ficha(p.id); const c = ventana('Código nuevo', `<p>Ningún producto tiene el código <b style="font-weight:600">${esc(x)}</b>.</p><div class="pi"><button class="btn s" data-x>Cancelar</button><button class="btn" id="cr">Crear producto</button></div>`); $('#cr', c).onclick = () => editar(null, { codigo: x }); return; }
  const u = S.D.unidades.find(q => q.imei === x || q.imei2 === x);
  if (u) { const p = prod(u.idProducto), c = ventana('Está en stock', `<p><b style="font-weight:600">${esc(p.nombre)}</b></p><p class="mut num">${esc([u.imei, u.detalle, 'desde el ' + dia(u.entrada)].filter(Boolean).join(' · '))}</p><div class="pi"><button class="btn s" id="vf">Ver ficha</button><button class="btn" id="ds">Dar salida</button></div>`); $('#vf', c).onclick = () => ficha(p.id); $('#ds', c).onclick = () => salida(p, u.imei); return; }
  const c = ventana('IMEI ' + x, '<p id="q" role="status">Buscando…</p>'); let r; try { r = await call('imei', { imei: x }); } catch (e) { if ($('#q', c)) $('#q', c).textContent = e.message; return; } if (!c.isConnected) return;
  const s = prod(S.D.tac[x.slice(0, 8)]), l = [{ imei: x, detalle: '' }];   // las 8 primeras cifras dicen el modelo
  c.innerHTML = (r.unidad ? `<p>${esc(r.producto)}: <b style="font-weight:600">${r.unidad.estado === 'vendido' ? 'vendido' : 'dado de baja'}</b> el ${dia(r.unidad.salida)}.</p><div class="card" style="margin-top:10px;overflow:hidden">${r.movimientos.map(filaMov).join('')}</div>` : '<p>Este móvil no está en el inventario.</p>')
    + `<div class="pi" style="flex-direction:column">${s ? `<button class="btn" id="s1" style="white-space:normal">Entrada como ${esc(s.nombre)}</button>` : ''}<button class="btn ${s ? 's' : ''}" id="s2">${s ? 'Es otro modelo' : 'Darle entrada'}</button></div>`;
  if (s) $('#s1', c).onclick = () => entrada(s, l);
  $('#s2', c).onclick = () => { const w = ventana('¿Qué modelo es?', `<div style="margin:0 -20px">${S.D.productos.filter(p => p.tipo === 'movil').sort(porNombre).map(p => filaProd(p, `data-p="${p.id}"`)).join('')}<button class="fil" id="nu"><span class="ic">${ic('mas')}</span><span class="c"><b>Crear un modelo nuevo</b></span></button></div>`); $$('[data-p]', w).forEach(b => b.onclick = () => entrada(prod(b.dataset.p), l)); $('#nu', w).onclick = () => editar(null, { imei: x }, p => entrada(p, p.tipo === 'movil' ? l : [])); };
}

/* ═════════ AJUSTES ═════════ */
function ajustes() {
  const D = S.D, a = D.avisos || {}, s = D.seguridad || {}, E = { activo: ['Activo', 'ok'], pendiente: ['Por aprobar', 'am'], bloqueado: ['Bloqueado', 'ko'] };
  const caja = (t, h) => `<section class="card" style="padding:16px 18px"><h2 style="margin-bottom:8px">${t}</h2>${h}</section>`;
  return `<div class="cab"><h1>Ajustes</h1></div><div class="dos" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">
  ${admin() ? `<section class="card sec"><header><h2>Equipo</h2></header>${D.equipo.map(e => `<div class="fil" style="flex-wrap:wrap"><span class="c"><b>${esc(e.nombre)}</b><span class="mut ch" style="overflow-wrap:anywhere">${esc(e.correo)}</span></span><span class="pill ${E[e.estado][1]}">${e.rol === 'admin' ? 'Administrador' : E[e.estado][0]}</span>${e.rol === 'admin' ? '' : e.estado === 'activo' ? `<button class="btn s" onclick="empleado('${e.id}','bloqueado',this)">Bloquear</button>` : `<button class="btn" onclick="empleado('${e.id}','activo',this)">${e.estado === 'pendiente' ? 'Aprobar' : 'Activar'}</button>`}</div>`).join('')}<div class="fil"><span class="c mut ch">Cada empleado crea su cuenta desde la pantalla de entrada y tú la apruebas aquí.</span></div></section>
  ${caja('Avisos de stock bajo', `<label class="swt"><input type="checkbox" id="av" ${a.activo ? 'checked' : ''}><span>Mandarme un correo cuando algo llegue a su mínimo</span></label><label class="f" style="margin-top:4px"><span>Correo</span><input id="ac" type="email" value="${esc(a.correo)}"></label><button class="btn s" style="margin-top:12px" onclick="hace(this,async()=>{await call('avisos',{activo:$('#av').checked,correo:$('#ac').value});aviso('Avisos guardados','ok')})">Guardar avisos</button>`)}
  ${caja('Entrar sin contraseña', `<p class="mut ch"><b style="font-weight:600;color:var(--tx)">Llave NFC.</b> ${s.llave ? 'Hay una llave guardada. Mantén pulsado «Entrar» 3 segundos para usarla.' : 'Mantén pulsado «Entrar» 3 segundos y pásala: la primera queda guardada como la tuya.'}</p>${s.llave ? `<button class="btn s" style="margin:8px 0 6px" onclick="confirma('Quitar la llave','La próxima llave que se pase quedará guardada como la del administrador.','Quitar',()=>call('llaveQuitar'))">Quitar llave</button>` : ''}<p class="mut ch" style="margin-top:12px"><b style="font-weight:600;color:var(--tx)">Google Authenticator.</b> ${s.totp ? 'Activado. Deja el correo vacío y pon el código de 6 cifras como contraseña.' : 'Entra solo con el código de 6 cifras, sin escribir el correo.'}</p><div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap"><button class="btn s" onclick="hace(this,totp)">${s.totp ? 'Vincular otro móvil' : 'Activar'}</button>${s.totp ? `<button class="btn ko" onclick="confirma('Quitar Google Authenticator','Dejarás de poder entrar con el código de 6 cifras.','Quitar',()=>call('totpQuitar'))">Quitar</button>` : ''}</div>`)}` : ''}
  ${caja('Mi contraseña', `<form onsubmit="event.preventDefault();miClave(this)"><input type="text" autocomplete="username" value="${esc(D.yo.correo)}" hidden><label class="f" style="margin-top:0"><span>Actual</span><input id="c1" type="password" autocomplete="current-password"></label><label class="f"><span>Nueva (8 caracteres o más)</span><input id="c2" type="password" autocomplete="new-password"></label><button class="btn s" style="margin-top:12px">Cambiar contraseña</button></form>`)}
  ${caja('La app', `<p class="mut ch" style="overflow-wrap:anywhere">Has entrado como ${esc(D.yo.nombre)} (${esc(D.yo.correo)}).</p><div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn s" onclick="instala()">Instalar app</button><button class="btn s" onclick="comparte()">Compartir</button><button class="btn ko" onclick="fuera()">${ic('sale')}Salir</button></div>`)}</div>`;
}
const empleado = (id, estado, b) => hace(b, async () => { await call('empleado', { id, estado }); aviso(estado === 'activo' ? 'Ya puede entrar' : 'Cuenta bloqueada', 'ok'); });
const miClave = f => hace($('button', f), async () => { const r = await call('miClave', { actual: $('#c1').value, nueva: $('#c2').value }); S.token = r.token; pon('inv_t', r.token); f.reset(); aviso('Contraseña cambiada', 'ok'); });
async function totp() {
  const d = await call('totpIniciar'), c = ventana('Google Authenticator', `<p class="mut">Escanea este código con la app y escribe las 6 cifras que salgan.</p><div id="qr"></div><p class="ch mut" style="text-align:center;overflow-wrap:anywhere">¿Es este mismo móvil? <a href="${esc(d.uri)}" style="color:var(--ad)">Ábrelo en Authenticator</a> o usa la clave ${d.secreto}</p><label class="f"><span>Código</span><input id="tc" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label><div class="err" role="alert"></div><div class="pi"><button class="btn" id="ok">Activar</button></div>`);
  new QRCode($('#qr', c), { text: d.uri, width: 200, height: 200 }); $('#ok', c).onclick = e => hace(e.currentTarget, async () => { await call('totpConfirmar', { codigo: $('#tc', c).value }); cierra(); aviso('Google Authenticator activado', 'ok'); }, $('.err', c));
}

/* ═════════ INSTALAR Y COMPARTIR ═════════ */
let dip = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); dip = e; });
async function instala() {
  if (dip) { dip.prompt(); await dip.userChoice; dip = null; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), ya = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  ventana('Instalar la app', ya ? '<p>Ya la estás usando instalada.</p>' : ios ? '<ol style="padding-left:20px;line-height:1.8"><li>Abre esta página en Safari.</li><li>Pulsa el botón Compartir (el cuadrado con la flecha hacia arriba).</li><li>Elige «Añadir a pantalla de inicio» y pulsa Añadir.</li></ol>' : '<p>Abre el menú del navegador (los tres puntos) y elige «Instalar aplicación» o «Añadir a pantalla de inicio». Si no sale, es que ya la tienes instalada.</p>');
}
async function comparte() {
  const t = 'Inventario de FuturMovil'; if (navigator.share) { try { return await navigator.share({ title: t, text: t, url: URL_APP }); } catch (e) { if (e.name === 'AbortError') return; } }
  const x = encodeURIComponent(t + ' ' + URL_APP), c = ventana('Compartir', `<p class="mut">${URL_APP}</p><div class="pi" style="flex-direction:column"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${x}">WhatsApp</a><a class="btn s" href="mailto:?subject=${encodeURIComponent(t)}&body=${x}">Correo</a><button class="btn s" id="cp">Copiar enlace</button></div>`);
  $('#cp', c).onclick = () => navigator.clipboard.writeText(URL_APP).then(() => { cierra(); aviso('Enlace copiado', 'ok'); });
}

/* ═════════ ARRANQUE ═════════ */
async function refresca() { if (!S.token || document.hidden) return; try { const r = await call('datos', { ver: S.D ? S.D.ver : -1 }); if (!r.igual) toma(r); } catch (e) { if (!S.D && S.token) $('#raiz').innerHTML = `<div id="auth"><div class="abox card" style="padding:22px"><p>${esc(e.message)}</p><button class="btn w" style="margin-top:14px" onclick="location.reload()">Reintentar</button></div></div>`; } }
const par = new URLSearchParams(location.search).get('llave');
if (S.token) { if (S.D) pinta(); else $('#raiz').innerHTML = '<div id="auth" class="mut"><span class="spin"></span></div>'; refresca(); } else acceso();
if (par) llave(par);
setInterval(refresca, 20000); document.addEventListener('visibilitychange', refresca);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
