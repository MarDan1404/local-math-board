'use strict';
const $ = s => document.querySelector(s);
const lienzo = $('#lienzo'), viva = $('#viva');
const cx = lienzo.getContext('2d'), cv = viva.getContext('2d', { desynchronized: true });
const LETRA = '"Segoe Print","Ink Free","Comic Sans MS",cursive', UI = '"Segoe UI",system-ui,sans-serif';
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const PLUMAS = ['auto', '#e5342b', '#0a7cff', '#1f9d4d', '#8a4fd8', '#e07b00'];
const NOTAS = ['#ffe07a', '#ffc4a8', '#bfe8c5', '#bcdcff', '#e3cdfa'];
const MARCAS = ['#ffd60a', '#5ee27a', '#5ac8fa', '#ff7ac6', '#ff9f0a', '#c39bff'];
const TIPOS = { pluma: tr`Pluma`, boli: tr`Bolígrafo`, lapiz: tr`Lápiz`, pincel: tr`Pincel` };
const CURVAS = ['#e5342b', '#0a7cff', '#1f9d4d', '#8a4fd8', '#e07b00', '#00a0a8'];

// ---------------------------------------------------------------- Iconos
const T = {
  sel: 'M5 3l6 16 2.5-6.5L20 10z', lapiz: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', marca: 'M4 20h7M8 16l-2-5 9-8 5 5-8 9z',
  goma: 'M8 20h12M4 14L14 4l6 6-9 9H8z', laser: 'M3 21l9-9M14 10l1-6M16 12l5-1M14 14l3 5M10 8L7 4', mate: 'M4 7h7M7.500 3.500v7M14 7h6M4 17l5 0M14 15h6M14 19h6',
  texto: 'M5 6V4h14v2M12 4v16M9 20h6', nota: 'M4 4h16v10l-6 6H4zM14 20v-6h6', fig: 'M3 13h8v8H3zM17 13a4 4 0 100 8 4 4 0 000-8zM12 2l5 8H7z',
  flecha: 'M4 20L20 4M11 4h9v9', foto: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 4M15.500 9h.01', mas: 'M5 12h.01M12 12h.01M19 12h.01',
  menu: 'M4 6h16M4 12h16M4 18h16', des: 'M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-3', reh: 'M16 5l4 4-4 4M20 9H10a6 6 0 000 12h3',
  aju: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5', x: 'M6 6l12 12M18 6L6 18', bas: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  dup: 'M8 8h12v12H8zM4 16V4h12', libre: 'M4 7h16M4 12h16M4 17h16M9 5v4M15 10v4M8 15v4',
  g0: 'M5 12h14', g1: 'M5 12h14', g2: 'M6 12h12',
  corrige: 'M4 9l5 5L20 3M3 20c1.500-2.500 3-2.500 4.500 0s3 2.500 4.500 0 3-2.500 4.500 0 3 2.500 4.500 0', auto: 'M4 10h11M4 16h11M19 3v6M16 6h6', autoNo: 'M5 9h14M5 15h14M5 20L19 4',
  estad: 'M3 20h18M3 17c5 0 5-12 9-12s4 12 9 12M12 5v15',
  // Más operaciones, «···», «Resolver» y el menú de lo elegido.
  plano: 'M3 12h18M12 3v18M5 19C7 8 10 8 12 12s5 4 7-7', mapa: 'M9 9.500h6v5H9zM3 3h5v4H3zM16 3h5v4h-5zM16 17h5v4h-5zM8 7l1.500 2.500M16 7l-1.500 2.500M14.500 14.500L16 17', dos: 'M3 8h13v11H3zM8 8V5h13v11h-5M6 12h7M6 15h4',
  dado: 'M4 4h16v16H4zM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01', moneda: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 6.500v11M14.500 9h-3.500a1.500 1.500 0 000 3h2a1.500 1.500 0 010 3H9.500', ruleta: 'M12 5a8 8 0 100 16 8 8 0 000-16zM12 5v16M4 13h16M6.300 7.300l11.400 11.400M17.700 7.300L6.300 18.700M10 1.500h4l-2 3z',
  hexa: 'M12 2.500l8.200 4.750v9.500L12 21.500l-8.200-4.750v-9.500zM12 6.300l4.900 2.850M16.900 14.850L12 17.700M7.100 14.850v-5.700',
  crono: 'M12 6a7.500 7.500 0 100 15 7.500 7.500 0 000-15zM12 9.500v4l2.500 2M9.500 3h5M12 3v3', comb: 'M7 3C3 8 3 16 7 21M17 3c4 5 4 13 0 18M10 10V5.500M10 7.500c.5-2.500 4-2.500 4 0V10M10.500 13.500v6.500M14 15.500l-3.500 2.500 3.500 2', fact: 'M4 19v-9M4 13c1-4 8-4 8 1v5M18 4v10M18 18.500v.01',
  ecu: 'M3 8l7 8M10 8l-7 8M14 10h7M14 14h7', inte: 'M13 4.500c-1-2.300-4.200-2-4.200 1.800v11.400c0 3.800-3.200 4.100-4.300 1.800M16.200 4.300l2.300-1.800v6.500M18 15c-1.400 0-2.200 1.400-2.200 3.250s.8 3.250 2.200 3.250 2.200-1.400 2.200-3.250-.8-3.250-2.200-3.250', ejes: 'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
  igualar: 'M5 8l2.500-2V18M15.500 8L18 6V18M12 9.500v.01M12 14.500v.01', centro: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 3v5M12 16v5M3 12h5M16 12h5', fundir: 'M9 6a6 6 0 100 12A6 6 0 009 6zM15 6a6 6 0 100 12 6 6 0 000-12z',
  encaja: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', relleno: 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11zM6.500 14h11M8 18h8', corta: 'M7 2v15h15M2 7h15v15',
  abre: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', rama: 'M3 12h7M14 6h-4v12h4M14 4h7v4h-7zM14 16h7v4h-7z', gira: 'M20 12a8 8 0 11-2.500-5.800M20 3v4h-4',
  voltea: 'M12 3v18M9 6L3 18h6zM15 6l6 12h-6z', junta: 'M4 4h10v10H4zM10 10h10v10H10z', separa: 'M3 3h7v7H3zM14 14h7v7h-7z',
  frente: 'M4 4h16M12 20V8M7 13l5-5 5 5', fondo: 'M4 20h16M12 4v12M7 11l5 5 5-5', marcap: 'M6 3h12v18l-6-5-6 5z',
  forma: 'M2.500 13l2-1 3.500 7.500L12 5h9.500M14 11l5.500 7.500M19.500 11L14 18.500',
  exporta: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  graf: 'M4 3v17h17M7 15c3 0 4-9 7-9s3 6 6 6', mano: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  nube: 'M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 9.2A4.5 4.5 0 0 0 7 18M12 16v-5M9.5 13l2.5-2.5 2.5 2.5', bajar: 'M12 4v11M7 10l5 5 5-5M5 20h14', carp: 'M3 6h6l2 2h10v11H3z', izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7', sub: 'M6 15l6-6 6 6', baj: 'M6 9l6 6 6-6', pagM: 'M6 3h8l5 5v13H6zM12 11v6M9 14h6', asa: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${T[n]}"/></svg>`;

// ---------------------------------------------------------------- Estado
const conf = Object.assign({ forma: 'auto', oscuro: true, arriba: false, fondo: 'puntos', resultados: 'insertar', resolver: { todo: true, operaciones: true, ecuaciones: true, calculo: true, graficas: true }, corregir: false, grados: false, miLetra: true, tipo: 'pluma', grosores: { lapiz: [2, 3, 5], marca: [12, 18, 30] }, libre: { lapiz: 8, marca: 45 }, cual: { lapiz: 1, marca: 1 }, colorMarca: MARCAS[0], monedas: {}, fechaMonedas: '' },
  JSON.parse(localStorage.conf || '{}'));
let glifos = JSON.parse(localStorage.glifos || '{}');
let doc = { id: '', nombre: '', carpeta: '', objetos: [], correcciones: {} };
let cam = { x: -80, y: -110, z: 1 };
let util = 'lapiz', color = 'auto', figura = 'rect';
let sel = new Set(), mat = null, marco = null, enlace = null, recorte = null;
let atras = [], adelante = [];
let hoja = { lineas: [], altura: 40 }, visto = new Map();
let zonas = [], laser = [], encima = null;
if (conf.resultados === 'no') { conf.resultados = 'insertar'; conf.resolver = { ...conf.resolver, todo: false }; }
const guardaConf = () => { localStorage.conf = JSON.stringify(conf); };
/** El grosor en uso de una herramienta: uno de los tres o el libre. */
const grosorDe = (u = util) => { const k = u === 'marca' ? 'marca' : 'lapiz', i = conf.cual[k]; return i > 2 ? conf.libre[k] : conf.grosores[k][i]; };
/** Lo que define un trazo nuevo con la herramienta elegida. */
const estiloTrazo = () => util === 'laser' ? { c: '#ff3b30', w: 5 } : util === 'marca' ? { c: conf.colorMarca, w: grosorDe(), m: 1 } : { c: color, w: grosorDe(), ...(conf.tipo === 'pluma' ? {} : { k: conf.tipo }) };
const tinta = c => c === 'auto' || !c ? (conf.oscuro ? '#f4f4f6' : '#1c1c1e') : c;
const obj = id => doc.objetos.find(o => o.id === id);
const esCaja = o => o.t !== 'trazo' && o.t !== 'flecha';

function aviso(m, fijo) {
  const a = $('#aviso'); a.textContent = m; a.hidden = false;
  clearTimeout(aviso.t); if (!fijo) aviso.t = setTimeout(() => a.hidden = true, 3500);
}
/** La versión web trae `puente`, que hace en el navegador lo que aquí hace el programa. */
const WEB = typeof puente !== 'undefined';
async function pedir(ruta, datos, metodo) {
  if (WEB) return puente(ruta, datos, metodo);
  const r = await fetch(ruta, datos === undefined ? { method: metodo || 'GET' } : { method: 'POST', body: datos instanceof Blob ? datos : JSON.stringify(datos) });
  const j = await r.json();
  if (!r.ok) throw Error(j.error ? deMotor(j.error) : 'Error ' + r.status);
  return j;
}

// Los objetos nunca se modifican: se sustituyen. Así deshacer es guardar la lista anterior.
function hito() { atras.push(doc.objetos); if (atras.length > 200) atras.shift(); adelante = []; }
function poner(lista, conHito = true) { if (conHito) hito(); doc.objetos = seguir(doc.objetos, lista); cambio(); ficha.ejes?.(); }
function parche(id, p, conHito = true) { poner(doc.objetos.map(o => o.id === id ? { ...o, ...p } : o), conHito); }
function anadir(...os) { poner([...doc.objetos, ...os.map(o => DIBUJO.includes(o.t) && o.en === undefined ? { ...o, en: planoDe(o, doc.objetos) } : o)]); }
function cambio() { pintar(); calcularLuego(); guardarLuego(); botones(); }
function deshacer(de, a) {
  if (!de.length) return;
  a.push(doc.objetos); doc.objetos = de.pop();
  sel = new Set([...sel].filter(obj)); cerrarFicha(); cambio(); menuSel();
}
function botones() { $('#b-deshacer').disabled = !atras.length; $('#b-rehacer').disabled = !adelante.length; }

// ---------------------------------------------------------------- Geometría
const aMundo = (x, y) => [x / cam.z + cam.x, y / cam.z + cam.y];
const aPant = (x, y) => [(x - cam.x) * cam.z, (y - cam.y) * cam.z];
const cajas = new WeakMap(), rutas = new WeakMap();
function unirCajas(cs) { return cs.reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])], [1 / 0, 1 / 0, -1 / 0, -1 / 0]); }
function caja(o) {
  if (o.t === 'flecha') { const [a, b] = puntas(o); return unirCajas([[a[0], a[1], a[0], a[1]], [b[0], b[1], b[0], b[1]]]); }
  let c = cajas.get(o); if (c) return c;
  if (o.t === 'trazo') {
    c = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
    for (let i = 0; i < o.p.length; i += 3) { c[0] = Math.min(c[0], o.p[i]); c[1] = Math.min(c[1], o.p[i + 1]); c[2] = Math.max(c[2], o.p[i]); c[3] = Math.max(c[3], o.p[i + 1]); }
  } else if (o.rot) {
    const mx = o.x + o.w / 2, my = o.y + o.h / 2, s = Math.abs(Math.sin(o.rot)), k = Math.abs(Math.cos(o.rot));
    const w = (o.w * k + o.h * s) / 2, h = (o.w * s + o.h * k) / 2; c = [mx - w, my - h, mx + w, my + h];
  } else c = [o.x, o.y, o.x + o.w, o.y + o.h];
  cajas.set(o, c); return c;
}
function borde(o, hacia) {
  const mx = o.x + o.w / 2, my = o.y + o.h / 2, dx = hacia[0] - mx, dy = hacia[1] - my;
  const k = Math.min(1, (o.w / 2 + 5) / (Math.abs(dx) || 1e-9), (o.h / 2 + 5) / (Math.abs(dy) || 1e-9));
  return [mx + dx * k, my + dy * k];
}
function puntas(o) {
  const A = o.a.id && obj(o.a.id), B = o.b.id && obj(o.b.id), m = q => [q.x + q.w / 2, q.y + q.h / 2];
  const a = A ? m(A) : [o.a.x, o.a.y], b = B ? m(B) : [o.b.x, o.b.y];
  return [A ? borde(A, b) : a, B ? borde(B, a) : b];
}
function distSeg(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = lim(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy);
}
function local(o, x, y) {
  if (!o.rot) return [x, y];
  const mx = o.x + o.w / 2, my = o.y + o.h / 2, s = Math.sin(-o.rot), k = Math.cos(-o.rot);
  return [mx + (x - mx) * k - (y - my) * s, my + (x - mx) * s + (y - my) * k];
}
function toca(o, x, y, r) {
  const g = o.en && obj(o.en); if (g && !dentroDe(g, x, y)) return false;
  if (o.t === 'flecha') { const [a, b] = puntas(o); return distSeg(x, y, a, b) < r + 4; }
  const c = caja(o); if (x < c[0] - r || x > c[2] + r || y < c[1] - r || y > c[3] + r) return false;
  if (o.t !== 'trazo') { const [a, b] = local(o, x, y); return a >= o.x && a <= o.x + o.w && b >= o.y && b <= o.y + o.h; }
  const p = o.p; r += o.w / 2;
  for (let i = 0; i < p.length; i += 3) { const j = Math.min(i + 3, p.length - 3); if (distSeg(x, y, [p[i], p[i + 1]], [p[j], p[j + 1]]) < r) return true; }
  return false;
}
const encontrar = (x, y, f = () => true) => { for (let i = doc.objetos.length; i--;) if (f(doc.objetos[i]) && toca(doc.objetos[i], x, y, 6 / cam.z)) return doc.objetos[i]; };
/** Lo que se elige con `o`: su grupo y, si es una molécula, lo escrito en ella. */
function ampliar(o) { const os = o.g ? doc.objetos.filter(q => q.g === o.g) : [o]; return [...os.map(q => q.id), ...o.enl ? rotulos(os) : []]; }
const cajaSel = () => { const os = [...sel].map(obj), v = aLaVista(os); return unirCajas(v.length ? v : os.map(caja)); };

/** Aplica escala, giro y desplazamiento: q = (q-c)·e girado r, + c + d. */
function transformar(o, m) {
  const s = Math.sin(m.r || 0), k = Math.cos(m.r || 0), ex = m.ex ?? 1, ey = m.ey ?? 1;
  const f = (x, y) => { x = (x - m.cx) * ex; y = (y - m.cy) * ey; return [m.cx + x * k - y * s + m.dx, m.cy + x * s + y * k + m.dy]; };
  if (o.t === 'trazo') {
    const p = o.p.slice(); for (let i = 0; i < p.length; i += 3) [p[i], p[i + 1]] = f(p[i], p[i + 1]).map(v => Math.round(v * 100) / 100);
    return { ...o, p, w: o.w * Math.sqrt(Math.abs(ex * ey)) };
  }
  if (o.t === 'flecha') { const q = e => { if (e.id && sel.has(e.id)) return e; if (e.id) return e; const [x, y] = f(e.x, e.y); return { x, y }; }; return { ...o, a: q(o.a), b: q(o.b) }; }
  const [mx, my] = f(o.x + o.w / 2, o.y + o.h / 2), w = Math.max(12, o.w * ex), h = Math.max(12, o.h * ey);
  const r = { ...o, x: mx - w / 2, y: my - h / 2, w, h, rot: (o.rot || 0) + (m.r || 0) };
  if (o.tam) r.tam = o.tam * (o.t === 'texto' ? ey : Math.min(ex, ey));
  return r;
}

// ---------------------------------------------------------------- Lo dibujado dentro de un plano
// Un dibujo hecho dentro de una gráfica guarda su id en `en` ('' si está suelto) y la sigue como si fuera una curva más.
const DIBUJO = ['trazo', 'figura', 'flecha', 'texto'];
const deLocal = (o, x, y) => local({ ...o, rot: -(o.rot || 0) }, x, y);
function dentroDe(g, x, y) { const [u, v] = local(g, x, y); return u >= g.x && u <= g.x + g.w && v >= g.y && v <= g.y + plano(g).h; }
/** La gráfica de `lista` en la que está dibujado `o`, al menos nueve décimas partes de él; '' si ninguna. */
function planoDe(o, lista) {
  if (!DIBUJO.includes(o.t) || o.t === 'flecha' && (o.a.id || o.b.id)) return '';
  const gs = lista.filter(g => g.t === 'grafica'); if (!gs.length) return '';
  const c = caja(o), q = o.t === 'trazo' ? [] : o.t === 'flecha' ? puntas(o) : [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]];
  if (o.t === 'trazo') for (let i = 0; i < o.p.length; i += 3) q.push([o.p[i], o.p[i + 1]]);
  return gs.findLast(g => q.filter(p => dentroDe(g, ...p)).length >= q.length * .9)?.id || '';
}
/** Las pizarras de antes no guardaban `en`: lo dibujado encima de una gráfica pasa a ser suyo. */
function anclar(os) { const gs = []; return os.map(o => { if (o.t === 'grafica') gs.push(o); return gs.length && o.en === undefined && DIBUJO.includes(o.t) ? { ...o, en: planoDe(o, gs) } : o; }); }
/** El dibujo `o` cuando su gráfica pasa de `a` a `b`: conserva sus coordenadas en los ejes, no su grosor ni el tamaño del texto. */
function llevar(o, a, b) {
  const V = g => g.dim === 3 ? { x0: 0, x1: 1, y0: 0, y1: 1 } : g.v, va = V(a), vb = V(b), ha = plano(a).h, hb = plano(b).h;
  const kx = b.w / a.w * (va.x1 - va.x0) / (vb.x1 - vb.x0), ky = hb / ha * (va.y1 - va.y0) / (vb.y1 - vb.y0), ox = b.x + (va.x0 - vb.x0) / (vb.x1 - vb.x0) * b.w, oy = b.y + (vb.y1 - va.y1) / (vb.y1 - vb.y0) * hb;
  const f = (x, y) => { const [u, v] = local(a, x, y); return deLocal(b, ox + (u - a.x) * kx, oy + (v - a.y) * ky).map(q => Math.round(q * 1e4) / 1e4); };
  if (o.t === 'trazo') { const p = o.p.slice(); for (let i = 0; i < p.length; i += 3) [p[i], p[i + 1]] = f(p[i], p[i + 1]); return { ...o, p }; }
  if (o.t === 'flecha') { const q = e => { const [x, y] = f(e.x, e.y); return { ...e, x, y }; }; return { ...o, a: q(o.a), b: q(o.b) }; }
  const [mx, my] = f(o.x + o.w / 2, o.y + o.h / 2), w = o.t === 'texto' ? o.w : o.w * kx, h = o.t === 'texto' ? o.h : o.h * ky;
  return { ...o, x: mx - w / 2, y: my - h / 2, w, h, rot: (o.rot || 0) + (b.rot || 0) - (a.rot || 0) };
}
/** Al sustituir la lista `antes` por `lista`, lleva detrás de cada gráfica que cambió lo dibujado en ella. */
function seguir(antes, lista) {
  const m = new Map(); for (const b of lista) if (b.t === 'grafica') { const a = antes.find(o => o.id === b.id); if (a && ['x', 'y', 'w', 'h', 'v', 'rot'].some(k => a[k] !== b[k])) m.set(b.id, [a, b]); }
  if (!m.size) return lista; const viejos = new Set(antes);
  // Lo que ya cambió por su cuenta, porque también estaba elegido, no se mueve dos veces.
  return lista.map(o => o.en && m.has(o.en) && viejos.has(o) ? llevar(o, ...m.get(o.en)) : o);
}
/** Las cajas de lo que se ve: lo que sale del plano por moverlo o acercarlo no cuenta. */
function aLaVista(os) { return os.flatMap(o => { const c = caja(o), g = o.en && obj(o.en); if (!g) return [c]; const k = caja(g), r = [Math.max(c[0], k[0]), Math.max(c[1], k[1]), Math.min(c[2], k[2]), Math.min(c[3], k[3])]; return r[0] <= r[2] && r[1] <= r[3] ? [r] : []; }); }
/** Lo elegido y lo dibujado en las gráficas elegidas, en el orden de la pizarra. */
const elegidos = () => doc.objetos.filter(o => sel.has(o.id) || sel.has(o.en));

// ---------------------------------------------------------------- Dibujo
let pedido = false;
function pintar() { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; dibujar(); }); } }
function medir() {
  const d = devicePixelRatio || 1;
  for (const c of [lienzo, viva]) { c.width = innerWidth * d; c.height = innerHeight * d; }
  pintar();
}
function fondo(c, v) {
  if (conf.fondo === 'liso') return;
  let p = { renglones: 48, puntos: 28, hexagonos: quimica() ? LADO : 28 }[conf.fondo] || 24;
  while (p * cam.z < 11) p *= conf.fondo === 'cuadros' ? 5 : 2;
  c.strokeStyle = c.fillStyle = conf.oscuro ? '#ffffff' : '#000000';
  const x0 = Math.floor(v[0] / p) * p, y0 = Math.floor(v[1] / p) * p;
  if (conf.fondo === 'hexagonos') {
    // De pie, como en el papel de química orgánica. De cada uno se pintan tres lados; los otros son de sus vecinos.
    const a = p * Math.sqrt(3), al = p * 1.5; c.globalAlpha = .13; c.lineWidth = 1 / cam.z; c.beginPath();
    for (let j = Math.floor(v[1] / al) - 1; j * al < v[3] + p; j++) for (let x = (Math.floor(v[0] / a) - 1 + (j & 1) / 2) * a, y = j * al; x < v[2] + a; x += a) { c.moveTo(x - a / 2, y - p / 2); c.lineTo(x, y - p); c.lineTo(x + a / 2, y - p / 2); c.lineTo(x + a / 2, y + p / 2); }
    c.stroke();
  } else if (conf.fondo === 'puntos') {
    c.globalAlpha = .2; const r = 1.1 / cam.z;
    for (let x = x0; x < v[2]; x += p) for (let y = y0; y < v[3]; y += p) c.fillRect(x - r, y - r, 2 * r, 2 * r);
  } else {
    const raya = (n, a, b, d, e) => { c.globalAlpha = conf.fondo === 'cuadros' && n % 5 === 0 ? .16 : .08; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
    c.lineWidth = 1 / cam.z;
    if (conf.fondo === 'cuadros') for (let x = x0; x < v[2]; x += p) raya(Math.round(x / p), x, v[1], x, v[3]);
    for (let y = y0; y < v[3]; y += p) raya(Math.round(y / p), v[0], y, v[2], y);
  }
  c.globalAlpha = 1;
}
/** Contorno relleno cuyo grosor sigue la presión del lápiz. */
function rutaTrazo(p, w, marca, k) {
  const r = new Path2D(), n = p.length / 3;
  if (marca) { r.moveTo(p[0], p[1]); for (let i = 1; i < n; i++) r.lineTo(p[i * 3], p[i * 3 + 1]); if (n === 1) r.lineTo(p[0] + .1, p[1]); return r; }
  let g = i => w * (.35 + 1.3 * p[i * 3 + 2]) / 2;
  if (k === 'boli') g = () => w / 2;
  if (k === 'lapiz') g = i => w * (.6 + .5 * p[i * 3 + 2]) / 2;
  if (k === 'pincel') {
    // Las puntas se afinan a lo largo de un par de anchos.
    const d = [0]; for (let i = 1; i < n; i++) d.push(d[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2]));
    const L = Math.min(w * 5, d[n - 1] / 2) || 1;
    g = i => Math.max(.3, w * (.25 + 2.1 * p[i * 3 + 2]) / 2 * Math.min(1, .12 + d[i] / L, .12 + (d[n - 1] - d[i]) / L));
  }
  if (n < 2) { r.arc(p[0], p[1], Math.max(g(0), w * .6), 0, 7); return r; }
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1];
    const l = Math.hypot(dx, dy) || 1, k = g(i); dx *= k / l; dy *= k / l;
    L.push([p[i * 3] - dy, p[i * 3 + 1] + dx]); R.push([p[i * 3] + dy, p[i * 3 + 1] - dx]);
  }
  const lado = v => { for (let i = 1; i < v.length - 1; i++) r.quadraticCurveTo(v[i][0], v[i][1], (v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2); r.lineTo(...v[v.length - 1]); };
  r.moveTo(...L[0]); lado(L); R.reverse(); r.lineTo(...R[0]); lado(R); r.closePath();
  for (const i of [0, n - 1]) { r.moveTo(p[i * 3] + g(i), p[i * 3 + 1]); r.arc(p[i * 3], p[i * 3 + 1], g(i), 2 * Math.PI, 0, true); }
  return r;
}
function pintaTrazo(c, o) {
  let r = rutas.get(o); if (!r) rutas.set(o, r = rutaTrazo(o.p, o.w, o.m, o.k));
  if (o.m) { c.globalAlpha = .38; c.strokeStyle = tinta(o.c); c.lineWidth = o.w; c.lineCap = c.lineJoin = 'round'; c.stroke(r); c.globalAlpha = 1; }
  else { c.fillStyle = o.k === 'lapiz' ? grano(c, tinta(o.c)) : tinta(o.c); c.fill(r); }
}
/** Relleno con grano de grafito. */
function grano(c, col) {
  let l = grano.v.get(col);
  if (!l) {
    l = document.createElement('canvas'); l.width = l.height = 128; const g = l.getContext('2d'); g.fillStyle = col; let s = 9;
    for (let i = 0; i < 16384; i++) { s = s * 16807 % 2147483647; g.globalAlpha = .35 + .6 * Math.sqrt(s / 2147483647); g.fillRect(i % 128, i >> 7, 1, 1); }
    grano.v.set(col, l);
  }
  const q = c.createPattern(l, 'repeat'); q.setTransform(new DOMMatrix([.55, 0, 0, .55, 0, 0])); return q;
}
grano.v = new Map();
function renglones(c, texto, ancho) {
  const o = [];
  for (const l of String(texto || '').split('\n')) {
    let a = '';
    for (const w of l.split(' ')) { const b = a ? a + ' ' + w : w; if (a && c.measureText(b).width > ancho) { o.push(a); a = w; } else a = b; }
    o.push(a);
  }
  return o;
}
function textoCaja(c, o, texto, col, x = o.x, y = o.y, w = o.w, h = o.h) {
  if (!texto) return;
  let t = lim(Math.min(w, h) * .3, 6, 64), l;
  do { c.font = `${t}px ${UI}`; l = renglones(c, texto, w - 16); } while ((l.length * t * 1.3 > h - 10 || l.some(q => c.measureText(q).width > w - 10)) && (t *= .9) > 4);
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  l.forEach((q, i) => c.fillText(q, x + w / 2, y + h / 2 + (i - (l.length - 1) / 2) * t * 1.3));
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
const FIGURAS = {
  rect: [tr`Rectángulo`, (r, w, h) => r.roundRect(0, 0, w, h, Math.min(w, h) * .06)], elipse: [tr`Elipse`, (r, w, h) => r.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7)],
  triangulo: [tr`Triángulo`, (r, w, h) => pol(r, [[w / 2, 0], [w, h], [0, h]])], recto: [tr`Triángulo rectángulo`, (r, w, h) => { pol(r, [[0, 0], [w, h], [0, h]]); const q = Math.min(w, h) * .12; r.moveTo(0, h - q); r.lineTo(q, h - q); r.lineTo(q, h); }],
  rombo: [tr`Rombo`, (r, w, h) => pol(r, [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]])], trapecio: [tr`Trapecio`, (r, w, h) => pol(r, [[w * .22, 0], [w * .78, 0], [w, h], [0, h]])],
  hexagono: [tr`Hexágono`, (r, w, h) => pol(r, [[w * .25, 0], [w * .75, 0], [w, h / 2], [w * .75, h], [w * .25, h], [0, h / 2]])],
  cubo: [tr`Cubo`, (r, w, h, d) => { const k = .28; pol(r, [[0, h * k], [w * (1 - k), h * k], [w * (1 - k), h], [0, h]]); r.moveTo(0, h * k); r.lineTo(w * k, 0); r.lineTo(w, 0); r.lineTo(w, h * (1 - k)); r.lineTo(w * (1 - k), h); r.moveTo(w * (1 - k), h * k); r.lineTo(w, 0); d.moveTo(w * k, 0); d.lineTo(w * k, h * (1 - k)); d.lineTo(w, h * (1 - k)); d.moveTo(w * k, h * (1 - k)); d.lineTo(0, h); }],
  cilindro: [tr`Cilindro`, (r, w, h, d) => { const e = h * .13; r.ellipse(w / 2, e, w / 2, e, 0, 0, 7); r.moveTo(0, e); r.lineTo(0, h - e); r.ellipse(w / 2, h - e, w / 2, e, 0, Math.PI, 0, true); r.lineTo(w, e); d.ellipse(w / 2, h - e, w / 2, e, 0, Math.PI, 2 * Math.PI); }],
  cono: [tr`Cono`, (r, w, h, d) => { const e = h * .13; r.moveTo(0, h - e); r.lineTo(w / 2, 0); r.lineTo(w, h - e); r.ellipse(w / 2, h - e, w / 2, e, 0, 0, Math.PI); d.ellipse(w / 2, h - e, w / 2, e, 0, Math.PI, 2 * Math.PI); }],
  esfera: [tr`Esfera`, (r, w, h, d) => { r.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); r.moveTo(w, h / 2); r.ellipse(w / 2, h / 2, w / 2, h * .14, 0, 0, Math.PI); d.ellipse(w / 2, h / 2, w / 2, h * .14, 0, Math.PI, 2 * Math.PI); }],
  piramide: [tr`Pirámide`, (r, w, h, d) => { const a = [0, h * .85], b = [w * .7, h], c = [w, h * .68], t = [w * .5, 0], q = [w * .3, h * .55]; pol(r, [a, b, c, t]); r.moveTo(...b); r.lineTo(...t); d.moveTo(...a); d.lineTo(...q); d.lineTo(...c); d.moveTo(...q); d.lineTo(...t); }],
};
function pol(r, v) { v.forEach((p, i) => i ? r.lineTo(...p) : r.moveTo(...p)); r.closePath(); }
const fotos = new Map();
function foto(u) { let i = fotos.get(u); if (!i) { fotos.set(u, i = new Image()); i.onload = pintar; i.src = u; } return i; }
const linTexto = t => t * 1.35;
function medirTexto(o) {
  cx.font = `${o.tam}px ${LETRA}`; const l = (o.texto || ' ').split('\n');
  return { ...o, w: Math.max(20, ...l.map(q => cx.measureText(q).width)), h: l.length * linTexto(o.tam) };
}
function pintaObjeto(c, o) {
  if (o.t === 'trazo') return pintaTrazo(c, o);
  if (o.t === 'flecha') {
    const [a, b] = puntas(o), an = Math.atan2(b[1] - a[1], b[0] - a[0]), k = 6 + o.w * 3;
    c.strokeStyle = tinta(o.c); c.lineWidth = o.w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b);
    if (!o.lisa) for (const d of [2.6, -2.6]) { c.moveTo(...b); c.lineTo(b[0] + Math.cos(an + d) * k, b[1] + Math.sin(an + d) * k); }
    c.stroke();
    if (o.texto) { c.font = `16px ${UI}`; const w = c.measureText(o.texto).width + 10, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; c.fillStyle = conf.oscuro ? '#1c1c1e' : '#fbfbf9'; c.fillRect(mx - w / 2, my - 12, w, 24); c.fillStyle = tinta(o.c); c.fillText(o.texto, mx - w / 2 + 5, my + 5); }
    return;
  }
  c.save();
  if (o.rot) { c.translate(o.x + o.w / 2, o.y + o.h / 2); c.rotate(o.rot); c.translate(-o.x - o.w / 2, -o.y - o.h / 2); }
  (PINTA[o.t] || (() => { }))(c, o);
  c.restore();
}
const redondo = (c, o, r, x = o.x, w = o.w) => { c.beginPath(); c.roundRect(x, o.y, w, o.h, r); };
const PINTA = {
  texto(c, o) { c.font = `${o.tam}px ${LETRA}`; c.fillStyle = tinta(o.c); o.texto.split('\n').forEach((l, i) => c.fillText(l, o.x, o.y + (i + 1) * linTexto(o.tam) - o.tam * .32)); },
  nota(c, o) { c.shadowColor = '#0004'; c.shadowBlur = 10 * cam.z; c.shadowOffsetY = 3 * cam.z; c.fillStyle = o.c; redondo(c, o, 4); c.fill(); c.shadowColor = 'transparent'; textoCaja(c, o, o.texto, '#1c1c1e'); },
  figura(c, o) {
    const r = new Path2D(), d = new Path2D(); FIGURAS[o.f][1](r, o.w, o.h, d); c.translate(o.x, o.y);
    if (o.relleno) { c.globalAlpha *= .18; c.fillStyle = tinta(o.c); c.fill(r); c.globalAlpha = 1; }
    c.strokeStyle = tinta(o.c); c.lineWidth = o.g_ || 2.5; c.lineJoin = 'round'; c.stroke(r); c.setLineDash([7, 6]); c.globalAlpha = .6; c.stroke(d); c.globalAlpha = 1; c.setLineDash([]);
    c.translate(-o.x, -o.y); textoCaja(c, o, o.texto, tinta(o.c));
  },
  imagen(c, o) { const i = foto(o.url); if (!i.naturalWidth) { c.fillStyle = '#8884'; c.fillRect(o.x, o.y, o.w, o.h); return; } const r = o.rec || [0, 0, 1, 1], W = i.naturalWidth, H = i.naturalHeight; c.drawImage(i, r[0] * W, r[1] * H, r[2] * W, r[3] * H, o.x, o.y, o.w, o.h); },
  pdf(c, o) { c.fillStyle = conf.oscuro ? '#2c2c2e' : '#fff'; redondo(c, o, 10); c.fill(); c.strokeStyle = '#d23b30'; c.lineWidth = 2; c.stroke(); textoCaja(c, o, 'PDF\n' + o.texto, tinta('auto')); },
  tarjeta(c, o) {
    const k = o.gira === undefined ? 1 : Math.abs(1 - 2 * o.gira), dorso = o.gira === undefined ? o.vuelta : (o.gira > .5) === !o.vuelta, w = o.w * Math.max(.02, k);
    c.fillStyle = dorso ? '#ff9f0a' : '#ffffff'; c.strokeStyle = '#0003'; redondo(c, o, 14, o.x + (o.w - w) / 2, w); c.fill(); c.lineWidth = 1.5; c.stroke();
    if (k > .3) { c.translate(o.x + o.w / 2, 0); c.scale(k, 1); c.translate(-o.x - o.w / 2, 0); textoCaja(c, o, dorso ? o.dorso || tr`Dorso` : o.texto || tr`Frente`, '#1c1c1e'); }
  },
  dado(c, o) {
    c.fillStyle = '#fff'; c.strokeStyle = '#0004'; c.lineWidth = 2; redondo(c, o, o.w * .18); c.fill(); c.stroke(); c.fillStyle = '#1c1c1e';
    const P = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
    for (const [a, b] of P[o.v]) { c.beginPath(); c.arc(o.x + o.w * (.25 + a * .25), o.y + o.h * (.25 + b * .25), o.w * .08, 0, 7); c.fill(); }
  },
  moneda(c, o) { c.fillStyle = '#e8b33a'; c.strokeStyle = '#a87812'; c.lineWidth = o.w * .05; c.beginPath(); c.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w * .46, o.h * .46, 0, 0, 7); c.fill(); c.stroke(); textoCaja(c, o, o.v ? tr`CARA` : tr`CRUZ`, '#4a3300', o.x + o.w * .15, o.y, o.w * .7); },
  ruleta(c, o) {
    const n = o.op.length, R = Math.min(o.w, o.h) / 2 - 8, mx = o.x + o.w / 2, my = o.y + o.h / 2, a = 2 * Math.PI / n;
    o.op.forEach((t, i) => { c.save(); c.translate(mx, my); c.rotate(o.ang + i * a); c.fillStyle = CURVAS[(i + (i === n - 1 && n % 6 === 1 ? 1 : 0)) % 6]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, 0, a); c.fill(); c.rotate(a / 2); c.fillStyle = '#fff'; c.font = `600 ${lim(R * .13, 6, 30)}px ${UI}`; c.textBaseline = 'middle'; c.fillText(t.slice(0, 16), R * .28, 0, R * .66); c.restore(); });
    c.fillStyle = tinta('auto'); c.beginPath(); c.moveTo(mx + R - 6, my); c.lineTo(mx + R + 14, my - 10); c.lineTo(mx + R + 14, my + 10); c.fill();
  },
  nodo(c, o) { c.fillStyle = conf.oscuro ? '#2c2c2e' : '#fff'; c.strokeStyle = o.c; c.lineWidth = o.padre ? 2 : 3.5; redondo(c, o, 12); c.fill(); c.stroke(); textoCaja(c, o, o.texto, tinta('auto')); },
  grafica: pintaGrafica,
};
function visibleTodo(c, v, objetos, conMate) {
  for (const o of objetos) if (o.t === 'nodo' && o.padre) {
    const p = objetos.find(q => q.id === o.padre); if (!p) continue;
    const d = o.x > p.x ? 1 : -1, a = [p.x + (d > 0 ? p.w : 0), p.y + p.h / 2], b = [o.x + (d > 0 ? 0 : o.w), o.y + o.h / 2], m = (a[0] + b[0]) / 2;
    c.strokeStyle = o.c; c.lineWidth = 2.5; c.beginPath(); c.moveTo(...a); c.bezierCurveTo(m, a[1], m, b[1], ...b); c.stroke();
  }
  const gs = new Map(objetos.filter(o => o.t === 'grafica').map(o => [o.id, o]));
  for (const o of objetos) {
    const k = caja(o); if (k[2] + 20 < v[0] || k[0] - 20 > v[2] || k[3] + 20 < v[1] || k[1] - 20 > v[3]) if (!mat) continue;
    if (editando?.id === o.id && o.t === 'texto') continue;
    const g = o.en && (gs.get(o.en) || obj(o.en)), va = mat && sel.has(o.id), q = va ? transformar(o, mat) : o;
    // Un dibujo que se arrastra fuera de su plano se ve entero.
    if (!g || va && !sel.has(g.id)) { pintaObjeto(c, q); continue; }
    const b = mat && sel.has(g.id) ? transformar(g, mat) : g, { x, y, w, h } = plano(b);
    c.save(); c.beginPath(); pol(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => deLocal(b, ...p))); c.clip(); pintaObjeto(c, b === g || va ? q : llevar(o, g, b)); c.restore();
  }
  if (conMate) pintaMate(c);
}
function dibujar() {
  const d = devicePixelRatio || 1, v = [...aMundo(0, 0), ...aMundo(innerWidth, innerHeight)];
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, lienzo.width, lienzo.height);
  cx.setTransform(d * cam.z, 0, 0, d * cam.z, -cam.x * cam.z * d, -cam.y * cam.z * d);
  fondo(cx, v); visibleTodo(cx, v, doc.objetos, true);
  const acento = conf.oscuro ? '#ffb340' : '#b45f00', u = 1 / cam.z;
  cx.strokeStyle = acento; cx.lineWidth = 1.5 * u;
  if (sel.size && !mat) {
    const c = cajaSel(), m = 6 * u; cx.strokeRect(c[0] - m, c[1] - m, c[2] - c[0] + 2 * m, c[3] - c[1] + 2 * m);
    cx.fillStyle = conf.oscuro ? '#1c1c1e' : '#fff';
    for (const [x, y] of asas(c)) { cx.beginPath(); cx.arc(x, y, 6 * u, 0, 7); cx.fill(); cx.stroke(); }
  }
  if (marco) { cx.setLineDash([5 * u, 4 * u]); cx.strokeRect(marco[0], marco[1], marco[2] - marco[0], marco[3] - marco[1]); cx.setLineDash([]); }
  $('#b-zoom').textContent = Math.round(cam.z * 100) + '%';
}
function asas(c) { const m = 6 / cam.z, g = 30 / cam.z; return [[c[0] - m, c[1] - m], [c[2] + m, c[1] - m], [c[2] + m, c[3] + m], [c[0] - m, c[3] + m], [(c[0] + c[2]) / 2, c[1] - g]]; }

