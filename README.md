# Lily Bloom

Una pequeña colección con tres piezas: la flor, un librito de poemas y una canción con su letra y una foto.

Una flor que no muere: un lirio 3D procedural, dibujado con caracteres ASCII en tiempo real, que florece mientras amanece y se escribe un mensaje.

**[Ver en vivo](https://kevinsantiagoplatavillalobosadso.github.io/lily-bloom/)**

```bash
npm install
npm run dev      # desarrollo
npm run build    # producción, en dist/
npm run preview  # sirve la compilación
```

Cada `git push` a `main` compila y publica el sitio en GitHub Pages (`.github/workflows/deploy.yml`).

## Cómo funciona

```
geometría procedural ─► escena 3D ─► celdas + cielo ─► glifos ─► resplandor ─► pantalla
   (CPU + vertex)        (textura)       (luz)          (atlas)
```

1. **Forma.** Cada tépalo es una malla fija `(u, v, cara)`. La CPU calcula una espina de 33 puntos por tépalo y el vertex shader levanta la superficie a su alrededor (ancho, curvatura, nervio, ondulación, grosor). Ninguna geometría se reconstruye durante la animación.
2. **Floración.** GSAP mueve cinco valores por tépalo (`open`, `curl`, `flatten`, `expand`, `ruffle`) con relojes distintos: primero cede la base, luego se aplana la lámina y al final se recurva la punta.
3. **ASCII.** La escena se dibuja en una textura con solo las muestras que necesita cada carácter. `cells.frag` obtiene la luz de cada celda, la compone sobre el cielo (`sky.glsl`) y `ascii.frag` elige el glifo y lo copia del atlas a escala 1:1.
4. **Cielo.** Estrellas, nubes y amanecer se calculan por celda y avanzan con la floración. `touchField.js` añade lo que responde al tacto: ondas de luz, luciérnagas que siguen el dedo y la brisa que mueve los pétalos.
5. **Mensaje.** La máquina de escribir comparte reloj con la flor: la última línea se escribe justo cuando termina de abrirse.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/views` | Las tres piezas: `BloomView`, `PoemsView` y `SongView` |
| `src/content` | Textos: menú, poemas y canción |
| `src/book` | El librito en 3D: hojas que se doblan, tinta que se escribe sola, tapa, pluma y pétalos |
| `src/geometry` | Forma botánica, mallas y tubos de Bézier instanciados |
| `src/materials` | Materiales estándar de three.js con deformación GLSL |
| `src/shaders` | `ascii.vert`, `ascii.frag`, `cells.frag`, `sky.glsl` y deformaciones |
| `src/animation` | `bloomAnimation.js` (floración) y `typewriter.js` (mensaje) |
| `src/interaction` | `touchField.js`: ondas, luciérnagas y brisa |
| `src/effects` | Atlas de glifos, pase ASCII y resplandor |
| `src/components` | Flor, tépalos, estambres, tallo, hojas y mensaje |
| `src/scene` | Canvas, encuadre, cámara, luces y control de calidad |

## Ajustes

| Qué | Dónde |
| --- | --- |
| Texto del mensaje y ritmo de escritura | `MESSAGE`, `PACE` y `PAUSES` en `src/animation/typewriter.js` |
| Pedazo de la canción que suena | `START`, `FADE` y `END` en `scripts/clip.mjs`, y luego `npm run clip` |
| Canción completa y su letra (no se suben) | `assets/multi.mp3` y `assets/multi.lrc`, y luego `npm run lock`, que las cifra en `assets/full.bin` |
| Secreto: deslizar el botón de pausar a la izquierda abre la canción completa (solo con el enlace que lleva la clave) | `secret` en `src/content/song.js` |
| Librito escondido: aparece al dejar el dedo sobre la flor hasta que se cierra | `hidden` en `src/content/collection.js`; la caída de letras, en `src/book/letterfall.js` |
| Poemas, y el dibujo que cierra cada uno | `src/content/poems.js` y `src/content/doodles.js` |
| Foto | `assets/photo.jpg` |
| Botón y aspecto de cada verso (palabra grande, movimiento, fondo, foto) | `looks` en `src/content/song.js` |
| Dibujo de los fondos de la canción | `src/effects/songScenes.js` |
| Vino tinto de la canción | `--wine` y `--wine-light` en `src/styles/base.css` |
| Colores del amanecer | `dawnRamp` en `src/shaders/sky.glsl` |
| Duración y retraso entre pétalos | `bloom` en `src/animation/bloomAnimation.js` |
| Densidad de caracteres | teclas `+` / `-`, o `?density=1.4` (de 0.6 a 1.8) |
| Paleta de caracteres | `GLYPHS` en `src/effects/glyphAtlas.js` |
| Exposición, contraste y profundidad | `uExposure`, `uGain`, `uDetail`, `uDepthCue` en `src/effects/AsciiPass.js` |
| Silueta y apertura del tépalo | `WHORLS` en `src/geometry/petalShape.js` |
| Ver la malla 3D sin ASCII | `?view=mesh` |

Con `prefers-reduced-motion` la flor y el mensaje aparecen completos e inmóviles, y «Vuelve a florecer» muestra la floración como cuatro imágenes fijas con fundidos.

Fuentes: JetBrains Mono (`public/fonts/OFL.txt`), Archivo y La Belle Aurore, las tres con licencia SIL OFL 1.1.
