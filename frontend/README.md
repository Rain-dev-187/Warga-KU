# WargaKu — Frontend (UI saja)

Prototipe antarmuka aplikasi WargaKu (digitalisasi administrasi RT) yang dibangun dengan
**React + Vite**. Backend belum termasuk — semua data masih contoh (dummy) di `src/data.js`
dan nanti tinggal disambungkan ke API Laravel.

Tagline: *Satu Lingkungan, Satu Keterhubungan.*

## Cara menjalankan di Windows

Syarat: Node.js terpasang (cek dengan `node -v`).

```powershell
cd frontend
npm install
npm run dev
```

Lalu buka alamat yang muncul di terminal (biasanya http://localhost:5173).

Untuk membuat versi produksi:

```powershell
npm run build
```

## Isi aplikasi

- **Halaman Masuk** — email + kata sandi dengan validasi kolom kosong (isi apa saja untuk masuk).
- **Beranda** — pengumuman terbaru, agenda, ringkasan kas + grafik batang, status iuran pribadi, tombol Ajukan Layanan.
- **Informasi & Agenda** — daftar pengumuman/agenda; peran Pengurus/Admin dapat membuat dan mengarsipkan pengumuman.
- **Kas & Iuran** — filter periode, daftar transaksi dengan kategori, bukti dan audit log,
  formulir catat transaksi pemasukan/pengeluaran (pengurus), serta panel **Kelola Iuran Warga**
  untuk pengurus: memperbarui status pembayaran dan mencatat cara bayar (tunai / transfer terverifikasi).
  Warga hanya melihat status iurannya sendiri.
- **Layanan Warga** — alur 3 langkah: daftar & lacak nomor tiket (contoh: WKU-2026-014),
  formulir dengan validasi (judul wajib, lampiran JPG/PNG/PDF maks. 2 MB), konfirmasi + linimasa 6 status
  (Diajukan, Diterima, Diproses, Perlu Perbaikan/Menunggu Informasi, Selesai, Ditolak).
  Peran Pengurus/Admin mendapat panel pembaruan status tiket.
- **Anotasi FR (mode presentasi)** — saklar di header/halaman masuk menampilkan label kode
  kebutuhan fungsional FR01–FR13 pada tiap fitur, sesuai konsep desain pada proposal (Bab IV).
- **Panel Admin** (khusus peran Admin RT) — manajemen akun dan hak akses, pengaturan lingkungan RT.
  Peran lain yang membuka menu Manajemen Akun akan melihat halaman **Akses Ditolak**.

## Ganti peran (mode peninjau)

Di header ada pilihan peran: **Warga**, **Pengurus RT**, **Admin RT** — untuk mencoba tampilan tiap peran.

## Responsif

- Desktop: header lengkap + tab horizontal + grid 2 kolom.
- Mobile (lebar ≤ 700px, termasuk 390px): top bar ringkas, kartu bertumpuk, bottom navigation 4 tab.
  Kecilkan jendela browser atau buka dari HP untuk melihatnya.