// ---------------------------------------------------------------- Matemáticas en la hoja
let relojCalc, calculando = false, pendiente = false;
/** Modo corrección: los trazos ya revisados y las cajas de lo que se está revisando ahora. */
let revisados = new Set(), revisando = [];
const tocan = (a, b, dx = 0, dy = 0) => a[0] - dx < b[2] && a[2] + dx > b[0] && a[1] - dy < b[3] && a[3] + dy > b[1];
const unir = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
/** Los trazos sin revisar, juntos por renglones y con la línea a la que se añaden. */
function porRevisar(ids) {
  let gs = []; const h = hoja.altura;
  for (const i of ids) if (!revisados.has(i)) { let g = { c: caja(obj(i)), n: 1 }; const lejos = []; for (const q of gs) if (tocan(g.c, q.c, 3 * h, h * .4)) g = { c: unir(g.c, q.c), n: g.n + q.n }; else lejos.push(q); gs = [...lejos, g]; }
  return gs.map(g => { const ls = hoja.lineas.filter(l => l.letra && tocan(l.caja, g.c, h, 0)); return { c: ls.reduce((c, l) => unir(c, l.caja), g.c), n: g.n + ls.length }; }).filter(g => g.n > 1).map(g => g.c);
}
function calcularLuego(ms = 450) { clearTimeout(relojCalc); relojCalc = setTimeout(calcular, ms); }
async function calcular() {
  if (accion?.tipo === 'tinta') return calcularLuego();
  if (calculando) { pendiente = true; return; }
  calculando = true; const lento = setTimeout(() => $('#estado').textContent = tr`Leyendo…`, 500);
  const v = vez, corrigiendo = conf.corregir;
  try {
    const escrito = rotulos(), trazos = doc.objetos.filter(o => o.t === 'trazo' && !o.m && !o.fig && !escrito.has(o.id) && aLaVista([o]).length).map(o => { const p = []; for (let i = 0; i < o.p.length; i += 3) p.push(o.p[i], o.p[i + 1]); return { id: o.id, p }; });
    if (corrigiendo) { revisando = porRevisar(trazos.map(t => t.id)); pintar(); }
    const textos = [];
    for (const o of doc.objetos) {
      if (o.t === 'texto' && aLaVista([o]).length) { cx.font = `${o.tam}px ${LETRA}`; o.texto.split('\n').forEach((l, i) => { if (/[=<>≤≥∫]/.test(l)) textos.push({ id: o.id + ':' + i, x: o.x, y: o.y + i * linTexto(o.tam), w: cx.measureText(l).width, h: linTexto(o.tam), texto: l }); }); }
      if (o.t === 'grafica') o.ecs.forEach((e, i) => { if (e.manual) textos.push({ id: `ec:${o.id}:${i}`, x: 0, y: 1e8 + i * 100, w: 10, h: 50, texto: e.texto }); });
    }
    const r = await pedir('/api/hoja', { trazos, textos, correcciones: doc.correcciones, apilado: doc.apilado, corregir: corrigiendo, grados: conf.grados, monedas: conf.monedas });
    if (v !== vez) return;
    revisados = new Set(corrigiendo ? trazos.map(t => t.id) : []); hoja = r; enlazar(); aprender();
    if (!$('#ficha').hidden && ficha.clave) { const l = r.lineas.find(q => clave(q) === ficha.clave); l ? refrescaFicha(l) : cerrarFicha(); }
  } catch (e) { aviso(e.message); }
  finally { clearTimeout(lento); calculando = false; if (!pendiente || v !== vez) revisando = []; if ($('#estado').textContent === tr`Leyendo…`) $('#estado').textContent = sucio ? tr`Guardando…` : tr`Guardado`; if (pendiente) { pendiente = false; calcular(); } pintar(); }
}
const clave = l => l.ids.join(',');
/** Lo que se omite: unos trazos, o un texto tal como está. Si cambian, se vuelven a leer y a marcar. */
const omision = l => l.letra ? clave(l) : clave(l) + ' ' + l.texto;
/** En el modo química no se marca lo que no se entiende: suele ser una fórmula, como C₆H₆. */
const marcada = l => !quimica() && (l.tipo === 'error' || l.dudoso) && !doc.omitidas?.includes(omision(l));
const corregida = l => conf.corregir && l.correccion && !doc.omitidas?.includes(omision(l));
function omitir(l) { doc.omitidas = [...(doc.omitidas || []), omision(l)]; guardarLuego(); cerrarFicha(); pintar(); }
/** Una línea se puede dibujar si trae una expresión; una integral con «=» trae además su resultado. */
const dibujable = l => l.expr !== undefined;
const DATOS = ['clase', 'expr', 'ejes', 'par', 'vars', 'funs', 'nombre'];
const sacar = l => Object.fromEntries([...DATOS.map(k => [k, l[k]]), ['letra', !!l.letra]]);
const FILA = 36;
/** Letras sin valor de una gráfica, cada una con su deslizador. */
const parametros = o => [...new Set(o.ecs.flatMap(e => e.par || []))].sort();
const PAR = { v: 1, min: -10, max: 10 };
const valorPar = (o, n) => ({ ...PAR, ...o.par?.[n] });
/** La parte de la gráfica donde van los ejes, sin los deslizadores. */
const plano = o => ({ ...o, h: Math.max(40, o.h - parametros(o).length * FILA) });
const bonito = t => t.replaceAll('^(2)', '²').replaceAll('^(3)', '³');
/** Las gráficas siguen a su ecuación aunque esta cambie de trazos o de variables. */
function enlazar() {
  const g = hoja.lineas.filter(dibujable);
  const encuadrar = []; let alguna = false;
  doc.objetos = doc.objetos.map(o => {
    if (o.t !== 'grafica') return o;
    let cambia = false;
    const ecs = o.ecs.map((e, i) => {
      const l = g.find(l => e.manual ? l.ids[0] === `ec:${o.id}:${i}` : l.ids.some(k => e.ids.includes(k)));
      if (!l && !e.manual) {
        // Si la ecuación cambió y no se entiende, la curva vieja no debe pasar por la nueva.
        const m = hoja.lineas.find(q => q.ids.some(k => e.ids.includes(k))), error = m && 'No entiendo la ecuación nueva'; if (!m || e.error === error) return e; cambia = true; return { ...e, error };
      }
      if (!l) { const m = e.manual && hoja.lineas.find(q => q.ids[0] === `ec:${o.id}:${i}`); if (!m || e.error) return e; cambia = true; return { ids: e.ids, manual: true, texto: e.texto, c: e.c, error: m.mensaje || 'No es una gráfica' }; }
      if (l.clase === 'int' && e.expr && e.expr !== l.expr && o.ecs.length === 1) encuadrar.push(o.id);
      const n = { ...e, ...sacar(l), error: undefined, ids: l.ids, texto: e.manual ? e.texto : l.texto };
      if (JSON.stringify(n) !== JSON.stringify(e)) cambia = true;
      return n;
    });
    if (!cambia) return o; alguna = true;
    // Al aparecer o irse un deslizador, el plano conserva su tamaño.
    const n = { ...o, ecs }; n.h += (parametros(n).length - parametros(o).length) * FILA; return n;
  });
  if (alguna) guardarLuego();
  // El área de la integral nueva puede caer fuera de la vista.
  for (const id of encuadrar) vista(obj(id), 'mejor', false);
}
/** Guarda cómo escribe cada cifra el usuario para responderle con su letra. */
function aprender() {
  let nuevo = false;
  for (const l of hoja.lineas) {
    if (!l.signos || l.dudoso || l.tipo === 'error') continue;
    const firma = clave(l) + l.texto; if (aprender.v.has(firma)) continue; aprender.v.add(firma);
    const cs = l.signos.map(([s, ids]) => [s, ids.map(obj).filter(Boolean)]), cif = cs.filter(([s]) => /\d/.test(s)).map(([, t]) => unirCajas(t.map(caja)));
    if (!cif.length) continue;
    const base = cif.map(c => c[3]).sort((a, b) => a - b)[cif.length >> 1], alto = cif.map(c => c[3] - c[1]).sort((a, b) => a - b)[cif.length >> 1];
    if (alto < 8) continue;
    for (const [s, ts] of cs) {
      const c = unirCajas(ts.map(caja));
      const g = { a: (c[2] - c[0]) / alto, t: ts.map(o => ({ w: o.w / alto, k: o.k, p: o.p.map((v, i) => Math.round((i % 3 === 0 ? (v - c[0]) / alto : i % 3 === 1 ? (v - base) / alto : v) * 1e3) / 1e3) })) };
      glifos[s] = [g, ...(glifos[s] || [])].slice(0, 3); nuevo = true;
    }
  }
  if (nuevo) try { localStorage.glifos = JSON.stringify(glifos); } catch { glifos = {}; }
}
aprender.v = new Set();
const rutasG = new WeakMap();
const FRACCION = /((?:\d+|\p{L}[⁰¹²³⁴-⁹₀-₉]*)+)\/(?:\(((?:\d+|\p{L}[⁰¹²³⁴-⁹₀-₉]*)+)\)|((?:\d+|\p{L}[⁰¹²³⁴-⁹₀-₉]*)+))/gu;
/** Escribe un resultado; devuelve su ancho. y es la línea base. `apila` es el tamaño de las fracciones con su raya; sin él van como 2/3. */
function escribir(c, s, x, y, h, col, apila) {
  if (!apila) return escribirSeguido(c, s, x, y, h, col);
  const x0 = x, k = h * apila, eje = y - h * .5, mia = [...s].every(q => !/\d/.test(q) || glifos[q]); let i = 0;
  for (const m of s.matchAll(FRACCION)) {
    if (m.index > i) x += escribirSeguido(c, s.slice(i, m.index), x, y, h, col, mia) + h * .1;
    const n = m[1], d = m[2] || m[3], an = escribirSeguido(c, n, 0, 0, k, null, mia), ad = escribirSeguido(c, d, 0, 0, k, null, mia), w = Math.max(an, ad) + h * .3;
    escribirSeguido(c, n, x + (w - an) / 2, eje - h * .22, k, col, mia); escribirSeguido(c, d, x + (w - ad) / 2, eje + h * .22 + k, k, col, mia);
    c.strokeStyle = col; c.lineWidth = h * .08; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, eje); c.lineTo(x + w, eje); c.stroke();
    x += w + h * .15; i = m.index + m[0].length;
  }
  if (i < s.length) x += escribirSeguido(c, s.slice(i), x, y, h, col, mia);
  return x - x0;
}
/** Alto y pie de una cifra aprendida: en la línea de donde salió podía ir torcida o más pequeña que las demás. */
const talla = new WeakMap();
/** Tamaño de las letras de la tipografía junto a las cifras del usuario. */
const JUNTO = 1.35;
function tallaDe(g) {
  let v = talla.get(g); if (v) return v; const ys = g.t.flatMap(t => t.p.filter((_, i) => i % 3 === 1)), pie = Math.max(...ys);
  talla.set(g, v = { e: 1 / Math.max(pie - Math.min(...ys), .3), pie }); return v;
}
/** Una π con el trazo de la cifra `g`: el lector no aprende letras y la de la tipografía desentona. */
const PI = [[0, -.62, .1, -.72, .3, -.74, .55, -.72, .72, -.76], [.24, -.73, .23, -.45, .17, -.18, .08, 0], [.5, -.73, .47, -.4, .47, -.14, .53, -.01, .63, -.02, .7, -.1]], pis = new WeakMap();
function piComo(g) {
  let v = pis.get(g); if (!v) pis.set(g, v = { a: .72, t: PI.map(q => ({ w: g.t[0].w * tallaDe(g).e, k: g.t[0].k, p: q.flatMap((n, i) => i % 2 ? [n, .45] : [n]) })) });
  return v;
}
/** Sin color solo mide. */
function escribirSeguido(c, s, x, y, h, col, mia = true) {
  const x0 = x, m = s.match(/^([-+\d./π()]*\d[-+\d./π()]*)(.*)$/s); if (col) c.fillStyle = col; let resto = s, tam = 1.15;
  if (conf.miLetra && mia && m && [...m[1]].every(k => glifos[k] || /[/π()+]/.test(k))) {
    const cifra1 = glifos[m[1].match(/\d/)[0]][0];
    [...m[1]].forEach((k, i) => {
      const v = k === 'π' ? [piComo(cifra1)] : glifos[k]; if (!v) { c.font = `${h * JUNTO}px ${LETRA}`; if (col) c.fillText(k, x, y); x += c.measureText(k).width + .1 * h; return; }
      const g = v[i % v.length], { e, pie } = /\d/.test(k) ? tallaDe(g) : { e: 1, pie: 0 };
      if (col) { c.save(); c.translate(x, y); c.scale(h * e, h * e); c.translate(0, -pie); for (const t of g.t) { let r = rutasG.get(t); if (!r) rutasG.set(t, r = rutaTrazo(t.p, t.w, 0, t.k)); c.fill(r); } c.restore(); }
      x += (g.a * e + .2) * h;
    });
    resto = m[2]; tam = JUNTO;
  }
  if (resto) { c.font = `${h * tam}px ${LETRA}`; if (col) c.fillText(resto, x, y); x += c.measureText(resto).width; }
  return x - x0;
}
function lugar(l) {
  const [x0, y0, x1, y1] = l.caja;
  if (!l.letra) { const o = obj(l.ids[0].split(':')[0]); if (!o) return null; return { x: x1 + o.tam * .3, y: y1 - o.tam * .32, h: o.tam * .72 }; }
  const ts = l.ids.map(obj).filter(Boolean).map(caja); if (!ts.length) return null;
  const al = ts.map(c => c[3] - c[1]).sort((a, b) => a - b), gr = al.filter(v => v > al[al.length - 1] * .55), h = l.alto || lim(gr[gr.length >> 1], 14, hoja.altura * 1.3);
  if (l.vertical) return { x: x0 + (x1 - x0) * .15, y: y1 + h * 1.35, h };
  const ig = ts.sort((a, b) => b[2] - a[2]).slice(0, 2), m = (Math.min(ig[0][1], ig[1]?.[1] ?? 1e9) + Math.max(ig[0][3], ig[1]?.[3] ?? -1e9)) / 2;
  return { x: x1 + h * .4, y: m + h * .5, h };
}
/** Lo que se escribe junto a la línea; la solución de una ecuación va tras una flecha para no pegarse a ella. */
/** Un resultado con raíces, funciones o paréntesis no cabe en la letra seguida: se dibuja como fórmula. */
const enFormula = l => l.exacta && /√|\p{L}\(|\)\/|\^\(/u.test(l.resultado);
const rotulo = l => (l.clase === 'ec' ? '→ ' : '') + lindo(deMotor(l.resultado));
/** Si el panel «Resolver» deja ver el resultado de esa línea. Corrigiendo, el resultado lo escribe quien practica. */
const seResuelve = l => conf.resolver.todo && (l.tipo !== 'resultado' || !conf.corregir && conf.resolver[l.clase === 'ec' ? 'ecuaciones' : l.calculo ? 'calculo' : 'operaciones']);
/** Decimal o exacta. Sola, elige la fracción o la π si la hay y el decimal es largo (con e, raíces o logaritmos hay que pedirla), salvo que la cuenta ya lleve decimales. */
function enForma(l) {
  if (!l.exacto) return l;
  const decimal = l.decimal ?? l.resultado, f = doc.formas?.[clave(l)] || conf.forma, larga = !(l.clase === 'ec' ? /√/ : /√|[a-z]/).test(l.exacto) && (l.exacto.includes('π') || /\.\d{5}/.test(decimal));
  const exacta = f === 'exacta' || f === 'auto' && larga && !/\d[.,]\d/.test(l.texto); return { ...l, decimal, exacta, resultado: exacta ? l.exacto : decimal };
}
/** Una integral con «=» y deslizadores vale lo que marque su gráfica; sin gráfica, lo que valga con todos en 1. */
function conValor(l) {
  if (l.tipo !== 'grafica' || l.clase !== 'int' || !l.par.length || !l.texto.endsWith('=')) return enForma(l);
  const o = doc.objetos.find(o => o.t === 'grafica' && o.ecs.some(e => e.ids.some(i => l.ids.includes(i)))), e = o?.ecs.find(e => e.ids.some(i => l.ids.includes(i)));
  const v = e ? !e.error && muestra(e, o.v, 2, o)?.valor : l.inicial; if (typeof v !== 'number' && typeof v !== 'string') return l;
  return { ...l, tipo: 'resultado', calculo: true, vivo: true, resultado: `${cifra(v)}  (${l.par.map(p => `${p} = ${cifra(o ? valorPar(o, p).v : PAR.v)}`).join(', ')})` };
}
/** Si el resultado de la línea se ve escrito en la pizarra. */
const sale = l => l.tipo === 'resultado' && seResuelve(l) && (conf.resultados !== 'sugerir' || (doc.aceptadas || []).includes(clave(l)));
function pintaMate(c) {
  zonas = []; const ve = conf.resolver.todo; if (!ve && !conf.corregir) return; const malas = [];
  const acento = conf.oscuro ? '#ffb340' : '#c96a00', ahora = performance.now(); let animando = false; const vivas = new Set();
  for (let l of hoja.lineas) {
    if (l.ids[0].startsWith('ec:') || l.ids.some(i => sel.has(i.split(':')[0]) && mat) || l.ids.some(i => !obj(i.split(':')[0]))) continue;
    l = conValor(l);
    if (editando && l.ids[0].startsWith(editando.id + ':')) continue;
    const p = lugar(l); if (!p) continue;
    const [x0, , x1, y1] = l.caja;
    if (corregida(l) && !revisando.some(c => tocan(c, l.caja))) malas.push(l);
    else if (conf.corregir && l.sin_revisar && !(quimica() && l.tipo === 'error') && !doc.omitidas?.includes(omision(l)) && !revisando.some(c => tocan(c, l.caja)) && !espera(l, vivas, ahora)) zonas.push({ l, c: pastilla(c, l.caja, tr`Sin revisar`), ver: 1 });
    if (ve && marcada(l)) {
      c.strokeStyle = l.tipo === 'error' ? '#ff453a' : '#3b9dff'; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([.1, 8]); c.beginPath(); c.moveTo(x0, y1 + 9); c.lineTo(x1, y1 + 9); c.stroke(); c.setLineDash([]);
      zonas.push({ l, c: [x0, y1, x1, y1 + 20], ver: 1 });
    }
    if (ve && l.tipo === 'duda' && conf.resolver.operaciones) { chip(c, l, tr`Vector`, p, 'vector'); const x = zonas.at(-1).c[2]; chip(c, l, tr`Combinatoria`, { ...p, x: x + 8 / cam.z }, 'combinatoria'); }
    if (l.tipo === 'resultado' && seResuelve(l)) {
      const q = clave(l) + (l.vivo ? 'vivo' : l.resultado); vivas.add(q); if (!visto.has(q)) visto.set(q, ahora);
      if (conf.resultados === 'sugerir' && !(doc.aceptadas || []).includes(clave(l))) { chip(c, l, tr`Resolver`, p, 'resolver'); continue; }
      const f = lim((ahora - visto.get(q)) / 380, 0, 1); if (f < 1) animando = true;
      c.save(); if (f < 1) { c.beginPath(); const n = l.componentes?.length || 0; c.rect(p.x - 5, p.y - p.h * (2 + n), f * (l.resultado.length + 1) * p.h, p.h * (3.4 + 2 * n)); c.clip(); }
      // Junto a una fracción escrita a mano hay sitio para otra igual de grande.
      const apila = (l.exacta || l.algebra) && (l.texto.includes(')/(') ? 1 : .72), k = enFormula(l) && formula((l.clase === 'ec' ? '→ ' : '') + deMotor(l.resultado), p.h * 1.15, LETRA), w = l.componentes ? columna(c, l.componentes, p, acento) : k ? (c.fillStyle = c.strokeStyle = acento, k.pinta(c, p.x, p.y), k.w) : escribir(c, rotulo(l), p.x, p.y, p.h, acento, apila), alta = l.componentes ? p.h * .65 * l.componentes.length : k ? Math.max(0, k.a - p.h * 1.3, k.d - p.h * .5) : apila && l.resultado.includes('/') ? p.h * (apila - .37) : 0; c.restore();
      zonas.push({ l, c: [p.x - 4, p.y - p.h * 1.3 - alta, p.x + w + 4, p.y + p.h * .5 + alta], ver: 1 });
      p.x += w + p.h * .5;
    }
    if (ve && conf.resolver.graficas && dibujable(l) && !doc.objetos.some(o => o.t === 'grafica' && o.ecs.some(e => e.ids.some(i => l.ids.includes(i))))) chip(c, l, rotuloGrafica(l), p, 'graficar');
  }
  // Al final, para que los mensajes no tapen los botones de las demás líneas.
  if (conf.corregir) for (const q of revisando) pastilla(c, q, tr`Revisando…`, true);
  for (const onda of [true, false]) for (const l of malas) corrige(c, l, vivas, ahora, onda);
  for (const k of visto.keys()) if (!vivas.has(k)) visto.delete(k);
  if (animando) pintar();
}
/** Fórmulas del motor («3x^2/2+C») como en un libro: fracciones apiladas, raíces y exponentes. Cada caja es { w, a, d, pinta(c, x, y) }: ancho, y lo que sube y baja desde la línea base. */
const MATES = 'Cambria,"STIX Two Text","Times New Roman",serif', regla = document.createElement('canvas').getContext('2d');
function letrasDe(tipo, s, h, f = '', aire = 0) {
  const fuente = `${f} ${h}px ${tipo}`; regla.font = fuente; const m = regla.measureText(s);
  return { w: m.width + 2 * aire, a: Math.max(.66 * h, m.actualBoundingBoxAscent), d: Math.max(.05 * h, m.actualBoundingBoxDescent), pinta(c, x, y) { c.font = fuente; c.fillText(s, x + aire, y); } };
}
const hilera = v => ({ w: v.reduce((s, k) => s + k.w, 0), a: Math.max(0, ...v.map(k => k.a)), d: Math.max(0, ...v.map(k => k.d)), pinta(c, x, y) { for (const k of v) { k.pinta(c, x, y); x += k.w; } } });
function formula(s, h, tipo = MATES) {
  const letras = (...q) => letrasDe(tipo, ...q);
  const t = [...s.replaceAll('²', '^2').replaceAll('³', '^3').replaceAll('sqrt(', '√(').replace(/(?<!\p{L})pi(?!\p{L})/gu, 'π').replaceAll('<=', '≤').replaceAll('>=', '≥')], OPS = '+-−±=≈≠≤≥<>→'; let i = 0, exp = 0;
  const raya = (c, g, pts) => { c.lineWidth = g; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const p of pts) c.lineTo(...p); c.stroke(); };
  const entre = (k, h, barras) => {
    const e = .34 * h, a = k.a + .06 * h, d = k.d + .06 * h;
    return { w: k.w + 2 * e, a, d, dentro: barras ? null : k, pinta(c, x, y) {
      c.lineWidth = .065 * h; c.lineCap = 'round';
      for (const [q, s] of [[x + e / 2, 1], [x + k.w + 1.5 * e, -1]]) { const u = barras ? 0 : s * .1 * h; c.beginPath(); c.moveTo(q + u, y - a); c.quadraticCurveTo(q - 1.6 * u, y + (d - a) / 2, q + u, y + d); c.stroke(); }
      k.pinta(c, x + e, y);
    } };
  };
  const pelada = k => { while (k.dentro) k = k.dentro; return k; };
  const quebrado = (n, m, h) => {
    n = pelada(n); m = pelada(m); const w = Math.max(n.w, m.w) + .24 * h, eje = .26 * h, g = .17 * h;
    return { w: w + .16 * h, a: eje + g + n.d + n.a, d: m.a + m.d + g - eje, quebrado: true, pinta(c, x, y) { x += .08 * h; n.pinta(c, x + (w - n.w) / 2, y - eje - g - n.d); m.pinta(c, x + (w - m.w) / 2, y - eje + g + m.a); raya(c, .06 * h, [[x, y - eje], [x + w, y - eje]]); } };
  };
  const raiz = (k, h) => { const p = .62 * h, a = k.a + .14 * h; return { w: k.w + p + .1 * h, a: a + .04 * h, d: k.d, pinta(c, x, y) { raya(c, .06 * h, [[x + .06 * h, y - .3 * h], [x + .18 * h, y - .36 * h], [x + .36 * h, y + k.d], [x + p - .08 * h, y - a], [x + p + k.w + .06 * h, y - a]]); k.pinta(c, x + p, y); } }; };
  const grupo = h => { i++; const k = fila(h, ')'); if (t[i] === ')') i++; return k; };
  const sigue = r => { let s = ''; while (i < t.length && r.test(t[i])) s += t[i++]; return s; };
  function pieza(h) {
    while (t[i] === ' ') i++;
    const k = t[i], antes = t[i - 1] || ''; if (k === undefined) return hilera([]);
    if (k === '(') {
      const a = i, q = grupo(h), suelta = /^[\d.\p{L}()]+$/u.test(t.slice(a, i).join('')) && !/\p{L}\(/u.test(t.slice(a, i).join(''));
      // En un exponente, «(1)/(2)» es 1/2.
      if (exp && suelta && (antes === '/' || t[i] === '/')) return pelada(q);
      return q.quebrado && t[i] !== '^' && !/\p{L}/u.test(antes) ? q : entre(q, h);
    }
    if (k === '√') { i++; return raiz(t[i] === '(' ? grupo(h) : pieza(h), h); }
    if (k === '|') { i++; const q = fila(h, '|'); i++; return entre(q, h, true); }
    if (/\d/.test(k)) return letras(sigue(/[\d.]/), h);
    if (/\p{L}/u.test(k)) {
      const unidad = antes === ' ' && /\d/.test(t[i - 2] || '') && !/[dD]/.test(k), n = sigue(/[\p{L}₀-₉'’]/u), una = [...n.replace(/[₀-₉'’]/g, '')].length === 1 || /^d\p{L}$/u.test(n) || /^[abc]+$/.test(n), q = letras(n, h, una && !unidad && n !== 'π' ? 'italic' : '');
      return !una && t[i] === '(' ? hilera([q, entre(grupo(h), h)]) : q;
    }
    i++; return letras(k, k === '∫' ? h * 1.35 : h);
  }
  function factor(h) {
    // Los límites de una integral van uno sobre otro, y ahí las fracciones sí se apilan.
    const inte = t[i] === '∫'; let b = pieza(h); const base = b;
    while (t[i] === '^' || t[i] === '_') {
      const sube = t[i++] === '^', q = h * .7, antes = exp; exp = inte ? 0 : exp + 1; let e;
      if (t[i] === '(') e = grupo(q); else { const m = t[i] === '-' ? (i++, '−') : ''; e = letras(m + (/\d/.test(t[i] || '') ? sigue(/\d/) : t[i++] || ''), q, /\p{L}/u.test(t[i - 1] || '') ? 'italic' : ''); }
      exp = antes; const previa = b, x0 = inte ? base.w : b.w; if (inte) e = pelada(e); const y0 = inte ? sube ? -(base.a - .1 * h) : base.d + .25 * h : sube ? -Math.max(.36 * h, b.a - .32 * h) : b.d + .12 * h;
      b = { w: Math.max(b.w, x0 + e.w + .06 * h), a: Math.max(b.a, e.a - y0), d: Math.max(b.d, e.d + y0), pinta(c, x, y) { previa.pinta(c, x, y); e.pinta(c, x + x0 + .04 * h, y + y0); } };
    }
    return b;
  }
  /** Hasta `fin`. `ini` es donde empieza el producto que una «/» pondría arriba. */
  function fila(h, fin) {
    const v = []; let ini = 0;
    while (i < t.length && t[i] !== fin) {
      const k = t[i];
      if (OPS.includes(k)) { i++; const junto = exp || v.length === ini && '+-−±'.includes(k); v.push(letras(k === '-' ? '−' : k, h, '', junto || !v.length ? 0 : .2 * h)); if (!junto && v.length === 1) v.push({ ...hilera([]), w: .25 * h }); ini = v.length; }
      else if (k === '/' && v.length > ini && !exp) { i++; const n = v.splice(ini); v.push(quebrado(n.length === 1 ? n[0] : hilera(n), factor(h), h)); }
      else if (k === '·' || k === '*') { i++; v.push(letras('·', h, '', .1 * h)); }
      else if (k === ',' || k === ';') { i++; v.push(letras(k, h), hilera([]), { ...hilera([]), w: .3 * h }); ini = v.length; }
      else if (k === ' ') { i++; if (v.length > ini && t[i] !== ' ' && !OPS.includes(t[i])) v.push({ ...hilera([]), w: .25 * h }); }
      else { v.push(factor(h)); if (k === '∫') ini = v.length; }
    }
    return v.length === 1 ? v[0] : hilera(v);
  }
  return fila(h, null);
}
/** La fórmula de letra `h` que cabe en `w`, encogida si hace falta. */
const formulaEn = (s, h, w) => { const k = formula(s, h); return k.w > w ? formula(s, h * Math.max(.7, w / k.w)) : k; };
/** Un texto con sus fórmulas entre «$», dentro de `e`. */
function conFormulas(e, s, h) {
  e.replaceChildren(...s.split('$').map((t, i) => {
    if (i % 2 === 0) return document.createTextNode(t);
    const q = document.createElement('canvas'), k = formulaEn(t, h, 250), w = Math.ceil(k.w) + 4, a = Math.ceil(k.a) + 2, d = Math.ceil(k.d) + 2, z = Math.max(2, devicePixelRatio), c = q.getContext('2d');
    q.width = w * z; q.height = (a + d) * z; q.style.cssText = `position:static;width:${w}px;height:${a + d}px;vertical-align:${-d}px`; q.setAttribute('role', 'img'); q.setAttribute('aria-label', t);
    c.scale(z, z); c.fillStyle = c.strokeStyle = getComputedStyle(e).color; k.pinta(c, 2, a); return q;
  }));
}
/** Mientras se escribe, «= 1» puede ser el principio de «= 15»: el mensaje espera un momento. */
function espera(l, vivas, ahora) {
  const k = 'corrige' + clave(l), ms = 900; vivas.add(k); if (!visto.has(k)) { visto.set(k, ahora); setTimeout(pintar, ms + 20); } return ahora - visto.get(k) < ms;
}
/** Un rótulo pequeño bajo el final de la línea. Devuelve su caja. */
function pastilla(c, [x0, , x1, y1], t, viva) {
  const u = 1 / cam.z, h = 22 * u; c.font = `${12 * u}px ${UI}`; const w = c.measureText(t).width + 16 * u, x = Math.max(x0, x1 - w), y = y1 + 8 * u;
  c.fillStyle = conf.oscuro ? '#2b2433' : '#f8f1ff'; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill();
  c.fillStyle = viva ? conf.oscuro ? '#c98bff' : '#8a3fd1' : conf.oscuro ? '#a1a1a8' : '#6b6b73'; c.fillText(t, x + 8 * u, y + 15.5 * u); return [x, y, x + w, y + h];
}
/** La corrección: una onda violeta bajo la línea y, donde no tape nada, un mensaje con lo que debía salir. */
function corrige(c, l, vivas, ahora, onda) {
  if (espera(l, vivas, ahora)) { if (onda && l.letra) pastilla(c, l.caja, tr`Revisando…`, true); return; }
  const { mensaje, sale, nota } = l.correccion, u = 1 / cam.z, [x0, y0, x1, y1] = l.caja, viola = conf.oscuro ? '#c98bff' : '#8a3fd1', gris = conf.oscuro ? '#a1a1a8' : '#6b6b73', m = 12 * u, equis = 28 * u;
  if (onda) {
    if (nota) return;
    c.strokeStyle = viola; c.lineWidth = 2.5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let x = x0; x <= x1; x += 2) c.lineTo(x, y1 + 10 + Math.sin((x - x0) * .45) * 3); c.stroke();
    zonas.push({ l, c: [x0, y1, x1, y1 + 20], ver: 1 }); return;
  }
  const normal = `${13 * u}px ${UI}`, filas = [], cabe = 240 * u, palabra = t => { c.font = normal; return { w: c.measureText(t).width, a: 13 * u, d: 5 * u, pinta(c, x, y) { c.font = normal; c.fillText(t, x, y); } }; }, hueco = palabra(' ').w;
  const deMates = (s, col) => { const k = formulaEn(s, 20 * u, cabe); filas.push([{ ...k, a: Math.max(k.a, 15 * u) + 2 * u, d: k.d + 7 * u }, col]); };
  if (sale) { const s = (/ = /.test(sale) ? '' : '= ') + deMotor(sale); if (formula(s, 20 * u).w > cabe) for (const p of s.split(/,  /)) deMates(p, viola); else deMates(s, viola); }
  // Las fórmulas van entre «$» y no se parten; un signo de puntuación pegado a una se queda con ella.
  let reng = [], ancho = 0; const cierra = () => { filas.push([hilera(reng), nota ? gris : tinta('auto')]); reng = []; ancho = 0; };
  for (const p of deMotor(mensaje).split(/ (?=(?:[^$]*\$[^$]*\$)*[^$]*$)/)) {
    const k = hilera(p.split('$').map((t, i) => i % 2 ? formulaEn(t, 15 * u, cabe) : palabra(t))); if (reng.length && ancho + hueco + k.w > cabe) cierra();
    if (reng.length) { reng.push({ ...hilera([]), w: hueco }); ancho += hueco; } reng.push(k); ancho += k.w;
  }
  cierra();
  const v = [...aMundo(0, 60), ...aMundo(innerWidth, innerHeight)]; if (x1 < v[0] || x0 > v[2] || y1 < v[1] || y0 > v[3]) return;
  let w, h, b = coloca(); if (b[1] > y1 + 22 + 48 * u) { const k = formulaEn(l.texto, 15 * u, cabe), t = lindo(l.texto); filas.unshift([k.w > cabe ? palabra(`${t.slice(0, 31)}…`) : { ...k, d: k.d + 5 * u }, gris]); b = coloca(); }
  /** De los sitios de alrededor, el primero que menos tapa y se ve entero. Si queda lejos, el mensaje repite de qué línea habla. */
  function coloca() {
    w = Math.max(...filas.map(f => f[0].w)) + 2 * m + equis; h = filas.reduce((s, [k]) => s + k.a + k.d, 0) + 1.4 * m;
    const cajas = [...aLaVista(doc.objetos), ...zonas.map(z => z.c)], paso = 24 * u, lado = x1 + 18 * u, medio = (y0 + y1 - h) / 2, abajo = y1 + 22, dentro = x => Math.max(v[0] + 8 * u, Math.min(x, v[2] - w - 8 * u));
    const sitios = [[lado, medio], [dentro(x0), abajo], [dentro(x0), y0 - h - 10 * u], [x0 - w - 18 * u, medio]]; for (let i = 1; i < 21; i++) { if (i < 6) sitios.push([lado, medio + i * paso], [lado, medio - i * paso]); sitios.push([dentro(x0), abajo + i * paso], [dentro(x1 - w), abajo + i * paso]); }
    let b, peor = 1 / 0; for (const [x, y] of sitios) { const q = [x, y, x + w, y + h], n = cajas.filter(k => k[0] < q[2] && k[2] > x && k[1] < q[3] && k[3] > y).length + (x >= v[0] && q[2] <= v[2] && y >= v[1] && q[3] <= v[3] ? 0 : 1.5); if (n < peor) { peor = n; b = q; } }
    return b;
  }
  c.fillStyle = conf.oscuro ? '#2b2433' : '#f8f1ff'; c.strokeStyle = nota ? gris : viola; c.lineWidth = 1.2 * u; c.beginPath(); c.roundRect(b[0], b[1], w, h, 10 * u); c.fill(); c.stroke();
  let y = b[1] + .7 * m; for (const [k, col] of filas) { c.fillStyle = c.strokeStyle = col; k.pinta(c, b[0] + m, y + k.a); y += k.a + k.d; }
  const ex = b[2] - 16 * u, ey = b[1] + 16 * u, r = 4 * u; c.strokeStyle = gris; c.lineWidth = 1.6 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - r, ey - r); c.lineTo(ex + r, ey + r); c.moveTo(ex + r, ey - r); c.lineTo(ex - r, ey + r); c.stroke();
  zonas.push({ l, c: b, ver: 1 }, { l, c: [b[2] - 32 * u, b[1], b[2], b[1] + 32 * u], hace: 'omitir' });
}
/** Un vector, en columna y entre paréntesis como se escribe a mano. Devuelve su ancho. */
function columna(c, v, { x, y, h }, color) {
  const paso = h * 1.3, m = y - h * .5, alto = paso * v.length / 2 + h * .05, w = Math.max(...v.map((t, i) => escribir(c, lindo(deMotor(t)), x + h * .45, y + (i - (v.length - 1) / 2) * paso, h, color)));
  c.strokeStyle = color; c.lineWidth = h * .09; c.lineCap = 'round'; c.beginPath();
  for (const [a, b] of [[x + h * .3, x - h * .05], [x + w + h * .6, x + w + h * .95]]) { c.moveTo(a, m - alto); c.quadraticCurveTo(b, m, a, m + alto); }
  c.stroke(); return w + h * .9;
}
const rotuloGrafica = l => l.dim === 3 ? tr`Insertar gráfica 3D` : l.clase === 'int' ? tr`Insertar área` : tr`Insertar gráfica`;
function chip(c, l, t, p, hace) {
  const u = 1 / cam.z, h = 32 * u; c.font = `600 ${14 * u}px ${UI}`; const w = c.measureText(t).width + 24 * u, y = p.y - p.h * .5 - h / 2;
  c.fillStyle = conf.oscuro ? '#4d3714' : '#ffe9cc'; c.beginPath(); c.roundRect(p.x, y, w, h, h / 2); c.fill(); c.fillStyle = conf.oscuro ? '#ffb340' : '#b45f00'; c.fillText(t, p.x + 12 * u, y + 21 * u);
  zonas.push({ l, c: [p.x, y, p.x + w, y + h], hace });
}
function zonaEn(x, y) { return zonas.findLast(z => x >= z.c[0] && x <= z.c[2] && y >= z.c[1] && y <= z.c[3]); }
/** El signo igual de una línea también abre su ficha. */
function igualEn(x, y) {
  return hoja.lineas.find(l => l.letra && seResuelve(l) && l.ids.every(obj) && !l.vertical && l.texto.endsWith('=') && y > l.caja[1] && y < l.caja[3] && x <= l.caja[2] + 3 &&
    x > Math.min(...l.ids.map(i => caja(obj(i))).sort((a, b) => b[2] - a[2]).slice(0, 2).map(c => c[0])) - 3);
}
/** Lo que es «5 sobre 2» entre paréntesis en toda esta pizarra: 'vector' o 'combinatoria'. */
function apilar(que) { doc.apilado = que; cambio(); calcularLuego(0); }
function usarZona(z, e) {
  if (z.hace === 'graficar') return doc.objetos.some(o => o.t === 'grafica' && o.ecs.some(q => q.ids.some(i => z.l.ids.includes(i)))) || graficar(z.l);
  if (z.hace === 'resolver') { doc.aceptadas = [...(doc.aceptadas || []), clave(z.l)]; guardarLuego(); return pintar(); }
  if (z.hace === 'omitir') return omitir(z.l);
  if (z.hace) return apilar(z.hace);
  abrirFicha(z.l, e.clientX, e.clientY);
}

