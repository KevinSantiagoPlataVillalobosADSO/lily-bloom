import { CanvasTexture, NearestFilter, NoColorSpace } from 'three';

/** Paleta ordenada de oscuridad a luz. El primer glifo es el espacio. */
export const GLYPHS = ' .,:;!+*#%@';

export const FONT_FAMILY = 'Lily Mono';

/** Espera a la fuente; si falla, el atlas usa la monoespaciada del sistema. */
export async function loadGlyphFont() {
  try {
    await document.fonts.load(`600 24px "${FONT_FAMILY}"`, GLYPHS);
  } catch {
    // Sin fuente propia el resultado sigue siendo ASCII, solo cambia el trazo.
  }
}

/**
 * Dibuja la paleta en una tira horizontal con celdas del tamaño exacto, en
 * píxeles físicos, que tendrán en pantalla.
 */
export function createGlyphAtlas(cellWidth, cellHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = cellWidth * GLYPHS.length;
  canvas.height = cellHeight;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // El avance de la fuente es 0.6 em: cada glifo ocupa todo el ancho de celda.
  ctx.font = `600 ${(cellWidth / 0.6).toFixed(2)}px "${FONT_FAMILY}", ui-monospace, Consolas, monospace`;

  // Centra verticalmente la caja de las mayúsculas, no la de la fuente.
  const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = ctx.measureText('#');
  const baseline = (cellHeight + ascent - descent) / 2;

  [...GLYPHS].forEach((glyph, i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * cellWidth, 0, cellWidth, cellHeight);
    ctx.clip();
    ctx.fillText(glyph, (i + 0.5) * cellWidth, baseline);
    ctx.restore();
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}
