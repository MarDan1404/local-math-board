// Cálculo (Rust) y modelo de letra (ONNX Runtime), en segundo plano para que escribir nunca se trabe.
importScripts('ort/ort.webgpu.min.js');
const LADO = 384, bytes = async f => { const r = await fetch(f); if (!r.ok) throw Error('No se pudo descargar ' + f); return r.arrayBuffer(); };
let x, vocabulario, enc, dec, con;

const meter = b => { const p = x.reservar(b.length); new Uint8Array(x.memory.buffer).set(b, p); return [p, b.length]; };
function sacar(p) { const n = new DataView(x.memory.buffer).getUint32(p, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(x.memory.buffer, p + 4, n))); x.soltar(p, n + 4); if (j.error) throw Error(j.error); return j; }
let modulo; async function instanciar() { modulo ||= await WebAssembly.compile(await bytes('navegador.wasm')); vocabulario ||= new Uint8Array(await bytes('modelo/tokenizer.json')); x = (await WebAssembly.instantiate(modulo, {})).exports; sacar(x.abrir(...meter(vocabulario))); }
const instancia = instanciar();
async function llamar(que, v) {
  await instancia;
  // Tras un fallo de dentro, la instancia queda inservible: se estrena otra.
  try { return sacar(x.llamar(que, ...meter(new TextEncoder().encode(JSON.stringify(v))))); } catch (e) { if (e instanceof WebAssembly.RuntimeError) { await instanciar(); throw Error('Error interno'); } throw e; }
}

/** Descarga un archivo del modelo avisando de cuánto lleva. */
const lleva = {}, PESO = 119537023;
async function modelo(f) {
  const r = await fetch('modelo/' + f); if (!r.ok) throw Error('No se pudo descargar el lector de letra'); const v = [], l = r.body.getReader(); let n = 0;
  for (let q; !(q = await l.read()).done;) { v.push(q.value); lleva[f] = n += q.value.length; postMessage({ progreso: Math.min(1, Object.values(lleva).reduce((a, b) => a + b) / PESO) }); }
  const b = new Uint8Array(n); n = 0; for (const c of v) { b.set(c, n); n += c.length; } return b;
}
async function sesiones(ep) {
  const [e, d] = await Promise.all(['encoder_model.onnx', 'decoder_model.onnx'].map(modelo)), o = { executionProviders: [ep] };
  enc = await ort.InferenceSession.create(e, ep === 'webgpu' ? { ...o, preferredOutputLocation: 'gpu-buffer' } : o); dec = await ort.InferenceSession.create(d, o); con = ep;
  if (ep === 'webgpu') { const h = await mirar(new Float32Array(3 * LADO * LADO).fill(1)); for (const l of [16, 40]) await ultimo(h, Array(l).fill(1n)); h.dispose(); }
}
ort.env.wasm.wasmPaths = new URL('ort/', location.href).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(8, navigator.hardwareConcurrency || 1) : 1;
let abriendo; const abrir = () => abriendo ||= (async () => {
  try { if (!/sin-gpu/.test(location.search) && await navigator.gpu?.requestAdapter()) return await sesiones('webgpu'); } catch (e) { console.warn('Sin tarjeta gráfica:', e); }
  await sesiones('wasm');
})().catch(e => { abriendo = null; throw e; }).finally(() => postMessage({ progreso: 1 }));

/** Lo que da el modelo para el último de `ids`. Se rellena hasta un largo fijo, que no lo cambia (solo mira hacia atrás), para que la tarjeta gráfica no se prepare en cada paso. */
async function ultimo(h, ids) {
  const l = [16, 40, 120].find(l => l >= ids.length), t = new BigInt64Array(l); t.set(ids);
  const { logits } = await dec.run({ input_ids: new ort.Tensor('int64', t, [1, l]), encoder_hidden_states: h }), v = logits.dims[2]; return logits.data.slice((ids.length - 1) * v, ids.length * v);
}
const mirar = async rgb => (await enc.run({ pixel_values: new ort.Tensor('float32', rgb, [1, 3, LADO, LADO]) })).last_hidden_state;
/** Pasa por el modelo la imagen que Rust dejó pendiente, símbolo a símbolo. */
async function leerImagen() {
  const p = x.imagen(), n = LADO * LADO, gris = new Float32Array(x.memory.buffer.slice(p, p + n * 4)), rgb = new Float32Array(3 * n); x.soltar(p, n * 4);
  for (let i = 0; i < n; i++) rgb[i] = rgb[i + n] = rgb[i + 2 * n] = gris[i] * 2 - 1;
  const h = await mirar(rgb), ids = [1n];
  try {
    for (; ;) {
      const u = await ultimo(h, ids);
      const s = x.paso(...meter(new Uint8Array(u.buffer, u.byteOffset, u.byteLength))); if (s === -2) throw Error('No se pudo leer la letra'); if (s < 0) return; ids.push(BigInt(s));
    }
  } finally { h.dispose(); }
}
async function leyendo(que, v) {
  for (; ;) {
    const r = await llamar(que, v); if (!r.falta) return r; await abrir();
    try { await leerImagen(); } catch (e) { if (con !== 'webgpu') throw e; console.warn('Falló la tarjeta gráfica:', e); await sesiones('wasm'); }
  }
}
let turno = Promise.resolve();
const enTurno = que => v => turno = turno.catch(() => { }).then(() => leyendo(que, v));
const HACER = { hoja: enTurno(0), quimica: enTurno(3), grafica: v => llamar(1, v), latex: v => llamar(2, v), abrir: async () => { await abrir(); return { con, hilos: ort.env.wasm.numThreads }; } };
onmessage = async ({ data: { n, que, v } }) => { try { postMessage({ n, r: await HACER[que](v) }); } catch (e) { postMessage({ n, error: e.message || String(e) }); } };
