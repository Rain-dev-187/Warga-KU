# Panduan Deploy WargaKu (Gratis, HTTPS, PWA)

WargaKu terdiri dari frontend React (PWA, bisa dipasang di layar utama HP)
dan backend Laravel 13 + MySQL. Panduan ini memakai hosting gratis
InfinityFree (PHP 8.4, MySQL, SSL gratis, tanpa SSH/artisan di server).
Akun hosting dibuat sendiri oleh pemilik akun; jangan membagikan kredensial
hosting, database, atau isi `.env` ke siapa pun dan jangan commit `.env`.

Hasil akhir yang dituju:

- Frontend: `https://wargaku.<subdomain-gratis>` (contoh)
- Backend API: `https://api-wargaku.<subdomain-gratis>/api`
- Warga membuka alamat frontend di HP, lalu memasangnya seperti aplikasi.

## 1. Buat akun dan dua subdomain di InfinityFree

1. Daftar di infinityfree.com, buat hosting account.
2. Buat dua subdomain gratis, misalnya `wargaku` untuk frontend dan
   `api-wargaku` untuk backend. Masing-masing punya folder `htdocs` sendiri.
3. Aktifkan SSL gratis (Let's Encrypt) untuk kedua subdomain di panel,
   lalu paksa HTTPS. PWA hanya bisa dipasang dari alamat HTTPS.

## 2. Deploy backend Laravel (subdomain api-wargaku)

InfinityFree tidak punya SSH, jadi `php artisan` tidak bisa dijalankan di
server. Semua disiapkan di komputer lokal dulu.

1. Di lokal (Laragon), masuk folder `backend/`, jalankan
   `composer install --no-dev` supaya folder `vendor/` terisi.
2. Buat database MySQL lokal, atur `.env` lokal ke MySQL itu, lalu jalankan
   `php artisan migrate --seed`. Ganti kata sandi semua akun seed sebelum
   lanjut (kata sandi bawaan seeder hanya untuk contoh lokal).
3. Ekspor database lokal menjadi berkas `.sql`
   (phpMyAdmin lokal > Export, atau `mysqldump`).
4. Di panel InfinityFree, buat database MySQL baru
   (menu MySQL Databases). Catat host, nama database, dan username-nya.
5. Impor berkas `.sql` tadi lewat phpMyAdmin di panel InfinityFree.
6. Unggah seluruh isi folder `backend/` (termasuk `vendor/`, `storage/`,
   dan `.env` produksi) ke `htdocs` subdomain api-wargaku, lewat File
   Manager (unggah zip lalu Extract) atau FTP. Unggahan `vendor/` besar;
   bila melebihi batas File Manager, unggah sebagai beberapa zip atau FTP.
7. Isi `.env` produksi di server (jangan commit berkas ini):

   ```env
   APP_NAME=WargaKu
   APP_ENV=production
   APP_KEY=base64:...        # hasil php artisan key:generate di lokal
   APP_DEBUG=false
   APP_URL=https://api-wargaku.<subdomain-gratis>
   FRONTEND_URL=https://wargaku.<subdomain-gratis>
   DB_CONNECTION=mysql
   DB_HOST=<host dari panel>
   DB_PORT=3306
   DB_DATABASE=<nama database dari panel>
   DB_USERNAME=<username dari panel>
   DB_PASSWORD=<kata sandi database dari panel>
   SESSION_DRIVER=file
   CACHE_STORE=file
   QUEUE_CONNECTION=sync
   ```

   `FRONTEND_URL` wajib persis alamat frontend HTTPS, karena CORS backend
   hanya mengizinkan alamat itu.
8. Buat berkas `.htaccess` di `htdocs` subdomain api-wargaku (di luar
   folder `public/`) berisi:

   ```apache
   RewriteEngine On
   RewriteRule ^storage/(.*)$ /storage/app/public/$1 [END]
   RewriteRule (.*) /public/$1 [L]
   ```

   Aturan pertama menggantikan `php artisan storage:link` (symlink tidak
   didukung InfinityFree) untuk bukti kas yang tersimpan di disk publik.
   Aturan kedua membuat semua permintaan masuk lewat `public/index.php`
   sehingga `.env` dan kode aplikasi tidak bisa dibaca langsung dari web.
9. Pastikan folder `storage/` dan `bootstrap/cache/` bisa ditulis
   (izin 755/775 di File Manager).
10. Uji: buka `https://api-wargaku.<subdomain-gratis>/api/...` dan login
    dari frontend. Bila muncul galat 500, periksa `storage/logs/laravel.log`
    lewat File Manager.

## 3. Deploy frontend PWA (subdomain wargaku)

1. Di lokal, masuk folder `frontend/`, buat berkas `.env` berisi alamat
   API produksi:

   ```env
   VITE_API_URL=https://api-wargaku.<subdomain-gratis>/api
   ```

2. Jalankan `npm install` lalu `npm run build`.
3. Unggah seluruh isi folder `frontend/dist/` ke `htdocs` subdomain
   wargaku. Isinya sudah termasuk `manifest.webmanifest`, `sw.js`, dan
   ikon PWA. Berkas `.htaccess` di dalamnya mengarahkan semua rute ke
   `index.html` (SPA fallback).
4. Buka alamat frontend dari HP, login dengan akun Admin RT yang kata
   sandinya sudah diganti, lalu uji menu Beranda, Info, Kas, dan Layanan.

Catatan ikon: berkas ikon PNG (`icon-192.png`, `icon-512.png`,
`icon-maskable-192.png`, `icon-maskable-512.png`, `apple-touch-icon.png`)
ada di `frontend/public/` dan ikut ter-build ke `dist/`. Bila mengunggah
dari repo GitHub, unggah kelima PNG itu manual lewat web GitHub
(Add file > Upload files) karena jalur push teks tidak membawa berkas biner.

## 4. Memasang PWA di HP warga

- Android (Chrome): buka alamat frontend HTTPS, ketuk menu titik tiga,
  pilih "Instal aplikasi" / "Tambahkan ke layar utama".
- iPhone (Safari): buka alamat frontend, ketuk tombol Bagikan, pilih
  "Tambah ke Layar Utama".
- Setelah terpasang, WargaKu terbuka layar penuh dengan ikon logo resmi.
  Data API tidak pernah disimpan di cache service worker, jadi data iuran
  dan tiket selalu diambil segar dari server.

## 5. Setelah deploy

1. Ganti kata sandi semua akun seed dan hapus akun contoh yang tidak dipakai.
2. Buat akun warga sungguhan lewat menu Admin (tidak ada pendaftaran mandiri),
   target minimal 50 pengguna terdaftar dibuktikan dari database produksi.
3. Tulis URL produksi dan akun contoh (tanpa kata sandi asli) di README repo.
4. Setiap perubahan frontend: `npm run build` ulang lalu unggah ulang `dist/`.
   Setiap perubahan backend: unggah berkas yang berubah; perubahan skema
   database disiapkan sebagai SQL di lokal lalu diimpor, karena tidak ada
   artisan di server.
