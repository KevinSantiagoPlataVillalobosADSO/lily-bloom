import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // Rutas relativas: el sitio funciona en la raíz de un dominio y también en
  // una subruta como usuario.github.io/lily-bloom/.
  base: './',
  plugins: [react()],
  build: {
    // three.js ocupa casi todo el paquete (~360 kB con gzip) y la escena lo
    // necesita completo desde el primer fotograma: dividirlo no ahorra nada.
    chunkSizeWarningLimit: 1400,
  },
});
