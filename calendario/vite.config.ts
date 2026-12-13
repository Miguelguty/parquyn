import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Rutas relativas: el sitio funciona desde cualquier subcarpeta (p. ej. /legacy/calendario/).
  base: './',
  plugins: [react()],
  // `npm run preview` sirve la versión construida (dist). Se usa para publicarla desde este PC con Tailscale Funnel.
  preview: {
    host: '127.0.0.1', // solo esta máquina: Tailscale Funnel se conecta desde aquí, no hace falta abrirla a la red local
    port: 4173,
    strictPort: true,
    allowedHosts: ['.ts.net', 'localhost', '127.0.0.1'], // permite abrirla por el nombre de Tailscale (https://<máquina>.<red>.ts.net)
    headers: { 'Cache-Control': 'no-cache' }, // siempre revalida: después de reconstruir no queda la versión vieja pegada
  },
})
