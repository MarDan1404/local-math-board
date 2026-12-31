// La versión web: atiende en el propio navegador lo que en Windows atiende el programa.
const puente = (() => {
  // ---- Obrero
  const obrero = new Worker('obrero.js' + location.search), esperan = new Map(); let n = 0;
  const pide = (que, v) => new Promise((ok, no) => { esperan.set(++n, [ok, no]); obrero.postMessage({ n, que, v }); });
  let pct = -1; obrero.onmessage = ({ data: d }) => {
    if (d.progreso !== undefined) { const p = Math.floor(d.progreso * 100); if (p !== pct) { pct = p; progreso(p); } return; }
    const [ok, no] = esperan.get(d.n); esperan.delete(d.n); d.error ? no(Error(deMotor(d.error))) : ok(d.r);
  };
  obrero.onerror = e => { for (const [, no] of esperan.values()) no(Error(e.message || tr`Se cerró el lector`)); esperan.clear(); };
  function progreso(p) { const e = document.querySelector('#lector'); e.hidden = p >= 100; e.textContent = tr`Preparando el lector de letra… ${p} %`; }

  // ---- Guardado en este navegador
  // «local-math-board» es el nombre de antes: cambiarlo dejaría a cada persona sin sus pizarras.
  const BD = new Promise((ok, no) => { const r = indexedDB.open('local-math-board', 1); r.onupgradeneeded = () => { for (const a of ['pizarras', 'archivos']) r.result.createObjectStore(a); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(Error(tr`Este navegador no deja guardar. ¿Es una ventana privada?`)); });
  const bd = async (a, modo, f) => { const t = (await BD).transaction(a, modo), q = f(t.objectStore(a)); return new Promise((ok, no) => { t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || Error(tr`No se pudo guardar`)); }); };
  navigator.storage?.persist?.();
  const lee = id => bd('pizarras', 'readonly', a => a.get(id)), pon = (id, v) => bd('pizarras', 'readwrite', a => { a.put(v, id); });
  /** Lo último, si la página se cerró a mitad de guardar. */
  const rescatado = (async () => { const r = JSON.parse(localStorage.rescate || 'null'); if (r) { if (((await lee(r.id))?.fecha || 0) < r.d.fecha) await pon(r.id, r.d); delete localStorage.rescate; } })().catch(e => console.warn(e));
  const EXTS = ['png', 'jpg', 'gif', 'webp', 'pdf'];

  // ---- Documentos
  function bajar(nombre, b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  const limpio = t => (t.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/^[. ]+|[. ]+$/g, '') || 'Documento').slice(0, 80);
  const deUrl = async u => new Uint8Array(await (await fetch(u)).arrayBuffer());
  const CRC = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; });
  /** Un ZIP sin comprimir: las imágenes ya vienen comprimidas. */
  function zip(fs) {
    const partes = [], indice = []; let pos = 0; const E = new TextEncoder();
    for (const [nombre, b] of fs) {
      const q = E.encode(nombre); let c = -1; for (const y of b) c = CRC[(c ^ y) & 255] ^ c >>> 8; c = (c ^ -1) >>> 0;
      const cab = (firma, l, fin) => { const v = new DataView(new ArrayBuffer(l)); let i = 4; v.setUint32(0, firma, true); if (fin) { v.setUint16(i, 20, true); i += 2; } for (const [w, x] of [[2, 20], [2, 0x800], [2, 0], [4, 0x210000], [4, c], [4, b.length], [4, b.length], [2, q.length], [2, 0]]) { w === 2 ? v.setUint16(i, x, true) : v.setUint32(i, x, true); i += w; } if (fin) v.setUint32(42, pos, true); return new Uint8Array(v.buffer); };
      partes.push(cab(0x04034b50, 30), q, b); indice.push(cab(0x02014b50, 46, 1), q); pos += 30 + q.length + b.length;
    }
    const f = new DataView(new ArrayBuffer(22)), t = indice.reduce((a, b) => a + b.length, 0); f.setUint32(0, 0x06054b50, true); f.setUint16(8, fs.length, true); f.setUint16(10, fs.length, true); f.setUint32(12, t, true); f.setUint32(16, pos, true);
    return new Blob([...partes, ...indice, f], { type: 'application/zip' });
  }
  async function documento(v) {
    const t = limpio(v.titulo || 'Documento'); if (v.pdf) { bajar(t + '.pdf', new Blob([await deUrl(v.pdf)], { type: 'application/pdf' })); return { mensaje: tr`Se descargó «${t + '.pdf'}».` }; }
    if (v.imagenes) {
      if (!v.imagenes[1]) { bajar(t + '.png', new Blob([await deUrl(v.imagenes[0])], { type: 'image/png' })); return { mensaje: tr`Se descargó «${t + '.png'}».` }; }
      bajar(t + '.zip', zip(await Promise.all(v.imagenes.map(async (u, i) => [`${t} ${i + 1}.png`, await deUrl(u)])))); return { mensaje: tr`Se descargó «${t + '.zip'}», con ${v.imagenes.length} imágenes.` };
    }
    const fs = [], guarda = async (e, f) => { delete e.archivo; if (e.imagen) { fs.push([f, await deUrl(e.imagen)]); e.archivo = f; delete e.imagen; } };
    for (const [i, p] of v.pizarras.entries()) { await guarda(p, `imagenes/pizarra-${i + 1}.png`); for (const [k, e] of (p.items || []).entries()) await guarda(e, `imagenes/pizarra-${i + 1}-${k + 1}.png`); }
    const { tex } = await pide('latex', { titulo: v.titulo, pizarras: v.pizarras }); bajar(t + '.zip', zip([[t + '.tex', new TextEncoder().encode(tex)], ...fs]));
    return { mensaje: tr`Se descargó «${t + '.zip'}», con el .tex y sus imágenes. Para ver el PDF, súbelo a Overleaf o compílalo con tu LaTeX.` };
  }

  async function atiende(ruta, v, metodo) {
    const [, , que, id] = ruta.split('/'); await rescatado;
    if (que === 'hoja' || que === 'grafica' || que === 'quimica') return pide(que, v);
    if (que === 'vivo' || que === 'ia') return {};
    if (que === 'documento') return documento(v);
    if (que === 'pizarras') { const ks = await bd('pizarras', 'readonly', a => a.getAllKeys()), vs = await bd('pizarras', 'readonly', a => a.getAll()); return vs.map((p, i) => ({ id: ks[i], nombre: p.nombre, carpeta: p.carpeta, fecha: p.fecha, mini: p.mini, paginas: p.paginas?.length || 1, vale: Array.isArray(p.objetos) })).filter(p => p.vale); }
    if (que === 'pizarra') {
      if (metodo === 'DELETE') { await bd('pizarras', 'readwrite', a => { a.delete(id); }); return {}; }
      if (v !== undefined) { await pon(id, JSON.parse(JSON.stringify(v))); return {}; }
      const p = await lee(id); if (!p) throw Error(tr`Esa pizarra no está en este navegador`); return p;
    }
    if (que === 'archivo' && /^[\w-]{1,64}\.\w+$/.test(id) && EXTS.includes(id.split('.')[1])) { await bd('archivos', 'readwrite', a => { a.put(v, id); }); return { url: '/archivos/' + id }; }
    if (que === 'archivo' && EXTS.includes(id)) {
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await v.arrayBuffer()))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join(''), f = `${h}-${v.size}.${id}`;
      await bd('archivos', 'readwrite', a => { a.put(v, f); }); return { url: '/archivos/' + f };
    }
    throw Error('No existe');
  }
  atiende.rescate = (id, d) => { try { localStorage.rescate = JSON.stringify({ id, d }); } catch { } };
  /** Borra todo menos las pizarras que se quedan y sus imágenes. */
  atiende.vaciar = async (quedan = []) => {
    const t = JSON.stringify(await Promise.all(quedan.map(lee)));
    for (const [a, sigue] of [['pizarras', k => quedan.includes(k)], ['archivos', k => t.includes(k)]]) { const ks = await bd(a, 'readonly', q => q.getAllKeys()); await bd(a, 'readwrite', q => { for (const k of ks) if (!sigue(k)) q.delete(k); }); }
  };
  atiende.lector = () => pide('abrir');
  /** Sin el trabajador de servicio no hay modo sin conexión ni imágenes; la primera vez hay que cargar la página de nuevo. */
  atiende.listo = (async () => {
    const sw = navigator.serviceWorker; if (!sw) return;
    // La copia guardada abre al momento, pero es la anterior: al llegar la nueva se cambia sola, salvo que ya se esté usando.
    let usada = !!location.hash; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => usada = true, { once: true, capture: true });
    if (sw.controller) sw.addEventListener('controllerchange', () => usada ? aviso(tr`Hay una versión nueva. Recarga la página para usarla.`, true) : location.reload());
    await sw.register('sw.js'); await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller && !sessionStorage.recargada) { sessionStorage.recargada = 1; location.reload(); await new Promise(() => { }); }
  })().catch(e => console.warn(e));
  return atiende;
})();
