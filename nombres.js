'use strict';
// Nomenclatura orgánica: de la estructura al nombre, en español o en inglés, y el banco de ejercicios. Lo trae quimica.js; sin el modo química no se carga.
NOM = (() => {
/** 0 español, 1 inglés. Se fija al empezar cada nombre. */
let I = 0;
const W = (es, en) => I ? en : es;
const RAIZ = [[], ['met', 'meth'], ['et', 'eth'], ...['prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec', 'tridec', 'tetradec', 'pentadec', 'hexadec', 'heptadec', 'octadec', 'nonadec'].map(r => [r, r]), ['icos', 'icos']];
const VECES = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'], BIS = ['', '', 'bis', 'tris', 'tetrakis', 'pentakis', 'hexakis'];
/** Lo que el programa no sabe nombrar con seguridad se deja sin nombre. */
const no = () => { throw null; };
const HAL = { F: ['fluoro', 'fluoro', 'fluoruro', 'fluoride'], Cl: ['cloro', 'chloro', 'cloruro', 'chloride'], Br: ['bromo', 'bromo', 'bromuro', 'bromide'], I: ['yodo', 'iodo', 'yoduro', 'iodide'] };
const METAL = { Na: ['sodio', 'sodium'], K: ['potasio', 'potassium'], Li: ['litio', 'lithium'] };
// Las funciones, de mayor a menor prioridad: [nombre, sufijo si su carbono es de la cadena, sufijo si cuelga de ella].
const CLASES = {
  sal: [['sal de ácido carboxílico', 'carboxylic acid salt'], ['oato', 'oate'], ['carboxilato', 'carboxylate']],
  acido: [['ácido carboxílico', 'carboxylic acid'], ['oico', 'oic acid'], ['carboxílico', 'carboxylic acid']],
  sulfonico: [['ácido sulfónico', 'sulfonic acid'], 0, ['sulfónico', 'sulfonic acid']],
  anhidrido: [['anhídrido', 'acid anhydride']],
  ester: [['éster', 'ester'], ['oato', 'oate'], ['carboxilato', 'carboxylate']],
  haluro: [['halogenuro de ácido', 'acid halide'], ['oílo', 'oyl'], ['carbonilo', 'carbonyl']],
  amida: [['amida', 'amide'], ['amida', 'amide'], ['carboxamida', 'carboxamide']],
  nitrilo: [['nitrilo', 'nitrile'], ['nitrilo', 'nitrile'], ['carbonitrilo', 'carbonitrile']],
  aldehido: [['aldehído', 'aldehyde'], ['al', 'al'], ['carbaldehído', 'carbaldehyde']],
  cetona: [['cetona', 'ketone'], ['ona', 'one']],
  alcohol: [['alcohol', 'alcohol'], 0, ['ol', 'ol']],
  tiol: [['tiol', 'thiol'], 0, ['tiol', 'thiol']],
  amina: [['amina', 'amine'], 0, ['amina', 'amine']],
};
const ORDEN = Object.keys(CLASES), DE_C = new Set(['sal', 'acido', 'anhidrido', 'ester', 'haluro', 'amida', 'nitrilo', 'aldehido']);
// Anillos con nombre propio: [español, inglés, radical, localizadores del contorno (0, de fusión), enlaces que cruzan, otros elementos, átomos sin doble enlace, átomos de dentro].
const PROPIOS = [
  ['benceno', 'benzene', ['fenil', 'phenyl'], [1, 2, 3, 4, 5, 6]],
  ['naftaleno', 'naphthalene', ['naftil', 'naphthyl'], [1, 2, 3, 4, 0, 5, 6, 7, 8, 0], [[4, 9]]],
  ['antraceno', 'anthracene', ['antril', 'anthryl'], [1, 2, 3, 4, 0, 10, 0, 5, 6, 7, 8, 0, 9, 0], [[4, 13], [6, 11]]],
  ['fenantreno', 'phenanthrene', ['fenantril', 'phenanthryl'], [1, 2, 3, 4, 0, 0, 5, 6, 7, 8, 0, 9, 10, 0], [[4, 13], [5, 10]]],
  ['pireno', 'pyrene', ['pirenil', 'pyrenyl'], [1, 2, 3, 0, 4, 5, 0, 6, 7, 8, 0, 9, 10, 0], [[14, 15], [14, 3], [14, 13], [15, 6], [15, 10]], 0, 0, 2],
  ['tetraceno', 'tetracene', 0, [1, 2, 3, 4, 0, 5, 0, 6, 0, 7, 8, 9, 10, 0, 11, 0, 12, 0], [[4, 17], [6, 15], [8, 13]]],
  ['azuleno', 'azulene', ['azulenil', 'azulenyl'], [1, 2, 3, 0, 4, 5, 6, 7, 8, 0], [[3, 9]]],
  ['piridina', 'pyridine', ['piridil', 'pyridyl'], [1, 2, 3, 4, 5, 6], 0, { 0: 'N' }],
  ['pirimidina', 'pyrimidine', ['pirimidinil', 'pyrimidinyl'], [1, 2, 3, 4, 5, 6], 0, { 0: 'N', 2: 'N' }],
  ['pirrol', 'pyrrole', ['pirrolil', 'pyrrolyl'], [1, 2, 3, 4, 5], 0, { 0: 'N' }, [0]],
  ['furano', 'furan', ['furil', 'furyl'], [1, 2, 3, 4, 5], 0, { 0: 'O' }, [0]],
  ['tiofeno', 'thiophene', ['tienil', 'thienyl'], [1, 2, 3, 4, 5], 0, { 0: 'S' }, [0]],
  ['quinolina', 'quinoline', ['quinolil', 'quinolyl'], [1, 2, 3, 4, 0, 5, 6, 7, 8, 0], [[4, 9]], { 0: 'N' }],
  ['indol', 'indole', ['indolil', 'indolyl'], [1, 2, 3, 0, 4, 5, 6, 7, 0], [[3, 8]], { 0: 'N' }, [0]],
  ['oxirano', 'oxirane', 0, [1, 2, 3], 0, { 0: 'O' }, 1],
  ['tetrahidrofurano', 'tetrahydrofuran', 0, [1, 2, 3, 4, 5], 0, { 0: 'O' }, 1],
  ['oxano', 'oxane', 0, [1, 2, 3, 4, 5, 6], 0, { 0: 'O' }, 1],
  ['1,4-dioxano', '1,4-dioxane', 0, [1, 2, 3, 4, 5, 6], 0, { 0: 'O', 3: 'O' }, 1],
  ['pirrolidina', 'pyrrolidine', 0, [1, 2, 3, 4, 5], 0, { 0: 'N' }, 1],
  ['piperidina', 'piperidine', 0, [1, 2, 3, 4, 5, 6], 0, { 0: 'N' }, 1],
];
/** El benceno con una sola función principal tiene nombre propio. */
const BENCENO = { sal: ['benzoato', 'benzoate'], acido: ['benzoico', 'benzoic acid'], ester: ['benzoato', 'benzoate'], haluro: ['benzoílo', 'benzoyl'], amida: ['benzamida', 'benzamide'], nitrilo: ['benzonitrilo', 'benzonitrile'], aldehido: ['benzaldehído', 'benzaldehyde'], alcohol: ['fenol', 'phenol'], amina: ['anilina', 'aniline'] };
/** Radicales con nombre corriente, por su forma: cada paréntesis es un carbono. */
const CORTOS = { '(()())': ['isopropil', 'isopropyl'], '((()()))': ['isobutil', 'isobutyl'], '((())())': ['sec-butil', 'sec-butyl'], '(()()())': ['ter-butil', 'tert-butyl'], '(((()())))': ['isopentil', 'isopentyl'], '((()()()))': ['neopentil', 'neopentyl'], '((())()())': ['ter-pentil', 'tert-pentyl'] };

// ---------------------------------------------------------------- La molécula preparada
/** Sin los H dibujados y con el nitro de una sola forma: v[i] son los vecinos [átomo, orden]. */
function prepara(g) {
  const at = g.at.map(a => ({ ...a })), en = g.en.map(e => [...e]), H = new Set();
  for (const [i, j] of en) for (const [x, y] of [[i, j], [j, i]]) if (at[x].el === 'H' && at[y].el !== 'H') { H.add(x); at[y].h++; }
  for (const e of en) for (const [x, y] of [[e[0], e[1]], [e[1], e[0]]]) if (at[x].el === 'N' && at[x].q === 1 && at[y].el === 'O' && at[y].q === -1) { at[x].q = at[y].q = 0; e[2] = 2; }
  if (at.some(a => a.q)) no();
  const n = [...at.keys()].filter(i => !H.has(i)), de = new Map(n.map((i, k) => [i, k])), M = { el: n.map(i => at[i].el), h: n.map(i => at[i].h), v: n.map(() => []) };
  for (const [i, j, o] of en) if (!H.has(i) && !H.has(j)) { M.v[de.get(i)].push([de.get(j), o]); M.v[de.get(j)].push([de.get(i), o]); }
  M.n = n.length; const alcanza = (a, b, sin) => { const s = new Set([a]); for (const i of s) for (const [j] of M.v[i]) if (!(sin && (i === a && j === b || i === b && j === a))) s.add(j); return s; };
  if (!M.n || alcanza(0).size !== M.n) no();
  // Un enlace es de un anillo si al quitarlo sus átomos siguen unidos.
  M.ani = M.v.map((v, i) => v.filter(([j]) => alcanza(i, j, true).has(j)).map(([j]) => j));
  const visto = new Set(); M.sis = []; M.ani.forEach((v, i) => { if (!v.length || visto.has(i)) return; const s = new Set([i]); for (const k of s) M.ani[k].forEach(j => s.add(j)); s.forEach(k => visto.add(k)); M.sis.push([...s]); });
  M.en = M.v.map((_, i) => M.sis.find(s => s.includes(i))); M.tipo = M.v.map((_, i) => tipo(M, i)); return M;
}
/** La función a la que pertenece el átomo `i`, si es el que la representa: su carbono o, si cuelga de él, el O, N o S. */
function tipo(M, i) {
  const v = M.v[i], el = M.el[i], ve = (e, o) => v.filter(([j, k]) => M.el[j] === e && k === o).map(([j]) => j), acilo = j => M.el[j] === 'C' && M.v[j].some(([k, o]) => M.el[k] === 'O' && o === 2);
  if (el === 'C') {
    if (ve('N', 3).length) return 'nitrilo'; if (!ve('O', 2).length) return null; if (ve('O', 2).length > 1) return 'x';
    const o = ve('O', 1), x = v.filter(([j]) => HAL[M.el[j]]), n = ve('N', 1), c = v.filter(([j]) => M.el[j] === 'C').length; if (o.length + x.length + n.length > 1) return 'x';
    if (o.length) { const w = M.v[o[0]].map(([j]) => j).find(j => j !== i); return w === undefined ? 'acido' : METAL[M.el[w]] ? 'sal' : M.el[w] !== 'C' ? 'x' : acilo(w) ? 'anhidrido' : 'ester'; }
    if (x.length) return 'haluro'; if (n.length) return 'amida'; return M.h[i] ? 'aldehido' : c === 2 ? 'cetona' : 'x';
  }
  if (v.some(([, o]) => o > 1) && el !== 'S') return null; const c = v.filter(([j]) => M.el[j] === 'C').map(([j]) => j);
  if (el === 'O') return v.length === 1 && c.length && !acilo(c[0]) ? 'alcohol' : v.length === 2 && c.length === 2 && !c.some(acilo) && !M.ani[i].length ? 'eter' : null;
  if (el === 'N') return c.length === v.length && c.length && !c.some(acilo) && !M.ani[i].length ? 'amina' : null;
  if (el === 'S') return v.length === 1 && c.length && v[0][1] === 1 ? 'tiol' : c.length === 1 && ve('O', 2).length === 2 && ve('O', 1).some(j => M.h[j]) ? 'sulfonico' : null;
  return null;
}

// ---------------------------------------------------------------- Piezas del nombre
/** Los que pueden ir seguidos sin número ni paréntesis: con otros, «clorometoxi» diría otra cosa. */
const SUELTO = /^(fluoro|cloro|chloro|bromo|yodo|iodo|nitro)$/, cifra = n => typeof n === 'string' || Number.isInteger(n) ? String(n) : Math.floor(n) + '’', orden1 = (a, b) => (typeof a === 'string' ? 0 : a) - (typeof b === 'string' ? 0 : b), lista = l => [...l].sort(orden1).map(cifra).join(',');
const clave = n => n.replace(/^[^a-z]*((sec|ter|tert)-)?[^a-z]*/i, '').normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase(), alfabeto = (a, b) => clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : 0;
/** -1, 0 o 1, según qué lista de números es menor en la primera diferencia. */
const menor = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 1e9) - (b[i] ?? 1e9); if (d) return d < 0 ? -1 : 1; } return 0; };
const une = (a, b) => a && /^[\d]/.test(b) ? a + '-' + b : a + b;
/** Los sustituyentes [{ n, k, loc }] en orden alfabético, con di, tri o bis. `sin` quita los números. */
function prefijos(subs, sin, separa) {
  const m = new Map(); for (const s of subs) { if (!m.has(s.n)) m.set(s.n, { ...s, l: [] }); m.get(s.n).l.push(s.loc); }
  return [...m.values()].sort((a, b) => alfabeto(a.n, b.n)).map(({ n, k, l }, i) => { if (separa && i && !SUELTO.test(n)) k = 1; const c = l.length, t = (k ? BIS : VECES)[c] ?? no(), x = k ? `${t}(${n})` : t + n; return sin ? x : lista(l) + '-' + x; }).join(sin ? '' : '-');
}
/** El nombre de la cadena o el anillo: raíz, enlaces múltiples y sufijo. */
function cuerpo(c, suf) {
  const s = suf && suf.t, voc = s && /^[aeoiuyáéíóú]/.test(s), sl = suf?.locs ? lista(suf.locs) : '';
  if (c.fijo) { const n = c.fijo[I]; return !s ? n : (sl ? sl + '-' : '') + (voc ? n.replace(/[aeo]$/, '') : n) + s; }
  const D = c.dob, T = c.tri, mu = (l, t) => (l.length > 1 ? (VECES[l.length] ?? no()) : '') + t, r = (RAIZ[c.orden.length] ?? no())[I], fin = W('o', 'e'), en = 'en', in_ = W('in', 'yn'), a = (D.length || T.length) > 1 ? 'a' : '', f = c.cic;
  if (c.cor && I) {
    let b = r; if (D.length) b += a + '-' + lista(D) + '-' + mu(D, en); if (T.length) b += (D.length ? '' : a) + '-' + lista(T) + '-' + mu(T, in_); if (!D.length && !T.length) b += 'an';
    return f + b + (!s ? 'e' : (voc ? '' : 'e') + (sl ? '-' + sl + '-' : '') + s);
  }
  const lleva = D.length || T.length; let b = f + r, guia = '';
  if (!lleva) { b += 'an'; guia = sl; } else {
    guia = c.mudo && !sl ? '' : lista(D.length ? D : T); b += a + (D.length ? mu(D, en) : mu(T, in_)); if (D.length && T.length) b += '-' + lista(T) + '-' + mu(T, in_);
  }
  if (!s) b += fin; else if (lleva && sl) b += (I && !voc ? 'e' : '') + '-' + sl + '-' + s; else b += (voc ? '' : fin) + s;
  return !guia ? b : c.cor ? f + '-' + guia + '-' + b.slice(f.length) : guia + '-' + b;
}

