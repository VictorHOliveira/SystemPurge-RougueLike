import { defineConfig, type Plugin } from 'vite';

/**
 * Dois alvos a partir do mesmo código:
 *  - web (padrão): GitHub Pages em /SystemPurge-RougueLike/, com Google Analytics;
 *  - desktop (`vite build --mode desktop`): caminhos relativos, sem Analytics, saída
 *    direto em SystemPurge-Desktop/app para o Electron empacotar;
 *  - demo (`vite build --mode demo`): igual ao desktop, com a edição de demonstração.
 */
function stripAnalytics(): Plugin {
  return {
    name: 'strip-analytics',
    transformIndexHtml(html) {
      return html.replace(/<!-- analytics:start -->[\s\S]*?<!-- analytics:end -->\s*/g, '');
    },
  };
}

export default defineConfig(({ mode }) => {
  // 'demo' = build de desktop da demo (só a classe inicial, termina no andar 10).
  const demo = mode === 'demo';
  const desktop = mode === 'desktop' || demo;
  return {
    base: desktop ? './' : '/SystemPurge-RougueLike/',
    plugins: desktop ? [stripAnalytics()] : [],
    define: {
      'import.meta.env.VITE_DEMO': JSON.stringify(demo ? '1' : '0'),
    },
    build: {
      target: 'esnext',
      chunkSizeWarningLimit: 2000,
      outDir: desktop ? 'SystemPurge-Desktop/app' : 'dist',
      emptyOutDir: true,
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
        ignored: ['**/*.crdownload', '**/~$*', '**/.~lock.*', '**/SystemPurge-Desktop/**'],
      },
    },
  };
});
