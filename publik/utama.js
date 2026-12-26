// Layar utama: menu, lobi, pilih karakter, papan 3D (di dalam iframe), dan podium. Semua keadaan datang dari server.
import qrcode from '/vendor/qrcode.js'
import { sambung, simpanan, kunciUntuk, salinTautan, tetapMenyala, penjagaVersi } from '/sambungan.js'
import { KARAKTER, WARNA, DETIK, LANDMARK, aturKartu, aman, badan, cerita, gambar, inisial, muka, posisi, punggung, sinyal } from '/ular-tangga/data.js'
import { gambarKoin } from '/ular-tangga/koin.js'
import { MEDALI, gambarMedali, statistik } from '/medali.js'
import { musik } from '/musik.js'
import { bukaKamus } from '/kamus.js'
import { efek } from '/efek.js'
import { jam as waktu, kini } from '/jam.js'

const segarkan = penjagaVersi('/utama.js', '/utama.css', '/efek.js', '/musik.js', '/kamus.js', '/ular-tangga/data.js')
const $ = i => document.getElementById(i), layar = $('layar')
const NONTON = location.pathname.startsWith('/nonton/')   // hanya melihat, walaupun dibuka di komputer pembuat ruang
let kode = location.pathname.match(/^\/(?:layar|nonton)\/([A-Za-z]{4})$/)?.[1].toUpperCase() ?? null, kon = null, R = null
const G = { s: null, tanya: null, no: 0, buka: 0, total: 0, teks: ['', ''], catatan: [], usai: false, duel: false, kerbau: false, podium: false, menang: false, mundur: 0 }   // permainan yang sedang tampil
const V = { kunci: 'pemain', bersih: false, kode: false, catatan: false, kelompok: null, stat: false, medali: null }   // pilihan tampilan di layar ini saja: kunci kamera, Tampilan Bersih, dua panel yang bisa dilipat, kelompok tombol yang sedang terbuka, dan di layar akhir: statistik lengkap serta medali yang ditekan
let bingkai = null, siap = false, gagal = false, tunda = [], babakPutar = null

function ukur() { const s = innerHeight > innerWidth ? innerWidth / 1080 : Math.min(innerWidth / 1920, innerHeight / 1080);   // layar tegak (HP penonton) memakai susunan sendiri di utama.css
  layar.style.setProperty('--s', s); layar.style.setProperty('--lebar', innerWidth / s + 'px'); layar.style.setProperty('--tinggi', innerHeight / s + 'px') }
addEventListener('resize', () => { ukur(); tempatkanPodium() }); ukur()
const koin = Object.fromEntries(['sawah', 'tangga'].map(j => { const c = document.createElement('canvas'); c.width = c.height = 128; gambarKoin(c.getContext('2d'), 128, j); return [j, c.toDataURL()] }))
const ikon = ([j, v], s = 54) => j === 'muka' ? muka(v, R.orang[v].karakter, s) : j === 'punggung' ? punggung(38) : `<img alt="" width="${s}" height="${s}" src="${j === 'ular' ? koin.sawah : j === 'tangga' ? koin.tangga : j === 'landmark' ? `./aset/landmark/${LANDMARK[v][1]}.webp` : gambar(v)}">`

// ---------- layar ----------
let salah = '', game = 'ular'   // game yang dipilih di menu depan: menentukan preview dan ruang yang dibuat
const GAME = {
  ular: { nama: 'Ular Tangga Nusantara', ket: '2 sampai 5 pemain, mode santai dan gelut', alt: 'Papan Ular Tangga Nusantara', gambar: 'png/sampul.webp', tombol: 'Gabung', api: '/api/ruang', layar: '/layar/' },
  candi: { nama: 'Adu Candi', ket: '2 sampai 5 pemain, susun batu sampai candimu berdiri', alt: 'Arena Adu Candi dengan papan empat pemain', gambar: '/adu-candi/sampul.webp', tombol: 'Masuk ruang', api: '/api/candi', layar: '/adu-candi/layar/' },
}
const kartuGame = ([id, g]) => `<button type="button" aria-pressed="${game === id}" data-a="pilih" data-v="${id}"><b class="judul">${g.nama}</b><span class="tag${game === id ? ' emas' : ''}">${game === id ? 'Dipilih' : 'Lihat'}</span></button>`
const menu = () => `<div class="menu-kiri"><h1 class="judul" style="font-size:132px;margin:0">Game Keluarga</h1><p>Satu layar untuk semua. Setiap pemain ikut dari HP masing-masing, 2 sampai 5 pemain. Kurang orang? Tambahkan bot.</p>
  <button class="tbl emas" type="button" data-a="buat">Buat ruang main</button><button class="tbl garis" type="button" data-a="cara">Cara ikut dari HP</button><p class="salah" role="alert">${salah}</p>
  <button class="teks" type="button" data-a="lain">Tampilkan ruang yang sudah ada</button></div>
  <div class="rak"><div class="ubin" aria-live="polite"><img alt="${GAME[game].alt}" width="840" height="440" src="${GAME[game].gambar}" fetchpriority="high"><div class="teks"><h2 class="judul" style="font-size:54px;margin:0 0 8px">${GAME[game].nama}</h2><p>${GAME[game].ket}</p></div></div>
  <div class="ubin-kecil">${Object.entries(GAME).map(kartuGame).join('')}<div><h3 class="judul">Bomberman</h3><span class="tag">Segera hadir</span></div></div></div>`