// ---------------------------------------------------------------- Ficha de una operación
let ficha = {};
function cerrarFicha() { $('#ficha').hidden = true; ficha = {}; }
const NUM = /\d+(?:\.\d+)?/g;
function abrirFicha(l, px, py) {
  ficha = { clave: clave(l), l, n: 0 };
  const f = $('#ficha'); f.hidden = false;
  f.innerHTML = `<div class="fila"><div class="grande ex"></div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><div class="error"></div>
  <label>${tr`Leído como`}<input type="text" class="leido" spellcheck="false"></label><div class="nums fila"></div><div class="lados angulo" role="group" aria-label="${tr`Ángulos`}" title="${tr`Cambia toda la pizarra`}" hidden></div><div class="desliza" hidden><label>${tr`Desliza para cambiar el número`}<input type="range"></label></div><div class="acc fila"></div>`;
  f.querySelector('.cerrar').onclick = cerrarFicha;
  const inp = f.querySelector('.leido');
  inp.onchange = () => cambiarLinea(ficha.l, inp.value.trim());
  inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
  if (l.vertical) inp.closest('label').hidden = true;
  const ns = l.vertical ? [] : l.texto.match(NUM) || [];
  ns.forEach((n, i) => { const b = document.createElement('button'); b.className = 'sec'; b.textContent = n; b.onclick = () => desliza(i); f.querySelector('.nums').append(b); });
  refrescaFicha(l);
  if (l.tipo === 'variable' && ns.length) desliza(0);
  f.style.left = lim(px - 40, 12, innerWidth - 312) + 'px'; f.style.top = lim(py + 26, 60, Math.max(60, innerHeight - f.offsetHeight - 90)) + 'px';
}
/** Si la línea depende de medir en grados o radianes, también por una función definida en otra línea. Con «°» el ángulo ya lleva su unidad. */
const TRIG = /(sin|sen|cos|tan|tg|sec|csc|cot)(?!h)/;
const conAngulos = l => !l.texto.includes('°') && (TRIG.test(l.texto) || hoja.lineas.some(q => { const m = /^\s*(\p{L})\s*\(\s*\p{L}\s*\)\s*=/u.exec(q.texto); return m && q !== l && TRIG.test(q.texto) && new RegExp(m[1] + "'*\\(").test(l.texto); }));
function refrescaFicha(l) {
  l = conValor(l); const mal = corregida(l); if (mal) l = { ...l, resultado: l.correccion.sale, exacto: undefined, valor: undefined };
  const f = $('#ficha'); ficha.l = l;
  f.querySelector('.grande').textContent = l.resultado && lindo(deMotor(l.resultado)) || (l.tipo === 'variable' ? `${l.nombre} = ${deMotor(l.valor)}` : l.clase === 'reg' ? tr`Desigualdad o curva` : l.clase === 'int' ? tr`Integral` : l.tipo === 'grafica' ? tr`Función` : tr`Operación`);
  f.querySelector('.error').classList.toggle('corrige', !!mal);
  if ((mal || l.exacta) && l.resultado) conFormulas(f.querySelector('.grande'), `$${deMotor(l.resultado)}$`, 23);
  if (mal) conFormulas(f.querySelector('.error'), deMotor(l.correccion.mensaje), 16); else f.querySelector('.error').textContent = deMotor(l.mensaje) || (l.dudoso ? tr`Había signos dudosos. Revisa cómo lo leí.` : '');
  const i = f.querySelector('.leido'); if (document.activeElement !== i) i.value = l.texto;
  const a = f.querySelector('.acc'); a.innerHTML = '';
  const b = (t, h, k = 'sec') => { const q = document.createElement('button'); q.className = k; q.textContent = t; q.onclick = h; a.append(q); };
  if (l.resultado || l.valor) b(tr`Copiar`, () => navigator.clipboard.writeText(deMotor(l.resultado || l.valor)).then(() => aviso(tr`Copiado`), () => aviso(tr`No se pudo copiar`)));
  if (l.exacto) { b('', () => { doc.formas = { ...doc.formas, [clave(l)]: l.exacta ? 'decimal' : 'exacta' }; guardarLuego(); refrescaFicha(l); pintar(); }, 'sec ic'); const q = a.lastChild; q.innerHTML = ico('forma'); q.title = tr`Respuesta en otro formato`; q.setAttribute('aria-label', q.title); }
  const g = f.querySelector('.angulo'); g.hidden = !conAngulos(l);
  g.replaceChildren(...[[false, tr`Radianes`], [true, tr`Grados`]].map(([v, t]) => { const q = document.createElement('button'); q.textContent = t; q.setAttribute('aria-pressed', conf.grados === v); q.onclick = () => { if (conf.grados === v) return; conf.grados = v; guardaConf(); if (!$('#ajustes').hidden) panelAjustes(); calcularLuego(0); }; return q; }));
  if (mal || marcada(l)) b(tr`Omitir`, () => omitir(l));
  if (l.apilada && doc.apilado) { const q = doc.apilado === 'vector'; b(q ? tr`Es una combinatoria` : tr`Es un vector`, () => { cerrarFicha(); apilar(q ? 'combinatoria' : 'vector'); }); a.lastChild.title = tr`Cambia toda la pizarra`; }
  if (dibujable(l)) {
    b(rotuloGrafica(l), () => graficar(l), 'pri');
    const g = doc.objetos.filter(o => o.t === 'grafica' && o.dim === l.dim).pop(); if (g) b(tr`Añadir a la gráfica`, () => { unirEn(g, [ecuacion(l, g.ecs.length)]); cerrarFicha(); });
  }
}
/** Pasa una línea a mano a texto con el mismo tamaño y lugar, para poder cambiar sus números. */
function aTexto(l, texto) {
  if (!l.letra) return l.ids[0];
  const h = lugar(l)?.h || 30, o = medirTexto({ id: nid(), t: 'texto', x: l.caja[0], y: 0, tam: h * 1.35, texto: bonito(texto), c: obj(l.ids[0])?.c }); o.y = (l.caja[1] + l.caja[3]) / 2 - o.h / 2; o.en = planoDe(o, doc.objetos);
  const k = o.id + ':0'; poner([...doc.objetos.filter(q => !l.ids.includes(q.id)), o].map(q => q.t === 'grafica' ? { ...q, ecs: q.ecs.map(e => e.ids.some(i => l.ids.includes(i)) ? { ...e, ids: [k] } : e) } : q), false);
  return k;
}
function escribirLinea(k, texto) {
  const [id, n] = k.split(':'), o = obj(id); if (!o) return;
  const ls = o.texto.split('\n'); ls[+n] = texto; doc.objetos = doc.objetos.map(q => q === o ? medirTexto({ ...o, texto: ls.join('\n') }) : q); cambio();
}
function cambiarLinea(l, texto) {
  if (!texto || texto === l.texto) return;
  if (l.letra) { doc.correcciones[clave(l)] = texto; doc.omitidas = doc.omitidas?.filter(k => k !== clave(l)); cambio(); calcularLuego(0); } else { hito(); escribirLinea(l.ids[0], texto); calcularLuego(0); }
}
function desliza(i) {
  const f = $('#ficha'), d = f.querySelector('.desliza'), r = d.querySelector('input'), v0 = f.querySelectorAll('.nums button')[i].textContent, v = +v0;
  d.hidden = false; const dec = (v0.split('.')[1] || '').length, paso = dec ? 10 ** -dec : 1, m = Math.max(10 * paso, Math.abs(v) * 2);
  r.min = Math.max(0, v - m); r.max = v + m; r.step = paso; r.value = v;
  let primera = true;
  r.oninput = () => {
    let k = 0; const l = ficha.l, t = l.texto.replace(NUM, q => k++ === i ? (+r.value).toFixed(dec) : q);
    if (primera) { hito(); primera = false; }
    let c = l.ids[0]; if (l.letra) { c = aTexto(l, t); } else escribirLinea(c, t);
    ficha.clave = c; ficha.l = { ...l, letra: false, ids: [c], texto: t }; f.querySelectorAll('.nums button')[i].textContent = (+r.value).toFixed(dec); f.querySelector('.leido').value = t;
    clearTimeout(relojCalc); calcular();
  };
  r.onchange = () => { primera = true; };
}

// ---------------------------------------------------------------- Gráficas
const ecuacion = (l, n) => ({ ...sacar(l), ids: l.ids, texto: l.texto, c: CURVAS[n % CURVAS.length] });
function graficar(l) {
  cerrarFicha();
  const o = { id: nid(), t: 'grafica', dim: l.dim, x: l.caja[0], y: l.caja[3] + 30, w: 420, h: 340, v: { x0: -10, x1: 10, y0: -8.1, y1: 8.1 }, a: -.7, b: .55, ecs: [ecuacion(l, 0)] }; o.h += parametros(o).length * FILA;
  anadir(o); elegir('sel'); sel = new Set([o.id]); menuSel(); pintar();
  if (l.clase === 'int') vista(o, 'mejor', false);
}
const muestras = new Map(), pidiendo = new Set();
function muestra(e, v, dim, o) {
  const inv = e.nombre === 'x' && dim === 2, vars = { ...e.vars }; for (const n of e.par || []) vars[n] = valorPar(o, n).v;
  const q = { clase: e.clase, expr: e.expr, ejes: e.ejes, vars, funs: e.funs, letra: e.letra, alto: inv ? v.x1 - v.x0 : v.y1 - v.y0, grados: conf.grados, monedas: conf.monedas, x0: inv ? v.y0 : v.x0, x1: inv ? v.y1 : v.x1, y0: v.y0, y1: v.y1, n: dim === 3 ? 36 : 600 };
  const k = JSON.stringify(q), id = o.id + e.ids[0] + e.c, m = muestras.get(k);
  if (m) { muestra.u.set(id, m); return m; }
  if (!pidiendo.has(k) && pidiendo.size < 8) {
    pidiendo.add(k);
    pedir('/api/grafica', q).then(r => { if (muestras.size > 80) muestras.delete(muestras.keys().next().value); muestras.set(k, { ...r, q, inv }); }, m => muestras.set(k, { y: [], z: [], tramos: [], error: m.message, q, inv })).finally(() => { pidiendo.delete(k); pintar(); });
  }
  return muestra.u.get(id);
}
muestra.u = new Map();
const pasoEje = r => { const p = 10 ** Math.floor(Math.log10(r / 6)), k = r / 6 / p; return p * (k > 5 ? 10 : k > 2 ? 5 : k > 1 ? 2 : 1); };
const cifra = v => typeof v === 'string' ? deMotor(v) : String(+v.toPrecision(6));
/** Texto de una ecuación para leerlo, no para volver a calcularlo. */
const lindo = t => bonito(t).replace(/([_^])(?:\((-?\d+)\)|(-?\d+)(?![\d.]))/g, (q, s, a, b, i, todo) => s === '_' && todo[i - 1] !== '∫' ? q : [...(a ?? b)].map(k => (s === '^' ? '⁰¹²³⁴⁵⁶⁷⁸⁹⁻' : '₀₁₂₃₄₅₆₇₈₉₋')[k === '-' ? 10 : +k]).join('')).replaceAll('*', '·').replaceAll('<=', '≤').replaceAll('>=', '≥');
/** Los nombres puestos a mano o, si no, los de la primera ecuación. */
function nombresEjes(o) { const e = o.ecs.find(e => e.ejes), [a, b] = !e ? ['x', 'y'] : e.nombre === 'x' ? ['x', e.ejes[0]] : [e.ejes[0], e.nombre]; return [o.nx || a, o.ny || b]; }
/** Cada cuánto va una marca y cada cuántas lleva número, para que no se pisen. Sin `paso`, o si no caben, automático. */
function marcas(rango, largo, paso, hueco) { const s = paso / rango * largo; if (!(s >= 4)) return [pasoEje(rango * 420 / largo), 1]; return [paso, hueco > s ? pasoEje(hueco / s * 6) : 1]; }
/** La ecuación de una gráfica escrita como en un libro, con lo que vale o lo que le pasa. */
function rotuloEc(e, vale, er, cabe) {
  const k = formulaEn(e.texto + vale, e.clase === 'prob' ? 20 : 18, cabe); return er ? hilera([k, letrasDe(UI, ' · ' + er, 13)]) : k;
}
function pintaGrafica(c, todo) {
  c.fillStyle = conf.oscuro ? '#262628' : '#ffffff'; redondo(c, todo, 12); c.fill(); c.strokeStyle = conf.oscuro ? '#55555a' : '#cfcfd4'; c.lineWidth = 1.2; c.stroke(); c.clip();
  const o = plano(todo); pintaPar(c, todo); c.beginPath(); c.rect(o.x, o.y, o.w, o.h); c.clip();
  if (o.dim === 3) return pinta3D(c, o);
  const { x, y, w, h, v } = o, X = q => x + (q - v.x0) / (v.x1 - v.x0) * w, Y = q => y + h - (q - v.y0) / (v.y1 - v.y0) * h, t = tinta('auto');
  c.lineWidth = 1.2; c.lineCap = 'butt'; c.font = `11px ${UI}`; const anchoN = Math.max(...[v.x0, v.x1].map(q => c.measureText(cifra(o.px ? Math.trunc(q / o.px) * o.px : 0)).width)) + 8, [px, nx] = marcas(v.x1 - v.x0, w, o.px, anchoN), [py, ny] = marcas(v.y1 - v.y0, h, o.py, 15), ex = lim(X(0), x + 2, x + w - 30), ey = lim(Y(0), y + 12, y + h - 4);
  for (let i = Math.ceil(v.x0 / px); i * px <= v.x1; i++) { const q = i * px; c.strokeStyle = t; c.globalAlpha = .1; c.beginPath(); c.moveTo(X(q), y); c.lineTo(X(q), y + h); c.stroke(); c.globalAlpha = .65; c.fillStyle = t; if (i && i % nx === 0) c.fillText(cifra(q), X(q) + 3, Math.min(ey + 13, y + h - 4)); }
  for (let i = Math.ceil(v.y0 / py); i * py <= v.y1; i++) { const q = i * py; c.globalAlpha = .1; c.beginPath(); c.moveTo(x, Y(q)); c.lineTo(x + w, Y(q)); c.stroke(); c.globalAlpha = .65; if (i && i % ny === 0) c.fillText(cifra(q), ex + 4, Y(q) - 3); }
  c.globalAlpha = .75; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(0), y); c.lineTo(X(0), y + h); c.moveTo(x, Y(0)); c.lineTo(x + w, Y(0)); c.stroke(); c.globalAlpha = 1;
  const [n1, n2] = nombresEjes(o); c.font = `italic 14px ${UI}`; c.textAlign = 'right'; c.fillText(n1, x + w - 8, ey - 6); c.textAlign = 'left'; c.fillText(n2, ex + 6, y + 16);
  const ms = o.ecs.map(e => !e.oculta && e.ejes && (e.ejes.length === 1 || e.clase === 'reg') ? muestra(e, v, 2, o) : null);
  // Primero los rellenos, para que ninguna zona tape una curva.
  const M = new DOMMatrix([w / (v.x1 - v.x0), 0, 0, -h / (v.y1 - v.y0), X(0), Y(0)]);
  ms.forEach((m, i) => {
    if (m?.relleno) { if (!m.zona) { m.zona = new Path2D(); for (const p of m.relleno) pol(m.zona, p); } const z = new Path2D(); z.addPath(m.zona, M); c.globalAlpha = .22; c.fillStyle = o.ecs[i].c; c.fill(z); c.globalAlpha = 1; }
    if (m?.area?.length) { c.globalAlpha = .32; c.fillStyle = o.ecs[i].c; c.beginPath(); const a = m.area.filter(Boolean); if (a.length) { c.moveTo(X(a[0][0]), Y(0)); for (const p of a) c.lineTo(X(p[0]), lim(Y(p[1]), y - h, y + 2 * h)); c.lineTo(X(a[a.length - 1][0]), Y(0)); c.fill(); } c.globalAlpha = 1; }
  });
  ms.forEach((m, i) => {
    if (!m) return; const e = o.ecs[i]; c.globalAlpha = e.error ? .3 : 1; c.strokeStyle = e.c; c.lineWidth = 2.8; c.lineJoin = 'round';
    const alto = m.inv ? w : h, L = q => m.inv ? [lim(X(q[1]), x - 3 * alto, x + 4 * alto), Y(q[0])] : [X(q[0]), lim(Y(q[1]), y - 3 * alto, y + 4 * alto)];
    c.beginPath(); for (const q of m.tramos || []) q.forEach((p, k) => k ? c.lineTo(...L(p)) : c.moveTo(...L(p))); c.stroke();
    for (const b of m.bordes || []) { c.setLineDash(b.abierta ? [8, 6] : []); c.beginPath(); b.p.forEach((p, k) => k ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); c.stroke(); } c.setLineDash([]);
    c.lineWidth = 2.2; for (const [a, b, lleno] of m.puntos || []) { c.beginPath(); c.arc(...L([a, b]), 4.5, 0, 7); c.fillStyle = lleno ? e.c : conf.oscuro ? '#262628' : '#ffffff'; c.fill(); c.stroke(); }
    c.globalAlpha = 1;
  });
  let pie = y + h - 8; o.ecs.forEach((e, i) => {
    if (e.oculta || e.sinTexto) return; const m = ms[i], er = deMotor(e.error || m?.error), l = hoja.lineas.find(q => q.exacto && q.ids.some(k => e.ids.includes(k))), q = l && enForma(l);
    const vale = !er && ['int', 'prob'].includes(e.clase) && m?.valor !== undefined ? (e.texto.endsWith('=') ? '' : ' = ') + (q?.exacta ? q.exacto : cifra(m.valor)) : '', k = rotuloEc(e, vale, er, w - 24);
    pie -= k.a + k.d + 6; c.fillStyle = conf.oscuro ? '#262628dd' : '#ffffffdd'; c.fillRect(x + 8, pie, k.w + 8, k.a + k.d + 4); c.fillStyle = c.strokeStyle = e.c; k.pinta(c, x + 12, pie + 2 + k.a);
  });
  if (encima?.id === o.id) {
    const mx = v.x0 + (encima.x - x) / w * (v.x1 - v.x0); let mejor = null;
    o.ecs.forEach((e, i) => { const m = ms[i]; if (!m?.y?.length || m.inv) return; const q = m.y[Math.round((mx - m.q.x0) / (m.q.x1 - m.q.x0) * (m.y.length - 1))]; if (q == null) return; const d = Math.abs(Y(q) - encima.y); if (d < 22 / cam.z && (!mejor || d < mejor.d)) mejor = { d, q, c: e.c }; });
    if (mejor) { const s = `(${cifra(+mx.toPrecision(4))}, ${cifra(+mejor.q.toPrecision(4))})`; c.fillStyle = mejor.c; c.beginPath(); c.arc(X(mx), Y(mejor.q), 5, 0, 7); c.fill(); c.font = `600 13px ${UI}`; const a = c.measureText(s).width + 12, bx = Math.min(X(mx) + 10, x + w - a - 4), by = Math.max(Y(mejor.q) - 32, y + 4); c.beginPath(); c.roundRect(bx, by, a, 22, 6); c.fill(); c.fillStyle = '#fff'; c.fillText(s, bx + 6, by + 16); }
  }
}

