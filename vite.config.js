import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import preact from '@preact/preset-vite'
import { APP_BASENAME } from './src/appBase.js'

// GitHub Pages has no SPA fallback. A copy of index.html at 404.html lets
// /dashboard and /beer-tracker load after a refresh.
function githubPagesSpaFallback() {
  return {
    name: 'github-pages-spa-fallback',
    closeBundle() {
      const dist = resolve('dist')
      copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: `${APP_BASENAME}/`,
  plugins: [
    preact(),
    tailwindcss(),
    githubPagesSpaFallback(),
  ],
})
