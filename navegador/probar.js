// Abre la versión web en este equipo, sin publicarla: node navegador/probar.js (SALIDA y PUERTO, si no son los de siempre)
const http = require('http'), fs = require('fs'), path = require('path'), S = path.resolve(process.env.SALIDA || path.join(__dirname, '../publicar')), P = +process.env.PUERTO || 7130;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(S, u === '/' ? 'index.html' : u);
  if (!f.startsWith(S + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(r);
}).listen(P, '127.0.0.1', () => { console.log(`Versión web en http://127.0.0.1:${P}/ (Ctrl+C para cerrarla)`); require('child_process').exec(`start "" http://127.0.0.1:${P}/`); });
