'use strict';
// El modo química. Lo carga app.js al encenderlo, o al abrir una pizarra que ya tiene moléculas; con el modo apagado no se pide ni se ejecuta.
QUI = (() => {
// ---------------------------------------------------------------- Enlaces sobre el papel
// Sobre el papel hexagonal, los trazos se acomodan a los lados de los hexágonos. Cada lado es un enlace, un trazo recto marcado con `enl`.
/** El lado del hexágono con el modo puesto: el doble que el del papel, para que el dibujo sea mayor que la letra y siga cayendo sobre él sin el modo. */
const LADO = 56, ANCHO = LADO * Math.sqrt(3);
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
      return anilloEn(6, m, f.v, true) || (libre && dist(libre, m) < LADO * 1.2 ? anilloHex(libre) : null);
    }
  }
  if (f && !f.curva && f.v.length !== 6) {
    const k = f.v.length, ls = f.v.map((a, i) => dist(a, f.v[(i + 1) % k]) / LADO), l = ls.reduce((s, a) => s + a, 0) / k;
    return l > (k < 5 ? .7 : .55) && l < 1.9 && Math.min(...ls) > Math.max(...ls) * .6 ? anilloEn(k, [0, 1].map(i => f.v.reduce((s, a) => s + a[i], 0) / k), f.v) : null;
  }
  const v = esquinasDe(q), n = v.length - 1, largos = v.slice(1).map((a, i) => dist(a, v[i]) / LADO);
  // Los lados que faltan para cerrar un anillo sobre un enlace que ya está.
  if (n > 1 && n < 7 && largos.every(l => l > .5 && l < 1.9)) {
    const [u, w] = [v[0], v[n]].map(unionHex), k = n + 1, c = u && w && dist(u, w) > 1 && hayEnlace(u, w) && medio(u, w);
    if (c && !(k === 6 && enPapel(u) && enPapel(w))) { const g = [0, 1].map(i => v.reduce((s, a) => s + a[i], 0) / k), an = rumbo(u, w) + Math.PI / 2, s = Math.sign((g[0] - c[0]) * Math.cos(an) + (g[1] - c[1]) * Math.sin(an)) * LADO / 2 / Math.tan(Math.PI / k); return anilloEn(k, [c[0] + s * Math.cos(an), c[1] + s * Math.sin(an)]); }
  }
  if (n > 1) { const r = largos.every(l => l > .55 && l < 1.9) && caminoHex(v)?.r; return r ? r.slice(1).map((b, i) => [r[i], b]) : null; }
  const [a, b] = v, l = largos[0]; if (l < .45 && !quieto || l > 1.6 && !quieto || q.some(p => distSeg(...p, a, b) > l * LADO * .12)) return null;
  // Un palo corto pegado a otros trazos sueltos es de una letra: la H de CH₃.
  const k = caja(o); if (!quieto && l < .75 && doc.objetos.some(p => { const c = p.t === 'trazo' && !p.fig && p.id !== o.id && caja(p); return c && c[0] - 8 < k[2] && c[2] + 8 > k[0] && c[1] - 8 < k[3] && c[3] + 8 > k[1]; })) return null;
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = centroHex(...m);
  // Un palo con el átomo en medio es el primero de su letra: la N o la H.
  if (!quieto && l < .9 && doc.objetos.some(p => p.enl && [[p.p[0], p.p[1]], p.p.slice(-3, -1)].some(k => dist(m, k) < LADO * .3 && dist(m, k) < Math.min(dist(a, k), dist(b, k)) * .7))) return null;
  // Junto a un enlace y a lo largo de él: enlace doble o triple.
  if (l < 1.6) for (const [s, t] of [...anilloHex(c), ...ramasHex()]) {
    const z = dist(s, t), x = (t[0] - s[0]) / z, y = (t[1] - s[1]) / z, dx = m[0] - (s[0] + t[0]) / 2, dy = m[1] - (s[1] + t[1]) / 2, fuera = dy * x - dx * y;
    if (Math.abs(giro(Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(y, x))) > (quieto ? .2 : .42) || Math.abs(dx * x + dy * y) > LADO * .3 || Math.abs(fuera) > LADO * .35 || !hayEnlace(s, t)) continue;
    const d = [1, -1].map(u => u * (Math.sign(fuera) || 1) * LADO * .17).find(d => !hayEnlace(s, t, d)); if (!d) return null;
    return [[.16, .84].map(k => [s[0] + (t[0] - s[0]) * k - y * d, s[1] + (t[1] - s[1]) * k + x * d])];
  }
  // Un carbono puede llevar más enlaces que los tres del papel: la rama sostenida se queda donde está, y lo que sigue desde su punta también.
  const [u, r] = [a, b].map(unionHex), punta = !quieto && l > .75 && l < 1.6 && ramasHex().flat().some(e => (u && dist(e, u) < 1 || r && dist(e, r) < 1) && !verticesHex(centroHex(...e)).some(k => dist(k, e) < 1));
  if ((quieto || punta) && (u || r) && !(u && r && dist(u, r) < 1)) {
    // Del vértice de un anillo que no va por el papel sale derecha hacia fuera.
    const s = !quieto && !(u && r) && salida(u || r), d = u ? rumbo(u, b) : r && rumbo(r, a); if (s && s.n === 2 && Math.abs(desvio(d, s.an)) < .45) { const c = u || r, e = [c[0] + LADO * Math.cos(s.an), c[1] + LADO * Math.sin(s.an)]; return Object.assign([u ? [c, e] : [e, c]], { rama: 1 }); }
    return Object.assign([[u || a, r || b]], { rama: 1 });
  }
  const w = l > .6 && caminoHex(v); if (!w) return null;
  // Sale de una molécula sin lado libre por ahí: mejor a pulso que saltar a otro sitio del papel.
  if (!w.unidos && l > .75 && (u || r) && !(u && r && dist(u, r) < 1)) return Object.assign([[u || a, r || b]], { rama: 1 }); const lejos = Math.max(...[0, 1].map(i => dist(v[i], w.r[i]))) / LADO;
  if (w.unidos) return lejos < .75 ? [w.r] : null;
  // El primero de una molécula: inclinado como el papel, vale en cualquier sitio; de pie puede ser un 1 o una barra, y tiene que caer sobre un lado.
  const tuerce = Math.abs(giro(Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(w.r[1][1] - w.r[0][1], w.r[1][0] - w.r[0][0])));
  if (l < .75 || tuerce > .24 || lejos > (Math.abs(w.r[0][0] - w.r[1][0]) > 1 ? 1.2 : .45)) return null;
  return [w.r];
}
/** Sustituye el trazo recién hecho por sus enlaces. Deshacer devuelve antes el trazo tal como se dibujó. */
function acomodar(id, quieto) {
  const o = obj(id); if (!o || o.m || o.en) return; const ls = enlacesDe(o, quieto); if (!ls) return;
  const { p, fig, g, ...estilo } = o; poner(conEnlaces(ls, estilo, id, tramo(p, p[0], p[1])[2]));
}
/** La pizarra con los enlaces `ls` puestos en lugar del trazo `id`, unidos en un grupo con la molécula que tocan. */
function conEnlaces(ls, estilo, id, m = .5) {
  const sueltos = doc.objetos.filter(q => q.t === 'trazo' && !q.fig && !q.m && q.id !== id).map(caja), red = v => Math.round(v * 100) / 100;
  // El enlace se para antes de la letra que ya ocupe su extremo.
  const hasta = (a, b) => { let k = 0; const en = () => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; while (k < .4 && sueltos.some(c => { const [x, y] = en(); return x > c[0] - 6 && x < c[2] + 6 && y > c[1] - 6 && y < c[3] + 6; })) k += .05; return en(); };
  const puntos = ls.c ? [Array.from({ length: 49 }, (_, i) => [red(ls.c[0] + LADO * .58 * Math.cos(i * Math.PI / 24)), red(ls.c[1] + LADO * .58 * Math.sin(i * Math.PI / 24)), m]).flat()]
    : ls.filter(([a, b]) => ls.length < 2 || !hayEnlace(a, b)).map(([a, b]) => tramo([...hasta(a, b).map(red), m], ...hasta(b, a)));
  const toques = ls.c ? verticesHex(ls.c) : ls.flat(), suyos = doc.objetos.filter(q => q.enl && toques.some(v => toca(q, ...v, LADO * .25))), g = suyos.find(q => q.g)?.g || nid(), gs = new Set(suyos.map(q => q.g).filter(Boolean)), s = new Set(suyos);
  const nuevos = puntos.map(p => ({ t: 'trazo', ...estilo, id: nid(), p, fig: 1, enl: 1, ...ls.rama && { rama: 1 }, g }));
  return [...doc.objetos.flatMap(q => q.id === id ? nuevos : s.has(q) || gs.has(q.g) ? [q.g === g ? q : { ...q, g }] : [q]), ...id ? [] : nuevos];
}
/** Los trazos escritos junto a los enlaces `ms`, como CH₃ u OH: son del dibujo, no una cuenta. */
function rotulos(ms = doc.objetos.filter(o => o.enl)) {
  const r = new Set(), frente = ms.map(o => [caja(o), LADO * .5]);
  let quedan = frente.length ? doc.objetos.filter(o => { const c = o.t === 'trazo' && !o.fig && !o.m && caja(o); return c && Math.max(c[2] - c[0], c[3] - c[1]) < LADO * 1.5; }) : [];
  while (frente.length && quedan.length) { const [c, d] = frente.pop(); quedan = quedan.filter(o => { const k = caja(o); if (k[0] - d > c[2] || k[2] + d < c[0] || k[1] - d > c[3] || k[3] + d < c[1]) return true; r.add(o.id); frente.push([k, LADO * .25]); return false; }); }
  return r;
}

