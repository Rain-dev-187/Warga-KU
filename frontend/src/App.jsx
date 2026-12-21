import { useCallback, useEffect, useMemo, useState } from 'react'
import { METODE_IURAN, STATUS_TIKET } from './data.js'
import {
  ambilToken, arsipPengumuman, buatAkun, buatPengumuman, buatTiket, catatPembayaranIuran,
  catatTransaksi, daftarAgenda, daftarAkun, daftarIuran, daftarPengumuman, daftarTiket,
  daftarTransaksi, iuranSaya, keluar, lacakTiket, masuk, profilSaya, ringkasanKas,
  ubahPeranAkun, ubahStatusTiket, unduhLampiran,
} from './lib/api.js'

// Memformat angka menjadi format mata uang Rupiah.
function formatRupiah(angka) {
  return 'Rp' + Number(angka || 0).toLocaleString('id-ID')
}

// Memformat tanggal ISO dari API menjadi tanggal bahasa Indonesia.
function formatTanggal(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Memformat waktu ISO dari API menjadi tanggal dan jam bahasa Indonesia.
function formatWaktu(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// Menentukan kelas warna badge berdasarkan status semantik.
function kelasBadge(status) {
  if (['Lunas', 'Selesai', 'Pemasukan'].includes(status)) return 'badge hijau'
  if (['Belum Lunas', 'Diproses', 'Perlu Perbaikan/Menunggu Informasi'].includes(status)) return 'badge kuning'
  if (['Ditolak'].includes(status)) return 'badge merah'
  return 'badge biru'
}

// Komponen badge status kecil yang dipakai di seluruh aplikasi.
function Badge({ status }) {
  return <span className={kelasBadge(status)}>{status}</span>
}

// Label kode kebutuhan fungsional untuk mode presentasi.
function TagFR({ kode, aktif }) {
  if (!aktif) return null
  return <span className="tag-fr">{kode}</span>
}

// Keadaan kosong yang jujur bila API belum mempunyai data untuk bagian ini.
function KeadaanKosong({ teks }) {
  return (
    <article className="kartu pusat">
      <p className="abu">{teks}</p>
    </article>
  )
}

// Halaman Masuk: formulir email dan kata sandi yang tersambung ke API login.
function HalamanMasuk({ onMasuk, fr, onUbahFR }) {
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [galat, setGalat] = useState({})
  const [mengirim, setMengirim] = useState(false)

  // Memeriksa formulir lalu meminta backend memverifikasi akun.
  async function kirim(e) {
    e.preventDefault()
    const g = {}
    if (!email.trim()) g.email = 'Email wajib diisi.'
    if (!sandi) g.sandi = 'Kata sandi wajib diisi.'
    setGalat(g)
    if (Object.keys(g).length > 0) return
    setMengirim(true)
    try {
      await onMasuk(email.trim(), sandi)
    } catch (err) {
      setGalat({ umum: err.message })
    } finally {
      setMengirim(false)
    }
  }

  return (
    <div className="tengah">
      <form className="kartu sempit" onSubmit={kirim}>
        <img className="logo-img-besar" src="/logo-wargaku.svg" alt="Logo WargaKu" />
        <div className="logo-besar">WargaKu</div>
        <p className="tagline">Satu Lingkungan, Satu Keterhubungan</p>
        <TagFR kode="FR01" aktif={fr} />
        {galat.umum && <div className="banner-error">{galat.umum}</div>}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@mail.id" autoComplete="email" />
          {galat.email && <span className="error">{galat.email}</span>}
        </label>
        <label>
          Kata Sandi
          <input type="password" value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
          {galat.sandi && <span className="error">{galat.sandi}</span>}
        </label>
        <button className="btn-utama lebar" type="submit" disabled={mengirim}>
          {mengirim ? 'Memeriksa…' : 'Masuk'}
        </button>
        <label className="saklar-fr">
          <input type="checkbox" checked={fr} onChange={(e) => onUbahFR(e.target.checked)} />
          Tampilkan anotasi FR01–FR13 (mode presentasi)
        </label>
        <p className="kecil abu">Masuk memakai akun yang dibuatkan Admin RT.</p>
      </form>
    </div>
  )
}

// Halaman Akses Ditolak untuk peran yang tidak berhak membuka menu tertentu.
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

// Kartu Pengumuman dari data API.
function KartuPengumuman({ item }) {
  return (
    <article className="kartu">
      <div className="baris">
        <span className="tag">{item.kategori || 'Umum'}</span>
        <span className="kecil abu">{formatTanggal(item.tanggal)}</span>
      </div>
      <h3>{item.judul}</h3>
      <p>{item.ringkasan}</p>
      <p className="kecil abu">Diterbitkan oleh {item.penerbit || 'Pengurus RT'}</p>
      {!item.terbit && <span className="badge kuning">Draf</span>}
    </article>
  )
}

// Grafik batang pemasukan vs pengeluaran dari transaksi API per bulan.
function GrafikKas({ transaksi }) {
  const perBulan = {}
  transaksi.forEach((t) => {
    const kunci = String(t.tanggal || '').slice(0, 7)
    if (!kunci) return
    if (!perBulan[kunci]) perBulan[kunci] = { masuk: 0, keluar: 0 }
    if (t.jenis === 'Pemasukan') perBulan[kunci].masuk += t.nominal
    else perBulan[kunci].keluar += t.nominal
  })
  const bulan = Object.entries(perBulan).sort().slice(-3)
  if (bulan.length === 0) return <p className="kecil abu">Belum ada transaksi kas tercatat.</p>
  const maks = Math.max(...bulan.flatMap(([, v]) => [v.masuk, v.keluar]), 1)
  return (
    <div className="grafik" role="img" aria-label="Grafik pemasukan dan pengeluaran kas">
      {bulan.map(([kunci, v]) => (
        <div className="grafik-kolom" key={kunci}>
          <div className="grafik-batang">
            <div className="batang masuk" style={{ height: `${(v.masuk / maks) * 100}%` }} title={`Pemasukan ${formatRupiah(v.masuk)}`} />
            <div className="batang keluar" style={{ height: `${(v.keluar / maks) * 100}%` }} title={`Pengeluaran ${formatRupiah(v.keluar)}`} />
          </div>
          <span className="kecil">{new Date(`${kunci}-01`).toLocaleDateString('id-ID', { month: 'short' })}</span>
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

// Banner sapaan Beranda dengan ringkasan data API saat ini.
function BannerSapaan({ pengguna, saldo, tiketAktif }) {
  return (
    <section className="banner-sapaan">
      <img className="banner-logo" src="/logo-wargaku.svg" alt="Logo WargaKu" />
      <div>
        <h2 className="banner-judul">{sapaanWaktu()}, {pengguna.nama}!</h2>
        <p className="banner-teks">
          Saldo kas lingkungan {formatRupiah(saldo)} dan {tiketAktif} tiket layanan sedang ditangani.
        </p>
      </div>
    </section>
  )
}

// Baris statistik dari data API: pengumuman, saldo, tiket aktif, dan iuran lunas.
function BarisStatistik({ pengumuman, saldo, tiketAktif, persenLunas, fr }) {
  const statistik = [
    { ikon: '📢', nilai: `${pengumuman} info`, label: 'Pengumuman Terbit' },
    { ikon: '💰', nilai: formatRupiah(saldo), label: 'Saldo Kas Bersama' },
    { ikon: '🎫', nilai: `${tiketAktif} tiket`, label: 'Layanan Sedang Diproses' },
    { ikon: '✅', nilai: `${persenLunas}%`, label: 'Iuran Tercatat Lunas' },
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

// Bilah progres sederhana untuk capaian iuran.
function BilahProgres({ persen, label }) {
  const aman = Math.min(100, Math.max(0, persen))
  return (
    <div className="bilah-progres" role="progressbar" aria-valuenow={aman} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="bilah-isi" style={{ width: `${aman}%` }} />
    </div>
  )
}

// Umpan aktivitas yang disusun dari riwayat tiket dan pengumuman API.
function UmpanAktivitas({ tiket, pengumuman, fr }) {
  const dariTiket = tiket.flatMap((t) =>
    (t.riwayat || []).map((r) => ({
      kunci: `${t.nomor}-${r.waktu}-${r.status}`,
      ikon: '🎫',
      teks: `Tiket ${t.nomor} (${t.judul}) berstatus ${r.status}.`,
      waktu: r.waktu,
    })),
  )
  const dariInfo = pengumuman.map((p) => ({
    kunci: `info-${p.id}`,
    ikon: '📢',
    teks: `Pengumuman diterbitkan: ${p.judul}.`,
    waktu: p.tanggal_publikasi || p.tanggal,
  }))
  const aktivitas = [...dariTiket, ...dariInfo]
    .sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))
    .slice(0, 5)
  return (
    <article className="kartu">
      <h3>🕘 Aktivitas Terakhir <TagFR kode="FR13" aktif={fr} /></h3>
      {aktivitas.length === 0 && <p className="abu">Belum ada aktivitas tercatat.</p>}
      <ul className="umpan-aktivitas">
        {aktivitas.map((a) => (
          <li key={a.kunci}>
            <span className="aktivitas-ikon" aria-hidden="true">{a.ikon}</span>
            <div>
              <p>{a.teks}</p>
              <p className="kecil abu">{formatWaktu(a.waktu)}</p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}

// Kartu agenda dari data API dengan lencana tanggal.
function KartuAgenda({ item }) {
  const rincian = [item.waktu, item.tempat].filter(Boolean).join(' • ')
  return (
    <article className="kartu kartu-agenda">
      <div className="lencana-tanggal" aria-hidden="true">
        <strong>{item.hari || '—'}</strong>
        <span>{item.bulanSingkat || ''}</span>
      </div>
      <div>
        <strong>{item.kegiatan}</strong>
        <p className="kecil abu">{formatTanggal(item.tanggal)}{rincian ? ` • ${rincian}` : ''}</p>
      </div>
    </article>
  )
}

// Kartu status iuran milik pengguna yang sedang masuk.
function KartuIuranSaya({ iuran, fr }) {
  const lunas = iuran.filter((i) => i.status === 'Lunas').length
  const persen = iuran.length ? Math.round((lunas / iuran.length) * 100) : 0
  return (
    <article className="kartu">
      <h3>🧾 Status Iuran Saya <TagFR kode="FR08" aktif={fr} /></h3>
      {iuran.length === 0 && <p className="abu">Belum ada tagihan iuran untuk akun Anda.</p>}
      {iuran.length > 0 && (
        <>
          <div className="baris kecil">
            <span>{lunas} dari {iuran.length} tagihan lunas</span>
            <strong>{persen}%</strong>
          </div>
          <BilahProgres persen={persen} label={`Iuran saya lunas ${persen} persen`} />
          {iuran.map((i) => (
            <div className="baris" key={i.id}>
              <span>{i.bulan} • {formatRupiah(i.nominal)}</span>
              <Badge status={i.status} />
            </div>
          ))}
        </>
      )}
      <p className="kecil abu">Data ini hanya dapat dilihat oleh Anda.</p>
    </article>
  )
}

// Halaman Beranda dengan pengumuman, agenda, kas, dan iuran dari API.
function HalamanBeranda({ pengguna, data, setLayar, fr }) {
  const tiketAktif = data.tiket.filter((t) => !['Selesai', 'Ditolak'].includes(t.status)).length
  const acuanIuran = pengguna.peran === 'Warga' ? data.iuranSaya : data.iuranSemua
  const persenLunas = acuanIuran.length
    ? Math.round((acuanIuran.filter((i) => i.status === 'Lunas').length / acuanIuran.length) * 100)
    : 0
  return (
    <>
      <BannerSapaan pengguna={pengguna} saldo={data.ringkasan?.saldo || 0} tiketAktif={tiketAktif} />
      <BarisStatistik pengumuman={data.pengumuman.length} saldo={data.ringkasan?.saldo || 0} tiketAktif={tiketAktif} persenLunas={persenLunas} fr={fr} />
      <AksiCepat setLayar={setLayar} fr={fr} />
      <div className="grid-beranda">
        <div className="kolom">
          <div className="baris judul-seksi">
            <h2>📢 Pengumuman Terbaru <TagFR kode="FR04" aktif={fr} /></h2>
            <button className="btn-teks" onClick={() => setLayar('info')}>Lihat semua</button>
          </div>
          {data.pengumuman.length === 0 && <KeadaanKosong teks="Belum ada pengumuman terbit." />}
          {data.pengumuman.slice(0, 2).map((item) => <KartuPengumuman key={item.id} item={item} />)}
          <h2 className="judul-seksi">📅 Agenda Mendatang</h2>
          {data.agenda.length === 0 && <KeadaanKosong teks="Belum ada agenda terjadwal." />}
          {data.agenda.map((a) => <KartuAgenda key={a.id} item={a} />)}
          <UmpanAktivitas tiket={data.tiket} pengumuman={data.pengumuman} fr={fr} />
        </div>
        <div className="kolom">
          <article className="kartu">
            <h3>💰 Ringkasan Kas Bersama <TagFR kode="FR06" aktif={fr} /></h3>
            <p className="saldo">{formatRupiah(data.ringkasan?.saldo || 0)}</p>
            <p className="kecil abu">Saldo kas lingkungan saat ini</p>
            <GrafikKas transaksi={data.transaksi} />
            <div className="baris kecil">
              <span><span className="titik masuk" /> Pemasukan</span>
              <span><span className="titik keluar" /> Pengeluaran</span>
            </div>
            <button className="btn-teks" onClick={() => setLayar('kas')}>Lihat detail kas</button>
          </article>
          <KartuIuranSaya iuran={data.iuranSaya} fr={fr} />
          <button className="btn-utama lebar besar" onClick={() => setLayar('layanan')}>+ Ajukan Layanan <TagFR kode="FR09" aktif={fr} /></button>
        </div>
      </div>
    </>
  )
}

// Halaman Informasi dan Agenda dari API; pengurus dapat membuat dan mengarsipkan.
function HalamanInfo({ peran, data, muatUlang, fr }) {
  const [judulBaru, setJudulBaru] = useState('')
  const [isiBaru, setIsiBaru] = useState('')
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')
  const kategoriTersedia = ['Semua', ...new Set(data.pengumuman.map((d) => d.kategori || 'Umum'))]
  const daftarTampil = filterKategori === 'Semua'
    ? data.pengumuman
    : data.pengumuman.filter((d) => (d.kategori || 'Umum') === filterKategori)

  // Membuat pengumuman baru lewat API sebagai pengurus atau admin.
  async function kirimPengumuman(e) {
    e.preventDefault()
    setGalat('')
    try {
      await buatPengumuman({ judul: judulBaru, isi: isiBaru })
      setJudulBaru('')
      setIsiBaru('')
      setPesan('Pengumuman berhasil diterbitkan.')
      await muatUlang()
    } catch (err) {
      setGalat(err.message)
    }
  }

  // Mengarsipkan pengumuman lewat API sebagai pengurus atau admin.
  async function arsipkan(id) {
    setGalat('')
    try {
      await arsipPengumuman(id)
      setPesan('Pengumuman berhasil diarsipkan.')
      await muatUlang()
    } catch (err) {
      setGalat(err.message)
    }
  }

  return (
    <div className="kolom lebar-konten">
      <h2>📢 Informasi & Agenda RT <TagFR kode="FR04" aktif={fr} /></h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      {galat && <div className="banner-error">{galat}</div>}
      {peran !== 'Warga' && (
        <form className="kartu" onSubmit={kirimPengumuman}>
          <h3>Buat Pengumuman <TagFR kode="FR03" aktif={fr} /></h3>
          <label>
            Judul pengumuman
            <input value={judulBaru} onChange={(e) => setJudulBaru(e.target.value)} placeholder="Tulis judul pengumuman" required />
          </label>
          <label>
            Isi pengumuman
            <textarea value={isiBaru} onChange={(e) => setIsiBaru(e.target.value)} rows={3} placeholder="Tulis isi pengumuman" required />
          </label>
          <button className="btn-utama" type="submit">Terbitkan Pengumuman</button>
        </form>
      )}
      <div className="chip-saring" role="group" aria-label="Saring pengumuman menurut kategori">
        {kategoriTersedia.map((k) => (
          <button key={k} className={filterKategori === k ? 'chip aktif' : 'chip'} aria-pressed={filterKategori === k} onClick={() => setFilterKategori(k)}>
            {k}
          </button>
        ))}
      </div>
      {daftarTampil.length === 0 && <KeadaanKosong teks="Belum ada pengumuman pada kategori ini." />}
      {daftarTampil.map((item) => (
        <div key={item.id}>
          <KartuPengumuman item={item} />
          {peran !== 'Warga' && <button className="btn-teks bahaya" onClick={() => arsipkan(item.id)}>Arsipkan</button>}
        </div>
      ))}
      <h3>📅 Agenda Kegiatan</h3>
      {data.agenda.length === 0 && <KeadaanKosong teks="Belum ada agenda terjadwal." />}
      {data.agenda.map((a) => <KartuAgenda key={a.id} item={a} />)}
    </div>
  )
}

// Panel Kelola Iuran Warga untuk pengurus: mencatat pembayaran tunai atau transfer.
function PanelIuranWarga({ iuran, muatUlang, fr }) {
  const [metode, setMetode] = useState({})
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')

  // Mencatat pembayaran sebuah tagihan lewat API.
  async function catatLunas(item) {
    setGalat('')
    try {
      await catatPembayaranIuran(item.id, metode[item.id] || METODE_IURAN[0])
      setPesan(`Pembayaran iuran ${item.nama || 'warga'} berhasil dicatat.`)
      await muatUlang()
    } catch (err) {
      setGalat(err.message)
    }
  }

  return (
    <div className="kartu tabel-bungkus">
      <h3>Kelola Iuran Warga <TagFR kode="FR07" aktif={fr} /></h3>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      {galat && <div className="banner-error">{galat}</div>}
      {iuran.length === 0 && <p className="abu">Belum ada tagihan iuran tercatat.</p>}
      {iuran.length > 0 && (
        <table>
          <thead>
            <tr><th>Nama Warga</th><th>Periode</th><th>Nominal</th><th>Status</th><th>Cara Bayar</th></tr>
          </thead>
          <tbody>
            {iuran.map((i) => (
              <tr key={i.id}>
                <td>{i.nama || '—'}</td>
                <td>{i.bulan}</td>
                <td>{formatRupiah(i.nominal)}</td>
                <td><Badge status={i.status} /></td>
                <td>
                  {i.status === 'Lunas' ? (i.metode || '—') : (
                    <span className="baris-input">
                      <select value={metode[i.id] || METODE_IURAN[0]} onChange={(e) => setMetode({ ...metode, [i.id]: e.target.value })}>
                        {METODE_IURAN.map((m) => <option key={m}>{m}</option>)}
                      </select>
                      <button className="btn-utama" onClick={() => catatLunas(i)}>Catat Lunas</button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="kecil abu">Daftar ini hanya tampil untuk pengurus. Warga hanya melihat status iurannya sendiri.</p>
    </div>
  )
}

// Rincian kas per kategori dari transaksi API.
function RincianKategori({ transaksi, fr }) {
  const perKategori = {}
  transaksi.forEach((t) => {
    if (!perKategori[t.kategori]) perKategori[t.kategori] = { masuk: 0, keluar: 0 }
    if (t.jenis === 'Pemasukan') perKategori[t.kategori].masuk += t.nominal
    else perKategori[t.kategori].keluar += t.nominal
  })
  const barisKategori = Object.entries(perKategori)
  const maks = Math.max(...barisKategori.flatMap(([, v]) => [v.masuk, v.keluar]), 1)
  return (
    <article className="kartu">
      <h3>📊 Rincian per Kategori <TagFR kode="FR06" aktif={fr} /></h3>
      {barisKategori.length === 0 && <p className="abu">Belum ada transaksi untuk dirinci.</p>}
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
    </article>
  )
}

// Halaman Kas dan Iuran dari API, termasuk pencatatan transaksi oleh pengurus.
function HalamanKas({ peran, data, muatUlang, fr }) {
  const [periode, setPeriode] = useState('semua')
  const [ketBaru, setKetBaru] = useState('')
  const [jenisBaru, setJenisBaru] = useState('Pemasukan')
  const [kategoriBaru, setKategoriBaru] = useState('')
  const [nominalBaru, setNominalBaru] = useState('')
  const [buktiBaru, setBuktiBaru] = useState(null)
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const pilihanPeriode = [...new Set(data.transaksi.map((t) => String(t.tanggal).slice(0, 7)))].sort().reverse()
  const transaksiTampil = periode === 'semua'
    ? data.transaksi
    : data.transaksi.filter((t) => String(t.tanggal).startsWith(periode))
  const totalMasuk = transaksiTampil.filter((t) => t.jenis === 'Pemasukan').reduce((s, t) => s + t.nominal, 0)
  const totalKeluar = transaksiTampil.filter((t) => t.jenis === 'Pengeluaran').reduce((s, t) => s + t.nominal, 0)

  // Mencatat transaksi baru lewat API beserta bukti opsional.
  async function kirimTransaksi(e) {
    e.preventDefault()
    setGalat('')
    try {
      await catatTransaksi({
        keterangan: ketBaru, jenis: jenisBaru, kategori: kategoriBaru,
        nominal: parseInt(nominalBaru, 10), bukti: buktiBaru,
      })
      setKetBaru('')
      setKategoriBaru('')
      setNominalBaru('')
      setBuktiBaru(null)
      setPesan('Transaksi berhasil disimpan.')
      await muatUlang()
    } catch (err) {
      setGalat(err.message)
    }
  }

  return (
    <div className="kolom lebar-konten">
      <h2>💰 Kas & Iuran Transparan</h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      {galat && <div className="banner-error">{galat}</div>}
      <div className="kartu">
        <TagFR kode="FR06" aktif={fr} />
        <label>
          Periode laporan
          <select value={periode} onChange={(e) => setPeriode(e.target.value)}>
            <option value="semua">Semua periode</option>
            {pilihanPeriode.map((p) => (
              <option key={p} value={p}>
                {new Date(`${p}-01`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
              </option>
            ))}
          </select>
        </label>
        <div className="baris ringkas-kas">
          <span>Pemasukan: <strong className="hijau-teks">{formatRupiah(totalMasuk)}</strong></span>
          <span>Pengeluaran: <strong className="merah-teks">{formatRupiah(totalKeluar)}</strong></span>
          <span>Saldo: <strong>{formatRupiah(data.ringkasan?.saldo || 0)}</strong></span>
        </div>
      </div>
      <RincianKategori transaksi={transaksiTampil} fr={fr} />
      {transaksiTampil.length === 0 && <KeadaanKosong teks="Belum ada transaksi kas pada periode ini." />}
      {transaksiTampil.map((t) => (
        <article className="kartu" key={t.id}>
          <div className="baris">
            <strong>{t.keterangan}</strong>
            <Badge status={t.jenis} />
          </div>
          <p className={t.jenis === 'Pemasukan' ? 'hijau-teks' : 'merah-teks'}>
            {t.jenis === 'Pemasukan' ? '+' : '−'}{formatRupiah(t.nominal)}
          </p>
          <p className="kecil abu">
            {formatTanggal(t.tanggal)} • Kategori: {t.kategori} •{' '}
            {t.bukti ? <a href={t.bukti} target="_blank" rel="noreferrer">Lihat bukti</a> : 'Tanpa bukti'}{' '}
            <TagFR kode="FR05" aktif={fr} />
          </p>
          <p className="kecil abu">Diubah oleh {t.diubahOleh || '—'} pada {formatWaktu(t.diubahPada)}</p>
        </article>
      ))}
      {peran !== 'Warga' && (
        <form className="kartu" onSubmit={kirimTransaksi}>
          <h3>Catat Transaksi (Pengurus) <TagFR kode="FR05" aktif={fr} /></h3>
          <label>
            Keterangan transaksi
            <input value={ketBaru} onChange={(e) => setKetBaru(e.target.value)} placeholder="Contoh: Iuran warga" required />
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
            <input value={kategoriBaru} onChange={(e) => setKategoriBaru(e.target.value)} placeholder="Contoh: Iuran Warga / Operasional" required />
          </label>
          <label>
            Nominal (Rp)
            <input type="number" min="1" value={nominalBaru} onChange={(e) => setNominalBaru(e.target.value)} placeholder="50000" required />
          </label>
          <label>
            Unggah bukti transaksi (JPG/PNG/PDF, maks. 5 MB)
            <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setBuktiBaru(e.target.files[0] || null)} />
          </label>
          <button className="btn-utama" type="submit">Simpan Transaksi</button>
        </form>
      )}
      {peran !== 'Warga' && <PanelIuranWarga iuran={data.iuranSemua} muatUlang={muatUlang} fr={fr} />}
      <KartuIuranSaya iuran={data.iuranSaya} fr={fr} />
    </div>
  )
}

// Formulir ajukan layanan yang mengirim tiket dan lampiran ke API.
function FormulirLayanan({ onTerkirim, fr }) {
  const [jenis, setJenis] = useState('Pengaduan')
  const [judul, setJudul] = useState('')
  const [keterangan, setKeterangan] = useState('')
  const [berkas, setBerkas] = useState(null)
  const [galat, setGalat] = useState({})
  const [mengirim, setMengirim] = useState(false)

  // Memeriksa berkas lampiran: hanya JPG, PNG, PDF dan maksimal 2 MB.
  function periksaBerkas(e) {
    const dipilih = e.target.files[0]
    if (!dipilih) return
    if (!/\.(jpg|jpeg|png|pdf)$/i.test(dipilih.name)) {
      setGalat((g) => ({ ...g, berkas: 'Format berkas tidak valid. Gunakan JPG, PNG, atau PDF.' }))
      setBerkas(null)
      return
    }
    if (dipilih.size > 2 * 1024 * 1024) {
      setGalat((g) => ({ ...g, berkas: 'Ukuran berkas melebihi 2 MB.' }))
      setBerkas(null)
      return
    }
    setGalat((g) => ({ ...g, berkas: undefined }))
    setBerkas(dipilih)
  }

  // Mengirim pengajuan ke API setelah validasi setempat lolos.
  async function kirim(e) {
    e.preventDefault()
    const g = {}
    if (!judul.trim()) g.judul = 'Judul pengajuan wajib diisi.'
    if (galat.berkas) g.berkas = galat.berkas
    setGalat(g)
    if (Object.values(g).some(Boolean)) return
    setMengirim(true)
    try {
      await onTerkirim({ jenis, judul, keterangan, lampiran: berkas })
    } catch (err) {
      setGalat({ umum: err.message })
    } finally {
      setMengirim(false)
    }
  }

  return (
    <form className="kartu" onSubmit={kirim}>
      <h3>Langkah 2 — Formulir Ajukan Layanan <TagFR kode="FR09" aktif={fr} /> <TagFR kode="FR10" aktif={fr} /></h3>
      {galat.umum && <div className="banner-error">{galat.umum}</div>}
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
        {berkas && <span className="kecil hijau-teks">Berkas terpilih: {berkas.name}</span>}
        {galat.berkas && <span className="error">{galat.berkas}</span>}
      </label>
      <button className="btn-utama lebar" type="submit" disabled={mengirim}>
        {mengirim ? 'Mengirim…' : 'Kirim Pengajuan'}
      </button>
    </form>
  )
}

// Detail tiket dari API: nomor, status, linimasa, lampiran, dan panel pengurus.
function DetailTiket({ tiket, peran, onUbahStatus, fr }) {
  const [statusBaru, setStatusBaru] = useState(tiket.status)
  const [catatan, setCatatan] = useState('')
  const [galat, setGalat] = useState('')

  // Menyimpan pembaruan status tiket lewat API.
  async function simpanStatus() {
    setGalat('')
    try {
      await onUbahStatus(tiket.id, statusBaru, catatan || 'Status diperbarui pengurus.')
      setCatatan('')
    } catch (err) {
      setGalat(err.message)
    }
  }

  // Mengunduh lampiran tiket privat lewat API.
  async function unduh(lampiran) {
    setGalat('')
    try {
      await unduhLampiran(lampiran)
    } catch (err) {
      setGalat(err.message)
    }
  }

  return (
    <article className="kartu">
      <div className="baris">
        <strong>{tiket.nomor}</strong>
        <Badge status={tiket.status} />
      </div>
      <h3>{tiket.judul}</h3>
      <p className="kecil abu">{tiket.jenis}{tiket.keterangan ? ` • ${tiket.keterangan}` : ''}</p>
      {galat && <div className="banner-error">{galat}</div>}
      <ol className="linimasa">
        {(tiket.riwayat || []).map((r, i) => (
          <li key={i}>
            <Badge status={r.status} />
            <div>
              <p className="kecil">{formatWaktu(r.waktu)}</p>
              <p className="kecil abu">{r.catatan}</p>
            </div>
          </li>
        ))}
      </ol>
      {(tiket.lampiran || []).length > 0 && (
        <div>
          <p className="kecil abu">Lampiran:</p>
          {tiket.lampiran.map((l) => (
            <button key={l.id} className="btn-teks" onClick={() => unduh(l)}>Unduh {l.nama}</button>
          ))}
        </div>
      )}
      {peran !== 'Warga' && (
        <div className="panel-pengurus">
          <h4>Panel Pengurus — Perbarui Status <TagFR kode="FR11" aktif={fr} /></h4>
          <label>
            Status baru
            <select value={statusBaru} onChange={(e) => setStatusBaru(e.target.value)}>
              {STATUS_TIKET.map((s) => <option key={s}>{s}</option>)}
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

// Halaman Layanan Warga dari API: daftar, lacak, formulir, dan konfirmasi.
function HalamanLayanan({ peran, data, muatUlang, fr }) {
  const [langkah, setLangkah] = useState(1)
  const [lacak, setLacak] = useState('')
  const [hasilLacak, setHasilLacak] = useState(null)
  const [galatLacak, setGalatLacak] = useState('')
  const [tiketBaru, setTiketBaru] = useState(null)

  // Melacak tiket berdasarkan nomor melalui API.
  async function lacakNomor() {
    setGalatLacak('')
    try {
      setHasilLacak(await lacakTiket(lacak.trim()))
    } catch (err) {
      setHasilLacak(null)
      setGalatLacak(err.message)
    }
  }

  // Mengirim pengajuan baru ke API dan menampilkan konfirmasi nomor tiketnya.
  async function terimaPengajuan(isian) {
    const baru = await buatTiket(isian)
    setTiketBaru(baru)
    setLangkah(3)
    await muatUlang()
  }

  // Memperbarui status tiket lewat API lalu memuat ulang daftar.
  async function ubahStatus(id, status, catatan) {
    await ubahStatusTiket(id, status, catatan)
    setHasilLacak(null)
    await muatUlang()
  }

  const daftarTampil = hasilLacak ? [hasilLacak] : data.tiket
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
              <button className="btn-utama" onClick={lacakNomor}>Lacak</button>
            </div>
            {galatLacak && <p className="error">{galatLacak}</p>}
            {hasilLacak && (
              <button className="btn-teks" onClick={() => { setHasilLacak(null); setLacak('') }}>Tampilkan semua riwayat</button>
            )}
          </div>
          {peran === 'Warga'
            ? <button className="btn-utama lebar besar" onClick={() => setLangkah(2)}>+ Ajukan Layanan Baru</button>
            : <p className="kecil abu">Pengajuan baru hanya dapat dibuat oleh akun Warga. Pengurus memperbarui status tiket di bawah ini.</p>}
          {daftarTampil.length === 0 && <KeadaanKosong teks="Belum ada tiket layanan tercatat." />}
          {daftarTampil.map((t) => (
            <DetailTiket key={t.id} tiket={t} peran={peran} onUbahStatus={ubahStatus} fr={fr} />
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
          <div className="banner-sukses">Data berhasil disimpan. Nomor tiket Anda {tiketBaru.nomor}.</div>
          <DetailTiket tiket={data.tiket.find((t) => t.id === tiketBaru.id) || tiketBaru} peran={peran} onUbahStatus={ubahStatus} fr={fr} />
          <button className="btn-utama lebar" onClick={() => setLangkah(1)}>Lihat Semua Pengajuan</button>
        </>
      )}
    </div>
  )
}

// Panel Admin RT dari API: daftar akun, ubah peran, dan buat akun baru.
function HalamanAdmin({ data, muatUlang, fr }) {
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [peranBaru, setPeranBaru] = useState('Warga')

  // Mengubah peran sebuah akun lewat API.
  async function ubahPeran(id, peran) {
    setGalat('')
    try {
      await ubahPeranAkun(id, peran)
      setPesan('Hak akses berhasil diperbarui.')
      await muatUlang()
    } catch (err) {
      setGalat(err.message)
    }
  }

  // Membuat akun baru lewat API sebagai admin.
  async function kirimAkun(e) {
    e.preventDefault()
    setGalat('')
    try {
      await buatAkun({ nama, email, password: sandi, peran: peranBaru })
      setNama('')
      setEmail('')
      setSandi('')
      setPesan('Akun baru berhasil dibuat.')
      await muatUlang()
    } catch (err) {
      setGalat(err.message)
    }
  }

  return (
    <div className="kolom lebar-konten">
      <h2>⚙️ Panel Admin RT <TagFR kode="FR02" aktif={fr} /></h2>
      {pesan && <div className="banner-sukses">{pesan}</div>}
      {galat && <div className="banner-error">{galat}</div>}
      <div className="kartu tabel-bungkus">
        <h3>Manajemen Akun Warga</h3>
        {data.akun.length === 0 && <p className="abu">Belum ada akun tercatat.</p>}
        {data.akun.length > 0 && (
          <table>
            <thead>
              <tr><th>Nama</th><th>Email</th><th>Peran</th></tr>
            </thead>
            <tbody>
              {data.akun.map((a) => (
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
        )}
      </div>
      <form className="kartu" onSubmit={kirimAkun}>
        <h3>Buat Akun Baru</h3>
        <label>
          Nama lengkap
          <input value={nama} onChange={(e) => setNama(e.target.value)} required />
        </label>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Kata sandi awal
          <input type="password" value={sandi} onChange={(e) => setSandi(e.target.value)} required />
        </label>
        <label>
          Peran
          <select value={peranBaru} onChange={(e) => setPeranBaru(e.target.value)}>
            <option>Warga</option>
            <option>Pengurus RT</option>
            <option>Admin RT</option>
          </select>
        </label>
        <button className="btn-utama" type="submit">Buat Akun</button>
      </form>
      <KeadaanKosong teks="Pengaturan lingkungan belum tersedia di API backend." />
    </div>
  )
}

// Kaki halaman aplikasi WargaKu.
function KakiHalaman() {
  return (
    <footer className="kaki-halaman">
      <img className="logo-img" src="/logo-wargaku.svg" alt="Logo WargaKu" />
      <div className="kaki-teks">
        <strong>WargaKu</strong>
        <span className="kecil abu">Satu Lingkungan, Satu Keterhubungan</span>
      </div>
    </footer>
  )
}

// Data awal kosong sebelum API menjawab.
const DATA_KOSONG = {
  pengumuman: [], agenda: [], ringkasan: null, transaksi: [],
  iuranSaya: [], iuranSemua: [], tiket: [], akun: [],
}

// Komponen utama: sesi login, pemuatan data API, peran, dan layar yang tampil.
export default function App() {
  const [pengguna, setPengguna] = useState(null)
  const [memeriksaSesi, setMemeriksaSesi] = useState(Boolean(ambilToken()))
  const [data, setData] = useState(DATA_KOSONG)
  const [galatMuat, setGalatMuat] = useState('')
  const [layar, setLayar] = useState('beranda')
  const [tampilFR, setTampilFR] = useState(false)
  const peran = pengguna?.peran || 'Warga'

  // Memuat seluruh data yang boleh dilihat peran pengguna dari API.
  const muatSemua = useCallback(async (user) => {
    const tugas = [
      ['pengumuman', daftarPengumuman()],
      ['agenda', daftarAgenda()],
      ['ringkasan', ringkasanKas()],
      ['transaksi', daftarTransaksi()],
      ['iuranSaya', iuranSaya()],
      ['tiket', daftarTiket()],
    ]
    if (user.peran !== 'Warga') tugas.push(['iuranSemua', daftarIuran()])
    if (user.peran === 'Admin RT') tugas.push(['akun', daftarAkun()])
    const hasil = await Promise.allSettled(tugas.map(([, janji]) => janji))
    const baru = { ...DATA_KOSONG }
    const gagal = []
    hasil.forEach((h, i) => {
      if (h.status === 'fulfilled') baru[tugas[i][0]] = h.value
      else gagal.push(h.reason.message)
    })
    setData(baru)
    setGalatMuat(gagal[0] || '')
  }, [])

  // Memuat ulang data untuk pengguna yang sedang masuk.
  const muatUlang = useCallback(async () => {
    if (pengguna) await muatSemua(pengguna)
  }, [pengguna, muatSemua])

  // Memulihkan sesi dari token tersimpan saat aplikasi dibuka.
  useEffect(() => {
    if (!ambilToken()) return
    profilSaya()
      .then(async (user) => {
        setPengguna(user)
        await muatSemua(user)
      })
      .catch(() => setPengguna(null))
      .finally(() => setMemeriksaSesi(false))
  }, [muatSemua])

  // Masuk lewat API lalu memuat data sesuai peran akun.
  async function tanganiMasuk(email, sandi) {
    const user = await masuk(email, sandi)
    setPengguna(user)
    setLayar('beranda')
    await muatSemua(user)
  }

  // Keluar lewat API dan membersihkan data tampilan.
  async function tanganiKeluar() {
    await keluar().catch(() => {})
    setPengguna(null)
    setData(DATA_KOSONG)
    setLayar('beranda')
  }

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

  if (memeriksaSesi) {
    return (
      <div className="tengah">
        <div className="kartu sempit pusat"><p>Memuat sesi WargaKu…</p></div>
      </div>
    )
  }
  if (!pengguna) return <HalamanMasuk onMasuk={tanganiMasuk} fr={tampilFR} onUbahFR={setTampilFR} />

  return (
    <div className="app">
      <header className="topbar">
        <div className="merek">
          <img className="logo-img" src="/logo-wargaku.svg" alt="Logo WargaKu" />
          <span className="logo">WargaKu</span>
        </div>
        <div className="baris">
          <label className="saklar-fr sembunyi-mobile" title="Tampilkan anotasi kode FR01–FR13 untuk presentasi">
            <input type="checkbox" checked={tampilFR} onChange={(e) => setTampilFR(e.target.checked)} />
            Anotasi FR
          </label>
          <span className="kecil sembunyi-mobile">{pengguna.nama}</span>
          <span className="badge biru">{peran}</span>
          <button className="btn-teks" onClick={tanganiKeluar}>Keluar</button>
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
        {galatMuat && (
          <div className="banner-error">
            Sebagian data gagal dimuat: {galatMuat}{' '}
            <button className="btn-teks" onClick={muatUlang}>Coba lagi</button>
          </div>
        )}
        {layar === 'beranda' && <HalamanBeranda pengguna={pengguna} data={data} setLayar={setLayar} fr={tampilFR} />}
        {layar === 'info' && <HalamanInfo peran={peran} data={data} muatUlang={muatUlang} fr={tampilFR} />}
        {layar === 'kas' && <HalamanKas peran={peran} data={data} muatUlang={muatUlang} fr={tampilFR} />}
        {layar === 'layanan' && <HalamanLayanan peran={peran} data={data} muatUlang={muatUlang} fr={tampilFR} />}
        {layar === 'admin' && <HalamanAdmin data={data} muatUlang={muatUlang} fr={tampilFR} />}
        {layar === 'ditolak' && <HalamanAksesDitolak onKembali={() => setLayar('beranda')} />}
      </main>

      <KakiHalaman />

      <nav className="bottom-nav">
        {menu.map((m) => (
          <button key={m.id} className={layar === m.id ? 'bnav aktif' : 'bnav'} onClick={() => bukaMenu(m.id)}>
            <span>{m.ikon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
