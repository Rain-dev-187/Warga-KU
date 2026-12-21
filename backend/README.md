# Backend WargaKu

REST API JSON untuk WargaKu, dibangun dengan Laravel 13, PHP 8.3+, MySQL, dan Laravel Sanctum.
Kontrak respons memakai nama field yang dekat dengan prototipe di `../frontend/src/data.js`.

## Menjalankan di Windows / Laragon

1. Buat database MySQL kosong, misalnya `wargaku`.
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan koneksi database:

   ```powershell
   Copy-Item .env.example .env
   ```

   ```dotenv
   APP_URL=http://localhost:8000
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=wargaku
   DB_USERNAME=root
   DB_PASSWORD=
   ```

3. Dari folder `backend/`, jalankan:

   ```powershell
   composer install
   php artisan key:generate
   php artisan migrate --seed
   php artisan storage:link
   php artisan serve
   ```

   API tersedia di `http://localhost:8000/api`. Untuk unggah file, pastikan ekstensi PHP
   `fileinfo`, `mbstring`, `openssl`, `pdo_mysql`, dan `tokenizer` aktif.

   Jalankan tes dengan `vendor/bin/phpunit` (perlu ekstensi `pdo_sqlite` dan `sqlite3` aktif).

## Akun contoh

Semua akun seed menggunakan kata sandi `password` (ganti sebelum penggunaan nyata).

| Peran | Email |
|---|---|
| Admin RT | `agus.prasetyo@mail.id` |
| Pengurus RT | `sari.wulandari@mail.id` |
| Warga | `budi.santoso@mail.id` |
| Warga | `dewi.lestari@mail.id` |

Login menghasilkan token Sanctum. Sertakan `Authorization: Bearer <token>` untuk semua
endpoint selain login dan daftar publikasi terbit. API mengembalikan JSON; validasi berformat
422, autentikasi 401, dan akses peran/objek yang tidak berhak 403/404.

## Endpoint

### Autentikasi dan akun

| Method | URL | Hak akses | Kegunaan |
|---|---|---|---|
| POST | `/api/auth/login` | Publik | Login menggunakan `email` dan `password` |
| GET | `/api/auth/me` | Login | Profil akun dan peran sendiri |
| POST | `/api/auth/logout` | Login | Cabut token yang sedang digunakan |
| GET | `/api/admin/users` | Admin RT | Daftar akun |
| POST | `/api/admin/users` | Admin RT | Buat akun (`nama`, `email`, `password`, `peran`) |
| PATCH | `/api/admin/users/{user}` | Admin RT | Ubah nama, peran, status aktif, atau kontak |

Contoh login:

```http
POST /api/auth/login
Content-Type: application/json

{"email":"budi.santoso@mail.id","password":"password"}
```

```json
{
  "data": {
    "user": {"id": 1, "nama": "Budi Santoso", "email": "budi.santoso@mail.id", "peran": "Warga"},
    "token": "1|<token>"
  }
}
```

Peran yang valid: `Warga`, `Pengurus RT`, `Admin RT`. Hanya admin RT yang dapat mengelola akun.

### Pengumuman dan agenda

Daftar publik hanya menampilkan data yang sudah terbit dan belum diarsipkan. Pengurus RT dan
Admin RT dapat melihat semua publikasi belum diarsipkan, termasuk draf; gunakan `?archived=1`
untuk melihat arsip.

| Method | URL | Hak akses | Kegunaan |
|---|---|---|---|
| GET | `/api/announcements` | Publik | Daftar pengumuman; pengurus dapat memakai `?archived=1` |
| POST | `/api/announcements` | Pengurus/Admin | Buat pengumuman |
| GET | `/api/announcements/{publication}` | Publik / Pengurus/Admin | Detail |
| PUT/PATCH | `/api/announcements/{publication}` | Pengurus/Admin | Ubah pengumuman |
| POST | `/api/announcements/{publication}/archive` | Pengurus/Admin | Arsipkan |
| GET | `/api/agendas` | Publik | Daftar agenda terbit |
| POST | `/api/agendas` | Pengurus/Admin | Buat agenda |
| GET | `/api/agendas/{publication}` | Publik / Pengurus/Admin | Detail |
| PUT/PATCH | `/api/agendas/{publication}` | Pengurus/Admin | Ubah agenda |
| POST | `/api/agendas/{publication}/archive` | Pengurus/Admin | Arsipkan |