// ---------------------------------------------------------------- Anillos de 3 a 7 lados
const LADOS = [3, 4, 5, 6, 7], medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rumbo = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** Diferencia entre dos direcciones, de -180° a 180°. */
const desvio = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const enPapel = a => verticesHex(centroHex(...a)).some(k => dist(k, a) < 1);
/** Hacia dónde queda libre el átomo `a`: al lado contrario de sus enlaces. Sin enlaces, null. */
function salida(a, ls = lineas()) {
  const v = ls.flatMap(l => dist(l.a, a) < LADO * .2 ? [rumbo(l.a, l.b)] : dist(l.b, a) < LADO * .2 ? [rumbo(l.b, l.a)] : []); if (!v.length) return null;
  const x = v.reduce((s, r) => s + Math.cos(r), 0), y = v.reduce((s, r) => s + Math.sin(r), 0); return { n: v.length, an: Math.hypot(x, y) > .2 ? Math.atan2(-y, -x) : v[0] + Math.PI / 2 };
}
/** Los lados de un anillo regular de `k` con el centro cerca de `m`. Comparte el enlace o el átomo que tenga al lado; `v` son las esquinas dibujadas. Con `fuera`, solo si puede unirse a algo que no va por el papel. */
function anilloEn(k, m, v = [], fuera) {
  const R = LADO / 2 / Math.sin(Math.PI / k), ap = R * Math.cos(Math.PI / k), ls = lineas();
  const pon = (c, an) => { const t = Array.from({ length: k }, (_, i) => [c[0] + R * Math.cos(an + 2 * Math.PI * i / k), c[1] + R * Math.sin(an + 2 * Math.PI * i / k)]); return Object.assign(t.map((a, i) => [a, t[(i + 1) % k]]), { rama: 1 }); };
  let mejor = null, z = LADO * .4;
  for (const { a, b, l } of ls) {
    if (Math.abs(l - LADO) > LADO * .1 || fuera && enPapel(a) && enPapel(b)) continue;
    const [x, y] = medio(a, b), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, d = (m[1] - y) * ux - (m[0] - x) * uy, s = Math.sign(d) || 1, e = Math.hypot(Math.abs(d) - ap, (m[0] - x) * ux + (m[1] - y) * uy);
    if (e < z) { z = e; mejor = [[x - uy * ap * s, y + ux * ap * s], a]; }
  }
  if (mejor) return pon(mejor[0], rumbo(...mejor));
  z = LADO * .3; for (const a of ls.flatMap(l => [l.a, l.b])) for (const w of v) if (dist(a, w) < z && !(fuera && enPapel(a))) { z = dist(a, w); mejor = a; }
  if (mejor) { let an = rumbo(mejor, m); const s = salida(mejor, ls); if (s && Math.abs(desvio(an, s.an)) < .5) an = s.an; return pon([mejor[0] + R * Math.cos(an), mejor[1] + R * Math.sin(an)], an + Math.PI); }
  if (fuera) return null;
  // Suelto: girado como se dibujó, y derecho si casi lo estaba.
  const paso = 2 * Math.PI / k, base = Math.PI / 2 + Math.PI / k, resto = a => { const r = ((a - base) % paso + paso) % paso; return r > paso / 2 ? r - paso : r; };
  if (!v.length) return pon(m, base);
  const gira = Math.atan2(v.reduce((s, a) => s + Math.sin(k * (rumbo(m, a) - base)), 0), v.reduce((s, a) => s + Math.cos(k * (rumbo(m, a) - base)), 0)) / k;
  const recto = [0, Math.PI, Math.PI / 2, -Math.PI / 2].map(resto2 => resto(base + resto2)).sort((a, b) => Math.abs(gira - a) - Math.abs(gira - b))[0]; return pon(m, base + (Math.abs(gira - recto) < .22 ? recto : gira));
}