// ---------------------------------------------------------------- Deslizadores de los parámetros
/** Medidas de la fila i: [y central, principio y fin de la pista]. */
const filaPar = (o, i) => [plano(o).h + o.y + i * FILA + FILA / 2, o.x + Math.min(128, o.w * .36), o.x + o.w - Math.min(56, o.w * .16)];
function pintaPar(c, o) {
  const ns = parametros(o); if (!ns.length) return; const t = tinta('auto'), acento = conf.oscuro ? '#ffb340' : '#b45f00', y0 = o.y + plano(o).h;
  c.strokeStyle = conf.oscuro ? '#55555a' : '#cfcfd4'; c.lineWidth = 1; c.beginPath(); c.moveTo(o.x, y0); c.lineTo(o.x + o.w, y0); c.stroke(); c.textBaseline = 'middle';
  ns.forEach((n, i) => {
    const p = valorPar(o, n), [y, a, b] = filaPar(o, i), k = a + (b - a) * lim((p.v - p.min) / (p.max - p.min), 0, 1);
    c.font = `600 14px ${UI}`; c.fillStyle = t; c.fillText(`${n} = ${cifra(p.v)}`, o.x + 12, y, a - o.x - 48);
    c.font = `12px ${UI}`; c.globalAlpha = .7; c.textAlign = 'right'; c.fillText(cifra(p.min), a - 9, y, 34); c.textAlign = 'left'; c.fillText(cifra(p.max), b + 9, y, o.x + o.w - b - 12); c.globalAlpha = 1;
    c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = conf.oscuro ? '#55555a' : '#cfcfd4'; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); c.strokeStyle = acento; c.beginPath(); c.moveTo(a, y); c.lineTo(k, y); c.stroke();
    c.fillStyle = acento; c.beginPath(); c.arc(k, y, 9, 0, 7); c.fill();
  });
  c.textBaseline = 'alphabetic';
}
/** Qué deslizador hay en un punto; `pista` dice si es para arrastrar o para editar sus números. */
function parEn(x, y) {
  const o = encontrar(x, y); if (o?.t !== 'grafica') return null; const [u, v] = local(o, x, y), i = Math.floor((v - o.y - plano(o).h) / FILA), n = parametros(o)[i]; if (!n) return null;
  const [, a, b] = filaPar(o, i); return { id: o.id, n, i, pista: u > a - 10 && u < b + 10 };
}
function moverPar(q, x, y) {
  const o = obj(q.id); if (!o) return; const [, a, b] = filaPar(o, q.i), p = valorPar(o, q.n), r = p.max - p.min, paso = 10 ** Math.floor(Math.log10(r / 100)), k = lim((local(o, x, y)[0] - a) / (b - a), 0, 1);
  const v = k === 0 ? p.min : k === 1 ? p.max : lim(+(Math.round((p.min + k * r) / paso) * paso).toPrecision(12), p.min, p.max);
  if (v !== p.v) parche(o.id, { par: { ...o.par, [q.n]: { ...p, v } } }, false);
}
function fichaPar(o, n, px, py) {
  const f = $('#ficha'), p = valorPar(o, n); f.hidden = false; ficha = { g: o.id };
  f.innerHTML = `<div class="fila"><div class="grande ex"></div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><label>${tr`Valor`}<input type="number" step="any" data-k="v"></label><div class="fila dos"><label>${tr`Desde`}<input type="number" step="any" data-k="min"></label><label>${tr`Hasta`}<input type="number" step="any" data-k="max"></label></div><div class="error"></div>`;
  f.querySelector('.grande').textContent = tr`Deslizador de ${n}`; f.querySelector('.cerrar').onclick = cerrarFicha;
  for (const e of f.querySelectorAll('input')) {
    e.value = p[e.dataset.k]; e.onkeydown = k => { if (k.key === 'Enter') e.blur(); };
    e.onchange = () => {
      const g = obj(o.id); if (!g) return cerrarFicha(); const q = { ...valorPar(g, n), [e.dataset.k]: e.valueAsNumber }, er = f.querySelector('.error');
      if (![q.v, q.min, q.max].every(Number.isFinite)) { er.textContent = tr`Escribe un número.`; return; }
      // Un valor fuera del intervalo lo ensancha; un intervalo nuevo recoge el valor.
      if (e.dataset.k === 'v') { q.min = Math.min(q.min, q.v); q.max = Math.max(q.max, q.v); }
      if (q.min >= q.max) { er.textContent = tr`«Desde» tiene que ser menor que «Hasta».`; return; }
      q.v = lim(q.v, q.min, q.max); er.textContent = ''; parche(o.id, { par: { ...g.par, [n]: q } }); for (const i of f.querySelectorAll('input')) i.value = q[i.dataset.k];
    };
  }
  f.style.left = lim(px - 40, 12, innerWidth - 312) + 'px'; f.style.top = lim(py + 20, 60, Math.max(60, innerHeight - f.offsetHeight - 90)) + 'px';
}

// ---------------------------------------------------------------- Fusionar gráficas
/** Copia de la gráfica `g` con más ecuaciones, sin repetir ecuación ni color. */
function fundir(g, ecs, par) {
  const n = { ...g, ecs: [...g.ecs], par: { ...par, ...g.par } };
  for (const e of ecs) {
    if (n.ecs.some(q => q.texto === e.texto && (q.manual || e.manual || q.ids.join() === e.ids.join()))) continue;
    const libre = CURVAS.find(k => !n.ecs.some(q => q.c === k)), c = n.ecs.some(q => q.c === e.c) && libre ? libre : e.c;
    n.ecs.push({ ...e, c, ids: e.manual ? [`ec:${g.id}:${n.ecs.length}`] : e.ids });
  }
  n.h += (parametros(n).length - parametros(g).length) * FILA; return n;
}
function unirEn(g, ecs) { const n = fundir(g, ecs); poner(doc.objetos.map(o => o.id === g.id ? n : o)); }
function fusionar(gs) {
  if (gs.some(g => g.dim !== gs[0].dim)) return aviso(tr`Una gráfica 2D y una 3D no se pueden fusionar`);
  let n = gs[0]; for (const g of gs.slice(1)) n = fundir(n, g.ecs, g.par);
  const vs = gs.map(g => g.v); n.v = { x0: Math.min(...vs.map(v => v.x0)), x1: Math.max(...vs.map(v => v.x1)), y0: Math.min(...vs.map(v => v.y0)), y1: Math.max(...vs.map(v => v.y1)) };
  const fuera = new Set(gs.slice(1).map(g => g.id)), punta = e => fuera.has(e.id) ? { ...e, id: n.id } : e;
  poner(doc.objetos.filter(o => !fuera.has(o.id)).map(o => o.id === n.id ? n : fuera.has(o.en) ? { ...llevar(o, gs.find(g => g.id === o.en), n), en: n.id } : o.t === 'flecha' ? { ...o, a: punta(o.a), b: punta(o.b) } : o));
  sel = new Set([n.id]); cerrarFicha(); calcularLuego(0); menuSel(); pintar();
}
let fundiendo = null;

function pinta3D(c, o) {
  const { v } = o, caras = []; let z0 = 1 / 0, z1 = -1 / 0;
  const ms = o.ecs.filter(e => !e.oculta && e.ejes?.length === 2 && e.clase !== 'reg').map(e => [e, muestra(e, v, 3, o)]).filter(([, m]) => m?.z?.length);
  for (const [, m] of ms) { const t = m.z.flat().filter(q => q !== null).sort((a, b) => a - b); if (t.length) { z0 = Math.min(z0, t[Math.floor(t.length * .02)]); z1 = Math.max(z1, t[Math.ceil(t.length * .98) - 1]); } }
  if (z0 > z1) { z0 = -1; z1 = 1; } if (z1 - z0 < 1e-9) { z0--; z1++; }
  const E = Math.min(o.w, o.h) * .36 * (o.esc || 1), sa = Math.sin(o.a), ca = Math.cos(o.a), sb = Math.sin(o.b), cb = Math.cos(o.b), mx = o.x + o.w / 2, my = o.y + o.h / 2;
  const P = (x, y, z) => { const a = x * ca - y * sa, b = x * sa + y * ca; return [mx + a * E, my + (b * sb - z * .75 * cb) * E, b * cb + z * sb]; };
  const nz = q => lim((q - z0) / (z1 - z0) * 2 - 1, -1.15, 1.15);
  for (const [e, m] of ms) {
    const n = m.z.length, u = i => i / (n - 1) * 2 - 1, r = parseInt(e.c.slice(1), 16), C = [r >> 16, r >> 8 & 255, r & 255];
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const q = [m.z[j][i], m.z[j][i + 1], m.z[j + 1][i + 1], m.z[j + 1][i]]; if (q.includes(null)) continue; const k = q.map(nz);
      const p = [P(u(i), -u(j), k[0]), P(u(i + 1), -u(j), k[1]), P(u(i + 1), -u(j + 1), k[2]), P(u(i), -u(j + 1), k[3])], l = .5 + .32 * (k[0] + k[2]) / 2 + .9 * (k[0] - k[1]);
      caras.push({ d: p.reduce((s, a) => s + a[2], 0), p, f: `rgb(${C.map(a => lim(a * (.55 + l * .7) + l * 40, 0, 255) | 0)})` });
    }
  }
  const t = tinta('auto'), ej = o.ecs[0]?.ejes || ['x', 'y'], lin = (a, b, s, k) => { const A = P(...a), B = P(...b); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); c.fillStyle = t; c.fillText(s, B[0] + 5, B[1]); if (k) { const M = P(...a); c.fillText(k, M[0] + 5, M[1] + 12); } };
  c.strokeStyle = t; c.lineWidth = 1.2; c.font = `12px ${UI}`; c.globalAlpha = .7;
  lin([-1, 1, -1], [1.1, 1, -1], `${ej[0]} ${cifra(v.x1)}`, cifra(v.x0)); lin([1, 1, -1], [1, -1.1, -1], `${ej[1]} ${cifra(v.y1)}`); lin([-1, 1, -1], [-1, 1, 1.15], `${o.ecs[0]?.nombre || 'z'} ${cifra(+z1.toPrecision(3))}`); c.globalAlpha = 1;
  caras.sort((a, b) => a.d - b.d); c.lineWidth = .6;
  for (const f of caras) { c.beginPath(); f.p.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f.f; c.fill(); c.strokeStyle = '#0003'; c.stroke(); }
  let alto = o.y + 8; for (const e of o.ecs) { if (e.oculta || e.sinTexto) continue; const k = rotuloEc(e, '', deMotor(e.error), o.w - 24); c.fillStyle = c.strokeStyle = e.c; k.pinta(c, o.x + 12, alto + k.a); alto += k.a + k.d + 6; }
}
function vista(o, como, conHito) {
  let v = { ...o.v }; const k = plano(o).h / o.w;
  if (o.dim === 3) { if (como === 'zoom+' || como === 'zoom-') return parche(o.id, { v: escalaVista(v, como === 'zoom+' ? .8 : 1.25) }); return parche(o.id, { v: { x0: -5, x1: 5, y0: -5, y1: 5 }, a: -.7, b: .55 }); }
  if (como === 'origen') { const a = (v.x1 - v.x0) / 2, b = (v.y1 - v.y0) / 2; v = { x0: -a, x1: a, y0: -b, y1: b }; }
  if (como === 'igualar') { const m = (v.y0 + v.y1) / 2, a = (v.x1 - v.x0) * k / 2; v.y0 = m - a; v.y1 = m + a; }
  if (como === 'mejor') {
    v = { x0: -10, x1: 10, y0: -10 * k, y1: 10 * k };
    const e = o.ecs.find(q => !q.oculta && q.ejes?.length === 1 && q.nombre !== 'x');
    if (e) {
      const vars = { ...e.vars }; for (const n of e.par || []) vars[n] = valorPar(o, n).v;
      return pedir('/api/grafica', { clase: e.clase, expr: e.expr, ejes: e.ejes, vars, funs: e.funs, letra: e.letra, grados: conf.grados, monedas: conf.monedas, x0: -10, x1: 10, n: 400 }).then(r => {
        if (r.vista) return parche(o.id, { v: r.vista }, conHito);
        const zona = r.area?.filter(Boolean); if (zona?.length) { const a = zona[0][0], b = zona[zona.length - 1][0], m = Math.abs(b - a) * .4 || 1; v.x0 = Math.min(a, b, 0) - m; v.x1 = Math.max(a, b, 0) + m; }
        const t = (zona?.length ? zona.map(q => q[1]) : r.y.filter(q => q !== null)).sort((a, b) => a - b); if (t.length) { let a = t[Math.floor(t.length * .05)], b = t[Math.ceil(t.length * .95) - 1]; if (zona?.length) { a = t[0]; b = t[t.length - 1]; } if (a > 0) a = 0; if (b < 0) b = 0; const m = Math.max((b - a) * .15, zona?.length ? (b - a) * .25 || .5 : 1); v.y0 = a - m * (zona?.length ? 1.45 : 1); v.y1 = b + m; } if (obj(o.id)) parche(o.id, { v }, conHito);
      }, e => aviso(e.message));
    }
  }
  if (como === 'zoom+' || como === 'zoom-') v = escalaVista(v, como === 'zoom+' ? .8 : 1.25);
  parche(o.id, { v });
}
function escalaVista(v, k, fx = .5, fy = .5) { const a = v.x1 - v.x0, b = v.y1 - v.y0; if (a * k < 1e-6 || a * k > 1e9) return v; const X = v.x0 + a * fx, Y = v.y0 + b * fy; return { x0: X - a * k * fx, x1: X + a * k * (1 - fx), y0: Y - b * k * fy, y1: Y + b * k * (1 - fy) }; }
function fichaGrafica(o) {
  const f = $('#ficha'); f.hidden = false; ficha = { g: o.id };
  f.innerHTML = `<div class="fila"><div class="grande ex">${tr`Ecuaciones`}</div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><div class="lista" style="display:grid;gap:8px"></div><label>${tr`Añadir ecuación`}<input type="text" class="nueva" placeholder="${o.dim === 3 ? 'z = x*y' : 'y = x^2'}" spellcheck="false"></label>${o.dim === 3 ? '' : '<small class="pista">${tr`También: y &gt; x^2 · x^2+y^2=9 · y={2x-1, x&gt;=2; 4x+5, x&lt;2} · ∫_0^2 x^2 dx`}</small>'}`;
  f.querySelector('.cerrar').onclick = cerrarFicha;
  const pinta = () => {
    const g = obj(o.id), l = f.querySelector('.lista'); l.innerHTML = '';
    g.ecs.forEach((e, i) => {
      const d = document.createElement('div'); d.className = 'fila'; d.innerHTML = `<input type="color" aria-label="${tr`Color`}" style="width:32px;padding:0;border:0;background:none"><span class="ex"></span><button class="sec ver"></button><button class="ic quita" aria-label="${tr`Quitar`}">${ico('bas')}</button>`;
      const pon = p => { parche(o.id, { ecs: obj(o.id).ecs.map((q, j) => j === i ? { ...q, ...p } : q) }); pinta(); };
      d.querySelector('span').textContent = lindo(e.texto); const k = d.querySelector('input'); k.value = e.c; k.onchange = () => pon({ c: k.value });
      const b = d.querySelector('.ver'); b.textContent = e.oculta ? tr`Oculta` : e.sinTexto ? tr`Sin rótulo` : tr`Visible`; b.title = tr`Cambiar entre visible, sin rótulo y oculta`; b.onclick = () => pon(e.oculta ? { oculta: false, sinTexto: false } : e.sinTexto ? { oculta: true } : { sinTexto: true });
      d.querySelector('.quita').onclick = () => { const g = obj(o.id), n = { ...g, ecs: g.ecs.filter((_, j) => j !== i) }; parche(o.id, { ecs: n.ecs, h: g.h + (parametros(n).length - parametros(g).length) * FILA }); pinta(); }; l.append(d);
    });
  };
  pinta();
  f.querySelector('.nueva').onchange = ev => { const g = obj(o.id), t = ev.target.value.trim(); if (!t) return; parche(o.id, { ecs: [...g.ecs, { ids: [`ec:${o.id}:${g.ecs.length}`], manual: true, texto: t, c: CURVAS.find(k => !g.ecs.some(q => q.c === k)) || CURVAS[g.ecs.length % 6] }] }); ev.target.value = ''; pinta(); calcularLuego(0); };
  alLado(f, o);
}
function alLado(f, o) { const [px, py] = aPant(o.x + o.w, o.y); f.style.left = lim(px + 16, 12, innerWidth - 312) + 'px'; f.style.top = lim(py, 60, Math.max(60, innerHeight - f.offsetHeight - 90)) + 'px'; }
/** Desde dónde hasta dónde va cada eje, cada cuánto lleva una marca y cómo se llama. */
function fichaEjes(o) {
  const f = $('#ficha'); f.hidden = false; ficha = { g: o.id };
  const eje = k => `<div class="fila tres"><label>${tr`Eje ${k}: desde`}<input type="number" step="any" data-k="${k}0"></label><label>${tr`Hasta`}<input type="number" step="any" data-k="${k}1"></label><label>${tr`Marcas cada`}<input type="number" step="any" min="0" placeholder="${tr`Auto`}" data-k="p${k}"></label></div>`;
  f.innerHTML = `<div class="fila"><div class="grande ex">${tr`Ejes y escala`}</div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div>${eje('x')}${eje('y')}<div class="fila tres"><label>${tr`Nombre del eje x`}<input type="text" maxlength="30" data-k="nx"></label><label>${tr`Nombre del eje y`}<input type="text" maxlength="30" data-k="ny"></label></div><div class="error" role="alert"></div>`;
  f.querySelector('.cerrar').onclick = () => { cerrarFicha(); menuSel(); }; const es = [...f.querySelectorAll('input')], er = f.querySelector('.error');
  // También al mover o acercar la gráfica con la ficha abierta.
  const pinta = ficha.ejes = () => { const g = obj(o.id); if (!g) return; const n = nombresEjes({ ...g, nx: '', ny: '' }); for (const e of es) { const k = e.dataset.k; if (k[0] === 'n') e.placeholder = n[k === 'nx' ? 0 : 1]; if (e !== document.activeElement) e.value = k in g.v ? +g.v[k].toPrecision(6) : g[k] ?? ''; } };
  for (const e of es) {
    e.onkeydown = q => { if (q.key === 'Enter') e.blur(); };
    e.onchange = () => {
      const g = obj(o.id), k = e.dataset.k, n = e.valueAsNumber; if (!g) return cerrarFicha(); er.textContent = '';
      if (k[0] === 'n') return parche(g.id, { [k]: e.value.trim() });
      if (e.validity.badInput) { er.textContent = tr`Escribe un número.`; return; }
      if (k[0] === 'p') { if (n <= 0) { er.textContent = tr`Tiene que ser mayor que 0.`; return; } if (n / (g.v[k[1] + 1] - g.v[k[1] + 0]) * (k === 'px' ? g.w : plano(g).h) < 4) er.textContent = tr`No caben tantas marcas: se verán automáticas hasta que acerques la gráfica.`; return parche(g.id, { [k]: n || undefined }); }
      const v = { ...g.v, [k]: n }; if (!Number.isFinite(n)) { er.textContent = tr`Escribe un número.`; return; }
      if (!(v[k[0] + 1] - v[k[0] + 0] > 1e-6)) { er.textContent = tr`«Desde» tiene que ser menor que «Hasta».`; return; }
      parche(g.id, { v });
    };
    e.onblur = () => { if (!er.textContent) pinta(); };
  }
  pinta(); alLado(f, o); menuSel();
}

// ---------------------------------------------------------------- Estadística
/** Lo que se puede pedir de cada distribución, y los datos que necesita. */
const PIDE = {
  normal: { '≤': ['P(X ≤ b)', 'b'], '≥': ['P(X ≥ a)', 'a'], entre: ['P(a ≤ X ≤ b)', 'ab'], inversa: [tr`Hallar b: P(X ≤ b) = …`, 'q'], z: [tr`Hallar z: P(Z ≤ z) = …`, 'q'] },
  binomial: { '=': ['P(X = k)', 'a'], '≤': ['P(X ≤ b)', 'b'], '<': ['P(X < b)', 'b'], '≥': ['P(X ≥ a)', 'a'], '>': ['P(X > a)', 'a'], entre: ['P(a ≤ X ≤ b)', 'ab'] },
};
const DATO = { m: tr`Media μ`, s: tr`Desviación σ`, n: tr`Ensayos n`, p: tr`Probabilidad p`, a: 'a', b: 'b', q: tr`Probabilidad` };
/** «X ~ N(100, 15²): P(X ≤ 120)», con los números puestos. */
function textoEstad(d, { m, s, n, p, a, b, q, que }) {
  if (que === 'z') return `Z ~ N(0, 1): P(Z ≤ z) = ${q}, z`;
  const x = d === 'normal' ? `X ~ N(${m}, ${/^[\d.,]+$/.test(s) ? s : `(${s})`}²)` : `X ~ B(${n}, ${p})`;
  return `${x}: ` + (que === 'entre' ? `P(${a} ≤ X ≤ ${b})` : que === 'inversa' ? `P(X ≤ b) = ${q}, b` : `P(X ${que} ${'≤<'.includes(que) ? b : a})`);
}
/** Pone la ficha junto al botón «Más operaciones». */
function juntoAlBoton(f) { const q = $('#paleta [data-u=masop]').getBoundingClientRect(); const v = $('#paleta').classList.contains('vertical'); f.style.left = lim(!v ? q.left - 130 : q.left < innerWidth / 2 ? q.right + 12 : q.left - 312, 12, innerWidth - 312) + 'px'; f.style.top = (v ? lim(q.top, 60, Math.max(60, innerHeight - f.offsetHeight - 60)) : q.top < innerHeight / 2 ? lim(q.bottom + 12, 60, Math.max(60, innerHeight - f.offsetHeight - 12)) : Math.max(60, q.top - f.offsetHeight - 40)) + 'px'; }
/** Los datos que pide cada cálculo: los de la distribución y los de la pregunta. La z es siempre de media 0 y desviación 1. */
const pideDist = (d, que) => que === 'z' ? '' : d === 'normal' ? 'ms' : 'np';
/** Los datos de una distribución, con el resultado al momento. Con `o`, cambia los de esa gráfica. */
function fichaEstad(o) {
  const f = $('#ficha');
  $('#opciones').hidden = true; f.hidden = false; ficha = { estad: true }; const mia = ficha, e = o?.ecs[0];
  let d = e?.expr || 'normal', turno = 0; const v = { m: '0', s: '1', n: '10', p: '0.5', a: '', b: '', q: '', que: '≤', ...e?.vars };
  const pinta = () => {
    if (!PIDE[d][v.que]) v.que = '≤';
    f.innerHTML = `<div class="fila"><div class="grande ex">${tr`Estadística`}</div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><div class="fila dist"></div><div class="fila tres"></div><label>${tr`Calcular`}<select></select></label><div class="fila tres"></div><div class="grande sale" role="status"></div><small class="pista"></small><div class="error" role="alert"></div><div class="acc fila"></div>`;
    f.querySelector('.cerrar').onclick = cerrarFicha;
    for (const [k, t] of [['normal', tr`Normal`], ['binomial', tr`Binomial`]]) boton(f.querySelector('.dist'), t, () => { d = k; pinta(); }, { pulsado: d === k }).className = 'sec';
    const s = f.querySelector('select'); for (const [k, [t]] of Object.entries(PIDE[d])) s.add(new Option(t, k, false, k === v.que)); s.onchange = () => { v.que = s.value; pinta(); f.querySelectorAll('.tres')[1].querySelector('input').focus(); };
    [pideDist(d, v.que), PIDE[d][v.que][1]].forEach((ks, i) => { for (const k of ks) { const l = document.createElement('label'), q = document.createElement('input'); q.type = 'text'; q.inputMode = 'decimal'; q.value = v[k]; q.oninput = () => { v[k] = q.value.trim(); calcula(); }; q.onkeydown = t => { if (t.key === 'Enter') f.querySelector('.pri').click(); }; l.append(v.que === '=' && k === 'a' ? 'k' : DATO[k], q); f.querySelectorAll('.tres')[i].append(l); } });
    boton(f.querySelector('.acc'), o ? tr`Cambiar la gráfica` : tr`Insertar gráfica`, pon).className = 'pri'; calcula();
  };
  const usa = () => ({ ...(v.que === 'z' && { m: '0', s: '1' }), ...Object.fromEntries([...pideDist(d, v.que), ...PIDE[d][v.que][1], 'que'].map(k => [k, v[k]])) });
  const pide = u => pedir('/api/grafica', { clase: 'prob', expr: d, vars: u, grados: conf.grados, monedas: conf.monedas, x0: 0, x1: 1 });
  const calcula = async () => {
    const n = ++turno, u = usa(); let r, m = ''; if (!Object.values(u).includes('')) try { r = await pide(u); } catch (q) { m = q.message; } if (n !== turno || ficha !== mia) return;
    f.querySelector('.sale').textContent = r ? textoEstad(d, u).split(': ')[1] + ' = ' + cifra(r.valor) : ''; f.querySelector('.error').textContent = m; f.querySelector('.pri').disabled = !r;
    f.querySelector('.pista').textContent = r && d === 'binomial' ? tr`Media np = ${cifra(r.media)} · Varianza np(1−p) = ${cifra(r.varianza)}`  : r && v.que !== 'z' && r.z.some(z => z !== null) ? r.z.filter(z => z !== null).map((z, i, l) => `z${l.length > 1 && v.que === 'entre' ? '₁₂'[i] : ''} = ${cifra(z)}`).slice(0, v.que === 'entre' ? 2 : 1).join(' · ') : tr`Puedes escribir 0.25 o 1/4.`;
  };
  const pon = async () => {
    const u = usa(), t = textoEstad(d, u); let r; try { r = await pide(u); } catch (q) { return f.querySelector('.error').textContent = q.message; } if (ficha !== mia) return;
    const ec = { clase: 'prob', expr: d, vars: u, ejes: [v.que === 'z' ? 'Z' : 'X'], par: [], funs: [], nombre: d === 'normal' ? 'f' : 'P', texto: t, c: e?.c || CURVAS[1] }; cerrarFicha();
    if (o) { const g = obj(o.id); if (g) parche(g.id, { v: r.vista, ecs: [{ ...e, ...ec }, ...g.ecs.slice(1)] }); return menuSel(); }
    const id = nid(), [x, y] = aMundo(innerWidth / 2, innerHeight / 2); anadir({ id, t: 'grafica', dim: 2, x: x - 240, y: y - 180, w: 480, h: 360, v: r.vista, a: -.7, b: .55, ecs: [{ ...ec, ids: ['estad:' + id] }] }); elegir('sel'); sel = new Set([id]); menuSel(); pintar();
  };
  pinta(); o ? alLado(f, o) : juntoAlBoton(f);
  f.querySelector('.tres input').select();
}

// ---------------------------------------------------------------- Combinatoria y factorial
const CUENTAS = { comb: [tr`Combinatoria`, ['n', 'k']], fact: [tr`Factorial`, ['n']] };
/** «n sobre k» o «n!», con el resultado al momento. */
function fichaCuenta(d) {
  const f = $('#ficha'); $('#opciones').hidden = true; f.hidden = false; ficha = { cuenta: true }; const mia = ficha, v = { n: '5', k: '2' }; let turno = 0;
  // Con coma decimal, los dos números se separan con «;».
  const texto = () => d === 'fact' ? `${/^\d+$/.test(v.n) ? v.n : `(${v.n})`}!=` : `C(${v.n}${/,/.test(v.n + v.k) ? ';' : ','} ${v.k})=`;
  const pinta = () => {
    f.innerHTML = `<div class="fila"><div class="grande ex">${CUENTAS[d][0]}</div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><div class="fila dist"></div><div class="fila tres"></div><div class="grande sale" role="status"></div><small class="pista"></small><div class="error" role="alert"></div><div class="acc fila"></div>`;
    f.querySelector('.cerrar').onclick = cerrarFicha; f.querySelector('.pista').textContent = d === 'comb' ? tr`Maneras de elegir k entre n, sin orden. A mano: 5C2, C(5,2) o el 5 sobre el 2 entre paréntesis.` : tr`n! = n·(n−1)·…·2·1. A mano: 5!`;
    for (const k in CUENTAS) boton(f.querySelector('.dist'), CUENTAS[k][0], () => { d = k; pinta(); }, { pulsado: d === k }).className = 'sec';
    for (const k of CUENTAS[d][1]) { const l = document.createElement('label'), q = document.createElement('input'); q.type = 'text'; q.inputMode = 'decimal'; q.value = v[k]; q.oninput = () => { v[k] = q.value.trim(); calcula(); }; q.onkeydown = t => { if (t.key === 'Enter') f.querySelector('.pri').click(); }; l.append(k, q); f.querySelector('.tres').append(l); }
    boton(f.querySelector('.acc'), tr`Poner en la pizarra`, pon).className = 'pri'; calcula(); f.querySelector('.tres input').select();
  };
  const calcula = async () => {
    const n = ++turno, t = texto(); let r, m = '';
    if (CUENTAS[d][1].every(k => v[k])) try { r = (await pedir('/api/hoja', { trazos: [], textos: [{ id: 'c', x: 0, y: 0, w: 1, h: 1, texto: t }], correcciones: {}, grados: conf.grados, monedas: conf.monedas })).lineas[0]; if (r?.resultado === undefined) { m = r?.mensaje || 'La operación no está completa'; r = null; } } catch (q) { m = q.message; }
    if (n !== turno || ficha !== mia) return;
    f.querySelector('.sale').textContent = r ? t.replace('=', ' = ') + lindo(deMotor(r.resultado)) : ''; f.querySelector('.error').textContent = deMotor(m); f.querySelector('.pri').disabled = !r;
  };
  const pon = () => { const [x, y] = aMundo(innerWidth / 2, innerHeight / 2), o = medirTexto({ id: nid(), t: 'texto', x, y, tam: 30, texto: texto(), c: color }); o.x -= o.w / 2; o.y -= o.h / 2; cerrarFicha(); anadir(o); elegir('sel'); sel = new Set([o.id]); menuSel(); pintar(); };
  pinta(); juntoAlBoton(f);
}
/** Lo que hay en «Más operaciones». Una nueva se añade aquí. */
const OPERACIONES = [[tr`Estadística`, () => fichaEstad(), 'estad'], [CUENTAS.comb[0], () => fichaCuenta('comb'), 'comb'], [CUENTAS.fact[0], () => fichaCuenta('fact'), 'fact']];
function masOperaciones() {
  const o = $('#opciones'); if (!o.hidden && o.dataset.mas === 'operaciones') { o.hidden = true; return; }
  cerrarFicha(); o.innerHTML = ''; o.hidden = false; o.dataset.mas = 'operaciones'; for (const [t, h, i] of OPERACIONES) boton(o, t, h, { ico: i }); colocarBarra();
}

