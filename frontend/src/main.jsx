import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

// Titik masuk aplikasi: memasang komponen App ke elemen #root.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Mendaftarkan service worker supaya WargaKu bisa dipasang di layar utama
// ponsel warga seperti aplikasi (PWA). Hanya di hasil build produksi,
// agar mode pengembangan tidak terganggu cache.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Gagal mendaftar tidak boleh mengganggu aplikasi; web tetap berjalan biasa.
    })
  })
}