// ---------------------------------------------------------------- Símbolos: cuñas, flechas, pares y cargas
/** Cada uno es un trazo con `esp`: sus puntos dicen dónde va, y aquí se le da la forma. */
const PIEZAS = [...LADOS.map(k => ['a' + k, tr`Anillo de ${k} lados`]), 0, ['cuna', tr`Cuña: el enlace sale del papel`], ['rayas', tr`Rayas: el enlace entra en el papel`], 0, ['res', tr`Resonancia`], ['curva', tr`Flecha curva: mueve electrones`], ['par', tr`Par libre`], ['mas', tr`Carga positiva`], ['menos', tr`Carga negativa`]];
let pieza = 'a6';
const cerrada = (r, v) => { v.forEach((a, i) => i ? r.lineTo(...a) : r.moveTo(...a)); r.closePath(); };
function ruta(o) {
  const r = new Path2D(), p = o.p, w = o.w, a = [p[0], p[1]], b = p.slice(-3, -1), l = dist(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], en = (t, d) => [a[0] + u[0] * t - u[1] * d, a[1] + u[1] * t + u[0] * d];
  const barra = (t0, t1, d0, d1) => cerrada(r, [en(t0, d0), en(t1, d0), en(t1, d1), en(t0, d1)]);
  /** Punta de flecha en `q`, mirando hacia `an`. */
  const punta = (q, an, k) => cerrada(r, [q, ...[1, -1].map(s => [q[0] - k * Math.cos(an) - s * k * .42 * Math.sin(an), q[1] - k * Math.sin(an) + s * k * .42 * Math.cos(an)])]);
  const ancho = Math.max(w * 1.2, l * .1), k = 7 + w * 2;
  if (o.esp === 'cuna') cerrada(r, [en(0, -w * .3), en(l, -ancho), en(l, ancho), en(0, w * .3)]);
  else if (o.esp === 'rayas') { const n = Math.max(5, Math.round(l / 8)); for (let i = 0; i < n; i++) { const t = l * (i + .5) / (n - .5), d = w * .3 + ancho * t / l; barra(t - w * .32, t + w * .32, -d, d); } }
  else if (o.esp === 'res') { barra(k * .8, l - k * .8, -w * .4, w * .4); punta(b, Math.atan2(u[1], u[0]), k); punta(a, Math.atan2(-u[1], -u[0]), k); }
  else if (o.esp === 'curva') {
    const q = []; for (let i = 0; i < p.length; i += 3) q.push([p[i], p[i + 1]]); let i = q.length - 1; while (i > 1 && dist(q[i], b) < k * .8) i--; const v = q.slice(0, i + 1), lado = s => v.map((c, j) => { const an = rumbo(v[Math.max(0, j - 1)], v[Math.min(v.length - 1, j + 1)]); return [c[0] - s * w * .4 * Math.sin(an), c[1] + s * w * .4 * Math.cos(an)]; });
    cerrada(r, [...lado(-1), ...lado(1).reverse()]); punta(b, rumbo(q[i], b), k);
  }
  else if (o.esp === 'par') for (const [x, y] of [a, b]) { r.moveTo(x + w * .8, y); r.arc(x, y, w * .8, 0, 7); r.closePath(); }
  else { const g = Math.max(.7, w * .22), R = l / 2, m = medio(a, b); r.arc(...m, R, 0, 2 * Math.PI); r.closePath(); r.moveTo(m[0] + R - 2 * g, m[1]); r.arc(...m, R - 2 * g, 2 * Math.PI, 0, true); r.closePath(); barra(R * .45, R * 1.55, -g, g); if (o.esp === 'mas') barra(R - g, R + g, -R * .55, R * .55); }
  return r;
}
/** Los objetos de la pizarra tras usar la pieza elegida de `a` a (x, y), o null si ahí no hace nada. */
function conPieza(a, x, y, quieto) {
  const estilo = { c: color, w: grosorDe('lapiz') }, de = [a.x, a.y], q = quieto ? de : [x, y], m = .5, nuevo = (esp, p, mas) => [...doc.objetos, { id: nid(), t: 'trazo', p: p.map((v, i) => i % 3 < 2 ? Math.round(v * 100) / 100 : v), ...estilo, fig: 1, esp, ...mas }];
  if (/^a\d$/.test(pieza)) {
    const k = +pieza[1], ls = lineas(), at = ls.flatMap(l => [l.a, l.b]).filter(b => dist(b, q) < LADO * .25)[0], s = at && salida(at, ls), en = !at && ls.filter(l => distSeg(...q, l.a, l.b) < LADO * .3).sort((l, j) => distSeg(...q, l.a, l.b) - distSeg(...q, j.a, j.b))[0]; let c = q;
    if (at) { const R = LADO / 2 / Math.sin(Math.PI / k); return conEnlaces(k === 6 && enPapel(at) && vecinosHex(at).filter(v => !hayEnlace(at, v)).length > 1 ? anilloHex(centroHex(at[0] + LADO * Math.cos(s.an), at[1] + LADO * Math.sin(s.an))) : anilloEn(k, [at[0] + R * Math.cos(s.an), at[1] + R * Math.sin(s.an)], [at]), estilo); }
    if (en) { const ap = LADO / 2 / Math.tan(Math.PI / k), v = medio(en.a, en.b), an = rumbo(en.a, en.b) + Math.PI / 2, lados = [1, -1].map(s => [v[0] + s * ap * Math.cos(an), v[1] + s * ap * Math.sin(an)]), libre = c => !ls.some(l => l !== en && dist(medio(l.a, l.b), c) < ap * 1.05); lados.sort((a, b) => libre(b) - libre(a) || dist(a, q) - dist(b, q)); c = lados[0]; if (k === 6 && enPapel(en.a) && enPapel(en.b)) return conEnlaces(anilloHex(centroHex(...c)), estilo); }
    return conEnlaces(k === 6 && !en ? anilloHex(centroHex(...q)) : anilloEn(k, c), estilo);
  }
  if (pieza === 'cuna' || pieza === 'rayas') {
    const ls = lineas(), l = quieto ? ls.filter(l => distSeg(...q, l.a, l.b) < LADO * .3).sort((l, j) => distSeg(...q, l.a, l.b) - distSeg(...q, j.a, j.b))[0] : ls.find(l => distSeg(...medio(de, q), l.a, l.b) < LADO * .3 && Math.abs(giro(rumbo(de, q), rumbo(l.a, l.b))) < .4);
    if (l) {
      if (l.n > 1) return null; const o = l.o, da = p => { const r = []; for (let i = p.length - 3; i >= 0; i -= 3) r.push(...p.slice(i, i + 3)); return r; }, { esp, gir, ...liso } = o, vecinos = p => ls.filter(j => dist(j.a, p) < LADO * .2 || dist(j.b, p) < LADO * .2).length;
      // Un toque la pone, con la punta en el átomo que más enlaces tiene; otro le da la vuelta y otro la quita.
      const n = !quieto ? { ...liso, esp: pieza, p: dist(l.b, de) < dist(l.a, de) ? da(o.p) : o.p } : esp !== pieza ? { ...liso, esp: pieza, p: !esp && vecinos(l.b) > vecinos(l.a) ? da(o.p) : o.p } : !gir ? { ...o, p: da(o.p), gir: 1 } : liso;
      return doc.objetos.map(v => v === o ? n : v);
    }
    const largo = dist(de, q) / LADO; if (quieto || largo < .45 || largo > 2.5) return null; const o = { id: '', t: 'trazo', p: tramo([...de, m], ...q), ...estilo }; let r = enlacesDe(o); if (!r || r.length !== 1) { const [u, v] = [de, q].map(unionHex); r = Object.assign([[u || de, v && !(u && dist(u, v) < 1) ? v : q]], { rama: 1 }); }
    return conEnlaces(r, { ...estilo, esp: pieza });
  }
  if (pieza === 'res') { const l = dist(de, q); let b = q, s = de; if (quieto || l < 30) { s = [de[0] - LADO * .7, de[1]]; b = [de[0] + LADO * .7, de[1]]; } else for (const an of [0, Math.PI / 2]) if (Math.abs(giro(rumbo(de, q), an)) < .15) b = an ? [de[0], q[1]] : [q[0], de[1]]; return nuevo('res', [...s, m, ...b, m]); }
  if (pieza === 'curva') {
    const l = dist(de, q); if (quieto || l < 12) return null; const n = [-(q[1] - de[1]) / l, (q[0] - de[0]) / l]; let d = 0; for (let i = 0; i < a.p.length; i += 3) { const s = (a.p[i] - de[0]) * n[0] + (a.p[i + 1] - de[1]) * n[1]; if (Math.abs(s) > Math.abs(d)) d = s; }
    if (Math.abs(d) < l * .12) d = l * .35 * (n[1] > 0 ? -1 : 1); const c = medio(de, q), t = [c[0] + n[0] * d * 2, c[1] + n[1] * d * 2];
    return nuevo('curva', Array.from({ length: 25 }, (_, i) => { const k = i / 24, f = j => (1 - k) ** 2 * de[j] + 2 * k * (1 - k) * t[j] + k * k * q[j]; return [f(0), f(1), m]; }).flat());
  }
  // Un par o una carga son de la molécula que tienen al lado, y se mueven con ella.
  const cerca = [...lineas().flatMap(l => [l.a, l.b].map(p => ({ c: [...p, ...p], g: l.o.g }))), ...[...rotulos()].map(i => ({ c: caja(obj(i)) }))].map(k => ({ ...k, d: lejosDe(k.c, q) })).filter(k => k.d < LADO * .9).sort((a, b) => a.d - b.d), g = cerca.find(k => k.g)?.g, c = cerca[0]?.c, r = pieza === 'par' ? 4.5 : 8;
  const depie = pieza === 'par' && c && Math.max(c[0] - q[0], q[0] - c[2]) > Math.max(c[1] - q[1], q[1] - c[3]); return nuevo(pieza, depie ? [q[0], q[1] - r, m, q[0], q[1] + r, m] : [q[0] - r, q[1], m, q[0] + r, q[1], m], g && { g });
}
const lejosDe = (c, [x, y]) => Math.hypot(Math.max(c[0] - x, 0, x - c[2]), Math.max(c[1] - y, 0, y - c[3]));
function mueve(a, x, y) { a.p.push(x, y, .5); const n = conPieza(a, x, y, false); limpiaViva(); mundoViva(); if (n) { const s = new Set(doc.objetos); for (const o of n) if (!s.has(o)) pintaTrazo(cv, o); } }
function suelta(a, x, y, quieto) { limpiaViva(); const n = conPieza(a, x, y, quieto); if (n && n.some((o, i) => o !== doc.objetos[i])) poner(n); else if (quieto && pieza === 'curva') aviso(tr`Arrastra desde los electrones hasta donde van`); }
/** La pieza en pequeño, como icono. */
function muestra(k) {
  const l = document.createElement('canvas'), g = l.getContext('2d'); l.width = 72; l.height = 56; l.className = 'onda'; g.scale(2, 2); g.fillStyle = g.strokeStyle = tinta('auto'); g.lineWidth = 1.7; g.lineJoin = 'round';
  if (/^a\d/.test(k)) { const n = +k[1]; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(18 + 10 * Math.cos(Math.PI / 2 + Math.PI / n + 2 * Math.PI * i / n), 14.5 + 10 * Math.sin(Math.PI / 2 + Math.PI / n + 2 * Math.PI * i / n)); g.closePath(); g.stroke(); return l; }
  const p = { cuna: [6, 22, 0, 30, 6, 0], rayas: [6, 22, 0, 30, 6, 0], res: [4, 14, 0, 32, 14, 0], par: [13, 14, 0, 23, 14, 0], mas: [9, 14, 0, 27, 14, 0], menos: [9, 14, 0, 27, 14, 0], curva: Array.from({ length: 13 }, (_, i) => [5 + i * 2.1, 22 - 60 * i / 12 * (1 - i / 12), 0]).flat() }[k], w = { cuna: 3, rayas: 2.2, par: 3.6, mas: 3.4, menos: 3.4 }[k] || 1.4;
  if (k === 'cuna' || k === 'rayas') { g.translate(18, 14); g.scale(1, 1.5); g.translate(-18, -14); } g.fill(ruta({ p, w, esp: k })); return l;
}
function opcionesQuim(o) { for (const q of PIEZAS) if (!q) o.append(document.createElement('hr')); else boton(o, q[1], () => { pieza = q[0]; opciones(); }, { ico: 'x', pulsado: pieza === q[0] }).replaceChildren(muestra(q[0])); }