// ---------------------------------------------------------------- Elegir y numerar
/** Las formas de numerar un anillo o un sistema de anillos: [{ orden, nu, fijo | cic }]. */
function numera(M, s) {
  const dentro = new Set(s), con = i => M.v[i].some(([j, o]) => o === 2 && dentro.has(j) && M.ani[i].includes(j)), lados = s.reduce((t, i) => t + M.ani[i].length, 0) / 2, carbono = s.every(i => M.el[i] === 'C'), anillos = lados - s.length + 1;
  for (const [es, en, rad, per, cruza = 0, het = 0, sat = 0, mas = 0] of PROPIOS) {
    const n = per.length + mas; if (n !== s.length) continue; const ad = Array.from({ length: n }, () => []); per.forEach((_, k) => { const j = (k + 1) % per.length; ad[k].push(j); ad[j].push(k); }); for (const [a, b] of cruza || []) { ad[a].push(b); ad[b].push(a); }
    if (ad.reduce((t, a) => t + a.length, 0) / 2 !== lados) continue;
    const vale = (k, i) => M.el[i] === (het?.[k] || 'C') && ad[k].length === M.ani[i].length && con(i) === !(sat === 1 || sat && sat.includes(k)), r = [];
    // Se recorren los átomos de la plantilla de modo que cada uno toque a uno ya puesto.
    const cola = [0]; for (const k of cola) for (const j of ad[k]) if (!cola.includes(j)) cola.push(j);
    const va = (t, m, usados) => { if (t === n) { r.push(m.slice()); return; } const k = cola[t], previo = ad[k].find(j => m[j] !== undefined); for (const i of previo === undefined ? s : M.ani[m[previo]]) if (!usados.has(i) && vale(k, i) && ad[k].every(j => m[j] === undefined || M.ani[i].includes(m[j]))) { m[k] = i; usados.add(i); va(t + 1, m, usados); usados.delete(i); m[k] = undefined; } }; va(0, Array(n), new Set());
    if (r.length) return r.map(m => ({ orden: m, nu: new Map(m.map((i, k) => [i, per[k] || 0])), fijo: [es, en], rad, hetero: !!het, plano: !sat || sat !== 1 }));
  }
  if (!carbono) no(); const da = (orden, cic, cor) => ({ orden, nu: new Map(orden.map((i, k) => [i, k + 1])), cic, cor });
  if (anillos === 1) return s.flatMap(a => M.ani[a].map(b => { const o = [a, b]; while (o.length < s.length) o.push(M.ani[o.at(-1)].find(j => j !== o.at(-2))); return da(o, W('ciclo', 'cyclo')); }));
  if (anillos !== 2) no();
  const anda = (de, a, fin) => { const r = []; let p = de; while (!fin.has(a)) { r.push(a); [p, a] = [a, M.ani[a].find(j => j !== p)]; } return r; }, eje = s.find(i => M.ani[i].length === 4), r = [];
  if (eje !== undefined) {
    const fin = new Set([eje]), vueltas = M.ani[eje].map(a => anda(eje, a, fin));
    for (const x of vueltas) for (const y of vueltas) if (!x.some(i => y.includes(i)) && x.length <= y.length) r.push(da([...x, eje, ...y], `${W('espiro', 'spiro')}[${x.length}.${y.length}]`, 1)); return r;
  }
  const cab = s.filter(i => M.ani[i].length === 3), fin = new Set(cab); if (cab.length !== 2) no();
  for (const h of cab) { const p = M.ani[h].map(a => anda(h, a, fin)); for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(k => k.map(j => p[j]))) if (a.length >= b.length && b.length >= c.length) r.push(da([h, ...a, cab.find(x => x !== h), ...[...b].reverse(), ...c], `${W('biciclo', 'bicyclo')}[${a.length}.${b.length}.${c.length}]`, 1)); }
  return r;
}
/** Los caminos de carbonos fuera de anillos por los átomos que admite `vale`. Con `raiz`, los que empiezan en ella. */
function cadenas(M, vale, raiz) {
  const ve = i => M.v[i].map(([j]) => j).filter(j => vale(j)), r = [], anda = c => { const s = ve(c.at(-1)).filter(j => j !== c.at(-2)); if (!s.length) r.push(c); else for (const j of s) anda([...c, j]); };
  if (raiz !== undefined) anda([raiz]); else M.v.forEach((_, i) => { if (vale(i) && ve(i).length < 2) anda([i]); });
  return r.map(orden => ({ orden, nu: new Map(orden.map((i, k) => [i, k + 1])), cic: '', cadena: 1 }));
}
/** Enlaces múltiples, sustituyentes y función principal de una forma de numerar. */
function mide(M, c, cl, dentro, libre) {
  c.dob = []; c.tri = []; c.pr = []; c.sus = []; const n = c.nu, u = [...n.keys()];
  if (!c.fijo) for (const i of u) for (const [j, o] of M.v[i]) if (o > 1 && n.has(j) && n.get(i) < n.get(j)) { const a = n.get(i), b = n.get(j); if (b - a > 1 && !(c.cic && !c.cor && a === 1 && b === u.length)) c.raro = 1; (o === 2 ? c.dob : c.tri).push(b - a > 1 ? b : a); }
  for (const i of u) {
    const saltan = new Set();
    if (cl && (dentro || cl === 'cetona') && M.tipo[i] === cl) { c.pr.push({ loc: n.get(i), i, c: i }); for (const [j] of M.v[i]) if (M.el[j] !== 'C') saltan.add(j); }
    for (const [j, o] of M.v[i]) if (!n.has(j) && !saltan.has(j) && libre(j)) { if (cl && !(dentro && DE_C.has(cl)) && cl !== 'cetona' && M.tipo[j] === cl) c.pr.push({ loc: n.get(i), i: j, c: i }); else c.sus.push({ loc: n.get(i), j, o, de: i }); }
  }
  for (const k of ['dob', 'tri']) c[k].sort((a, b) => a - b); c.pr.sort((a, b) => a.loc - b.loc); c.sus.sort((a, b) => a.loc - b.loc); c.mul = [...c.dob, ...c.tri].sort((a, b) => a - b); return c;
}
/** Compara dos formas de numerar por las reglas, en orden. Negativo si gana `a`. */
function mejor(a, b, raiz) {
  const l = c => raiz === undefined ? c.pr.map(p => p.loc) : [c.nu.get(raiz)];
  return b.pr.length - a.pr.length || b.mul.length - a.mul.length || (a.cadena && b.cadena ? b.orden.length - a.orden.length : 0) || b.dob.length - a.dob.length || menor(l(a), l(b)) || menor(a.mul, b.mul) || menor(a.dob, b.dob) || b.sus.length - a.sus.length || menor(a.sus.map(s => s.loc), b.sus.map(s => s.loc));
}
function escoge(M, l, raiz, nombra) {
  let v = []; for (const c of l) { const d = v.length ? mejor(c, v[0], raiz) : -1; if (d < 0) v = [c]; else if (!d) v.push(c); }
  const c0 = v[0] || no(); if (v.length === 1) return nombra(c0);
  // A igualdad de números, el menor para el que se nombra primero.
  const r = v.map(c => { const s = c.sus.map(s => ({ s, n: rama(M, s.j, s.de, s.o).n })).sort((a, b) => alfabeto(a.n, b.n) || a.s.loc - b.s.loc); return { c, l: s.map(x => x.s.loc) }; }); return nombra(r.reduce((a, b) => menor(b.l, a.l) < 0 ? b : a).c);
}
const ramas = (M, c) => c.sus.map(s => { if (!s.loc) no(); return { ...rama(M, s.j, s.de, s.o), loc: s.loc }; });
const usa = (M, ...l) => l.forEach(i => M.uso.add(i));

