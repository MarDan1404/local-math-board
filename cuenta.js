// La cuenta y su sincronización. Todo se guarda primero en este equipo; la nube se pone al día cuando hay internet.
if (NUBE) (() => {
  const G = 'pizarras-cuenta', leeS = () => JSON.parse(localStorage.sesion || 'null'), Sin = class extends Error { };
  let texto = '', panel;
  // ---- Sesión: entrar con Google, sin que la contraseña pase por aquí
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  async function entrar() {
    if (!await guardar()) return; const v = b64(crypto.getRandomValues(new Uint8Array(32))); localStorage.verificador = v;
    const q = new URLSearchParams({ provider: 'google', redirect_to: location.href.split(/[?#]/)[0], code_challenge: b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))), code_challenge_method: 's256' }); location.href = `${NUBE.url}/auth/v1/authorize?${q}`;
  }
  async function ficha(tipo, cuerpo) {
    let r; try { r = await fetch(`${NUBE.url}/auth/v1/token?grant_type=${tipo}`, { method: 'POST', headers: { apikey: NUBE.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }); } catch { throw new Sin(tr`Sin conexión`); }
    if (r.status >= 500 || r.status === 429) throw new Sin(tr`La cuenta no responde`); if (!r.ok) { delete localStorage.sesion; throw Error(tr`Vuelve a iniciar sesión`); }
    const j = await r.json(); localStorage.sesion = JSON.stringify({ token: j.access_token, renueva: j.refresh_token, caduca: Date.now() + j.expires_in * 1000, id: j.user.id, correo: j.user.email }); return leeS();
  }
  async function api(ruta, o = {}, otra) {
    let s = leeS(); if (!s) throw Error(tr`Vuelve a iniciar sesión`); if (otra || Date.now() > s.caduca - 6e4) s = await ficha('refresh_token', { refresh_token: s.renueva });
    let r; try { r = await fetch(NUBE.url + ruta, { ...o, headers: { apikey: NUBE.clave, Authorization: 'Bearer ' + s.token, ...o.headers } }); } catch { throw new Sin(tr`Sin conexión`); }
    if (r.status === 401 && !otra) return api(ruta, o, true); if (r.status >= 500 || r.status === 429) throw new Sin(tr`La cuenta no responde`); return r;
  }
  const tabla = async (q, metodo, cuerpo) => { const r = await api('/rest/v1/pizarras?' + q, { method: metodo || 'GET', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: cuerpo && JSON.stringify(cuerpo) }); if (r.status === 409) return []; if (!r.ok) throw Error(tr`La cuenta rechazó el cambio (${r.status})`); return r.json(); };

  // ---- Qué se sincronizó la última vez: guardado junto a las pizarras, para que se pierdan o se conserven a la vez
  const leeN = async () => { try { return await pedir('/api/pizarra/nube'); } catch { return {}; } }, ponN = n => pedir('/api/pizarra/nube', n), LISTAS = ['carpetas', 'plantillas'];
  const marca = (id, d) => LISTAS.includes(id) ? JSON.stringify(d.lista || []) : `${d.fecha}|${d.carpeta || ''}`;
  const refs = d => [...new Set([...JSON.stringify(d).matchAll(/\/archivos\/([\w-]+\.(?:png|jpg|gif|webp|pdf))/g)].map(m => m[1]))];
  const enNube = f => `/storage/v1/object/archivos/${leeS().id}/${f}`;
  async function subirArchivos(d, n) {
    for (const f of refs(d)) {
      if (n.archivos.includes(f)) continue; const q = await fetch('/archivos/' + f).catch(() => null); if (!q?.ok) continue;
      const r = await api(enNube(f), { method: 'POST', body: await q.blob() }); if (!r.ok && !/duplicate|exists/i.test(await r.text())) throw Error(tr`No se pudo subir una imagen o PDF`); n.archivos.push(f);
    }
  }
  async function bajarArchivos(d, n) {
    for (const f of refs(d)) {
      if ((await fetch('/archivos/' + f).catch(() => null))?.ok) { continue; } const r = await api(enNube(f).replace('/object/', '/object/authenticated/')); if (!r.ok) continue;
      await pedir('/api/archivo/' + f, await r.blob()); if (!n.archivos.includes(f)) n.archivos.push(f);
    }
  }
  const abierta = id => id === doc.id, ocupada = id => abierta(id) && (sucio || accion || editando);
  async function subir(id, v, n) {
    const d = await pedir('/api/pizarra/' + id), m = marca(id, d); await subirArchivos(d, n);
    // Solo sube si nadie la cambió desde lo que se vio aquí; si no, se decide en la vuelta siguiente.
    const [r] = v === undefined ? await tabla('select=version', 'POST', { id, datos: d, marca: m }) : await tabla(`id=eq.${id}&version=eq.${v}&select=version`, 'PATCH', { datos: d, marca: m, borrada: false });
    if (r) n.vistas[id] = { v: r.version, m }; return !!r;
  }
  const traer = async id => (await tabla(`id=eq.${id}&select=datos,version,marca`))[0];
  async function bajar(id, n, antes) {
    const r = await traer(id); if (!r) return; await bajarArchivos(r.datos, n);
    // Mientras se descargaba se pudo escribir aquí: entonces es un cambio de los dos lados.
    if (ocupada(id) || (await locales()).get(id) !== antes) return false;
    await pedir('/api/pizarra/' + id, r.datos); n.vistas[id] = { v: r.version, m: r.marca };
    if (abierta(id)) { const c = cam, p = doc.pagina || 0; estrenar({ ...r.datos, id }); cam = c; irPagina(p); pintar(); }
  }
  async function locales() {
    const m = new Map((await pedir('/api/pizarras')).map(p => [p.id, marca(p.id, p)]));
    for (const id of LISTAS) try { const d = await pedir('/api/pizarra/' + id); m.set(id, marca(id, d)); } catch { } return m;
  }
  /** Las dos versiones se conservan: la de aquí sigue en su sitio y la otra queda al lado como copia. */
  async function choque(id, R, n) {
    const r = await traer(id); if (!r) return; await bajarArchivos(r.datos, n);
    if (LISTAS.includes(id)) { const d = await pedir('/api/pizarra/' + id), v = [...(r.datos.lista || []), ...(d.lista || [])]; await pedir('/api/pizarra/' + id, { lista: [...new Map(v.map(x => [JSON.stringify(x), x])).values()] }); }
    else { const c = nid(); await pedir('/api/pizarra/' + c, { ...r.datos, id: c, nombre: tr`${r.datos.nombre} (de otro equipo)` }); aviso(tr`«${r.datos.nombre}» se cambió también en otro equipo. Guardé esa versión aparte, como «(de otro equipo)».`, true); }
    await subir(id, R.version, n);
  }
  async function vuelta() {
    const s = leeS(); if (!s) return;
    const ap = await api('/rest/v1/rpc/aprobado', { method: 'POST' }); if (!ap.ok) throw Error(tr`La cuenta no respondió bien (${ap.status})`);
    if (!await ap.json()) {
      const p = await api('/rest/v1/rpc/pedir_permiso', { method: 'POST' }), e = p.ok && await p.json();
      if (e !== 'si') throw Error(e === 'espera' ? tr`Pedimos permiso a quien administra la pizarra. Cuando lo apruebe, podrás guardar en la nube` : e === 'no' ? tr`Quien administra la pizarra no dio permiso a este correo` : tr`Tu correo todavía no está aprobado: pídeselo a quien administra la pizarra`);
    }
    let n = await leeN(); const antes = JSON.stringify(n);
    const L = await locales(), R = new Map((await tabla('select=id,version,marca,borrada&limit=10000')).map(r => [r.id, r]));
    // Al entrar, lo que ya había aquí se queda como local: solo sube si la persona lo fusiona.
    if (n.usuario !== s.id) n = { usuario: s.id, vistas: {}, borradas: [], archivos: [], locales: [...L.keys()].filter(id => !LISTAS.includes(id)) };
    else if (n.fuera) { n.locales = [...L.keys()].filter(id => !LISTAS.includes(id) && !n.vistas[id]); delete n.fuera; }
    n.locales = n.locales.filter(id => !R.has(id) || R.get(id).borrada); await ponN(n);
    try {
      for (const id of new Set([...L.keys(), ...R.keys()])) {
        if (n.locales.includes(id)) continue;
        const l = L.get(id), r = R.get(id), v = n.vistas[id], aqui = l !== undefined && l !== v?.m, alli = r && r.version !== v?.v;
        if (l === undefined) {
          if (r.borrada) continue;
          if (n.borradas.includes(id)) await tabla(`id=eq.${id}&version=eq.${r.version}&select=version`, 'PATCH', { borrada: true, datos: {}, marca: '' }); else await bajar(id, n, l);
        } else if (!r) await subir(id, undefined, n);
        else if (r.borrada) { if (aqui || !v) await subir(id, r.version, n); else if (!abierta(id)) { await pedir('/api/pizarra/' + id, undefined, 'DELETE'); delete n.vistas[id]; } }
        else if (r.marca === l) n.vistas[id] = { v: r.version, m: l };
        else if (aqui && alli) await choque(id, r, n); else if (aqui) await subir(id, r.version, n); else if (alli) await bajar(id, n, l);
      }
      n.borradas = [];
    } finally { await ponN(n); }
    const p = $('#lateral'); if (JSON.stringify(n) !== antes && !p.hidden && !p.querySelector('select, input:focus') && !p.querySelector('input').value) lateral.otra();
  }

  // ---- Cuándo
  let reloj, listo = Promise.resolve();
  const di = (t, largo = t) => { texto = largo; if (!sucio) { const e = $('#estado'); e.textContent = t; e.title = largo; } if (panel?.isConnected) pinta(); };
  async function sincronizar() {
    clearTimeout(reloj); if (!leeS()) return false; await listo;
    // Una sola pestaña a la vez.
    try { await navigator.locks.request(G, vuelta); di(lado(await leeN(), doc.id) === 'nube' ? tr`En la nube` : tr`Guardado`, tr`La nube está al día.`); return true; }
    catch (e) { e instanceof Sin ? di(tr`Sin conexión`, tr`Guardado en este equipo. Se subirá a tu cuenta cuando vuelva la conexión.`) : (console.warn(e), di(tr`Sin subir`, tr`${e.message}. Tus pizarras siguen guardadas en este equipo.`)); return false; }
    finally { clearTimeout(reloj); if (leeS()) reloj = setTimeout(() => document.hidden || sincronizar(), 6e4); }
  }
  globalThis.alGuardar = () => { if (leeS()) { clearTimeout(reloj); reloj = setTimeout(sincronizar, 3000); } };
  globalThis.alBorrar = id => navigator.locks.request(G, async () => { const n = await leeN(); if (n.vistas) { delete n.vistas[id]; if (n.locales.includes(id)) n.locales = n.locales.filter(x => x !== id); else n.borradas.push(id); await ponN(n); } }).then(alGuardar);
  globalThis.alNuevaLocal = id => navigator.locks.request(G, async () => { const n = await leeN(); if (n.locales && !n.locales.includes(id)) { n.locales.push(id); await ponN(n); } });
  const lado = (n, id) => !n.locales.includes(id) && (n.vistas[id] || !n.fuera) ? 'nube' : 'local';
  /** Dice de qué lado está cada pizarra; nada si aquí nunca se entró en una cuenta. */
  globalThis.ladosCuenta = async () => { const n = await leeN(); return n.usuario && Object.assign(id => lado(n, id), { dentro: !!leeS() }); };
  globalThis.pasarANube = async ids => { await navigator.locks.request(G, async () => { const n = await leeN(); n.locales = n.locales.filter(id => !ids.includes(id)); await ponN(n); }); sincronizar(); };
  addEventListener('online', sincronizar); document.addEventListener('visibilitychange', () => { if (!document.hidden && leeS()) sincronizar(); });

  // ---- Panel
  async function salir() {
    if (!WEB) { if (confirm(tr`¿Salir de la cuenta? Tus pizarras siguen en este equipo, pero dejarán de sincronizarse.`)) { await navigator.locks.request(G, async () => { delete localStorage.sesion; const n = await leeN(); if (n.usuario) await ponN({ ...n, fuera: true }); }); texto = $('#estado').textContent = ''; lateral.otra(); } return; }
    if (!await guardar()) return; const bien = await sincronizar(), n = await leeN(), quedan = (await pedir('/api/pizarras')).map(p => p.id).filter(id => n.usuario && lado(n, id) === 'local');
    if (!confirm(bien ? tr`¿Salir? Tus pizarras de la nube siguen en tu cuenta y se quitan de este navegador.` + (quedan.length ? tr` Las locales se quedan aquí.` : '') : tr`Hay cambios que todavía no se subieron a tu cuenta. Si sales ahora, SE PIERDEN. ¿Salir de todos modos?`)) return;
    await navigator.locks.request(G, async () => { delete localStorage.sesion; delete localStorage.ultima; await puente.vaciar(quedan); }); sucio = false; location.reload();
  }
  function pinta() {
    const s = leeS(); panel.innerHTML = ''; const t = document.createElement('p'); t.className = 'pista'; t.setAttribute('role', 'status');
    if (s) { t.textContent = `${s.correo}. ${texto || tr`Sincronizando…`}`; panel.append(t); const f = document.createElement('div'); f.className = 'fila'; panel.append(f); boton(f, tr`Sincronizar`, () => { texto = tr`Sincronizando…`; pinta(); sincronizar(); }).className = 'sec'; boton(f, tr`Salir de la cuenta`, salir).className = 'sec'; }
    else { t.textContent = texto || tr`Entra para tener tus pizarras en cualquier computadora. Las que ya hay aquí siguen siendo locales hasta que las fusiones. La primera vez, quien administra la pizarra recibe tu correo para darte permiso.`; panel.append(t); boton(panel, tr`Entrar con Google`, () => entrar().catch(e => aviso(e.message))).className = 'sec'; }
    if (WEB) for (const [h, t] of [[DESCARGA, tr`Descargar la versión para Windows`], ['privacidad.html', tr`Privacidad`]]) { const a = document.createElement('a'); a.href = h; a.textContent = t; a.rel = 'noopener'; panel.append(a); }
  }
  globalThis.panelCuenta = p => { panel = document.createElement('section'); panel.className = 'cuenta'; panel.setAttribute('aria-label', tr`Cuenta`); p.querySelector('.docu').after(panel); pinta(); };
  listo = (async () => {
    if (WEB) await puente.listo; const q = new URLSearchParams(location.search), c = q.get('code'); if (!c && !q.has('error')) return; history.replaceState(null, '', location.pathname);
    if (!c) return aviso(tr`No se inició la sesión: ` + (q.get('error_description') || q.get('error'))); const v = localStorage.verificador; delete localStorage.verificador; if (!v) return;
    try { await ficha('pkce', { auth_code: c, code_verifier: v }); aviso(tr`Sesión iniciada`); sincronizar(); } catch (e) { aviso(tr`No se inició la sesión: ` + e.message, true); }
  })();
  sincronizar();
})();
