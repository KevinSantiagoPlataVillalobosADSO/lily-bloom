import { BloomEffect } from 'postprocessing';

/**
 * Resplandor de los caracteres. Trabaja a resolución CSS en vez de física:
 * es un desenfoque, así que a DPR 2 no pierde calidad y ahorra en torno al
 * 20 % del fotograma. También iguala el tamaño del halo entre pantallas.
 */
export class GlowEffect extends BloomEffect {
  pixelRatio = 1;

  setSize(width, height) {
    const scale = 1 / Math.max(this.pixelRatio ?? 1, 1);
    super.setSize(Math.ceil(width * scale), Math.ceil(height * scale));
  }
}
