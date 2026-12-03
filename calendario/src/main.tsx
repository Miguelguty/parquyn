import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { esNativo } from './lib/nativo'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Permite instalar la app y abrirla sin conexión. Si el entorno no admite service workers, la app sigue igual.
// Dentro del APK los archivos ya viajan en la app: no hace falta (ni conviene) el service worker.
if ('serviceWorker' in navigator && import.meta.env.PROD && !esNativo()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}