// ---------------------------------------------------------------- Sustituyentes
/** El sustituyente que empieza en `i` y cuelga de `de`: { n: nombre, k: va entre paréntesis, s: es un radical sencillo }. */
function rama(M, i, de, o = 1) {
  const el = M.el[i], v = M.v[i].filter(([j]) => j !== de), t = M.tipo[i], f = (n, k = 0) => ({ n, k }); usa(M, i);
  if (o === 3) no(); if (HAL[el]) return v.length ? no() : f(HAL[el][I]);
  if (el === 'O') {
    if (o === 2) return f('oxo'); if (!v.length) return f(W('hidroxi', 'hydroxy')); const c = v[0][0]; if (M.el[c] !== 'C') no();
    if (M.tipo[c] === 'ester') { const r = M.v[c].find(([j]) => M.el[j] === 'C'); usa(M, c, ...M.v[c].filter(([j]) => M.el[j] === 'O').map(([j]) => j)); if (!r) return f(W('formiloxi', 'formyloxy'), 1); const q = rama(M, r[0], c).n; return q === W('metil', 'methyl') ? f(W('acetoxi', 'acetoxy')) : q === W('fenil', 'phenyl') ? f(W('benzoiloxi', 'benzoyloxy'), 1) : no(); }
    return oxi(rama(M, c, i));
  }
  if (el === 'N') {
    if (o !== 1) no(); const d = v.filter(([j, k]) => M.el[j] === 'O' && k === 2); if (d.length) { usa(M, ...d.map(([j]) => j)); return d.length === 2 && v.length === 2 ? f('nitro') : d.length === 1 && v.length === 1 ? f(W('nitroso', 'nitroso')) : no(); }
    if (!v.length) return f('amino'); if (v.some(([j, k]) => M.el[j] !== 'C' || k > 1)) no();
    if (v.length === 1 && M.tipo[v[0][0]] === 'amida') { const c = v[0][0], r = M.v[c].find(([j]) => M.el[j] === 'C'); usa(M, c, M.v[c].find(([j]) => M.el[j] === 'O')[0]); return r && rama(M, r[0], c).n === W('metil', 'methyl') ? f(W('acetamido', 'acetamido')) : no(); }
    if (v.some(([j]) => DE_C.has(M.tipo[j]))) no(); return f(prefijos(v.map(([j]) => ({ ...rama(M, j, i), loc: 1 })), true) + 'amino', 1);
  }
  if (el === 'S') {
    if (t === 'sulfonico') { usa(M, ...v.map(([j]) => j)); return f('sulfo'); } if (o !== 1 || v.length > 1 || M.v[i].some(([, k]) => k > 1)) no(); if (!v.length) return f('mercapto'); const r = rama(M, v[0][0], i); return f((r.k ? `(${r.n})` : r.n) + W('tio', 'thio'), 1);
  }
  if (el !== 'C') no();
  if (DE_C.has(t) && o === 1) {
    const O = v.filter(([j]) => M.el[j] !== 'C').map(([j]) => j); usa(M, ...O); const x = v.find(([j]) => HAL[M.el[j]]), un = v.find(([j, k]) => M.el[j] === 'O' && k === 1), N = v.find(([j]) => M.el[j] === 'N');
    if (t === 'acido') return f(W('carboxi', 'carboxy')); if (t === 'aldehido') return f(W('formil', 'formyl')); if (t === 'nitrilo') return f(W('ciano', 'cyano')); if (t === 'haluro') return f(HAL[M.el[x[0]]][I] + W('carbonil', 'carbonyl'), 1);
    if (t === 'amida') return M.v[N[0]].length === 1 ? f(W('carbamoil', 'carbamoyl')) : no(); if (t === 'ester') { const c = M.v[un[0]].find(([j]) => j !== i)[0], r = oxi(rama(M, c, un[0])); return f((r.k ? `(${r.n})` : r.n) + W('carbonil', 'carbonyl'), 1); } no();
  }
  if (t === 'cetona' && o === 1 && !M.en[i]) { const c = v.find(([j]) => M.el[j] === 'C')[0]; const r = M.en[c] ? rama(M, c, i).n : !M.v[c].some(([j]) => j !== i) ? 'a' : ''; if (r === 'a' || r === W('fenil', 'phenyl')) { usa(M, c, v.find(([j]) => M.el[j] === 'O')[0]); return f(r === 'a' ? W('acetil', 'acetyl') : W('benzoil', 'benzoyl')); } }
  const lado = new Set([i]); for (const k of lado) for (const [j] of M.v[k]) if (j !== de) lado.add(j); const libre = j => lado.has(j);
  if (o === 1) { const forma = (k, p) => M.el[k] !== 'C' || M.en[k] || M.v[k].some(([, q]) => q > 1) ? '?' : '(' + M.v[k].filter(([j]) => j !== p).map(([j]) => forma(j, k)).sort().join('') + ')', s = CORTOS[forma(i, de)]; if (s) { usa(M, ...lado); return { n: s[I], k: 0, s: 1 }; } }
  const cs = (M.en[i] ? numera(M, M.en[i]) : cadenas(M, j => libre(j) && M.el[j] === 'C' && !M.en[j] && !(DE_C.has(M.tipo[j])), i)).map(c => mide(M, c, null, 0, libre));
  if (o === 1 && !M.en[i] && v.length === 1 && M.en[v[0][0]]) { const r = rama(M, v[0][0], i); if (r.n === W('fenil', 'phenyl')) return { n: W('bencil', 'benzyl'), k: 0, s: 1 }; }
  return escoge(M, cs, i, c => {
    if (c.raro || c.cor) no(); usa(M, ...c.nu.keys()); const loc = c.nu.get(i), q = ramas(M, c), y = o === 2 ? W('iliden', 'ylidene') : W('il', 'yl'); let b, sin;
    if (c.fijo) { if (!c.rad || o === 2 || !loc) no(); b = c.rad[I]; sin = b === W('fenil', 'phenyl'); if (!sin) b = loc + '-' + b; }
    else { if (loc !== 1) no(); c.mudo = c.orden.length < 3 || c.cic && c.dob.length + c.tri.length === 1 && 0; b = cuerpo(c, { t: y }); sin = 1; b = c.mul.length ? b : b.replace(/an(il|yl)/, '$1'); }
    const solo = c.cadena && c.orden.length === 1, n = une(prefijos(q, solo, solo), b), m = { [W('etenil', 'ethenyl')]: W('vinil', 'vinyl'), [W('2-propenil', '2-propenyl')]: W('alil', 'allyl') }[n];
    return m ? { n: m, k: 0, s: 1 } : { n, k: q.length || /^\d/.test(n) ? 1 : 0, s: !q.length && !/^\d/.test(n) && o === 1 };
  });
}
const oxi = r => { const n = r.n.replace(W(/(met|et|prop|but|fen)il$/, /(meth|eth|prop|but|phen)yl$/), W('$1oxi', '$1oxy')); return n !== r.n ? { n, k: r.k } : { n: (r.k ? `(${n})` : n) + W('oxi', 'oxy'), k: 1 }; };