// ---------------------------------------------------------------- Menú circular
const RADIAL = [['lapiz', 'lapiz', tr`Lápiz`], ['goma', 'goma', tr`Goma`], ['rehacer', 'reh', tr`Rehacer`], ['color', '', tr`Otro color`], ['resolver', 'auto', tr`Resolver`], ['sel', 'sel', tr`Seleccionar`], ['deshacer', 'des', tr`Deshacer`], ['marca', 'marca', tr`Resaltador`]];
let relojRadial;
/** Las opciones de siempre en círculo alrededor de la punta: se tocan, o se desliza hasta una y se suelta. */
function abrirRadial(x, y) {
  const m = $('#radial'), R = 88, [cx, cy] = [lim(x, 130, innerWidth - 182), lim(y, 130, innerHeight - 182)]; m.innerHTML = ''; m.hidden = false; m.style.left = cx + 'px'; m.style.top = cy + 'px';
  cerrarFicha(); for (const i of ['#contexto', '#opciones']) $(i).hidden = true;
  RADIAL.forEach(([id, i, t], n) => {
    const a = n * Math.PI / 4 - Math.PI / 2, b = boton(m, t, () => { if (id === 'color') return abrirColores(); m.hidden = true; ACCIONES[id][2](); }); b.setAttribute('role', 'menuitem'); b.title = conAtajo(t, id); b.dataset.id = id;
    b.innerHTML = (i ? ico(i) : `<i style="background:${tinta(util === 'marca' ? conf.colorMarca : color)}"></i>`) + `<span>${t}</span>`; b.classList.toggle('puesto', util === id || id === 'resolver' && conf.resolver.todo);
    b.style.left = R * Math.cos(a) + 'px'; b.style.top = R * Math.sin(a) + 'px';
  });
  const c = boton(m, tr`Cerrar`, () => m.hidden = true, { ico: 'x' }); c.setAttribute('role', 'menuitem');
}
/** Los colores en arco por fuera de «Otro color»: se sigue deslizando y se suelta en uno, o se toca. */
function abrirColores() {
  const m = $('#radial'), marca = util === 'marca', l = marca ? MARCAS : PLUMAS; if (m.querySelector('.color')) return;
  colores(m, l, marca ? conf.colorMarca : color, c => { m.hidden = true; ponColor(c); });
  m.querySelectorAll('.color').forEach((b, n) => { const a = Math.PI / 4 + (n - (l.length - 1) / 2) * .29; b.setAttribute('role', 'menuitem'); b.style.left = 152 * Math.cos(a) + 'px'; b.style.top = 152 * Math.sin(a) + 'px'; });
}
/** Mantener quieto sobre la hoja abre el menú; lo que se había empezado no deja marca. */
function mantener(a) {
  if (accion !== a || !['tinta', 'goma', 'marco', 'mano', 'figura', 'flecha'].includes(a.tipo)) return;
  if (a.tipo === 'goma') { doc.objetos = atras.pop(); cambio(); }
  clearTimeout(relojRecta); limpiaViva(); marco = null; a.tipo = 'radial'; abrirRadial(a.px, a.py); pintar();
}
const opcionEn = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#radial button');

// ---------------------------------------------------------------- Puntero
let accion = null, dedos = new Map(), conLapiz = false, espacio = false, relojEncima, relojRecta;
const punto = e => aMundo(e.clientX, e.clientY);
function presion(e) { return e.pointerType === 'pen' ? lim(e.pressure || .3, .05, 1) : .5; }
lienzo.addEventListener('contextmenu', e => e.preventDefault());
lienzo.addEventListener('pointerdown', e => {
  lienzo.focus(); terminarTexto(); $('#opciones').hidden = true;
  // Tocar fuera del menú circular solo lo cierra.
  if (!$('#radial').hidden) { $('#radial').hidden = true; return; }
  clearTimeout(relojRadial); relojRadial = setTimeout(() => accion && accion.id === e.pointerId && mantener(accion), 600);
  if (e.pointerType === 'pen') conLapiz = true;
  if (e.pointerType === 'touch') {
    dedos.set(e.pointerId, [e.clientX, e.clientY]); lienzo.setPointerCapture(e.pointerId);
    if (dedos.size === 2 || conLapiz) { if (accion?.tipo === 'tinta') limpiaViva(); accion = { tipo: 'dedos' }; return; }
  } else if (accion) return;
  const [x, y] = punto(e); lienzo.setPointerCapture(e.pointerId);
  const base = { id: e.pointerId, x, y, px: e.clientX, py: e.clientY, t: performance.now(), e };
  if (e.button === 1 || espacio || util === 'mano') { accion = { ...base, tipo: 'mano', cam: { ...cam } }; return; }
  if (e.button === 5 || e.buttons & 32) { hito(); accion = { ...base, tipo: 'goma' }; return borrar(x, y); }
  if (e.button === 2) { const o = encontrar(x, y); if (!o) { accion = { ...base, tipo: 'radial' }; return abrirRadial(e.clientX, e.clientY); } elegir('sel'); sel = new Set(o ? ampliar(o) : []); menuSel(); return pintar(); }
  if (recorte) { accion = { ...base, tipo: 'recorte' }; return; }
  if (fundiendo) { const a = obj(fundiendo), b = encontrar(x, y, o => o.t === 'grafica' && o.id !== fundiendo); fundiendo = null; accion = { ...base, tipo: 'nada' }; return a && b ? fusionar([a, b]) : aviso(tr`No se fusionó: ahí no hay otra gráfica`); }
  // Los deslizadores responden con cualquier herramienta de escribir o elegir.
  const q = !['goma', 'laser'].includes(util) && parEn(x, y);
  if (q) { cerrarFicha(); if (!q.pista) { accion = { ...base, tipo: 'nada' }; return setTimeout(() => fichaPar(obj(q.id), q.n, e.clientX, e.clientY)); } accion = { ...base, tipo: 'par', q, antes: doc.objetos }; hito(); return moverPar(q, x, y); }
  // Un toque sobre un resultado, un aviso o el signo igual abre la ficha en vez de dejar un punto.
  const z = zonaEn(x, y) || (igualEn(x, y) && { l: igualEn(x, y) });
  if (z && util !== 'goma' && util !== 'laser') { accion = { ...base, tipo: 'zona', z }; if (!z.hace && ['lapiz', 'marca'].includes(util)) { accion.p = [x, y, presion(e)]; } return; }
  if (util === 'lapiz' || util === 'marca' || util === 'laser') { accion = { ...base, tipo: 'tinta', p: [x, y, presion(e)] }; cerrarFicha(); return pintaViva(); }
  if (util === 'goma') { hito(); accion = { ...base, tipo: 'goma' }; return borrar(x, y); }
  if (util === 'texto') { accion = { ...base, tipo: 'nada' }; const o = encontrar(x, y, q => q.t === 'texto'); return setTimeout(() => editar(o || { id: nid(), t: 'texto', x, y: y - 24, w: 20, h: 40, tam: 30, texto: '', c: color }, !o)); }
  if (util === 'nota') { const o = { id: nid(), t: 'nota', x: x - 80, y: y - 80, w: 160, h: 160, texto: '', c: NOTAS[0] }; accion = { ...base, tipo: 'nada' }; anadir(o); elegir('sel'); sel = new Set([o.id]); menuSel(); return setTimeout(() => editar(o)); }
  if (util === 'figura' || util === 'flecha') { accion = { ...base, tipo: util, o: util === 'flecha' ? encontrar(x, y, esCaja) : null }; return; }
  // Selección
  if (sel.size) {
    const c = cajaSel(), i = asas(c).findIndex(a => Math.hypot(a[0] - x, a[1] - y) < 13 / cam.z);
    if (i === 4) { accion = { ...base, tipo: 'girar', c }; return; }
    if (i >= 0) { accion = { ...base, tipo: 'escalar', c, i }; return; }
  }
  // Con el plano elegido, lo dibujado en él es parte del plano: arrastrar lo mueve todo y un toque elige el dibujo.
  const s = encontrar(x, y), g = sel.size === 1 && s?.en && sel.has(s.en) && obj(s.en), o = g || s;
  if (o && sel.size === 1 && sel.has(o.id) && o.t === 'grafica' && x > o.x + 22 && x < o.x + o.w - 22 && y > o.y + 22 && y < o.y + o.h - 22) { hito(); accion = { ...base, tipo: 'vista', o, sobre: g && s.id }; return; }
  if (!o) { if (!e.shiftKey) sel.clear(); accion = { ...base, tipo: 'marco' }; cerrarFicha(); }
  else {
    const ids = ampliar(o); if (e.shiftKey) ids.forEach(i => sel.has(i) ? sel.delete(i) : sel.add(i)); else if (!sel.has(o.id)) { sel = new Set(ids); cerrarFicha(); }
    if (o.t === 'nodo') hijos(o.id).forEach(i => sel.add(i));
    accion = { ...base, tipo: 'mover', o };
  }
  menuSel(); pintar();
});
function hijos(id) { return doc.objetos.filter(o => o.padre === id).flatMap(o => [o.id, ...hijos(o.id)]); }
lienzo.addEventListener('pointermove', e => {
  const [x, y] = punto(e);
  if (dedos.has(e.pointerId) && accion?.tipo === 'dedos') {
    const v = [...dedos.values()], c0 = v.reduce((a, p) => [a[0] + p[0] / v.length, a[1] + p[1] / v.length], [0, 0]), d0 = v[1] ? Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) : 0;
    dedos.set(e.pointerId, [e.clientX, e.clientY]); const n = [...dedos.values()], c1 = n.reduce((a, p) => [a[0] + p[0] / n.length, a[1] + p[1] / n.length], [0, 0]);
    cam.x -= (c1[0] - c0[0]) / cam.z; cam.y -= (c1[1] - c0[1]) / cam.z; if (d0) zoom(Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]) / d0, ...c1); menuSel(); return pintar();
  }
  if (!accion || accion.id !== e.pointerId) { if (!accion) flotar(e, x, y); return; }
  const a = accion, dx = x - a.x, dy = y - a.y; if (Math.hypot(e.clientX - a.px, e.clientY - a.py) > 6) clearTimeout(relojRadial);
  switch (a.tipo) {
    case 'radial': { const b = opcionEn(e); if (b?.dataset.id === 'color') abrirColores(); else if (b && !b.classList.contains('color')) for (const q of $('#radial').querySelectorAll('.color')) q.remove(); for (const q of $('#radial').children) q.classList.toggle('sobre', q === b); return; }
    case 'mano': cam.x = a.cam.x - (e.clientX - a.px) / cam.z; cam.y = a.cam.y - (e.clientY - a.py) / cam.z; menuSel(); return pintar();
    case 'zona': if (a.p && Math.hypot(e.clientX - a.px, e.clientY - a.py) > 6) { a.tipo = 'tinta'; a.p.push(x, y, presion(e)); pintaViva(); } return;
    case 'tinta': {
      if (a.fig) return; if (a.recta) { a.p = tramo(a.p, x, y); return pintaViva(); }
      if (!a.ancla || Math.hypot(e.clientX - a.ancla[0], e.clientY - a.ancla[1]) > 4) { a.ancla = [e.clientX, e.clientY]; clearTimeout(relojRecta); relojRecta = setTimeout(enderezar, 500, a); }
      const ev = e.getCoalescedEvents?.() || []; 
      for (const q of ev.length ? ev : [e]) { const [u, v] = punto(q), n = a.p.length; if (Math.hypot(u - a.p[n - 3], v - a.p[n - 2]) * cam.z < 1.2) continue; a.p.push(Math.round(u * 100) / 100, Math.round(v * 100) / 100, Math.round((a.p[n - 1] * .6 + presion(q) * .4) * 100) / 100); }
      return pintaViva();
    }
    case 'goma': return borrar(x, y);
    case 'par': return moverPar(a.q, x, y);
    case 'marco': case 'figura': case 'recorte': marco = [Math.min(a.x, x), Math.min(a.y, y), Math.max(a.x, x), Math.max(a.y, y)]; if (a.tipo === 'figura' && e.shiftKey) { const l = Math.max(marco[2] - marco[0], marco[3] - marco[1]); marco[2] = marco[0] + l; marco[3] = marco[1] + l; } return pintar();
    case 'flecha': cv.setTransform(1, 0, 0, 1, 0, 0); limpiaViva(); mundoViva(); pintaObjeto(cv, { t: 'flecha', a: { x: a.x, y: a.y }, b: { x, y }, c: color, w: 3 }); return;
    case 'mover': if (Math.hypot(e.clientX - a.px, e.clientY - a.py) > 4 || mat) { const [u, v] = quimica() && [...sel].some(i => obj(i)?.enl) ? centroHex(dx, dy) : [dx, dy]; mat = { cx: 0, cy: 0, dx: u, dy: v }; $('#contexto').hidden = true; pintar(); } return;
    case 'girar': { const mx = (a.c[0] + a.c[2]) / 2, my = (a.c[1] + a.c[3]) / 2; let r = Math.atan2(y - my, x - mx) + Math.PI / 2; const g = Math.PI / 4, q = Math.round(r / g) * g; if (Math.abs(q - r) < .07) r = q; mat = { cx: mx, cy: my, dx: 0, dy: 0, r }; return pintar(); }
    case 'escalar': {
      const c = a.c, X = a.i === 0 || a.i === 3, Y = a.i < 2, fx = X ? c[2] : c[0], fy = Y ? c[3] : c[1], u = obj([...sel][0]);
      let ex = Math.max(.05, (x - fx) / ((X ? c[0] : c[2]) - fx || 1)), ey = Math.max(.05, (y - fy) / ((Y ? c[1] : c[3]) - fy || 1));
      if (sel.size > 1 || !esCaja(u) || u.rot || !['figura', 'nota', 'grafica', 'nodo', 'tarjeta'].includes(u.t) || e.shiftKey) ex = ey = Math.max(ex, ey);
      mat = { cx: fx, cy: fy, dx: 0, dy: 0, ex, ey }; return pintar();
    }
    case 'vista': {
      const o = a.o, v = o.v;
      if (o.dim === 3) return parche(o.id, { a: o.a + dx * .01, b: lim(o.b + dy * .01, -1.5, 1.5) }, false);
      const mx = dx / o.w * (v.x1 - v.x0), my = dy / plano(o).h * (v.y1 - v.y0); return parche(o.id, { v: { x0: v.x0 - mx, x1: v.x1 - mx, y0: v.y0 + my, y1: v.y1 + my } }, false);
    }
  }
});
/** El trazo `p` convertido en una recta desde su inicio hasta (x, y), con su presión media. */
function tramo(p, x, y) {
  const n = Math.max(1, Math.ceil(Math.hypot(x - p[0], y - p[1]) / 8)), q = []; let s = 0; for (let i = 2; i < p.length; i += 3) s += p[i];
  const m = Math.round(s / (p.length / 3) * 100) / 100;
  for (let i = 0; i <= n; i++) q.push(Math.round((p[0] + (x - p[0]) * i / n) * 100) / 100, Math.round((p[1] + (y - p[1]) * i / n) * 100) / 100, m);
  return q;
}
/** Si el trazo es casi recto: largo, sin apartarse de la cuerda y sin ir y volver. */
function casiRecto(p) {
  const a = [p[0], p[1]], b = p.slice(-3, -1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); let largo = 0; if (l * cam.z < 40) return false;
  for (let i = 3; i < p.length; i += 3) { if (distSeg(p[i], p[i + 1], a, b) > l * .1) return false; largo += Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]); }
  return largo < l * 1.25;
}
/** `n` puntos [x, y] a la misma distancia a lo largo de los puntos `q`. */
function repartir(q, n) {
  const d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const r = []; let j = 1;
  for (let i = 0; i < n; i++) { const s = d[d.length - 1] * i / (n - 1); while (j < q.length - 1 && d[j] < s) j++; const k = lim((s - d[j - 1]) / (d[j] - d[j - 1] || 1), 0, 1); r.push([q[j - 1][0] + (q[j][0] - q[j - 1][0]) * k, q[j - 1][1] + (q[j][1] - q[j - 1][1]) * k]); }
  return r;
}
/** Recta que mejor pasa por unos puntos: centro, ángulo y suma de errores al cuadrado. */
function rectaPor(q) {
  let x = 0, y = 0, a = 0, b = 0, c = 0; for (const p of q) { x += p[0] / q.length; y += p[1] / q.length; }
  for (const p of q) { const u = p[0] - x, v = p[1] - y; a += u * u; b += v * v; c += u * v; }
  return { x, y, an: Math.atan2(2 * c, a - b) / 2, e: Math.max(0, (a + b - Math.hypot(a - b, 2 * c)) / 2) };
}
/** Diferencia entre dos direcciones, de -90° a 90°, en radianes. */
const giro = (a, b) => { const d = (a - b) % Math.PI; return d > Math.PI / 2 ? d - Math.PI : d < -Math.PI / 2 ? d + Math.PI : d; };
/** Vértices del polígono de `k` lados que sigue la vuelta `q`, o null. Endereza los lados casi horizontales, verticales o en ángulo recto. */
function poligono(q, k, s) {
  const n = q.length, v = q.map((_, i) => i), area = i => { const m = v.length, [a, b, c] = [q[v[(i + m - 1) % m]], q[v[i]], q[v[(i + 1) % m]]]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])); };
  while (v.length > k) { let m = 0, z = 1 / 0; for (let i = 0; i < v.length; i++) { const w = area(i); if (w < z) { z = w; m = i; } } v.splice(m, 1); }
  const lado = (a, b) => { const l = (b - a + n) % n, r = []; if (l < 4) return { e: 1 / 0 }; const m = Math.ceil(l * .1); for (let i = m; i <= l - m; i++) r.push(q[(a + i) % n]); return rectaPor(r); };
  // Cada esquina se mueve mientras sus dos lados queden más rectos.
  for (let vuelta = 0, mueve = true; mueve && vuelta < 20; vuelta++) {
    mueve = false;
    for (let i = 0; i < k; i++) {
      const a = v[(i + k - 1) % k], b = v[(i + 1) % k], e = c => { const x = lado(a, c).e + lado(c, b).e; return (c - a + n) % n < (b - a + n) % n || k < 3 ? x : 1 / 0; };
      let mejor = v[i], z = e(mejor); for (const d of [-3, -2, -1, 1, 2, 3]) { const c = (v[i] + d + n) % n, w = e(c); if (w < z - 1e-9) { z = w; mejor = c; } }
      if (mejor !== v[i]) { v[i] = mejor; mueve = true; }
    }
  }
  const r = v.map((a, i) => lado(a, v[(i + 1) % k])); if (r.some(l => l.e === 1 / 0)) return null;
  const largo = i => Math.hypot(q[v[i]][0] - q[v[(i + 1) % k]][0], q[v[i]][1] - q[v[(i + 1) % k]][1]), mayor = r[v.map((_, i) => largo(i)).reduce((m, l, i, t) => l > t[m] ? i : m, 0)].an;
  const T = .21, eje = [0, Math.PI / 2].find(a => Math.abs(giro(mayor, a)) < T), base = eje ?? (r.some(l => [0, Math.PI / 2].some(a => Math.abs(giro(l.an, a)) < T)) ? 0 : mayor);
  for (const l of r) for (const a of [base, base + Math.PI / 2]) if (Math.abs(giro(l.an, a)) < T) l.an = a;
  const e = [];
  for (let i = 0; i < k; i++) {
    const a = r[(i + k - 1) % k], b = r[i], g = Math.sin(b.an - a.an); if (Math.abs(g) < .25) return null;
    const m = ((b.x - a.x) * Math.sin(b.an) - (b.y - a.y) * Math.cos(b.an)) / g, x = a.x + m * Math.cos(a.an), y = a.y + m * Math.sin(a.an);
    if (Math.hypot(x - q[v[i]][0], y - q[v[i]][1]) > s * .6) return null; e.push([x, y]);
  }
  // Con 5 o 6 lados solo vale una figura pareja; si no, es un cuadrilátero mal cerrado.
  const lados = e.map((a, i) => [e[(i + 1) % k][0] - a[0], e[(i + 1) % k][1] - a[1]]), ls = lados.map(l => Math.hypot(...l));
  if (k > 4 && (Math.min(...ls) < .5 * Math.max(...ls) || lados.some((l, i) => { const m = lados[(i + 1) % k]; return Math.abs(Math.acos(lim((l[0] * m[0] + l[1] * m[1]) / (ls[i] * ls[(i + 1) % k]), -1, 1)) - 2 * Math.PI / k) > .45; }))) return null;
  return e;
}
/** La figura cerrada a la que se parece el trazo `p` (círculo, elipse o polígono de 3 a 6 lados) como lista de vértices o puntos, o null. */
function figuraDe(p) {
  let q = []; for (let i = 0; i < p.length; i += 3) q.push([p[i], p[i + 1]]);
  const c = unirCajas(q.map(a => [...a, ...a])); if (q.length < 8 || Math.hypot(c[2] - c[0], c[3] - c[1]) * cam.z < 50) return null;
  // Cierra la vuelta por donde el principio y el final pasan más cerca, y quita lo que sobra.
  q = repartir(q, 120); let largo = 0; for (let i = 1; i < 120; i++) largo += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
  let cerca = 1 / 0, I = 0, J = 119; for (let i = 0; i < 18; i++) for (let j = 102; j < 120; j++) { const d = Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]); if (d < cerca) { cerca = d; I = i; J = j; } }
  if (cerca > largo * .15) return null; q = repartir(q.slice(I, J + 1), 72);
  let A = 0, x = 0, y = 0; q.forEach((a, i) => { const b = q[(i + 1) % 72], w = a[0] * b[1] - b[0] * a[1]; A += w / 2; x += (a[0] + b[0]) * w / 6; y += (a[1] + b[1]) * w / 6; });
  if (Math.abs(A) * 4 * Math.PI < largo * largo * .15) return null; x /= A; y /= A;
  let xx = 0, yy = 0, xy = 0; q.forEach((a, i) => { const b = q[(i + 1) % 72], a0 = a[0] - x, a1 = a[1] - y, b0 = b[0] - x, b1 = b[1] - y, w = (a0 * b1 - b0 * a1) / A; xx += w * (a0 * a0 + a0 * b0 + b0 * b0) / 12; yy += w * (a1 * a1 + a1 * b1 + b1 * b1) / 12; xy += w * (a0 * b1 + 2 * a0 * a1 + 2 * b0 * b1 + b0 * a1) / 24; });
  const s = Math.sqrt(Math.abs(A)), h = Math.hypot(xx - yy, 2 * xy), error = f => Math.sqrt(q.reduce((t, a) => t + f(a) ** 2, 0) / 72) / s;
  let a = 2 * Math.sqrt((xx + yy + h) / 2), b = 2 * Math.sqrt(Math.max(0, xx + yy - h) / 2), an = Math.atan2(2 * xy, xx - yy) / 2;
  const eE = error(([u, v]) => { u -= x; v -= y; const m = u * Math.cos(an) + v * Math.sin(an), o = v * Math.cos(an) - u * Math.sin(an); return Math.hypot(u, v) * (1 - 1 / (Math.hypot(m / a, o / b) || 1)); });
  const ps = [3, 4, 5, 6].map(k => poligono(q, k, s)).filter(Boolean).map(v => ({ v, e: error(([m, o]) => Math.min(...v.map((w, i) => distSeg(m, o, w, v[(i + 1) % v.length])))) }));
  const min = Math.min(...ps.map(f => f.e)), pol = ps.find(f => f.e < Math.max(.03, min * 1.4));
  figuraDe.err = { eE, ps: ps.map(f => [f.v.length, f.e]) };
  if (eE < .05 && !(min < eE * .7)) {
    if (b / a > .8) a = b = Math.sqrt(a * b); else for (const g of [0, Math.PI / 2]) if (Math.abs(giro(an, g)) < .21) an = g;
    const n = Math.max(32, Math.ceil(a * cam.z / 2)); return { curva: true, v: Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n; return [x + a * Math.cos(t) * Math.cos(an) - b * Math.sin(t) * Math.sin(an), y + a * Math.cos(t) * Math.sin(an) + b * Math.sin(t) * Math.cos(an)]; }) };
  }
  return pol && pol.e < .07 ? { v: pol.v } : null;
}
/** El contorno de una figura como puntos de trazo, con la presión media de `p`. */
function contorno(f, p) {
  const v = [...f.v, f.v[0]], r = []; if (f.curva) { const m = tramo(p, p[0], p[1])[2]; return v.flatMap(q => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100, m]); }
  const m = tramo(p, p[0], p[1])[2]; for (let i = 1; i < v.length; i++) r.push(...tramo([...v[i - 1], m], ...v[i])); return r;
}
/** Con el lápiz quieto al final, una línea se vuelve recta (y hasta soltar, la punta la estira y la gira) y una vuelta cerrada, la figura a la que se parece. */
function enderezar(a) {
  if (accion !== a || util === 'laser') return;
  if (casiRecto(a.p)) { a.recta = true; a.p = tramo(a.p, ...a.p.slice(-3, -1)); return pintaViva(); }
  const f = figuraDe(a.p); if (f) { a.fig = 1; a.p = contorno(f, a.p); pintaViva(); }
}
/** Cuadro con los grados de la recta (0 a 359, en sentido antihorario), a un lado de la punta. */
function verGrados(p) {
  const g = $('#grados'), [x, y] = p.slice(-3, -1), dx = x - p[0], dy = y - p[1], l = Math.hypot(dx, dy) || 1, s = dx > 0 ? 1 : -1, [u, v] = aPant(x, y);
  g.textContent = (Math.round(Math.atan2(-dy, dx) * 180 / Math.PI) + 360) % 360 + '°'; g.hidden = false;
  g.style.left = lim(u + s * dy / l * 40, 32, innerWidth - 32) + 'px'; g.style.top = lim(v - s * dx / l * 40, 24, innerHeight - 24) + 'px';
}
function flotar(e, x, y) {
  const g = encontrar(x, y, o => o.t === 'grafica'), n = g && g.dim === 2 ? { id: g.id, x, y } : null; if (n || encima) { encima = n; pintar(); }
  lienzo.style.cursor = zonaEn(x, y) || g && parEn(x, y) ? 'pointer' : espacio || util === 'mano' ? 'grab' : util === 'sel' ? 'default' : 'crosshair';
  // Detener el lápiz sobre una variable muestra el deslizador, como con Apple Pencil.
  clearTimeout(relojEncima);
  relojEncima = setTimeout(() => { const l = hoja.lineas.find(l => l.tipo === 'variable' && !l.ids[0].startsWith('ec:') && x > l.caja[0] && x < l.caja[2] && y > l.caja[1] && y < l.caja[3]); if (l && !accion && !editando && $('#ficha').hidden) abrirFicha(l, e.clientX, e.clientY + 14); }, 650);
}
lienzo.addEventListener('pointerleave', () => clearTimeout(relojEncima));
function soltar(e) {
  clearTimeout(relojEncima); clearTimeout(relojRadial); dedos.delete(e.pointerId);
  if (accion?.tipo === 'dedos') { if (!dedos.size) accion = null; return; }
  if (!accion || accion.id !== e.pointerId) return;
  const a = accion, [x, y] = punto(e), quieto = Math.hypot(e.clientX - a.px, e.clientY - a.py) < 5; accion = null;
  if (e.type === 'pointercancel') { mat = marco = null; limpiaViva(); return pintar(); }
  switch (a.tipo) {
    // Soltar sin haberse movido deja el menú abierto para tocar una opción.
    case 'radial': if (!quieto) opcionEn(e)?.click(); return;
    case 'zona': usarZona(a.z, e); break;
    case 'tinta': {
      limpiaViva(); const o = { id: nid(), t: 'trazo', p: a.p, ...estiloTrazo(), ...(a.fig && { fig: 1 }) };
      if (util === 'laser') { laser.push({ o, t: performance.now() }); animaLaser(); } else { anadir(o); if (quimica()) acomodar(o.id, a.recta); } break;
    }
    case 'marco': { if (marco) for (const o of doc.objetos) { const [c] = aLaVista([o]); if (c && c[0] >= marco[0] && c[1] >= marco[1] && c[2] <= marco[2] && c[3] <= marco[3]) ampliar(o).forEach(i => sel.add(i)); } break; }
    case 'figura': { const m = quieto || !marco ? [a.x - 70, a.y - 55, a.x + 70, a.y + 55] : marco, o = { id: nid(), t: 'figura', f: figura, x: m[0], y: m[1], w: Math.max(12, m[2] - m[0]), h: Math.max(12, m[3] - m[1]), c: color, texto: '' }; anadir(o); elegir('sel'); sel = new Set([o.id]); break; }
    case 'flecha': { limpiaViva(); if (quieto) break; const B = encontrar(x, y, esCaja); if (B?.t === 'grafica' && B === a.o) a.o = null; anadir({ id: nid(), t: 'flecha', a: a.o ? { id: a.o.id, x: a.x, y: a.y } : { x: a.x, y: a.y }, b: B && B !== a.o && !(B.t === 'grafica' && dentroDe(B, a.x, a.y)) ? { id: B.id, x, y } : { x, y }, c: color, w: 3 }); break; }
    case 'recorte': { const o = obj(recorte); recorte = null; if (o && marco) { const r = o.rec || [0, 0, 1, 1], q = [Math.max(marco[0], o.x), Math.max(marco[1], o.y), Math.min(marco[2], o.x + o.w), Math.min(marco[3], o.y + o.h)]; if (q[2] - q[0] > 8 && q[3] - q[1] > 8) parche(o.id, { x: q[0], y: q[1], w: q[2] - q[0], h: q[3] - q[1], rec: [r[0] + (q[0] - o.x) / o.w * r[2], r[1] + (q[1] - o.y) / o.h * r[3], (q[2] - q[0]) / o.w * r[2], (q[3] - q[1]) / o.h * r[3]] }); } break; }
    case 'mover': case 'escalar': case 'girar':
      if (mat) { const m = mat; mat = null; poner(doc.objetos.map(o => { if (!sel.has(o.id)) return o; const q = transformar(o, m); return DIBUJO.includes(q.t) && !(q.en && sel.has(q.en)) ? { ...q, en: planoDe(q, doc.objetos) } : q; })); }
      else if (a.tipo === 'mover' && quieto) tocar(a.o, e);
      break;
    case 'vista': if (quieto) { atras.pop(); if (a.sobre) { sel = new Set([a.sobre]); cerrarFicha(); } } break;
    case 'par': if (doc.objetos === a.antes) { atras.pop(); botones(); } break;
  }
  marco = null; menuSel(); pintar();
}
lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
let ultimoToque = { id: '', t: 0 };
function tocar(o, e) {
  const doble = ultimoToque.id === o.id && performance.now() - ultimoToque.t < 420; ultimoToque = { id: o.id, t: performance.now() };
  if (doble) { if (o.t === 'pdf') return verPdf(o); if (['texto', 'nota', 'figura', 'nodo', 'tarjeta', 'flecha'].includes(o.t)) return editar(o); if (o.t === 'ruleta') return editar(o); }
  else if (!e.shiftKey && ['dado', 'moneda', 'ruleta'].includes(o.t)) azar(o);
}
function borrar(x, y) { const r = 9 / cam.z, q = doc.objetos.filter(o => o.t !== 'trazo' || !toca(o, x, y, r)); if (q.length !== doc.objetos.length) poner(q, false); }
function limpiaViva() { $('#grados').hidden = true; cv.setTransform(1, 0, 0, 1, 0, 0); cv.clearRect(0, 0, viva.width, viva.height); }
function mundoViva() { const d = devicePixelRatio || 1; cv.setTransform(d * cam.z, 0, 0, d * cam.z, -cam.x * cam.z * d, -cam.y * cam.z * d); }
let vivaPedida = false;
function pintaViva() {
  if (vivaPedida) return; vivaPedida = true;
  requestAnimationFrame(() => { vivaPedida = false; if (accion?.tipo !== 'tinta') return; limpiaViva(); mundoViva(); pintaTrazo(cv, { p: accion.p, ...estiloTrazo() }); if (accion.recta) verGrados(accion.p); });
}
function animaLaser() {
  const t = performance.now(); laser = laser.filter(l => t - l.t < 1800); if (accion?.tipo !== 'tinta') { limpiaViva(); mundoViva(); for (const l of laser) { cv.globalAlpha = lim(1.8 - (t - l.t) / 1000, 0, 1); pintaTrazo(cv, l.o); } cv.globalAlpha = 1; }
  if (laser.length) requestAnimationFrame(animaLaser);
}
function zoom(k, px = innerWidth / 2, py = innerHeight / 2) { const [x, y] = aMundo(px, py); cam.z = lim(cam.z * k, .05, 8); cam.x = x - px / cam.z; cam.y = y - py / cam.z; menuSel(); pintar(); }
lienzo.addEventListener('wheel', e => {
  e.preventDefault(); terminarTexto(); const [x, y] = punto(e), o = sel.size === 1 && obj([...sel][0]);
  if (o?.t === 'grafica' && toca(o, x, y, 0)) return parche(o.id, { v: escalaVista(o.v, Math.exp(e.deltaY * .0015), o.dim === 3 ? .5 : (x - o.x) / o.w, o.dim === 3 ? .5 : 1 - (y - o.y) / plano(o).h) }, false);
  if (e.ctrlKey) return zoom(Math.exp(-e.deltaY * .004), e.clientX, e.clientY);
  cam.x += (e.shiftKey ? e.deltaY : e.deltaX) / cam.z; cam.y += (e.shiftKey ? 0 : e.deltaY) / cam.z; menuSel(); pintar();
}, { passive: false });
function verTodo() { if (!doc.objetos.length) { cam = { x: -80, y: -110, z: 1 }; return pintar(); } const c = unirCajas(aLaVista(doc.objetos)), z = lim(Math.min((innerWidth - 120) / (c[2] - c[0] + 1), (innerHeight - 220) / (c[3] - c[1] + 1)), .05, 1.5); cam = { z, x: (c[0] + c[2]) / 2 - innerWidth / 2 / z, y: (c[1] + c[3]) / 2 - (innerHeight - 40) / 2 / z }; menuSel(); pintar(); }

