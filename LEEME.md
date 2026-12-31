# Check Board

Antes se llamaba Local Math Board. La dirección web, el repositorio y los nombres internos (`local-math-board`) siguen igual, para no romper enlaces ni separar a nadie de sus pizarras.

Pizarra matemática local. Abre `Check Board.exe`: arranca un servidor que solo escucha en este equipo
(`127.0.0.1:7117`) y muestra la pizarra en una ventana de Edge. Se cierra sola 5 minutos después de cerrar la ventana.

- `modelo/`: lector de letra (pix2text-mfr-1.5, licencia MIT). El `.exe` debe estar junto a esta carpeta.
- `notas/`: tus pizarras, imágenes y PDF. Es lo único que hace falta copiar como respaldo.
- `documentos/`: los PDF y LaTeX que creas, cada uno en su carpeta.
- `src/`: Rust. `letra.rs` lee la letra, `tinta.rs` agrupa trazos en líneas, `mate.rs` calcula (`mate/calculo.rs`: derivadas y ecuaciones),
  `curva.rs` saca las muestras de curvas, zonas y áreas, `estadistica.rs` las distribuciones normal y binomial, `main.rs` sirve la página.
- `web/`: la interfaz (JavaScript, porque el dibujo ocurre en el navegador). Va dentro del `.exe`.

## Qué se puede graficar

| A mano o con teclado | Resultado |
|---|---|
| `y = e^(ax) - 4` | Curva con un deslizador para `a` (empieza en 1, de -10 a 10; toca un número para cambiarlo) |
| `f(x) = {2x-1, x>=2; 4x+5, x<2}` | Función a trozos (a mano, con la llave normal) |
| `f(x)=…`, `g(x)=…`, `y = f(g(x))` | Composición; con teclado también `(f∘g)(x)` |
| `y > x^2`, `1 < x < 3`, `y > x, y < 4` | Zona del plano; borde punteado si es estricta |
| `x^2 + y^2 = 9` | Curva sin despejar |
| `∫_0^2 x^2 dx =` | Valor y área bajo la curva |
| `∫_0^∞ e^(-x) dx =` | Integral hasta el infinito; si no tiene valor finito escribe `∞ (diverge)` |
| `d/dx(x^2) =`, `f'(x) =`, `f''(2) =`, `dy/dx =` | Derivada exacta, y su gráfica |
| `2x+3 = 7`, `x^2 = 4`, `cos(x) = x` | Soluciones reales. Si no es un polinomio las busca entre -10000 y 10000 y enseña las 3 más cercanas a 0 |

Una nota al final de una ecuación, como `2x = 8 (÷2)`, `(·3)` o `x − 4 = 6 (+4)`, no cambia el cálculo. `(−4)` sí cuenta, porque `6(−4)` también es una multiplicación.

El primer botón de la barra, **Resolver**, apaga todo o solo una parte: operaciones, ecuaciones, integrales y derivadas, o el botón de insertar gráfica.

En ese mismo panel está el **modo corrección** (tecla `K`), para practicar. La pizarra deja de dar las respuestas y revisa las tuyas: si algo está mal, lo subraya con una onda violeta y pone al lado lo que debía salir y por qué. Revisa cuentas, derivadas, integrales básicas y los pasos de una ecuación escritos uno debajo de otro. Acepta cualquier forma equivalente del resultado. Si no está segura de lo que has escrito, no dice nada. La ✕ del mensaje lo quita hasta que cambies la línea.

Los resultados salen como fracción o en términos de π cuando el decimal sería largo: `2π+3π=` da `5π` y `1/3+1/3=` da `2/3`. Toca un resultado para verlo en decimal o en fracción; en **Ajustes > Forma de los resultados** se elige siempre una de las dos.

Con letras sin valor, `=` opera la expresión: `3y-y=` da `2y`, `(x+1)^2=` da `x²+2x+1` y `x/2+x/3=` da `5x/6`. Si la letra ya tiene valor en la pizarra, sale el número.

## Plano cartesiano

En `··· > Plano cartesiano` sale un plano vacío con su ficha **Ejes y escala**: desde dónde hasta dónde va cada eje, de cuánto en cuánto lleva marcas (vacío es automático) y cómo se llama. En cualquier gráfica 2D está en el botón **Ejes y escala** al elegirla.

Lo que dibujas dentro (trazos, figuras, flechas o texto) queda sujeto al plano: lo sigue al moverlo, agrandarlo, girarlo o cambiar la escala, y se recorta al salir de la vista. También se copia y se borra con él. Con el plano elegido, toca un dibujo para elegir solo ese; arrástralo fuera para soltarlo.

