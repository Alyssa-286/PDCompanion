import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite config
// - Adjust server.proxy if you want to proxy /api to backend during dev
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    // proxy: { '/api': 'http://localhost:5000' }
  }
})