// ---------------------------------------------------------------- Editor de texto
let editando = null;
function editar(o, nuevo) {
  terminarTexto(); const t = document.createElement('textarea'); t.id = 'editor'; t.spellcheck = false; t.setAttribute('aria-label', tr`Texto`);
  const campo = o.t === 'tarjeta' && o.vuelta ? 'dorso' : 'texto', libre = o.t === 'texto';
  editando = { id: o.id, o, nuevo, campo, t }; t.value = o.t === 'ruleta' ? o.op.join('\n') : o[campo] || ''; t.className = libre ? '' : 'caja'; document.body.append(t);
  let q = o; if (o.t === 'flecha') { const c = caja(o); q = { x: (c[0] + c[2]) / 2 - 80, y: (c[1] + c[3]) / 2 - 16, w: 160, h: 32 }; }
  const pon = () => { const [x, y] = aPant(q.x, q.y); t.style.left = x + 'px'; t.style.top = y + 'px'; t.style.transform = `scale(${cam.z})`; const m = libre ? medirTexto({ ...o, texto: t.value }) : q; t.style.width = m.w + (libre ? 20 : 0) + 'px'; t.style.height = m.h + 'px'; };
  t.style.font = libre ? `${o.tam}px/1.35 ${LETRA}` : `18px/1.35 ${UI}`; t.style.color = libre ? tinta(o.c) : ''; if (!libre) t.style.background = 'var(--panel)';
  t.oninput = pon; pon(); t.focus(); t.select(); $('#contexto').hidden = true; pintar();
  t.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || (o.t === 'nodo' && !e.shiftKey)))) { e.preventDefault(); terminarTexto(); lienzo.focus(); } if (o.t === 'nodo' && e.key === 'Tab') { e.preventDefault(); terminarTexto(); rama(obj(o.id)); } };
  t.onblur = () => terminarTexto();
}
function terminarTexto() {
  if (!editando) return; const { id, o, nuevo, campo, t } = editando; editando = null; t.onblur = null; const v = t.value; t.remove();
  if (o.t === 'ruleta') { const op = v.split('\n').map(s => s.trim()).filter(Boolean); if (op.length > 1) parche(id, { op }); }
  else if (o.t === 'texto') { if (v.trim()) nuevo ? anadir(medirTexto({ ...o, texto: v })) : v !== o.texto && poner(doc.objetos.map(q => q.id === id ? medirTexto({ ...q, texto: v }) : q)); else if (!nuevo) poner(doc.objetos.filter(q => q.id !== id)); calcularLuego(0); }
  else if (v !== (o[campo] || '')) parche(id, { [campo]: v });
  pintar(); menuSel();
}
function rama(p) {
  const hs = doc.objetos.filter(o => o.padre === p.id), o = { id: nid(), t: 'nodo', padre: p.id, x: p.x + p.w + 70, y: hs.length ? Math.max(...hs.map(h => h.y + h.h)) + 16 : p.y + p.h / 2 - 24, w: 150, h: 48, texto: '', c: p.padre ? p.c : CURVAS[hs.length % 6] };
  anadir(o); sel = new Set([o.id]); menuSel(); setTimeout(() => editar(o));
}

// ---------------------------------------------------------------- Azar
function animar(id, ms, paso, fin) { const t0 = performance.now(); (function f() { const k = lim((performance.now() - t0) / ms, 0, 1); if (!obj(id)) return; doc.objetos = doc.objetos.map(o => o.id === id ? { ...o, ...paso(k) } : o); pintar(); if (k < 1) requestAnimationFrame(f); else { fin?.(); guardarLuego(); } })(); }
function sorteo(n) { const v = new Uint32Array(1), m = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(v); while (v[0] >= m); return v[0] % n; }
function azar(o) {
  if (azar.ya) return; azar.ya = true; const fin = m => () => { azar.ya = false; aviso(m); };
  if (o.t === 'dado') { const v = sorteo(6) + 1, r = o.rot || 0; return animar(o.id, 700, k => ({ v: k < 1 ? sorteo(6) + 1 : v, rot: k < 1 ? r + k * 9 : r }), fin(tr`Salió ${v}`)); }
  if (o.t === 'moneda') { const v = sorteo(2); return animar(o.id, 800, k => ({ v: k < 1 ? Math.floor(k * 12) % 2 : v }), fin(v ? tr`Cara` : tr`Cruz`)); }
  const n = o.op.length, i = sorteo(n), a = 2 * Math.PI / n, a0 = o.ang % (2 * Math.PI), meta = -(i + .5) * a + 2 * Math.PI * 6; animar(o.id, 3200, k => ({ ang: a0 + (meta - a0) * (1 - (1 - k) ** 3) }), fin(o.op[i]));
}
function voltear(ids) { hito(); for (const id of ids) { const v = obj(id).vuelta; animar(id, 380, k => k < 1 ? { gira: k } : { gira: undefined, vuelta: !v }); } }

