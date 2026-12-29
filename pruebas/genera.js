// Genera escritura a mano sintética, con temblor, inclinación y tamaño variables, para medir el lector.
const PI = Math.PI, arc = (cx, cy, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const G = {
  0: [[.6, [arc(.3, .5, .28, .5, -PI / 2, -PI / 2 - 2 * PI, 24)]]], 1: [[.3, [[[.02, .22], [.2, 0], [.2, 1]]]], [.12, [[[.06, 0], [.05, 1]]]]],
  2: [[.6, [[...arc(.3, .27, .27, .27, -PI * .95, PI * .2), [.02, 1], [.6, .98]]]]], 3: [[.55, [[...arc(.25, .25, .25, .25, -PI * .85, PI * .5), ...arc(.25, .74, .28, .26, -PI * .5, PI * .85)]]]],
  4: [[.6, [[[.38, 0], [0, .65], [.6, .65]], [[.42, .35], [.42, 1]]]]], 5: [[.55, [[[.5, 0], [.1, .02], [.06, .42], ...arc(.24, .68, .29, .3, -PI * .6, PI * .8)]]]],
  6: [[.55, [[[.45, .02], [.15, .35], ...arc(.28, .72, .26, .28, -PI, PI, 20)]]]], 7: [[.55, [[[0, .02], [.55, .02], [.2, 1]]]], [.55, [[[0, .02], [.55, .02], [.2, 1]], [[.12, .5], [.5, .48]]]]],
  8: [[.55, [[...arc(.28, .25, .22, .24, PI / 2, PI / 2 + 2 * PI, 18), ...arc(.28, .75, .27, .26, -PI / 2, -PI / 2 + 2 * PI, 18)]]]], 9: [[.55, [[...arc(.27, .28, .25, .27, 0, -2 * PI, 18), [.5, .5], [.42, 1]]]]],
  '+': [[.55, [[[.02, .55], [.55, .55]], [[.28, .28], [.28, .82]]]]], '-': [[.5, [[[.02, .55], [.5, .54]]]]], '=': [[.55, [[[.02, .42], [.55, .41]], [[.02, .66], [.55, .67]]]]],
  '*': [[.4, [[[.03, .38], [.37, .75]], [[.37, .38], [.03, .75]]]]], '.': [[.1, [[[.04, .97], [.06, .99]]]]],
  x: [[.5, [[[0, .4], [.2, .55], [.48, 1]], [[.48, .4], [0, 1]]]], [.55, [arc(.0, .7, .24, .3, -PI * .5, PI * .5), arc(.52, .7, .24, .3, -PI * .5, -PI * 1.5)]]],
  y: [[.5, [[[0, .4], [.05, .7], [.25, .85], [.45, .65], [.48, .4], [.45, 1.1], [.25, 1.4], [0, 1.25]]]], [.5, [[[0, .4], [.24, .9]], [[.48, .4], [.1, 1.4]]]]], z: [[.5, [[[0, .42], [.48, .42], [0, 1], [.5, .98]]]]],
  a: [[.55, [[...arc(.23, .7, .22, .3, -PI * .1, -PI * 2, 16), [.46, .42], [.46, .95], [.55, 1]]]]], '(': [[.25, [arc(.3, .5, .25, .6, -PI * .65, -PI * 1.35)]]], ')': [[.25, [arc(-.05, .5, .25, .6, -PI * .35, PI * .35)]]],
  s: [[.45, [[[.4, .48], [.22, .4], [.05, .52], [.2, .68], [.38, .82], [.2, 1], [.02, .92]]]]], i: [[.12, [[[.06, .42], [.06, 1]], [[.05, .18], [.07, .2]]]]], '<': [[.45, [[[.45, .35], [.02, .65], [.45, .92]]]]], '>': [[.45, [[[.02, .35], [.45, .65], [.02, .92]]]]],
  b: [[.45, [[[.03, 0], [.03, .7], ...arc(.22, .72, .2, .28, -PI * .8, PI * .9, 16)]]]], d: [[.5, [[...arc(.23, .72, .22, .28, -PI * .1, -PI * 2, 16), [.45, 0], [.46, 1]]]]],
  '!': [[.12, [[[.06, 0], [.06, .7]], [[.05, .95], [.07, .98]]]]], ',': [[.12, [[[.08, .95], [.02, 1.15]]]]],
  C: [[.6, [arc(.34, .5, .32, .5, -PI * .25, -PI * 1.75, 20)]]],
  n: [[.5, [[[.02, .42], [.03, 1], [.05, .6], [.25, .42], [.42, .58], [.44, 1]]]]],
};
let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647 - .5;
const linea = (t, x, y, h, e) => {
  const o = []; let sup = false;
  for (const c of t) {
    if (c === '^') { sup = true; continue; }
    const v = G[c], [w, r] = v[e % v.length], H = (sup ? .55 : 1) * h * (1 + az() * .12 * e), Y = (sup ? y - h * .28 : y) + az() * h * .06 * e, inc = [0, .18, -.08][e], f = az() * 6;
    for (const q of r) { const p = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[Math.min(i + 1, q.length - 1)]; for (let k = 0; k < 4; k++) { const X = a[0] + (b[0] - a[0]) * k / 4, Q = a[1] + (b[1] - a[1]) * k / 4; p.push([x + (X + (1 - Q) * inc) * H + Math.sin(Q * 7 + f) * h * .012 * (e + 1), Y + Q * H + Math.cos(X * 8 + f) * h * .012 * (e + 1)]); } } o.push(p); }
    x += (w + .2 + az() * .1 * e) * H; sup = false;
  }
  return o;
};
const T = ['12+35=', '7*8=', 'x=5', 'x+10=', 'y=x^2', '250-75=', '3.5*2=', '9*(4-1)=', 'y=2x+1', 'z=x+y', 'a=12', '2a+6=', '100+200+300=', 'y=sin(x)', '6^2=', 'z=x^2-y^2', '81-9=', 'y=x', '1.5+2.25=', '40*60=', 'y=3x-7', '8+8=', 'x=30', '2x='];
const NUEVOS = ['y=ax+b', 'y>x^2', 'y<2x+1', 'y=x^2-2x', 'y=bx^2', 'x^2+y^2=4', 'y=ax^2', '1<x<3'];
/** ∫ de `a` a `b`, con sus límites pequeños a la derecha del signo. */
const integral = (a, b, t, e) => [[...arc(26, -18, 11, 14, -PI * .1, -PI, 8), [14, 30], ...arc(3, 74, 11, 14, 0, PI * .9, 8)], ...linea(a, 24, 66, 24, e), ...linea(b, 40, -30, 24, e), ...linea(t, 58, 0, 56, e)];
const ancho = t => Math.max(...t.flat().map(q => q[0])), mueve = (t, dx) => t.map(s => s.map(([u, v]) => [u + dx, v]));
const pi = (x, y, h) => [[[x, y + h * .2], [x + h * .32, y + h * .15], [x + h * .66, y + h * .18]], [[x + h * .2, y + h * .2], [x + h * .17, y + h * .7], [x + h * .1, y + h]], [[x + h * .47, y + h * .2], [x + h * .44, y + h * .75], [x + h * .48, y + h * .96], [x + h * .58, y + h * .97]]];
/** Fracciones [arriba, abajo] y signos sueltos en fila, con la raya a la altura y. «2p» es 2π. */
const fila = (ps, x, y, h, e) => ps.flatMap(t => {
  let s;
  if (typeof t === 'string') s = linea(t, x, y - h * .54, h, e);
  else {
    const [a, b] = [linea(t[0], x, y - h * 1.22, h, e), t[1] === '2p' ? [...linea('2', x, y + h * .28, h, e), ...pi(x + h * .75, y + h * .28, h)] : linea(t[1], x, y + h * .28, h, e)];
    const w = Math.max(ancho(a), ancho(b));
    s = [...mueve(a, (w - ancho(a)) / 2), [[x - 6, y], [w + 8, y]], ...mueve(b, (w - ancho(b)) / 2)];
  }
  x = ancho(s) + h * .42; return s;
});
/** Redondea las esquinas, como una pluma de verdad: así es como el lector se inventaba cosas tras el «=». */
const suave = p => { for (let k = 0; k < 2; k++) p = p.map((q, i) => i && i < p.length - 1 ? [0, 1].map(e => (p[i - 1][e] + 2 * q[e] + p[i + 1][e]) / 4) : q); return p; };
const FRACCIONES = [['((x+1)/(2pi))-((x)/(2pi))=', [['x+1', '2p'], '-', ['x', '2p'], '='], 12], ['((x)/(2))+((x)/(3))=', [['x', '2'], '+', ['x', '3'], '='], 3], ['((x+1)/(2))=5', [['x+1', '2'], '=', '5'], 3], ['((x)/(2))=((5)/(4))', [['x', '2'], '=', ['5', '4']], 3]];
/** Combinatoria: ['b', n, k] es n sobre k entre paréntesis; ['s', n, k] es ⁿCₖ y ['i', n, k], C con k arriba y n abajo. */
const combina = (ps, h, e) => {
  let x = 0; const o = [];
  for (const q of ps) {
    let t;
    if (typeof q === 'string') t = linea(q, x, 0, h, e);
    else if (q[0] === 'b') {
      const w = h * .3, a = linea(q[1], x + w, -h * .55, h * .8, e), b = linea(q[2], x + w, h * .55, h * .8, e), W = Math.max(ancho(a), ancho(b)) + h * .12, arco = (c, s) => arc(c, h * .42, h * .28, h * 1.15, -PI * .5 - s * PI * .06, -PI * .5 - s * PI * .94, 14);
      t = [arco(x + h * .3, 1), ...mueve(a, (W - ancho(a)) / 2), ...mueve(b, (W - ancho(b)) / 2), arco(W, -1)];
    } else if (q[0] === 's') { const a = linea(q[1], x, -h * .25, h * .5, e), c = linea('C', ancho(a) + h * .08, 0, h, e); t = [...a, ...c, ...linea(q[2], ancho(c) + h * .08, h * .7, h * .5, e)]; }
    else { const c = linea('C', x, 0, h, e); t = [...c, ...linea(q[2], ancho(c) + h * .06, -h * .25, h * .5, e), ...linea(q[1], ancho(c) + h * .06, h * .75, h * .5, e)]; }
    o.push(...t); x = ancho(t) + h * .25;
  }
  return o;
};
const COMBINA = [['5!=', ['5!='], '120'], ['4!+3=', ['4!+3='], '27'], ['7!=', ['7!='], '5040'], ['3!*2=', ['3!*2='], '12'], ['6!-10=', ['6!-10='], '710'],
  ['5C2', ['5C2='], '10'], ['8C3', ['8C3='], '56'], ['10C4', ['10C4='], '210'], ['6C2+1', ['6C2+1='], '16'], ['C(5,2)', ['C(5,2)='], '10'], ['C(8,3)', ['C(8,3)='], '56'], ['C(10,4)', ['C(10,4)='], '210'],
  ['(5 2)', [['b', '5', '2'], '='], '10'], ['(8 3)', [['b', '8', '3'], '='], '56'], ['(10 4)', [['b', '10', '4'], '='], '210'], ['3(6 2)', ['3', ['b', '6', '2'], '='], '45'], ['(7 3)+1', [['b', '7', '3'], '+1='], '36'], ['(5 2)(4 1)', [['b', '5', '2'], ['b', '4', '1'], '='], '40'],
  ['5C2 con índices', [['s', '5', '2'], '='], '10'], ['8C3 con índices', [['s', '8', '3'], '='], '56'], ['C 9 2', [['i', '9', '2'], '='], '36'], ['C 7 3', [['i', '7', '3'], '='], '35']];
module.exports = { linea, integral, combina };
if (require.main === module && process.argv[2] === 'fracciones') {
  console.log(JSON.stringify(FRACCIONES.flatMap(([t, f, n]) => Array.from({ length: n }, (_, i) => ({ t, p: fila(f, 30, 0, 42, i % 3 && n < 12 ? i % 3 : 0).map(s => suave(s).flat()) })))));
} else if (require.main === module && process.argv[2] === 'combinatoria') {
  console.log(JSON.stringify(COMBINA.flatMap(([t, f, v]) => [0, 1, 2].map(e => ({ t, v, p: combina(f, 56, e).map(s => suave(s).flat()) })))));
} else if (require.main === module) {
  const lista = process.argv[2] === 'nuevos' ? NUEVOS : T;
  const v = [0, 1, 2].flatMap(e => lista.map(t => ({ t, e, p: linea(t, 0, 0, 56, e) })));
  if (lista === NUEVOS) for (const e of [0, 1, 2]) for (const [a, b, t] of [['0', '2', 'x^2dx'], ['1', '3', '2xdx='], ['0', '1', 'xdx=']]) v.push({ t: `∫_${a}^(${b})${t}`, e, p: integral(a, b, t, e) });
  console.log(JSON.stringify(v));
}
