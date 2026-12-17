import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  server:{
    proxy:{
      '/api':{
        target:'https://bid-system-backend.onrender.com',
        changeOrigin:true,
        rewrite:(path) => path.replace(/^\/api/, '')
      }
    }
  },
  plugins: [
    tailwindcss(),
  ],
  test: {
    globals:true,
    environment:'jsdom',
    setupFiles:'./src/setupTests.js',
    css:true,
  }
})
