import { useMemo, useState } from 'react'
import { AGENDA, AKTIVITAS_TERAKHIR, AKUN_AWAL, IURAN_SAYA, IURAN_WARGA, KAS, METODE_IURAN, PENGUMUMAN, RINGKASAN_RT, STATUS_TIKET, TARGET_KAS, TIKET_AWAL, TRANSAKSI } from './data.js'

// Memformat angka menjadi format mata uang Rupiah.
function formatRupiah(angka) {
  return 'Rp' + angka.toLocaleString('id-ID')
}

// Menentukan kelas warna badge berdasarkan status semantik.
function kelasBadge(status) {
  if (['Lunas', 'Selesai', 'Pemasukan'].includes(status)) return 'badge hijau'
  if (['Belum Lunas', 'Diproses', 'Perlu Perbaikan/Menunggu Informasi'].includes(status)) return 'badge kuning'
  if (['Ditolak'].includes(status)) return 'badge merah'
  return 'badge biru' // Diajukan, Diterima, Pengeluaran netral, dan status awal lainnya.
}

// Komponen badge status kecil yang dipakai di seluruh aplikasi.
function Badge({ status }) {
  return <span className={kelasBadge(status)}>{status}</span>
}

// Label kode kebutuhan fungsional (FR01–FR13) untuk mode presentasi;
// hanya tampil bila saklar anotasi FR di bilah atas diaktifkan.
function TagFR({ kode, aktif }) {
  if (!aktif) return null
  return <span className="tag-fr">{kode}</span>
}

// Halaman Masuk: formulir email dan kata sandi dengan validasi kolom kosong.
function HalamanMasuk({ onMasuk, fr, onUbahFR }) {
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [galat, setGalat] = useState({})

  // Memeriksa formulir masuk dan menampilkan pesan error di bawah kolom yang kosong.
  function kirim(e) {
    e.preventDefault()
    const g = {}
    if (!email.trim()) g.email = 'Email wajib diisi.'
    if (!sandi.trim()) g.sandi = 'Kata sandi wajib diisi.'
    setGalat(g)
    if (Object.keys(g).length === 0) onMasuk()
  }

  return (
    <div className="tengah">
      <form className="kartu sempit" onSubmit={kirim}>
        {/* Logo resmi WargaKu di atas wordmark halaman masuk */}
        <img className="logo-img-besar" src="/logo-wargaku.svg" alt="Logo WargaKu" />
        <div className="logo-besar">WargaKu</div>
        <p className="tagline">Satu Lingkungan, Satu Keterhubungan</p>
        <TagFR kode="FR01" aktif={fr} />
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@mail.id" />
          {galat.email && <span className="error">{galat.email}</span>}
        </label>
        <label>
          Kata Sandi
          <input type="password" value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="••••••••" />
          {galat.sandi && <span className="error">{galat.sandi}</span>}
        </label>
        <button className="btn-utama lebar" type="submit">Masuk</button>
        <label className="saklar-fr">
          <input type="checkbox" checked={fr} onChange={(e) => onUbahFR(e.target.checked)} />
          Tampilkan anotasi FR01–FR13 (mode presentasi)
        </label>
        <p className="kecil abu">Prototipe: isi email dan kata sandi apa saja untuk masuk.</p>
      </form>
    </div>
  )
}

// Halaman Akses Ditolak: ditampilkan saat peran pengguna tidak berhak membuka menu tertentu.
function HalamanAksesDitolak({ onKembali }) {
  return (
    <div className="tengah">
      <div className="kartu sempit pusat">
        <div className="ikon-besar">⛔</div>
        <h2>Akses Ditolak</h2>
        <p>Maaf, halaman ini hanya dapat dibuka oleh peran yang berhak. Silakan kembali ke Beranda.</p>
        <button className="btn-utama" onClick={onKembali}>Kembali ke Beranda</button>
      </div>
    </div>
  )
}

// Kartu Pengumuman Terbaru pada Beranda dan halaman Informasi.
function KartuPengumuman({ item }) {
  return (
    <article className="kartu">
      <div className="baris">
        <span className="tag">{item.kategori}</span>
        <span className="kecil abu">{item.tanggal}</span>
      </div>
      <h3>{item.judul}</h3>
      <p>{item.ringkasan}</p>
      <p className="kecil abu">Diterbitkan oleh {item.penerbit}</p>
    </article>
  )
}

// Grafik batang sederhana pemasukan vs pengeluaran kas per bulan (tanpa library).
function GrafikKas() {
  const maks = Math.max(...KAS.pemasukan, ...KAS.pengeluaran)
  return (
    <div className="grafik" role="img" aria-label="Grafik pemasukan dan pengeluaran kas tiga bulan terakhir">
      {KAS.labelBulan.map((bulan, i) => (
        <div className="grafik-kolom" key={bulan}>
          <div className="grafik-batang">
            <div className="batang masuk" style={{ height: `${(KAS.pemasukan[i] / maks) * 100}%` }} title={`Pemasukan ${formatRupiah(KAS.pemasukan[i])}`} />
            <div className="batang keluar" style={{ height: `${(KAS.pengeluaran[i] / maks) * 100}%` }} title={`Pengeluaran ${formatRupiah(KAS.pengeluaran[i])}`} />
          </div>
          <span className="kecil">{bulan}</span>
        </div>
      ))}
    </div>
  )
}

