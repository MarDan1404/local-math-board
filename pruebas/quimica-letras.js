// Letra sintética de moléculas. `node pruebas/quimica-letras.js` escribe target/quimica-letras.json; tras
// `cargo test --release letras_quimicas -- --ignored`, `node pruebas/quimica-letras.js juzga` cuenta los aciertos.
const fs = require('fs'), D = __dirname + '/../target/', PI = Math.PI, { linea } = require('./genera.js');
const arc = (cx, cy, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const G = {
  C: [.6, [arc(.34, .5, .32, .5, -PI * .25, -PI * 1.75, 20)]], O: [.7, [arc(.34, .5, .33, .5, -PI / 2, -PI * 2.5, 24)]],
  H: [.65, [[[.03, 0], [.04, 1]], [[.58, 0], [.57, 1]], [[.04, .5], [.57, .48]]]], N: [.65, [[[.04, 1], [.05, 0], [.55, 1], [.57, 0]]]],
  S: [.55, [[...arc(.28, .25, .24, .25, -PI * .2, -PI * 1.4, 10), ...arc(.26, .74, .25, .26, -PI * .5, PI * .8, 10)]]], F: [.5, [[[.05, 0], [.05, 1]], [[.05, .02], [.5, 0]], [[.05, .48], [.42, .47]]]],
  P: [.55, [[[.05, 0], [.05, 1]], [[.05, .02], ...arc(.2, .27, .3, .26, -PI / 2, PI / 2, 12), [.05, .54]]]], l: [.15, [[[.07, 0], [.07, 1]]]],
  B: [.55, [[[.05, 0], [.05, 1]], [[.05, .02], ...arc(.2, .24, .25, .23, -PI / 2, PI / 2, 10), [.07, .48], ...arc(.22, .74, .3, .25, -PI / 2, PI / 2, 10), [.05, 1]]]], r: [.35, [[[.04, .42], [.05, 1], [.06, .62], [.18, .45], [.32, .46]]]],
  I: [.35, [[[.17, 0], [.17, 1]], [[.02, 0], [.32, 0]], [[.02, 1], [.32, 1]]]],
};
let s = 11; const az = () => (s = s * 16807 % 2147483647) / 2147483647 - .5;
/** Los trazos de «CH3» o «CO2H» a la altura `h`, con las cifras de subíndice. */
function letras(t, h = 30, e = 1) {
  const o = []; let x = 0;
  for (const c of t) {
    if (/\d/.test(c)) { const v = linea(c, x, h * .62, h * .55, e); o.push(...v); x = Math.max(...v.flat().map(q => q[0])) + h * .18; continue; }
    const [w, r] = G[c], H = h * (1 + az() * .12 * e), Y = az() * h * .08 * e, inc = [0, .16, -.08][e], f = az() * 6;
    for (const q of r) { const p = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[Math.min(i + 1, q.length - 1)]; for (let k = 0; k < 4; k++) { const X = a[0] + (b[0] - a[0]) * k / 4, Q = a[1] + (b[1] - a[1]) * k / 4; p.push([x + (X + (1 - Q) * inc) * H + Math.sin(Q * 7 + f) * h * .012 * (e + 1), Y + Q * H + Math.cos(X * 8 + f) * h * .012 * (e + 1)]); } } o.push(p); }
    x += (w + .14 + az() * .08 * e) * H;
  }
  return o;
}
module.exports = { letras };
const CASOS = ['OH', 'HO', 'CH3', 'H3C', 'NH2', 'H2N', 'N', 'O', 'NH', 'COOH', 'CHO', 'Cl', 'Br', 'F', 'I', 'S', 'SH', 'CN', 'NO2', 'CO2H', 'OCH3', 'H', 'CH2', 'CH', 'C', 'CH2OH', 'NH3', 'P', 'SO3H'], NO = ['2', '3', '6', '+', 'x', 'a', 'z', '12', '='];
if (require.main === module && process.argv[2] !== 'juzga') fs.writeFileSync(D + 'quimica-letras.json', JSON.stringify([...CASOS.flatMap(t => [0, 1, 2, 1, 2].map(e => [t, letras(t, 30, e)])), ...NO.flatMap(t => [0, 1, 2].map(e => ['no ' + t, linea(t, 0, 0, 30, e)]))]));
else if (require.main === module) for (const [t, r] of JSON.parse(fs.readFileSync(D + 'quimica-leidas.json'))) console.log(t.padEnd(7), r.map(([a, p]) => a.replace(/[ {}]/g, '') + ' ' + p.toFixed(2)).join(' | '));
