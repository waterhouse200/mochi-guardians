// The marketing website (site/). Separate from the game build so the app bundle never carries it.
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'site',
  base: './',
  server: { port: 5174, strictPort: true },
  build: { outDir: '../dist-site', emptyOutDir: true, rollupOptions: { input: ['site/index.html', 'site/privacy.html', 'site/terms.html', 'site/support.html'] } },
});
