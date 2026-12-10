import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const licencia = new URL('../LICENSE.txt', import.meta.resolve('maplibre-gl'));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [{
    name: 'licencia-maplibre',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'LICENSE-MapLibre.txt', source: readFileSync(licencia) });
    },
  }],
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.js', import.meta.url)),
      formats: ['es'],
      fileName: () => 'visor-itinerario.js',
    },
  },
});