// Menentukan sapaan berdasarkan jam saat halaman dibuka.
function sapaanWaktu() {
  const jam = new Date().getHours()
  if (jam < 11) return 'Selamat pagi'
  if (jam < 15) return 'Selamat siang'
  if (jam < 19) return 'Selamat sore'
  return 'Selamat malam'
}

// Banner sapaan Beranda: logo, sapaan, nama lingkungan, dan ringkasan singkat.
function BannerSapaan() {
  return (
    <section className="banner-sapaan">
      <img className="banner-logo" src="/logo-wargaku.svg" alt="Logo WargaKu" />
      <div>
        <h2 className="banner-judul">{sapaanWaktu()}, Warga {RINGKASAN_RT.namaLingkungan}!</h2>
        <p className="banner-teks">
          Kas lingkungan sehat, {RINGKASAN_RT.tiketAktif} tiket layanan sedang ditangani, dan iuran Desember
          sudah lunas dari {RINGKASAN_RT.kkLunasDesember} dari {RINGKASAN_RT.totalKK} KK.
        </p>
      </div>
    </section>
  )
}

// Baris statistik lingkungan: total KK, saldo kas, tiket aktif, dan iuran lunas.
function BarisStatistik({ fr }) {
  const persenLunas = Math.round((RINGKASAN_RT.kkLunasDesember / RINGKASAN_RT.totalKK) * 100)
  const statistik = [
    { ikon: '🏘️', nilai: `${RINGKASAN_RT.totalKK} KK`, label: 'Total Kepala Keluarga' },
    { ikon: '💰', nilai: formatRupiah(KAS.saldo), label: 'Saldo Kas Bersama' },
    { ikon: '🎫', nilai: `${RINGKASAN_RT.tiketAktif} tiket`, label: 'Layanan Sedang Diproses' },
    { ikon: '✅', nilai: `${persenLunas}%`, label: 'Iuran Desember Lunas' },
  ]
  return (
    <section className="baris-statistik" aria-label="Statistik lingkungan">
      {statistik.map((s) => (
        <article className="kartu-statistik" key={s.label}>
          <span className="statistik-ikon" aria-hidden="true">{s.ikon}</span>
          <strong className="statistik-nilai">{s.nilai}</strong>
          <span className="kecil abu">{s.label}</span>
        </article>
      ))}
      <TagFR kode="FR06" aktif={fr} />
    </section>
  )
}

// Kartu jalan pintas ke layar yang paling sering dibuka warga.
function AksiCepat({ setLayar, fr }) {
  const aksi = [
    { ikon: '🎫', judul: 'Ajukan Layanan', deskripsi: 'Pengaduan & permohonan surat', layar: 'layanan', kodeFR: 'FR09' },
    { ikon: '💰', judul: 'Kas & Iuran', deskripsi: 'Saldo dan status iuran Anda', layar: 'kas', kodeFR: 'FR06' },
    { ikon: '📢', judul: 'Pengumuman', deskripsi: 'Info & agenda terbaru RT', layar: 'info', kodeFR: 'FR04' },
    { ikon: '🔍', judul: 'Lacak Tiket', deskripsi: 'Pantau status pengajuan Anda', layar: 'layanan', kodeFR: 'FR12' },
  ]
  return (
    <section className="aksi-cepat" aria-label="Aksi cepat">
      {aksi.map((a) => (
        <button className="kartu-aksi" key={a.judul} onClick={() => setLayar(a.layar)}>
          <span className="aksi-ikon" aria-hidden="true">{a.ikon}</span>
          <strong>{a.judul} <TagFR kode={a.kodeFR} aktif={fr} /></strong>
          <span className="kecil abu">{a.deskripsi}</span>
        </button>
      ))}
    </section>
  )
}

// Bilah progres sederhana (tanpa library) untuk iuran dan target kas.
function BilahProgres({ persen, label }) {
  const aman = Math.min(100, Math.max(0, persen))
  return (
    <div className="bilah-progres" role="progressbar" aria-valuenow={aman} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="bilah-isi" style={{ width: `${aman}%` }} />
    </div>
  )
}