// ---------------------------------------------------------------- La molécula: átomos, enlaces y letras
/** Los enlaces como líneas { o, a, b, l, n }: `n` es 2 o 3 si lleva otras al lado. */
function lineas() {
  const r = []; for (const o of doc.objetos) if (o.enl) { const a = [o.p[0], o.p[1]], b = o.p.slice(-3, -1), l = dist(a, b), c = caja(o); if (l > (c[2] - c[0] + c[3] - c[1]) * .3) r.push({ o, a, b, l, n: 1, os: [o] }); }
  const v = []; for (const k of r.sort((a, b) => b.l - a.l)) {
    const j = v.find(j => { if (Math.abs(giro(rumbo(k.a, k.b), rumbo(j.a, j.b))) > .15) return false; const m = medio(k.a, k.b), c = medio(j.a, j.b), x = (j.b[0] - j.a[0]) / j.l, y = (j.b[1] - j.a[1]) / j.l; return Math.abs((m[0] - c[0]) * x + (m[1] - c[1]) * y) < j.l * .3 && Math.abs((m[1] - c[1]) * x - (m[0] - c[0]) * y) < j.l * .3; });
    if (j) { const m = medio(k.a, k.b); if (distSeg(...m, j.a, j.b) > j.l * .05) j.n++; j.os.push(k.o); } else v.push(k);
  }
  return v;
}
/** Grupos que se escriben de una vez: [estructura, enlaces que esperan, carga que necesitan]. El primer átomo es el que se une. */
const GRUPOS = {
  COOH: ['C(=O)O'], HOOC: ['C(=O)O'], CO2H: ['C(=O)O'], HO2C: ['C(=O)O'], CHO: ['C=O'], OHC: ['C=O'], CO: ['C=O', 2], CN: ['C#N'], NC: ['C#N'], NO: ['N=O'], NO2: ['N(=O)=O'], O2N: ['N(=O)=O'], SO3H: ['S(=O)(=O)O'], HO3S: ['S(=O)(=O)O'], SO2: ['S(=O)=O', 2],
  COO: ['C(=O)O', 1, -1], OOC: ['C(=O)O', 1, -1], CO2: ['C(=O)O', 1, -1], OCH3: ['OC'], H3CO: ['OC'], OMe: ['OC'], CH2OH: ['CO'], HOCH2: ['CO'], CH2CH3: ['CC'], CH3CH2: ['CC'], H3CCH2: ['CC'], C2H5: ['CC'], Et: ['CC'], Me: ['C'], OCH2CH3: ['OCC'], OC2H5: ['OCC'], OEt: ['OCC'],
  COOCH3: ['C(=O)OC'], CO2CH3: ['C(=O)OC'], COCH3: ['C(=O)C'], OCOCH3: ['OC(=O)C'], CONH2: ['C(=O)N'], NHCH3: ['NC'], NCH3: ['NC', 2], CH2NH2: ['CN'], CF3: ['C(F)(F)F'], CCl3: ['C(Cl)(Cl)Cl'], CH2Cl: ['CCl'], CH2Br: ['CBr'], COCl: ['C(=O)Cl'], ONa: ['O[Na]'], MgBr: ['[Mg]Br'], MgCl: ['[Mg]Cl'], Ph: ['C1=CC=CC=C1'],
};
const SIMPLE = /^(?:H(\d?))?(Cl|Br|Si|Na|Li|Mg|C|N|O|S|P|B|F|I|K)(?:H(\d?))?$/;
const VALENCIA = { H: [1], C: [4], N: [3], O: [2], S: [2, 4, 6], P: [3, 5], B: [3], Si: [4], F: [1], Cl: [1], Br: [1], I: [1], Na: [1], K: [1], Li: [1], Mg: [2] }, MASA = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, S: 32.06, P: 30.974, B: 10.81, Si: 28.085, F: 18.998, Cl: 35.45, Br: 79.904, I: 126.904, Na: 22.99, K: 39.098, Li: 6.94, Mg: 24.305 };
const limpio = t => t.replace(/[₀-₉]/g, k => '₀₁₂₃₄₅₆₇₈₉'.indexOf(k)).replace(/[\s_{}^]/g, ''), vale = t => t === 'H' || t === 'R' || Object.hasOwn(GRUPOS, t) || SIMPLE.test(t) && !/^H\d?.+H\d?$/.test(t);
/** Una estructura escrita como SMILES: { at: [{ el, h, q }], en: [[i, j, orden]] }, con los H que faltan. `libres` son los enlaces que espera el primer átomo. */
function deSmiles(s, libres = 0) {
  const at = [], en = [], pila = [], anillos = {}; let ult = -1, n = 1;
  for (const [t, , el] of s.matchAll(/(\[?(Cl|Br|Si|Na|Mg|Li|[CNOSPFIBK])\]?)|[=#()\d]/g)) {
    if (el) { at.push({ el, q: 0 }); if (ult >= 0) en.push([ult, at.length - 1, n]); ult = at.length - 1; n = 1; }
    else if (t === '=') n = 2; else if (t === '#') n = 3; else if (t === '(') pila.push(ult); else if (t === ')') ult = pila.pop();
    else if (anillos[t]) { en.push([anillos[t][0], ult, Math.max(n, anillos[t][1])]); delete anillos[t]; n = 1; } else { anillos[t] = [ult, n]; n = 1; }
  }
  at.forEach((a, i) => { const s = en.reduce((s, e) => s + (e[0] === i || e[1] === i ? e[2] : 0), i ? 0 : libres); a.h = Math.max(0, (VALENCIA[a.el].find(v => v >= s) ?? s) - s); }); return { at, en };
}
/** Un trazo de una sola vuelta cerrada, casi redonda: el lector no ve una O cuando va sola. */
function redondo1(o) {
  const c = caja(o), w = c[2] - c[0], h = c[3] - c[1], p = o.p, n = p.length; if (n < 24 || Math.min(w, h) < Math.max(w, h) * .55 || Math.hypot(p[0] - p[n - 3], p[1] - p[n - 2]) > Math.max(w, h) * .4) return false;
  let A = 0, l = 0; for (let i = 0; i < n; i += 3) { const j = (i + 3) % n; A += p[i] * p[j + 1] - p[j] * p[i + 1]; l += Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]); } return Math.abs(A) * 2 * Math.PI > l * l * .72;
}
const leidos = new Map(), claveLetras = os => 'q:' + os.map(o => o.id).join(',');
/** Lo que dicen unas letras según las lecturas del motor, o null si no está claro. */
function elegida(v) {
  const s = new Map(); for (const [t, p] of v || []) { const k = limpio(t); if (vale(k)) { const q = s.get(k) || { m: 0, s: 0 }; q.m = Math.max(q.m, p); q.s += p; s.set(k, q); } }
  const [a, b] = [...s].sort((a, b) => b[1].s - a[1].s); return a && (a[1].m >= .25 || a[1].s >= .2) && (!b || a[1].s > b[1].s * 2) ? a[0] : null;
}
/** Las letras, cargas y flechas escritas a mano junto a los enlaces. */
function escritos(L) {
  let os = [...rotulos()].map(obj); const e = L / LADO, ex = o => [[o.p[0], o.p[1]], o.p.slice(-3, -1)], largo = o => dist(...ex(o)), mide = o => { const c = caja(o); return Math.max(c[2] - c[0], c[3] - c[1]); };
  const recto = o => { const [a, b] = ex(o), l = dist(a, b); for (let i = 0; i < o.p.length; i += 3) if (distSeg(o.p[i], o.p[i + 1], a, b) > l * .15 + 1) return false; return l > 5 * e; };
  const cargas = [], pega = (o, d) => os.filter(q => q !== o && tocan(caja(o), caja(q), d, d)), raya = (o, v) => { const [a, b] = ex(o), x = Math.abs(a[0] - b[0]), y = Math.abs(a[1] - b[1]); return recto(o) && largo(o) < L * .32 && (v ? x < y * .4 : y < x * .4); }, centro = o => { const c = caja(o); return [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]; };
  os = os.filter(o => mide(o) > 5 * e); const fuera = new Set();
  for (const o of os) if (raya(o)) {
    let t = pega(o, 1.5 * e); const aro = t.find(q => redondo1(q) && mide(q) < L * .5 && dist(centro(q), centro(o)) < L * .1); if (aro) t = t.filter(q => q !== aro); const p = t.length === 1 && raya(t[0], true) && dist(centro(t[0]), centro(o)) < L * .09 && t[0];
    if (t.length && !p) continue; cargas.push({ p: centro(o), q: p ? 1 : -1, os: [o, p, aro].filter(Boolean) }); for (const k of [o, p, aro]) fuera.add(k);
  }
  let gs = [];
  for (const o of os) if (!fuera.has(o)) { let g = { c: caja(o), os: [o], h: mide(o) }; const lejos = []; for (const q of gs) { const h = Math.max(g.h, q.h); if (tocan(g.c, q.c, h * .42, h * .16)) g = { c: unir(g.c, q.c), os: [...q.os, ...g.os], h }; else lejos.push(q); } gs = [...lejos, g]; }
  // Un + grande entre dos moléculas es el de la reacción, y dos rayas, un igual.
  const signo = g => { const [a, b] = g.os; return g.os.length === 2 && [a, b].every(recto) && (raya({ ...a, p: a.p.map(v => v * .4) }) || raya({ ...b, p: b.p.map(v => v * .4) })) && dist(centro(a), centro(b)) < g.h * .25; };
  // Una flecha curva a lápiz: un trazo largo y arqueado, con la cabeza en una punta.
  const flecha = g => { const m = g.os.find(o => mide(o) > L * .55); if (!m || g.os.length < 2 || g.os.length > 3 || recto(m) && !raya({ ...m, p: m.p.map((v, i) => i % 3 === 2 ? v : v * .1) })) return false; return ex(m).some(p => g.os.every(o => o === m || mide(o) < L * .35 && lejosDe(caja(o), p) < 6 * e)); };
  // Lo que va a la altura de las letras no es una carga, sino parte de ellas.
  return { gs: gs.filter(g => !flecha(g) && !signo(g)), cargas };
}
/** Lee la pizarra entera: una entrada por molécula, con su fórmula o con el motivo de no tenerla. */
async function analiza() {
  const ls = lineas(); if (!ls.length) return []; const vistos = new Set(doc.objetos.map(o => o.id)), L = ls.map(l => l.l).sort((a, b) => a - b)[ls.length >> 1];
  let at = []; const atomo = (p, l) => { let a = at.find(a => dist(a.p, p) < .22 * Math.max(l, a.l)); if (!a) at.push(a = { p, l, q: 0, ls: [], os: [] }); return a; };
  for (const l of ls) { l.x = atomo(l.a, l.l); l.y = atomo(l.b, l.l); l.x.ls.push(l); l.y.ls.push(l); }
  const { gs, cargas } = escritos(L), letras = [...gs.map(g => ({ c: g.c, os: g.os })), ...doc.objetos.filter(o => o.t === 'texto' && vale(limpio(o.texto))).map(o => ({ c: caja(o), os: [o], t: limpio(o.texto) }))];
  for (const g of letras) {
    const v = at.map(a => ({ a, d: lejosDe(g.c, a.p) })).filter(k => k.d < L * .5).sort((a, b) => a.d - b.d); if (!v.length) continue; const a = v[0].a;
    // Los enlaces que se pararon antes de la letra son del mismo átomo.
    for (const { a: b, d } of v.slice(1)) if (d < L * .22 && b.ls.length === 1 && !b.c && !a.ls.includes(b.ls[0]) && a.ls.length < 4) { const l = b.ls[0]; if (l.x === b) l.x = a; else l.y = a; a.ls.push(l); at = at.filter(k => k !== b); }
    a.c = a.c ? unir(a.c, g.c) : g.c; a.os.push(...g.os); a.t = a.t || g.t; a.varios = a.varios || !!g.t && a.os.length > 1;
  }
  const signos = [...cargas, ...doc.objetos.filter(o => o.esp === 'mas' || o.esp === 'menos').map(o => ({ p: medio([o.p[0], o.p[1]], o.p.slice(-3, -1)), q: o.esp === 'mas' ? 1 : -1, os: [o], lejos: 1 }))];
  for (const k of signos) { const v = at.map(a => ({ a, d: lejosDe(a.c || [...a.p, ...a.p], k.p) })).filter(v => v.d < L * (k.lejos ? .75 : .45)).sort((a, b) => a.d - b.d)[0]; if (v) { v.a.q += k.q; v.a.cs = [...(v.a.cs || []), ...k.os]; } }
  const con = at.filter(a => a.os.length); for (const a of con) { a.k = claveLetras(a.os); if (a.varios) a.t = null; else if (!a.t) a.t = a.os.length === 1 && redondo1(a.os[0]) ? 'O' : undefined; }
  const faltan = con.filter(a => a.t === undefined && !leidos.has(a.k)); 
  if (faltan.length) { const r = await pedir('/api/quimica', { grupos: faltan.map(a => a.os.map(o => o.p.filter((_, i) => i % 3 < 2))) }); faltan.forEach((a, i) => leidos.set(a.k, r.grupos[i])); }
  for (const a of con) { const n = a.os[0], palo = a.os.length === 1 && n.t === 'trazo' && (() => { const c = caja(n); return c[2] - c[0] < (c[3] - c[1]) * .3; })(); if (a.t === undefined) a.t = palo ? null : elegida(leidos.get(a.k)); const m = doc.correcciones['q:' + a.k]; if (m) a.t = vale(limpio(m)) ? limpio(m) : null; }
  // Una sola molécula por cada grupo de átomos unidos.
  const r = [], queda = new Set(at); while (queda.size) { const m = new Set([queda.values().next().value]); for (const a of m) for (const l of a.ls) { m.add(l.x); m.add(l.y); } m.forEach(a => queda.delete(a)); const u = molecula([...m], ls); if (u) r.push({ ...u, vistos }); } return r;
}
function molecula(at, todas) {
  const en = [...new Set(at.flatMap(a => a.ls))], os = [...new Set([...en.flatMap(l => l.os), ...at.flatMap(a => [...a.os, ...(a.cs || [])])])], malos = [], hay = en.length > 1 || at.some(a => a.c); let motivo = null; const falla = t => { motivo ||= t; };
  if (!hay) return null;
  if (at.some(a => a.os.length && a.t === null)) falla(tr`No leo bien unas letras. Escríbelas aquí y sale la fórmula.`); if (at.some(a => a.t === 'R')) falla(tr`Con R no hay una sola fórmula.`);
  if (at.some(a => en.some(l => l.x !== a && l.y !== a && distSeg(...a.p, l.a, l.b) < l.l * .08))) falla(tr`Un enlace acaba en medio de otro.`);
  // El círculo del benceno son dobles alternos: cada átomo del anillo con uno y solo uno.
  const aro = new Set(); for (const o of doc.objetos) if (o.enl && !todas.some(l => l.os.includes(o))) { const c = caja(o), m = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], ra = (c[2] - c[0]) / 2, v = en.filter(l => Math.abs(dist(medio(l.a, l.b), m) - ra * 1.493) < ra * .3); if (v.length) { os.push(o); if (v.length === 6) v.forEach(l => aro.add(l)); else falla(tr`El círculo no encaja en ese anillo.`); } }
  const orden = new Map(en.map(l => [l, l.n]));
  if (aro.size) {
    const suma = a => a.ls.reduce((s, l) => s + l.n, 0), libres = new Set([...aro].flatMap(l => [l.x, l.y]).filter(a => !a.ls.some(l => l.n > 1) && (!a.c || a.t === 'C' || a.t === 'CH' || a.t === 'HC' || a.t === 'N' && suma(a) === 2 + a.q)));
    const busca = () => { if (!libres.size) return true; let a, v; for (const k of libres) { const w = k.ls.filter(l => aro.has(l) && libres.has(l.x) && libres.has(l.y)); if (!v || w.length < v.length) { a = k; v = w; } } for (const l of v) { libres.delete(l.x); libres.delete(l.y); orden.set(l, 2); if (busca()) return true; orden.set(l, 1); libres.add(l.x); libres.add(l.y); } return false; };
    if (!busca()) falla(tr`El círculo no encaja en ese anillo.`);
  }
  // Cada átomo dibujado, con lo que lleve escrito, pasa a ser uno o varios del grafo.
  const g = { at: [], en: [] }, de = new Map();
  for (const a of at) {
    const s = a.ls.reduce((s, l) => s + orden.get(l), 0), i = g.at.length, simple = a.t && SIMPLE.exec(a.t); de.set(a, i); const mal = n => malos.push({ p: a.c ? [(a.c[0] + a.c[2]) / 2, (a.c[1] + a.c[3]) / 2] : a.p, n, ids: a.ls.map(l => l.o.id) });
    if (a.c && a.t === null || a.t === 'R') { g.at.push({ el: 'C', h: 0, q: 0 }); continue; }
    if (a.t && Object.hasOwn(GRUPOS, a.t)) { const [f, v = 1, q = 0] = GRUPOS[a.t], k = deSmiles(f, v); if (q) { k.at.at(-1).h = 0; k.at.at(-1).q = q; } if (k.at[0].el === 'C' && s > v) mal(4 - v + s); if (s !== v || a.q !== q) falla(tr`A «${a.t}» le falta o le sobra un enlace, un H o una carga.`); g.at.push(...k.at); g.en.push(...k.en.map(([x, y, n]) => [x + i, y + i, n])); continue; }
    const el = !a.c ? 'C' : a.t === 'H' ? 'H' : simple[2], H = simple && (simple[1] ?? simple[3]), h = !a.c ? Math.max(0, 4 - Math.abs(a.q) - s) : H === undefined || H === null ? 0 : +(H || 1), v = s + h; g.at.push({ el, h, q: a.q });
    if (el === 'C' && v > 4) mal(v);
    const cambia = 'CSi'.includes(el) ? -Math.abs(a.q) : 'NOSPFClBrI'.includes(el) ? a.q : -a.q, nitro = el === 'N' && v === 5 && a.ls.filter(l => orden.get(l) === 2 && (l.x === a ? l.y : l.x).t === 'O').length === 2;
    if (!VALENCIA[el].some(k => k + cambia === v) && !nitro) falla(tr`A «${a.c ? a.t : 'C'}» le falta o le sobra un enlace, un H o una carga.`);
  }
  for (const l of en) g.en.push([de.get(l.x), de.get(l.y), orden.get(l)]);
  const letras = at.filter(a => a.os.length).map(a => ({ k: 'q:' + a.k, t: a.t, x: a.c[0] })).sort((a, b) => a.x - b.x), base = { mol: 1, os, letras, malos, caja: unirCajas(os.map(caja)), ids: ['q' + en.map(l => l.o.id).join(',')] };
  if (motivo || malos.length) return { ...base, motivo };
  const n = {}; let q = 0; for (const a of g.at) { n[a.el] = (n[a.el] || 0) + 1; if (a.h) n.H = (n.H || 0) + a.h; q += a.q; }
  const orde = Object.keys(n).sort((a, b) => { const k = e => n.C ? e === 'C' ? '0' : e === 'H' ? '1' : e : e; return k(a) < k(b) ? -1 : 1; }), formula = orde.map(e => [e, n[e]]); return { ...base, formula, q, masa: formula.reduce((s, [e, k]) => s + MASA[e] * k, 0), g };
}

