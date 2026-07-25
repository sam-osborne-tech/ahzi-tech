import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  build: {
    rollupOptions: {
      input: {
        agentEvaluation: fileURLToPath(new URL('./agent-evaluation/index.html', import.meta.url)),
        contractIntelligence: fileURLToPath(new URL('./contract-intelligence/index.html', import.meta.url)),
        fieldServiceOperations: fileURLToPath(new URL('./field-service-operations/index.html', import.meta.url)),
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        revenueOperations: fileURLToPath(new URL('./revenue-operations/index.html', import.meta.url)),
        salesforceService: fileURLToPath(new URL('./salesforce-service/index.html', import.meta.url)),
        workflowRescue: fileURLToPath(new URL('./workflow-rescue/index.html', import.meta.url)),
      },
    },
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
