// node pruebas/idiomas.js: que cada texto de la pizarra y cada aviso del motor esté en todos los idiomas.
const fs = require('fs'), vm = require('vm'), R = __dirname + '/../', lee = f => fs.readFileSync(R + f, 'utf8');
const abre = (search, conf) => vm.runInNewContext(lee('web/idioma.js') + ';({ IDIOMAS, IDIOMA, TEXTOS, MOTOR, tr, deMotor })', { location: { search }, localStorage: { conf }, URLSearchParams });
const { IDIOMAS, TEXTOS, MOTOR, tr } = abre(''), N = Object.keys(IDIOMAS).length - 1;
let mal = 0; const falla = (...a) => { mal++; console.log('MAL', ...a); }, huecos = s => s.split('{}').length;
for (const T of [TEXTOS, MOTOR]) for (const [k, v] of Object.entries(T)) if (v.length !== N || v.some(t => !t || huecos(t) !== huecos(k))) falla('traducción incompleta:', k);

/** Los textos de tr`…` de un archivo, con «{}» en cada dato, también los que van dentro de otros. */
function claves(s) {
  const r = []; let i = 0;
  const plantilla = () => { let k = ''; for (; s[i] !== '`'; i++) { if (s[i] === '\\') { k += s[++i]; continue; } if (s[i] === '$' && s[i + 1] === '{') { i += 2; codigo(); k += '{}'; } else k += s[i]; } return k; };
  const codigo = () => { for (let n = 0; i < s.length; i++) { if (s[i] === '{') n++; else if (s[i] === '}' && !n--) return; else if (s[i] === '`') { const mia = s.slice(i - 2, i) === 'tr'; i++; const k = plantilla(); if (mia) r.push(k.trim()); } } };
  codigo(); return r;
}
const usadas = new Set([...lee('web/index.html').matchAll(/(?:title|aria-label)="([^"]+)"/g)].map(m => m[1]).filter(t => !/\(Ctrl|^PDF$/.test(t)));
for (const f of ['web/app.js', 'web/quimica.js', 'web/cuenta.js', 'navegador/puente.js']) {
  // Los comentarios llevan comillas sueltas que confundirían al lector.
  const s = lee(f).replace(/^\s*(\/\/|\/\*\*).*$/gm, ''); for (const k of claves(s)) usadas.add(k);
  for (const [, t] of s.matchAll(/(?<!\[k, |tr)'([^'`\n]*(?:[áéíóúñ¿]|…)[^'`\n]*)'/g)) if (!MOTOR[t]) falla('sin tr en', f + ':', t);
}
for (const k of usadas) if (!TEXTOS[k]) falla('sin traducir:', k);
for (const k of Object.keys(TEXTOS)) if (!usadas.has(k)) falla('ya no se usa:', k);

// Los avisos del motor: todo lo que va en un Err o un ok_or, menos lo de las pruebas y lo que solo sale con el programa roto.
const DENTRO = ['tokenizer.json sin vocabulario', 'identificador inválido', 'el modelo no devolvió nada', 'falta leer una imagen', 'no hay ninguna imagen pendiente', 'sin entrada', 'sin salida', 'pdflatex: {}'];
for (const f of ['mate.rs', 'mate/calculo.rs', 'curva.rs', 'estadistica.rs', 'nucleo.rs', 'letra.rs', 'main.rs', 'documento.rs']) {
  const s = lee('src/' + f).split('#[cfg(test)]')[0];
  for (const l of s.split('\n')) if (/Err\(|ok_or|avisos\.push/.test(l)) for (const [, t] of l.matchAll(/(?:Err\(|ok_or\(|format!\(|\{ )"((?:[^"\\]|\\.)+)"/g)) { const k = t.replace(/\{[^}]*\}/g, '{}'); if (/[a-z]{3}/i.test(k) && !MOTOR[k] && !DENTRO.includes(k) && !k.startsWith('\\n')) falla('aviso del motor sin traducir en', f + ':', k); }
}

// Lo que dice el modo corrección: sus frases son las únicas cadenas que acaban en punto.
for (const [, t] of lee('src/mate/corregir.rs').split('#[cfg(test)]')[0].replace(/^\s*\/\/.*$/gm, '').matchAll(/"([^"\n]*[a-zC²}$]\)?\.)"/g)) { const k = t.replace(/(\{[^}]*\})+/g, '{}'); if (!MOTOR[k]) falla('corrección sin traducir:', k); }

// El enlace manda sobre lo elegido, y un idioma desconocido deja el español.
const es = (a, b) => { if (a !== b) falla(a, 'no es', b); };
es(abre('').IDIOMA, 'es'); es(abre('?lang=en', '{"idioma":"de"}').IDIOMA, 'en'); es(abre('?lang=xx', '{"idioma":"de"}').IDIOMA, 'de'); es(abre('?lang=toString').IDIOMA, 'es');
const en = abre('?lang=en'); es(en.tr`Página ${3}`, 'Page 3'); es(tr`Página ${3}`, 'Página 3'); es(en.tr` Las locales se quedan aquí.`, ' Local ones stay here.'); es(en.tr`${'$&'} páginas`, '$& pages');
for (const [a, b] of [['Falta la media', 'Missing: the mean'], ['Falta un signo entre 2 y 3', 'A sign is missing between 2 and 3'], ['No entiendo «x+»', 'I don’t understand “x+”'], ['3 días', '3 days'], ['1.5e3 años', '1.5e3 years'], ['x = 2', 'x = 2'], ['-∞ (diverge)', '-∞ (diverges)'], ['x₁ = -2,  x₂ = 2', 'x₁ = -2,  x₂ = 2'], [undefined, undefined]]) es(en.deMotor(a), b);
console.log(mal ? mal + ' fallos' : `todo bien: ${Object.keys(TEXTOS).length + Object.keys(MOTOR).length} textos en ${N + 1} idiomas`); process.exit(mal ? 1 : 0);
