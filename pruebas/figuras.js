// node pruebas/figuras.js [pizarra.json]: figuras al mantener el lápiz, con trazos reales (figuras.json) y sintéticos.
const fs = require('fs'), src = fs.readFileSync(__dirname + '/../web/app.js', 'utf8').replace(/\r/g, '');
const toma = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const { figuraDe, casiRecto } = new Function(`const cam = { z: 1 }, quimica = () => false; const lim = (v, a, b) => Math.min(b, Math.max(a, v));
${toma('function unirCajas', 'function caja(')}${toma('function distSeg', 'function local(')}${toma('/** El trazo `p` convertido', '/** Con el lápiz quieto')}; return { figuraDe, casiRecto };`)();
const dice = p => { if (casiRecto(p)) return 'recta'; const f = figuraDe(p); return !f ? 'nada' : f.curva ? 'curva' : f.v.length + ' lados'; };
module.exports = { figuraDe, casiRecto, dice };
if (require.main !== module) return;
if (process.argv[2]) {
  for (const [i, o] of JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).objetos.entries()) if (o.t === 'trazo') { figuraDe.err = null; const d = dice(o.p); if (d !== 'nada' && d !== 'recta' || figuraDe.err) console.log(i, d, JSON.stringify(figuraDe.err, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v), figuraDe(o.p)?.curva ? '' : JSON.stringify(figuraDe(o.p)?.v.map(q => q.map(Math.round)))); }
  return;
}
let mal = 0; const pide = (n, d, q) => { if (d !== q) { mal++; console.log('MAL', n, d, 'esperaba', q); } };
for (const { nombre, p, es } of JSON.parse(fs.readFileSync(__dirname + '/figuras.json', 'utf8'))) pide(nombre, dice(p), es);
// Sintéticas: temblor suave, esquinas y cierre imperfectos, giro cualquiera.
let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
const traza = (v, abre) => { const p = [], T = 2 + az() * 3, f1 = az() * 6, f2 = az() * 6; const n = v.length; let k = 0; for (let i = 0; i < n; i++) { const a = v[i], b = v[(i + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < m; j++, k++) p.push(a[0] + (b[0] - a[0]) * j / m + T * Math.sin(k / 9 + f1), a[1] + (b[1] - a[1]) * j / m + T * Math.sin(k / 11 + f2), .5); } return p.slice(0, Math.floor(p.length / 3 * (1 - abre)) * 3); };
const reg = (k, r, g, e = 1) => Array.from({ length: k }, (_, i) => [300 + r * Math.cos(g + i * 2 * Math.PI / k), 300 + r * e * Math.sin(g + i * 2 * Math.PI / k)]);
const cuenta = {}; for (let i = 0; i < 200; i++) for (const [n, v, es] of [['triángulo', reg(3, 90, az() * 6), '3 lados'], ['cuadrado', reg(4, 90, az() * 6), '4 lados'], ['rectángulo', [[100, 100], [330, 105], [328, 210], [102, 206]], '4 lados'], ['pentágono', reg(5, 100, az() * 6), '5 lados'], ['hexágono', reg(6, 110, az() * 6), '6 lados'], ['círculo', reg(60, 80, 0), 'curva'], ['elipse', reg(60, 120, 0, .5), 'curva']]) { const c = cuenta[n] ??= { bien: 0 }, d = dice(traza(v, az() * .05)); d === es ? c.bien++ : c[d] = (c[d] || 0) + 1; }
for (const [n, c] of Object.entries(cuenta)) { console.log(n, JSON.stringify(c)); if (c.bien < (n === 'hexágono' ? 170 : 185)) mal++; }
// Con mucho temblor, un hexágono se confunde a veces con un círculo.
// Lo que no es una figura cerrada se queda como está.
const cur = f => { const p = []; for (let i = 0; i <= 60; i++) p.push(...f(i / 60), .5); return p; };
for (const [n, f] of [['parábola', t => [100 + 200 * t, 300 - 700 * t * (1 - t)]], ['seno', t => [100 + 300 * t, 200 + 60 * Math.sin(t * 9)]], ['letra C', t => [200 + 60 * Math.cos(.9 + 4.5 * t), 200 + 60 * Math.sin(.9 + 4.5 * t)]], ['ocho', t => [200 + 40 * Math.sin(t * 12.56), 200 + 80 * Math.cos(t * 6.28)]], ['ele', t => t < .6 ? [100, 100 + 200 * t] : [100 + 200 * (t - .6), 220]], ['espiral', t => [200 + 90 * t * Math.cos(t * 14), 200 + 90 * t * Math.sin(t * 14)]]]) pide(n, dice(cur(f)), 'nada');
console.log(mal ? mal + ' fallos' : 'todo bien'); process.exit(mal ? 1 : 0);
