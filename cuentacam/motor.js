// Motor de conteo: funciones puras, sin pantalla ni cámara.

/* ---------- PIEZAS: cuenta objetos iguales sobre un fondo liso ---------- */

// Ajusta un plano de luz (a + bx + cy) a cada canal con los píxeles del borde,
// en dos pasadas para que no molesten las piezas que tocan el borde.
function fondo(d, w, h) {
  const m = Math.max(2, Math.round(Math.min(w, h) * 0.04));
  const pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (x < m || y < m || x >= w - m || y >= h - m) pts.push([x / w, y / h, (y * w + x) * 4]);
  }
  return [0, 1, 2].map(ch => {
    const vals = pts.map(p => d[p[2] + ch]).sort((a, b) => a - b);
    let plano = [vals[vals.length >> 1], 0, 0], tol = 45;
    for (let k = 0; k < 3; k++, tol *= 0.7) {
      let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sv = 0, sxv = 0, syv = 0;
      for (const [x, y, i] of pts) {
        const v = d[i + ch];
        if (Math.abs(v - plano[0] - plano[1] * x - plano[2] * y) > tol) continue;
        n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sv += v; sxv += x * v; syv += y * v;
      }
      if (n < 20) break;
      const det = n * (sxx * syy - sxy * sxy) - sx * (sx * syy - sxy * sy) + sy * (sx * sxy - sxx * sy);
      if (Math.abs(det) < 1e-6) break;
      plano = [
        (sv * (sxx * syy - sxy * sxy) - sx * (sxv * syy - sxy * syv) + sy * (sxv * sxy - sxx * syv)) / det,
        (n * (sxv * syy - syv * sxy) - sv * (sx * syy - sxy * sy) + sy * (sx * syv - sxv * sy)) / det,
        (n * (sxx * syv - sxy * sxv) - sx * (sx * syv - sxv * sy) + sv * (sx * sxy - sxx * sy)) / det,
      ];
    }
    return plano;
  });
}

function otsu(hist, total) {
  let suma = 0; for (let i = 0; i < 256; i++) suma += i * hist[i];
  let wb = 0, sb = 0, mejor = -1, t0 = 0, t1 = 0;
  for (let t = 0; t < 256; t++) {
    wb += hist[t]; if (!wb) continue;
    const wf = total - wb; if (!wf) break;
    sb += t * hist[t];
    const v = wb * wf * (sb / wb - (suma - sb) / wf) ** 2;
    if (v > mejor) { mejor = v; t0 = t1 = t; } else if (v === mejor) t1 = t;
  }
  return (t0 + t1) / 2;
}

// Tamaño típico de una pieza suelta: el área con más vecinas de tamaño parecido.
// Si empatan, gana la más pequeña (los montones siempre son más grandes).
function areaTipica(areas) {
  const a = [...areas].sort((x, y) => x - y);
  let mejor = 0, res = a[a.length >> 1];
  for (const c of a) {
    const grupo = a.filter(v => v >= c * 0.75 && v <= c * 1.33);
    if (grupo.length > mejor) { mejor = grupo.length; res = grupo[grupo.length >> 1]; }
  }
  return res;
}

// img: {data,width,height}. sens: 0..1. unidad: área de una pieza como fracción de la imagen, o 0 = automática.
export function contarPiezas(img, { sens = 0.5, unidad = 0 } = {}) {
  const { data: d, width: w, height: h } = img, N = w * h;
  const f = fondo(d, w, h);
  let dif = new Float32Array(N);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    let s = 0;
    for (let c = 0; c < 3; c++) {
      const e = d[i * 4 + c] - (f[c][0] + f[c][1] * x / w + f[c][2] * y / h);
      s += e * e;
    }
    dif[i] = Math.sqrt(s / 3);
  }
  // Suavizado 3x3 contra el grano de la cámara
  const su = new Float32Array(N);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    su[i] = (dif[i - w - 1] + dif[i - w] + dif[i - w + 1] + dif[i - 1] + dif[i] + dif[i + 1] + dif[i + w - 1] + dif[i + w] + dif[i + w + 1]) / 9;
  }
  dif = su;
  const hist = new Uint32Array(256);
  for (let i = 0; i < N; i++) hist[Math.min(255, dif[i] | 0)]++;
  const corte = Math.max(14, otsu(hist, N) * (1.4 - 0.8 * sens));

  // Fondo alcanzable desde el borde: lo demás es pieza (así se rellenan agujeros de tuercas y brillos)
  const et = new Int32Array(N), pila = new Int32Array(N);
  let p = 0;
  const mete = i => { if (!et[i] && dif[i] < corte) { et[i] = -1; pila[p++] = i; } };
  for (let x = 0; x < w; x++) { mete(x); mete((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); }
  while (p) {
    const i = pila[--p], x = i % w;
    if (x) mete(i - 1); if (x < w - 1) mete(i + 1);
    if (i >= w) mete(i - w); if (i < N - w) mete(i + w);
  }
  const comps = [];
  for (let s = 0; s < N; s++) {
    if (et[s]) continue;
    const id = comps.length + 1; let area = 0, sx = 0, sy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    et[s] = id; pila[p++] = s;
    while (p) {
      const i = pila[--p], x = i % w, y = (i / w) | 0;
      area++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x && !et[i - 1]) { et[i - 1] = id; pila[p++] = i - 1; }
      if (x < w - 1 && !et[i + 1]) { et[i + 1] = id; pila[p++] = i + 1; }
      if (y && !et[i - w]) { et[i - w] = id; pila[p++] = i - w; }
      if (y < h - 1 && !et[i + w]) { et[i + w] = id; pila[p++] = i + w; }
    }
    comps.push({ area, x: sx / area / w, y: sy / area / h, caja: [x0 / w, y0 / h, (x1 - x0 + 1) / w, (y1 - y0 + 1) / h] });
  }
  const minimo = Math.max(12, N * 0.00006);
  let vivos = comps.filter(c => c.area >= minimo);
  if (!vivos.length) return { total: 0, piezas: [], unidad: 0, llena: false };
  // Las motas pequeñas no deben decidir el tamaño típico
  const mayor = Math.max(...vivos.map(c => c.area));
  const serias = vivos.filter(c => c.area >= mayor * 0.02);
  const u = unidad ? unidad * N : areaTipica(serias.map(c => c.area));
  vivos = vivos.filter(c => c.area >= u * 0.4);
  let total = 0, ocupado = 0;
  const piezas = vivos.map(c => {
    const n = c.area > u * 1.55 ? Math.max(2, Math.round(c.area / u)) : 1;
    total += n; ocupado += c.area;
    return { x: c.x, y: c.y, n, area: c.area / N, caja: c.caja };
  });
  return { total, piezas, unidad: u / N, llena: ocupado > N * 0.6 };
}

