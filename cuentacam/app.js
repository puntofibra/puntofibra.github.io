import { contarPiezas, sinRepetidos, Puerta, estable } from './motor.js';

const VERSION = '3';
const MODELO = new URL('./ia/v10/modelo.tflite', import.meta.url).href;
const $ = id => document.getElementById(id);
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem('cuentacam.' + k)) ?? d; } catch { return d; } };
const anota = (k, v) => { try { localStorage.setItem('cuentacam.' + k, JSON.stringify(v)); return true; } catch { return false; } };

// Nombres en español: [singular, plural]
const N = { person: 'persona', bicycle: 'bici', car: 'coche', motorcycle: 'moto', airplane: 'avión|aviones', bus: 'autobús|autobuses', train: 'tren|trenes', truck: 'camión|camiones', boat: 'barco', 'traffic light': 'semáforo', 'fire hydrant': 'boca de riego|bocas de riego', 'stop sign': 'señal de stop|señales de stop', 'parking meter': 'parquímetro', bench: 'banco', bird: 'pájaro', cat: 'gato', dog: 'perro', horse: 'caballo', sheep: 'oveja', cow: 'vaca', elephant: 'elefante', bear: 'oso', zebra: 'cebra', giraffe: 'jirafa', backpack: 'mochila', umbrella: 'paraguas|paraguas', handbag: 'bolso', tie: 'corbata', suitcase: 'maleta', frisbee: 'frisbee', skis: 'par de esquís|pares de esquís', snowboard: 'tabla de snow|tablas de snow', 'sports ball': 'pelota', kite: 'cometa', 'baseball bat': 'bate', 'baseball glove': 'guante', skateboard: 'monopatín|monopatines', surfboard: 'tabla de surf|tablas de surf', 'tennis racket': 'raqueta', bottle: 'botella', 'wine glass': 'copa', cup: 'taza o vaso|tazas y vasos', fork: 'tenedor|tenedores', knife: 'cuchillo', spoon: 'cuchara', bowl: 'cuenco', banana: 'plátano', apple: 'manzana', sandwich: 'bocadillo', orange: 'naranja', broccoli: 'brócoli', carrot: 'zanahoria', 'hot dog': 'perrito caliente|perritos calientes', pizza: 'pizza', donut: 'dónut|dónuts', cake: 'tarta', chair: 'silla', couch: 'sofá', 'potted plant': 'planta', bed: 'cama', 'dining table': 'mesa', toilet: 'váter|váteres', tv: 'pantalla', laptop: 'portátil|portátiles', mouse: 'ratón|ratones', remote: 'mando', keyboard: 'teclado', 'cell phone': 'móvil|móviles', microwave: 'microondas|microondas', oven: 'horno', toaster: 'tostadora', sink: 'fregadero', refrigerator: 'nevera', book: 'libro', clock: 'reloj|relojes', vase: 'jarrón|jarrones', scissors: 'tijeras|tijeras', 'teddy bear': 'peluche', 'hair drier': 'secador|secadores', toothbrush: 'cepillo de dientes|cepillos de dientes' };
const llama = (k, n) => { const [s, p] = (N[k] || k).split('|'); return n === 1 ? s : p || s + 's'; };

const E = {
  modo: lee('modo', 'objetos'), camara: null, lado: lee('lado', 'environment'), foto: null, quieta: false,
  filtro: null, cajas: [], hist: [], piezas: null, manual: { mas: [], menos: [] }, unidad: 0, marcando: false,
  rect: null, total: 0, activo: false, sens: lee('sens', { objetos: 50, piezas: 50 }),
};
const puerta = new Puerta();
Object.assign(puerta, lee('puerta', {}));
const video = $('video'), quieta = $('quieta'), marcas = $('marcas'), g = marcas.getContext('2d');
const trabajo = document.createElement('canvas'), tg = trabajo.getContext('2d', { willReadFrequently: true });

