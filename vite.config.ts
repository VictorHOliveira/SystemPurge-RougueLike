import { defineConfig } from 'vite';

export default defineConfig({
  base: '/SystemPurge-RougueLike/',
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        // O Phaser (~1,4 MB) fica num chunk próprio: muda raramente, então o
        // navegador o mantém em cache entre versões do jogo.
        manualChunks: {
          phaser: ['phaser'],
          vendor: ['rot-js', 'zzfx'],
        },
      },
    },
  },
  server: {
    watch: {
      ignored: ['**/*.crdownload', '**/~$*', '**/.~lock.*'],
    },
  },
});