const alamatGabung = () => `${location.origin}/gabung/${kode}`
let qr = ''; const gambarQR = () => { if (!qr) { const q = qrcode(0, 'M'); q.addData(alamatGabung()); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) } return qr }
const sinyalOrang = o => sinyal(o.ada ? o.sinyal : 0, o.ada ? '' : o.keluar ? 'Keluar' : 'Terputus')
const mati = () => R.tuan ? '' : ' disabled'
const salin = (jenis, teks) => `<button type="button" class="kecil" data-a="salin" data-v="${jenis}">${teks}</button>`, adaOrang = () => R.orang.some(o => !o.bot), bisaMulai = () => R.orang.length > 1 && adaOrang()
const lobi = () => `<div class="panel ruang-tv" style="left:48px;top:48px;bottom:48px;width:600px"><span class="tag">Ruang</span><h1 class="kode">${kode}</h1>
  <div style="display:flex;gap:26px;align-items:center"><div class="qr" role="img" aria-label="Kode QR untuk bergabung">${gambarQR()}</div><div class="ajak"><p>Pindai, atau masukkan kode di <b>${location.host}<wbr>/gabung</b></p>${salin('gabung', 'Salin tautan main')}${salin('nonton', 'Salin tautan nonton')}</div></div>
  <h2 class="judul" style="font-size:36px;margin:22px 0 2px">Pemain <span style="color:var(--tinta-2)">${R.orang.length} dari 5</span></h2>
  ${R.orang.map((o, i) => `<div class="baris-pemain">${inisial(i, o.nama, 60)}<b>${aman(o.nama)}</b>${i === R.ketua ? '<span class="tag emas">Ketua</span>' : ''}${!o.bot ? sinyalOrang(o) : R.tuan ? `<button type="button" class="kecil" data-a="hapusBot" data-v="${aman(o.nama)}" aria-label="Keluarkan ${aman(o.nama)}">Keluarkan</button>` : ''}</div>`).join('')}${R.orang.length < 5 ? '<div class="baris-pemain"><div class="kosong"></div><span style="color:var(--tinta-2)">Menunggu pemain</span>' + (R.tuan && R.orang.filter(o => o.bot).length < 4 ? '<button type="button" class="kecil" data-a="tambahBot">Tambah bot</button>' : '') + '</div>' : ''}</div>
  <div class="panel atur" style="left:690px;right:48px;top:48px"><h2 class="judul" style="font-size:40px;margin:0 0 6px">Ular Tangga Nusantara</h2><p style="margin:0 0 18px;font-size:24px;color:var(--tinta-2)">2 sampai 5 pemain</p>
  <div class="preview-mode">${[['santai', 'Santai: taman terang, 100 petak'], ['gelut', 'Gelut: hutan gelap, 150 petak']].map(([id, k]) => `<img alt="Papan mode ${k}" width="1665" height="417" src="png/mode-${id}.webp"${R.mode === id ? '' : ' hidden'}>`).join('')}</div>
  <h4>Mode</h4><div class="segmen">${[['santai', 'Santai', 'Main ular tangga buat seru-seruan aja', 100], ['gelut', 'Gelut', 'Baku hantam kita disini!', 150]].map(([id, n, t, p]) => `<button type="button" class="${R.mode === id ? 'aktif' : ''}" aria-pressed="${R.mode === id}" data-a="mode" data-v="${id}"${mati()}><b>${n}</b>${t} <span style="white-space:nowrap">(${p} petak)</span></button>`).join('')}</div>
  <h4>Lama satu giliran</h4><div>${DETIK[R.mode].map(d => `<button type="button" class="chip${R.detik === d ? ' aktif' : ''}" aria-pressed="${R.detik === d}" data-a="detik" data-v="${d}"${mati()}>${d} detik</button>`).join('')}</div>
  <button type="button" class="saklar" role="switch" aria-checked="${R.ikuti}" data-a="ikuti"${mati()}><i></i>Kamera mengikuti bidak</button></div>
  <div class="mulai-tv" style="position:absolute;left:690px;right:48px;bottom:48px;display:flex;align-items:center;gap:30px"><button class="tbl emas" type="button" style="width:520px" data-a="mulai"${R.tuan && bisaMulai() ? '' : ' disabled'}>Mulai Ular Tangga</button>
  <p style="margin:0;font-size:25px;color:var(--tinta-2)">${!R.tuan ? 'Kamu sedang menonton. Permainan tampil di sini setelah ketua memulai.' : !adaOrang() ? 'Perlu paling sedikit 1 orang yang ikut dari HP.' : R.orang.length < 2 ? 'Perlu satu pemain lagi. Tunggu teman, atau tambahkan bot.' : `Ketua (${aman(R.orang[R.ketua].nama)}) juga bisa mengatur dari HP. Pengaturan di sini dan di HP ketua selalu sama.`}</p></div>`
const karakter = () => { const milik = c => R.orang.findIndex(o => o.karakter === c); return `<div style="position:absolute;left:60px;top:56px"><h1 class="judul" style="font-size:84px;margin:0">Pilih karakter di HP-mu</h1><p style="margin:12px 0 0;color:var(--tinta-2)">Setiap karakter mewakili satu daerah. Satu karakter hanya untuk satu pemain.</p></div>
  <div class="grid-kar">${KARAKTER.map(([n, d], c) => { const i = milik(c); return `<div class="kar${i < 0 ? '' : ' ambil'}" style="--c:${WARNA[i]?.[0] ?? 'transparent'}"><img alt="" width="270" height="250" src="${badan(c)}"><b>${n}</b><span>${d}</span>${i < 0 ? '' : `<span class="pita">${aman(R.orang[i].nama)}</span>`}</div>` }).join('')}</div>
  <div class="panel daftar-kar" style="right:48px;top:236px;width:330px;padding:26px 28px 32px"><h2 class="judul" style="font-size:32px;margin:0 0 14px">Pemain</h2>${R.orang.map((o, i) => `<div style="display:flex;gap:14px;align-items:center;margin-top:16px">${inisial(i, o.nama, 52)}<div style="min-width:0"><b class="judul" style="font-size:28px">${aman(o.nama)}</b><br><span style="font-size:22px;color:var(--tinta-2)">${!o.ada ? 'Terputus' : o.bot && o.karakter === null ? 'Memilih terakhir' : o.karakter === null ? 'Sedang memilih' : KARAKTER[o.karakter][0]}</span></div></div>`).join('')}</div>` }

