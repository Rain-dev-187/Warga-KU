// Data contoh WargaKu (RT 05 / RW 03) untuk keperluan prototipe dan presentasi.
// Semua data bersifat dummy dan aman diganti dengan data asli dari backend nanti.

// Daftar pengumuman terbaru dari pengurus RT.
export const PENGUMUMAN = [
  {
    id: 1,
    kategori: 'Penting',
    judul: 'Jadwal Pemadaman Listrik Bergilir',
    ringkasan:
      'PLN akan melakukan pemeliharaan jaringan pada Sabtu, 12 Desember 2026 pukul 09.00–13.00. Warga diimbau menyiapkan kebutuhan air dan daya cadangan.',
    tanggal: '2 Desember 2026',
    penerbit: 'Ketua RT 05',
  },
  {
    id: 2,
    kategori: 'Kegiatan',
    judul: 'Kerja Bakti Membersihkan Selokan',
    ringkasan:
      'Kerja bakti rutin bulan Desember dilaksanakan Minggu, 6 Desember 2026 pukul 07.00. Titik kumpul di pos ronda. Sarapan disediakan pengurus.',
    tanggal: '1 Desember 2026',
    penerbit: 'Sekretaris RT 05',
  },
  {
    id: 3,
    kategori: 'Keuangan',
    judul: 'Laporan Kas November Sudah Terbit',
    ringkasan:
      'Rekapitulasi kas bulan November 2026 sudah dapat dilihat di menu Kas & Iuran, lengkap dengan bukti transaksi dan riwayat perubahan.',
    tanggal: '30 November 2026',
    penerbit: 'Bendahara RT 05',
  },
]

// Daftar agenda kegiatan yang akan datang.
// Kolom hari dan bulanSingkat dipakai lencana tanggal pada kartu agenda.
export const AGENDA = [
  { id: 1, kegiatan: 'Kerja Bakti Selokan', waktu: 'Minggu, 6 Des 2026 • 07.00', tempat: 'Pos Ronda RT 05', hari: '6', bulanSingkat: 'Des' },
  { id: 2, kegiatan: 'Ronda Malam Kelompok B', waktu: 'Sabtu, 12 Des 2026 • 22.00', tempat: 'Pos Ronda RT 05', hari: '12', bulanSingkat: 'Des' },
  { id: 3, kegiatan: 'Rapat Warga Akhir Tahun', waktu: 'Minggu, 20 Des 2026 • 19.30', tempat: 'Balai Warga RW 03', hari: '20', bulanSingkat: 'Des' },
]

// Ringkasan lingkungan untuk banner sapaan dan baris statistik di Beranda.
export const RINGKASAN_RT = {
  namaLingkungan: 'RT 05 / RW 03',
  totalKK: 128,
  kkLunasDesember: 112,
  tiketAktif: 7,
}

// Aktivitas terakhir lingkungan untuk umpan aktivitas di Beranda.
export const AKTIVITAS_TERAKHIR = [
  { id: 1, ikon: '🎫', teks: 'Tiket WKU-2026-014 (lampu jalan gang 3) diperbarui menjadi Diproses.', waktu: '2 jam lalu' },
  { id: 2, ikon: '💰', teks: 'Bendahara mencatat iuran warga bulan November dari 48 KK.', waktu: 'Kemarin, 19.42' },
  { id: 3, ikon: '📢', teks: 'Ketua RT menerbitkan pengumuman jadwal pemadaman listrik bergilir.', waktu: 'Kemarin, 18.05' },
  { id: 4, ikon: '✅', teks: 'Surat keterangan domisili (WKU-2026-011) selesai dan siap diambil.', waktu: '25 Nov 2026' },
  { id: 5, ikon: '📅', teks: 'Agenda kerja bakti selokan dijadwalkan Minggu, 6 Desember 2026.', waktu: '24 Nov 2026' },
]

// Target penggalangan kas lingkungan untuk bilah progres di halaman Kas.
export const TARGET_KAS = {
  judul: 'Renovasi Pos Ronda & Lampu Gang',
  terkumpul: 4850000,
  target: 7500000,
}

// Ringkasan kas bersama: saldo dan grafik batang pemasukan vs pengeluaran per bulan.
export const KAS = {
  saldo: 4850000,
  labelBulan: ['Sep', 'Okt', 'Nov'],
  pemasukan: [2100000, 2350000, 2400000],
  pengeluaran: [1600000, 1900000, 1750000],
}

// Daftar transaksi kas terbaru beserta kategori, bukti, dan riwayat perubahannya (audit log).
export const TRANSAKSI = [
  {
    id: 1,
    tanggal: '28 Nov 2026',
    keterangan: 'Iuran warga bulan November (48 KK)',
    kategori: 'Iuran Warga',
    jenis: 'Pemasukan',
    nominal: 2400000,
    bukti: 'kwitansi-iuran-nov.jpg',
    diubahOleh: 'Bendahara RT 05',
    diubahPada: '28 Nov 2026, 19.42',
  },
  {
    id: 2,
    tanggal: '25 Nov 2026',
    keterangan: 'Perbaikan lampu jalan gang 3',
    kategori: 'Operasional',
    jenis: 'Pengeluaran',
    nominal: 450000,
    bukti: 'nota-lampu-gang3.jpg',
    diubahOleh: 'Bendahara RT 05',
    diubahPada: '25 Nov 2026, 20.15',
  },
  {
    id: 3,
    tanggal: '20 Nov 2026',
    keterangan: 'Konsumsi rapat warga',
    kategori: 'Konsumsi Kegiatan',
    jenis: 'Pengeluaran',
    nominal: 300000,
    bukti: 'nota-konsumsi-rapat.jpg',
    diubahOleh: 'Sekretaris RT 05',
    diubahPada: '20 Nov 2026, 21.03',
  },
]