## Más operaciones

El botón **Más operaciones**, en la barra, abre Estadística, Combinatoria y Factorial. El nombre de cada icono sale al pasar el cursor, o al mantener pulsado con el dedo.

**Combinatoria** y **Factorial** dan el resultado al escribir los números; **Poner en la pizarra** deja la cuenta escrita. También se leen a mano y con teclado:

| Se escribe | Vale |
|---|---|
| `5!=`, `5!/(2!·3!)=` | 120, 10 |
| 5 sobre 2 entre paréntesis (a mano), `5C2=`, `C(5,2)=`, ⁵C₂, C₅² | 10 |

El 5 sobre el 2 también puede ser un vector. La primera vez, al escribir el igual, la pizarra pregunta «Vector» o «Combinatoria», y la respuesta vale para toda esa pizarra. Para cambiarla, toca un resultado y elige «Es un vector» o «Es una combinatoria». Los vectores se suman, se restan y se multiplican por un número; el producto de dos es el escalar. Con teclado se escriben `(5;2)+(1;3)=`.

En C₅² el mayor es n, porque cada país lo pone en un sitio. Si has dado valor a la `C`, `5C2` sigue siendo una multiplicación.

### Estadística

- **Normal**: media μ y desviación σ (no la varianza). Calcula P(X ≤ b), P(X ≥ a), P(a ≤ X ≤ b), o halla b a partir de su probabilidad. Debajo del resultado sale la z de cada límite.
- **Hallar z**: dentro de Normal, la z que deja a su izquierda la probabilidad que escribas.
- **Binomial**: n y p. Calcula P(X = k), con ≤, <, ≥, > o entre dos valores, y enseña la media y la varianza.

Los datos admiten decimales y cuentas, como `1/6`. El resultado sale al escribir; **Insertar gráfica** pone la distribución en la pizarra con esa parte sombreada. Elige la gráfica y pulsa **Datos** para cambiarla.

## Líneas rectas y figuras

Dibuja una línea con el lápiz o el resaltador y déjalo quieto medio segundo al final: se endereza y muestra sus grados (0 a 359, en sentido antihorario). Sin levantar, puedes estirarla y girarla.

Con una figura cerrada, hecha de un solo trazo, pasa lo mismo: queda limpia si es un triángulo, cuadrilátero, pentágono o hexágono regular, círculo o elipse. Las muy pequeñas y las abiertas se quedan como las dibujaste. Una figura limpia no se lee como matemáticas.

## Menú circular

Deja quieto el lápiz medio segundo largo sobre la hoja, o haz clic derecho en un hueco. Sale un círculo con Lápiz, Goma, Rehacer, Otro color, Resolver, Seleccionar, Deshacer y Resaltador. Toca una opción, o desliza hasta ella y suelta. Al pasar por Otro color se abren los colores: sigue deslizando y suelta en el que quieras. No depende de Wacom.

## Mover la barra

Arrastra la barra por los seis puntos de su extremo. Junto a un lado de la ventana se pone en vertical. Se queda donde la dejes; con doble clic en los puntos vuelve abajo al centro.

En **Ajustes → Barra de herramientas** también puedes fijarla arriba, junto al nombre y las páginas.

## Páginas y carpetas

Cada pizarra puede tener varias páginas. Arriba a la derecha, `‹ 1 / 3 ›` pasa de una a otra (también RePág y AvPág) y el botón de la hoja añade una detrás de la abierta (Ctrl+Intro). Al tocar el número se abre la tira de miniaturas, donde se suben, bajan, duplican o eliminan. Una página eliminada deja una copia en `notas/papelera`.

El papel se elige en Ajustes: puntos, cuadrícula, renglones, hexágonos (para química) o liso. Con los hexágonos aparece «Prueba el modo química»: lo que se dibuja se acomoda a ellos (anillos, cadenas en zigzag, enlaces dobles y el círculo del benceno), y la letra se queda como está. Si el lápiz se mantiene quieto al final, la rama conserva su ángulo y su largo, unida al vértice del que sale. Deshacer devuelve el trazo tal como se dibujó. El modo química vive en `web/quimica.js` y `web/nombres.js`, que solo se cargan al encenderlo o al abrir una pizarra con moléculas. Lee las letras de los átomos, da la fórmula, la masa y la fórmula empírica, avisa de un carbono con más de cuatro enlaces y nombra la molécula en español o en inglés; si no está seguro del nombre, no lo da. Su barra tiene anillos de 3 a 7 lados, cuñas, símbolos de resonancia y un banco de ejercicios de nomenclatura por temas y niveles (`BANCO`, en `nombres.js`). Se comprueba con `node pruebas/quimica.js`.
Cada página tiene su propio deshacer, y sus variables no pasan a las demás. El PDF, las imágenes y el LaTeX llevan todas las páginas; el PNG de Ajustes y la impresión, solo la abierta.

