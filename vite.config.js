import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuração do Vite — base na raiz para suportar rotas limpas (BrowserRouter).
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    open: true,
    port: 5173
  }
})