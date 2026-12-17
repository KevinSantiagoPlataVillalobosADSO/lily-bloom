# Lily Bloom

Un lirio 3D procedural, dibujado por completo con caracteres ASCII en tiempo real, que florece lentamente.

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
geometría procedural ─► escena 3D ─► celdas ─► glifos ─► resplandor ─► pantalla
   (CPU + vertex)        (textura)   (luz)    (atlas)
```

1. **Forma.** Cada tépalo es una malla fija `(u, v, cara)`. La CPU calcula una espina de 33 puntos por tépalo y el vertex shader levanta la superficie a su alrededor (ancho, curvatura, nervio, ondulación, grosor). Ninguna geometría se reconstruye durante la animación.
2. **Floración.** GSAP mueve cinco valores por tépalo (`open`, `curl`, `flatten`, `expand`, `ruffle`) con relojes distintos: primero cede la base, luego se aplana la lámina y al final se recurva la punta.
3. **ASCII.** La escena se dibuja en una textura con solo las muestras que necesita cada carácter. `cells.frag` obtiene la luz de cada celda y `ascii.frag` elige el glifo y lo copia del atlas a escala 1:1.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/geometry` | Forma botánica, mallas y tubos de Bézier instanciados |
| `src/materials` | Materiales estándar de three.js con deformación GLSL |
| `src/shaders` | `ascii.vert`, `ascii.frag`, `cells.frag` y deformaciones |
| `src/animation` | `bloomAnimation.js`: estados, línea de tiempo, cierre y repetición |
| `src/effects` | Atlas de glifos, pase ASCII y resplandor |
| `src/components` | Flor, tépalos, estambres, tallo y hojas |
| `src/scene` | Canvas, cámara, luces y control de calidad |

## Ajustes

| Qué | Dónde |
| --- | --- |
| Duración y retraso entre pétalos | `bloom` en `src/animation/bloomAnimation.js` |
| Densidad de caracteres | teclas `+` / `-`, o `?density=1.4` (de 0.6 a 1.8) |
| Paleta de caracteres | `GLYPHS` en `src/effects/glyphAtlas.js` |
| Exposición, contraste y profundidad | `uExposure`, `uGain`, `uDetail`, `uDepthCue` en `src/effects/AsciiPass.js` |
| Silueta y apertura del tépalo | `WHORLS` en `src/geometry/petalShape.js` |
| Ver la malla 3D sin ASCII | `?view=mesh` |

Con `prefers-reduced-motion` la flor aparece ya abierta e inmóvil, y BLOOM AGAIN muestra la floración como cuatro imágenes fijas con fundidos.

Fuente: JetBrains Mono, licencia SIL OFL 1.1 (`public/fonts/OFL.txt`).