// ---------------------------------------------------------------- La molécula entera
function nombra(M) {
  M.uso = new Set(); if (M.tipo.includes('x')) no(); const cl = ORDEN.find(k => M.tipo.includes(k)), son = k => M.tipo.map((t, i) => t === k ? i : -1).filter(i => i >= 0), todo = () => true, hidro = M.el.filter(e => e !== 'C').length;
  if (cl === 'anhidrido') {
    const c = son(cl), O = c.length === 2 && M.v[c[0]].map(([j]) => j).find(j => M.el[j] === 'O' && M.v[c[1]].some(([k]) => k === j)); if (O === undefined || O === false || M.en[c[0]] || M.v.some((_, i) => M.tipo[i] && ORDEN.indexOf(M.tipo[i]) <= ORDEN.indexOf(cl) && !c.includes(i))) no(); usa(M, O);
    const n = c.map(i => { const s = new Set([i]); for (const k of s) for (const [j] of M.v[k]) if (j !== O) s.add(j); return parte(M, s, i, O); }).sort(alfabeto); return I ? (n[0] === n[1] ? n[0] : n.join(' ')) + ' anhydride' : 'anhídrido ' + (n[0] === n[1] ? n[0] : n.join(' '));
  }
  // Con radicales sencillos: etil metil éter, trietilamina, difenil cetona.
  const radical = (j, c) => { try { return rama(M, j, c); } catch (e) { if (e) throw e; return {}; } }, sueltos = (c, k = 0) => { const r = M.v[c].filter(([j]) => M.el[j] === 'C').map(([j]) => radical(j, c)); return r.every(q => q.s) && (!k || r.every(q => /^(iso|sec-|ter-|tert-)?(m?et|meth|eth|prop|but)(il|yl)$/.test(q.n) || /^(ciclo|cyclo)/.test(q.n))) && r.map(q => ({ ...q, loc: 1 })); };
  if (hidro === 1 && son('eter').length === 1) { const r = sueltos(son('eter')[0]); usa(M, son('eter')[0]); if (r) return (r[0].n === r[1].n ? 'di' + r[0].n : r.map(q => q.n).sort(alfabeto).join(' ')) + W(' éter', ' ether'); }
  if (hidro === 1 && cl === 'amina') { const r = sueltos(son('amina')[0], 1); usa(M, son('amina')[0]); if (r && (r.every(q => q.n === r[0].n) || !r.some(q => /^(ciclo|cyclo)/.test(q.n)))) return prefijos(r, true) + W('amina', 'amine'); }
  if (hidro === 1 && cl === 'cetona') { const c = son('cetona')[0], a = M.v[c].filter(([j]) => M.el[j] === 'C').map(([j]) => j); if (!M.en[c] && a.every(j => M.en[j])) { const r = a.map(j => radical(j, c)); usa(M, c, M.v[c].find(([j]) => M.el[j] === 'O')[0]); if (r.every(q => q.s)) return (r[0].n === r[1].n ? 'di' + r[0].n : r.map(q => q.n).sort(alfabeto).join(' ')) + W(' cetona', ' ketone'); } }
  M.uso = new Set(); return general(M, cl);
}
function general(M, cl, seco) {
  const todo = () => true, dentro = DE_C.has(cl), base = j => M.el[j] === 'C' && !M.en[j], cad = (vale, d) => cadenas(M, vale).map(c => mide(M, c, cl, d, todo));
  let cs = cad(j => base(j) && (!DE_C.has(M.tipo[j]) || dentro && M.tipo[j] === cl), dentro); const cual = l => l.length && l.reduce((a, b) => mejor(b, a) < 0 ? b : a);
  // Tres o más grupos de ácido en una cadena: propanotricarboxílico.
  if (dentro && M.tipo.filter(t => t === cl).length > 2) { const l = cad(j => base(j) && !DE_C.has(M.tipo[j]), 0), a = cual(l); if (a && a.pr.length > 2) cs = l.map(c => ({ ...c, cuelga: 1 })); }
  const an = M.sis.map(s => { try { return numera(M, s).map(c => mide(M, c, cl, 0, todo)); } catch (e) { if (e) throw e; return []; } });
  if (an.some(l => !l.length)) no();
  if (!cl) for (const a of M.sis) for (const i of a) for (const [j, o] of M.v[i]) if (o === 1 && M.en[j] && M.en[j] !== a && i < j) {
    const [x, y] = [[i, a], [j, M.en[j]]].map(([k, s]) => numera(M, s).filter(c => c.fijo?.[0] === 'benceno' && c.nu.get(k) === 1)); if (!x.length || !y.length) continue; const l = [];
    for (const p of x) for (const q of y) for (const [r, t] of [[p, q], [q, p]]) l.push(mide(M, { orden: [...r.orden, ...t.orden], nu: new Map([...r.nu, ...[...t.nu].map(([k, n]) => [k, n + .5])]), fijo: ['bifenilo', 'biphenyl'], doble: 1 }, cl, 0, todo)); an.push(l);
  }
  const peso = c => [c.pr.length, c.hetero ? 1 : 0, c.doble ? 1 : 0, c.cor || c.fijo && c.orden.length > 6 ? 1 : 0, c.orden.length, c.fijo ? 3 : c.mul.length], A = an.map(l => ({ l, c: cual(l) })).sort((a, b) => -menor(peso(b.c), peso(a.c)) * -1 || 0).sort((a, b) => { const p = peso(a.c), q = peso(b.c); for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return q[i] - p[i]; return 0; })[0], C = cual(cs);
  let l = A ? A.l : cs; if (A && C) {
    const na = A.c.pr.length, nc = C.pr.length; if (nc > na || nc === na && !nc && !A.c.hetero && !A.c.doble && (C.orden.length > A.c.orden.length || C.sus.filter(s => M.en[s.j]).length > 1 || C.orden.length > 4 && C.sus.length > A.c.sus.length)) l = cs;
  }
  return escoge(M, l, undefined, c => termina(M, c, cl, seco));
}
function termina(M, c, cl, seco) {
  if (c.raro) no(); usa(M, ...c.nu.keys()); const S = ramas(M, c), p = c.pr, n = p.length, benc = c.fijo?.[0] === 'benceno', atomos = c.orden.length; if (cl && !n) no(); if (p.some(q => !q.loc)) no();
  const colg = !!cl && !(DE_C.has(cl) && c.cadena && !c.cuelga) && cl !== 'cetona'; let extra = null;
  // Lo que lleva la propia función: el radical del éster, el metal, el halógeno o los sustituyentes del N.
  for (const { i, c: de } of p) {
    usa(M, i); const v = M.v[i].map(([j]) => j).filter(j => !c.nu.has(j)); let e = '';
    if (cl === 'amina') { if (v.length && n > 1) no(); for (const j of v) S.push({ ...rama(M, j, i), loc: 'N' }); }
    else if (cl === 'cetona' || cl === 'alcohol' || cl === 'tiol' || cl === 'sulfonico') usa(M, ...v.filter(j => M.el[j] === 'O'));
    else {
      const x = v.filter(j => M.el[j] !== 'C'); usa(M, ...x);
      for (const j of x) {
        const w = M.v[j].map(([k]) => k).filter(k => k !== i); if (HAL[M.el[j]]) e = M.el[j]; else if (M.el[j] === 'O' && w.length) { if (seco !== undefined && j === seco) continue; if (METAL[M.el[w[0]]]) { usa(M, w[0]); e = M.el[w[0]]; } else { const r = rama(M, w[0], j); if (!/(il|yl)$/.test(r.n)) no(); e = r.n; extra = { ...extra, k: r.k }; } }
        else if (M.el[j] === 'N' && w.length) { if (n > 1) no(); for (const k of w) { if (M.el[k] !== 'C' || DE_C.has(M.tipo[k])) no(); S.push({ ...rama(M, k, j), loc: 'N' }); } }
      }
    }
    if (extra && extra.e !== undefined && extra.e !== e) no(); extra = { ...extra, e };
  }
  const suf = cl && { t: (n > 1 ? VECES[n] ?? no() : '') + CLASES[cl][colg ? 2 : 1][I], locs: p.map(q => q.loc) }, propio = benc && n === 1 && BENCENO[cl], quieto = S.filter(s => s.loc !== 'N'), ene = S.length - quieto.length;
  if (cl && !colg && DE_C.has(cl)) suf.locs = null; else if (cl && n === 1 && (c.cadena && atomos < 3 && !c.mul.length || c.cic && !c.cor && !c.mul.length || c.cadena && atomos === 1 || benc)) suf.locs = null;
  if (c.cadena && cl === 'cetona' && atomos < 4 && n === 1) suf.locs = p.map(q => q.loc);
  c.mudo = c.mul.length === 1 && (c.cadena ? atomos < 4 && !cl || atomos < 3 : c.cic && !c.cor && !cl && c.mul[0] === 1);
  if (c.cadena && DE_C.has(cl) && !colg && c.mul.length === 1 && atomos < 4) c.mudo = atomos < 3 || atomos === 3 && n === 1;
  let b, t, sin = false, omp = '';
  // Bencenos con nombre propio: tolueno, estireno y cumeno si solo hay uno de esos grupos.
  let R = S, uno = null; if (benc && !cl) for (const [q, es, en] of [[W('vinil', 'vinyl'), 'estireno', 'styrene'], [W('metil', 'methyl'), 'tolueno', 'toluene'], [W('isopropil', 'isopropyl'), 'cumeno', 'cumene']]) if (!uno && S.filter(s => s.n === q).length === 1) uno = { q, n: W(es, en) };
  if (uno && S.length > 1) {
    // El grupo que da el nombre es el 1; los demás, con los números más bajos.
    const k = S.find(s => s.n === uno.q).loc, d = [1, -1].map(g => S.filter(s => s.n !== uno.q).map(s => ({ ...s, loc: ((s.loc - k) * g % 6 + 6) % 6 + 1 })).sort((a, b) => a.loc - b.loc)); const z = d.map(l => ({ l, a: [...l].sort((a, b) => alfabeto(a.n, b.n) || a.loc - b.loc).map(s => s.loc) }));
    R = (menor(z[0].l.map(s => s.loc), z[1].l.map(s => s.loc)) || menor(z[0].a, z[1].a)) <= 0 ? z[0].l : z[1].l; b = uno.n;
  } else { if (uno) { R = S; } b = propio ? propio[I] : c.fijo?.[0] === 'naftaleno' && cl === 'alcohol' && n === 1 ? p[0].loc + '-' + W('naftol', 'naphthol') : cuerpo(c, suf); uno = null; }
  const pos = R.filter(s => s.loc !== 'N'), OMP = { 2: 'o-', 3: 'm-', 4: 'p-', 5: 'm-', 6: 'o-' };
  if (benc && (propio || uno) && pos.length === 1 && !ene) { omp = OMP[pos[0].loc]; sin = true; }
  else if (benc && !cl && !uno && pos.length === 2 && (pos[0].n === pos[1].n || pos.every(s => SUELTO.test(s.n)))) { omp = OMP[Math.abs(pos[1].loc - pos[0].loc) + 1]; sin = true; }
  else if (pos.length === 1 && !ene && !cl && (benc || c.cic && !c.cor && !c.mul.length || c.cadena && atomos < 3)) sin = true;
  else if (c.cadena && atomos === 1) sin = !ene;
  const x = prefijos(R, sin, sin); t = sin ? omp + une(x, b) : une(x, b);
  if (M.uso.size < M.n && seco === undefined) no();
  if (cl === 'acido' || cl === 'sulfonico') return seco !== undefined ? t : W('ácido ', '') + t;
  const e = extra?.e, di = n > 1 ? VECES[n] : ''; if (cl === 'sal') return I ? `${di}${METAL[e][1]} ${t}` : `${t} de ${di}${METAL[e][0]}`; if (cl === 'haluro') return I ? `${t} ${di}${HAL[e][3]}` : `${di}${HAL[e][2]} de ${t}`;
  if (cl === 'ester') { if (!e) no(); const r = n > 1 ? extra.k ? `${BIS[n]}(${e})` : di + e : e; return I ? `${r} ${t}` : `${t} de ${n > 1 && extra.k ? `${BIS[n]}(${e}o)` : r + 'o'}`; }
  return t;
}
/** Medio anhídrido, como el ácido del que viene: «etanoico». */
function parte(M, s, i, O) {
  const l = [...s, O], de = new Map(l.map((k, j) => [k, j])), g = { at: l.map(k => ({ el: M.el[k], h: k === O ? 1 : M.h[k], q: 0 })), en: [] }; for (const k of l) for (const [j, o] of M.v[k]) if (de.has(j) && k < j && !(k === O && j !== i || j === O && k !== i)) g.en.push([de.get(k), de.get(j), o]);
  s.forEach(k => usa(M, k)); const N = prepara(g); N.uso = new Set(); if (ORDEN.find(k => N.tipo.includes(k)) !== 'acido') no(); const n = general(N, 'acido'); if (N.tipo.filter(t => t === 'acido').length > 1) no(); return I ? n.replace(/ acid$/, '') : n.replace(/^ácido /, '');
}
/** El nombre por las reglas, o null si no hay seguridad. `idioma`: 0 español, 1 inglés. */
function nombre(g, idioma) { I = idioma; try { const M = prepara(g), n = nombra(M); return M.uso.size === M.n ? n : null; } catch (e) { if (e) throw e; return null; } }
/** Las funciones que hay, de mayor a menor prioridad. */
function funciones(g, idioma) {
  let M; try { M = prepara(g); } catch (e) { if (e) throw e; return []; } const r = ORDEN.filter(k => M.tipo.includes(k)).map(k => CLASES[k][0][idioma]); const hay = (c, es, en) => { if (c) r.push([es, en][idioma]); }, anillo = s => { try { return numera(M, s)[0]; } catch (e) { if (e) throw e; return null; } }, an = M.sis.map(anillo), plano = new Set(M.sis.filter((_, k) => an[k]?.fijo && an[k].plano).flat());
  const f = r.indexOf(['alcohol', 'alcohol'][idioma]), oh = M.tipo.map((t, i) => t === 'alcohol' && plano.has(M.v[i][0][0])); if (f >= 0 && oh.includes(true)) r.splice(f, 1, ...M.tipo.some((t, i) => t === 'alcohol' && !oh[i]) ? ['alcohol'] : [], ['fenol', 'phenol'][idioma]);
  hay(M.tipo.includes('eter') || M.v.some((v, i) => M.el[i] === 'O' && M.ani[i].length && !plano.has(i) && !v.some(([j]) => M.tipo[j])), 'éter', 'ether'); hay(M.v.some((v, i) => M.el[i] === 'N' && v.filter(([j, o]) => M.el[j] === 'O' && o === 2).length === 2), 'nitro', 'nitro'); hay(M.v.some((v, i) => HAL[M.el[i]] && v.some(([j]) => M.el[j] === 'C' && M.tipo[j] !== 'haluro')), 'halogenuro', 'halide');
  const mul = o => M.v.some((v, i) => M.el[i] === 'C' && !plano.has(i) && v.some(([j, k]) => k === o && M.el[j] === 'C' && !plano.has(j))); hay(mul(2), 'alqueno', 'alkene'); hay(mul(3), 'alquino', 'alkyne'); hay(plano.size, 'anillo aromático', 'aromatic ring'); return r;
}

