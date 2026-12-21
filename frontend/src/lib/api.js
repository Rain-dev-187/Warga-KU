// Lapisan API WargaKu: satu pintu komunikasi frontend ke backend Laravel.
// Alamat dasar dapat diganti lewat VITE_API_URL saat deploy nanti.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
const KUNCI_TOKEN = 'wargaku-token'

// Mengambil token Sanctum yang tersimpan di peramban pengguna.
export function ambilToken() {
  return localStorage.getItem(KUNCI_TOKEN)
}

// Menyimpan token Sanctum setelah login berhasil.
export function simpanToken(token) {
  localStorage.setItem(KUNCI_TOKEN, token)
}

// Menghapus token Sanctum saat logout atau sesi tidak berlaku lagi.
export function hapusToken() {
  localStorage.removeItem(KUNCI_TOKEN)
}

// Mengubah galat validasi Laravel menjadi satu kalimat bahasa Indonesia.
function pesanValidasi(errors) {
  if (!errors) return null
  const pertama = Object.values(errors).flat()[0]
  return pertama || null
}

// Menentukan pesan galat bahasa Indonesia berdasarkan status HTTP.
function pesanGalat(status, badan) {
  const validasi = pesanValidasi(badan?.errors)
  if (validasi) return validasi
  if (badan?.message && status !== 401) return badan.message
  if (status === 401) return 'Email atau kata sandi tidak cocok, atau sesi sudah berakhir.'
  if (status === 403) return 'Akun Anda tidak berhak melakukan tindakan ini.'
  if (status === 404) return 'Data yang dicari tidak ditemukan.'
  if (status === 422) return 'Isian belum benar. Periksa kembali formulirnya.'
  if (status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  return 'Server sedang bermasalah. Coba lagi beberapa saat lagi.'
}

// Mengirim permintaan ke API dan mengembalikan isi field data.
async function minta(jalur, pilihan = {}) {
  const token = ambilToken()
  const kepala = { Accept: 'application/json', ...(pilihan.headers || {}) }
  if (token) kepala.Authorization = `Bearer ${token}`
  let badan = pilihan.body
  if (badan && !(badan instanceof FormData)) {
    kepala['Content-Type'] = 'application/json'
    badan = JSON.stringify(badan)
  }
  let respons
  try {
    respons = await fetch(`${API_URL}${jalur}`, { ...pilihan, headers: kepala, body: badan })
  } catch {
    throw new Error('Tidak dapat terhubung ke server WargaKu. Pastikan backend berjalan.')
  }
  const isi = await respons.json().catch(() => null)
  if (!respons.ok) {
    if (respons.status === 401 && jalur !== '/auth/login') hapusToken()
    throw new Error(pesanGalat(respons.status, isi))
  }
  return isi?.data ?? isi
}

// Masuk dengan email dan kata sandi, lalu menyimpan token dari backend.
export async function masuk(email, password) {
  const data = await minta('/auth/login', { method: 'POST', body: { email, password } })
  simpanToken(data.token)
  return data.user
}

// Mengambil profil pengguna dari token yang tersimpan.
export async function profilSaya() {
  const data = await minta('/auth/me')
  return data.user
}

// Keluar dari aplikasi dan meminta backend mencabut token aktif.
export async function keluar() {
  try {
    await minta('/auth/logout', { method: 'POST' })
  } finally {
    hapusToken()
  }
}

// Mengambil daftar pengumuman yang boleh dilihat pengguna saat ini.
export function daftarPengumuman() {
  return minta('/announcements')
}

// Mengambil daftar agenda yang boleh dilihat pengguna saat ini.
export function daftarAgenda() {
  return minta('/agendas')
}

// Membuat pengumuman baru sebagai pengurus atau admin.
export function buatPengumuman({ judul, isi }) {
  return minta('/announcements', {
    method: 'POST',
    body: { kategori: 'Umum', judul, isi, terbit: true },
  })
}

// Mengarsipkan pengumuman sebagai pengurus atau admin.
export function arsipPengumuman(id) {
  return minta(`/announcements/${id}/archive`, { method: 'POST' })
}

// Mengambil ringkasan saldo kas, dapat dibatasi rentang tanggal.
export function ringkasanKas(dari, sampai) {
  const q = dari && sampai ? `?from=${dari}&to=${sampai}` : ''
  return minta(`/cash/summary${q}`)
}

// Mengambil daftar transaksi kas, dapat dibatasi rentang tanggal.
export function daftarTransaksi(dari, sampai) {
  const q = dari && sampai ? `?from=${dari}&to=${sampai}` : ''
  return minta(`/cash/transactions${q}`)
}

// Mencatat transaksi kas baru beserta bukti opsional sebagai pengurus.
export function catatTransaksi({ keterangan, jenis, kategori, nominal, bukti }) {
  const formulir = new FormData()
  formulir.append('tanggal', new Date().toISOString().slice(0, 10))
  formulir.append('keterangan', keterangan)
  formulir.append('jenis', jenis)
  formulir.append('kategori', kategori || 'Lainnya')
  formulir.append('nominal', String(nominal))
  if (bukti) formulir.append('bukti', bukti)
  return minta('/cash/transactions', { method: 'POST', body: formulir })
}

// Mengambil iuran milik pengguna yang sedang masuk.
export function iuranSaya() {
  return minta('/dues/mine')
}

// Mengambil seluruh tagihan iuran untuk pengurus atau admin.
export function daftarIuran() {
  return minta('/dues')
}

// Mencatat pembayaran iuran; transfer selalu ditandai terverifikasi oleh pengurus.
export function catatPembayaranIuran(id, metode) {
  const transfer = metode.startsWith('Transfer')
  return minta(`/dues/${id}/payments`, {
    method: 'POST',
    body: { metode: transfer ? 'Transfer' : 'Tunai', terverifikasi: transfer },
  })
}

// Mengambil tiket milik warga, atau seluruh tiket untuk pengurus dan admin.
export function daftarTiket() {
  return minta('/tickets')
}

// Mengajukan tiket layanan baru beserta lampiran opsional sebagai warga.
export function buatTiket({ jenis, judul, keterangan, lampiran }) {
  const formulir = new FormData()
  formulir.append('jenis', jenis)
  formulir.append('judul', judul)
  if (keterangan) formulir.append('keterangan', keterangan)
  if (lampiran) formulir.append('lampiran', lampiran)
  return minta('/tickets', { method: 'POST', body: formulir })
}

// Melacak tiket berdasarkan nomor resminya.
export function lacakTiket(nomor) {
  return minta(`/tickets/number/${encodeURIComponent(nomor)}`)
}

// Memperbarui status tiket sebagai pengurus atau admin.
export function ubahStatusTiket(id, status, catatan) {
  return minta(`/tickets/${id}/status`, { method: 'PATCH', body: { status, catatan } })
}

// Mengunduh lampiran tiket privat dengan token, lalu membuka berkasnya.
export async function unduhLampiran(lampiran) {
  const respons = await fetch(`${API_URL}/ticket-attachments/${lampiran.id}/download`, {
    headers: { Authorization: `Bearer ${ambilToken()}` },
  })
  if (!respons.ok) throw new Error('Lampiran tidak dapat diunduh.')
  const blob = await respons.blob()
  const url = URL.createObjectURL(blob)
  const tautan = document.createElement('a')
  tautan.href = url
  tautan.download = lampiran.nama || 'lampiran'
  tautan.click()
  URL.revokeObjectURL(url)
}

// Mengambil daftar akun untuk admin RT.
export function daftarAkun() {
  return minta('/admin/users')
}

// Membuat akun baru sebagai admin RT.
export function buatAkun({ nama, email, password, peran }) {
  return minta('/admin/users', { method: 'POST', body: { nama, email, password, peran } })
}

// Mengubah peran sebuah akun sebagai admin RT.
export function ubahPeranAkun(id, peran) {
  return minta(`/admin/users/${id}`, { method: 'PATCH', body: { peran } })
}