// ---------------------------------------------------------------- Nombres de las comunes
// [estructura, español, inglés, ruso, alemán, francés]
const NOMBRES = [
  ["CC", "etano", "ethane", "этан", "Ethan", "éthane"],
  ["CCC", "propano", "propane", "пропан", "Propan", "propane"],
  ["CCCC", "butano", "butane", "бутан", "Butan", "butane"],
  ["CC(C)C", "isobutano (2-metilpropano)", "isobutane (2-methylpropane)", "изобутан (2-метилпропан)", "Isobutan (2-Methylpropan)", "isobutane (2-méthylpropane)"],
  ["CCCCC", "pentano", "pentane", "пентан", "Pentan", "pentane"],
  ["CCC(C)C", "isopentano (2-metilbutano)", "isopentane (2-methylbutane)", "изопентан (2-метилбутан)", "Isopentan (2-Methylbutan)", "isopentane (2-méthylbutane)"],
  ["CC(C)(C)C", "neopentano (2,2-dimetilpropano)", "neopentane (2,2-dimethylpropane)", "неопентан (2,2-диметилпропан)", "Neopentan (2,2-Dimethylpropan)", "néopentane (2,2-diméthylpropane)"],
  ["CCCCCC", "hexano", "hexane", "гексан", "Hexan", "hexane"],
  ["CCCCCCC", "heptano", "heptane", "гептан", "Heptan", "heptane"],
  ["CCCCCCCC", "octano", "octane", "октан", "Octan", "octane"],
  ["C=C", "eteno (etileno)", "ethene (ethylene)", "этен (этилен)", "Ethen (Ethylen)", "éthène (éthylène)"],
  ["CC=C", "propeno", "propene", "пропен", "Propen", "propène"],
  ["CCC=C", "but-1-eno", "but-1-ene", "бут-1-ен", "But-1-en", "but-1-ène"],
  ["CC=CC", "but-2-eno", "but-2-ene", "бут-2-ен", "But-2-en", "but-2-ène"],
  ["C=CC=C", "buta-1,3-dieno", "buta-1,3-diene", "бута-1,3-диен", "Buta-1,3-dien", "buta-1,3-diène"],
  ["CC(=C)C=C", "isopreno", "isoprene", "изопрен", "Isopren", "isoprène"],
  ["C#C", "etino (acetileno)", "ethyne (acetylene)", "этин (ацетилен)", "Ethin (Acetylen)", "éthyne (acétylène)"],
  ["CC#C", "propino", "propyne", "пропин", "Propin", "propyne"],
  ["C1CC1", "ciclopropano", "cyclopropane", "циклопропан", "Cyclopropan", "cyclopropane"],
  ["C1CCC1", "ciclobutano", "cyclobutane", "циклобутан", "Cyclobutan", "cyclobutane"],
  ["C1CCCC1", "ciclopentano", "cyclopentane", "циклопентан", "Cyclopentan", "cyclopentane"],
  ["C1CCCCC1", "ciclohexano", "cyclohexane", "циклогексан", "Cyclohexan", "cyclohexane"],
  ["C1CCCCCC1", "cicloheptano", "cycloheptane", "циклогептан", "Cycloheptan", "cycloheptane"],
  ["CC1CCCCC1", "metilciclohexano", "methylcyclohexane", "метилциклогексан", "Methylcyclohexan", "méthylcyclohexane"],
  ["C1CCC=C1", "ciclopenteno", "cyclopentene", "циклопентен", "Cyclopenten", "cyclopentène"],
  ["C1C=CC=C1", "ciclopentadieno", "cyclopentadiene", "циклопентадиен", "Cyclopentadien", "cyclopentadiène"],
  ["C1CCCC=C1", "ciclohexeno", "cyclohexene", "циклогексен", "Cyclohexen", "cyclohexène"],
  ["C1=CC=CC=C1", "benceno", "benzene", "бензол", "Benzol", "benzène"],
  ["CC1=CC=CC=C1", "tolueno", "toluene", "толуол", "Toluol", "toluène"],
  ["CCC1=CC=CC=C1", "etilbenceno", "ethylbenzene", "этилбензол", "Ethylbenzol", "éthylbenzène"],
  ["CC(C)C1=CC=CC=C1", "cumeno (isopropilbenceno)", "cumene (isopropylbenzene)", "кумол (изопропилбензол)", "Cumol (Isopropylbenzol)", "cumène (isopropylbenzène)"],
  ["C=CC1=CC=CC=C1", "estireno", "styrene", "стирол", "Styrol", "styrène"],
  ["CC1=CC=CC=C1C", "o-xileno", "o-xylene", "о-ксилол", "o-Xylol", "o-xylène"],
  ["CC1=CC=CC(C)=C1", "m-xileno", "m-xylene", "м-ксилол", "m-Xylol", "m-xylène"],
  ["CC1=CC=C(C)C=C1", "p-xileno", "p-xylene", "п-ксилол", "p-Xylol", "p-xylène"],
  ["CC1=CC(C)=CC(C)=C1", "mesitileno", "mesitylene", "мезитилен", "Mesitylen", "mésitylène"],
  ["C1=CC=C2C=CC=CC2=C1", "naftaleno", "naphthalene", "нафталин", "Naphthalin", "naphtalène"],
  ["C1=CC=C2C=C3C=CC=CC3=CC2=C1", "antraceno", "anthracene", "антрацен", "Anthracen", "anthracène"],
  ["C1=CC=C2C(=C1)C=CC3=CC=CC=C32", "fenantreno", "phenanthrene", "фенантрен", "Phenanthren", "phénanthrène"],
  ["C1=CC=C(C=C1)C2=CC=CC=C2", "bifenilo", "biphenyl", "бифенил", "Biphenyl", "biphényle"],
  ["OC1=CC=CC=C1", "fenol", "phenol", "фенол", "Phenol", "phénol"],
  ["NC1=CC=CC=C1", "anilina", "aniline", "анилин", "Anilin", "aniline"],
  ["C1=CC=CC=C1N(=O)=O", "nitrobenceno", "nitrobenzene", "нитробензол", "Nitrobenzol", "nitrobenzène"],
  ["CC1=C(N(=O)=O)C=C(N(=O)=O)C=C1N(=O)=O", "TNT (2,4,6-trinitrotolueno)", "TNT (2,4,6-trinitrotoluene)", "ТНТ (2,4,6-тринитротолуол)", "TNT (2,4,6-Trinitrotoluol)", "TNT (2,4,6-trinitrotoluène)"],
  ["O=CC1=CC=CC=C1", "benzaldehído", "benzaldehyde", "бензальдегид", "Benzaldehyd", "benzaldéhyde"],
  ["OC(=O)C1=CC=CC=C1", "ácido benzoico", "benzoic acid", "бензойная кислота", "Benzoesäure", "acide benzoïque"],
  ["ClC1=CC=CC=C1", "clorobenceno", "chlorobenzene", "хлорбензол", "Chlorbenzol", "chlorobenzène"],
  ["BrC1=CC=CC=C1", "bromobenceno", "bromobenzene", "бромбензол", "Brombenzol", "bromobenzène"],
  ["COC1=CC=CC=C1", "anisol", "anisole", "анизол", "Anisol", "anisole"],
  ["OC(=O)C1=CC=CC=C1O", "ácido salicílico", "salicylic acid", "салициловая кислота", "Salicylsäure", "acide salicylique"],
  ["CC(=O)OC1=CC=CC=C1C(=O)O", "aspirina (ácido acetilsalicílico)", "aspirin (acetylsalicylic acid)", "аспирин (ацетилсалициловая кислота)", "Aspirin (Acetylsalicylsäure)", "aspirine (acide acétylsalicylique)"],
  ["CC(=O)NC1=CC=C(O)C=C1", "paracetamol", "paracetamol (acetaminophen)", "парацетамол", "Paracetamol", "paracétamol"],
  ["CO", "metanol", "methanol", "метанол", "Methanol", "méthanol"],
  ["CCO", "etanol", "ethanol", "этанол", "Ethanol", "éthanol"],
  ["CCCO", "propan-1-ol", "propan-1-ol", "пропан-1-ол", "Propan-1-ol", "propan-1-ol"],
  ["CC(O)C", "propan-2-ol (isopropanol)", "propan-2-ol (isopropanol)", "пропан-2-ол (изопропанол)", "Propan-2-ol (Isopropanol)", "propan-2-ol (isopropanol)"],
  ["CCCCO", "butan-1-ol", "butan-1-ol", "бутан-1-ол", "Butan-1-ol", "butan-1-ol"],
  ["OCCO", "etilenglicol", "ethylene glycol", "этиленгликоль", "Ethylenglykol", "éthylène glycol"],
  ["OCC(O)CO", "glicerol", "glycerol", "глицерин", "Glycerin", "glycérol"],
  ["OC1CCCCC1", "ciclohexanol", "cyclohexanol", "циклогексанол", "Cyclohexanol", "cyclohexanol"],
  ["C=O", "formaldehído (metanal)", "formaldehyde (methanal)", "формальдегид (метаналь)", "Formaldehyd (Methanal)", "formaldéhyde (méthanal)"],
  ["CC=O", "acetaldehído (etanal)", "acetaldehyde (ethanal)", "ацетальдегид (этаналь)", "Acetaldehyd (Ethanal)", "acétaldéhyde (éthanal)"],
  ["CC(=O)C", "acetona", "acetone", "ацетон", "Aceton", "acétone"],
  ["CCC(=O)C", "butanona", "butanone", "бутанон", "Butanon", "butanone"],
  ["O=C1CCCCC1", "ciclohexanona", "cyclohexanone", "циклогексанон", "Cyclohexanon", "cyclohexanone"],
  ["OC=O", "ácido fórmico", "formic acid", "муравьиная кислота", "Ameisensäure", "acide formique"],
  ["CC(=O)O", "ácido acético", "acetic acid", "уксусная кислота", "Essigsäure", "acide acétique"],
  ["CCC(=O)O", "ácido propanoico", "propanoic acid", "пропановая кислота", "Propansäure", "acide propanoïque"],
  ["CCCC(=O)O", "ácido butanoico", "butanoic acid", "бутановая кислота", "Butansäure", "acide butanoïque"],
  ["CC(O)C(=O)O", "ácido láctico", "lactic acid", "молочная кислота", "Milchsäure", "acide lactique"],
  ["OC(=O)C(=O)O", "ácido oxálico", "oxalic acid", "щавелевая кислота", "Oxalsäure", "acide oxalique"],
  ["OC(=O)CC(O)(C(=O)O)CC(=O)O", "ácido cítrico", "citric acid", "лимонная кислота", "Citronensäure", "acide citrique"],
  ["CC(=O)OC", "acetato de metilo", "methyl acetate", "метилацетат", "Methylacetat", "acétate de méthyle"],
  ["CC(=O)OCC", "acetato de etilo", "ethyl acetate", "этилацетат", "Ethylacetat", "acétate d’éthyle"],
  ["COC", "éter dimetílico", "dimethyl ether", "диметиловый эфир", "Dimethylether", "éther diméthylique"],
  ["CCOCC", "éter dietílico", "diethyl ether", "диэтиловый эфир", "Diethylether", "éther diéthylique"],
  ["C1CCOC1", "tetrahidrofurano (THF)", "tetrahydrofuran (THF)", "тетрагидрофуран (ТГФ)", "Tetrahydrofuran (THF)", "tétrahydrofurane (THF)"],
  ["C1COCCO1", "1,4-dioxano", "1,4-dioxane", "1,4-диоксан", "1,4-Dioxan", "1,4-dioxane"],
  ["CN", "metilamina", "methylamine", "метиламин", "Methylamin", "méthylamine"],
  ["CCN", "etilamina", "ethylamine", "этиламин", "Ethylamin", "éthylamine"],
  ["NCC(=O)O", "glicina", "glycine", "глицин", "Glycin", "glycine"],
  ["CC(N)C(=O)O", "alanina", "alanine", "аланин", "Alanin", "alanine"],
  ["NC(=O)N", "urea", "urea", "мочевина", "Harnstoff", "urée"],
  ["CC(=O)N", "acetamida", "acetamide", "ацетамид", "Acetamid", "acétamide"],
  ["CC#N", "acetonitrilo", "acetonitrile", "ацетонитрил", "Acetonitril", "acétonitrile"],
  ["C1=CC=NC=C1", "piridina", "pyridine", "пиридин", "Pyridin", "pyridine"],
  ["C1=CN=CN=C1", "pirimidina", "pyrimidine", "пиримидин", "Pyrimidin", "pyrimidine"],
  ["C1=CNC=C1", "pirrol", "pyrrole", "пиррол", "Pyrrol", "pyrrole"],
  ["C1=COC=C1", "furano", "furan", "фуран", "Furan", "furane"],
  ["C1=CSC=C1", "tiofeno", "thiophene", "тиофен", "Thiophen", "thiophène"],
  ["C1=CNC=N1", "imidazol", "imidazole", "имидазол", "Imidazol", "imidazole"],
  ["C1=CC=C2C(=C1)C=CN2", "indol", "indole", "индол", "Indol", "indole"],
  ["CN1C=NC2=C1C(=O)N(C(=O)N2C)C", "cafeína", "caffeine", "кофеин", "Coffein", "caféine"],
  ["ClCCl", "diclorometano", "dichloromethane", "дихлорметан", "Dichlormethan", "dichlorométhane"],
  ["ClC(Cl)Cl", "cloroformo", "chloroform", "хлороформ", "Chloroform", "chloroforme"],
  ["ClC(Cl)(Cl)Cl", "tetracloruro de carbono", "carbon tetrachloride", "тетрахлорметан", "Tetrachlorkohlenstoff", "tétrachlorure de carbone"],
];
/** El grafo sin H dibujados, con el nitro de una sola forma y los anillos bencénicos con enlaces iguales. */
function normal({ at, en }) {
  at = at.map(a => ({ ...a })); en = en.map(e => [...e]); const H = new Set(); for (const [i, j] of en) for (const [x, y] of [[i, j], [j, i]]) if (at[x].el === 'H' && at[y].el !== 'H') { H.add(x); at[y].h++; } en = en.filter(([i, j]) => !H.has(i) && !H.has(j));
  for (const e of en) for (const [x, y] of [[e[0], e[1]], [e[1], e[0]]]) if (at[x].el === 'N' && at[x].q === 1 && at[y].el === 'O' && at[y].q === -1) { at[x].q = at[y].q = 0; e[2] = 2; }
  const v = at.map((_, i) => en.filter(e => e[0] === i || e[1] === i)), otro = (e, i) => e[0] === i ? e[1] : e[0], seis = new Map();
  const anda = (i, c, es) => { if (c.length === 6) { const e = v[i].find(e => otro(e, i) === c[0]); if (e) { const t = [...es, e]; seis.set(t.map(e => en.indexOf(e)).sort((a, b) => a - b).join(), { c, t }); } return; } for (const e of v[i]) { const j = otro(e, i); if (j > c[0] && !c.includes(j)) anda(j, [...c, j], [...es, e]); } };
  at.forEach((_, i) => anda(i, [i], [])); for (let mas = true; mas;) { mas = false; for (const { c, t } of seis.values()) if (t.some(e => e[2] !== 1.5) && c.every(i => t.some(e => e[2] > 1 && e[2] < 3 && e.slice(0, 2).includes(i)))) { t.forEach(e => e[2] = 1.5); mas = true; } }
  return { at: at.map((a, i) => ({ f: H.has(i) ? null : `${a.el}${a.h}${a.q}/${v[i].map(e => at[otro(e, i)].el + e[2]).sort()}`, v: v[i].map(e => [otro(e, i), e[2]]) })), H };
}
function iguales(a, b) {
  const A = a.at.map((k, i) => i).filter(i => a.at[i].f), B = b.at.map((k, i) => i).filter(i => b.at[i].f); if (A.length !== B.length || A.map(i => a.at[i].f).sort().join() !== B.map(i => b.at[i].f).sort().join()) return false;
  const m = new Map(), usados = new Set(), orden = [], pon = i => { if (!orden.includes(i)) { orden.push(i); a.at[i].v.forEach(([j]) => pon(j)); } }; A.forEach(pon);
  const va = n => { if (n === orden.length) return true; const i = orden[n]; for (const j of B) { if (usados.has(j) || a.at[i].f !== b.at[j].f || a.at[i].v.some(([k, o]) => m.has(k) && !b.at[j].v.some(([l, p]) => l === m.get(k) && p === o))) continue; m.set(i, j); usados.add(j); if (va(n + 1)) return true; m.delete(i); usados.delete(j); } return false; }; return va(0);
}
const grafos = new Map();
function nombreDe(m) { if (!m.g || m.q) return null; const g = normal(m.g); for (const [s, ...n] of NOMBRES) { if (!grafos.has(s)) grafos.set(s, normal(deSmiles(s))); if (iguales(g, grafos.get(s))) return n[COLUMNA + 1]; } return null; }