// ---------------------------------------------------------------- Menú de la selección
function boton(pad, t, h, o = {}) { const b = document.createElement('button'); if (o.ico) { b.className = 'ic'; b.innerHTML = ico(o.ico); b.title = t; b.setAttribute('aria-label', t); } else b.textContent = t; if (o.pulsado !== undefined) b.setAttribute('aria-pressed', o.pulsado); b.onclick = h; pad.append(b); return b; }
function colores(pad, lista, actual, h) { for (const c of lista) { const b = document.createElement('button'); b.className = 'color'; b.style.background = tinta(c); b.setAttribute('aria-label', c === 'auto' ? tr`Color de tinta` : tr`Color ${c}`); b.setAttribute('aria-pressed', c === actual); b.onclick = () => h(c); pad.append(b); } }
function menuSel() {
  const m = $('#contexto'); if (!sel.size || util !== 'sel' || mat || editando || ficha.ejes) { m.hidden = true; return; }
  const os = [...sel].map(obj), o = os[0], uno = os.length === 1; m.innerHTML = ''; m.hidden = false;
  const todos = p => { poner(doc.objetos.map(q => sel.has(q.id) ? { ...q, ...(typeof p === 'function' ? p(q) : p) } : q)); menuSel(); };
  const gs = os.filter(q => q.t === 'grafica'); if (gs.length > 1) boton(m, tr`Fusionar gráficas`, () => fusionar(gs), { ico: 'fundir' }).classList.add('pri');
  if (os.every(q => ['trazo', 'texto', 'figura', 'flecha'].includes(q.t))) colores(m, os.every(q => q.m) ? MARCAS : PLUMAS, o.c, c => todos({ c }));
  if (os.every(q => q.t === 'nota')) colores(m, NOTAS, o.c, c => todos({ c }));
  if (uno && o.t === 'grafica') {
    if (o.ecs[0]?.clase === 'prob') boton(m, tr`Datos`, () => fichaEstad(obj(o.id)), { ico: 'estad' }).classList.add('pri');
    boton(m, tr`Ecuaciones`, () => fichaGrafica(obj(o.id)), { ico: 'ecu' }); if (o.dim === 2) { boton(m, tr`Ejes y escala`, () => fichaEjes(obj(o.id)), { ico: 'ejes' }); boton(m, tr`Igualar ejes`, () => vista(obj(o.id), 'igualar'), { ico: 'igualar' }); boton(m, tr`Centrar origen`, () => vista(obj(o.id), 'origen'), { ico: 'centro' }); }
    if (doc.objetos.some(q => q.t === 'grafica' && q.id !== o.id && q.dim === o.dim)) boton(m, tr`Fusionar con…`, () => { fundiendo = o.id; m.hidden = true; aviso(tr`Toca la otra gráfica`); }, { ico: 'fundir' }).title = tr`Pasar las curvas de otra gráfica a esta`;
    boton(m, tr`Mejor vista`, () => vista(obj(o.id), 'mejor'), { ico: 'encaja' }); boton(m, '−', () => vista(obj(o.id), 'zoom-')).title = tr`Alejar la gráfica`; boton(m, '+', () => vista(obj(o.id), 'zoom+')).title = tr`Acercar la gráfica`;
  }
  if (uno && o.t === 'figura') boton(m, tr`Relleno`, () => todos({ relleno: !o.relleno }), { ico: 'relleno', pulsado: !!o.relleno });
  if (uno && o.t === 'flecha') boton(m, tr`Punta`, () => todos({ lisa: !o.lisa }), { ico: 'flecha', pulsado: !o.lisa });
  if (uno && o.t === 'imagen') boton(m, tr`Recortar`, () => { if (o.rot) return aviso(tr`Quita el giro antes de recortar`); recorte = o.id; m.hidden = true; aviso(tr`Arrastra sobre la parte que quieres conservar`); }, { ico: 'corta' });
  if (uno && o.t === 'pdf') boton(m, tr`Abrir`, () => verPdf(o), { ico: 'abre' });
  if (uno && o.t === 'nodo') boton(m, tr`Añadir rama`, () => rama(o), { ico: 'rama' });
  if (uno && ['dado', 'moneda', 'ruleta'].includes(o.t)) boton(m, o.t === 'ruleta' ? tr`Girar` : tr`Lanzar`, () => azar(obj(o.id)), { ico: 'gira' });
  if (os.every(q => q.t === 'tarjeta')) boton(m, tr`Voltear`, () => voltear([...sel]), { ico: 'voltea' });
  if (uno && ['texto', 'nota', 'figura', 'nodo', 'tarjeta', 'ruleta', 'flecha'].includes(o.t)) boton(m, tr`Editar`, () => editar(obj(o.id)), { ico: 'lapiz' });
  if (!uno) { const g = o.g && os.every(q => q.g === o.g); boton(m, g ? tr`Desagrupar` : tr`Agrupar`, () => { const id = nid(); todos({ g: g ? undefined : id }); }, { ico: g ? 'separa' : 'junta' }); }
  boton(m, tr`Al frente`, () => { const s = new Set(elegidos()); poner([...doc.objetos.filter(q => !s.has(q)), ...s]); }, { ico: 'frente' });
  boton(m, tr`Al fondo`, () => { const s = new Set(elegidos()); poner([...s, ...doc.objetos.filter(q => !s.has(q))]); }, { ico: 'fondo' });
  boton(m, tr`Plantilla`, guardarPlantilla, { ico: 'marcap' }).title = tr`Guardar como plantilla`; boton(m, tr`Exportar`, () => exportar('png', true), { ico: 'exporta' }).title = tr`Exportar la selección a PNG`;
  boton(m, tr`Duplicar`, () => pegarObjetos(elegidos()), { ico: 'dup' }); boton(m, tr`Eliminar`, quitarSel, { ico: 'bas' });
  const c = cajaSel(), [x, y] = aPant((c[0] + c[2]) / 2, c[1]), [, y2] = aPant(0, c[3]), w = m.offsetWidth, h = m.offsetHeight; m.style.left = lim(x - w / 2, 12, innerWidth - w - 12) + 'px'; m.style.top = (y - h - 48 > 54 ? y - h - 48 : lim(y2 + 18, 54, innerHeight - h - 84)) + 'px';
}
// ---------------------------------------------------------------- El nombre de cada icono
const CON_ROTULO = '#paleta [title],#opciones [title],#contexto [title],header [title],#ficha [title]', rotuloIcono = document.createElement('div');
rotuloIcono.id = 'rotulo'; rotuloIcono.hidden = true; rotuloIcono.setAttribute('aria-hidden', 'true'); document.body.append(rotuloIcono);
let conRotulo = null, relojRotulo, largo = false;
function quitaRotulo() { clearTimeout(relojRotulo); if (conRotulo) conRotulo.title ||= conRotulo.dataset.titulo; conRotulo = null; rotuloIcono.hidden = true; }
/** Sale enseguida y también con el lápiz; el del navegador se vacía mientras tanto para que no salgan dos. */
function ponRotulo(b) {
  quitaRotulo(); if (!b.isConnected || !b.title) return;
  conRotulo = b; rotuloIcono.textContent = b.dataset.titulo = b.title; b.title = ''; rotuloIcono.hidden = false;
  const r = b.getBoundingClientRect(), w = rotuloIcono.offsetWidth, h = rotuloIcono.offsetHeight, v = b.closest('#paleta.vertical');
  rotuloIcono.style.left = lim(v ? (r.left < innerWidth / 2 ? r.right + 8 : r.left - w - 8) : r.left + (r.width - w) / 2, 6, innerWidth - w - 6) + 'px'; rotuloIcono.style.top = (v ? r.top + (r.height - h) / 2 : r.bottom + h + 12 < innerHeight ? r.bottom + 6 : r.top - h - 6) + 'px';
}
document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest?.(CON_ROTULO) || null; if (b && b === conRotulo) return; quitaRotulo(); if (b && !e.buttons) relojRotulo = setTimeout(ponRotulo, 200, b); });
// Con el dedo no hay cursor: el nombre sale al mantener pulsado, y soltar no activa el botón.
document.addEventListener('pointerdown', e => { quitaRotulo(); largo = false; const b = e.pointerType === 'touch' && e.target.closest?.(CON_ROTULO); if (b) relojRotulo = setTimeout(() => { ponRotulo(b); largo = true; }, 450); }, true);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { clearTimeout(relojRotulo); if (largo) relojRotulo = setTimeout(quitaRotulo, 1200); }, true);
document.addEventListener('click', e => { if (largo) { largo = false; e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('contextmenu', e => { if (largo || e.pointerType === 'touch' && e.target.closest?.(CON_ROTULO)) e.preventDefault(); });
function quitarSel() { if (!sel.size) return; poner(doc.objetos.filter(o => !sel.has(o.id) && !sel.has(o.en) && !(o.t === 'flecha' && [o.a.id, o.b.id].some(i => sel.has(i))))); sel.clear(); cerrarFicha(); menuSel(); }
function pegarObjetos(os, en) {
  const ids = new Map(os.map(o => [o.id, nid()])), gs = new Map(), c = unirCajas(os.map(caja)), d = en ? [en[0] - (c[0] + c[2]) / 2, en[1] - (c[1] + c[3]) / 2] : [24, 24],
    [dx, dy] = !quimica() || !os.some(o => o.enl) ? d : en ? centroHex(...d) : [ANCHO, 0];
  const punta = e => ({ x: e.x, y: e.y, ...(ids.has(e.id) ? { id: ids.get(e.id) } : {}) });
  const n = os.map(o => { const q = transformar(o.t === 'flecha' ? { ...o, a: punta(o.a), b: punta(o.b) } : o, { cx: 0, cy: 0, dx, dy }); q.id = ids.get(o.id); q.en = ids.get(o.en); if (o.g) { if (!gs.has(o.g)) gs.set(o.g, nid()); q.g = gs.get(o.g); } if (o.padre) q.padre = ids.get(o.padre) || o.padre; if (o.t === 'grafica') q.ecs = o.ecs.map((e, i) => e.manual ? { ...e, ids: [`ec:${q.id}:${i}`] } : { ...e, ids: e.ids.map(k => ids.get(k) || k) }); return q; });
  anadir(...n); elegir('sel'); sel = new Set(n.filter(o => !o.en).map(o => o.id)); menuSel(); pintar();
}

// ---------------------------------------------------------------- Plantillas, archivos y exportación
async function plantillas() { try { return (await pedir('/api/pizarra/plantillas')).lista || []; } catch { return []; } }
async function guardarPlantilla() { const os = elegidos(), n = prompt(tr`Nombre de la plantilla`); if (!n) return; try { const l = await plantillas(); await pedir('/api/pizarra/plantillas', { lista: [...l, { nombre: n.slice(0, 60), os }] }); aviso(tr`Plantilla guardada`); } catch (e) { aviso(tr`No se guardó la plantilla: ` + e.message); } }
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'application/pdf': 'pdf' };
async function subir(fs, en = aMundo(innerWidth / 2, innerHeight / 2)) {
  for (const f of fs) {
    if (!EXT[f.type]) { aviso(tr`Solo se admiten imágenes y PDF`); continue; }
    try {
      const { url } = await pedir('/api/archivo/' + EXT[f.type], f); let o;
      if (f.type === 'application/pdf') { o = { id: nid(), t: 'pdf', url, texto: f.name, x: en[0] - 80, y: en[1] - 50, w: 160, h: 100 }; verPdf(o); }
      else { const i = foto(url); await i.decode(); const k = Math.min(1, 480 / Math.max(i.naturalWidth, i.naturalHeight)), w = i.naturalWidth * k, h = i.naturalHeight * k; o = { id: nid(), t: 'imagen', url, x: en[0] - w / 2, y: en[1] - h / 2, w, h }; }
      anadir(o); elegir('sel'); sel = new Set([o.id]); menuSel(); en = [en[0] + 30, en[1] + 30];
    } catch (e) { aviso(tr`No se pudo añadir ${f.name}: ${e.message}`); }
  }
}
function verPdf(o) { const v = $('#visor'); v.hidden = false; v.innerHTML = `<div class="fila" style="padding:8px 12px"><b class="ex"></b><button class="ic" aria-label="${tr`Cerrar PDF`}">${ico('x')}</button></div><iframe title="PDF"></iframe>`; v.querySelector('b').textContent = o.texto; v.querySelector('iframe').src = o.url; v.querySelector('button').onclick = () => { v.hidden = true; v.innerHTML = ''; }; }
function imagenDe(os, max, margen = 40) {
  const l = document.createElement('canvas'), g = l.getContext('2d'), s = sel, zz = zonas, hh = hoja, vv = visto, cr = conf.resolver, ids = new Set(os.map(o => o.id)), pinta = () => visibleTodo(g, [-1 / 0, -1 / 0, 1 / 0, 1 / 0], os, true);
  hoja = { ...hoja, lineas: hoja.lineas.filter(q => sale(conValor(q)) && q.ids.every(i => ids.has(i.split(':')[0]))) }; const ya = hoja.lineas.map(conValor).map(q => [clave(q) + (q.vivo ? 'vivo' : q.resultado), 0]); visto = new Map(ya);
  // Los botones «Insertar gráfica» son de la pantalla, no del dibujo.
  conf.resolver = { ...cr, graficas: false }; sel = new Set();
  try {
    // La primera pasada, en un lienzo mínimo, dice hasta dónde llegan los resultados.
    l.width = l.height = 1; pinta(); const c = unirCajas([...aLaVista(os), ...zonas.map(z => z.c)]);
    const w = c[2] - c[0] + 2 * margen, h = c[3] - c[1] + 2 * margen, k = Math.min(2, max / Math.max(w, h)); l.width = Math.max(1, w * k); l.height = Math.max(1, h * k);
    g.fillStyle = conf.oscuro ? '#1c1c1e' : '#fff'; g.fillRect(0, 0, l.width, l.height); g.setTransform(k, 0, 0, k, (margen - c[0]) * k, (margen - c[1]) * k); visto = new Map(ya); pinta();
  } finally { conf.resolver = cr; sel = s; zonas = zz; hoja = hh; visto = vv; }
  return l;
}
function exportar(que, soloSel) {
  const os = soloSel ? elegidos() : doc.objetos; if (!os.length) return aviso(tr`No hay nada que exportar`); const l = imagenDe(os, 8000);
  if (que === 'png') return l.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (doc.nombre || tr`pizarra`).replace(/[\\/:*?"<>|]/g, '-') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); });
  const d = document.createElement('div'); d.id = 'impresion'; const i = new Image(); d.append(i); d.hidden = false; d.style.display = 'none'; document.body.append(d); i.onload = () => { print(); d.remove(); }; i.src = l.toDataURL('image/png');
}
addEventListener('paste', e => { if (editando || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const f = [...e.clipboardData.files]; if (f.length) return subir(f); const t = e.clipboardData.getData('text/plain'); const en = aMundo(innerWidth / 2, innerHeight / 2); if (t.startsWith('lmb:')) { try { pegarObjetos(JSON.parse(t.slice(4)), en); } catch { aviso(tr`No se pudo pegar`); } } else if (t.trim()) anadir(medirTexto({ id: nid(), t: 'texto', x: en[0] - 100, y: en[1], tam: 26, texto: t.trim().slice(0, 5000), c: 'auto' })); });
for (const k of ['copy', 'cut']) addEventListener(k, e => { if (editando || /INPUT|TEXTAREA/.test(e.target.tagName) || !sel.size) return; e.preventDefault(); e.clipboardData.setData('text/plain', 'lmb:' + JSON.stringify(elegidos())); if (k === 'cut') quitarSel(); });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); subir([...e.dataTransfer.files], punto(e)); });

// ---------------------------------------------------------------- Documentos: PDF tal cual o LaTeX
const pausa = ms => new Promise(r => setTimeout(r, ms));
/** Un documento va en papel blanco aunque la pizarra esté en oscuro. */
function claro(f) { const o = conf.oscuro; conf.oscuro = false; try { return f(); } finally { conf.oscuro = o; } }
/** Espera a que la pizarra abierta esté leída y con sus gráficas e imágenes cargadas. */
async function lista() {
  clearTimeout(relojCalc); while (calculando) await pausa(50);
  const h = hoja; await calcular(); if (hoja === h) throw Error(tr`No se pudo leer «${doc.nombre}»`);
  for (let i = 0; i < 150; i++) { pintar(); await pausa(80); imagenDe(doc.objetos, 200); if (!pidiendo.size && [...fotos.values()].every(f => f.complete)) return; }
}
/** Pasa por cada pizarra elegida y al final deja abierta la que estaba, con su historial. */
async function recoger(ids, hacer, paso) {
  const a = { doc, atras, adelante, cam }, p0 = doc.pagina || 0, r = [];
  try {
    for (const [i, id] of ids.entries()) {
      paso(i);
      if (id !== doc.id) { if (doc.id === a.doc.id) { if (!await guardar()) throw Error(tr`No se pudo guardar la pizarra abierta`); a.doc = doc; } estrenar({ ...await pedir('/api/pizarra/' + id), id }); }
      for (let p = 0; p < numPaginas(); p++) { irPagina(p); if (!doc.objetos.length) continue; await lista(); r.push(await hacer(r.length)); }
      // Leerla no es cambiarla: las demás pizarras no se vuelven a guardar.
      if (id === a.doc.id) irPagina(p0); else { clearTimeout(relojG); sucio = false; }
    }
  } finally { if (doc.id !== a.doc.id) { clearTimeout(relojG); sucio = false; estrenar(a.doc); ({ atras, adelante, cam } = a); botones(); } else irPagina(p0); pintar(); }
  if (!r.length) throw Error(tr`Las pizarras elegidas están vacías`); return r;
}
/** Una página con la pizarra entera, sin pérdida: así el trazo queda nítido al ampliar. */
async function pagina() {
  const l = claro(() => imagenDe(doc.objetos, 4000)), p = l.getContext('2d').getImageData(0, 0, l.width, l.height).data, rgb = new Uint8Array(l.width * l.height * 3);
  for (let i = 0, j = 0; i < p.length; i += 4) { rgb[j++] = p[i]; rgb[j++] = p[i + 1]; rgb[j++] = p[i + 2]; }
  return { w: l.width, h: l.height, d: new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()) };
}
function hacerPdf(ps) {
  const partes = [], pos = []; let n = 0; const pon = x => { const b = typeof x === 'string' ? new TextEncoder().encode(x) : x; partes.push(b); n += b.length; }, ob = (t, d) => { pos.push(n); pon(`${pos.length} 0 obj\n${t}\n`); if (d) { pon('stream\n'); pon(d); pon('\nendstream\n'); } pon('endobj\n'); };
  pon('%PDF-1.4\n'); ob('<</Type/Catalog/Pages 2 0 R>>'); ob(`<</Type/Pages/Count ${ps.length}/Kids[${ps.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  ps.forEach((p, i) => {
    // El lado largo mide lo que un A4.
    const k = 842 / Math.max(p.w, p.h), w = (p.w * k).toFixed(2), h = (p.h * k).toFixed(2), b = 3 + i * 3, c = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    ob(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${b + 2} 0 R>>>>/Contents ${b + 1} 0 R>>`); ob(`<</Length ${c.length}>>`, c);
    ob(`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode/Length ${p.d.length}>>`, p.d);
  });
  const x = n; pon(`xref\n0 ${pos.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${pos.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' });
}
const aUrl = b => new Promise((s, n) => { const f = new FileReader(); f.onload = () => s(f.result); f.onerror = () => n(f.error); f.readAsDataURL(b); });
/** Un punto que dejó el lápiz al apoyarse no es un dibujo. */
const roce = o => { const c = caja(o); return Math.max(c[2] - c[0], c[3] - c[1]) < 12; };
/** «(e-1)/2» y «√(3)/2» como «((a)/(b))», que en LaTeX es una fracción. */
const TROZO = '(?:[\\d\\p{L}^_·]|√?\\((?:[^()]|\\([^()]*\\))*\\))+', QUEBRADO = new RegExp(`(${TROZO})/(${TROZO})`, 'gu'), sinPar = t => /^\((?:[^()]|\([^()]*\))*\)$/.test(t) ? t.slice(1, -1) : t;
const enQuebrados = t => t.replace(QUEBRADO, (q, a, b) => `((${sinPar(a)})/(${sinPar(b)}))`);
/** Lo que hay en la pizarra abierta, en orden de lectura, para pasarlo a LaTeX. */
function paraLatex(n) {
  const foto = (os, max, m) => claro(() => imagenDe(os, max, m)).toDataURL('image/png'), enPlano = o => !!(o.en && obj(o.en)), v = [], usados = new Set(), graficas = []; let dibujo = false;
  for (const q of hoja.lineas) {
    if (q.ids[0].startsWith('ec:')) continue; const l = conValor(q), os = l.ids.map(i => obj(i.split(':')[0])).filter(Boolean); for (const o of os) usados.add(o.id);
    // Lo dibujado en un plano ya sale en la imagen del plano.
    if (os.length && os.every(enPlano)) continue;
    // Lo que no se entiende o se leyó con dudas va como se escribió.
    v.push([l.caja[1], (l.tipo === 'error' || l.tipo === 'duda' || l.dudoso) && l.letra ? { letra: true, imagen: foto(os, 1400, 10) } : { f: l.texto, vertical: !!l.vertical, ec: l.clase === 'ec', r: sale(l) ? l.exacta || l.algebra ? enQuebrados(l.resultado) : l.resultado : null }, l.ids]);
  }
  const mete = (y, x) => { const i = v.findIndex(q => q[0] > y); v.splice(i < 0 ? v.length : i, 0, [y, x]); };
  for (const o of doc.objetos) {
    if (enPlano(o)) continue;
    if (o.t === 'texto') o.texto.split('\n').forEach((t, i) => { if (t.trim() && !hoja.lineas.some(l => l.ids.includes(o.id + ':' + i))) mete(o.y + i * linTexto(o.tam), { nota: t }); });
    else if (o.t === 'nota' || o.t === 'tarjeta') { const t = [o.texto, o.dorso].filter(Boolean).join('\n'); if (t) mete(o.y, { nota: t }); }
    else if (o.t === 'grafica') graficas.push(o);
    else if (o.t === 'imagen') mete(o.y, { imagen: foto([o], 1600, 2) });
    else if (!usados.has(o.id) && !(o.t === 'trazo' && (o.m || roce(o)))) dibujo = true;
  }
  // Cada gráfica va justo detrás de la última de sus ecuaciones.
  for (const o of graficas) { const x = { grafica: true, imagen: foto(doc.objetos.filter(q => q === o || q.en === o.id), 1600, 2) }, i = v.findLastIndex(q => q[2]?.some(k => o.ecs.some(e => e.ids.includes(k)))); if (i < 0) mete(o.y, x); else v.splice(i + 1, 0, [v[i][0], x]); }
  const f = /^(\d{4})-(\d\d)-(\d\d)-h/.exec(doc.nombre);
  return { nombre: (f ? `Pizarra del ${f[3]}/${f[2]}/${f[1]}` : /^Pizarra sin título/.test(doc.nombre) || !doc.nombre ? `Pizarra ${n + 1}` : doc.nombre) + (numPaginas() > 1 ? ` · página ${doc.pagina + 1}` : ''), items: v.map(q => q[1]), dibujo, imagen: foto(doc.objetos, 2000) };
}
const IAS = { claude: 'Claude', gemini: 'Gemini', chatgpt: 'ChatGPT' };
if (!IAS[conf.ia]) conf.ia = conf.ia === true ? 'claude' : '';
async function panelDocumento() {
  if (!await guardar()) return; let l; try { l = await pedir('/api/pizarras'); } catch (e) { return aviso(e.message); }
  if (!l.length) return aviso(tr`Todavía no hay pizarras guardadas`); l.sort((a, b) => a.id < b.id ? 1 : -1);
  $('#docu')?.remove(); const d = document.createElement('dialog'); d.id = 'docu'; d.setAttribute('aria-label', tr`Guardar en PDF, imagen o LaTeX`); d.setAttribute('closedby', 'none'); let ocupado = false;
  d.innerHTML = `<div class="fila"><h2 class="ex">${tr`Guardar en PDF, imagen o LaTeX`}</h2><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><label>${tr`Título`}<input type="text" class="titulo" maxlength="80" placeholder="${tr`Temas para el segundo parcial`}"></label><div class="lista" role="group" aria-label="${tr`Pizarras que se incluyen`}"></div><div class="ia"></div><p class="pista" role="status"></p><div class="fila hacer"></div>`;
  const $d = s => d.querySelector(s), di = t => $d('.pista').textContent = t;
  for (const q of l) {
    const f = document.createElement('label'), c = document.createElement('input'), m = document.createElement(q.mini?.startsWith('data:image/') ? 'img' : 'i'), s = document.createElement('span'), e = document.createElement('small'); f.className = 'pz'; c.type = 'checkbox'; c.value = q.id; c.checked = q.id === doc.id; if (q.mini && m.tagName === 'IMG') { m.src = q.mini; m.alt = ''; }
    s.textContent = q.nombre; e.textContent = [q.carpeta, new Date(q.fecha).toLocaleString(IDIOMA, { dateStyle: 'medium', timeStyle: 'short' }), q.paginas > 1 && tr`${q.paginas} páginas`].filter(Boolean).join(' · '); s.append(e); f.append(c, m, s); $d('.lista').append(f);
  }
  const cierra = () => { if (!ocupado) d.close(); }; $d('.cerrar').onclick = cierra; d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); cierra(); } }; d.oncancel = e => { if (ocupado) e.preventDefault(); };
  const botonesD = () => { const h = $d('.hacer'); h.innerHTML = ''; for (const [t, que] of [[tr`PDF tal como está escrito`, 'pdf'], [tr`Imágenes`, 'imagenes'], [tr`Documento LaTeX`, 'latex']]) boton(h, t, () => crear(que)).className = que === 'latex' ? 'pri' : 'sec'; };
  // Qué IA ordena el LaTeX por temas; cada una con su programa oficial y la cuenta del usuario.
  let elegida = '', conectadas = {};
  async function ia() {
    const p = $d('.ia'); p.textContent = tr`Buscando la IA…`; try { conectadas = await pedir('/api/ia'); } catch { conectadas = {}; }
    const g = document.createElement('div'), e = document.createElement('div'); g.className = 'fila cual'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', tr`IA que ordena el LaTeX por temas`);
    const pinta = () => {
      g.innerHTML = ''; e.innerHTML = ''; for (const [k, n] of [['', tr`Sin IA`], ...Object.entries(IAS)]) boton(g, n, () => { conf.ia = k; guardaConf(); pinta(); }, { pulsado: conf.ia === k });
      const n = IAS[conf.ia], r = conectadas[conf.ia]; elegida = r?.sesion ? conf.ia : ''; if (!n) return e.append(tr`El LaTeX sale pizarra por pizarra, sin enviar nada fuera de este equipo.`);
      if (elegida) return e.append(tr`Conectado. ${n} recibe las pizarras elegidas, junta los temas y gasta de tu plan.`);
      e.append(r?.hay ? tr`Entra una vez en tu cuenta de ${n}. ` : tr`Falta el programa oficial de ${n}${conf.ia === 'gemini' ? tr` (Antigravity, de Google)` : conf.ia === 'chatgpt' ? tr` (Codex, de OpenAI)` : tr` (Claude Code, de Anthropic)`}. Se instala y luego entras en tu cuenta. `);
      boton(e, r?.hay ? tr`Conectar con ${n}` : tr`Instalar y conectar con ${n}`, () => conecta(conf.ia)).className = 'sec';
    };
    const conecta = async k => {
      try { await pedir('/api/ia', { ia: k }); e.textContent = tr`Sigue los pasos en la ventana que se abrió…`; for (let i = 0; i < 120 && d.open && conf.ia === k; i++) { await pausa(5000); conectadas = await pedir('/api/ia'); if (conectadas[k]?.sesion) break; } if (d.open && conf.ia === k) pinta(); } catch (x) { di(x.message); }
    };
    pinta(); p.replaceChildren(tr`Ordenar el LaTeX por temas con:`, g, e);
  }
  async function crear(que) {
    const latex = que === 'latex';
    const ids = [...d.querySelectorAll('.lista input:checked')].map(c => c.value).sort(); if (!ids.length) return di(tr`Marca al menos una pizarra.`);
    const titulo = $d('.titulo').value.trim() || (ids.length === 1 ? l.find(q => q.id === ids[0]).nombre : 'Pizarras ' + fechaHora().slice(0, 10)), conIa = latex ? elegida : ''; ocupado = true; d.inert = true;
    try {
      const paso = i => di(tr`Preparando la pizarra ${i + 1} de ${ids.length}…`), datos = latex ? { titulo, ia: conIa, pizarras: await recoger(ids, paraLatex, paso) } : que === 'pdf' ? { titulo, pdf: await aUrl(hacerPdf(await recoger(ids, pagina, paso))) } : { titulo, imagenes: await recoger(ids, () => claro(() => imagenDe(doc.objetos, 3000)).toDataURL('image/png'), paso) };
      // Desde aquí ya se puede seguir escribiendo mientras se termina.
      ocupado = false; d.inert = false; $d('.hacer').innerHTML = ''; di(conIa ? tr`${IAS[conIa]} está ordenando el documento. Puede tardar unos minutos; puedes cerrar esto y seguir escribiendo.` : latex ? tr`Creando el documento…` : tr`Guardando…`);
      const r = await pedir('/api/documento', datos), h = $d('.hacer'); di(r.mensaje || tr`Guardado en documentos/${r.carpeta}. ` + (r.aviso || '').split(/(?<=IA\.) /).map(deMotor).join(' ')); if (r.mensaje) return;
      const abre = que => pedir('/api/documento/abrir', { carpeta: r.carpeta, que }).catch(e => di(e.message)); boton(h, tr`Abrir carpeta`, () => abre('carpeta')).className = 'sec'; if (r.pdf) boton(h, tr`Abrir PDF`, () => abre('pdf')).className = 'pri';
    } catch (e) { di(e.message); botonesD(); } finally { ocupado = false; d.inert = false; }
    if (!d.open && d.isConnected) d.showModal();
  }
  botonesD(); document.body.append(d); $('#lateral').hidden = $('#ajustes').hidden = true; d.showModal(); $d('.lista :checked')?.scrollIntoView({ block: 'center' }); if (!WEB) ia();
}

// ---------------------------------------------------------------- Pizarras guardadas
let relojG, sucio = false;
function guardarLuego() { sucio = true; $('#estado').textContent = tr`Guardando…`; clearTimeout(relojG); relojG = setTimeout(guardar, 900); }
function datos(mini = true) { if (mini) hacerMini(); return { ...doc, fecha: Date.now(), mini: miniDe(0) }; }
async function guardar() {
  clearTimeout(relojG); if (!sucio) return true; sucio = false;
  try { await pedir('/api/pizarra/' + doc.id, datos()); if (!sucio) $('#estado').textContent = tr`Guardado`; globalThis.alGuardar?.(); const m = $('#paginas [aria-current] i'); if (m) m.style.backgroundImage = miniDe(doc.pagina || 0) && `url(${miniDe(doc.pagina || 0)})`; $('#aviso').dataset.g && ($('#aviso').hidden = true, delete $('#aviso').dataset.g); return true; }
  catch { sucio = true; $('#estado').textContent = tr`Sin guardar`; aviso(WEB ? tr`El navegador no deja guardar. No cierres esta pestaña: conserva tus cambios.` : tr`No se puede guardar. Abre otra vez Local Math Board; esta ventana conserva tus cambios.`, true); $('#aviso').dataset.g = 1; relojG = setTimeout(guardar, 5000); return false; }
}
// El aviso de cierre de Edge solo admite 64 kB; si hay más sin guardar, se guarda y se pide confirmar el cierre.
addEventListener('beforeunload', e => { if (sucio && JSON.stringify(datos(false)).length > 6e4) { guardar(); e.preventDefault(); } });
addEventListener('pagehide', () => { if (sucio) WEB ? puente.rescate(doc.id, datos(false)) : navigator.sendBeacon('/api/pizarra/' + doc.id, JSON.stringify(datos(false))); });
function estrenar(d) { doc = { correcciones: {}, objetos: [], carpeta: '', ...d }; if (doc.paginas) doc.pagina = lim(doc.pagina | 0, 0, doc.paginas.length - 1); doc.objetos = anclar(doc.objetos); vez++; atras = []; adelante = []; sel.clear(); hoja = { lineas: [], altura: 40 }; visto.clear(); cerrarFicha(); menuSel(); $('#nombre').value = doc.nombre; localStorage.ultima = doc.id; document.title = doc.nombre + ' · Local Math Board'; botones(); $('#estado').textContent = ''; tira(); verTodo(); calcularLuego(0); }
async function abrirPizarra(id) { if (!await guardar()) return; try { estrenar({ ...await pedir('/api/pizarra/' + id), id }); $('#lateral').hidden = true; } catch (e) { aviso(tr`No se pudo abrir: ` + e.message); } }
/** «2026-12-23-h14m55s33», el nombre de una pizarra hasta que se le ponga otro. */
const fechaHora = (d = new Date(), n = v => String(v).padStart(2, '0')) => `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}-h${n(d.getHours())}m${n(d.getMinutes())}s${n(d.getSeconds())}`;
async function nueva(carpeta = '', lado) { if (!await guardar()) return; estrenar({ id: nid(), nombre: fechaHora(), carpeta }); if (lado === 'local') globalThis.alNuevaLocal?.(doc.id); $('#lateral').hidden = true; }
/** Las carpetas son el nombre que lleva cada pizarra; esta lista recuerda además las que están vacías. */
async function carpetasGuardadas() { try { return (await pedir('/api/pizarra/carpetas')).lista || []; } catch { return []; } }
async function aCarpeta(ids, c) {
  for (const id of ids) {
    if (id === doc.id) { doc.carpeta = c; sucio = true; if (!await guardar()) throw Error(tr`no se pudo guardar la pizarra abierta`); }
    else await pedir('/api/pizarra/' + id, { ...await pedir('/api/pizarra/' + id), carpeta: c });
  }
}
/** El panel «Mis pizarras», abierto en una carpeta ('' = la vista general). Con cuenta tiene dos lados: 'local' y 'nube'. */
async function lateral(donde = doc.carpeta || '', lado) {
  const p = $('#lateral'); await guardar(); let l, cs; try { l = await pedir('/api/pizarras'); cs = await carpetasGuardadas(); } catch (e) { return aviso(e.message); }
  const todas = l.sort((a, b) => b.fecha - a.fecha), ladoDe = await globalThis.ladosCuenta?.();
  if (ladoDe) {
    lado ||= ladoDe(doc.id); const otras = l.filter(q => ladoDe(q.id) !== lado); l = l.filter(q => ladoDe(q.id) === lado);
    // Una carpeta que solo usa el otro lado no aparece en este.
    cs = cs.filter(c => l.some(q => q.carpeta === c) || !otras.some(q => q.carpeta === c));
  }
  lateral.otra = () => lateral(donde, lado);
  cs = [...new Set([...cs, ...l.map(q => q.carpeta).filter(Boolean)])].sort((a, b) => a.localeCompare(b, IDIOMA, { numeric: true })); if (!cs.includes(donde)) donde = '';
  p.hidden = false; p.innerHTML = `<div class="fila"><h2>${tr`Mis pizarras`}</h2><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><button class="pri nueva"></button><button class="sec docu">${tr`Guardar en PDF, imagen o LaTeX`}</button><input type="text" placeholder="${tr`Buscar en todas`}" aria-label="${tr`Buscar pizarras`}"><div class="lista"></div><button class="sec quitar">${WEB ? tr`Eliminar esta pizarra` : tr`Mover esta pizarra a la papelera`}</button>`;
  p.querySelector('.cerrar').onclick = () => p.hidden = true; p.querySelector('.docu').onclick = panelDocumento;
  const n = p.querySelector('.nueva'); n.textContent = donde ? tr`Nueva pizarra en esta carpeta` : tr`Nueva pizarra`; n.onclick = () => nueva(donde, lado);
  const hacer = async (f, ver = donde) => { try { await f(); } catch (e) { aviso(tr`No se pudo completar: ` + e.message); } lateral(ver, lado); };
  /** Pide un nombre libre; '' si se cancela o ya existe. */
  const pideNombre = (t, v = '') => { const c = (prompt(t, v) || '').trim().slice(0, 40); if (!c || c === v) return ''; if (cs.some(x => x !== v && x.toLowerCase() === c.toLowerCase())) { aviso(tr`Ya hay una carpeta con ese nombre`); return ''; } return c; };
  const guardaCs = async lista => { await pedir('/api/pizarra/carpetas', { lista }); globalThis.alGuardar?.(); }, cuantas = k => k === 1 ? tr`1 pizarra` : tr`${k} pizarras`;
  const fila = (d, q, conCarpeta) => {
    const f = document.createElement('div'), b = document.createElement('button'), m = document.createElement(q.mini?.startsWith('data:image/') ? 'img' : 'i'), s = document.createElement('span'), e = document.createElement('small'); f.className = 'fz'; b.className = 'pz' + (q.id === doc.id ? ' activa' : ''); if (m.tagName === 'IMG') { m.src = q.mini; m.alt = ''; }
    s.textContent = q.nombre; e.textContent = [conCarpeta && ladoDe && (ladoDe(q.id) === 'nube' ? tr`En la nube` : tr`Local`), conCarpeta && q.carpeta, new Date(q.fecha).toLocaleString(IDIOMA, { dateStyle: 'medium', timeStyle: 'short' }), q.paginas > 1 && tr`${q.paginas} páginas`].filter(Boolean).join(' · '); s.append(e); b.append(m, s); b.onclick = () => abrirPizarra(q.id); f.append(b);
    boton(f, tr`Mover «${q.nombre}» a una carpeta`, () => {
      const ya = f.querySelector('select'); if (ya) return ya.remove(); const k = document.createElement('select'), op = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; k.append(o); }; k.setAttribute('aria-label', tr`Carpeta de ${q.nombre}`);
      op('', tr`Sin carpeta`); for (const c of cs) op('=' + c, c); op('+', tr`Nueva carpeta…`); k.value = q.carpeta ? '=' + q.carpeta : ''; f.append(k); k.focus();
      k.onchange = () => { let c = k.value.slice(1); if (k.value === '+' && !(c = pideNombre(tr`Nombre de la carpeta`))) return k.remove(); hacer(async () => { if (k.value === '+') await guardaCs([...cs, c]); await aCarpeta([q.id], c); }); };
    }, { ico: 'carp' }); if (ladoDe?.(q.id) === 'local' && ladoDe.dentro) boton(f, tr`Pasar «${q.nombre}» a la nube`, () => hacer(() => pasarANube([q.id])), { ico: 'nube' }); d.append(f);
  };
  const pinta = busca => {
    const d = p.querySelector('.lista'); d.innerHTML = ''; const titulo = t => { const f = document.createElement('div'), h = document.createElement('h3'); f.className = 'fila'; h.className = 'ex'; h.textContent = t; f.append(h); d.append(f); return f; };
    if (busca) { const v = todas.filter(q => (q.nombre || '').toLowerCase().includes(busca.toLowerCase())); for (const q of v) fila(d, q, true); if (!v.length) d.textContent = tr`Ninguna pizarra con ese nombre.`; return; }
    const aqui = l.filter(q => (q.carpeta || '') === donde);
    if (ladoDe) {
      const g = document.createElement('div'); g.className = 'lados'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', tr`Dónde están las pizarras`); d.append(g);
      for (const [v, t] of [['local', tr`Local`], ['nube', tr`En la nube`]]) boton(g, `${t} (${todas.filter(q => ladoDe(q.id) === v).length})`, () => lateral('', v), { pulsado: v === lado });
      const e = document.createElement('p'); e.className = 'pista'; e.textContent = lado === 'nube' ? tr`Se sincronizan en todos tus equipos. Aquí queda una copia para trabajar sin internet.` : (WEB ? tr`Solo están en este navegador.` : tr`Solo están en este equipo.`) + (ladoDe.dentro ? '' : tr` Entra con Google para poder pasarlas a la nube.`); d.append(e);
      if (lado === 'local' && ladoDe.dentro && l.length) boton(d, tr`Fusionar con la nube`, () => { if (confirm(l.length === 1 ? tr`¿Pasar a la nube tu pizarra local? Se juntan con las que ya tienes allí y no se borra ninguna.` : tr`¿Pasar a la nube tus ${l.length} pizarras locales? Se juntan con las que ya tienes allí y no se borra ninguna.`)) hacer(() => pasarANube(l.map(q => q.id))); }).className = 'sec';
    }
    if (donde) {
      const f = document.createElement('div'), t = document.createElement('b'); f.className = 'fila'; d.append(f); boton(f, tr`Volver a todas las carpetas`, () => lateral('', lado), { ico: 'izq' }); t.className = 'ex'; t.textContent = donde; f.append(t);
      boton(f, tr`Cambiar el nombre de la carpeta`, () => { const c = pideNombre(tr`Nombre de la carpeta`, donde); if (c) hacer(async () => { await guardaCs([...cs, c]); await aCarpeta(aqui.map(q => q.id), c); await guardaCs([...cs.filter(x => x !== donde), c]); }, c); }, { ico: 'lapiz' });
      boton(f, tr`Quitar la carpeta`, () => { if (!aqui.length || confirm(tr`¿Quitar la carpeta «${donde}»? No se borra nada: lo que hay dentro (${cuantas(aqui.length)}) queda en «Sin carpeta».`)) hacer(async () => { await aCarpeta(aqui.map(q => q.id), ''); await guardaCs(cs.filter(x => x !== donde)); }, ''); }, { ico: 'bas' });
    } else {
      boton(titulo(tr`Carpetas`), tr`Nueva carpeta`, () => { const c = pideNombre(tr`Nombre de la carpeta`); if (c) hacer(() => guardaCs([...cs, c]), c); }).className = 'sec';
      for (const c of cs) { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'), e = document.createElement('small'); b.className = 'pz carp'; i.innerHTML = ico('carp'); s.textContent = c; e.textContent = cuantas(l.filter(q => q.carpeta === c).length); s.append(e); b.append(i, s); b.onclick = () => lateral(c, lado); d.append(b); }
      if (cs.length) titulo(tr`Sin carpeta`);
    }
    for (const q of aqui) fila(d, q);
    if (!aqui.length) { const v = document.createElement('p'); v.className = 'pista'; v.textContent = donde ? tr`Esta carpeta está vacía.` : cs.length ? tr`Todas tus pizarras están en carpetas.` : lado === 'nube' ? tr`Todavía no hay pizarras en la nube.` : lado ? tr`No hay pizarras locales.` : tr`Todavía no hay pizarras guardadas.`; d.append(v); }
  };
  globalThis.panelCuenta?.(p); pinta(''); p.querySelector('input').oninput = e => pinta(e.target.value.trim());
  p.querySelector('.quitar').onclick = async () => { const con = numPaginas() > 1 ? tr`, con sus ${numPaginas()} páginas` : ''; if (!confirm((WEB ? tr`¿Eliminar «${doc.nombre}»${con}? No se puede recuperar.` : tr`¿Mover «${doc.nombre}» a la papelera${con}? Quedará en la carpeta notas/papelera.`) + (ladoDe?.(doc.id) === 'nube' ? tr` También se quitará de la nube y de tus otros equipos.` : ''))) return; try { sucio = true; if (!await guardar()) return; await pedir('/api/pizarra/' + doc.id, undefined, 'DELETE'); globalThis.alBorrar?.(doc.id); sucio = false; const r = [...l, ...todas].find(q => q.id !== doc.id); r ? await abrirPizarra(r.id) : await nueva(); } catch (e) { aviso(tr`No se pudo mover: ` + e.message); } };
}

// ---------------------------------------------------------------- Páginas
// La página abierta vive en `doc` (objetos, correcciones, aceptadas, formas, omitidas) y las demás en `doc.paginas`, donde el hueco
// de la abierta solo guarda su miniatura. Una pizarra de una sola página no lleva esa lista, como antes.
const DE_PAGINA = ['objetos', 'correcciones', 'aceptadas', 'formas', 'omitidas'];
/** Vista e historial de cada página ya visitada, para volver a ella tal como se dejó. */
const vistas = new WeakMap();
/** Cambia al pasar de página o de pizarra: una lectura pedida antes ya no vale. */
let vez = 0;
const numPaginas = () => doc.paginas?.length || 1;
const miniDe = i => (doc.paginas ? doc.paginas[i].mini : doc.mini) || '';
function hacerMini() { let m = ''; try { if (doc.objetos.length) m = imagenDe(doc.objetos, 220).toDataURL('image/jpeg', .6); } catch { } if (doc.paginas) doc.paginas[doc.pagina].mini = m; else doc.mini = m; }
function dejarPagina() {
  doc.paginas ||= [{}]; doc.pagina ||= 0; hacerMini(); const s = doc.paginas[doc.pagina]; for (const k of DE_PAGINA) s[k] = doc[k]; vistas.set(s, { atras, adelante, cam, hoja, visto });
}
function tomarPagina(i) {
  const s = doc.paginas[i], v = vistas.get(s); doc.pagina = i; doc.objetos = anclar(s.objetos || []); doc.correcciones = s.correcciones || {}; doc.aceptadas = s.aceptadas; doc.formas = s.formas; doc.omitidas = s.omitidas; for (const k of DE_PAGINA) delete s[k];
  ({ atras, adelante, hoja, visto } = v || { atras: [], adelante: [], hoja: { lineas: [], altura: 40 }, visto: new Map() }); if (v) cam = v.cam; else verTodo();
  vez++; sel.clear(); recorte = fundiendo = null; laser = []; cerrarFicha(); menuSel(); botones(); tira(); pintar(); calcularLuego(0);
}
function irPagina(i) { if (i < 0 || i >= numPaginas() || i === (doc.pagina || 0)) return; dejarPagina(); tomarPagina(i); }
/** Pone una página detrás de la abierta: vacía o copia de ella. */
function nuevaPagina(copia) { dejarPagina(); const s = doc.paginas[doc.pagina]; doc.paginas.splice(doc.pagina + 1, 0, copia ? { ...s, correcciones: { ...s.correcciones } } : {}); tomarPagina(doc.pagina + 1); guardarLuego(); }
function moverPagina(d) { const i = doc.pagina || 0, j = i + d; if (j < 0 || j >= numPaginas()) return; dejarPagina(); const [s] = doc.paginas.splice(i, 1); doc.paginas.splice(j, 0, s); tomarPagina(j); guardarLuego(); }
async function quitarPagina() {
  if (numPaginas() < 2) return; const s = doc.paginas[doc.pagina], id = nid(), nombre = tr`${doc.nombre} · página ${doc.pagina + 1}`;
  if (doc.objetos.length) {
    if (!confirm(tr`¿Eliminar la página ${doc.pagina + 1}? Quedará una copia en la carpeta notas/papelera.`)) return;
    try { hacerMini(); await pedir('/api/pizarra/' + id, { id, nombre, carpeta: '', objetos: doc.objetos, correcciones: doc.correcciones, aceptadas: doc.aceptadas, formas: doc.formas, omitidas: doc.omitidas, fecha: Date.now(), mini: s.mini }); await pedir('/api/pizarra/' + id, undefined, 'DELETE'); } catch (e) { return aviso(tr`No se pudo eliminar la página: ` + e.message); }
  }
  const i = doc.pagina; if (doc.paginas?.[i] !== s || doc.paginas.length < 2) return; doc.paginas.splice(i, 1); tomarPagina(Math.min(i, doc.paginas.length - 1)); guardarLuego();
}
const pasar = f => { if (!accion) f(); };
/** El contador de la cabecera y, si está abierta, la tira de miniaturas. */
function tira() {
  const n = numPaginas(), a = doc.pagina || 0, p = $('#paginas'); $('#b-pag').textContent = `${a + 1}/${n}`; $('#b-pag').setAttribute('aria-expanded', !!conf.paginas); $('#b-ant').disabled = !a; $('#b-sig').disabled = a === n - 1;
  p.hidden = !conf.paginas; if (p.hidden) return; const y = p.scrollTop; p.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const b = document.createElement('button'), m = document.createElement('i'); b.className = 'pag'; m.style.backgroundImage = /^data:image\/[\w+;=,/]+$/.test(miniDe(i)) ? `url(${miniDe(i)})` : ''; b.setAttribute('aria-label', tr`Página ${i + 1}`); if (i === a) b.setAttribute('aria-current', 'page'); b.append(m, i + 1); b.onclick = () => pasar(() => irPagina(i)); p.append(b);
    if (i === a) { const f = document.createElement('div'); f.className = 'fila'; p.append(f); boton(f, tr`Subir la página`, () => moverPagina(-1), { ico: 'sub' }).disabled = !i; boton(f, tr`Bajar la página`, () => moverPagina(1), { ico: 'baj' }).disabled = i === n - 1; boton(f, tr`Duplicar la página`, () => nuevaPagina(true), { ico: 'dup' }); boton(f, tr`Eliminar la página`, quitarPagina, { ico: 'bas' }).disabled = n < 2; }
  }
  boton(p, tr`Añadir página`, () => nuevaPagina()).className = 'sec'; p.scrollTop = y; p.querySelector('[aria-current]').scrollIntoView({ block: 'nearest' });
}

// ---------------------------------------------------------------- Modo química
// Sobre el papel hexagonal, los trazos se acomodan a los lados de los hexágonos. Cada lado es un enlace, un trazo recto marcado con `enl`.
// shortcut: solo hay enlaces a 120°, los del papel; el ciclopentano o el ciclobutano se quedan como se dibujan. Harían falta otras plantillas.
/** El lado del hexágono con el modo puesto: el doble que el del papel, para que el dibujo sea mayor que la letra y siga cayendo sobre él sin el modo. */
const LADO = 56, ANCHO = LADO * Math.sqrt(3);
const quimica = () => !!conf.quimica && conf.fondo === 'hexagonos';
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** El centro del hexágono en el que cae (x, y). */
function centroHex(x, y) {
  const j = Math.round(y / LADO / 1.5);
  return [j - 1, j, j + 1].map(j => [(Math.round(x / ANCHO - (j & 1) / 2) + (j & 1) / 2) * ANCHO, j * 1.5 * LADO]).reduce((a, b) => dist(b, [x, y]) < dist(a, [x, y]) ? b : a);
}
const verticesHex = c => [0, 1, 2, 3, 4, 5].map(k => [c[0] + LADO * Math.sin(k * Math.PI / 3), c[1] - LADO * Math.cos(k * Math.PI / 3)]);
/** Los tres vértices unidos a `v` por un lado. */
function vecinosHex(v) { const s = dist(centroHex(v[0], v[1] + LADO), [v[0], v[1] + LADO]) < 1 ? 1 : -1; return [[0, -LADO], [ANCHO / 2, LADO / 2], [-ANCHO / 2, LADO / 2]].map(d => [v[0] + s * d[0], v[1] + s * d[1]]); }
/** Si ya hay un enlace de `a` a `b`, apartado `d` hacia su derecha. */
function hayEnlace(a, b, d = 0) {
  const l = dist(a, b), nx = -(b[1] - a[1]) / l * d, ny = (b[0] - a[0]) / l * d;
  return [.4, .5, .6].every(k => doc.objetos.some(o => o.enl && toca(o, a[0] + (b[0] - a[0]) * k + nx, a[1] + (b[1] - a[1]) * k + ny, 1)));
}
const anilloHex = c => verticesHex(c).map((v, i, t) => [v, t[(i + 1) % 6]]);
const conEnlace = v => vecinosHex(v).some(w => hayEnlace(v, w));
/** Las esquinas del trazo: sus extremos y donde dobla de verdad, sin los ganchos de las puntas. */
function esquinasDe(q) {
  const parte = (i, j) => { let m = 0, z = LADO * .18; for (let k = i + 1; k < j; k++) { const d = distSeg(...q[k], q[i], q[j]); if (d > z) { z = d; m = k; } } return m ? [...parte(i, m), ...parte(m, j)] : [q[i]]; };
  const v = [...parte(0, q.length - 1), q[q.length - 1]];
  for (let i = 0; i < v.length - 1 && v.length > 2;) if (dist(v[i], v[i + 1]) >= LADO * .3) i++; else if (!i) v.shift(); else if (i === v.length - 2) { v.pop(); break; } else v.splice(i, 2, [(v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2]);
  return v;
}
/** Los vértices del papel por los que pasa mejor la línea de esquinas `v`, un lado por tramo, o null. */
function caminoHex(v) {
  const n = v.length - 1, media = t => [0, 1].map(i => t.reduce((s, a) => s + a[i], 0) / t.length), m = media(v), c = centroHex(...v[0]); let mejor = null, z = 1 / 0;
  const salidas = [c, ...[0, 1, 2, 3, 4, 5].map(k => [c[0] + ANCHO * Math.cos(k * Math.PI / 3), c[1] + ANCHO * Math.sin(k * Math.PI / 3)])].flatMap(verticesHex);
  for (const s of salidas) {
    const r = [s];
    for (let i = 0; i < n; i++) {
      const an = Math.atan2(v[i + 1][1] - v[i][1], v[i + 1][0] - v[i][0]), gira = w => Math.abs(Math.atan2(Math.sin(an - Math.atan2(w[1] - r[i][1], w[0] - r[i][0])), Math.cos(an - Math.atan2(w[1] - r[i][1], w[0] - r[i][0]))));
      const w = vecinosHex(r[i]).reduce((a, b) => gira(b) < gira(a) ? b : a); if (gira(w) > (n > 1 ? .52 : .42) || i && dist(w, r[i - 1]) < 1) break; r.push(w);
    }
    if (r.length <= n) continue;
    // Seguir desde lo ya dibujado pesa más que caer en el sitio exacto.
    const unidos = [0, n].filter(i => dist(v[i], r[i]) < LADO * .5 && conEnlace(r[i])).length, e = dist(media(r), m) ** 2 - unidos * LADO ** 2;
    if (e < z - 1e-6) { z = e; mejor = { r, unidos }; }
  }
  return mejor;
}
/** El punto de una molécula del que sale una rama que empieza en `q`: un vértice con enlaces o, si no, la punta de un enlace que no va por el papel. */
function unionHex(q) {
  const v = verticesHex(centroHex(...q)).filter(conEnlace), w = v.length ? v : doc.objetos.filter(o => o.enl).flatMap(o => [[o.p[0], o.p[1]], o.p.slice(-3, -1)]);
  const cerca = l => l.filter(a => dist(a, q) < LADO * .3).sort((a, b) => dist(a, q) - dist(b, q))[0]; return cerca(ramasHex().flat()) || cerca(w);
}
/** Los enlaces puestos a pulso, con `rama`: no van por el papel. */
const ramasHex = () => doc.objetos.filter(o => o.enl && o.rama).map(o => [[o.p[0], o.p[1]], o.p.slice(-3, -1)]);
/** Un trazo como enlaces: lista de [desde, hasta], el círculo del benceno como { c }, o null si no es parte de una molécula y se queda como está. Con el lápiz `quieto` al final, una rama conserva su ángulo y su largo. */
function enlacesDe(o, quieto) {
  const q = []; for (let i = 0; i < o.p.length; i += 3) q.push([o.p[i], o.p[i + 1]]); if (q.length < 2) return null;
  const f = figuraDe(o.p);
  if (f && (f.curva || f.v.length === 6)) {
    const m = [0, 1].map(i => f.v.reduce((s, a) => s + a[i], 0) / f.v.length), r = f.v.reduce((s, a) => s + dist(a, m), 0) / f.v.length / LADO, c = centroHex(...m), lleno = c => anilloHex(c).every(l => hayEnlace(...l));
    if (f.curva && r > .3 && r < .95 && dist(c, m) < LADO * .45 && lleno(c)) return { c };
    if (!f.curva && r > .55 && r < 1.9) {
      const libre = [c, ...[0, 1, 2, 3, 4, 5].map(k => [c[0] + ANCHO * Math.cos(k * Math.PI / 3), c[1] + ANCHO * Math.sin(k * Math.PI / 3)])].filter(k => !lleno(k)).sort((a, b) => dist(a, m) - dist(b, m))[0];
      return libre && dist(libre, m) < LADO * 1.2 ? anilloHex(libre) : null;
    }
  }
  const v = esquinasDe(q), n = v.length - 1, largos = v.slice(1).map((a, i) => dist(a, v[i]) / LADO);
  if (n > 1) { const r = largos.every(l => l > .55 && l < 1.9) && caminoHex(v)?.r; return r ? r.slice(1).map((b, i) => [r[i], b]) : null; }
  const [a, b] = v, l = largos[0]; if (l < .45 && !quieto || l > 1.6 && !quieto || q.some(p => distSeg(...p, a, b) > l * LADO * .12)) return null;
  // Un palo corto pegado a otros trazos sueltos es de una letra: la H de CH₃.
  const k = caja(o); if (!quieto && l < .75 && doc.objetos.some(p => { const c = p.t === 'trazo' && !p.fig && p.id !== o.id && caja(p); return c && c[0] - 8 < k[2] && c[2] + 8 > k[0] && c[1] - 8 < k[3] && c[3] + 8 > k[1]; })) return null;
  // Junto a un enlace y a lo largo de él: enlace doble o triple.
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = centroHex(...m);
  if (l < 1.6) for (const [s, t] of [...anilloHex(c), ...ramasHex()]) {
    const z = dist(s, t), x = (t[0] - s[0]) / z, y = (t[1] - s[1]) / z, dx = m[0] - (s[0] + t[0]) / 2, dy = m[1] - (s[1] + t[1]) / 2, fuera = dy * x - dx * y;
    if (Math.abs(giro(Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(y, x))) > (quieto ? .2 : .42) || Math.abs(dx * x + dy * y) > LADO * .3 || Math.abs(fuera) > LADO * .35 || !hayEnlace(s, t)) continue;
    const d = [1, -1].map(u => u * (Math.sign(fuera) || 1) * LADO * .17).find(d => !hayEnlace(s, t, d)); if (!d) return null;
    return [[.16, .84].map(k => [s[0] + (t[0] - s[0]) * k - y * d, s[1] + (t[1] - s[1]) * k + x * d])];
  }
  // Un carbono puede llevar más enlaces que los tres del papel: la rama sostenida se queda donde está, y lo que sigue desde su punta también.
  const [u, r] = [a, b].map(unionHex), punta = !quieto && l > .75 && l < 1.6 && ramasHex().flat().some(e => (u && dist(e, u) < 1 || r && dist(e, r) < 1) && !verticesHex(centroHex(...e)).some(k => dist(k, e) < 1));
  if ((quieto || punta) && (u || r) && !(u && r && dist(u, r) < 1)) return Object.assign([[u || a, r || b]], { rama: 1 });
  const w = l > .6 && caminoHex(v); if (!w) return null;
  // Sale de una molécula sin lado libre por ahí: mejor a pulso que saltar a otro sitio del papel.
  if (!w.unidos && l > .75 && (u || r) && !(u && r && dist(u, r) < 1)) return Object.assign([[u || a, r || b]], { rama: 1 }); const lejos = Math.max(...[0, 1].map(i => dist(v[i], w.r[i]))) / LADO;
  if (w.unidos) return lejos < .75 ? [w.r] : null;
  // El primero de una molécula: inclinado como el papel, vale en cualquier sitio; de pie puede ser un 1 o una barra, y tiene que caer sobre un lado.
  const tuerce = Math.abs(giro(Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(w.r[1][1] - w.r[0][1], w.r[1][0] - w.r[0][0])));
  if (l < .75 || tuerce > .24 || lejos > (Math.abs(w.r[0][0] - w.r[1][0]) > 1 ? 1.2 : .45)) return null;
  return [w.r];
}
/** Sustituye el trazo recién hecho por sus enlaces, unidos en un grupo con la molécula que tocan. Deshacer devuelve antes el trazo tal como se dibujó. */
function acomodar(id, quieto) {
  const o = obj(id); if (!o || o.m || o.en) return; let ls = enlacesDe(o, quieto); if (!ls) return;
  const { p, fig, g: _, ...estilo } = o, m = tramo(p, p[0], p[1])[2], sueltos = doc.objetos.filter(q => q.t === 'trazo' && !q.fig && !q.m && q.id !== id).map(caja), red = v => Math.round(v * 100) / 100;
  // El enlace se para antes de la letra que ya ocupe su extremo.
  const hasta = (a, b) => { let k = 0; const en = () => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; while (k < .4 && sueltos.some(c => { const [x, y] = en(); return x > c[0] - 6 && x < c[2] + 6 && y > c[1] - 6 && y < c[3] + 6; })) k += .05; return en(); };
  const puntos = ls.c ? [Array.from({ length: 49 }, (_, i) => [red(ls.c[0] + LADO * .58 * Math.cos(i * Math.PI / 24)), red(ls.c[1] + LADO * .58 * Math.sin(i * Math.PI / 24)), m]).flat()]
    : ls.filter(([a, b]) => ls.length < 2 || !hayEnlace(a, b)).map(([a, b]) => tramo([...hasta(a, b).map(red), m], ...hasta(b, a)));
  const toques = ls.c ? verticesHex(ls.c) : ls.flat(), suyos = doc.objetos.filter(q => q.enl && toques.some(v => toca(q, ...v, LADO * .25))), g = suyos.find(q => q.g)?.g || nid(), gs = new Set(suyos.map(q => q.g).filter(Boolean)), s = new Set(suyos);
  poner(doc.objetos.flatMap(q => q.id === id ? puntos.map(p => ({ ...estilo, id: nid(), p, fig: 1, enl: 1, ...ls.rama && { rama: 1 }, g })) : s.has(q) || gs.has(q.g) ? [{ ...q, g }] : [q]));
}
/** Los trazos escritos junto a los enlaces `ms`, como CH₃ u OH: son del dibujo, no una cuenta. */
function rotulos(ms = doc.objetos.filter(o => o.enl)) {
  const r = new Set(), frente = ms.map(o => [caja(o), LADO * .5]);
  let quedan = frente.length ? doc.objetos.filter(o => { const c = o.t === 'trazo' && !o.fig && !o.m && caja(o); return c && Math.max(c[2] - c[0], c[3] - c[1]) < LADO * 1.5; }) : [];
  while (frente.length && quedan.length) { const [c, d] = frente.pop(); quedan = quedan.filter(o => { const k = caja(o); if (k[0] - d > c[2] || k[2] + d < c[0] || k[1] - d > c[3] || k[3] + d < c[1]) return true; r.add(o.id); frente.push([k, LADO * .25]); return false; }); }
  return r;
}

// ---------------------------------------------------------------- Ajustes
function tema() { document.documentElement.classList.toggle('oscuro', conf.oscuro); pintar(); }
function panelAjustes() {
  const p = $('#ajustes'); p.hidden = false; p.innerHTML = `<div class="fila"><h2>${tr`Ajustes`}</h2><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div>
  <label>${tr`Idioma`}<select class="idioma">${Object.entries(IDIOMAS).map(([k, t]) => `<option value="${k}" lang="${k}">${t}</option>`).join('')}</select></label>
  <label>${tr`Resultados`}<select data-k="resultados"><option value="insertar">${tr`Escribirlos solos`}</option><option value="sugerir">${tr`Sugerirlos con un botón`}</option></select></label>
  <label>${tr`Forma de los resultados`}<select data-k="forma"><option value="auto">${tr`Automática`}</option><option value="exacta">${tr`Exacta`}</option><option value="decimal">${tr`Decimal`}</option></select></label>
  <label>${tr`Ángulos`}<select data-k="grados"><option value="false">${tr`Radianes`}</option><option value="true">${tr`Grados`}</option></select></label>
  <label>${tr`Letra de los resultados`}<select data-k="miLetra"><option value="true">${tr`La mía`}</option><option value="false">${tr`Letra manuscrita`}</option></select></label>
  <label>${tr`Tema`}<select data-k="oscuro"><option value="true">${tr`Oscuro`}</option><option value="false">${tr`Claro`}</option></select></label>
  <label>${tr`Barra de herramientas`}<select data-k="arriba"><option value="false">${tr`Flotante`}</option><option value="true">${tr`Arriba, junto al nombre`}</option></select></label>
  <label>${tr`Papel`}<select data-k="fondo"><option value="puntos">${tr`Puntos`}</option><option value="cuadros">${tr`Cuadrícula`}</option><option value="renglones">${tr`Renglones`}</option><option value="hexagonos">${tr`Hexágonos (química)`}</option><option value="liso">${tr`Liso`}</option></select></label>
  <button class="sec quim">${ico('hexa')}<span><b></b><small>${tr`Lo que dibujes se acomoda a los hexágonos: benceno, ciclohexano, hexano…`}</small></span></button>
  <h3>${tr`Trazos`}</h3><label>${tr`Tipo de trazo`}<select data-k="tipo">${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
  ${[['lapiz', tr`Tres grosores para escribir`], ['marca', tr`Tres grosores del resaltador`]].map(([k, t]) => `<label>${t}<span class="tres" data-g="${k}">${[tr`Pequeño`, tr`Mediano`, tr`Grande`].map(n => `<input type="number" min="0.5" max="120" step="0.5" aria-label="${n}" title="${n}">`).join('')}</span></label>`).join('')}
  <h3>${tr`Atajos`}</h3><details class="atajos"><summary>${tr`Combinaciones de teclas`}</summary><div></div></details>
  <button class="sec olvidar">${tr`Olvidar mi letra`}</button><h3>${tr`Monedas`}</h3><div class="mon"></div><button class="sec tasas">${tr`Actualizar tipos de cambio`}</button><h3>${tr`Exportar`}</h3><div class="fila"><button class="sec docu">${tr`PDF o LaTeX`}</button><button class="sec png" title="${tr`Solo la página abierta`}">${tr`Imagen PNG`}</button><button class="sec pdf" title="${tr`Solo la página abierta`}">${tr`Imprimir`}</button></div>`;
  p.querySelector('.cerrar').onclick = () => p.hidden = true; listaAtajos(p.querySelector('.atajos div'));
  const h = p.querySelector('.quim'), quim = () => { h.hidden = conf.fondo !== 'hexagonos'; h.setAttribute('aria-pressed', !!conf.quimica); h.querySelector('b').textContent = conf.quimica ? tr`Modo química activado` : tr`Prueba el modo química`; }; quim();
  h.onclick = () => { conf.quimica = !conf.quimica; guardaConf(); quim(); pintar(); calcularLuego(0); };
  for (const s of p.querySelectorAll('select[data-k]')) { s.value = String(conf[s.dataset.k]); s.onchange = () => { conf[s.dataset.k] = s.value === 'true' ? true : s.value === 'false' ? false : s.value; guardaConf(); tema(); paleta(); quim(); if (!$('#opciones').hidden) opciones(); calcularLuego(0); }; }
  // Los textos se ponen al cargar la página: cambiar de idioma la abre otra vez, sin el idioma que trajera el enlace.
  const i = p.querySelector('.idioma'); i.value = IDIOMA; i.onchange = async () => { if (!await guardar()) return i.value = IDIOMA; conf.idioma = i.value; guardaConf(); location.href = location.pathname; };
  for (const d of p.querySelectorAll('.tres')) {
    const k = d.dataset.g, is = [...d.children], pon = () => is.forEach((q, i) => q.value = conf.grosores[k][i]); pon();
    // Siempre quedan ordenados de menor a mayor.
    is.forEach(q => q.onchange = () => { const v = is.map((q, i) => Number.isFinite(q.valueAsNumber) ? lim(q.valueAsNumber, .5, 120) : conf.grosores[k][i]).sort((a, b) => a - b); conf.grosores = { ...conf.grosores, [k]: v }; guardaConf(); pon(); if (!$('#opciones').hidden) opciones(); });
  }
  p.querySelector('.olvidar').onclick = () => { glifos = {}; aprender.v.clear(); delete localStorage.glifos; aviso(tr`Letra olvidada`); pintar(); };
  const m = p.querySelector('.mon'), t = () => m.textContent = conf.fechaMonedas ? tr`Tipos del ${conf.fechaMonedas}. Ejemplo: 20 USD en EUR =` : tr`Necesita internet una vez. Solo se piden los tipos; no se envía nada de tus notas.`; t();
  p.querySelector('.tasas').onclick = async () => { try { const r = await fetch('https://open.er-api.com/v6/latest/USD', { referrerPolicy: 'no-referrer' }), j = await r.json(); if (j.result !== 'success') throw 0; conf.monedas = j.rates; conf.fechaMonedas = new Date(j.time_last_update_unix * 1e3).toLocaleDateString(IDIOMA); guardaConf(); t(); calcularLuego(0); } catch { aviso(tr`No se pudieron descargar los tipos de cambio`); } };
  p.querySelector('.docu').onclick = panelDocumento; p.querySelector('.png').onclick = () => exportar('png'); p.querySelector('.pdf').onclick = () => exportar('pdf');
}

// ---------------------------------------------------------------- Paleta
const UTILES = [['resolver', 'auto', tr`Resolver`], 0, ['sel', 'sel', tr`Seleccionar`], ['mano', 'mano', tr`Mover la vista`], 0, ['lapiz', 'lapiz', tr`Lápiz`], ['marca', 'marca', tr`Resaltador`], ['goma', 'goma', tr`Goma`], ['laser', 'laser', tr`Puntero láser`], 0, ['texto', 'texto', tr`Texto y operaciones`], ['nota', 'nota', tr`Nota adhesiva`], ['figura', 'fig', tr`Figuras`], ['flecha', 'flecha', tr`Flecha`], ['foto', 'foto', tr`Imagen o PDF`], ['masop', 'mate', tr`Más operaciones`], ['mas', 'mas', tr`Más herramientas`]];
/** Pone la barra en la cabecera (`conf.arriba`) o flotando en `conf.barra`, y sus opciones al lado. `x` e `y` van de 0 a 1 en el hueco libre, para que valgan con cualquier tamaño de ventana. */
function colocarBarra() {
  const p = $('#paleta'), o = $('#opciones'), c = $('header'), arriba = !!conf.arriba, { x, y, v } = arriba ? { x: .5, y: 0, v: false } : { ...BARRA, ...conf.barra };
  if (arriba !== (p.parentElement === c)) arriba ? c.insertBefore(p, $('#hojas')) : c.after(p); c.classList.toggle('con-barra', arriba); p.classList.toggle('vertical', !!v);
  const { ancho, alto } = huecoBarra(), a = p.offsetWidth, h = p.offsetHeight, r = arriba && p.getBoundingClientRect(), px = arriba ? r.left : 12 + x * ancho, py = arriba ? c.offsetHeight - h : 58 + y * alto; p.style.left = arriba ? '' : px + 'px'; p.style.top = arriba ? '' : py + 'px';
  $('#paginas').style.top = arriba ? c.offsetHeight + 8 + 'px' : '';
  // La tira de páginas deja sitio a la barra si está a la izquierda.
  $('#paginas').style.left = v && x < .5 ? px + a + 8 + 'px' : ''; if (o.hidden) return;
  const oa = o.offsetWidth, oh = o.offsetHeight, ox = v ? (x < .5 ? px + a + 8 : px - oa - 8) : px + (a - oa) / 2, oy = v ? py : py - oh - 8 > 58 ? py - oh - 8 : py + h + 8;
  const t = $('#paginas'), izq = t.offsetWidth ? t.offsetLeft + t.offsetWidth + 8 : 12; o.style.left = Math.max(12, Math.min(Math.max(ox, izq), innerWidth - oa - 12)) + 'px'; o.style.top = lim(oy, 12, Math.max(12, innerHeight - oh - 12)) + 'px';
}
const BARRA = { x: .5, y: 1, v: false };
/** Lo que puede recorrer la barra: debajo de la cabecera y sin taparse con el PDF. */
function huecoBarra() { const p = $('#paleta'); return { ancho: Math.max(0, innerWidth - $('#visor').offsetWidth - p.offsetWidth - 24), alto: Math.max(0, innerHeight - p.offsetHeight - 70) }; }
function agarre() {
  const p = $('#paleta'), b = document.createElement('button'), t = tr`Mover la barra (doble clic: volver a su sitio)`; b.className = 'asa'; b.innerHTML = ico('asa'); b.title = t; b.setAttribute('aria-label', t);
  b.onpointerdown = e => {
    if (e.button) return; b.setPointerCapture(e.pointerId); const r = p.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    b.onpointermove = m => {
      if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return;
      // Junto a un lado se pone en vertical; hay que alejarse más para que vuelva.
      const fin = innerWidth - $('#visor').offsetWidth, d = Math.min(m.clientX, fin - m.clientX), v = d < (p.classList.contains('vertical') ? 110 : 45); p.classList.toggle('vertical', v);
      const { ancho, alto } = huecoBarra(); conf.barra = { v, x: v ? +(m.clientX > fin / 2) : ancho ? lim((m.clientX - dx - 12) / ancho, 0, 1) : .5, y: alto ? lim((m.clientY - dy - 58) / alto, 0, 1) : 0 }; colocarBarra();
    };
  };
  b.onpointerup = b.onpointercancel = () => { b.onpointermove = null; guardaConf(); };
  b.ondblclick = () => { delete conf.barra; guardaConf(); colocarBarra(); };
  b.onkeydown = e => {
    const d = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (!d) return; e.preventDefault();
    const c = { ...BARRA, ...conf.barra }, x = lim(c.x + d[0], 0, 1); conf.barra = { x, y: lim(c.y + d[1], 0, 1), v: d[0] ? x === c.x : c.v }; guardaConf(); colocarBarra();
  };
  return b;
}
function paleta() { for (const [b, id, t] of [['#b-deshacer', 'deshacer', tr`Deshacer`], ['#b-rehacer', 'rehacer', tr`Rehacer`], ['#b-menos', 'alejar', tr`Alejar`], ['#b-mas', 'acercar', tr`Acercar`], ['#b-zoom', 'todo', tr`Ver todo`]]) $(b).title = conAtajo(t, id); const p = $('#paleta'); p.innerHTML = ''; if (!conf.arriba) p.append(agarre()); for (const u of UTILES) { if (!u) { p.append(document.createElement('hr')); continue; } const b = document.createElement('button'); const si = u[0] === 'resolver' && conf.corregir, no = !si && u[0] === 'resolver' && !conf.resolver.todo, t = (n => ACCIONES[u[0]] ? conAtajo(n, u[0]) : n)(si ? tr`Resolver, corrigiendo` : no ? tr`Resolver, desactivado` : u[2]); b.innerHTML = ico(si ? 'corrige' : no ? 'autoNo' : u[1]); b.title = t; b.dataset.u = u[0]; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', util === u[0]); b.onclick = () => u[0] === 'foto' ? $('#archivo').click() : u[0] === 'mas' ? mas() : u[0] === 'masop' ? masOperaciones() : u[0] === 'resolver' ? ($('#opciones').hidden || $('#opciones').dataset.mas !== 'resolver' ? panelResolver() : $('#opciones').hidden = true) : util === u[0] && !$('#opciones').hidden ? $('#opciones').hidden = true : (elegir(u[0]), opciones()); p.append(b); } colocarBarra(); }
/** Qué se resuelve solo y qué no: para explicar un ejercicio sin que la respuesta estorbe. */
function panelResolver() {
  const o = $('#opciones'), v = conf.resolver; o.innerHTML = ''; o.hidden = false; o.dataset.mas = 'resolver';
  for (const [k, t, i] of [['todo', tr`Resolver`, 'auto'], ['operaciones', tr`Operaciones`, 'mate'], ['ecuaciones', tr`Ecuaciones`, 'ecu'], ['calculo', tr`Integrales y derivadas`, 'inte'], ['graficas', tr`Insertar gráfica`, 'graf']]) {
    const b = boton(o, t, () => { conf.resolver = { ...v, [k]: !v[k] }; guardaConf(); cerrarFicha(); paleta(); panelResolver(); pintar(); }, { ico: i, pulsado: v[k] && v.todo });
    b.disabled = k !== 'todo' && !v.todo; if (k === 'todo') o.append(document.createElement('hr'));
  }
  o.append(document.createElement('hr')); boton(o, conAtajo(tr`Modo corrección`, 'corregir'), () => { corregir(); panelResolver(); }, { ico: 'corrige', pulsado: conf.corregir });
}
/** Avisa junto a lo que esté mal en vez de dar las respuestas. */
function corregir() { conf.corregir = !conf.corregir; revisados.clear(); revisando = []; guardaConf(); cerrarFicha(); paleta(); pintar(); calcularLuego(0); aviso(conf.corregir ? tr`Modo corrección activado` : tr`Modo corrección apagado`); }
function elegir(u) { util = u; if (u !== 'sel') { sel.clear(); } menuSel(); paleta(); pintar(); }
/** Una onda pintada con ese tipo de trazo, como icono. */
function muestraTrazo(k) {
  const l = document.createElement('canvas'), g = l.getContext('2d'), p = []; l.width = 72; l.height = 56; l.className = 'onda'; g.scale(2, 2);
  for (let i = 0; i <= 30; i++) p.push(3 + i, 14 - Math.sin(i / 30 * 2 * Math.PI) * 6, .15 + .75 * Math.sin(i / 30 * Math.PI));
  pintaTrazo(g, { p, c: 'auto', w: k === 'pincel' ? 5 : 4, k }); return l;
}
/** La propia figura en pequeño, como icono. */
function muestraFigura(k) {
  const l = document.createElement('canvas'), g = l.getContext('2d'), r = new Path2D(), d = new Path2D(); l.width = 72; l.height = 56; l.className = 'onda'; g.scale(2, 2); g.translate(8, 5);
  FIGURAS[k][1](r, 20, 18, d); g.strokeStyle = tinta('auto'); g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke(r); g.globalAlpha = .4; g.stroke(d); return l;
}
function ponColor(c) { if (util === 'marca') { conf.colorMarca = c; guardaConf(); } else { color = c; if (util !== 'lapiz') elegir('lapiz'); } opciones(); }
function opciones() {
  const o = $('#opciones'); o.innerHTML = ''; o.hidden = !['lapiz', 'marca', 'texto', 'figura', 'flecha'].includes(util); if (o.hidden) return;
  delete o.dataset.mas;
  if (util === 'marca') colores(o, MARCAS, conf.colorMarca, c => { conf.colorMarca = c; guardaConf(); opciones(); }); else colores(o, PLUMAS, color, c => { color = c; opciones(); });
  if (util === 'lapiz' || util === 'marca') {
    const k = util, raya = () => o.append(document.createElement('hr')), elige = i => { conf.cual = { ...conf.cual, [k]: i }; guardaConf(); opciones(); }; raya();
    conf.grosores[k].forEach((g, i) => { const b = boton(o, `${[tr`Pequeño`, tr`Mediano`, tr`Grande`][i]} (${g})`, () => elige(i), { ico: 'g' + i, pulsado: conf.cual[k] === i }); b.classList.add('grosor'); });
    const l = document.createElement('label'); l.className = 'libre'; l.title = tr`Tu propio grosor`; if (conf.cual[k] === 3) l.classList.add('puesto'); l.innerHTML = `${ico('libre')}<input type="number" min="0.5" max="120" step="0.5" aria-label="${tr`Tu propio grosor`}">`;
    const n = l.querySelector('input'); const usar = () => { if (conf.cual[k] !== 3) { conf.cual = { ...conf.cual, [k]: 3 }; guardaConf(); for (const b of o.querySelectorAll('.grosor')) b.setAttribute('aria-pressed', false); l.classList.add('puesto'); } };
    n.value = conf.libre[k]; n.onfocus = usar; n.oninput = () => { usar(); if (n.valueAsNumber > 0) { conf.libre = { ...conf.libre, [k]: lim(n.valueAsNumber, .5, 120) }; guardaConf(); } }; n.onblur = () => n.value = conf.libre[k]; o.append(l);
    if (k === 'lapiz') { raya(); for (const [t, nom] of Object.entries(TIPOS)) boton(o, nom, () => { conf.tipo = t; guardaConf(); opciones(); }, { ico: 'x', pulsado: conf.tipo === t }).replaceChildren(muestraTrazo(t)); }
  }
  if (util === 'figura') for (const [k, [t]] of Object.entries(FIGURAS)) boton(o, t, () => { figura = k; opciones(); }, { ico: 'x', pulsado: figura === k }).replaceChildren(muestraFigura(k));
}
async function mas() {
  const o = $('#opciones'); if (!o.hidden && o.dataset.mas === '1') { o.hidden = true; delete o.dataset.mas; return; } o.innerHTML = ''; o.hidden = false; o.dataset.mas = 1; const [x, y] = aMundo(innerWidth / 2, innerHeight / 2);
  const pon = (q, ed) => { const n = { id: nid(), x: x - q.w / 2, y: y - q.h / 2, ...q }; anadir(n); o.hidden = true; elegir('sel'); sel = new Set([n.id]); menuSel(); if (ed) setTimeout(() => editar(n)); };
  boton(o, tr`Plano cartesiano`, () => pon({ t: 'grafica', dim: 2, w: 420, h: 340, v: { x0: -10, x1: 10, y0: -8.1, y1: 8.1 }, a: -.7, b: .55, ecs: [] }) || fichaEjes(obj([...sel][0])), { ico: 'plano' }); boton(o, tr`Mapa mental`, () => pon({ t: 'nodo', w: 190, h: 64, texto: '', c: '#ff9f0a' }, 1), { ico: 'mapa' });
  boton(o, tr`Tarjeta de dos caras`, () => pon({ t: 'tarjeta', w: 220, h: 140, texto: '', dorso: '' }, 1), { ico: 'dos' }); boton(o, tr`Dado`, () => pon({ t: 'dado', w: 90, h: 90, v: 5 }), { ico: 'dado' }); boton(o, tr`Moneda`, () => pon({ t: 'moneda', w: 100, h: 100, v: 1 }), { ico: 'moneda' });
  boton(o, tr`Ruleta`, () => pon({ t: 'ruleta', w: 300, h: 300, ang: 0, op: [tr`Uno`, tr`Dos`, tr`Tres`, tr`Cuatro`] }), { ico: 'ruleta' }); boton(o, tr`Temporizador`, () => { o.hidden = true; const m = +(prompt(tr`¿Cuántos minutos?`, '5') || '').replace(',', '.'); if (m > 0) contar(m * 60); }, { ico: 'crono' });
  for (const [i, p] of (await plantillas()).entries()) { const b = boton(o, p.nombre, e => { if (e.shiftKey) { if (confirm(tr`¿Borrar la plantilla «${p.nombre}»?`)) plantillas().then(l => pedir('/api/pizarra/plantillas', { lista: l.filter((_, j) => j !== i) })).then(() => o.hidden = true, q => aviso(q.message)); } else { o.hidden = true; pegarObjetos(p.os, [x, y]); } }); b.classList.add('sec'); b.title = tr`Plantilla. Mayús+clic para borrarla`; }
}
function contar(s) { const r = $('#reloj'), fin = Date.now() + s * 1e3; r.hidden = false; clearInterval(contar.t); const f = () => { const q = Math.max(0, Math.ceil((fin - Date.now()) / 1e3)); r.innerHTML = ''; r.append(`${q / 60 | 0}:${String(q % 60).padStart(2, '0')}`); boton(r, tr`Quitar`, () => { clearInterval(contar.t); r.hidden = true; }, { ico: 'x' }); if (!q) { clearInterval(contar.t); aviso(tr`Se acabó el tiempo`); } }; f(); contar.t = setInterval(f, 500); }

// ---------------------------------------------------------------- Atajos
const grosorAtajo = i => { const k = util === 'marca' ? 'marca' : 'lapiz'; if (util !== k) elegir(k); conf.cual = { ...conf.cual, [k]: i }; guardaConf(); opciones(); };
/** Cada acción con su nombre y su atajo de fábrica; `conf.atajos` guarda solo los cambiados ('' = sin atajo). */
const ACCIONES = {
  lapiz: [tr`Lápiz`, 'P', () => elegir('lapiz')], marca: [tr`Resaltador`, 'M', () => elegir('marca')], goma: [tr`Goma`, 'E', () => elegir('goma')], laser: [tr`Puntero láser`, 'L', () => elegir('laser')],
  sel: [tr`Seleccionar`, 'V', () => elegir('sel')], mano: [tr`Mover la vista`, 'H', () => elegir('mano')], texto: [tr`Texto`, 'T', () => elegir('texto')], nota: [tr`Nota adhesiva`, 'N', () => elegir('nota')], figura: [tr`Figuras`, 'F', () => elegir('figura')], flecha: [tr`Flecha`, 'A', () => elegir('flecha')],
  deshacer: [tr`Deshacer`, 'Ctrl+Z', () => deshacer(atras, adelante)], rehacer: [tr`Rehacer`, 'Ctrl+Y', () => deshacer(adelante, atras)],
  fino: [tr`Trazo pequeño`, '1', () => grosorAtajo(0)], medio: [tr`Trazo mediano`, '2', () => grosorAtajo(1)], grueso: [tr`Trazo grande`, '3', () => grosorAtajo(2)],
  color: [tr`Color siguiente`, 'C', () => { const m = util === 'marca', l = m ? MARCAS : PLUMAS, s = l[(l.indexOf(m ? conf.colorMarca : color) + 1) % l.length]; ponColor(s); }],
  resolver: [tr`Activar o apagar Resolver`, 'R', () => { conf.resolver = { ...conf.resolver, todo: !conf.resolver.todo }; guardaConf(); cerrarFicha(); paleta(); pintar(); aviso(conf.resolver.todo ? tr`Resolver activado` : tr`Resolver apagado`); }],
  corregir: [tr`Activar o apagar el modo corrección`, 'K', corregir],
  acercar: [tr`Acercar`, 'Ctrl++', () => zoom(1.25)], alejar: [tr`Alejar`, 'Ctrl+-', () => zoom(.8)], todo: [tr`Ver todo`, 'Ctrl+0', () => verTodo()],
  duplicar: [tr`Duplicar la selección`, 'Ctrl+D', () => sel.size && pegarObjetos(elegidos())], elegirTodo: [tr`Seleccionar todo`, 'Ctrl+A', () => { elegir('sel'); sel = new Set(doc.objetos.map(o => o.id)); menuSel(); pintar(); }],
  guardar: [tr`Guardar ahora`, 'Ctrl+S', () => guardar()], documento: [tr`Guardar en PDF, imagen o LaTeX`, 'Shift+D', () => panelDocumento()], nueva: [tr`Pizarra nueva`, 'Shift+N', () => nueva(doc.carpeta)],
  pagAnt: [tr`Página anterior`, 'PageUp', () => pasar(() => irPagina((doc.pagina || 0) - 1))], pagSig: [tr`Página siguiente`, 'PageDown', () => pasar(() => irPagina((doc.pagina || 0) + 1))], pagNueva: [tr`Página nueva`, 'Ctrl+Enter', () => pasar(() => nuevaPagina())],
};
const atajoDe = id => conf.atajos?.[id] ?? ACCIONES[id][1];
/** El atajo como se lee en el teclado de cada idioma. */
const verTecla = k => k.replace('PageUp', tr`RePág`).replace('PageDown', tr`AvPág`).replace('Enter', tr`Intro`).replace('Ctrl', IDIOMA === 'de' ? 'Strg' : 'Ctrl');
const conAtajo = (t, id) => atajoDe(id) ? `${t} (${verTecla(atajoDe(id))})` : t;
/** La combinación pulsada, como «Ctrl+Shift+Z», o '' si solo hay teclas de control. */
function combinacion(e) {
  if (['Control', 'Shift', 'Alt', 'AltGraph', 'Meta', 'Dead', 'Process', 'Unidentified'].includes(e.key)) return '';
  // En los signos, Mayús ya va dentro: «+» es «+» en cualquier teclado.
  const letra = e.key.length === 1, k = letra ? e.key.toUpperCase() : e.key, mayus = e.shiftKey && (!letra || k !== k.toLowerCase());
  return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (mayus ? 'Shift+' : '') + k;
}
const accionDe = k => k && (Object.keys(ACCIONES).find(id => atajoDe(id) === k) || { 'Ctrl+Shift+Z': 'rehacer', 'Ctrl+=': 'acercar' }[k]);
/** Teclas con un uso fijo, y las que Windows o Edge se quedan antes de que lleguen aquí. */
const OCUPADAS = [' ', 'Tab', 'Enter', 'Escape', 'Delete', 'Backspace', 'Ctrl+N', 'Ctrl+T', 'Ctrl+W', 'Ctrl+Shift+N', 'Ctrl+Shift+T', 'Ctrl+Shift+W', 'Alt+F4', 'Ctrl+C', 'Ctrl+V', 'Ctrl+X'];
function listaAtajos(l) {
  l.innerHTML = '';
  for (const [id, [n]] of Object.entries(ACCIONES)) {
    const f = document.createElement('div'), s = document.createElement('span'); f.className = 'fila'; s.className = 'ex'; s.textContent = n; f.append(s); l.append(f);
    const pon = k => { conf.atajos = { ...conf.atajos, [id]: k }; if (k === ACCIONES[id][1]) delete conf.atajos[id]; guardaConf(); paleta(); };
    const b = boton(f, verTecla(atajoDe(id)) || tr`Sin atajo`, () => { b.textContent = tr`Pulsa las teclas…`; b.dataset.espera = 1; }); b.className = 'sec tecla'; b.setAttribute('aria-label', tr`Atajo de ${n}: ${atajoDe(id) || tr`ninguno`}`); b.title = tr`Clic y pulsa la combinación. Supr lo quita; Esc cancela.`;
    const deja = () => { delete b.dataset.espera; b.textContent = verTecla(atajoDe(id)) || tr`Sin atajo`; b.setAttribute('aria-label', tr`Atajo de ${n}: ${atajoDe(id) || tr`ninguno`}`); }; b.onblur = deja;
    b.onkeydown = e => {
      if (!b.dataset.espera) return; e.preventDefault(); e.stopPropagation(); const k = combinacion(e); if (!k) return;
      if (k === 'Escape') return deja(); if (k === 'Delete' || k === 'Backspace') { pon(''); return deja(); }
      const otra = accionDe(k); if (OCUPADAS.includes(k)) return aviso(tr`${k === ' ' ? tr`Espacio` : k} ya tiene un uso fijo; prueba otra combinación`); if (otra && otra !== id) return aviso(tr`${k} ya es el atajo de «${ACCIONES[otra][0]}»`);
      pon(k); deja();
    };
  }
  boton(l, tr`Volver a los atajos de fábrica`, () => { delete conf.atajos; guardaConf(); paleta(); listaAtajos(l); }).className = 'sec';
}

// ---------------------------------------------------------------- Teclado y arranque
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === ' ' && e.target === lienzo) { e.preventDefault(); espacio = true; lienzo.style.cursor = 'grab'; return; }
  if (e.key === 'Tab' && sel.size === 1 && obj([...sel][0])?.t === 'nodo' && e.target === lienzo) { e.preventDefault(); return rama(obj([...sel][0])); }
  if (e.key === 'Delete' || e.key === 'Backspace') return quitarSel();
  if (e.key === 'Escape') { sel.clear(); recorte = fundiendo = null; cerrarFicha(); for (const i of ['#lateral', '#ajustes', '#opciones', '#radial']) $(i).hidden = true; menuSel(); return pintar(); }
  const id = accionDe(combinacion(e)); if (!id || !(e.ctrlKey || e.metaKey) && e.target.closest?.('.panel,dialog')) return;
  e.preventDefault(); if (accion?.tipo !== 'tinta') ACCIONES[id][2]();
});
addEventListener('keyup', e => { if (e.key === ' ') { espacio = false; lienzo.style.cursor = ''; } });
addEventListener('resize', () => { medir(); menuSel(); colocarBarra(); });
{ const r = new ResizeObserver(colocarBarra); for (const i of ['header', '#paleta', '#opciones', '#visor', '#paginas']) r.observe($(i)); }
$('#b-menu').innerHTML = ico('menu'); $('#b-deshacer').innerHTML = ico('des'); $('#b-rehacer').innerHTML = ico('reh'); $('#b-ajustes').innerHTML = ico('aju');
if (WEB) { const a = document.createElement('a'); a.id = 'b-bajar'; a.href = DESCARGA; a.title = tr`Descargar el programa para Windows (114 MB)`; a.innerHTML = ico('bajar') + tr`Descargar`; $('#b-ajustes').after(a); }
$('#b-menu').onclick = () => $('#lateral').hidden ? lateral() : $('#lateral').hidden = true; $('#b-ajustes').onclick = () => $('#ajustes').hidden ? panelAjustes() : $('#ajustes').hidden = true;
$('#b-deshacer').onclick = () => deshacer(atras, adelante); $('#b-rehacer').onclick = () => deshacer(adelante, atras);
$('#b-ant').innerHTML = ico('izq'); $('#b-sig').innerHTML = ico('der'); $('#b-pagn').innerHTML = ico('pagM');
$('#b-ant').onclick = () => pasar(() => irPagina((doc.pagina || 0) - 1)); $('#b-sig').onclick = () => pasar(() => irPagina((doc.pagina || 0) + 1)); $('#b-pagn').onclick = () => pasar(() => nuevaPagina()); $('#b-pag').onclick = () => { conf.paginas = !conf.paginas; guardaConf(); tira(); };
$('#b-mas').onclick = () => zoom(1.25); $('#b-menos').onclick = () => zoom(.8); $('#b-zoom').onclick = verTodo;
$('#nombre').onchange = e => { doc.nombre = e.target.value.trim() || fechaHora(); e.target.value = doc.nombre; document.title = doc.nombre + ' · Local Math Board'; guardarLuego(); };
$('#archivo').onchange = e => { subir([...e.target.files]); e.target.value = ''; };
setInterval(() => pedir('/api/vivo').catch(() => { }), 30000);
(async () => {
  tema(); medir(); paleta(); botones(); if (WEB) await puente.listo;
  try { const s = await pedir('/api/vivo'); if (s.lector) aviso(tr`No puedo leer la letra: ` + deMotor(s.lector), true); } catch (e) { aviso(e.message, true); }
  try { if (!localStorage.ultima) throw 0; estrenar({ ...await pedir('/api/pizarra/' + localStorage.ultima), id: localStorage.ultima }); } catch { estrenar({ id: nid(), nombre: fechaHora() }); }
})();
