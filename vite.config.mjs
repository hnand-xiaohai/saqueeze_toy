import { fileURLToPath } from 'node:url'

export default {
  root: 'crispy-squishy-pro',
  base: './',
  build: { outDir: fileURLToPath(new URL('./dist', import.meta.url)), emptyOutDir: true },
  plugins: [{
    name: 'local-game-assets',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        // Let Vite bundle the pinned Three.js and sound bank without editing the upstream checkout.
        return html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
          .replace('<script src="sounds.js">', '<script type="module" src="./sounds.js">')
      }
    }
  }]
}
