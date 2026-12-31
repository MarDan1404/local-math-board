# Versión web

Es la misma pizarra dentro del navegador. El cálculo (Rust) y el lector de letra funcionan en el equipo de cada persona.

- `node navegador/probar.js`: la abre solo en este equipo. Con `SALIDA` se construye y se abre en otra carpeta, sin tocar `publicar/`.
- `npm install` y `npm run construir`, en esta carpeta: la preparan en `publicar/`.

El repositorio no lleva el modelo (`modelo/*.onnx`) ni la letra real de las pruebas (`pruebas/*.json`): sin esos archivos no se construye la web y fallan las pruebas que los leen.

## Para publicar una versión nueva

- **Código**: `git push`.
- **Programa de Windows**: `git tag v1.1` y `git push origin v1.1`. GitHub lo compila y lo deja en Releases; el enlace de descarga de la web siempre da el último. Va antes que la web, que enlaza a `Check-Board.zip`.
- **Web**: construirla, y desde `publicar/` subir su contenido a la rama `gh-pages`:
  `git worktree add ../pizarra-web gh-pages` (una vez), copiar `publicar/` encima, y allí `git add -A`, `git commit` y `git push`.

## Para poner las cuentas

1. Crear un proyecto en Supabase, pegar `supabase.sql` en SQL Editor y ejecutarlo.
2. En Table Editor → `aprobados`, añadir el correo de Google de cada persona que puede guardar. Al quitarlo deja de sincronizar, pero conserva lo que tenga en su equipo.
3. En Google Cloud, crear un cliente OAuth de tipo web y publicar la aplicación (en modo de prueba solo entran los correos anotados allí). Su dirección de vuelta es `https://<proyecto>.supabase.co/auth/v1/callback`.
4. En Supabase → Authentication → Providers, apagar Email, encender Google y poner ese cliente. El secreto se escribe allí, nunca en estos archivos.
5. En Supabase → Authentication → URL Configuration, permitir la dirección de la web y `http://127.0.0.1:7117/`.
6. Poner en `web/nube.js` la dirección del proyecto y la clave **pública**, y volver a construir la web y el programa.
7. Para que quien entra pida permiso solo: crear una cuenta en Resend con el correo que va a recibir los avisos, y en ella una clave con permiso «Sending access». En Supabase → Integrations → Vault, guardar los secretos `resend_clave` y `correo_admin`. Después, pegar `permisos.sql` en SQL Editor y ejecutarlo. El mensaje lleva un enlace para aprobar o rechazar.

Con `NUBE = null` no hay cuentas y no sale nada de este equipo.