Contoh buat pengumuman:

```json
{
  "kategori": "Kegiatan",
  "judul": "Kerja Bakti Selokan",
  "isi": "Kerja bakti dilaksanakan hari Minggu pukul 07.00.",
  "tanggal_publikasi": "2026-12-01",
  "terbit": true
}
```

Agenda menerima `kegiatan`, `tanggal` (tanggal kegiatan), `waktu`, `tempat`,
`tanggal_publikasi`, dan `terbit`.
Respons publikasi memuat `kategori`, `judul`, `ringkasan`, `tanggal`, `penerbit`; agenda juga
memuat `kegiatan`, `waktu`, `tempat`, `hari`, dan `bulanSingkat`.

Contoh respons pengumuman:

```json
{
  "data": {
    "id": 1,
    "kategori": "Kegiatan",
    "judul": "Kerja Bakti Selokan",
    "ringkasan": "Kerja bakti dilaksanakan hari Minggu pukul 07.00.",
    "tanggal": "2026-12-01",
    "penerbit": "Sari Wulandari",
    "terbit": true
  }
}
```

### Kas RT

Semua pengguna yang login dapat membaca laporan kas lingkungan. Hanya pengurus/admin yang
dapat mencatat atau mengubah transaksi. Riwayat tidak dapat diubah oleh API.

| Method | URL | Hak akses | Kegunaan |
|---|---|---|---|
| GET | `/api/cash/summary?from=2026-12-01&to=2026-12-31` | Login | Saldo keseluruhan dan ringkasan periode |
| GET | `/api/cash/transactions?from=...&to=...` | Login | Daftar transaksi dan riwayat perubahan |
| POST | `/api/cash/transactions` | Pengurus/Admin | Catat transaksi (`multipart/form-data`) |
| GET | `/api/cash/transactions/{transaction}` | Login | Detail transaksi |
| PATCH | `/api/cash/transactions/{transaction}` | Pengurus/Admin | Ubah transaksi |

Field transaksi: `tanggal`, `kategori`, `jenis` (`Pemasukan` / `Pengeluaran`), `nominal`,
`keterangan`, dan file opsional `bukti` (JPG/PNG/PDF, maks. 5 MB). Respons mengikuti field
`diubahOleh` dan `diubahPada` yang ada di prototipe; rincian lengkap tersedia di `riwayat`.

Contoh request `multipart/form-data`: `tanggal=2026-12-21`, `kategori=Operasional`,
`jenis=Pengeluaran`, `nominal=150000`, `keterangan=Perbaikan lampu`, dan `bukti=<file>`.
Respons memuat `data` dengan `jenis`, `nominal`, URL `bukti`, `diubahOleh`, `diubahPada`, dan:

```json
{"riwayat":[{"aksi":"dibuat","diubahOleh":"Sari Wulandari","diubahPada":"2026-12-21T10:00:00+07:00","sebelum":null}]}
```

### Iuran warga

Warga hanya dapat membaca tagihan yang terkait akun autentikasinya. Daftar seluruh warga hanya
tersedia untuk pengurus RT dan admin RT.

| Method | URL | Hak akses | Kegunaan |
|---|---|---|---|
| GET | `/api/dues/mine` | Warga | Iuran milik sendiri |
| GET | `/api/dues` | Pengurus/Admin | Daftar iuran; filter `?bulan=Desember%202026` |
| POST | `/api/dues` | Pengurus/Admin | Buat tagihan (`user_id`, `bulan`, `nominal`, opsional `jatuh_tempo`) |
| GET | `/api/dues/{due}` | Pemilik / Pengurus/Admin | Detail tagihan |
| PATCH | `/api/dues/{due}` | Pengurus/Admin | Ubah nominal, bulan, jatuh tempo |
| POST | `/api/dues/{due}/payments` | Pengurus/Admin | Catat/verifikasi pembayaran |

