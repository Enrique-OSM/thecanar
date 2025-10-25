import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// La URL de la API que causó el error CORS
const YOUCAM_HOST = 'https://yce-api-01.perfectcorp.com'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // Cuando Vue pida '/api/', la redirigirá a YOUCAM_HOST
      '/api': {
        target: YOUCAM_HOST,
        changeOrigin: true, // Esto es CRUCIAL para evitar CORS
        secure: true,      // Para HTTPS
        // Reescribimos la ruta para que '/api/' se elimine antes de enviarla a YouCam
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
