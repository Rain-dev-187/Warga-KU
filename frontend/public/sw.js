// Service worker WargaKu: membuat web bisa dipasang seperti aplikasi (PWA)
// dan tetap terbuka saat koneksi warga sedang buruk.
// Data API (/api/) TIDAK pernah disimpan di cache, supaya data iuran dan
// tiket warga tidak tertinggal di ponsel orang lain.

const NAMA_CACHE = 'wargaku-v1'
const BERKAS_AWAL = ['/', '/manifest.webmanifest', '/logo-wargaku.svg', '/icon-192.png', '/icon-512.png']

// Memasang service worker: menyimpan berkas awal aplikasi ke cache.
self.addEventListener('install', (peristiwa) => {
  peristiwa.waitUntil(
    caches.open(NAMA_CACHE).then((cache) => cache.addAll(BERKAS_AWAL)),
  )
  self.skipWaiting()
})

// Mengaktifkan service worker: menghapus cache versi lama.
self.addEventListener('activate', (peristiwa) => {
  peristiwa.waitUntil(
    caches
      .keys()
      .then((namaSemua) =>
        Promise.all(namaSemua.filter((nama) => nama !== NAMA_CACHE).map((nama) => caches.delete(nama))),
      )
      .then(() => self.clients.claim()),
  )
})

// Menangani permintaan: halaman utama memakai jaringan dulu (selalu segar),
// berkas statis memakai cache dulu (cepat), dan API selalu lewat jaringan.
self.addEventListener('fetch', (peristiwa) => {
  const alamat = new URL(peristiwa.request.url)

  // Permintaan ke API dan permintaan selain GET tidak disentuh sama sekali.
  if (peristiwa.request.method !== 'GET' || alamat.pathname.startsWith('/api/')) {
    return
  }

  // Navigasi halaman: jaringan dulu, kalau gagal pakai salinan cache.
  if (peristiwa.request.mode === 'navigate') {
    peristiwa.respondWith(
      fetch(peristiwa.request)
        .then((respons) => {
          const salinan = respons.clone()
          caches.open(NAMA_CACHE).then((cache) => cache.put('/', salinan))
          return respons
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  // Berkas statis (JS, CSS, gambar, font): cache dulu, lalu jaringan.
  peristiwa.respondWith(
    caches.match(peristiwa.request).then(
      (dariCache) =>
        dariCache ||
        fetch(peristiwa.request).then((respons) => {
          if (respons.ok && alamat.origin === self.location.origin) {
            const salinan = respons.clone()
            caches.open(NAMA_CACHE).then((cache) => cache.put(peristiwa.request, salinan))
          }
          return respons
        }),
    ),
  )
})