// ---------------------------------------------------------------- De la estructura al dibujo
const ROTULO = { acido: ['COOH', 'HOOC'], aldehido: ['CHO', 'OHC'], nitrilo: ['CN', 'NC'], sulfonico: ['SO3H', 'HO3S'], amida: ['CONH2', 'H2NOC'], sal: ['COONa', 'NaOOC'] }, G = Math.PI / 180;
/** La molécula dibujada con enlaces de largo 1 sobre los hexágonos: { p: puntos, en: [a, b, orden, hacia dónde va el doble], rot: [{ i, t, izq }] }. Lo que acaba en un grupo se escribe: COOH, OH, NO₂… */
function dibuja(g) {
  const M = prepara(g), fuera = new Set(), rot = [], v = i => M.v[i].map(([j]) => j).filter(j => !fuera.has(j));
  M.v.forEach((w, i) => {
    const c = w.filter(([j]) => M.el[j] === 'C'), o = w.filter(([j]) => M.el[j] !== 'C').map(([j]) => j), t = M.tipo[i]; let r = null; if (c.length !== 1 || M.en[i]) return;
    if (M.el[i] === 'N' && w.filter(([, k]) => k === 2).length === 2) r = ['NO2', 'O2N']; else if (t === 'haluro') { const x = M.el[o.find(j => HAL[M.el[j]])]; r = ['CO' + x, x + 'OC']; } else if (t === 'amida' ? o.every(j => M.v[j].length === 1) : t === 'sal' ? o.some(j => M.v[j].some(([k]) => M.el[k] === 'Na')) : true) r = ROTULO[t];
    if (r) { o.forEach(j => { fuera.add(j); M.v[j].forEach(([k]) => { if (METAL[M.el[k]]) fuera.add(k); }); }); rot.push({ i, r }); }
  });
  const con = new Set(rot.map(r => r.i)); M.el.forEach((e, i) => { if (e === 'C' && v(i).length || fuera.has(i) || con.has(i)) return; const h = M.h[i], H = h ? 'H' + (h > 1 ? h : '') : ''; rot.push({ i, r: [e + H, H + e] }); con.add(i); });
  const vivos = [...M.el.keys()].filter(i => !fuera.has(i)), peso = (i, de) => 1 + v(i).filter(j => j !== de && !M.ani[i].includes(j)).reduce((s, j) => Math.max(s, peso(j, i)), 0) + (M.en[i] ? 6 : 0);
  const pol = (k, c, an) => Array.from({ length: k }, (_, i) => { const R = .5 / Math.sin(Math.PI / k); return [c[0] + R * Math.cos(an + i * 2 * Math.PI / k), c[1] + R * Math.sin(an + i * 2 * Math.PI / k)]; }), resta = (a, b) => [a[0] - b[0], a[1] - b[1]], an = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), hacia = (a, t, l = 1) => [a[0] + l * Math.cos(t), a[1] + l * Math.sin(t)], lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** Un sistema de anillos en su sitio, alrededor de (0, 0). */
  const armado = s => {
    const m = new Map(), c = s.every(i => M.el[i] === 'C') && numera(M, s)[0], pu = c && /^bi.*\[(\d+)\.(\d+)\.(\d+)\]/.exec(c.cic || '');
    if (pu && +pu[3]) {
      const [a, b, k] = pu.slice(1).map(Number), n = a + b + 2, q = pol(n, [0, 0], -90 * G + (n % 2 ? 0 : 0)); for (let i = 0; i < n; i++) m.set(c.orden[i], q[i]); const x = q[0], y = q[a + 1], u = lejos(x, y), w = [-(y[1] - x[1]) / u, (y[0] - x[0]) / u];
      for (let i = 1; i <= k; i++) { const d = k === 1 ? .3 : .28; m.set(c.orden[n - 1 + i], [x[0] + (y[0] - x[0]) * i / (k + 1) + w[0] * d, x[1] + (y[1] - x[1]) * i / (k + 1) + w[1] * d]); }

      return m;
    }
    const vueltas = new Map(); for (const i of s) for (const j of M.ani[i]) { const cola = [[i]]; for (const c of cola) { const k = c.at(-1); if (c.length > 2 && M.ani[k].includes(j) || c.length === 2 && M.ani[k].includes(j) && k !== i) { vueltas.set([...c, j].sort().join(), [...c, j]); break; } for (const x of M.ani[k]) if (!c.includes(x) && x !== j && c.length < 9) cola.push([...c, x]); } }
    const an_ = [...vueltas.values()].sort((a, b) => b.length - a.length), pon = (r, q) => r.forEach((i, k) => { if (!m.has(i)) m.set(i, q[k]); }), k0 = an_.shift(); pon(k0, pol(k0.length, [0, 0], -90 * G));
    while (m.size < s.length) {
      const t = an_.findIndex(r => r.some((i, k) => m.has(i) && m.has(r[(k + 1) % r.length]))), u = t >= 0 ? t : an_.findIndex(r => r.some(i => m.has(i))); if (u < 0) no(); const r = an_.splice(u, 1)[0], n = r.length;
      if (r.every(i => m.has(i))) continue;
      if (t >= 0) { let k = r.findIndex((i, k) => m.has(i) && m.has(r[(k + 1) % n])); const x = [...r.slice(k), ...r.slice(0, k)], [a, b] = [m.get(x[0]), m.get(x[1])], ap = .5 / Math.tan(Math.PI / n), d = an(a, b) + 90 * G, cs = [1, -1].map(z => hacia([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d, ap * z)), cerca = c => [...m.values()].filter(q => lejos(q, c) < 1.2).length, z = cerca(cs[0]) < cerca(cs[1]) ? 0 : 1, e = an(cs[z], a), g = Math.sin(an(cs[z], b) - e) > 0 ? 1 : -1; pon(x, x.map((_, i) => hacia(cs[z], e + g * i * 2 * Math.PI / n, .5 / Math.sin(Math.PI / n)))); }
      else { const k = r.findIndex(i => m.has(i)), x = [...r.slice(k), ...r.slice(0, k)], a = m.get(x[0]), w = M.ani[x[0]].filter(j => m.has(j)).map(j => an(a, m.get(j))), d = Math.atan2(-w.reduce((s, t) => s + Math.sin(t), 0), -w.reduce((s, t) => s + Math.cos(t), 0)), R = .5 / Math.sin(Math.PI / n); pon(x, pol(n, hacia(a, d, R), d + Math.PI)); }
    }
    return m;
  };
  let semilla = 11; const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647, anSis = new Map(M.sis.map(s => [s, armado(s)]));
  const prueba = suelto => {
    const P = new Map(), pon = (i, de, t, s) => {
      if (M.en[i]) { const m = anSis.get(M.en[i]), a = m.get(i), w = M.ani[i].map(j => an(a, m.get(j))), sale = Math.atan2(-w.reduce((s, t) => s + Math.sin(t), 0), -w.reduce((s, t) => s + Math.cos(t), 0)), gira = de === undefined ? 0 : t + Math.PI - sale, q = de === undefined ? a : hacia(P.get(de), t); for (const [j, b] of m) { const d = resta(b, a); P.set(j, [q[0] + d[0] * Math.cos(gira) - d[1] * Math.sin(gira), q[1] + d[0] * Math.sin(gira) + d[1] * Math.cos(gira)]); } for (const j of m.keys()) sigue(j, s); }
      else { P.set(i, de === undefined ? [0, 0] : hacia(P.get(de), t)); sigue(i, s); }
    };
    const sigue = (i, s) => {
      const u = v(i).filter(j => P.has(j)).map(j => an(P.get(i), P.get(j))), q = v(i).filter(j => !P.has(j)).sort((a, b) => peso(b, i) - peso(a, i)), n = q.length; if (!n) return; if (suelto && az() < .35) q.reverse(); if (suelto && az() < .4) s = -s; let l;
      const recto = M.v[i].some(([, o]) => o === 3) || M.v[i].filter(([, o]) => o === 2).length === 2;
      if (!u.length) l = recto ? [-30, 150] : n > 3 ? [0, 180, -90, 90] : [-30, -150, 90]; else if (u.length === 1) l = (recto ? [180] : n < 3 ? [120 * s, -120 * s] : [120 * s, -80 * s, -165 * s]).map(k => u[0] / G + k);
      else { const o = u.sort((a, b) => a - b), h = o.map((a, k) => ({ a, h: (k + 1 < o.length ? o[k + 1] : o[0] + 2 * Math.PI) - a })).sort((a, b) => b.h - a.h)[0], c = (h.a + h.h / 2) / G; l = n === 1 ? [c] : [c - 32, c + 32]; }
      q.forEach((j, k) => { if (!P.has(j)) pon(j, i, l[k] * G, -s); });
    };
    const mayor = [...M.sis].sort((a, b) => b.length - a.length)[0], punta = i => Math.max(...v(i).map(j => peso(j, i)), 0); pon(mayor ? mayor.find(i => v(i).some(j => !mayor.includes(j))) ?? mayor[0] : vivos.filter(i => v(i).length < 2).sort((a, b) => punta(b) - punta(a))[0], undefined, 0, 1);
    const R = rot.map(({ i, r }) => { const w = v(i).map(j => Math.cos(an(P.get(i), P.get(j)))), izq = w.some(c => c > .3) && !w.some(c => c < -.3), t = r[izq ? 1 : 0], l = (t.length - 1) * .27, [x, y] = P.get(i); return { i, t, izq, c: [izq ? x - l - .2 : x - .2, y - .25, izq ? x + .2 : x + l + .2, y + .25] }; });
    let nota = 9; const E = []; for (const i of vivos) for (const [j, o] of M.v[i]) if (i < j && !fuera.has(j)) E.push([i, j, o]); const med = ([i, j]) => [(P.get(i)[0] + P.get(j)[0]) / 2, (P.get(i)[1] + P.get(j)[1]) / 2], caja = (c, q) => Math.hypot(Math.max(c[0] - q[0], 0, q[0] - c[2]), Math.max(c[1] - q[1], 0, q[1] - c[3]));
    for (const i of vivos) for (const j of vivos) if (i < j && !v(i).includes(j)) nota = Math.min(nota, lejos(P.get(i), P.get(j)) / (M.en[i] && M.en[i] === M.en[j] ? .5 : 1));
    for (const e of E) for (const i of vivos) if (!e.includes(i) && !(M.en[i] && M.en[i] === M.en[e[0]] && M.en[i] === M.en[e[1]])) nota = Math.min(nota, lejos(med(e), P.get(i)) * 1.2);
    for (const r of R) { for (const i of vivos) if (i !== r.i) nota = Math.min(nota, caja(r.c, P.get(i)) * 2); for (const e of E) if (!e.slice(0, 2).includes(r.i)) nota = Math.min(nota, caja(r.c, med(e)) * 2); for (const q of R) if (q.i < r.i) nota = Math.min(nota, Math.hypot(Math.max(r.c[0] - q.c[2], 0, q.c[0] - r.c[2]), Math.max(r.c[1] - q.c[3], 0, q.c[1] - r.c[3])) * 3); }
    return { P, R, E, nota };
  };
  let b = prueba(false); for (let k = 0; k < 400 && b.nota < .95; k++) { const q = prueba(true); if (q.nota > b.nota + 1e-6) b = q; }
  // El segundo trazo de un doble va hacia dentro del anillo o hacia donde hay más dibujo.
  const { P, R, E } = b, dentro = ([i, j]) => { const a = P.get(i), c = P.get(j), s = M.en[i] && M.en[i] === M.en[j] && [...anSis.get(M.en[i]).keys()], cerca = (s || [...v(i), ...v(j)]).filter(k => k !== i && k !== j && (!s || M.ani[i].includes(k) || M.ani[j].includes(k))), x = cerca.reduce((t, k) => t + Math.sign((c[0] - a[0]) * (P.get(k)[1] - a[1]) - (c[1] - a[1]) * (P.get(k)[0] - a[0])), 0); return x < 0 ? -1 : 1; };
  return { nota: b.nota, en: E.map(e => [P.get(e[0]), P.get(e[1]), e[2], dentro(e), R.some(r => r.i === e[0]), R.some(r => r.i === e[1])]), rot: R.map(r => ({ t: r.t, izq: r.izq, p: P.get(r.i) })) };
}