/* ---------- Cajas de la IA ---------- */

export function solape(a, b) {
  const x = Math.max(a[0], b[0]), y = Math.max(a[1], b[1]);
  const X = Math.min(a[0] + a[2], b[0] + b[2]), Y = Math.min(a[1] + a[3], b[1] + b[3]);
  const i = Math.max(0, X - x) * Math.max(0, Y - y);
  return { iou: i / (a[2] * a[3] + b[2] * b[3] - i || 1), dentro: i / (Math.min(a[2] * a[3], b[2] * b[3]) || 1) };
}

// Quita repetidos al juntar la foto entera con sus trozos ampliados
export function sinRepetidos(cajas) {
  const ok = [];
  for (const c of [...cajas].sort((a, b) => b.p - a.p)) {
    if (!ok.some(o => { if (o.clase !== c.clase) return false; const s = solape(o.caja, c.caja); return s.iou > 0.45 || s.dentro > 0.75; })) ok.push(c);
  }
  return ok;
}

/* ---------- PUERTA: sigue a cada persona y mira si cruza la línea ---------- */

export class Puerta {
  constructor() { this.linea = [[0.5, 0.1], [0.5, 0.9]]; this.invertida = false; this.reinicia(); }
  reinicia() { this.pistas = []; this.id = 0; this.entran = 0; this.salen = 0; }
  lado(x, y) {
    const [[ax, ay], [bx, by]] = this.linea, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
    return { dist: ((x - ax) * dy - (y - ay) * dx) / l, t: ((x - ax) * dx + (y - ay) * dy) / (l * l) };
  }
  // cajas normalizadas 0..1; t en ms. Devuelve los cruces de este fotograma.
  paso(cajas, t) {
    const cruces = [], libres = new Set(cajas.map((_, i) => i)), pares = [];
    this.pistas.forEach((k, j) => cajas.forEach((c, i) => {
      const x = c[0] + c[2] / 2, y = c[1] + c[3] / 2;
      const d = Math.hypot(x - k.x - k.vx * (t - k.t), y - k.y - k.vy * (t - k.t));
      const tope = Math.max(0.12, 0.7 * Math.max(c[2], k.caja[2]));
      if (d < tope) pares.push([d - 0.1 * solape(c, k.caja).iou, j, i]);
    }));
    const usadas = new Set();
    for (const [, j, i] of pares.sort((a, b) => a[0] - b[0])) {
      if (usadas.has(j) || !libres.has(i)) continue;
      usadas.add(j); libres.delete(i);
      const k = this.pistas[j], c = cajas[i], x = c[0] + c[2] / 2, y = c[1] + c[3] / 2, dt = Math.max(1, t - k.t);
      k.vx = 0.6 * k.vx + 0.4 * (x - k.x) / dt; k.vy = 0.6 * k.vy + 0.4 * (y - k.y) / dt;
      k.x = x; k.y = y; k.t = t; k.caja = c; k.vista++;
      const s = this.lado(x, y);
      if (Math.abs(s.dist) > 0.025) {           // margen: quedarse encima de la línea no cuenta
        const l = Math.sign(s.dist);
        if (k.lado && l !== k.lado && k.vista >= 3 && s.t > -0.1 && s.t < 1.1) {
          const entra = (l > 0) !== this.invertida;
          entra ? this.entran++ : this.salen++;
          cruces.push({ id: k.id, entra });
        }
        k.lado = l;
      }
    }
    for (const i of libres) {
      const c = cajas[i], x = c[0] + c[2] / 2, y = c[1] + c[3] / 2, s = this.lado(x, y);
      this.pistas.push({ id: ++this.id, x, y, vx: 0, vy: 0, t, caja: c, vista: 1, lado: Math.abs(s.dist) > 0.025 ? Math.sign(s.dist) : 0 });
    }
    this.pistas = this.pistas.filter(k => t - k.t < 900);
    return cruces;
  }
}

// Valor más repetido de los últimos fotogramas: evita que el número baile
export function estable(lista) {
  const n = new Map(); let r = 0, m = 0;
  for (const v of lista) { const k = (n.get(v) || 0) + 1; n.set(v, k); if (k >= m) { m = k; r = v; } }
  return r;
}
