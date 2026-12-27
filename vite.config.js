import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativa: funciona em usuario.github.io/qualquer-repositorio/ e em domínio próprio.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2019' },
})