En **Mis pizarras** están las carpetas: se crean, se renombran y se quitan ahí. El icono de carpeta junto a cada pizarra la mueve. Quitar una carpeta no borra sus pizarras.

## Atajos

En **Ajustes → Atajos** está la lista completa. Haz clic en una combinación y pulsa las teclas nuevas; Supr la quita y Esc cancela.
El menú radial «Math Board» de Wacom Center usa los de fábrica: P, E, M, V, C, R, Ctrl+Z y Ctrl+Y. Si cambias uno aquí, cámbialo también allí.

## Compartir

`para compartir/Check Board.zip` lleva el programa, el lector y una guía, sin tus pizarras. Es una foto del día en que se creó: hay que rehacerlo tras cada versión nueva.

## Compilar y probar

    cargo test --release
    cargo test --release banco -- --ignored --nocapture
    cargo build --release

`node pruebas/figuras.js` comprueba las figuras.
La segunda orden mide el lector con letra sintética (`node pruebas/genera.js > pruebas/letra.json` y
`node pruebas/genera.js nuevos > pruebas/nuevos.json` la regeneran) y con trazos reales (`pruebas/real*.json`; `pruebas/integrales.json`, `pruebas/absolutos.json` y `pruebas/calculo.json` combinan esos trazos).
`PIZARRA_PUERTO=7118` arranca una copia de prueba sin tocar la que está en uso.
Después de compilar, copia `target/release/local-math-board.exe` como `Check Board.exe`.

## Idioma

La pizarra está en español. En **Ajustes → Idioma** se cambia a inglés, ruso, alemán o francés, y ahí mismo se vuelve al español.

Para fijar el idioma con un enlace, sin cambiar lo elegido en Ajustes, añade `?lang=en` (o `ru`, `de`, `fr`, `es`) a la dirección.

El documento LaTeX y las páginas de privacidad y permiso salen siempre en español. Los textos están en `web/idioma.js`; `node pruebas/idiomas.js` avisa si falta alguno.

## En el navegador

https://mardan1404.github.io/local-math-board/ es la misma pizarra, sin instalar nada. Desde ahí se descarga también el programa de Windows.

## Cuenta: Local y En la nube

En **Mis pizarras**, entra con Google. El panel queda con dos lados:

- **Local**: solo en este equipo. Lo que ya tenías antes de entrar se queda aquí.
- **En la nube**: se sincroniza en todos tus equipos, con una copia aquí para trabajar sin internet.

Para guardar en la nube, quien administra la pizarra tiene que aprobar tu correo. Al entrar por primera vez le llega un mensaje para que lo haga.

**Fusionar con la nube** pasa todas las locales; el botón de la nube junto a una pizarra pasa solo esa.

## Guardar en PDF, imagen o LaTeX

Abre el menú de arriba a la izquierda y elige **Guardar en PDF, imagen o LaTeX**. Marca una o varias pizarras y ponle título al documento.

- **PDF tal como está escrito**: una hoja por cada página de la pizarra, en papel blanco.
- **Imágenes**: un PNG por cada página, en papel blanco, para enviarlas a los alumnos.
- **Documento LaTeX**: fórmulas pasadas a limpio, con sus resultados y gráficas; guarda el `.tex` y el PDF. Necesita MiKTeX. Lo que la app leyó con dudas sale con tu letra, no como fórmula.
- **Ordenar por temas con una IA** (opcional): elige Claude, Gemini o ChatGPT. Junta lo de todas las pizarras por temas, envía a esa IA las pizarras marcadas y gasta de tu plan. La primera vez, pulsa el botón de conectar y entra en tu cuenta. Si falla, el documento se guarda sin IA.
  Cada una va por su programa oficial: Claude Code, Antigravity CLI (Gemini) o Codex (ChatGPT). Si falta, el botón lo instala.

Un documento con el mismo título no se pisa: el nuevo se llama «Título (2)».