/* ---------- IA ---------- */
let detector = null, cargando = null, reloj = 0;
const sinGrafica = () => { const c = document.createElement('canvas'), x = c.getContext('webgl2'); x?.getExtension('WEBGL_lose_context')?.loseContext(); return !x; };
const porque = () => sinGrafica() ? 'Este navegador tiene la aceleración gráfica apagada y la IA la necesita. Actívala en sus ajustes o prueba con Chrome. «Piezas» sí funciona.' : 'No se ha podido cargar la IA. Mira la conexión y vuelve a intentarlo.';
function cargaIA() {
  return cargando ||= (async () => {
    const { ObjectDetector, FilesetResolver } = await import('./ia/v10/vision_bundle.mjs');
    const base = await FilesetResolver.forVisionTasks(new URL('./ia/v10/wasm', import.meta.url).href);
    const crea = delegate => ObjectDetector.createFromOptions(base, { baseOptions: { modelAssetPath: MODELO, delegate }, runningMode: 'VIDEO', scoreThreshold: 0.15, maxResults: 100 });
    // Empieza por el procesador, que funciona en todos. Solo si va lento prueba la gráfica, y se queda la más rápida.
    const tela = document.createElement('canvas'); tela.width = tela.height = 320; tela.getContext('2d').fillRect(0, 0, 320, 320);
    const prueba = async con => {
      const d = await crea(con); let ms;
      for (let i = 0; i < 3; i++) { const t = performance.now(); reloj = Math.max(reloj + 1, t); d.detectForVideo(tela, reloj); ms = performance.now() - t; }
      return { d, ms };
    };
    const cpu = await prueba('CPU');
    detector = cpu.d;
    if (cpu.ms > 200) try { const gpu = await prueba('GPU'); if (gpu.ms < cpu.ms * 0.7) detector = gpu.d; } catch (e) { console.warn('Sin gráfica:', e); }
  })().catch(e => { cargando = null; throw e; });
}
function detecta(lienzo) {
  reloj = Math.max(reloj + 1, performance.now());
  return detector.detectForVideo(lienzo, reloj).detections.filter(d => N[d.categories[0].categoryName]).map(d => ({
    clase: d.categories[0].categoryName, p: d.categories[0].score,
    caja: [d.boundingBox.originX / lienzo.width, d.boundingBox.originY / lienzo.height, d.boundingBox.width / lienzo.width, d.boundingBox.height / lienzo.height],
  }));
}
// Con la imagen quieta hay tiempo: además de entera, la mira por trozos ampliados para ver lo pequeño
async function detectaFino(lienzo) {
  let r = detecta(lienzo);
  const n = lienzo.width > lienzo.height ? [3, 2] : [2, 3], t = document.createElement('canvas');
  const fw = 1 / n[0] * 1.3, fh = 1 / n[1] * 1.3;
  for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const x = i * (1 - fw) / (n[0] - 1), y = j * (1 - fh) / (n[1] - 1);
    t.width = lienzo.width * fw; t.height = lienzo.height * fh;
    t.getContext('2d').drawImage(lienzo, -x * lienzo.width, -y * lienzo.height);
    const corta = c => (x > 0 && c[0] < .015) || (y > 0 && c[1] < .015) || (x + fw < .999 && c[0] + c[2] > .985) || (y + fh < .999 && c[1] + c[3] > .985);
    r = r.concat(detecta(t).filter(d => !corta(d.caja)).map(d => ({ ...d, caja: [x + d.caja[0] * fw, y + d.caja[1] * fh, d.caja[2] * fw, d.caja[3] * fh] })));
    await new Promise(f => setTimeout(f));
  }
  return r;
}

/* ---------- Cámara e imagen ---------- */
function avisa(t) { $('aviso').hidden = !t; $('aviso').textContent = t || ''; }
let turno = 0;
async function abreCamara() {
  const mio = ++turno;
  cierraCamara(); E.foto = null; descongela();
  if (!navigator.mediaDevices?.getUserMedia) return avisa('Este navegador no deja usar la cámara. Prueba con «Foto».');
  avisa('Abriendo la cámara…');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: E.lado }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (mio !== turno || !E.activo) return s.getTracks().forEach(t => t.stop());
    E.camara = s; video.srcObject = s; await video.play();
    s.getVideoTracks()[0].onended = () => { if (E.camara === s) avisa('La cámara se ha parado. Sal y vuelve a abrirla.'); };
    const real = s.getVideoTracks()[0].getSettings().facingMode;
    video.style.transform = (real || E.lado) === 'user' ? 'scaleX(-1)' : '';
    avisa('');
  } catch (e) {
    if (mio !== turno) return;
    avisa(e.name === 'NotAllowedError' ? 'No hay permiso para la cámara. Actívalo en el candado de la barra del navegador, o usa «Foto».'
      : e.name === 'NotFoundError' ? 'No encuentro ninguna cámara. Puedes usar «Foto».' : 'La cámara no se abre. Puede que la esté usando otra app.');
  }
  pantalla();
}
function cierraCamara() { E.camara?.getTracks().forEach(t => t.stop()); E.camara = null; video.srcObject = null; }