// Umpan aktivitas terakhir lingkungan di Beranda.
function UmpanAktivitas({ fr }) {
  return (
    <article className="kartu">
      <h3>🕘 Aktivitas Terakhir <TagFR kode="FR13" aktif={fr} /></h3>
      <ul className="umpan-aktivitas">
        {AKTIVITAS_TERAKHIR.map((a) => (
          <li key={a.id}>
            <span className="aktivitas-ikon" aria-hidden="true">{a.ikon}</span>
            <div>
              <p>{a.teks}</p>
              <p className="kecil abu">{a.waktu}</p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}

// Kartu agenda dengan lencana tanggal (angka hari dan bulan singkat).
function KartuAgenda({ item }) {
  return (
    <article className="kartu kartu-agenda">
      <div className="lencana-tanggal" aria-hidden="true">
        <strong>{item.hari}</strong>
        <span>{item.bulanSingkat}</span>
      </div>
      <div>
        <strong>{item.kegiatan}</strong>
        <p className="kecil abu">{item.waktu} • {item.tempat}</p>
      </div>
    </article>
  )
}

// Halaman Beranda warga: grid 2 kolom di desktop, bertumpuk di mobile.
function HalamanBeranda({ setLayar, fr }) {
  // Menghitung capaian iuran pribadi untuk bilah progres di kartu Status Iuran Saya.
  const iuranLunas = IURAN_SAYA.filter((i) => i.status === 'Lunas').length
  const persenIuranSaya = Math.round((iuranLunas / IURAN_SAYA.length) * 100)

  return (
    <>
      <BannerSapaan />
      <BarisStatistik fr={fr} />
      <AksiCepat setLayar={setLayar} fr={fr} />
      <div className="grid-beranda">
      <div className="kolom">
        <div className="baris judul-seksi">
          <h2>📢 Pengumuman Terbaru <TagFR kode="FR04" aktif={fr} /></h2>
          <button className="btn-teks" onClick={() => setLayar('info')}>Lihat semua</button>
        </div>
        {PENGUMUMAN.slice(0, 2).map((item) => (
          <KartuPengumuman key={item.id} item={item} />
        ))}
        <h2 className="judul-seksi">📅 Agenda Mendatang</h2>
        {AGENDA.map((a) => (
          <KartuAgenda key={a.id} item={a} />
        ))}
        <UmpanAktivitas fr={fr} />
      </div>
      <div className="kolom">
        <article className="kartu">
          <h3>💰 Ringkasan Kas Bersama <TagFR kode="FR06" aktif={fr} /></h3>
          <p className="saldo">{formatRupiah(KAS.saldo)}</p>
          <p className="kecil abu">Saldo kas RT 05 saat ini</p>
          <GrafikKas />
          <div className="baris kecil">
            <span><span className="titik masuk" /> Pemasukan</span>
            <span><span className="titik keluar" /> Pengeluaran</span>
          </div>
          <button className="btn-teks" onClick={() => setLayar('kas')}>Lihat detail kas</button>
        </article>
        <article className="kartu">
          <h3>🧾 Status Iuran Saya <TagFR kode="FR08" aktif={fr} /></h3>
          <div className="baris kecil">
            <span>{iuranLunas} dari {IURAN_SAYA.length} bulan lunas</span>
            <strong>{persenIuranSaya}%</strong>
          </div>
          <BilahProgres persen={persenIuranSaya} label={`Iuran saya lunas ${persenIuranSaya} persen`} />
          {IURAN_SAYA.map((i) => (
            <div className="baris" key={i.bulan}>
              <span>{i.bulan}</span>
              <Badge status={i.status} />
            </div>
          ))}
          <p className="kecil abu">Data ini hanya dapat dilihat oleh Anda.</p>
        </article>
        <button className="btn-utama lebar besar" onClick={() => setLayar('layanan')}>+ Ajukan Layanan <TagFR kode="FR09" aktif={fr} /></button>
      </div>
      </div>
    </>
  )
}

// Halaman Informasi & Agenda: daftar pengumuman dan agenda; pengurus dapat membuat dan mengarsipkan pengumuman.
function HalamanInfo({ peran, fr }) {
  const [daftar, setDaftar] = useState(PENGUMUMAN)
  const [judulBaru, setJudulBaru] = useState('')
  const [isiBaru, setIsiBaru] = useState('')
  const [pesan, setPesan] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')

  // Daftar kategori unik dari pengumuman yang ada, untuk chip penyaring.
  const kategoriTersedia = ['Semua', ...new Set(daftar.map((d) => d.kategori))]

  // Pengumuman yang tampil setelah disaring menurut kategori terpilih.
  const daftarTampil = filterKategori === 'Semua' ? daftar : daftar.filter((d) => d.kategori === filterKategori)

  // Menambahkan pengumuman baru ke daftar (khusus Pengurus RT dan Admin RT).
  function buatPengumuman(e) {
    e.preventDefault()
    if (!judulBaru.trim()) return
    setDaftar([{ id: Date.now(), kategori: 'Umum', judul: judulBaru, ringkasan: isiBaru.trim() || 'Pengumuman baru dari pengurus RT.', tanggal: '2 Desember 2026', penerbit: peran }, ...daftar])
    setJudulBaru('')
    setIsiBaru('')
    setPesan('Pengumuman berhasil disimpan.')
  }

  // Mengarsipkan pengumuman: mengeluarkannya dari daftar yang tampil.
  function arsipkan(id) {
    setDaftar(daftar.filter((d) => d.id !== id))
  }

  return (
    <div className="kolom lebar-konten">
      <h2>📢 Informasi & Agenda RT <TagFR kode="FR04" aktif={fr} /></h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      {peran !== 'Warga' && (
        <form className="kartu" onSubmit={buatPengumuman}>
          <h3>Buat Pengumuman / Agenda <TagFR kode="FR03" aktif={fr} /></h3>
          <label>
            Judul pengumuman
            <input value={judulBaru} onChange={(e) => setJudulBaru(e.target.value)} placeholder="Tulis judul pengumuman" />
          </label>
          <label>
            Isi pengumuman
            <textarea value={isiBaru} onChange={(e) => setIsiBaru(e.target.value)} rows={3} placeholder="Tulis isi pengumuman" />
          </label>
          <button className="btn-utama" type="submit">Simpan Pengumuman</button>
        </form>
      )}
      {/* Chip penyaring kategori pengumuman */}
      <div className="chip-saring" role="group" aria-label="Saring pengumuman menurut kategori">
        {kategoriTersedia.map((k) => (
          <button
            key={k}
            className={filterKategori === k ? 'chip aktif' : 'chip'}
            aria-pressed={filterKategori === k}
            onClick={() => setFilterKategori(k)}
          >
            {k}
          </button>
        ))}
      </div>
      {daftarTampil.length === 0 && (
        <article className="kartu pusat">
          <p className="abu">Belum ada pengumuman pada kategori ini.</p>
        </article>
      )}
      {daftarTampil.map((item) => (
        <div key={item.id}>
          <KartuPengumuman item={item} />
          {peran !== 'Warga' && (
            <button className="btn-teks bahaya" onClick={() => arsipkan(item.id)}>Arsipkan</button>
          )}
        </div>
      ))}
      <h3>📅 Agenda Kegiatan</h3>
      {AGENDA.map((a) => (
        <KartuAgenda key={a.id} item={a} />
      ))}
    </div>
  )
}

// Panel Kelola Iuran Warga (khusus pengurus): memperbarui status pembayaran iuran
// dan mencatat cara bayar warga (tunai atau transfer yang sudah diverifikasi).
function PanelIuranWarga({ fr }) {
  const [iuran, setIuran] = useState(IURAN_WARGA)
  const [pesan, setPesan] = useState('')

  // Mengubah status pembayaran iuran seorang warga pada daftar kelola pengurus.
  function ubahStatusIuran(id, statusBaru) {
    setIuran(iuran.map((i) => (i.id === id ? { ...i, status: statusBaru, metode: statusBaru === 'Lunas' ? i.metode : '—' } : i)))
    setPesan('Status iuran berhasil diperbarui.')
  }

  // Mencatat cara pembayaran (tunai/transfer terverifikasi) untuk iuran yang lunas.
  function ubahMetodeIuran(id, metodeBaru) {
    setIuran(iuran.map((i) => (i.id === id ? { ...i, metode: metodeBaru } : i)))
  }

  return (
    <div className="kartu tabel-bungkus">
      <h3>Kelola Iuran Warga <TagFR kode="FR07" aktif={fr} /></h3>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      <table>
        <thead>
          <tr><th>Nama Warga</th><th>Periode</th><th>Status</th><th>Cara Bayar</th></tr>
        </thead>
        <tbody>
          {iuran.map((i) => (
            <tr key={i.id}>
              <td>{i.nama}</td>
              <td>{i.bulan}</td>
              <td>
                <select value={i.status} onChange={(e) => ubahStatusIuran(i.id, e.target.value)}>
                  <option>Belum Lunas</option>
                  <option>Lunas</option>
                </select>
              </td>
              <td>
                {i.status === 'Lunas' ? (
                  <select value={i.metode === '—' ? METODE_IURAN[0] : i.metode} onChange={(e) => ubahMetodeIuran(i.id, e.target.value)}>
                    {METODE_IURAN.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                ) : (
                  '—'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="kecil abu">Daftar ini hanya tampil untuk pengurus. Warga hanya melihat status iurannya sendiri.</p>
    </div>
  )
}

// Rincian kas per kategori: bilah mini pemasukan dan pengeluaran dari daftar transaksi,
// ditambah bilah progres target penggalangan kas lingkungan.
function RincianKategori({ transaksi, fr }) {
  // Mengelompokkan total nominal transaksi menurut kategori dan jenisnya.
  const perKategori = {}
  transaksi.forEach((t) => {
    if (!perKategori[t.kategori]) perKategori[t.kategori] = { masuk: 0, keluar: 0 }
    if (t.jenis === 'Pemasukan') perKategori[t.kategori].masuk += t.nominal
    else perKategori[t.kategori].keluar += t.nominal
  })
  const barisKategori = Object.entries(perKategori)
  const maks = Math.max(...barisKategori.flatMap(([, v]) => [v.masuk, v.keluar]), 1)
  const persenTarget = Math.round((TARGET_KAS.terkumpul / TARGET_KAS.target) * 100)

  return (
    <article className="kartu">
      <h3>📊 Rincian per Kategori <TagFR kode="FR06" aktif={fr} /></h3>
      {barisKategori.map(([kategori, v]) => (
        <div className="rincian-kategori" key={kategori}>
          <div className="baris kecil">
            <strong>{kategori}</strong>
            <span>
              {v.masuk > 0 && <span className="hijau-teks">+{formatRupiah(v.masuk)}</span>}
              {v.masuk > 0 && v.keluar > 0 && <span className="abu"> • </span>}
              {v.keluar > 0 && <span className="merah-teks">−{formatRupiah(v.keluar)}</span>}
            </span>
          </div>
          {v.masuk > 0 && <div className="bilah-kategori masuk" style={{ width: `${(v.masuk / maks) * 100}%` }} />}
          {v.keluar > 0 && <div className="bilah-kategori keluar" style={{ width: `${(v.keluar / maks) * 100}%` }} />}
        </div>
      ))}
      <div className="target-kas">
        <div className="baris kecil">
          <strong>🎯 Target Kas: {TARGET_KAS.judul}</strong>
          <strong>{persenTarget}%</strong>
        </div>
        <BilahProgres persen={persenTarget} label={`Target kas tercapai ${persenTarget} persen`} />
        <p className="kecil abu">Terkumpul {formatRupiah(TARGET_KAS.terkumpul)} dari target {formatRupiah(TARGET_KAS.target)}.</p>
      </div>
    </article>
  )
}

// Halaman Kas & Iuran: rekap per periode, daftar transaksi dengan bukti dan audit log,
// serta formulir catat transaksi untuk pengurus.
function HalamanKas({ peran, fr }) {
  const [transaksi, setTransaksi] = useState(TRANSAKSI)
  const [periode, setPeriode] = useState('November 2026')
  const [ketBaru, setKetBaru] = useState('')
  const [jenisBaru, setJenisBaru] = useState('Pemasukan')
  const [kategoriBaru, setKategoriBaru] = useState('')
  const [nominalBaru, setNominalBaru] = useState('')
  const [pesan, setPesan] = useState('')

  const totalMasuk = transaksi.filter((t) => t.jenis === 'Pemasukan').reduce((s, t) => s + t.nominal, 0)
  const totalKeluar = transaksi.filter((t) => t.jenis === 'Pengeluaran').reduce((s, t) => s + t.nominal, 0)

  // Mencatat transaksi baru (pemasukan atau pengeluaran) beserta catatan audit log-nya.
  function catatTransaksi(e) {
    e.preventDefault()
    const nominal = parseInt(nominalBaru, 10)
    if (!ketBaru.trim() || !nominal) return
    setTransaksi([
      { id: Date.now(), tanggal: '2 Des 2026', keterangan: ketBaru, kategori: kategoriBaru.trim() || 'Lainnya', jenis: jenisBaru, nominal, bukti: 'bukti-baru.jpg', diubahOleh: peran, diubahPada: '2 Des 2026' },
      ...transaksi,
    ])
    setKetBaru('')
    setKategoriBaru('')
    setNominalBaru('')
    setPesan('Transaksi berhasil disimpan.')
  }

  return (
    <div className="kolom lebar-konten">
      <h2>💰 Kas & Iuran Transparan</h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      <div className="kartu">
        <TagFR kode="FR06" aktif={fr} />
        <label>
          Periode laporan
          <select value={periode} onChange={(e) => setPeriode(e.target.value)}>
            <option>Oktober 2026</option>
            <option>November 2026</option>
            <option>Desember 2026</option>
          </select>
        </label>
        <div className="baris ringkas-kas">
          <span>Pemasukan: <strong className="hijau-teks">{formatRupiah(totalMasuk)}</strong></span>
          <span>Pengeluaran: <strong className="merah-teks">{formatRupiah(totalKeluar)}</strong></span>
          <span>Saldo: <strong>{formatRupiah(KAS.saldo)}</strong></span>
        </div>
        <p className="kecil abu">Periode terpilih: {periode}</p>
      </div>
      <RincianKategori transaksi={transaksi} fr={fr} />
      {transaksi.map((t) => (
        <article className="kartu" key={t.id}>
          <div className="baris">
            <strong>{t.keterangan}</strong>
            <Badge status={t.jenis} />
          </div>
          <p className={t.jenis === 'Pemasukan' ? 'hijau-teks' : 'merah-teks'}>
            {t.jenis === 'Pemasukan' ? '+' : '−'}{formatRupiah(t.nominal)}
          </p>
          <p className="kecil abu">{t.tanggal} • Kategori: {t.kategori} • Bukti: {t.bukti} <TagFR kode="FR05" aktif={fr} /></p>
          <p className="kecil abu">Diubah oleh {t.diubahOleh} pada {t.diubahPada}</p>
        </article>
      ))}
      {peran !== 'Warga' && (
        <form className="kartu" onSubmit={catatTransaksi}>
          <h3>Catat Transaksi (Pengurus) <TagFR kode="FR05" aktif={fr} /></h3>
          <label>
            Keterangan transaksi
            <input value={ketBaru} onChange={(e) => setKetBaru(e.target.value)} placeholder="Contoh: Iuran warga" />
          </label>
          <label>
            Jenis transaksi
            <select value={jenisBaru} onChange={(e) => setJenisBaru(e.target.value)}>
              <option>Pemasukan</option>
              <option>Pengeluaran</option>
            </select>
          </label>
          <label>
            Kategori transaksi
            <input value={kategoriBaru} onChange={(e) => setKategoriBaru(e.target.value)} placeholder="Contoh: Iuran Warga / Operasional" />
          </label>
          <label>
            Nominal (Rp)
            <input type="number" value={nominalBaru} onChange={(e) => setNominalBaru(e.target.value)} placeholder="50000" />
          </label>
          <label>
            Unggah bukti transaksi (JPG/PNG)
            <input type="file" accept=".jpg,.jpeg,.png" />
          </label>
          <button className="btn-utama" type="submit">Simpan Transaksi</button>
        </form>
      )}
      {peran !== 'Warga' && <PanelIuranWarga fr={fr} />}
      <article className="kartu">
        <h3>🧾 Status Iuran Saya <TagFR kode="FR08" aktif={fr} /></h3>
        {IURAN_SAYA.map((i) => (
          <div className="baris" key={i.bulan}>
            <span>{i.bulan}</span>
            <Badge status={i.status} />
          </div>
        ))}
      </article>
    </div>
  )
}

// Langkah 2 Layanan: formulir ajukan layanan dengan validasi kolom wajib dan berkas.
function FormulirLayanan({ onTerkirim, fr }) {
  const [jenis, setJenis] = useState('Pengaduan')
  const [judul, setJudul] = useState('')
  const [keterangan, setKeterangan] = useState('')
  const [namaBerkas, setNamaBerkas] = useState('')
  const [galat, setGalat] = useState({})

  // Memeriksa berkas lampiran: hanya JPG, PNG, PDF dan maksimal 2 MB.
  function periksaBerkas(e) {
    const berkas = e.target.files[0]
    if (!berkas) return
    const formatValid = /\.(jpg|jpeg|png|pdf)$/i.test(berkas.name)
    if (!formatValid) {
      setGalat((g) => ({ ...g, berkas: 'Format berkas tidak valid. Gunakan JPG, PNG, atau PDF.' }))
      setNamaBerkas('')
      return
    }
    if (berkas.size > 2 * 1024 * 1024) {
      setGalat((g) => ({ ...g, berkas: 'Ukuran berkas melebihi 2 MB.' }))
      setNamaBerkas('')
      return
    }
    setGalat((g) => ({ ...g, berkas: undefined }))
    setNamaBerkas(berkas.name)
  }

  // Mengirim pengajuan setelah validasi lolos; judul kosong memunculkan banner merah.
  function kirim(e) {
    e.preventDefault()
    const g = {}
    if (!judul.trim()) g.judul = 'Judul pengajuan wajib diisi.'
    if (galat.berkas) g.berkas = galat.berkas
    setGalat(g)
    if (Object.keys(g).filter((k) => g[k]).length === 0) {
      onTerkirim({ jenis, judul, keterangan })
    }
  }

  const adaGalat = Object.values(galat).some(Boolean)

  return (
    <form className="kartu" onSubmit={kirim}>
      <h3>Langkah 2 — Formulir Ajukan Layanan <TagFR kode="FR09" aktif={fr} /> <TagFR kode="FR10" aktif={fr} /></h3>
      {adaGalat && <div className="banner-error">Ada kolom yang belum benar. Mohon periksa kembali isian berwarna merah.</div>}
      <label>
        Jenis Pengajuan
        <select value={jenis} onChange={(e) => setJenis(e.target.value)}>
          <option>Pengaduan</option>
          <option>Permohonan Surat</option>
          <option>Lainnya</option>
        </select>
      </label>
      <label>
        Judul Pengajuan (wajib)
        <input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Lampu jalan mati" />
        {galat.judul && <span className="error">{galat.judul}</span>}
      </label>
      <label>
        Keterangan / Lokasi (opsional)
        <textarea value={keterangan} onChange={(e) => setKeterangan(e.target.value)} rows={3} placeholder="Tulis keterangan tambahan" />
      </label>
      <label>
        Unggah Lampiran (JPG, PNG, PDF — maks. 2 MB)
        <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={periksaBerkas} />
        {namaBerkas && <span className="kecil hijau-teks">Berkas terpilih: {namaBerkas}</span>}
        {galat.berkas && <span className="error">{galat.berkas}</span>}
      </label>
      <button className="btn-utama lebar" type="submit">Kirim Pengajuan</button>
    </form>
  )
}

// Detail tiket: nomor tiket, badge status, linimasa riwayat, dan panel pengurus.
function DetailTiket({ tiket, peran, onUbahStatus, fr }) {
  const [statusBaru, setStatusBaru] = useState(tiket.status)
  const [catatan, setCatatan] = useState('')

  // Menyimpan pembaruan status dari panel pengurus ke linimasa tiket.
  function simpanStatus() {
    onUbahStatus(tiket.nomor, statusBaru, catatan || 'Status diperbarui pengurus.')
    setCatatan('')
  }

  return (
    <article className="kartu">
      <div className="baris">
        <strong>{tiket.nomor}</strong>
        <Badge status={tiket.status} />
      </div>
      <h3>{tiket.judul}</h3>
      <p className="kecil abu">{tiket.jenis} • {tiket.keterangan}</p>
      <ol className="linimasa">
        {tiket.riwayat.map((r, i) => (
          <li key={i}>
            <Badge status={r.status} />
            <div>
              <p className="kecil">{r.waktu}</p>
              <p className="kecil abu">{r.catatan}</p>
            </div>
          </li>
        ))}
      </ol>
      {peran !== 'Warga' && (
        <div className="panel-pengurus">
          <h4>Panel Pengurus — Perbarui Status <TagFR kode="FR11" aktif={fr} /></h4>
          <label>
            Status baru
            <select value={statusBaru} onChange={(e) => setStatusBaru(e.target.value)}>
              {STATUS_TIKET.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Catatan penanganan
            <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tulis catatan untuk warga" />
          </label>
          <button className="btn-utama" onClick={simpanStatus}>Simpan Status</button>
        </div>
      )}
    </article>
  )
}

// Halaman Layanan Warga: alur 3 langkah (daftar & lacak, formulir, konfirmasi & pelacakan).
function HalamanLayanan({ peran, fr }) {
  const [tiket, setTiket] = useState(TIKET_AWAL)
  const [langkah, setLangkah] = useState(1)
  const [lacak, setLacak] = useState('')
  const [hasilLacak, setHasilLacak] = useState(null)
  const [tidakDitemukan, setTidakDitemukan] = useState(false)
  const [tiketBaru, setTiketBaru] = useState(null)

  // Mencari tiket berdasarkan nomor yang diketik warga.
  function lacakTiket() {
    const ketemu = tiket.find((t) => t.nomor.toLowerCase() === lacak.trim().toLowerCase())
    setHasilLacak(ketemu || null)
    setTidakDitemukan(!ketemu)
  }

  // Membuat nomor tiket otomatis dan menyimpan pengajuan baru dengan status Diajukan.
  function terimaPengajuan({ jenis, judul, keterangan }) {
    const nomor = `WKU-2026-${String(15 + tiket.length - 3).padStart(3, '0')}`
    const baru = {
      nomor,
      jenis,
      judul,
      keterangan: keterangan || '—',
      status: 'Diajukan',
      riwayat: [{ status: 'Diajukan', waktu: '2 Des 2026', catatan: 'Pengajuan diterima sistem.' }],
    }
    setTiket([baru, ...tiket])
    setTiketBaru(baru)
    setLangkah(3)
  }

  // Memperbarui status tiket dari panel pengurus dan menambah entri linimasa.
  function ubahStatus(nomor, status, catatan) {
    setTiket(
      tiket.map((t) =>
        t.nomor === nomor
          ? { ...t, status, riwayat: [...t.riwayat, { status, waktu: '2 Des 2026', catatan }] }
          : t,
      ),
    )
  }

  const daftarTampil = hasilLacak ? [hasilLacak] : tiket

  return (
    <div className="kolom lebar-konten">
      <h2>🎫 Layanan Warga</h2>
      <div className="stepper">
        <span className={langkah === 1 ? 'aktif' : ''}>1. Daftar & Lacak</span>
        <span className={langkah === 2 ? 'aktif' : ''}>2. Formulir</span>
        <span className={langkah === 3 ? 'aktif' : ''}>3. Konfirmasi</span>
      </div>

      {langkah === 1 && (
        <>
          <div className="kartu">
            <h3>Lacak Nomor Tiket <TagFR kode="FR12" aktif={fr} /></h3>
            <div className="baris-input">
              <input value={lacak} onChange={(e) => setLacak(e.target.value)} placeholder="Contoh: WKU-2026-014" />
              <button className="btn-utama" onClick={lacakTiket}>Lacak</button>
            </div>
            {tidakDitemukan && <p className="error">Nomor tiket tidak ditemukan. Periksa kembali penulisannya.</p>}
            {hasilLacak && (
              <button className="btn-teks" onClick={() => { setHasilLacak(null); setLacak('') }}>Tampilkan semua riwayat</button>
            )}
          </div>
          <button className="btn-utama lebar besar" onClick={() => setLangkah(2)}>+ Ajukan Layanan Baru</button>
          {daftarTampil.map((t) => (
            <DetailTiket key={t.nomor} tiket={t} peran={peran} onUbahStatus={ubahStatus} fr={fr} />
          ))}
        </>
      )}

      {langkah === 2 && (
        <>
          <FormulirLayanan onTerkirim={terimaPengajuan} fr={fr} />
          <button className="btn-teks" onClick={() => setLangkah(1)}>← Kembali ke daftar</button>
        </>
      )}

      {langkah === 3 && tiketBaru && (
        <>
          <div className="banner-sukses">Data berhasil disimpan. Pengajuan Anda sudah tercatat.</div>
          <DetailTiket tiket={tiket.find((t) => t.nomor === tiketBaru.nomor) || tiketBaru} peran={peran} onUbahStatus={ubahStatus} fr={fr} />
          <button className="btn-utama lebar" onClick={() => setLangkah(1)}>Lihat Semua Pengajuan</button>
        </>
      )}
    </div>
  )
}

// Panel Admin RT: manajemen akun, pengaturan hak akses, dan pengaturan dasar lingkungan.
function HalamanAdmin({ fr }) {
  const [akun, setAkun] = useState(AKUN_AWAL)
  const [pesan, setPesan] = useState('')

  // Mengubah peran (hak akses) sebuah akun warga.
  function ubahPeran(id, peranBaru) {
    setAkun(akun.map((a) => (a.id === id ? { ...a, peran: peranBaru } : a)))
    setPesan('Hak akses berhasil diperbarui.')
  }

  return (
    <div className="kolom lebar-konten">
      <h2>⚙️ Panel Admin RT <TagFR kode="FR02" aktif={fr} /></h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      <div className="kartu tabel-bungkus">
        <h3>Manajemen Akun Warga</h3>
        <table>
          <thead>
            <tr><th>Nama</th><th>Email</th><th>Peran</th></tr>
          </thead>
          <tbody>
            {akun.map((a) => (
              <tr key={a.id}>
                <td>{a.nama}</td>
                <td>{a.email}</td>
                <td>
                  <select value={a.peran} onChange={(e) => ubahPeran(a.id, e.target.value)}>
                    <option>Warga</option>
                    <option>Pengurus RT</option>
                    <option>Admin RT</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="kartu">
        <h3>Pengaturan Lingkungan RT</h3>
        <label>
          Nama lingkungan
          <input defaultValue="RT 05 / RW 03" />
        </label>
        <label>
          Iuran bulanan per KK (Rp)
          <input type="number" defaultValue={50000} />
        </label>
        <button className="btn-utama" onClick={() => setPesan('Pengaturan lingkungan berhasil disimpan.')}>Simpan Pengaturan</button>
      </div>
    </div>
  )
}

// Kaki halaman aplikasi: merek, nama lingkungan, dan tagline WargaKu.
function KakiHalaman() {
  return (
    <footer className="kaki-halaman">
      <img className="logo-img" src="/logo-wargaku.svg" alt="Logo WargaKu" />
      <div className="kaki-teks">
        <strong>WargaKu</strong>
        <span className="kecil abu">RT 05 / RW 03 — Satu Lingkungan, Satu Keterhubungan</span>
      </div>
    </footer>
  )
}

// Komponen utama: mengatur status masuk, peran aktif, dan layar yang tampil.
export default function App() {
  const [masuk, setMasuk] = useState(false)
  const [peran, setPeran] = useState('Warga')
  const [layar, setLayar] = useState('beranda')
  const [cari, setCari] = useState('')
  const [tampilFR, setTampilFR] = useState(false)

  const menu = useMemo(
    () => [
      { id: 'beranda', label: 'Beranda', ikon: '🏠' },
      { id: 'info', label: 'Info', ikon: '📢' },
      { id: 'kas', label: 'Kas', ikon: '💰' },
      { id: 'layanan', label: 'Layanan', ikon: '🎫' },
      ...(peran === 'Admin RT' ? [{ id: 'admin', label: 'Admin', ikon: '⚙️' }] : []),
    ],
    [peran],
  )

  // Membuka menu dengan penjagaan peran: menu Admin hanya untuk Admin RT.
  function bukaMenu(id) {
    if (id === 'admin' && peran !== 'Admin RT') {
      setLayar('ditolak')
      return
    }
    setLayar(id)
  }

  if (!masuk) return <HalamanMasuk onMasuk={() => setMasuk(true)} fr={tampilFR} onUbahFR={setTampilFR} />

  return (
    <div className="app">
      <header className="topbar">
        <div className="merek">
          {/* Logo resmi WargaKu di samping wordmark header */}
          <img className="logo-img" src="/logo-wargaku.svg" alt="Logo WargaKu" />
          <span className="logo">WargaKu</span>
          <span className="kecil abu sembunyi-mobile">RT 05 / RW 03</span>
        </div>
        <input
          className="cari sembunyi-mobile"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari pengumuman, agenda, atau nomor tiket…"
        />
        <div className="baris">
          <label className="saklar-fr sembunyi-mobile" title="Tampilkan anotasi kode FR01–FR13 untuk presentasi">
            <input type="checkbox" checked={tampilFR} onChange={(e) => setTampilFR(e.target.checked)} />
            Anotasi FR
          </label>
          <span className="ikon-btn" title="Notifikasi">🔔</span>
          <select className="pilih-peran" value={peran} onChange={(e) => setPeran(e.target.value)} title="Ganti peran (mode peninjau)">
            <option>Warga</option>
            <option>Pengurus RT</option>
            <option>Admin RT</option>
          </select>
          <span className="badge biru">{peran}</span>
        </div>
      </header>

      <nav className="tab-desktop">
        {menu.map((m) => (
          <button key={m.id} className={layar === m.id ? 'tab aktif' : 'tab'} onClick={() => bukaMenu(m.id)}>
            {m.label}
          </button>
        ))}
        {peran !== 'Admin RT' && (
          <button className="tab" onClick={() => bukaMenu('admin')}>Manajemen Akun</button>
        )}
      </nav>

      <main className="konten">
        {layar === 'beranda' && <HalamanBeranda setLayar={setLayar} fr={tampilFR} />}
        {layar === 'info' && <HalamanInfo peran={peran} fr={tampilFR} />}
        {layar === 'kas' && <HalamanKas peran={peran} fr={tampilFR} />}
        {layar === 'layanan' && <HalamanLayanan peran={peran} fr={tampilFR} />}
        {layar === 'admin' && <HalamanAdmin fr={tampilFR} />}
        {layar === 'ditolak' && <HalamanAksesDitolak onKembali={() => setLayar('beranda')} />}
      </main>

      <KakiHalaman />

      <nav className="bottom-nav">
        {menu.slice(0, 4).map((m) => (
          <button key={m.id} className={layar === m.id ? 'bnav aktif' : 'bnav'} onClick={() => bukaMenu(m.id)}>
            <span>{m.ikon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
