// Guarda la página para abrirla sin internet, sirve las imágenes de las pizarras y da permiso para usar varios núcleos.
const VERSION = 'ffd11b1e5066', PAGINA = ["idioma.js","app.js","quimica.js","nombres.js","cuenta.js","estilo.css","icono.svg","puente.js","obrero.js","nube.js","navegador.wasm","index.html","modelo/tokenizer.json","ort/ort.webgpu.min.js"], BASE = new URL('./', location.href).href, CASA = 'pagina-' + VERSION, MODELO = 'modelo-515adaced8b5';
const pesado = u => /\/(modelo|ort)\//.test(u);
addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(CASA); await c.addAll(PAGINA.map(f => new Request(BASE + f, { cache: 'reload' }))); await skipWaiting(); })()));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CASA && k !== MODELO) await caches.delete(k); await clients.claim(); })()));
/** Lo que pide el navegador para dejar usar varios núcleos. */
function aislar(r) { if (!r.ok || r.type === 'opaque') return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); return new Response(r.body, { status: r.status, headers: h }); }
const archivo = f => new Promise((ok, no) => { const r = indexedDB.open('local-math-board'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = r.result.transaction('archivos').objectStore('archivos').get(f); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => no(q.error); }; });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/archivos/')) return e.respondWith(archivo(decodeURIComponent(u.pathname.slice(10))).then(b => b ? new Response(b) : new Response('', { status: 404 }), () => new Response('', { status: 500 })));
  if (!u.href.startsWith(BASE)) return;
  e.respondWith((async () => {
    const limpia = u.href.split(/[?#]/)[0], hay = await caches.match(limpia === BASE ? BASE + 'index.html' : limpia); if (hay) return aislar(hay);
    const r = await fetch(e.request); if (r.ok && r.status === 200 && pesado(limpia)) { const c = r.clone(); e.waitUntil(caches.open(MODELO).then(k => k.put(limpia, c)).catch(() => { })); } return aislar(r);
  })());
});