// Copia a `trabajo` justo lo que se ve en pantalla (recortado en cámara, entero en foto)
function captura(lado) {
  const W = marcas.clientWidth, H = marcas.clientHeight;
  if (!W || !H) return false;
  if (E.quieta || E.foto) {
    const o = E.foto || quieta, k = Math.min(1, lado / Math.max(o.width, o.height));
    trabajo.width = Math.round(o.width * k); trabajo.height = Math.round(o.height * k);
    tg.drawImage(o, 0, 0, trabajo.width, trabajo.height); return true;
  }
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!E.camara || !vw || video.readyState < 2) return false;
  const e = Math.max(W / vw, H / vh), sw = W / e, sh = H / e, k = Math.min(1, lado / Math.max(sw, sh));
  trabajo.width = Math.round(sw * k); trabajo.height = Math.round(sh * k);
  tg.save();
  if (video.style.transform) { tg.translate(trabajo.width, 0); tg.scale(-1, 1); }
  tg.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, trabajo.width, trabajo.height);
  tg.restore();
  return true;
}
function congela(origen) {
  if (origen) E.foto = origen;
  else {
    if (!captura(1600)) return;
    const c = document.createElement('canvas'); c.width = trabajo.width; c.height = trabajo.height; c.getContext('2d').drawImage(trabajo, 0, 0); E.foto = c;
  }
  quieta.width = E.foto.width; quieta.height = E.foto.height; quieta.getContext('2d').drawImage(E.foto, 0, 0);
  quieta.style.objectFit = 'contain'; quieta.hidden = false; video.hidden = true;
  E.quieta = true; E.manual = { mas: [], menos: [] }; E.cajas = []; E.piezas = null; E.hist = [];
  analizaQuieta();
}
function descongela() { E.quieta = false; E.foto = null; quieta.hidden = true; video.hidden = false; E.hist = []; E.cajas = []; E.piezas = null; E.manual = { mas: [], menos: [] }; marcaUna(false); }

let quietaN = 0;
async function analizaQuieta() {
  const n = ++quietaN;
  if (E.modo === 'puerta') return;
  if (E.modo === 'piezas') { captura(900); E.piezas = contarPiezas(tg.getImageData(0, 0, trabajo.width, trabajo.height), { sens: E.sens.piezas / 100, unidad: E.unidad }); return pantalla(); }
  avisa(detector ? 'Contando con detalle…' : 'Preparando la IA. La primera vez tarda un poco…');
  try { await cargaIA(); if (n !== quietaN) return; const r = await detectaFino(E.foto); if (n !== quietaN) return; E.cajas = r; avisa(''); }
  catch (e) { console.error(e); if (n === quietaN) avisa(porque()); }
  pantalla();
}

/* ---------- Bucle en directo ---------- */
let sigue = false, falloIA = 0;
async function bucle() {
  if (sigue) return; sigue = true;
  while (E.activo) {
    const t = performance.now();
    if (!E.quieta && E.camara && !document.hidden) {
      try {
        if (E.modo === 'piezas') {
          if (captura(480)) { E.piezas = contarPiezas(tg.getImageData(0, 0, trabajo.width, trabajo.height), { sens: E.sens.piezas / 100, unidad: E.unidad }); pantalla(); }
        } else if (t > falloIA) {
          if (!detector) { avisa('Preparando la IA. La primera vez tarda un poco…'); await cargaIA(); if (E.camara && !E.quieta) avisa(''); }
          if (E.activo && !E.quieta && E.modo !== 'piezas' && captura(800)) {
            E.cajas = detecta(trabajo);
            if (E.modo === 'puerta') cuentaPuerta(performance.now());
            pantalla();
          }
        }
      } catch (e) { console.error(e); falloIA = performance.now() + 5000; avisa(porque()); }
    }
    const usado = performance.now() - t;
    await new Promise(f => setTimeout(f, Math.max(15, (E.modo === 'piezas' ? 160 : 66) - usado)));
  }
  sigue = false;
}
const umbral = () => 0.65 - 0.45 * E.sens.objetos / 100;
const visibles = () => sinRepetidos(E.cajas.filter(c => c.p >= umbral()));