Contoh catat pembayaran:

```json
{"metode":"Transfer","terverifikasi":true,"catatan":"Transfer bank diterima"}
```

Metode hanya `Tunai` atau `Transfer`. Transfer ditolak kecuali `terverifikasi: true`.
Respons pembayaran menampilkan metode seperti prototipe: `Tunai` atau
`Transfer (terverifikasi)`.

Contoh respons iuran milik warga:

```json
{"data":[{"id":4,"bulan":"Desember 2026","status":"Belum Lunas","nominal":50000,"metode":null}]}
```

### Pengaduan dan permintaan surat

Warga hanya dapat melihat tiket serta riwayat miliknya sendiri. Pengurus/admin dapat melihat
semua tiket dan memperbarui status.

| Method | URL | Hak akses | Kegunaan |
|---|---|---|---|
| GET | `/api/tickets` | Login | Tiket sendiri; pengurus/admin melihat daftar lingkungan |
| POST | `/api/tickets` | Warga | Ajukan tiket (`multipart/form-data`) |
| GET | `/api/tickets/{ticket}` | Pemilik / Pengurus/Admin | Detail dan riwayat |
| GET | `/api/tickets/number/{number}` | Pemilik / Pengurus/Admin | Lacak nomor, mis. `WKU-2026-001` |
| PATCH | `/api/tickets/{ticket}/status` | Pengurus/Admin | Ubah status dan catatan penanganan |
| GET | `/api/ticket-attachments/{attachment}/download` | Pemilik / Pengurus/Admin | Unduh lampiran privat |

Field pengajuan: `jenis` (`Pengaduan`, `Permohonan Surat`, `Lainnya`), `judul`,
`keterangan` (opsional mengikuti formulir frontend), opsional `lokasi`, dan `lampiran`
(boleh satu file atau array, maks. 5 JPG/PNG/PDF berukuran 2 MB per file).
Nomor tiket diberikan server dengan format `WKU-{tahun}-{nomor urut 3 digit}`.

Status yang diterima API persis:
`Diajukan`, `Diterima`, `Diproses`, `Perlu Perbaikan/Menunggu Informasi`, `Selesai`, `Ditolak`.

Contoh perubahan status:

```json
{
  "status": "Diproses",
  "catatan": "Teknisi dijadwalkan datang hari Kamis."
}
```

Respons tiket berisi `nomor`, `jenis`, `judul`, `keterangan`, `status`, `riwayat`, serta
daftar `lampiran`. Setiap elemen riwayat memuat `status`, `waktu`, dan `catatan`.

Contoh respons pengajuan:

```json
{
  "data": {
    "nomor": "WKU-2026-015",
    "jenis": "Pengaduan",
    "judul": "Lampu jalan gang 3 mati",
    "status": "Diajukan",
    "riwayat": [{"status":"Diajukan","waktu":"2026-12-21T10:00:00+07:00","catatan":"Pengajuan diterima sistem."}],
    "lampiran": []
  }
}
```

Daftar endpoint yang dipaginasi mengembalikan array pada `data` dan info halaman pada `meta`
(`current_page`, `last_page`, `per_page`, `total`).

## Keamanan dan file

- Token login dikelola Sanctum dan logout mencabut token saat ini.
- Middleware peran membatasi operasi administrasi; validasi kepemilikan dilakukan pada setiap
  akses tagihan, tiket, serta unduhan lampiran.
- Lampiran tiket disimpan pada disk privat dan hanya bisa diunduh melalui endpoint terautentikasi.
- Bukti transaksi ada di disk publik untuk transparansi kas.
- Jangan gunakan akun seed atau `APP_DEBUG=true` pada produksi; gunakan HTTPS dan ganti kata sandi.