// ---------------------------------------------------------------- Los nombres corrientes
// Solo los que se llaman de otra manera que por las reglas: [estructura, español, inglés]. El otro lo da `nombre`.
const CORRIENTES = [
  ['CC(C)C', 'isobutano', 'isobutane'],
  ['CCC(C)C', 'isopentano', 'isopentane'],
  ['CC(C)(C)C', 'neopentano', 'neopentane'],
  ['C=C', 'etileno', 'ethylene'],
  ['CC=C', 'propileno', 'propylene'],
  ['CC(=C)C=C', 'isopreno', 'isoprene'],
  ['C#C', 'acetileno', 'acetylene'],
  ['CC1=CC=CC=C1', 'tolueno', 'toluene'],
  ['CC(C)C1=CC=CC=C1', 'cumeno', 'cumene'],
  ['C=CC1=CC=CC=C1', 'estireno', 'styrene'],
  ['CC1=CC=CC=C1C', 'o-xileno', 'o-xylene'],
  ['CC1=CC=CC(C)=C1', 'm-xileno', 'm-xylene'],
  ['CC1=CC=C(C)C=C1', 'p-xileno', 'p-xylene'],
  ['CC1=CC(C)=CC(C)=C1', 'mesitileno', 'mesitylene'],
  ['CC1=C(N(=O)=O)C=C(N(=O)=O)C=C1N(=O)=O', 'TNT', 'TNT'],
  ['COC1=CC=CC=C1', 'anisol', 'anisole'],
  ['CC1=CC=CC=C1O', 'o-cresol', 'o-cresol'],
  ['CC1=CC=CC(O)=C1', 'm-cresol', 'm-cresol'],
  ['CC1=CC=C(O)C=C1', 'p-cresol', 'p-cresol'],
  ['OC1=CC=CC=C1O', 'catecol', 'catechol'],
  ['OC1=CC=CC(O)=C1', 'resorcinol', 'resorcinol'],
  ['OC1=CC=C(O)C=C1', 'hidroquinona', 'hydroquinone'],
  ['O=C1C=CC(=O)C=C1', 'p-benzoquinona', 'p-benzoquinone'],
  ['OC(=O)C1=CC=CC=C1O', 'ácido salicílico', 'salicylic acid'],
  ['CC(=O)OC1=CC=CC=C1C(=O)O', 'aspirina', 'aspirin'],
  ['CC(=O)NC1=CC=C(O)C=C1', 'paracetamol', 'paracetamol'],
  ['COC1=CC(C=O)=CC=C1O', 'vainillina', 'vanillin'],
  ['CC(O)C', 'alcohol isopropílico', 'isopropyl alcohol'],
  ['CC(C)(C)O', 'alcohol ter-butílico', 'tert-butyl alcohol'],
  ['OCC1=CC=CC=C1', 'alcohol bencílico', 'benzyl alcohol'],
  ['C=CCO', 'alcohol alílico', 'allyl alcohol'],
  ['OCCO', 'etilenglicol', 'ethylene glycol'],
  ['OCC(O)CO', 'glicerol', 'glycerol'],
  ['C=O', 'formaldehído', 'formaldehyde'],
  ['CC=O', 'acetaldehído', 'acetaldehyde'],
  ['CC(=O)C', 'acetona', 'acetone'],
  ['CC(=O)C1=CC=CC=C1', 'acetofenona', 'acetophenone'],
  ['C1=CC=CC=C1C(=O)C2=CC=CC=C2', 'benzofenona', 'benzophenone'],
  ['OC=O', 'ácido fórmico', 'formic acid'],
  ['CC(=O)O', 'ácido acético', 'acetic acid'],
  ['CCC(=O)O', 'ácido propiónico', 'propionic acid'],
  ['CCCC(=O)O', 'ácido butírico', 'butyric acid'],
  ['CC(O)C(=O)O', 'ácido láctico', 'lactic acid'],
  ['OC(=O)C(=O)O', 'ácido oxálico', 'oxalic acid'],
  ['OC(=O)CC(=O)O', 'ácido malónico', 'malonic acid'],
  ['OC(=O)CCC(=O)O', 'ácido succínico', 'succinic acid'],
  ['OC(=O)CCCCC(=O)O', 'ácido adípico', 'adipic acid'],
  ['OC(=O)C(O)C(O)C(=O)O', 'ácido tartárico', 'tartaric acid'],
  ['OC(=O)CC(O)(C(=O)O)CC(=O)O', 'ácido cítrico', 'citric acid'],
  ['OC(=O)C1=CC=CC=C1C(=O)O', 'ácido ftálico', 'phthalic acid'],
  ['OC(=O)C1=CC=C(C(=O)O)C=C1', 'ácido tereftálico', 'terephthalic acid'],
  ['O=C1OC(=O)C2=CC=CC=C12', 'anhídrido ftálico', 'phthalic anhydride'],
  ['O=C1OC(=O)C=C1', 'anhídrido maleico', 'maleic anhydride'],
  ['CC(=O)OC(=O)C', 'anhídrido acético', 'acetic anhydride'],
  ['CC(=O)Cl', 'cloruro de acetilo', 'acetyl chloride'],
  ['CC(=O)OC', 'acetato de metilo', 'methyl acetate'],
  ['CC(=O)OCC', 'acetato de etilo', 'ethyl acetate'],
  ['C1CCOC1', 'tetrahidrofurano (THF)', 'tetrahydrofuran (THF)'],
  ['C1COCCO1', '1,4-dioxano', '1,4-dioxane'],
  ['C1=CC=CC=C1NC2=CC=CC=C2', 'difenilamina', 'diphenylamine'],
  ['CC1=CC=C(N)C=C1', 'p-toluidina', 'p-toluidine'],
  ['NCC(=O)O', 'glicina', 'glycine'],
  ['CC(N)C(=O)O', 'alanina', 'alanine'],
  ['NC(=O)N', 'urea', 'urea'],
  ['CC(=O)N', 'acetamida', 'acetamide'],
  ['CN(C)C=O', 'dimetilformamida (DMF)', 'dimethylformamide (DMF)'],
  ['CC#N', 'acetonitrilo', 'acetonitrile'],
  ['C=CC#N', 'acrilonitrilo', 'acrylonitrile'],
  ['C1=CC=NC=C1', 'piridina', 'pyridine'],
  ['C1=CN=CN=C1', 'pirimidina', 'pyrimidine'],
  ['C1=CNC=C1', 'pirrol', 'pyrrole'],
  ['C1=COC=C1', 'furano', 'furan'],
  ['C1=CSC=C1', 'tiofeno', 'thiophene'],
  ['C1=CNC=N1', 'imidazol', 'imidazole'],
  ['C1=CC=C2C(=C1)C=CN2', 'indol', 'indole'],
  ['CN1C=NC2=C1C(=O)N(C(=O)N2C)C', 'cafeína', 'caffeine'],
  ['ClCCl', 'cloruro de metileno', 'methylene chloride'],
  ['ClC(Cl)Cl', 'cloroformo', 'chloroform'],
  ['ClC(Cl)(Cl)Cl', 'tetracloruro de carbono', 'carbon tetrachloride'],
];

