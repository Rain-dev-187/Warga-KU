# Backend WargaKu (rencana — belum dibuat)

Folder ini disiapkan untuk backend WargaKu yang akan dibangun menyusul dengan **Laravel (PHP)**
dan database **MySQL**. Frontend di folder `../frontend/` nantinya mengambil data dari API di sini.

## Rencana isi

- **Autentikasi & peran** — login, serta hak akses Warga, Pengurus RT, dan Admin RT.
- **API Pengumuman & Agenda** — buat, ubah, arsipkan (pengurus), dan daftar untuk warga.
- **API Kas & Iuran** — transaksi pemasukan/pengeluaran, bukti transaksi, audit log
  (siapa mengubah dan kapan), tagihan iuran, dan verifikasi pembayaran.
- **API Layanan Warga** — pengajuan bertiket dengan nomor otomatis (format WKU-2026-014)
  dan 6 status: Diajukan → Diterima → Diproses → Perlu Perbaikan → Selesai / Ditolak.

## Cara menjalankan (setelah backend dibuat, di Windows dengan Laragon)

```powershell
cd backend
composer install
php artisan serve
```

API berjalan di http://localhost:8000 dan frontend diarahkan ke alamat tersebut.
