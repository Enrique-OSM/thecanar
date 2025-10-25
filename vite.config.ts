import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// URLs for different services
const YOUCAM_HOST = 'https://yce-api-01.perfectcorp.com'
const AUTH_SERVICE = 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // Proxy for YouCam API endpoints (file and task operations)
      '^/api/(?!auth)': {
        target: YOUCAM_HOST,
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      // Proxy for authentication service
      '/api/auth': {
        target: AUTH_SERVICE,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/auth/, '')
      }
    }
  }
})