// ---------------------------------------------------------------- Lo que se escribe junto a la molécula, y su ficha
const cifraMasa = m => `${(m.masa + 1e-9).toFixed(2)} g/mol`, bajas = n => [...String(n)].map(k => '₀₁₂₃₄₅₆₇₈₉'[k]).join(''), carga = q => !q ? '' : (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
const textoFormula = m => m.formula.map(([e, n]) => e + (n > 1 ? bajas(n) : '')).join('') + (m.q ? [...carga(m.q)].map(k => '⁰¹²³⁴⁵⁶⁷⁸⁹'[k] || { '+': '⁺', '−': '⁻' }[k]).join('') : '');
/** La fórmula con sus subíndices, como caja de `hilera`. */
function cajaFormula(m, h) {
  const mueve = (k, d) => ({ w: k.w + h * .03, a: Math.max(0, k.a - d), d: Math.max(0, k.d + d), pinta(c, x, y) { k.pinta(c, x, y + d); } });
  return hilera([...m.formula.flatMap(([e, n]) => [letrasDe(MATES, e, h), ...n > 1 ? [mueve(letrasDe(MATES, String(n), h * .68), h * .18)] : []]), ...m.q ? [mueve(letrasDe(MATES, carga(m.q), h * .68), -h * .38)] : []]);
}
/** Si los resultados se piden con un botón, o se practica, la fórmula también espera a que la pidan. */
const seEnsena = () => conf.resolver.todo && conf.resultados !== 'sugerir' && !conf.corregir;
function pinta(c, vivas, ahora) {
  const ms = hoja.mols || [], hay = new Set(doc.objetos), avisos = [], puestas = []; if (!ms.length) return;
  for (const m of ms) {
    const k = m.caja; if (!m.fijo && (m.os.some(o => !hay.has(o) || mat && sel.has(o.id)) || doc.objetos.some(o => !m.vistos.has(o.id) && o.t === 'trazo' && !o.m && tocan(caja(o), k, LADO * .4, LADO * .4)))) continue;
    for (const x of m.malos) { const r = LADO * .3, l = { ids: ['q' + x.ids.join(',') + ':' + x.n], texto: 'C', letra: false, mol: m, p: x.p, r, caja: [x.p[0] - r, x.p[1] - r, x.p[0] + r, x.p[1] + r - 12], correccion: { mensaje: tr`Este carbono tiene ${x.n} enlaces y solo puede tener 4.` } }; if (!doc.omitidas?.includes(omision(l))) avisos.push(l); }
    if (!conf.resolver.todo || m.malos.length || !m.fijo && espera({ ids: [...m.ids, m.formula ? textoFormula(m) : m.motivo] }, vivas, ahora)) continue;
    if (!m.formula) { zonas.push({ l: { mol: m }, c: pastilla(c, k, tr`Sin fórmula`), ver: 1 }); continue; }
    if (!seEnsena()) { chip(c, { mol: m }, tr`Fórmula`, { x: k[0], y: k[3] + 36, h: 20 }); continue; }
    const f = cajaFormula(m, 24), t = letrasDe(MATES, cifraMasa(m), 17), w = f.w + 14 + t.w, h = 34, cx = (k[0] + k[2] - w) / 2, cy = (k[1] + k[3] - h) / 2, cajas = [...aLaVista(doc.objetos.filter(o => o.t !== 'grafica')), ...puestas]; let b, peor = 1 / 0;
    for (const [x, y] of [[cx, k[3] + 12], [cx, k[1] - h - 12], [k[2] + 18, cy], [k[0] - w - 18, cy], [cx, k[3] + 48]]) { const q = [x, y, x + w, y + h], n = cajas.filter(k => tocan(k, q)).length; if (n < peor) { peor = n; b = q; } }
    puestas.push(b); c.fillStyle = conf.oscuro ? '#ffb340' : '#c96a00'; f.pinta(c, b[0], b[1] + 23); c.fillStyle = conf.oscuro ? '#a1a1a8' : '#6b6b73'; t.pinta(c, b[0] + f.w + 14, b[1] + 23); zonas.push({ l: { mol: m }, c: [b[0] - 4, b[1], b[2] + 4, b[3]], ver: 1 });
  }
  for (const l of avisos) { if (espera(l, vivas, ahora)) continue; c.strokeStyle = conf.oscuro ? '#c98bff' : '#8a3fd1'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i * Math.PI / 36, r = l.r + 1.6 * Math.sin(a * 12); c.lineTo(l.p[0] + r * Math.cos(a), l.p[1] + r * Math.sin(a)); } c.stroke(); }
  for (const l of avisos) if (!espera(l, vivas, ahora)) corrige(c, l, vivas, ahora, false);
}
function abrir(m, px, py) {
  cerrarFicha(); ficha = { mol: new Set(m.os.map(o => o.id)) }; const f = $('#ficha'); f.hidden = false; rellena(m);
  f.style.left = lim(px - 40, 12, innerWidth - 312) + 'px'; f.style.top = lim(py + 26, 60, Math.max(60, innerHeight - f.offsetHeight - 90)) + 'px';
}
function rellena(m) {
  const f = $('#ficha'), n = nombreDe(m); if (f.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
  f.innerHTML = `<div class="fila"><div class="grande ex"></div><button class="ic cerrar" aria-label="${tr`Cerrar`}">${ico('x')}</button></div><div class="error"></div><div class="fila masa"></div><div class="letras fila"></div><div class="nombre grande" role="status" hidden></div><div class="acc fila"></div>`;
  f.querySelector('.cerrar').onclick = cerrarFicha; const g = f.querySelector('.grande'), a = f.querySelector('.acc'), er = f.querySelector('.error');
  if (m.formula) {
    const k = cajaFormula(m, 26), l = document.createElement('canvas'), z = Math.max(2, devicePixelRatio), h = Math.ceil(k.a + k.d) + 4, w = Math.ceil(k.w) + 4, c = l.getContext('2d'); l.width = w * z; l.height = h * z; l.style.cssText = `position:static;width:${w}px;height:${h}px`; l.setAttribute('role', 'img'); l.setAttribute('aria-label', textoFormula(m)); c.scale(z, z); c.fillStyle = getComputedStyle(f).color; k.pinta(c, 2, k.a + 2); g.append(l);
    f.querySelector('.masa').textContent = tr`Masa molar: ${cifraMasa(m)}`;
    boton(a, tr`Copiar`, () => navigator.clipboard.writeText(`${textoFormula(m)}, ${cifraMasa(m)}`).then(() => aviso(tr`Copiado`), () => aviso(tr`No se pudo copiar`))).className = 'sec';
    if (n) boton(a, tr`Ver el nombre`, e => { const q = f.querySelector('.nombre'); q.textContent = n; q.hidden = false; e.currentTarget.remove(); }).className = 'pri';
  } else { g.textContent = tr`Sin fórmula`; er.textContent = m.malos.length ? tr`Este carbono tiene ${m.malos[0].n} enlaces y solo puede tener 4.` : m.motivo; if (m.malos.length) er.classList.add('corrige'); }
  // Lo que se leyó de cada letra se puede corregir, como en una cuenta.
  for (const l of m.letras) { const e = document.createElement('label'), i = document.createElement('input'); e.textContent = tr`Leído como`; i.type = 'text'; i.spellcheck = false; i.value = l.t || ''; i.style.width = '84px'; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; i.onchange = () => { const t = limpio(i.value); if (t && !vale(t)) return aviso(tr`No conozco «${i.value}»`); doc.correcciones = { ...doc.correcciones, [l.k]: t }; if (!t) delete doc.correcciones[l.k]; guardarLuego(); calcularLuego(0); }; e.append(i); f.querySelector('.letras').append(e); }
}
/** Vuelve a mirar la pizarra y pone al día la ficha abierta. */
async function revisa() {
  const v = vez, m = quimica() ? await analiza() : []; if (v !== vez) return; hoja.mols = m;
  if (ficha.mol && !$('#ficha').hidden) { const q = m.find(k => k.os.some(o => ficha.mol.has(o.id))); if (q) { ficha.mol = new Set(q.os.map(o => o.id)); rellena(q); } else cerrarFicha(); }
  pintar();
}
return { LADO, ANCHO, centroHex, acomodar, rotulos, ruta, mueve, suelta, opciones: opcionesQuim, pinta, revisa, abrir, seEnsena, LADOS };
})();