// Status iuran pribadi per bulan (hanya terlihat oleh warga yang bersangkutan).
export const IURAN_SAYA = [
  { bulan: 'September 2026', status: 'Lunas' },
  { bulan: 'Oktober 2026', status: 'Lunas' },
  { bulan: 'November 2026', status: 'Lunas' },
  { bulan: 'Desember 2026', status: 'Belum Lunas' },
]

// Data iuran seluruh warga untuk panel pengurus: status pembayaran dan cara bayar yang tercatat.
// Daftar ini hanya tampil untuk Pengurus RT dan Admin RT, tidak untuk warga lain.
export const IURAN_WARGA = [
  { id: 1, nama: 'Budi Santoso', bulan: 'Desember 2026', status: 'Belum Lunas', metode: '—' },
  { id: 2, nama: 'Dewi Lestari', bulan: 'Desember 2026', status: 'Lunas', metode: 'Transfer (terverifikasi)' },
  { id: 3, nama: 'Agus Prasetyo', bulan: 'Desember 2026', status: 'Lunas', metode: 'Tunai' },
  { id: 4, nama: 'Sari Wulandari', bulan: 'Desember 2026', status: 'Belum Lunas', metode: '—' },
]

// Pilihan cara pembayaran iuran yang dapat dicatat pengurus saat memverifikasi pembayaran.
export const METODE_IURAN = ['Tunai', 'Transfer (terverifikasi)']

// Enam status tiket layanan sesuai daftar status pada proposal (FR11).
export const STATUS_TIKET = ['Diajukan', 'Diterima', 'Diproses', 'Perlu Perbaikan/Menunggu Informasi', 'Selesai', 'Ditolak']

// Riwayat pengajuan layanan milik warga yang sedang masuk.
export const TIKET_AWAL = [
  {
    nomor: 'WKU-2026-014',
    jenis: 'Pengaduan',
    judul: 'Lampu jalan gang 3 mati',
    keterangan: 'Sudah tiga malam gelap, mohon diperbaiki.',
    status: 'Diproses',
    riwayat: [
      { status: 'Diajukan', waktu: '30 Nov 2026, 19.12', catatan: 'Pengajuan diterima sistem.' },
      { status: 'Diterima', waktu: '30 Nov 2026, 20.05', catatan: 'Diterima Ketua RT 05.' },
      { status: 'Diproses', waktu: '1 Des 2026, 08.30', catatan: 'Teknisi dijadwalkan datang Kamis.' },
    ],
  },
  {
    nomor: 'WKU-2026-011',
    jenis: 'Permohonan Surat',
    judul: 'Surat keterangan domisili',
    keterangan: 'Untuk keperluan administrasi sekolah anak.',
    status: 'Selesai',
    riwayat: [
      { status: 'Diajukan', waktu: '24 Nov 2026, 09.41', catatan: 'Pengajuan diterima sistem.' },
      { status: 'Diterima', waktu: '24 Nov 2026, 11.20', catatan: 'Diterima Sekretaris RT 05.' },
      { status: 'Diproses', waktu: '24 Nov 2026, 13.02', catatan: 'Surat sedang dibuat.' },
      { status: 'Selesai', waktu: '25 Nov 2026, 08.15', catatan: 'Surat dapat diambil di rumah Ketua RT.' },
    ],
  },
  {
    nomor: 'WKU-2026-009',
    jenis: 'Lainnya',
    judul: 'Usulan penambahan tempat sampah',
    keterangan: 'Di ujung gang 2 belum ada tempat sampah bersama.',
    status: 'Perlu Perbaikan/Menunggu Informasi',
    riwayat: [
      { status: 'Diajukan', waktu: '18 Nov 2026, 16.22', catatan: 'Pengajuan diterima sistem.' },
      { status: 'Diterima', waktu: '18 Nov 2026, 19.47', catatan: 'Diterima Ketua RT 05.' },
      { status: 'Perlu Perbaikan/Menunggu Informasi', waktu: '19 Nov 2026, 10.11', catatan: 'Mohon lengkapi foto lokasi yang diusulkan.' },
    ],
  },
]

// Daftar akun warga untuk Panel Admin RT.
export const AKUN_AWAL = [
  { id: 1, nama: 'Budi Santoso', email: 'budi.santoso@mail.id', peran: 'Warga' },
  { id: 2, nama: 'Sari Wulandari', email: 'sari.wulandari@mail.id', peran: 'Pengurus RT' },
  { id: 3, nama: 'Agus Prasetyo', email: 'agus.prasetyo@mail.id', peran: 'Admin RT' },
  { id: 4, nama: 'Dewi Lestari', email: 'dewi.lestari@mail.id', peran: 'Warga' },
]
