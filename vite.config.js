import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * - `npm run dev`   → servidor local com recarga automática (http://localhost:5173)
 * - `npm run build` → gera dist/index.html em ARQUIVO ÚNICO (JS e CSS embutidos),
 *                      que abre com dois cliques, sem servidor nem internet.
 */
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: { port: 5173, strictPort: true },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