// ---------------------------------------------------------------- Los ejercicios
/** Por tema, en tres niveles. El nombre de cada uno lo da `nombre`, que también es la respuesta. */
const BANCO = [
  ['Alcanos', 'Alkanes', 'CCCC CCCCCC CC(C)C CC(C)CC CC(C)CCC', 'CCC(C)CC CC(C)CC(C)C CCC(CC)C(C)C CC(C)(C)CC CCC(CC)CCC(C)C CC(C)CC(CC)CCC', 'CCC(C)(C)C(CC)CCC CCCCC(C(C)(C)C)CC(CC)CC CCC(C)C(CC)C(CCCC)C(C)C(C)C CC(C)CCC(C(C)C)C(C)CC'],
  ['Alquenos y alquinos', 'Alkenes and alkynes', 'C=CC CC=CC C#CCC C=CC=C C=CCCC', 'CC(C)=CC C#CC(C)CC C=CCC#C CC=CCC=CC C=CC(CC)CC C#CCCC#C', 'C=CC(C)C#CC C=C(CC)CC(C)C=C C#CC(CC)CC(CC)CC#C CC=CCC#CCC=C C=CCC(C(C)C)CC#CC'],
  ['Cíclicos', 'Cyclic hydrocarbons', 'C1CC1 C1CCCC1 CC1CCCC1 C1=CCCCC1 C=CC1CC1', 'CC1CCC(CC)CC1 CC1CCC=C1 C1C=CC=CC1 CC(C)C1CCC(C(C)C)C1 CCCCC1CCC1', 'CC1CC(C(C)(C)C)C=C(CC)C1 CCC1C(C#C)=CC=C1 CC(C)CC1CC1C(C)(C)C C=C1C=CC(C)CC1 CCCC1C(CC)CCC(C)CCC1'],
  ['Con puente y espiranos', 'Bridged and spiro', 'C1CC2CCC1C2 C1CCC2CCCCC2C1 C1CC2(C1)CC2 C1CCC2(C1)CCCCC2', 'CC1CC2CCC1C2 C1CC2CCC1CC2 C1=CC2CCC1C2 CCC1CC2(C1)CC2 C1CCC2(C1)CCCC=C2', 'C=CC1CC2CCC1C2 CC1CCC2CC(C)CCC2C1 CCC1CC2CCCC1C2 CC1CC2(C1)CCCCC2'],
  ['Aromáticos', 'Aromatic hydrocarbons', 'C1=CC=CC=C1 CC1=CC=CC=C1 C1=CC=CC2=CC=CC=C21 CC1=CC=C(C)C=C1 CCC1=CC=CC=C1', 'CC(C)C1=CC=CC=C1 C=CC1=CC=CC=C1 CC1=CC(CC)=CC=C1 CC1=CC=CC2=CC=CC=C21 C1=CC=C2C=C3C=CC=CC3=CC2=C1 CC1=CC(C)=CC(C)=C1', 'CC(C)(C)CC1=CC=C(C)C=C1 CCC1=CC(CC)=CC(C)=C1 CC(C)C1=CC=C2C=CC=CC2=C1 CC1=CC=CC=C1C2=CC=C(CC)C=C2 CC1=C2C=CC=CC2=CC3=CC=CC=C31 CCCC1=CC=C(C2CCCCC2)C=C1'],
  ['Halogenuros', 'Organic halides', 'CCCCl CC(Br)C ClCCl C=CCl CCCCI', 'CC(C)(C)Br CC(Cl)C(Cl)C ClC1=CC=CC=C1 BrC1CCCCC1Cl CC(Cl)CC(Br)C CC1=CC=CC(Cl)=C1', 'FC(F)(F)C(Cl)Br CC=C(I)C(I)C ClC1C=CCC1Cl CCC(C)(CC)CC(F)C BrC1=CC=C2C=C(I)C=CC2=C1 CC(Cl)C(CC)C=CC(Cl)C'],
  ['Alcoholes y fenoles', 'Alcohols and phenols', 'CCO CCCO CC(O)C OC1=CC=CC=C1 OC1CCCCC1', 'OCCO CC(C)CCO C=CCCO CC(O)CCC(F)C OC1=CC=C(C(C)C)C=C1 C#CCCCO', 'CC=C(O)C(O)C(O)C CCC1C(O)CC=CC1O CC1=CC(C)=CC(C)=C1O CC(C)CC(C)(O)CC OC1=CC=CC2=C(Br)C=CC=C21 OCC1CC1I'],
  ['Éteres', 'Ethers', 'COC CCOC CCOCC COC1CC1', 'CC(C)OCCC CC(C)(C)OC1=CC=CC=C1 COC1=CC=C(OC)C=C1 CCOCCOCC C1CCCCC1OC1=CC=CC=C1', 'CCOCC(Br)C(O)C=CC CCOC1=CC(O)=CC(OCC)=C1 CCOC1C=CC1 COCC(C)C(O)C(C)C COC1=CC=CC(Cl)=C1'],
  ['Cetonas', 'Ketones', 'CC(=O)C CCC(=O)C O=C1CCCCC1 CCC(=O)CC', 'CC(=O)CC(=O)C CC(C)C(=O)CC C=CC(=O)CC O=C1CCCC(C)C1 CC(=O)CC1=CC=CC=C1 C1=CC=CC=C1C(=O)C2=CC=CC=C2', 'CC(=O)C(Br)C(=O)CC OCC(=O)C(O)CO CC=CC(=O)C=C O=C1C=CC(=O)C1 C1CCCC1C(=O)C2=CC=CC=C2 CC(=O)C(OC)CC(C)(C)OC'],
  ['Aldehídos', 'Aldehydes', 'CC=O CCC=O CCCC=O O=CC1=CC=CC=C1', 'CC(C)CC=O O=CCCC=O CC=C(Cl)CC=O BrC1=CC=CC=C1C=O O=CC1CCCC1', 'CC(O)C(O)C=O CC(=O)C(OC)C=O COC1=CC(C=O)=CC=C1O O=CC1CC(O)C1O C=CCC(C(C)CC)CC=O O=CC(O)C(C)C(Cl)C=O'],
  ['Ácidos carboxílicos', 'Carboxylic acids', 'CC(=O)O CCC(=O)O CCCCC(=O)O OC(=O)C1=CC=CC=C1', 'CC(C)CC(=O)O CC(O)C(=O)O OC(=O)CCCCC(=O)O OC(=O)C1CCCCC1 ClC1=CC=CC=C1C(=O)O CC(C)=CC(=O)O', 'OC(=O)CC(O)(C(=O)O)CC(=O)O CC(C=O)C(=O)CC(=O)O OC(=O)C1CCCCC1=O C=CC#CC(C1=CC=CC=C1)C(=O)O OC(=O)C1=CC=CC2=C(Br)C=CC=C21 CCC(O)C(O)CC(C)C(=O)O'],
  ['Derivados de ácido', 'Acid derivatives', 'CC(=O)OC CC(=O)Cl CC(=O)OCC CC(=O)O[Na]', 'CCC(=O)OC(C)C CC(=O)OC(=O)C O=C(Cl)C1=CC=CC=C1 COC(=O)C1=CC=CC=C1 CCCC(=O)Br', 'CC(=O)OC(=O)CC CCOC(=O)CCC(=O)OCC C=CCC(=O)OC1=CC=CC=C1 CC(Cl)CC(=O)OCC(C)C O=C(Cl)C1CCCCC1'],
  ['Amidas', 'Amides', 'CC(=O)N CCC(=O)N NC(=O)C1=CC=CC=C1', 'CC(C)CC(=O)N CCC(=O)NC NC(=O)C1CCCCC1 CC(=O)N(C)C', 'CC(Br)CC(=O)NCC CC=CC(=O)N NC(=O)CCCCC(=O)N CCN(CC)C(=O)C1=CC=CC=C1'],
  ['Aminas', 'Amines', 'CN CCN CNC NC1=CC=CC=C1', 'CCN(C)C CC(N)CCCCC NCCCCN CNC1=CC=CC=C1 CC1=CC=C(N)C=C1', 'CC(C)CC(N)C(C)C CCCCCN(C)CC NC1CCC(C)CC1 NCC(O)CC NC1=CC(Cl)=CC(Cl)=C1'],
  ['Nitrilos y nitrocompuestos', 'Nitriles and nitro compounds', 'CC#N CCC#N CN(=O)=O O=N(=O)C1=CC=CC=C1', 'CC(C)CC#N N#CCCCC#N CC(N(=O)=O)CC N#CC1=CC=CC=C1 CC1=CC=C(N(=O)=O)C=C1', 'C=CCC(C)C#N N#CC1CCCC1 CC1=C(N(=O)=O)C=C(N(=O)=O)C=C1N(=O)=O CC(Cl)C(C)C(C)N(=O)=O O=N(=O)C1=CC=CC(C#N)=C1'],
];
return { nombre, funciones, dibuja, CORRIENTES, BANCO };
})();
