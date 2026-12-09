// web/vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  // server: {
  //   allowedHosts: [
  //     'bryan-painting-dem-repeat.trycloudflare.com',
  //   ],
  // },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // Separamos librerías pesadas en sus propios archivos
            if (id.includes('jspdf') || id.includes('html2canvas')) {
              return 'pdf-vendor';
            }
            if (id.includes('recharts')) {
              return 'charts-vendor';
            }
            if (id.includes('xlsx')) {
              return 'excel-vendor';
            }
            // Todo lo demás de node_modules va a un chunk general
            return 'vendor';
          }
        }
      }
    }
  }
})