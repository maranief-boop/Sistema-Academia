import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// Registro do Service Worker apenas em produção (bypass do cache HTTP para sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const CACHE_ATUAL = 'sistema-academia-v8'
    const jaTinhaController = Boolean(navigator.serviceWorker.controller)

    if ('caches' in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys.filter((k) => k !== CACHE_ATUAL).map((k) => caches.delete(k))
          )
        )
        .catch(() => {})
    }

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!jaTinhaController) return
      try {
        if (sessionStorage.getItem('sw_reloaded_v8')) return
        sessionStorage.setItem('sw_reloaded_v8', '1')
      } catch {
        /* ignore */
      }
      window.location.reload()
    })

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {})
  })
}