function cuentaPuerta(t) {
  const gente = sinRepetidos(E.cajas.filter(c => c.clase === 'person' && c.p >= 0.4)).map(c => c.caja);
  for (const c of puerta.paso(gente, t)) { pita(c.entra ? 880 : 520); guardaPuerta(); }
}
const guardaPuerta = () => anota('puerta', { linea: puerta.linea, invertida: puerta.invertida, entran: puerta.entran, salen: puerta.salen });

let audio;
function pita(f, d = .12) {
  if (!audio || audio.state !== 'running') return;
  const o = audio.createOscillator(), v = audio.createGain(); o.frequency.value = f; o.connect(v).connect(audio.destination);
  v.gain.setValueAtTime(.2, audio.currentTime); v.gain.exponentialRampToValueAtTime(.001, audio.currentTime + d); o.start(); o.stop(audio.currentTime + d);
}

/* ---------- Pintar ---------- */
function encaje() {
  const W = marcas.clientWidth, H = marcas.clientHeight;
  if (!E.quieta) return [0, 0, W, H];
  const k = Math.min(W / E.foto.width, H / E.foto.height), w = E.foto.width * k, h = E.foto.height * k;
  return [(W - w) / 2, (H - h) / 2, w, h];
}
let llenoAntes = false;
function pantalla() {
  const dpr = Math.min(2, devicePixelRatio || 1), W = marcas.clientWidth, H = marcas.clientHeight;
  if (marcas.width !== Math.round(W * dpr) || marcas.height !== Math.round(H * dpr)) { marcas.width = Math.round(W * dpr); marcas.height = Math.round(H * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const [X, Y, A, B] = E.rect = encaje();
  const etiqueta = (t, x, y, fondo = '#e4210f') => {
    g.font = '800 14px Archivo, sans-serif'; const a = g.measureText(t).width + 10;
    x = Math.min(Math.max(x, 0), W - a); y = Math.min(Math.max(y, 0), H - 22);
    g.fillStyle = fondo; g.fillRect(x, y, a, 22); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t, x + 5, y + 12);
  };
  const caja = (c, t, color) => {
    const x = X + c[0] * A, y = Y + c[1] * B, w = c[2] * A, h = c[3] * B;
    g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeRect(x, y, w, h); g.lineWidth = 3; g.strokeStyle = color || '#e4210f'; g.strokeRect(x, y, w, h);
    etiqueta(t, x, y, color);
  };
  const punto = (x, y, t) => {
    const r = Math.max(9, Math.min(13, A / 30)); x = X + x * A; y = Y + y * B;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#e4210f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    if (t) { g.font = `800 ${r * 1.1}px Archivo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, x, y + 1); }
  };
  let total = 0, que = '', det = '', lleno = false;

  if (E.modo === 'objetos') {
    const v = visibles(), n = {};
    v.forEach(c => n[c.clase] = (n[c.clase] || 0) + 1);
    const cuenta = lista => lista.length;
    const elegidas = E.filtro ? v.filter(c => c.clase === E.filtro) : v;
    const vistos = elegidas.filter(c => !E.manual.menos.some(m => dentro(m, c.caja)));
    vistos.forEach((c, i) => caja(c.caja, String(i + 1)));
    E.manual.mas.forEach((m, i) => punto(m[0], m[1], String(vistos.length + i + 1)));
    total = cuenta(vistos) + E.manual.mas.length;
    if (!E.quieta) { E.hist.push(total); if (E.hist.length > 9) E.hist.shift(); total = estable(E.hist); }
    que = E.filtro ? llama(E.filtro, total) : total === 1 ? 'objeto' : 'objetos';
    chips(n);
    det = E.quieta ? 'Toca una marca para quitarla o un hueco para añadir.' : v.length ? '' : 'Apunta a algo que se vea entero.';
  } else if (E.modo === 'puerta') {
    puerta.pistas.filter(k => performance.now() - k.t < 250).forEach(k => caja(k.caja, String(k.id), '#111'));
    pintaLinea();
    total = Math.max(0, puerta.entran - puerta.salen);
    que = 'dentro'; det = `${puerta.entran} ${puerta.entran === 1 ? 'entrada' : 'entradas'}, ${puerta.salen} ${puerta.salen === 1 ? 'salida' : 'salidas'}`;
    const tope = +$('aforo').value || 0; lleno = tope > 0 && total >= tope;
    if (lleno) que = 'aforo completo';
    if (lleno && !llenoAntes) { pita(300, .8); navigator.vibrate?.(400); }
  } else {
    const p = E.piezas, lista = (p?.piezas || []).filter(c => !E.manual.menos.some(m => dentro(m, c.caja)));
    lista.forEach(c => punto(c.x, c.y, c.n > 1 ? '×' + c.n : ''));
    E.manual.mas.forEach(m => punto(m[0], m[1], '+'));
    total = lista.reduce((s, c) => s + c.n, 0) + E.manual.mas.length;
    if (!E.quieta) { E.hist.push(total); if (E.hist.length > 7) E.hist.shift(); total = estable(E.hist); }
    que = total === 1 ? 'pieza' : 'piezas';
    const juntas = lista.filter(c => c.n > 1).length;
    det = p?.llena ? 'Aleja la cámara: hace falta ver el fondo liso alrededor.' : E.marcando ? 'Toca una pieza que esté suelta.'
      : juntas ? `Hay ${juntas === 1 ? 'un montón' : juntas + ' montones'} de piezas juntas: ese número es estimado. Sepáralas para afinar.`
      : E.quieta ? 'Toca una marca para quitarla o un hueco para añadir.' : 'Pon las piezas separadas sobre un fondo liso.';
  }
  llenoAntes = lleno; document.body.classList.toggle('lleno', lleno);
  E.total = total;
  $('numero').textContent = total; $('numero').classList.toggle('largo', total > 99);
  $('que').textContent = que; $('detalle').textContent = det;
  $('una').textContent = E.unidad ? 'Tamaño automático' : 'Marcar una pieza';
  $('congelar').textContent = E.quieta ? (E.camara ? 'Seguir en directo' : 'Abrir cámara') : 'Congelar';
  $('congelar').disabled = !E.quieta && !E.camara;
}
const dentro = (m, c) => m[0] >= c[0] - .01 && m[0] <= c[0] + c[2] + .01 && m[1] >= c[1] - .01 && m[1] <= c[1] + c[3] + .01;

let chipsAntes = '';
function chips(n) {
  if (E.filtro && !(E.filtro in n)) n[E.filtro] = 0;
  const l = Object.keys(n).sort((a, b) => llama(a, 2).localeCompare(llama(b, 2), 'es'));
  const firma = E.filtro + l.map(k => k + n[k]).join();
  if (firma === chipsAntes) return; chipsAntes = firma;
  const caja = $('chips'), ya = new Map([...caja.children].map(b => [b.dataset.k, b]));
  const pon = (k, t) => { const b = ya.get(k) || Object.assign(document.createElement('button'), { onclick() { E.filtro = this.dataset.k || null; E.hist = []; E.manual = { mas: [], menos: [] }; pantalla(); } }); b.dataset.k = k; b.textContent = t; b.setAttribute('aria-pressed', String((E.filtro || '') === k)); ya.delete(k); caja.append(b); };
  pon('', 'Todo'); l.forEach(k => pon(k, `${llama(k, 2)} ${n[k]}`)); ya.forEach(b => b.remove());
}
function pintaLinea() {
  const [X, Y, A, B] = E.rect, p = puerta.linea.map(([x, y]) => [X + x * A, Y + y * B]);
  g.lineCap = 'butt';
  for (const [a, c] of [[9, '#fff'], [5, '#e4210f']]) { g.lineWidth = a; g.strokeStyle = c; g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.stroke(); }
  for (const [x, y] of p) { g.beginPath(); g.arc(x, y, 15, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#e4210f'; g.stroke(); }
  // Flecha hacia dentro
  const dx = p[1][0] - p[0][0], dy = p[1][1] - p[0][1], l = Math.hypot(dx, dy) || 1, s = puerta.invertida ? -1 : 1;
  const nx = dy / l * s, ny = -dx / l * s, mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2, fx = mx + nx * 62, fy = my + ny * 62;
  g.lineWidth = 8; g.strokeStyle = '#e4210f'; g.beginPath(); g.moveTo(mx, my); g.lineTo(fx - nx * 14, fy - ny * 14); g.stroke();
  g.fillStyle = '#e4210f'; g.beginPath(); g.moveTo(fx + nx * 8, fy + ny * 8); g.lineTo(fx - nx * 16 - ny * 15, fy - ny * 16 + nx * 15); g.lineTo(fx - nx * 16 + ny * 15, fy - ny * 16 - nx * 15); g.fill();
  g.font = '800 15px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.lineJoin = 'round';
  const tx = Math.min(Math.max(fx + nx * 36, 36), marcas.clientWidth - 36), ty = Math.min(Math.max(fy + ny * 28, 14), marcas.clientHeight - 14);
  g.strokeText('DENTRO', tx, ty); g.fillStyle = '#111'; g.fillText('DENTRO', tx, ty);
}

/* ---------- Toques sobre la imagen ---------- */
let agarre = -1;
const donde = e => { const r = marcas.getBoundingClientRect(), [X, Y, A, B] = E.rect || encaje(); return [(e.clientX - r.left - X) / A, (e.clientY - r.top - Y) / B]; };
marcas.addEventListener('pointerdown', e => {
  const m = donde(e);
  if (E.modo === 'puerta') {
    const [, , A, B] = E.rect || encaje(), d = puerta.linea.map(p => Math.hypot((p[0] - m[0]) * A, (p[1] - m[1]) * B));
    agarre = d[0] < d[1] ? 0 : 1; if (d[agarre] > 60) agarre = -1; else marcas.setPointerCapture(e.pointerId);
    return;
  }
  if (E.marcando && E.piezas) {
    const c = E.piezas.piezas.filter(c => dentro(m, c.caja)).sort((a, b) => a.area - b.area)[0];
    if (c) { E.unidad = c.area; marcaUna(false); E.hist = []; if (E.quieta) analizaQuieta(); }
    return;
  }
  if (!E.quieta || m[0] < 0 || m[1] < 0 || m[0] > 1 || m[1] > 1) return;
  const [, , A, B] = E.rect, cerca = l => l.findIndex(p => Math.hypot((p[0] - m[0]) * A, (p[1] - m[1]) * B) < 20);
  const i = cerca(E.manual.mas);
  if (i >= 0) E.manual.mas.splice(i, 1);
  else {
    const l = E.modo === 'piezas' ? E.piezas?.piezas || [] : visibles().filter(c => !E.filtro || c.clase === E.filtro);
    // La caja más pequeña que contiene el toque y no estaba ya quitada
    const c = l.filter(c => dentro(m, c.caja) && !E.manual.menos.some(q => dentro(q, c.caja))).sort((a, b) => a.caja[2] * a.caja[3] - b.caja[2] * b.caja[3])[0];
    if (c) E.manual.menos.push([c.caja[0] + c.caja[2] / 2, c.caja[1] + c.caja[3] / 2]); else E.manual.mas.push(m);
  }
  pantalla();
});
marcas.addEventListener('pointermove', e => { if (agarre < 0) return; puerta.linea[agarre] = donde(e).map(v => Math.min(.98, Math.max(.02, v))); puerta.pistas = []; pantalla(); });
for (const t of ['pointerup', 'pointercancel']) marcas.addEventListener(t, () => { if (agarre >= 0) { agarre = -1; guardaPuerta(); } });

/* ---------- Controles ---------- */
function marcaUna(v) { E.marcando = v; $('una').setAttribute('aria-pressed', String(v)); }
function ponModo(m) {
  if (m === 'puerta' && E.quieta) { descongela(); if (!E.camara && E.activo) abreCamara(); }
  E.modo = m; anota('modo', m); document.body.dataset.modo = m; E.hist = []; E.cajas = []; E.piezas = null; E.filtro = null; chipsAntes = ''; puerta.pistas = []; E.manual = { mas: [], menos: [] }; marcaUna(false); avisa(''); quietaN++;
  if (m !== 'puerta') $('sens').value = E.sens[m];
  document.querySelectorAll('.modos button').forEach(b => b.setAttribute('aria-current', String(b.dataset.modo === m)));
  document.querySelectorAll('.elige button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.ir === m)));
  if (E.activo) { pantalla(); if (E.quieta) analizaQuieta(); }
}
let despierta;
async function noDuermas() { try { if (E.activo && !document.hidden) despierta = await navigator.wakeLock?.request('screen'); } catch {} }
function entra() {
  E.activo = true; $('inicio').hidden = true; $('trabajo').hidden = false;
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
  noDuermas(); bucle(); pantalla();
}
function sal() { turno++; quietaN++; E.activo = false; cierraCamara(); descongela(); avisa(''); $('trabajo').hidden = true; $('inicio').hidden = false; document.body.classList.remove('lleno'); llenoAntes = false; despierta?.release?.().catch(() => {}); }

document.querySelectorAll('.modos button').forEach(b => b.onclick = () => ponModo(b.dataset.modo));
document.querySelectorAll('.elige button').forEach(b => b.onclick = () => ponModo(b.dataset.ir));
$('abrir').onclick = () => { entra(); abreCamara(); };
$('volver').onclick = sal;
$('girar').onclick = () => { E.lado = E.lado === 'user' ? 'environment' : 'user'; anota('lado', E.lado); abreCamara(); };
$('congelar').onclick = () => { if (!E.quieta) congela(); else if (E.camara) { quietaN++; descongela(); avisa(''); pantalla(); } else abreCamara(); };
$('una').onclick = () => { if (E.unidad) { E.unidad = 0; marcaUna(false); if (E.quieta) analizaQuieta(); return; } marcaUna(!E.marcando); pantalla(); };
$('sens').oninput = e => { E.sens[E.modo] = +e.target.value; anota('sens', E.sens); E.hist = []; if (E.quieta && E.modo === 'piezas') analizaQuieta(); else pantalla(); };
$('invertir').onclick = () => { puerta.invertida = !puerta.invertida; guardaPuerta(); pantalla(); };
let ceroT = 0;
$('cero').onclick = e => {
  const b = e.currentTarget;
  if (!ceroT) { b.textContent = 'Pulsa otra vez'; ceroT = setTimeout(() => { ceroT = 0; b.textContent = 'Poner a cero'; }, 2500); return; }
  clearTimeout(ceroT); ceroT = 0; b.textContent = 'Poner a cero'; puerta.reinicia(); guardaPuerta(); pantalla();
};
$('aforo').value = lee('aforo', ''); $('aforo').oninput = e => { anota('aforo', e.target.value); pantalla(); };

$('foto1').onclick = () => { if (E.modo === 'puerta') ponModo('objetos'); $('archivo').click(); };
$('foto2').onclick = () => $('archivo').click();
$('archivo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(b.width, b.height));
    const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    if (!E.activo) entra(); congela(c);
  } catch { if (!E.activo) entra(); avisa('Esa foto no se puede abrir. Prueba con otra.'); }
};

/* ---------- Guardar ---------- */
const NOMBRES = { objetos: 'Objetos', puerta: 'Puerta', piezas: 'Piezas' };
let porGuardar = null;
$('guardar').onclick = () => {
  const mini = document.createElement('canvas'); mini.width = mini.height = 124;
  if (captura(400)) { const s = Math.min(trabajo.width, trabajo.height); mini.getContext('2d').drawImage(trabajo, (trabajo.width - s) / 2, (trabajo.height - s) / 2, s, s, 0, 0, 124, 124); }
  porGuardar = { n: E.total, que: E.modo === 'puerta' ? `dentro (${$('detalle').textContent})` : $('que').textContent, modo: E.modo, t: Date.now(), foto: E.modo === 'puerta' ? '' : mini.toDataURL('image/jpeg', .6) };
  if (E.modo === 'puerta') porGuardar.que = `dentro (${puerta.entran} entradas, ${puerta.salen} salidas)`;
  $('previa').textContent = `${porGuardar.n} ${porGuardar.que}`; $('nombre').value = ''; $('dGuardar').returnValue = ''; $('dGuardar').showModal();
};
$('dGuardar').onclose = () => {
  if ($('dGuardar').returnValue !== 'si' || !porGuardar) return;
  const l = lee('lista', []); l.unshift({ ...porGuardar, nombre: $('nombre').value.trim() || NOMBRES[porGuardar.modo] });
  const bien = anota('lista', l.slice(0, 300)); porGuardar = null;
  avisa(bien ? 'Guardado en «Mis recuentos».' : 'No queda sitio. Borra algún recuento antiguo.'); setTimeout(() => { if ($('aviso').textContent.match(/^Guardado|^No queda/)) avisa(''); }, 2500);
};
const fecha = t => new Date(t).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function pintaLista() {
  const l = lee('lista', []), ul = $('lista'); ul.textContent = ''; $('csv').disabled = !l.length;
  if (!l.length) { const li = document.createElement('li'); li.className = 'nada'; li.textContent = 'Todavía no hay ninguno. Cuenta algo y pulsa «Guardar».'; ul.append(li); }
  l.forEach((r, i) => {
    const li = document.createElement('li'), im = r.foto ? new Image() : document.createElement('span'); if (r.foto) { im.src = r.foto; im.alt = ''; }
    const n = document.createElement('strong'); n.textContent = r.n;
    const d = document.createElement('div'), s = document.createElement('small'); d.textContent = r.nombre; s.textContent = `${r.que}, ${fecha(r.t)}`; d.append(s);
    const b = document.createElement('button'); b.textContent = 'Borrar'; b.setAttribute('aria-label', 'Borrar ' + r.nombre); b.onclick = () => { const v = lee('lista', []); v.splice(i, 1); anota('lista', v); pintaLista(); };
    li.append(im, n, d, b); ul.append(li);
  });
}
$('lista1').onclick = () => { pintaLista(); $('dLista').showModal(); };
$('csv').onclick = () => {
  const q = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const t = '\ufeff' + [['Fecha', 'Nombre', 'Cantidad', 'Qué', 'Modo'], ...lee('lista', []).map(r => [new Date(r.t).toLocaleString('es-ES'), r.nombre, r.n, r.que, NOMBRES[r.modo]])].map(f => f.map(q).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'recuentos.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
document.querySelectorAll('[data-cierra]').forEach(b => b.onclick = () => b.closest('dialog').close());

/* ---------- Instalar, compartir y actualizar ---------- */
let invita;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invita = e; });
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('instalar').hidden = true;
addEventListener('appinstalled', () => $('instalar').hidden = true);
$('instalar').onclick = async () => {
  if (invita) { invita.prompt(); await invita.userChoice; invita = null; return; }
  $('comoInstalar').textContent = /iphone|ipad/i.test(navigator.userAgent) ? 'En Safari, pulsa el botón de compartir (el cuadrado con la flecha) y elige «Añadir a pantalla de inicio».' : 'Abre el menú de tu navegador (los tres puntos) y elige «Instalar aplicación» o «Añadir a pantalla de inicio».';
  $('dInstalar').showModal();
};
$('compartir').onclick = async () => {
  const url = 'https://puntofibra.github.io/cuentacam/', text = 'CUENTACAM: apunta con la cámara y cuenta solo.';
  if (navigator.share) return navigator.share({ title: 'CUENTACAM', text, url }).catch(() => {});
  open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
};
// Se actualiza sola, pero nunca mientras se está contando
async function mira() {
  try { const v = (await (await fetch('version.json', { cache: 'no-store' })).json()).v; if (v !== VERSION && !E.activo && !document.querySelector('dialog[open]') && sessionStorage.getItem('cuentacam.v') !== v) { sessionStorage.setItem('cuentacam.v', v); location.reload(); } } catch {}
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
setInterval(mira, 60000); mira();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { noDuermas(); if (!E.activo) mira(); } });
new ResizeObserver(() => { if (E.activo) pantalla(); }).observe($('escena'));

/* ---------- Portada: el número va contando ---------- */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { let n = 1; setInterval(() => { if (!E.activo && !document.hidden) $('giro').textContent = n = n % 9 + 1; }, 900); }
ponModo(NOMBRES[E.modo] ? E.modo : 'objetos');
// Prueba sin cámara: cuentacam/#ejemplo
if (location.hash === '#ejemplo') { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); ponModo('objetos'); entra(); congela(c); }; i.src = 'ejemplo.jpg'; }
