import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { landingPages } from './src/content/landing-content'

let visitCounterId: string | undefined

// Puts the visit counter on every page of a build that is given the site's id.
const visitCounter: Plugin = {
  configResolved: ({ env }) => {
    visitCounterId = env.VITE_UMAMI_WEBSITE_ID
  },
  name: 'visit-counter',
  transformIndexHtml: () => {
    if (!visitCounterId) return []

    return [
      {
        attrs: {
          'data-domains': 'ahzi.tech',
          'data-website-id': visitCounterId,
          defer: true,
          src: 'https://cloud.umami.is/script.js',
        },
        injectTo: 'head',
        tag: 'script',
      },
    ]
  },
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  build: {
    rollupOptions: {
      input: Object.fromEntries([
        ['main', fileURLToPath(new URL('./index.html', import.meta.url))],
        ...landingPages.map(({ id, path }) => [
          id,
          fileURLToPath(new URL(`.${path}index.html`, import.meta.url)),
        ]),
      ]),
    },
  },
  plugins: [react(), visitCounter],
})
