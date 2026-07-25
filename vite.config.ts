import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import { landingPages } from './src/content/landing-content'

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
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