const SUB = { kocok: t => ({ enam: 'Angka 6, kocok sekali lagi', kembar: 'Angka kembar, kocok sekali lagi', kartu: 'Kocok dadu dari kartu', landmark: 'Kocok dadu bonus' })[t.alasan], misteri: () => 'Memutuskan Kartu Misteri', sasaran: () => 'Memilih sasaran', intip: () => 'Melihat kartu lawan', tahan: () => 'Memilih Kartu Tahan', landmark: () => 'Memilih bonus landmark', giliran: (t, p) => !p.petak ? 'Butuh angka 6 untuk masuk' : p.kartu ? 'Pakai kartu atau kocok dadu' : 'Kocok dadu' }
const jam = (i = null) => `<div class="waktu-tv" style="--c:${i === null ? '#F2B632' : WARNA[i][0]};--sisa:100%"><i></i><em></em></div>`
function panelAtas() {
  const t = G.tanya, terbuka = G.buka > 0 && t, duel = t && t.pemain.length > 1; if (terbuka && !duel) { const i = t.pemain[0]; return `<div class="panel giliran">${muka(i, R.orang[i].karakter, 88)}<div><b>${t.jenis === 'giliran' ? 'Giliran ' : ''}${aman(R.orang[i].nama)}</b><span>${SUB[t.jenis](t, G.s.pemain[i])}</span></div>${jam(i)}</div>` }
  return G.teks[0] ? `<div class="panel giliran"><div class="teks-saja"><b>${aman(G.teks[0])}</b>${G.teks[1] ? `<span>${aman(G.teks[1])}</span>` : ''}</div></div>` : ''
}
// Pemain terdepan di atas; yang masih di luar papan di bawah. Perpindahannya digerakkan oleh `geserPemain`.
const urut = () => R.orang.map((_, i) => i).sort((a, b) => G.s.pemain[b].petak - G.s.pemain[a].petak || a - b)
const ikonKecil = (id, teks) => `<span class="ik ${id}" role="img" aria-label="${teks}" title="${teks}">${gbr(IKON[id])}</span>`
const keadaan = p => (p.tidur ? ikonKecil('tidur', p.lewat ? `Tertidur, lewat ${p.lewat} giliran` : 'Tertidur, bangun di giliran berikutnya') : '') + (p.duaDadu ? ikonKecil('ganda', `Dua Dadu, ${p.duaDadu} giliran lagi`) : '')
const status = o => !o.ada ? ikonKecil('putus', `${o.keluar ? 'Keluar' : 'Terputus'}, dimainkan sistem`) : o.bot ? ikonKecil('robot', 'Bot') : sinyalOrang(o)
const daftar = () => `<div class="rel">${urut().map(i => { const o = R.orang[i], p = G.s.pemain[i], jalan = G.s.giliran === i; return `<div class="p${jalan ? ' jalan' : ''}" data-p="${i}">${muka(i, o.karakter, 76)}<div><b>${aman(o.nama)}</b><div class="ket"><span>${p.petak ? `Posisi ${posisi(G.s.pemain, i)}` : 'Di luar papan'}</span>${keadaan(p)}</div></div>${punggung(40).repeat(p.kartu)}${status(o)}${jalan ? '<span class="tag emas">Giliran</span>' : ''}</div>` }).join('')}</div>`
// Tampilan Bersih: wajah dan nama saja di kiri atas, kegiatan sebagai teks dengan sisa waktu di tengah atas
const tanda = (id, teks, angka = '') => `<span class="tanda ${id}" role="img" aria-label="${teks}" title="${teks}">${gbr(IKON[id])}${angka && `<em>${angka}</em>`}</span>`
const daftarBersih = () => `<div class="rel-bersih">${urut().map(i => [R.orang[i], i]).map(([o, i]) => `<div class="${G.s.giliran === i ? 'jalan' : ''}" data-p="${i}">${muka(i, o.karakter, 52)}<b>${aman(o.nama)}</b>${!o.ada ? tanda('putus', `${o.keluar ? 'Keluar' : 'Terputus'}, dimainkan sistem`) : o.bot ? tanda('robot', 'Bot') : ''}${(n => n ? tanda('kartu', `Memegang ${n} kartu`, n > 1 ? n : '') : '')(G.s.pemain[i].kartu)}</div>`).join('')}</div>`
const atasBersih = () => { const t = G.tanya, terbuka = G.buka > 0 && t; return terbuka ? `<div class="kabar-bersih"><b>${aman(R.orang[t.pemain[0]].nama)}</b><span>${SUB[t.jenis]?.(t, G.s.pemain[t.pemain[0]]) ?? ''}</span><em class="sisa-teks"></em></div>` : G.teks[0] ? `<div class="kabar-bersih"><b>${aman(G.teks[0])}</b>${G.teks[1] ? `<span>${aman(G.teks[1])}</span>` : ''}</div>` : '' }
const gbr = d => `<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, SUDUT = '<path d="M3 8V4.5A1.5 1.5 0 0 1 4.5 3H8M16 3h3.5A1.5 1.5 0 0 1 21 4.5V8M21 16v3.5a1.5 1.5 0 0 1-1.5 1.5H16M8 21H4.5A1.5 1.5 0 0 1 3 19.5V16"/>'
const TAMPILAN = [['kunci', 'pemain', 'Kunci Pemain', SUDUT + '<circle cx="12" cy="9.2" r="2.3" fill="currentColor"/><path d="M7.8 17c.3-2.6 2-4 4.2-4s3.9 1.4 4.2 4z" fill="currentColor"/>'], ['kunci', 'papan', 'Kunci Papan', '<path d="M6.500 5h11L21 19H3z"/><path d="M5.200 10h13.600M4.200 14.500h15.600M10.200 5L9 19M13.800 5L15 19"/>'], ['bersih', '', 'Tampilan Bersih', '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800" fill="currentColor"/>'], ['perbesar', '0.8', 'Perkecil', '<path d="M5 12h14"/>'], ['perbesar', '1.25', 'Perbesar', '<path d="M12 5v14M5 12h14"/>']]
const IKON = { tidur: '<path d="M4 10h8l-8 10h8M14.500 4H20l-5.500 7H20"/>', ganda: '<rect x="3" y="9.500" width="11.500" height="11.500" rx="2.500"/><path d="M9 6V5.500A2.500 2.500 0 0 1 11.500 3h7A2.500 2.500 0 0 1 21 5.500v7a2.500 2.500 0 0 1-2.500 2.500H18"/><circle cx="6.800" cy="13.300" r="1.100" fill="currentColor" stroke="none"/><circle cx="10.700" cy="17.200" r="1.100" fill="currentColor" stroke="none"/>', kartu: '<rect x="5" y="2.500" width="14" height="19" rx="2.500"/><path d="M9.700 9.500a2.300 2.300 0 1 1 3.500 2c-.8.5-1.200 1-1.200 1.900M12 16.700h.01"/>', kamus: '<path d="M12 6.500C9.800 5 6.800 4.500 3 4.500v13.500c3.800 0 6.800.5 9 2 2.200-1.500 5.200-2 9-2V4.500c-3.800 0-6.800.5-9 2zM12 6.500V20"/>', robot: '<rect x="4.500" y="8" width="15" height="11.500" rx="3"/><path d="M12 8V4.800M2 12.500v3M22 12.500v3M9.500 16h5"/><circle cx="12" cy="3.800" r="1.200" fill="currentColor"/><circle cx="9" cy="12.500" r="1" fill="currentColor"/><circle cx="15" cy="12.500" r="1" fill="currentColor"/>', putus: '<path d="M12 19h.01M8.500 15.300a5 5 0 0 1 5.500-1M5 11.700a10 10 0 0 1 5-2.700M2 8.200a15 15 0 0 1 4.500-2.900M14.500 9.200A10 10 0 0 1 19 11.700M11 4.500a15 15 0 0 1 11 3.700M3.500 3l17 18"/>', penuh: '<path d="M4 9V4h5M20 9V4h-5M20 15v5h-5M4 15v5h5"/>', kecilkan: '<path d="M9 4v5H4M15 4v5h5M15 20v-5h5M9 20v-5H4"/>', kamera: '<path d="M4.500 7.500h3L9 5h6l1.500 2.500h3A1.500 1.500 0 0 1 21 9v8.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500V9a1.500 1.500 0 0 1 1.500-1.500z"/><circle cx="12" cy="13" r="3.600" fill="currentColor"/>', keluar: '<path d="M13 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h7M10 12h10.500M16.500 8l4 4-4 4"/>', jeda: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>' }
const isiKamera = () => TAMPILAN.map(([a, v, n, d]) => { const ya = a === 'kunci' ? V.kunci === v : a === 'bersih' && V.bersih; return `<button type="button" class="${ya ? 'aktif' : ''}"${a === 'perbesar' ? '' : ` aria-pressed="${ya}"`} data-a="${a}" data-v="${v}">${gbr(d)}<span>${n}</span></button>` }).join('')
const isiMusik = () => '<button type="button" data-a="musik"></button><button type="button" data-a="efek"></button>'
const KELOMPOK = { kamera: ['Kamera', isiKamera], suara: ['Musik', isiMusik] }
const kelompok = id => { const [n] = KELOMPOK[id], buka = V.kelompok === id; return `<button type="button" class="${buka ? 'aktif' : ''}" aria-label="${n}" title="${n}" aria-expanded="${buka}" data-a="kelompok" data-v="${id}">${id === 'kamera' ? gbr(IKON.kamera) : ''}</button>` }
const layarPenuh = () => !!document.fullscreenElement
addEventListener('fullscreenchange', () => tampil())
/** Tombol pojok kanan atas. Kamera dan Musik membuka rinciannya; Jeda dan Keluar langsung bekerja. */
const pojok = (main, papan) => { const n = KELOMPOK[V.kelompok], buka = n && (V.kelompok !== 'kamera' || papan); return `<div class="alat${main ? '' : ' alat-musik'}">${R ? '<button type="button" class="nyalakan" data-a="suara" hidden>Nyalakan suara</button>' : ''}${main && siap && !waktu.beku && R.tuan ? `<button type="button" data-a="jeda" aria-label="Jeda permainan" title="Jeda permainan">${gbr(IKON.jeda)}</button>` : ''}${papan ? kelompok('kamera') : ''}${R && !main ? `<button type="button" data-a="kamus" aria-label="Kamus Game" title="Kamus Game" aria-haspopup="dialog">${gbr(IKON.kamus)}</button>` : ''}${kelompok('suara')}${document.fullscreenEnabled ? `<button type="button" data-a="penuh" aria-label="${layarPenuh() ? 'Keluar dari layar penuh' : 'Layar penuh'}" title="${layarPenuh() ? 'Keluar dari layar penuh' : 'Layar penuh'}">${gbr(IKON[layarPenuh() ? 'kecilkan' : 'penuh'])}</button>` : ''}${main ? `<button type="button" data-a="keluar" aria-label="Keluar" title="Keluar" aria-haspopup="dialog">${gbr(IKON.keluar)}</button>` : ''}${buka ? `<div class="panel rinci" role="group" aria-label="${n[0]}">${n[1]()}</div>` : ''}</div>` }
/** Diisi di tempat, tidak lewat tampil(): menggambar ulang layar saat tombol lain sedang ditekan akan menghilangkan kliknya. */
const SUARA = [['musik', musik, 'musik', '<path d="M9 18V5.500l11-2V16"/><circle cx="6.500" cy="18" r="2.500" fill="currentColor"/><circle cx="17.500" cy="16" r="2.500" fill="currentColor"/>'], ['efek', efek, 'efek suara', '<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="currentColor"/><path d="M16.500 9.200a4 4 0 0 1 0 5.600M19 6.700a7.500 7.500 0 0 1 0 10.600"/>']]
const CORET = '<path d="M3 3l18 18" stroke="var(--alas-ikon)" stroke-width="6"/><path d="M3 3l18 18"/>'
function isiSuara() {
  for (const b of layar.querySelectorAll('[data-a=suara]')) b.hidden = !(musik.tertahan || efek.tertahan)   // peramban menahan suara sampai halaman ditekan, misalnya sesudah dimuat ulang. Menekan apa saja menyalakannya.
  for (const [a, x, nama, d] of SUARA) for (const b of layar.querySelectorAll(`[data-a=${a}]`)) b.innerHTML = `${gbr(d + (x.bunyi ? '' : CORET))}<span>${x.bunyi ? 'Matikan' : 'Nyalakan'} ${nama}</span>`
  for (const b of layar.querySelectorAll('[data-v=suara]')) b.innerHTML = gbr(SUARA[0][3] + (musik.bunyi || efek.bunyi ? '' : CORET))
}
/** Angka hitungan mundur yang sedang tampil: saat permainan mulai, dan setelah jeda. */
const angka = () => Math.min(3, Math.ceil((waktu.sisa || (G.mundur ? G.mundur - kini() : 0)) / 1000))
/** Lagu mengikuti yang sedang tampil: menu sampai papan siap, lalu lagu mode, lagu duel selama duel, lagu kerbau selama Kerbau Lepas, dan lagu kemenangan sejak ada yang menang sampai podium ditutup. */
const suasana = () => waktu.beku ? null : R && (G.menang || (R.status === 'selesai' && G.usai)) ? 'menang' : !R || !siap || !(R.status === 'main' || (R.status === 'selesai' && !G.usai)) ? 'menu' : G.duel ? 'duel' : G.kerbau ? 'kerbau' : R.mode
const lipat = (id, judul, isi) => `<button type="button" class="lipat" aria-expanded="${V[id]}" data-a="lipat" data-v="${id}">${judul}${gbr('<path d="M6 15l6-6 6 6"/>')}</button>${V[id] ? isi : ''}`
const panelCatatan = () => `<div class="panel catatan-tv${V.catatan ? '' : ' tutup'}">${lipat('catatan', 'Kejadian terakhir', G.catatan.length ? G.catatan.map(c => `<div>${ikon(c.ikon)}<span>${aman(c.judul)}. ${aman(c.teks)}</span></div>`).join('') : '<div><span>Belum ada kejadian.</span></div>')}</div>`
const panelKode = () => `<div class="panel pojok-kode${V.kode ? '' : ' tutup'}">${lipat('kode', 'Kode ruang', `<div><b>${kode}</b>${salin('nonton', 'Salin tautan nonton')}</div>`)}</div>`
// selama duel hanya papan duel yang terlihat; panel lain kembali setelah hasilnya selesai
const panelMain = () => G.duel ? '' : pojok(true, true) + (V.bersih ? daftarBersih() + atasBersih() : daftar() + panelAtas() + panelCatatan() + panelKode())
// Jeda menutup papan, supaya soal duel tidak bisa dikerjakan selama waktu berhenti
const jeda = () => `<div class="tirai${G.duel ? ' rapat' : ''}">${R.jeda ? `<div class="panel jeda" role="status"><b>Permainan dijeda</b><p>${R.tuan ? 'Waktu dan papan berhenti. Ketua juga bisa melanjutkan dari HP.' : 'Menunggu ketua melanjutkan permainan.'}</p>${R.tuan ? '<p><button class="tbl emas" type="button" data-a="lanjutkan">Lanjutkan</button></p>' : ''}</div>` : hitunganTV('Permainan dilanjutkan')}</div>`
const hitunganTV = teks => `<div class="hitungan" role="status"><b>${angka()}</b><span>${teks}</span></div>`
const main = () => waktu.beku ? jeda() : utama() + (G.mundur > kini() ? hitunganTV('Butuh angka 6 untuk masuk papan') : '')
const utama = () => gagal ? '<div class="panel jeda" role="alert"><b>Papan gagal dimuat</b><p>Periksa koneksi internet. Permainan tetap tersimpan.</p><p><button class="tbl emas" type="button" data-a="muatulang">Muat ulang papan</button></p></div>' : !siap || !G.s ? '' : panelMain() + (R.orang.some(o => o.ada && !o.bot) ? '' : '<div class="panel jeda" role="status"><b>Menunggu pemain</b><p>Semua HP terputus. Permainan lanjut setelah satu HP tersambung lagi.</p></div>')
// Podium: baloknya di halaman ini, orangnya bidak 3D dari papan (lihat podium di adegan.js). Sebelum papan siap, gambarnya yang tampil.
const orangPodium = (i, n) => `<div class="orang" data-i="${i}" data-n="${n}">${G.podium ? '' : `<img alt="" width="270" height="280" src="${badan(R.orang[i].karakter)}">`}</div>`
/** Paling banyak tiga medali per pemain; urutannya sudah diacak server. */
const medali = i => { const L = (G.s.medali?.[i] ?? []).slice(0, 3); return L.length ? `<div class="medali-tv">${L.map(m => { const v = `${i}:${m}`; return `<button class="medali${V.medali === v ? ' buka' : ''}" type="button" data-a="medali" data-v="${v}" aria-label="Medali ${MEDALI[m].nama}. ${MEDALI[m].jasa(G.s.stat[i][m])}">${gambarMedali(m)}</button>` }).join('')}</div>` : '' }
/** Satu tempat untuk arti medali: di bawah judul. Medali yang ditekan berikutnya menggantikannya, dan hilang sendiri setelah 3 detik. */
const artiMedali = () => { if (!V.medali || V.stat) return ''; const [i, m] = V.medali.split(':'); return `<div class="panel arti-medali">${gambarMedali(m)}<div><b>${aman(R.orang[i].nama)}, ${MEDALI[m].nama}</b><span>${MEDALI[m].jasa(G.s.stat[i][m])}</span></div></div>` }
let tutupMedali = 0
function bukaMedali(v) { clearTimeout(tutupMedali); V.medali = v; tutupMedali = setTimeout(() => { V.medali = null; tampil() }, 3000); tampil() }
const selesai = () => { const u = G.s.urutan, P = i => G.s.pemain[i].petak ? `Petak ${G.s.pemain[i].petak}` : 'Di luar papan', sisa = u.slice(3), podium = [[1, 320], [0, 390], [2, 270]].filter(([n]) => u[n] !== undefined), tempat = n => `${orangPodium(u[n], n)}<div class="balok" style="--c:${WARNA[u[n]][0]}"><b>${n + 1}</b><span>${aman(R.orang[u[n]].nama)}</span><small>${P(u[n])}</small></div>${medali(u[n])}`; return `<div class="judul-juara"><h1 class="judul">${aman(R.orang[u[0]].nama)} sampai di petak ${G.s.pemain[u[0]].petak}</h1><p>Peringkat lainnya mengikuti petak terjauh.</p></div>
  <div class="podium${sisa.length ? ' ada-sisa' : ''}">${podium.map(([n, h]) => `<div style="--h:${h}px">${tempat(n)}</div>`).join('')}</div>
  ${sisa.length ? `<div class="sisa-tv">${sisa.map((_, k) => `<div>${tempat(k + 3)}</div>`).join('')}</div>` : ''}
  <div role="status">${artiMedali()}</div>
  ${V.stat ? `<section class="panel stat-tv" aria-label="Statistik permainan"><h2 class="judul">Statistik permainan</h2>${statistik(G.s, R.orang, R.lama)}</section>` : ''}
  <div class="lagi-tv" style="position:absolute;right:60px;bottom:60px;display:flex;flex-direction:column;gap:18px;width:380px">${G.s.stat ? `<button class="tbl garis" type="button" data-a="stat" aria-expanded="${V.stat}" style="background:var(--krem)">${V.stat ? 'Tutup statistik' : 'Statistik'}</button>` : ''}${R.tuan ? '<button class="tbl emas" type="button" data-a="lagi">Main lagi</button><button class="tbl garis" type="button" data-a="lobi" style="background:var(--krem)">Kembali ke lobi</button>' : ''}<p style="margin:0;font-size:22px;color:var(--tinta-2)">${R.tuan ? 'Ketua juga bisa memilih dari HP.' : 'Menunggu ketua memilih.'}</p></div>` }
/** Beri tahu papan di mana tiap orang berdiri, dalam piksel layar. */
function tempatkanPodium() { if (!siap || !G.usai || !G.s?.urutan) return; const L = [...layar.querySelectorAll('.orang')].sort((a, b) => a.dataset.n - b.dataset.n).map(e => { const b = e.getBoundingClientRect(); return { i: +e.dataset.i, x: b.x + b.width / 2, y: b.bottom, tinggi: b.height } }); if (L.length) P().podium(L) }

let html = null
/** Letak kartu pemain di layar, termasuk yang sedang bergeser, supaya urutan baru melanjutkan gerakannya. */
const letakPemain = () => new Map([...layar.querySelectorAll('[data-p]')].map(e => [e.dataset.p, e.getBoundingClientRect()]))
function geserPemain(lama) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const e of layar.querySelectorAll('[data-p]')) {
    const a = lama.get(e.dataset.p), b = e.getBoundingClientRect(), s = b.width / e.offsetWidth; if (!a || Math.abs(a.top - b.top) < 2 * s) continue
    const naik = a.top > b.top; e.animate([{ translate: `${(a.left - b.left) / s}px ${(a.top - b.top) / s}px`, zIndex: +naik }, { translate: '0 0', zIndex: +naik }], { duration: 650, easing: 'cubic-bezier(.3, 0, .2, 1)' })
  }
}
/** Selama tombol masih ditekan, tombolnya tidak diganti: peramban membuang klik bila tombolnya berubah di antara menekan dan melepas. */
let ditekan = null
layar.addEventListener('pointerdown', () => { ditekan = { status: R?.status } }); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => { const d = ditekan; if (d) setTimeout(() => { if (ditekan === d) { ditekan = null; tampil() } }) })   // tekanan baru menunda gambar ulang sampai tombol itu dilepas
function tampil() {
  const diPapan = R && (R.status === 'main' || (R.status === 'selesai' && !G.usai)), bagian = !R ? kode ? `<div class="panel jeda" role="status"><b>${salah || 'Menyambungkan'}</b>${salah ? '<p><button class="tbl emas" type="button" data-a="menu">Ke menu awal</button></p>' : ''}</div>` : menu() : diPapan ? main() : { lobi, karakter, selesai }[R.status]()
  const isi = bagian + (diPapan && siap && G.s && !gagal && !waktu.beku ? '' : pojok(diPapan, false)); musik.suasana(suasana()); if (ditekan && ditekan.status === R?.status) return
  layar.className = 'tv' + (diPapan ? ' di-papan' : '') + (!diPapan && R?.status === 'selesai' && G.podium ? ' pentas' : ''); if (isi === html) return; html = isi
  const f = document.activeElement?.closest?.('[data-a]'), pilih = f && `[data-a="${f.dataset.a}"]${f.dataset.v ? `[data-v="${f.dataset.v}"]` : ''}`, letak = letakPemain(); layar.innerHTML = isi; geserPemain(letak); isiSuara(); if (pilih) layar.querySelector(pilih)?.focus(); detak(); if (!diPapan && R?.status === 'selesai') tempatkanPodium()
}
function detak() { const w = layar.querySelector('.giliran .waktu-tv'), e = layar.querySelector('.sisa-teks'); if (!G.buka || !w && !e) return; const s = Math.max(0, G.buka - kini()); if (e) { e.textContent = `${Math.ceil(s / 1000)} detik`; return } w.style.setProperty('--sisa', s / G.total * 100 + '%'); w.lastElementChild.textContent = Math.ceil(s / 1000) }
setInterval(() => { if (waktu.sisa || G.mundur) { if (G.mundur && G.mundur <= kini()) G.mundur = 0; tampil() } detak() }, 100)

layar.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!e.target.closest('.alat')) tutupKelompok(); if (!b || b.disabled) return; const { a, v } = b.dataset
  if (a === 'medali') bukaMedali(v); else if (a === 'stat') { V.stat = !V.stat; tampil() }
  else if (a === 'buat') buat(b); else if (a === 'pilih') { game = v; salah = ''; tampil() } else if (a === 'cara') { $('cara-tombol').textContent = GAME[game].tombol; $('cara').showModal() } else if (a === 'lain') $('lain').showModal(); else if (a === 'menu') location.href = '/'; else if (a === 'muatulang') location.reload()
  else if (a === 'mode') kon.kirim({ t: 'atur', mode: v }); else if (a === 'detik') kon.kirim({ t: 'atur', detik: +v }); else if (a === 'salin') salinTautan(v, kode); else if (a === 'musik') musik.ganti(); else if (a === 'efek') efek.ganti(); else if (a === 'penuh') { if (layarPenuh()) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}) } else if (a === 'hapusBot') kon.kirim({ t: a, nama: v }); else if (a === 'kunci') { V.kunci = v; P().kunci(v); tampil() } else if (a === 'perbesar') P().perbesar(+v); else if (a === 'kelompok') { V.kelompok = V.kelompok === v ? null : v; tampil() } else if (a === 'keluar') tanyaKeluar(); else if (a === 'kamus') { tutupKelompok(); bukaKamus(() => layar.querySelector('[data-a=kamus]')?.focus()) } else if (a === 'bersih') { V.bersih = !V.bersih; tampil() } else if (a === 'lipat') { V[v] = !V[v]; tampil() } else if (a === 'ikuti') kon.kirim({ t: 'atur', ikuti: !R.ikuti }); else kon.kirim({ t: a })
})
/** Rincian tombol pojok tertutup bila menekan tempat lain, termasuk papannya, atau Escape. */
function tutupKelompok() { if (!V.kelompok) return; V.kelompok = null; tampil() }
addEventListener('blur', () => { if (document.activeElement === bingkai) tutupKelompok() })
addEventListener('keydown', e => { if (e.key === 'Escape' && V.stat) { V.stat = false; return tampil() } if (e.key !== 'Escape' || !V.kelompok) return; const v = V.kelompok; tutupKelompok(); layar.querySelector(`[data-v="${v}"]`)?.focus() })
function tanyaKeluar() {
  tutupKelompok(); const [judul, teks, ya, batal] = R.tuan ? ['Akhiri permainan?', 'Permainan berhenti untuk semua pemain, lalu semua kembali ke lobi. Permainan ini tidak bisa dilanjutkan lagi.', 'Akhiri permainan', 'Lanjut main'] : ['Berhenti menonton?', 'Layar ini kembali ke menu awal. Permainan tetap berjalan di layar lain.', 'Berhenti menonton', 'Lanjut menonton']
  $('keluar-judul').textContent = judul; $('keluar-teks').textContent = teks; $('keluar-ya').textContent = ya; $('keluar-batal').textContent = batal; $('keluar').showModal(); $('keluar-batal').focus()
}
$('keluar-batal').onclick = () => $('keluar').close()
$('keluar-ya').onclick = () => { $('keluar').close(); if (R?.tuan) kon.kirim({ t: 'akhiri' }); else location.href = '/' }
$('lain-batal').onclick = () => $('lain').close()
$('lain-isi').onsubmit = async e => { e.preventDefault(); const k = $('lain-kode').value.trim().toUpperCase(); try { const r = await (await fetch(GAME[game].api + '/' + k)).json(); if (r.ada) location.href = GAME[game].layar + k; else $('lain-salah').textContent = `Ruang ${k} tidak ditemukan. Periksa kodenya.` } catch { $('lain-salah').textContent = 'Server tidak bisa dihubungi. Coba lagi.' } }
addEventListener('pageshow', e => { if (e.persisted) { html = null; tampil() } })   // kembali dari halaman Adu Candi: tombol "Membuat ruang" digambar ulang
async function buat(b) {
  b.disabled = true; b.textContent = 'Membuat ruang'
  try { const r = await fetch(GAME[game].api, { method: 'POST' }), d = await r.json(); if (!r.ok) throw new Error(d.salah); if (game === 'candi') { simpanan.taruh('candi-layar:' + d.kode, d.kunci); location.href = GAME.candi.layar + d.kode; return } simpanan.taruh('layar:' + d.kode, d.kunci); kode = d.kode; history.pushState(null, '', '/layar/' + kode); masuk(); bukaTutorial() } catch (e) { salah = aman(e instanceof TypeError ? 'Server tidak bisa dihubungi. Coba lagi.' : e.message); html = null; tampil() }
}
addEventListener('popstate', () => location.reload())

// ---------- cara main, muncul sekali saat ruang baru dibuat ----------
const tutorial = $('tutorial'), geser = tutorial.querySelector('.geser'), halaman = () => Math.round(geser.scrollLeft / geser.clientWidth), AKHIR = geser.children.length - 1
function bukaTutorial() { tutorial.showModal(); geser.scrollLeft = 0; tandai() }
function tandai() {
  const n = halaman(); $('tutorial-kembali').style.visibility = n ? '' : 'hidden'; $('tutorial-lanjut').textContent = n === AKHIR ? 'Selesai' : 'Lanjut'
  const t = tutorial.querySelector('.titik'); if (t.dataset.n !== `${n}`) { t.dataset.n = n; t.innerHTML = `<span class="baca">Halaman ${n + 1} dari ${AKHIR + 1}</span>` + [...geser.children].map((_, i) => `<i${i === n ? ' class="kini"' : ''}></i>`).join('') }
}
const keHalaman = n => geser.scrollTo({ left: Math.max(0, Math.min(AKHIR, n)) * geser.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
geser.addEventListener('scroll', tandai); $('tutorial-tutup').onclick = () => tutorial.close(); $('tutorial-kembali').onclick = () => keHalaman(halaman() - 1); $('tutorial-lanjut').onclick = () => halaman() === AKHIR ? tutorial.close() : keHalaman(halaman() + 1)
tutorial.addEventListener('keydown', e => { const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (arah) { e.preventDefault(); keHalaman(halaman() + arah) } })
// Layar sentuh dan touchpad menggeser sendiri. Untuk tetikus, tarik lalu lepas.
geser.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button) return; const x = e.clientX, dari = halaman(); e.preventDefault(); geser.classList.add('ditarik'); geser.setPointerCapture(e.pointerId)
  const tarik = m => { geser.scrollLeft = dari * geser.clientWidth + x - m.clientX }, lepas = m => { geser.removeEventListener('pointermove', tarik); const d = x - m.clientX; keHalaman(dari + (Math.abs(d) > 60 ? Math.sign(d) : 0)); setTimeout(() => geser.classList.remove('ditarik'), 450) }
  geser.addEventListener('pointermove', tarik); geser.addEventListener('pointerup', lepas, { once: true })
})

// ---------- papan 3D ----------
function bukaPapan() {
  siap = gagal = false; tunda = []; V.stat = false; V.medali = null; G.usai = G.duel = G.podium = G.menang = G.kerbau = false; G.catatan = []; G.mundur = 0; V.kunci = R.ikuti ? 'pemain' : 'papan'; G.buka = 0; window.PEMAIN_PAPAN = R.orang.map(o => ({ nama: o.nama, karakter: o.karakter }))
  bingkai = document.createElement('iframe'); bingkai.title = 'Papan Ular Tangga'; bingkai.tabIndex = -1; const q = new URLSearchParams(location.search), laju = q.get('laju'); bingkai.src = `/ular-tangga/papan.html?mode=${R.mode}&papan=${R.papan}${laju ? `&laju=${laju}` : ''}`; $('papan').replaceChildren(bingkai)
  bingkai.addEventListener('load', () => { for (const j of ['pointerdown', 'keydown']) bingkai.contentWindow.addEventListener(j, () => { musik.bangun(); efek.bangun() }, true) })   // menekan papan juga menyalakan suara
}
function tutupPapan() { if (bingkai) { $('papan').replaceChildren(); bingkai = null; siap = false; G.menang = G.kerbau = false; G.s = null; G.no = 0 } }
const P = () => bingkai.contentWindow.PAPAN
const suruh = f => siap ? f() : tunda.push(f)
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data?.papan || e.source !== bingkai?.contentWindow) return; const m = e.data.papan
  if (m.muat !== undefined) kon.kirim({ t: 'muat', p: m.muat })
  if (m.gagal) { gagal = true; tampil() }
  if (m.siap) { siap = true; kon.kirim({ t: 'muat', p: 100 }); P().kunci(V.kunci); P().jeda(waktu.beku); efek.siapkan(); musik.siapkan('menang', 'duel', 'kerbau'); tunda.splice(0).forEach(f => f()); tampil(); tempatkanPodium() }   // permainan yang sudah selesai saat layar dimuat ulang
  if (m.kunci) { V.kunci = m.kunci; tampil() }
  if (m.giliran !== undefined && G.s) { G.s = { ...G.s, giliran: m.giliran }; tampil() }   // penanda pindah bersama kameranya, tidak menunggu animasi selesai
  if (m.duel !== undefined) { G.duel = m.duel; V.kelompok = null; tampil() }
  if (m.kerbau !== undefined) { G.kerbau = m.kerbau; tampil() }
  if (m.menang) { G.menang = true; tampil() }
  if (m.podium) { G.podium = true; tampil() }
  if (m.teks) { G.teks = m.teks; tampil() }
  if (m.dapat !== undefined) kon.kirim({ t: 'dapat', no: G.no, p: m.dapat })
  if (m.sorot !== undefined) kon.kirim({ t: 'sorot', no: G.no, i: m.sorot, awal: m.awal })
  if (m.bunyi) efek.mainkan(m.bunyi, m); if ('diamkan' in m) efek.diamkan(m.diamkan)
  if (m.terbuka) kon.kirim({ t: 'terbuka', no: G.no, n: m.terbuka })
  if (m.mundur) { G.mundur = kini() + 3000; kon.kirim({ t: 'mundur', no: G.no }); tampil() }
  if (m.hitung) kon.kirim({ t: 'hitung', no: G.no })
  if (m.selesai) { const b = babakPutar.get(m.selesai); if (b) { G.s = b.s; G.tanya = b.tanya; const N = R.orang.map(o => o.nama); G.catatan = [...(b.kejadian ?? []).map(k => cerita(k, N)).filter(Boolean).reverse(), ...G.catatan].slice(0, 3); for (const n of babakPutar.keys()) if (n <= m.selesai) babakPutar.delete(n) } G.tampilNo = m.selesai; if (!G.tanya && G.s?.urutan) G.usai = true; kon.kirim({ t: 'selesai', no: m.selesai }); terapkanBuka(); tampil() }
})
babakPutar = new Map()
let bukaan = null   // pertanyaan yang sudah dibuka server; berlaku setelah animasinya selesai di layar ini
function terapkanBuka() { if (!siap || !bukaan || bukaan.no !== G.tampilNo) return; G.buka = bukaan.sampai; G.total = bukaan.total; P().buka(G.tanya, bukaan.sampai - kini()); bukaan = null }

/** Papan dan efek berhenti atau berjalan lagi mengikuti jam permainan. */
function bekukan(gambarUlang = true) { efek.jeda(waktu.beku); if (siap) P().jeda(waktu.beku); if (gambarUlang) tampil() }
function pesan(m) {
  if (m.t === 'tutup') { R = null; salah = `Ruang ${kode} tidak ditemukan`; return tampil() }
  if (m.t === 'ruang') { const lama = R?.status; R = m; aturKartu(m.mode); waktu.atur(m.jeda, m.hitung, bekukan); bekukan(false); if (m.status === 'lobi' || m.status === 'karakter') tutupPapan(); if (lama !== m.status) { if (lama && (m.status === 'lobi' || m.status === 'karakter')) segarkan(); html = null; V.kelompok = null; $('keluar').close() } return tampil() }
  if (m.t === 'babak') { if (m.no === 1 || !bingkai) { bukaPapan(); G.s = null } G.no = m.no; G.buka = 0; bukaan = null; babakPutar.set(m.no, m); suruh(() => P().babak(m)); return tampil() }
  if (m.t === 'papan') {   // baru tersambung di tengah permainan
    const sama = bingkai && G.no === m.no; if (!bingkai) bukaPapan(); G.no = m.no
    if (sama) { if (m.sisa === null) { if (G.tampilNo === m.no) kon.kirim({ t: 'selesai', no: m.no }) } } else { G.s = m.s; G.tanya = m.tanya; G.buka = 0; G.tampilNo = m.no; babakPutar.clear(); if (m.sisa !== null) { bukaan = { no: m.no, sampai: kini() + m.sisa, total: (m.tanya?.detik ?? 1) * 1000 }; if (!m.tanya) G.usai = true } suruh(() => { P().pasang(m); terapkanBuka(); m.sudah.forEach(i => P().sudah(i)) }) } return tampil()
  }
  if (m.t === 'buka' && m.no === G.no) { bukaan = { no: m.no, sampai: kini() + m.sisa, total: m.total }; terapkanBuka(); return tampil() }
  if (m.t === 'sudah' && siap) P().sudah(m.p)
  if (m.t === 'meter' && siap) P().meter(m.dorong)
}
function masuk() { salah = ''; html = null; qr = ''; tampil(); kon = sambung({ kode, jenis: 'layar', kunci: (NONTON ? null : simpanan.ambil('layar:' + kode)) ?? kunciUntuk('layar-tamu'), pesan, sinyal: n => { $('putus').hidden = n > 0 } }); tetapMenyala() }
musik.saatBerubah(isiSuara); efek.saatBerubah(isiSuara); if (kode) masuk(); else tampil()
window.UJI = { G, musik, efek, waktu, pesan, get R() { return R }, papan: () => bingkai?.contentWindow.PAPAN }
