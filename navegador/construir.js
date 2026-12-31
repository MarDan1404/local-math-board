// Prepara la versión web en `publicar/`: npm install && npm run construir (en esta carpeta).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { createHash } = require('crypto');
const R = path.join(__dirname, '..'), S = process.env.SALIDA || path.join(R, 'publicar'), web = f => path.join(R, 'web', f), aqui = f => path.join(__dirname, f);
execFileSync('cargo', ['build', '--release', '--manifest-path', aqui('Cargo.toml'), '--target', 'wasm32-unknown-unknown', '--target-dir', path.join(R, 'target/navegador')], { stdio: 'inherit', env: { ...process.env, RUSTFLAGS: '-C link-arg=-zstack-size=8388608' } });
for (const d of ['modelo', 'ort']) fs.mkdirSync(path.join(S, d), { recursive: true });
const huella = v => { const h = createHash('sha256'); v.forEach(b => h.update(b)); return h.digest('hex').slice(0, 12); }, pon = (f, b) => fs.writeFileSync(path.join(S, f), b);
const cambia = (t, a, b) => { if (t.split(a).length !== 2) throw Error('No encuentro ' + a); return t.replace(a, b); };
const F = Object.fromEntries(['idioma.js', 'app.js', 'quimica.js', 'nombres.js', 'cuenta.js', 'estilo.css', 'icono.svg'].map(f => [f, fs.readFileSync(web(f))])); for (const f of ['puente.js', 'obrero.js']) F[f] = fs.readFileSync(aqui(f));
F['nube.js'] = fs.readFileSync(process.env.NUBE || web('nube.js'));
F['navegador.wasm'] = fs.readFileSync(path.join(R, 'target/navegador/wasm32-unknown-unknown/release/navegador.wasm'));
let h = fs.readFileSync(web('index.html'), 'utf8').replace(/(href|src)="\//g, '$1="'); h = cambia(h, '<script src="nube.js">', '<div id="lector" class="flota" role="status" hidden></div>\n<script src="puente.js"></script>\n<script src="nube.js">'); F['index.html'] = Buffer.from(h);
for (const [f, b] of Object.entries(F)) pon(f, b);
const M = ['modelo/tokenizer.json', 'modelo/encoder_model.onnx', 'modelo/decoder_model.onnx'], O = ['ort.webgpu.min.js', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm'];
for (const f of M) fs.copyFileSync(path.join(R, f), path.join(S, f)); for (const f of O) fs.copyFileSync(aqui('node_modules/onnxruntime-web/dist/' + f), path.join(S, 'ort', f));
fs.copyFileSync(path.join(R, 'modelo/README.md'), path.join(S, 'modelo/README.md'));
let s = fs.readFileSync(aqui('sw.js'), 'utf8'); const mod = huella([...M, ...O.map(f => 'ort/' + f)].map(f => fs.readFileSync(path.join(S, f))));
s = cambia(s, '__ARCHIVOS__', JSON.stringify([...Object.keys(F), 'modelo/tokenizer.json', 'ort/ort.webgpu.min.js'])); s = cambia(s, '__MODELO__', mod); s = cambia(s, '__VERSION__', huella([...Object.values(F), s])); pon('sw.js', s); pon('.nojekyll', ''); for (const f of ['privacidad.html', 'permiso.html']) fs.copyFileSync(aqui(f), path.join(S, f));
console.log('Lista en publicar/:', Math.round(fs.readdirSync(S, { recursive: true }).map(f => fs.statSync(path.join(S, f))).filter(x => x.isFile()).reduce((a, x) => a + x.size, 0) / 1e6), 'MB');
