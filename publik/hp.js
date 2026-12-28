// HP pemain: gabung, pilih karakter, lalu menjawab pertanyaan server. Isi kartu hanya tampil di sini.
// Angka dadu, waktu, dan hasil selalu dari server; halaman ini hanya menampilkan dan mengirim pilihan.
import { sambung as sambungRuang, simpanan, kunciUntuk, salinTautan, tetapMenyala, penjagaVersi, GAME_PINDAH, pindahHp, namaPindahan } from '/sambungan.js'
import { KARAKTER, WARNA, DETIK, aturKartu, LANDMARK, GAME, NAMA_DUEL, aman, badan, belumSiap, berkilau, cerita, gambar, inisial, kartu, KARTU, kartuHTML, muka, mukaKartu, posisi, punggung, sinyal } from '/ular-tangga/data.js'
import { gambarKoin, gambarUlar } from '/ular-tangga/koin.js'
import { benda } from '/ular-tangga/duel.js'
import { jam as waktu, kini, nanti } from '/jam.js'
import { MEDALI, gambarMedali } from '/medali.js'

const segarkan = penjagaVersi('/hp.js', '/hp.css', '/ular-tangga/data.js', '/ular-tangga/layar.css', '/ular-tangga/kartu.css')
const $ = i => document.getElementById(i), isi = $('isi'), diam = matchMedia('(prefers-reduced-motion: reduce)').matches, TANPA_SENTUH = !matchMedia('(pointer: coarse)').matches
const getar = p => { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p) }
let kode = location.pathname.match(/^\/gabung\/([A-Za-z]{4})\/?$/)?.[1].toUpperCase() ?? null, kon = null, R = null, K = null
let salah = '', ketikan = simpanan.ambil('nama') ?? '', pilihKar = null, persen = 0, tersambung = false
let bergerak = false      // papan sedang memutar kejadian
let sesi = (() => { try { const s = JSON.parse(simpanan.ambil('sesi')); return s && Date.now() - s.waktu < 6 * 3600_000 ? s : null } catch { return null } })()   // ruang, posisi, dan kartu terakhir di HP ini
let keluar = !!(kode && sesi?.kode === kode && sesi.keluar), sinkron = null, putusSejak = 0   // sinkron: { tahap: 0 sampai 2, isi }
let sorotan = null   // kartu yang sedang dipakai di papan: { k, hasil, baru }
let duel = null, ronde = [], dapat = null, lokal = null, mulaiDuel = 0, mundur = 0   // lokal: pilihan di HP ini yang belum dikirim
const orang = i => R.orang[i], nama = i => aman(orang(i).nama), aku = () => R.aku, saya = () => K.s.pemain[aku()], giliranku = () => K?.tanya?.pemain.includes(aku()) && K.sampai && !K.jawabku

function ukur() {
  const penuh = innerWidth <= 480 || (innerHeight <= 480 && !TANPA_SENTUH), s = penuh ? Math.min(innerWidth / 336, innerHeight / 700) : Math.min(1.25, (innerHeight - 24) / 760); document.body.classList.toggle('penuh', penuh)
  const g = document.documentElement.style; g.setProperty('--s', s); g.setProperty('--l', innerWidth / s + 'px'); g.setProperty('--t', innerHeight / s + 'px'); D.K?.ukur()
}

// ---------- potongan ----------
const koin = Object.fromEntries(['sawah', 'tangga'].map(j => { const c = document.createElement('canvas'); c.width = c.height = 96; gambarKoin(c.getContext('2d'), 96, j); return [j, c.toDataURL()] }))
const ikon = ([j, v]) => j === 'muka' ? muka(v, orang(v).karakter, 42) : `<img alt="" width="42" height="42" src="${j === 'ular' ? koin.sawah : j === 'tangga' ? koin.tangga : j === 'punggung' ? gambar('punggung') : j === 'landmark' ? `./aset/landmark/${LANDMARK[v][1]}.webp` : gambar(v)}">`
const tangan = Object.fromEntries(['kertas', 'gunting', 'batu'].map(id => { const c = document.createElement('canvas'); c.width = c.height = 168; benda(c.getContext('2d'), id, 84, 84, 1.12); return [id, c.toDataURL()] }))
const kepala = (status, i = aku()) => { const o = orang(i), w = giliranku(), n = K && R.status === 'main' ? posisi(K.s.pemain, i) : 0; return `<div class="kepala-hp">${o.karakter === null ? inisial(i, o.nama, 52) : muka(i, o.karakter, 52)}<div><div class="nama-hp"><b>${aman(o.nama)}</b>${n ? `<span class="tag emas">Posisi ${n}</span>` : ''}</div><span>${status}</span></div>${w ? `<div class="waktu-hp" role="timer" style="--c:${WARNA[i][0]};--sisa:100%"><i></i><em></em></div>` : ''}</div>` }
const kartuBesar = (id, kecil, putar) => `<div class="mini-kartu${kecil ? ' kecil' : ''}">${kartuHTML(kartu(id), { putar })}</div>`
// Semua gambar, peta, dan dadu diambil di latar belakang sejak pemain masuk lobi, urut dari yang pertama dipakai. Papan dipilih server saat mulai, jadi semua petanya diambil.
const gambarSiap = [], dataPeta = {}, muatGambar = src => new Promise((ya, tidak) => { const i = new Image(); i.onload = () => { gambarSiap.push(i); ya() }; i.onerror = tidak; i.src = src })   // gambarnya disimpan supaya peramban tidak mengambilnya lagi
const ambilPeta = k => dataPeta[k] ??= fetch(`./data/papan/${k}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json() }).catch(e => { delete dataPeta[k]; throw e })
const antrean = [...KARAKTER.flatMap((_, c) => ['wajah-', 'kecil-'].map(j => gambar(j + c))), () => D.muat().then(m => { if (!m) throw new Error('dadu') }), ...['santai', 'gelut'].flatMap(m => [1, 2, 3, 4].map(n => () => ambilPeta(`${m}-${n}`))), gambar('punggung'), ...KARTU.flatMap(c => [mukaKartu(c.id), mukaKartu(c.id, true), gambar(c.id)]), ...LANDMARK.map(l => `./aset/landmark/${l[1]}.webp`), ...KARAKTER.map((_, c) => badan(c))]
let asetSiap = false, sedangMuat = false
async function muatAset() {
  if (sedangMuat || asetSiap) return; sedangMuat = true; const gagal = []
  const jalur = async () => { for (let a; (a = antrean.shift());) try { await (typeof a === 'string' ? muatGambar(a) : a()) } catch { gagal.push(a) } }
  await Promise.all([jalur(), jalur(), jalur(), jalur()]); sedangMuat = false; antrean.push(...gagal); if (gagal.length) return void setTimeout(muatAset, 3000)
  asetSiap = true; kabariSiap()
}
/** Koneksi baru belum tahu HP ini sudah siap, jadi dikabarkan lagi sampai server mencatatnya. */
const kabariSiap = () => { if (asetSiap && R && aku() >= 0 && !orang(aku()).siap) kon.kirim({ t: 'siap' }) }
const duaKartu = (ids, ket) => `<div class="dua-kartu">${ids.map((id, k) => `<div><div>${kartuHTML(kartu(id), { kecil: true })}</div>${ket?.[k] ?? ''}</div>`).join('')}</div>`
const tombol = (t, a, kelas = 'utama', atr = '') => `<button class="tombol ${kelas}" type="button" data-a="${a}" ${atr}>${t}</button>`
const deret = () => `<div class="deret-inisial">${R.orang.map((o, i) => inisial(i, o.nama, 36)).join('')}${R.orang.length < 5 ? '<div class="kosong"></div>' : ''}</div>`
const gambarLandmark = k => `<img alt="" width="200" height="200" style="object-fit:contain" src="./aset/landmark/${LANDMARK[k][1]}.webp">`
const barisKartu = id => { const c = kartu(id); return `<div class="baris-kartu${berkilau(c) ? ' super' : ''}"><img alt="" width="56" height="56" class="${c.k}-latar" src="${gambar(id)}"><div><b>${c.nama}</b>${c.efek}</div></div>` }

// peta mini: ular dan tangga gelut baru tampil setelah ditemukan, sama dengan papan
let peta = { kunci: '', data: null }
const PASTEL = ['#C6E6F4', '#F8D3BE', '#ECE6D6', '#D6EDBD', '#E3DCCF', '#C5E5BB', '#FAE2B0', '#C9DFF2', '#E0ECC2', '#CDEADD']
async function muatPeta() { const k = `${R.mode}-${R.papan}`; if (peta.kunci === k) return; peta = { kunci: k, data: null }; try { const d = await ambilPeta(k); if (peta.kunci === k) { peta.data = d; gambarPeta() } } catch { peta.kunci = '' } }
function gambarPeta() {
  const cv = isi.querySelector('canvas.peta'); if (!cv || !K) return; if (!peta.data || peta.kunci !== `${R.mode}-${R.papan}`) { muatPeta(); return }   // tiap permainan memakai papan lain
  const d = peta.data, C = R.mode === 'gelut' ? 15 : 10, u = 60, g = cv.getContext('2d'), X = x => x * u, Y = y => 600 - y * u, pusat = n => { const r = Math.floor((n - 1) / C), c = (n - 1) % C; return [(r % 2 ? C - 1 - c : c) + 0.5, r + 0.5] }, tampak = n => R.mode === 'santai' || K.s.terbuka.includes(n)
  g.clearRect(0, 0, cv.width, 600); for (let n = 1; n <= C * 10; n++) { const [x, y] = pusat(n); g.fillStyle = PASTEL[Math.floor((n - 1) / C)]; g.beginPath(); g.roundRect(X(x - 0.47), Y(y + 0.47), u * 0.94, u * 0.94, 8); g.fill(); g.fillStyle = '#5E4B3B'; g.font = '800 16px Nunito'; g.fillText(n, X(x - 0.4), Y(y + 0.2)) }
  g.lineCap = 'round'; const titik = (n, w, garis) => { const [x, y] = pusat(n); g.fillStyle = w; g.strokeStyle = garis; g.lineWidth = 3; g.beginPath(); g.arc(X(x), Y(y - 0.12), 12, 0, 7); g.fill(); g.stroke() }
  for (const t of d.tangga) { if (!tampak(t.bawah)) { titik(t.bawah, '#E9C463', '#8A6224'); continue } const [a, b] = [t.dari, t.ke], v = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...v), nx = -v[1] / L * 0.13, ny = v[0] / L * 0.13; g.strokeStyle = '#B98A2C'; g.lineWidth = 6; for (const s of [1, -1]) { g.beginPath(); g.moveTo(X(a[0] + nx * s), Y(a[1] + ny * s)); g.lineTo(X(b[0] + nx * s), Y(b[1] + ny * s)); g.stroke() } g.lineWidth = 4; for (let k = 0.15; k < 1; k += 0.2) { g.beginPath(); g.moveTo(X(a[0] + v[0] * k + nx), Y(a[1] + v[1] * k + ny)); g.lineTo(X(a[0] + v[0] * k - nx), Y(a[1] + v[1] * k - ny)); g.stroke() } }
  for (const s of d.ular) { const [garis, w] = s.warna === 'oranye' ? ['#7A4A1C', '#E39A43'] : ['#2F5E24', '#5BAF4C']; if (!tampak(s.kepala)) { titik(s.kepala, w, garis); continue } gambarUlar(g, s.titik_xyh_r.map(([x, y]) => [X(x), Y(y)]), s.warna === 'oranye' ? 'sanca' : 'sawah') }
  for (const k of d.kotak_tanya) if (!K.s.kotakHilang.includes(k.petak)) { const [x, y] = pusat(k.petak); g.fillStyle = '#F2B632'; g.beginPath(); g.roundRect(X(x + 0.1), Y(y + 0.42), u * 0.32, u * 0.32, 5); g.fill(); g.fillStyle = '#3A2405'; g.font = '800 16px Nunito'; g.fillText('?', X(x + 0.2), Y(y + 0.17)) }
  const terisi = {}; K.s.pemain.map((p, i) => [p.petak, i]).filter(([n]) => n).sort((a, b) => (a[1] === aku()) - (b[1] === aku())).forEach(([n, i]) => { const [x, y] = pusat(n), k = (terisi[n] = (terisi[n] ?? 0) + 1) - 1; avatar(g, X(x - 0.1 + k * 0.2), Y(y - 0.08), i === aku() ? 23 : 19, i) })
}
/** Avatar pemain di peta: kepala dan bahu di dalam lingkaran, dengan warna pemainnya. */
function avatar(g, x, y, r, i) {
  const w = WARNA[i][0], muda = [1, 3, 5].map(a => Math.round(255 - (255 - parseInt(w.slice(a, a + 2), 16)) * 0.24)); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = `rgb(${muda})`; g.fill(); g.save(); g.clip()
  g.fillStyle = w; g.beginPath(); g.arc(x, y - r * 0.2, r * 0.36, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + r * 0.98, r * 0.68, r * 0.66, 0, 0, 7); g.fill(); g.restore()
  g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = i === aku() ? 6 : 3; g.strokeStyle = i === aku() ? '#3A2A1E' : w; g.stroke(); g.restore()
}
const petaHTML = () => `<canvas class="peta${R.mode === 'gelut' ? ' lebar' : ''}" width="${R.mode === 'gelut' ? 900 : 600}" height="600" role="img" aria-label="Peta papan: ${R.orang.map((o, i) => `${aman(o.nama)} ${K.s.pemain[i].petak ? 'di petak ' + K.s.pemain[i].petak : 'di luar papan'}`).join(', ')}" data-peta="${K.no}"></canvas>`

// ---------- keluar, putus, dan kembali ----------
function simpanSesi(x = {}) { if (!kode || !R || aku() < 0) return; sesi = { ...(sesi?.kode === kode && sesi.main === R.main ? sesi : {}), kode, nama: orang(aku()).nama, karakter: orang(aku()).karakter, main: R.main, mode: R.mode, waktu: Date.now(), keluar, ...(K && R.main ? { no: K.no, petak: saya().petak, kartu: K.kartu } : {}), ...x }; simpanan.taruh('sesi', JSON.stringify(sesi)) }
function hapusSesi() { sesi = null; simpanan.taruh('sesi', 'null') }
const kartuSesi = () => `<div class="sasaran" style="border-color:var(--garis)">${sesi.karakter == null ? '' : `<div class="muka" style="--c:var(--garis-tinta)"><img alt="" width="46" height="46" src="${gambar('wajah-' + sesi.karakter)}"></div>`}<div><b>${aman(sesi.nama)}</b><span>Ruang ${sesi.kode}${sesi.main && sesi.no ? `. ${sesi.petak ? `Petak ${sesi.petak}` : 'Di luar papan'}${sesi.kartu?.length ? `, kartu ${sesi.kartu.map(id => kartu(id).nama).join(' dan ')}` : ''}` : ''}</span></div></div>`
const sudahKeluar = () => `<div class="tengah"><h1>Kamu sedang keluar</h1><p>Sistem memainkan bidakmu. Posisi dan kartumu tersimpan di HP ini, jadi kamu bisa kembali kapan saja selama permainan berjalan.</p>${sesi ? `<div style="width:100%">${kartuSesi()}</div>` : ''}</div>${tombol('Kembali bermain', 'kembali', 'emas')}`
const menyambung = () => `<div class="tengah"><h1>Menyambungkan</h1><p>${sesi?.kode === kode && sesi.main ? 'Mengambil lagi permainanmu.' : `Ruang ${kode}`}</p>${sesi?.kode === kode ? `<div style="width:100%">${kartuSesi()}</div>` : ''}</div>`
const menyamakan = () => `<div class="tengah"><h1>Menyamakan permainan</h1><div class="bilah-hp" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${sinkron.tahap}" aria-label="Sinkron"><i style="width:${[34, 67, 100][sinkron.tahap - 1]}%"></i></div><ol class="langkah">${['Tersambung ke ruang', 'Mengambil kejadian yang terlewat', 'Siap bermain lagi'].map((t, i) => `<li class="${i < sinkron.tahap ? 'ya' : ''}"><span aria-hidden="true">${i < sinkron.tahap ? '✓' : ''}</span>${t}</li>`).join('')}</ol></div>`
const mengenaiku = k => k.p === aku() || k.q === aku() || k.kena?.some(x => x.p === aku()) || k.tidur?.includes(aku()) || (k.j === 'rontok' && k.kena.includes(aku()))
function selamaPergi() {
  const m = sinkron.isi, N = R.orang.map(o => o.nama), L = m.kejadian.map(k => [k, cerita(k, N)]).filter(x => x[1]), ku = L.filter(([k]) => mengenaiku(k)), P = (ku.length ? ku : L).slice(-5).map(x => x[1])
  return `${kepala('Kamu kembali')}<h1>Selama kamu pergi</h1><p style="margin-bottom:12px">${m.sistem ? `Sistem memutuskan ${m.sistem} kali untukmu.` : 'Giliranmu tidak ada yang terlewat.'} ${saya().petak ? `Kamu sekarang di petak ${saya().petak}` : 'Kamu masih di luar papan'}${K.kartu.length ? ` dan memegang ${K.kartu.map(id => kartu(id).nama).join(' dan ')}` : ''}.</p><div class="gulir">${P.map(c => `<div class="pita-hp" style="margin-top:8px">${ikon(c.ikon)}<div><b>${aman(c.judul)}</b>${aman(c.teks)}</div></div>`).join('')}</div><div class="dorong" style="padding-top:12px">${tombol('Lanjut bermain', 'lanjut', 'emas')}</div>`
}
/** Setiap kali tersambung lagi di permainan yang sama: ambil dulu yang terlewat, baru tampilkan giliran. */
function mulaiSinkron() { if (R.status !== 'main' || aku() < 0 || sesi?.main !== R.main || !sesi.no) return; const no = sesi.no; sinkron = { tahap: 1, mulai: performance.now() }; kon.kirim({ t: 'sinkron', main: R.main, no }); setTimeout(() => { if (sinkron?.tahap === 1) { sinkron = null; tampil() } }, 4000) }
function terimaSusul(m) {
  if (!sinkron) return; sinkron.tahap = 2; sinkron.isi = m; tampil(); setTimeout(() => { if (!sinkron) return; sinkron.tahap = 3; tampil() }, 500)
  setTimeout(() => { if (!sinkron) return; const ada = m.kejadian.some(k => cerita(k, R.orang.map(o => o.nama))); sinkron = ada && K && !giliranku() ? { ringkas: true, isi: m } : null; if (!sinkron && m.sistem) sela(`Sistem memutuskan ${m.sistem} kali untukmu selama kamu pergi.`); tampil(); setTimeout(() => { if (sinkron?.isi === m) { sinkron = null; tampil() } }, 12000) }, 1000)
}
let selaan = ''; function sela(t) { selaan = t; setTimeout(() => { if (selaan === t) selaan = ''; detak() }, 5000); detak() }

// ---------- sebelum main ----------
/** Keluar dari lobi: kursi dikosongkan, lalu halaman isi kode supaya bisa memindai atau mengetik ruang lain. */
function keluarRuang() { kon.kirim({ t: 'keluar' }); kon.tutup(); hapusSesi(); kode = null; R = K = null; salah = ''; $('sinyal').innerHTML = ''; history.replaceState(null, '', '/gabung'); tampil() }
const layarKode = () => `${sesi ? `<h1>Lanjutkan permainan</h1>${kartuSesi()}<div style="margin-top:10px">${tombol(sesi.main ? 'Kembali bermain' : 'Kembali ke ruang', 'sesi', 'emas')}</div>` : ''}<h1>Gabung ruang${sesi ? ' lain' : ''}</h1><p>Pindai kode QR di layar utama, atau ketik kodenya di sini.</p><form data-f="kode" style="display:contents"><label class="label" for="kode">Kode ruang, 4 huruf</label><input class="isian" id="kode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" required><p class="salah" role="alert">${salah}</p><button class="tombol emas dorong">Lanjut</button></form>`
const gabung = () => `<h1>Gabung ruang ${kode}</h1><p>Kode sudah cocok. Tinggal isi namamu.</p><form data-f="nama" style="display:contents"><label class="label" for="nama">Namamu</label><input class="isian" id="nama" maxlength="12" autocomplete="nickname" required value="${aman(ketikan)}"><p style="margin-top:8px;font-size:13px">Paling panjang 12 huruf. Nama ini tampil di layar utama.</p><p class="salah" role="alert">${salah}</p>${R.orang.length ? `<span class="label">Sudah bergabung</span>${deret()}` : ''}<button class="tombol emas dorong">Gabung</button></form>`
const terlambat = () => `<div class="tengah"><h1>Permainan sudah dimulai</h1><p>Tunggu sampai permainan ini selesai dan ketua kembali ke lobi. Halaman ini berubah sendiri.</p></div>`
const akuKetua = () => R.ketua === aku()
const tautan = () => `<div class="berdua">${tombol('Salin tautan main', 'salin', 'kedua kecil-hp', 'data-v="gabung"')}${tombol('Salin tautan nonton', 'salin', 'kedua kecil-hp', 'data-v="nonton"')}</div>`
const bot = () => R.orang.filter(o => o.bot), aturBot = () => `<div class="atur-bot"><span class="label">Lawan bot</span><button type="button" class="chip-hp" data-a="hapusBot" aria-label="Kurangi bot"${bot().length ? '' : ' disabled'}>&minus;</button><b aria-live="polite">${bot().length}</b><button type="button" class="chip-hp" data-a="tambahBot" aria-label="Tambah bot"${R.orang.length < 5 ? '' : ' disabled'}>+</button></div>`
const lobiKetua = () => `<div style="display:flex;align-items:center;justify-content:space-between"><h1 class="judul" style="font-size:28px;margin:0">Ruang ${kode}</h1><span class="tag emas" style="font-size:13px;padding:5px 9px 6px">Kamu ketua</span></div>${deret()}${tautan()}${aturBot()}
  <span class="label">Game</span><div class="pilihan aktif"><i class="bulat"></i><b>Ular Tangga Nusantara</b></div>${Object.entries(GAME_PINDAH).filter(([id]) => id !== 'ular').map(([id, x]) => `<button type="button" class="pilihan" style="width:100%;margin-top:6px" data-a="game" data-v="${id}"><i class="bulat"></i><b>${x.nama}</b></button>`).join('')}<p style="margin-top:8px;font-size:14px">Ganti game: layar dan semua HP ikut pindah, kodenya tetap.</p>
  <span class="label">Mode</span><div class="segmen-hp">${[['santai', 'Santai'], ['gelut', 'Gelut']].map(([id, n]) => `<button type="button" class="${R.mode === id ? 'aktif' : ''}" aria-pressed="${R.mode === id}" data-a="mode" data-v="${id}">${n}</button>`).join('')}</div><p style="margin-top:8px;font-size:14px">${R.mode === 'gelut' ? 'Baku hantam kita disini! (150\u00a0petak)' : 'Main ular tangga buat seru-seruan aja (100\u00a0petak)'}</p>
  <span class="label">Lama satu giliran</span><div style="display:flex;gap:6px">${DETIK[R.mode].map(d => `<button type="button" class="chip-hp${R.detik === d ? ' aktif' : ''}" style="margin:0;flex:1;padding:0;justify-content:center;white-space:nowrap" aria-pressed="${R.detik === d}" data-a="detik" data-v="${d}">${d} dtk</button>`).join('')}</div>
  <div class="dorong">${R.orang.length < 2 ? '<p style="text-align:center;margin-bottom:10px">Tunggu teman, atau tambahkan bot.</p>' : `<p class="kabar-siap" role="status">${belumSiap(R.orang) ? `HP ${belumSiap(R.orang)} masih memuat gambar. Kamu tetap bisa mulai.` : 'Semua HP siap.'}</p>`}${tombol('Mulai Ular Tangga', 'mulai', 'emas', R.orang.length < 2 ? 'disabled' : '')}${tombol('Keluar dari ruang', 'keluar', 'teks')}</div>`
const tunggu = () => `${kepala('Pemain ' + (aku() + 1))}<div class="tengah"><h1>Menunggu ketua memulai</h1><p>${nama(R.ketua)} sedang memilih game dan mode. Pilihannya tampil di layar utama.</p><p class="kabar-siap" role="status">${orang(aku()).siap ? 'HP-mu siap.' : 'HP-mu sedang memuat gambar.'}</p></div><div style="display:flex;justify-content:center;margin-bottom:12px">${deret()}</div>${tautan()}${tombol('Keluar dari ruang', 'keluar', 'teks')}`
const karakter = () => {
  const milik = c => R.orang.findIndex(o => o.karakter === c), ku = orang(aku()).karakter; if (pilihKar === null || (milik(pilihKar) >= 0 && milik(pilihKar) !== aku())) pilihKar = ku ?? KARAKTER.findIndex((_, c) => milik(c) < 0)
  const sudah = ku === pilihKar, sisa = R.orang.filter(o => o.karakter === null && !o.bot).length
  return `${kepala(ku === null ? 'Pilih satu karakter' : 'Karakter: ' + KARAKTER[ku][0])}<div class="grid-hp">${KARAKTER.map(([n], c) => { const i = milik(c), lain = i >= 0 && i !== aku(); return `<button type="button" class="${c === pilihKar ? 'aktif' : lain ? 'dipakai' : ''}" aria-pressed="${c === pilihKar}" data-a="lihat" data-v="${c}"${lain ? ' disabled' : ''}><img alt="" width="72" height="72" src="${gambar('wajah-' + c)}"><b>${n}</b>${lain ? `<span class="oleh" style="--c:${WARNA[i][0]}">${nama(i)}</span>` : ''}</button>` }).join('')}</div>
  <p style="margin-top:12px;text-align:center"><b class="judul" style="font-size:18px;color:var(--tinta)">${KARAKTER[pilihKar][0]}</b>, ${KARAKTER[pilihKar][1]}</p>${sudah ? `<p class="dorong" style="text-align:center;margin-bottom:10px">Menunggu ${sisa} pemain lain. Kamu masih boleh ganti.</p>` : ''}${tombol(sudah ? 'Sudah dipilih' : 'Pilih ' + KARAKTER[pilihKar][0], 'karakter', 'emas' + (sudah ? '' : ' dorong'), sudah ? 'disabled' : '')}`
}
/** Selama belum masuk papan. Tampil sejak papan terlihat di layar utama, sebelum keadaan pertama dari server tiba. */
const antre = () => `${kepala(K ? 'Menunggu di luar papan' : 'Lihat layar utama')}<h1>Urutan giliran</h1><div class="gulir">${R.orang.map((o, i) => { const jalan = K?.s.giliran === i, n = K?.s.pemain[i].petak; return `<div class="sasaran"${jalan ? ' style="border-color:var(--emas);background:#FFF"' : ''}>${muka(i, o.karakter, 46)}<div><b>${i + 1}. ${nama(i)}</b><span>${n ? `Petak ${n}` : 'Di luar papan'}${jalan ? ', sedang giliran' : ''}</span></div></div>` }).join('')}</div><p class="dorong tengahkan">Butuh angka 6 untuk masuk. Setelah tiga kali gagal, kamu masuk otomatis. Di luar papan kamu tidak bisa diserang.</p>`
const memuat = () => `${kepala('Bersiap di luar papan')}<div class="tengah"><img alt="" width="230" height="260" style="object-fit:contain" src="${badan(orang(aku()).karakter ?? 0)}"><h1 class="judul" style="font-size:28px">Menyiapkan papan</h1><div class="bilah-hp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persen}" aria-label="Kemajuan"><i style="width:${persen}%"></i></div><p>${persen}%</p></div>`

// ---------- giliranku ----------
const pakaiSiapa = (id, boleh, batal) => {
  const T = K.s.pemain.flatMap((p, i) => i === aku() ? [] : id === 'rebut' && p.kartu > 1 && boleh.includes(i) ? Array.from({ length: p.kartu }, (_, m) => [i, m]) : [[i, undefined]]), v = ([i, m]) => m === undefined ? `${i}` : `${i}.${m}`
  if (!T.some(t => boleh.includes(t[0]) && v(t) === lokal.sasaran)) lokal.sasaran = v(T.find(t => boleh.includes(t[0]))); const q = +lokal.sasaran.split('.')[0]
  return `<h1>${id === 'rebut' ? 'Rebut kartu siapa?' : id === 'intip' ? 'Intip kartu siapa?' : id === 'teleport' ? 'Bertukar tempat dengan siapa?' : `${kartu(id).nama} untuk siapa?`}</h1><p style="margin-bottom:12px">${id === 'rebut' ? 'Isi kartunya baru terlihat setelah direbut.' : id === 'intip' ? 'Kartunya langsung tampil di HP-mu setelah dipilih.' : id === 'teleport' ? 'Pilih satu pemain di papan.' : 'Punggung kartu berarti pemain itu memegang kartu dan mungkin bisa menahan.'}</p><div class="gulir">${T.map(t => { const [i, m] = t, p = K.s.pemain[i], ya = boleh.includes(i); return `<button type="button" class="sasaran${ya && v(t) === lokal.sasaran ? ' aktif' : ''}" aria-pressed="${ya && v(t) === lokal.sasaran}" data-a="sasaran" data-v="${v(t)}"${ya ? '' : ' disabled'}>${muka(i, orang(i).karakter, 46)}<div><b>${nama(i)}</b><span>${!p.petak ? id === 'teleport' || id === 'intip' ? 'Di luar papan' : 'Di luar papan, aman dari serangan' : (id === 'rebut' || id === 'intip') && !p.kartu ? 'Tidak memegang kartu' : m === undefined ? `Petak ${p.petak}` : `Kartu ${m ? 'kanan' : 'kiri'}`}</span></div>${p.kartu ? punggung(24).repeat(m === undefined ? p.kartu : 1) : ''}</button>` }).join('')}</div>
  <div class="dorong" style="padding-top:12px">${tombol(id === 'rebut' ? `Rebut kartu ${nama(q)}` : id === 'intip' ? `Intip kartu ${nama(q)}` : id === 'teleport' ? `Tukar dengan ${nama(q)}` : `Pakai ke ${nama(q)}`, 'serang', 'utama', ['teleport', 'intip'].includes(id) ? '' : 'style="--kt:var(--serang-tua)"')}${batal ? tombol('Batal', 'batal', 'kedua') : ''}</div>`
}
const JAWAB = {
  giliran(t) {
    if (lokal.kartu !== undefined) { const k = t.kartu[lokal.kartu]; return kepala('Giliranmu') + pakaiSiapa(k.id, k.sasaran, true) }
    const B = t.kartu.filter(k => k.bisa); return `${kepala('Giliranmu')}${t.kartu.length > 1 ? `<h1 class="tengahkan">Pakai satu kartu?</h1><div class="tengah">${duaKartu(t.kartu.map(k => k.id))}` : `<div class="tengah atas-rapat" style="justify-content:center">${kartuBesar(t.kartu[0].id)}`}<span class="rahasia">Kartu ini hanya terlihat di HP-mu.</span></div>${B.map(k => tombol(`Pakai ${kartu(k.id).nama}`, 'kartu', 'kedua', `data-v="${t.kartu.indexOf(k)}"`)).join('')}${tombol('Kocok dadu', 'dadu')}`
  },
  misteri(t) {   // tangan penuh: satu kartu dibuang dulu, lalu kartu barunya ditanyakan lagi. Kartu yang tidak boleh dipakai sekarang hanya bisa disimpan atau dibuang
    const L = K.kartu, baru = !K.kejadian.some(k => k.j === 'buang' && k.lama && k.p === aku())
    return `${kepala('Kartu Misteri')}<h1 class="tengahkan">${t.penuh ? 'Kartumu penuh, buang satu dulu' : t.bisa ? 'Pakai atau simpan?' : 'Simpan atau buang?'}</h1><div class="tengah atas-rapat">${kartuBesar(t.kartu, true, baru)}</div>${t.bisa && !t.penuh ? tombol('Pakai sekarang', 'pakai') : ''}${t.penuh ? `<div class="berdua">${L.map((id, i) => `<button class="tombol kedua tukar" type="button" data-a="ganti" data-v="${i}"><img alt="" width="34" height="34" src="${gambar(id)}"><span>Buang <b>${kartu(id).nama}</b></span></button>`).join('')}</div>${tombol('Buang kartu baru', 'buang', 'emas')}` : t.bisa ? tombol('Simpan', 'simpan', 'kedua') : tombol('Simpan kartu', 'simpan') + tombol('Buang kartu', 'buang', 'emas')}`
  },
  intip: () => lawanKartu(`<div class="dorong" style="padding-top:12px">${tombol('Selesai', 'selesai')}</div>`),
  sasaran: t => kepala('Kartu Misteri') + pakaiSiapa(t.kartu, t.sasaran, false),
  tahan(t) { const X = nama(t.dari), c = kartu(t.kartu); return `${kepala('Kamu diserang')}<div class="tengah rapat"><div class="serangan"><img alt="" width="54" height="54" src="${gambar(t.kartu)}"><div><b>${X} memakai ${c.nama} kepadamu</b><span>${{ tersandung: 'Kamu akan mundur 1 sampai 10 petak.', ketiduran: 'Kamu akan kehilangan satu giliran.', pulang: 'Kamu akan kembali ke petak 1.', rebut: 'Satu kartumu akan diambil.' }[t.kartu] ?? ''}</span></div></div><h1>Tahan dengan kartu mana?</h1>${duaKartu(['payung', 'cermin'], ['Serangan gagal', `Serangan berbalik ke ${X}`])}</div><p class="tengahkan" style="margin-bottom:12px">Bila waktu habis, kartu dipilih acak.</p>${tombol('Pakai Payung', 'tahan', 'utama', 'data-v="payung" style="--kt:var(--tahan-tua)"')}${tombol('Pakai Cermin', 'tahan', 'utama', 'data-v="cermin" style="--kt:var(--tahan-tua)"')}` },
  landmark(t) {
    if (t.isi) return monas(t); const O = t.pilihan, honai = t.landmark === 9, klotok = t.landmark === 5; lokal.n ??= O.at(-1) > 0 ? Math.max(...O) : O[0]; const teks = n => honai ? String(n) : klotok ? `${n > 0 ? 'Maju' : 'Mundur'} ${Math.abs(n)}` : String(n)
    return `${kepala(LANDMARK[t.landmark][0])}<div class="tengah">${gambarLandmark(t.landmark)}<h1>${honai ? 'Pakai angka mana?' : klotok ? `Dadu ${Math.abs(O[0])}. Ke mana?` : 'Maju berapa petak?'}</h1><div class="opsi${O.length === 3 ? ' tiga' : ''}">${O.map(n => `<button type="button" class="${n === lokal.n ? 'aktif' : ''}${klotok ? ' kecil' : ''}" aria-pressed="${n === lokal.n}" data-a="n" data-v="${n}">${teks(n)}</button>`).join('')}</div></div>${tombol(honai ? `Pakai angka ${lokal.n}` : `${lokal.n > 0 ? 'Maju' : 'Mundur'} ${Math.abs(lokal.n)} petak`, 'pilih')}`
  },
  kgb: t => `${kepala(t.ronde > 3 ? 'Babak Penentuan' : `Ronde ${t.ronde} dari ${t.dari}`)}<h1 class="tengahkan">Pilih satu</h1><div class="pilih-kgb">${['kertas', 'gunting', 'batu'].map(id => { const ya = K.jawabku?.t === id; return `<button type="button" class="${ya ? 'aktif' : ''}" aria-pressed="${ya}" data-a="kgb" data-v="${id}"><img alt="" width="84" height="84" src="${tangan[id]}">${id[0].toUpperCase() + id.slice(1)}</button>` }).join('')}</div><div class="dorong">${titikRonde()}</div><p class="tengahkan" style="margin-top:8px">${K.jawabku ? 'Masih boleh diganti sampai lawan memilih.' : 'Pilihan dibuka bersamaan di layar utama.'}</p>`,
  otak: t => `${kepala(t.ronde > 3 ? 'Babak Penentuan' : `Soal ${t.ronde} dari ${t.dari}`)}<div class="tengah"><h1 class="soal">${aman(t.soal)}</h1><div class="opsi">${t.opsi.map((o, i) => `<button type="button" class="${K.jawabku?.i === i ? 'aktif' : ''}" data-a="otak" data-v="${i}"${K.jawabku ? ' disabled' : ''}>${o}</button>`).join('')}</div></div>${titikRonde()}<p class="tengahkan" style="margin-top:8px">${K.jawabku ? 'Jawaban terkunci. Menunggu lawan.' : soalLalu() || 'Poin untuk jawaban benar yang tercepat.'}</p>`,
  cepat: t => { const L = t.pemain.find(i => i !== aku()); return `${kepala('Lawan ' + nama(L))}<h1 class="tengahkan">Tekan secepatnya</h1><div class="tengah"><button type="button" class="tekan" id="tekan">Tekan</button></div><div class="dorongan" role="img" aria-label="Meteran dorongan"><i id="dorong" style="width:50%;background:${WARNA[aku()][0]}"></i><i style="flex:1;background:${WARNA[L][0]}"></i></div><p class="tengahkan" style="margin-top:8px">Dorong meteran sampai ujung untuk menang.</p>` },
}
/** Hasil soal sebelumnya, terutama bila benar tetapi kalah cepat. */
const soalLalu = () => { const k = K.kejadian.findLast(k => k.j === 'rondeOtak'); if (!k) return ''; const u = K.tanya.pemain.indexOf(aku()), l = nama(K.tanya.pemain[1 - u]); return `Soal lalu: ${k.poin[u] ? 'benar dan tercepat.' : k.jawab[u] === k.kunci ? `benar, tetapi ${l} lebih cepat.` : k.jawab[u] === null ? 'tidak terjawab.' : 'salah.'}` }
const titikRonde = () => { const n = Math.max(3, K.tanya.dari, ronde.length + 1); return `<div class="ronde">Kamu ${Array.from({ length: n }, (_, i) => { const v = ronde[i]; return `<i class="${v === undefined ? '' : v === null ? 'seri' : v ? 'ya' : 'tidak'}">${v === undefined ? '' : v === null ? '−' : v ? '✓' : '✕'}<span class="sembunyi">${v === undefined ? 'belum' : v === null ? 'seri' : v ? 'berhasil' : 'gagal'}</span></i>` }).join('')}</div>` }

// ---------- bukan giliranku ----------
const berdua = () => `<div class="lawan">${[duel.p, duel.q].map(i => `<div>${muka(i, orang(i).karakter, 84)}<b>${nama(i)}</b></div>`).join('<span class="judul" style="font-size:22px">lawan</span>')}</div>`
const hitung = () => { const n = 3 - Math.floor((kini() - mulaiDuel) / 1000); return `${kepala('Duel')}<div class="tengah">${berdua()}<span class="besar"${n > 0 ? '' : ' style="font-size:84px"'}>${n > 0 ? n : 'Mulai'}</span><h1 style="font-size:30px;margin:0">${NAMA_DUEL[duel.jenis]}</h1><p>${{ kgb: 'Pilih satu di tiap ronde. Ada 3 ronde.', otak: `Jawab 3 soal hitungan. Poin untuk jawaban benar yang tercepat. ${R.mode === 'santai' ? 6 : 4} detik untuk tiap soal.`, cepat: 'Tekan tombol secepat mungkin, paling lama 10 detik.' }[duel.jenis]}</p></div>` }
const tonton = () => `${kepala('Duel')}<div class="tengah">${berdua()}<h1>Tonton di layar utama</h1><p>${NAMA_DUEL[duel.jenis]}. Permainan lanjut setelah duel selesai.</p></div>`
const satuLawan = ([x], kaki) => `${kepala('Kartu Intip')}<div class="diintip">${muka(x.p, orang(x.p).karakter, 60)}<h1>Kartu ${nama(x.p)}</h1></div><p class="tengahkan">Hanya kamu yang melihat ini.</p><div class="tengah">${x.kartu.length > 1 ? duaKartu(x.kartu) : x.kartu.length ? kartuBesar(x.kartu[0], true) : `<h1>Tidak memegang kartu</h1><p>Kartunya sudah terpakai atau hilang.</p>`}</div>${kaki}`
const lawanKartu = (kaki = '') => satuLawan(K.intip, kaki)
/** Monas: enam petak di depan beserta isinya. Pilihan awalnya petak terjauh yang bukan kepala ular. */
const LIHAT = { lawan: x => [['muka', x.q], `Duel<em>${nama(x.q)}</em>`], ular: x => [['ular'], `Turun ke ${x.ke}`], tangga: x => [['tangga'], `Naik ke ${x.ke}`], misteri: () => [['punggung'], 'Kartu Misteri'], landmark: x => [['landmark', x.landmark], 'Tanpa bonus'], kosong: () => [null, 'Kosong'] }
function monas(t) {
  lokal.n ??= Math.max(...t.pilihan.filter((_, i) => t.isi[i].apa !== 'ular'), 1)
  return `${kepala(LANDMARK[t.landmark][0])}<div class="tengah"><h1>Maju berapa petak?</h1><p>Hanya kamu yang melihat isi petaknya.</p><div class="opsi tiga lihat">${t.pilihan.map((n, i) => { const [g, teks] = LIHAT[t.isi[i].apa](t.isi[i]); return `<button type="button" class="${n === lokal.n ? 'aktif' : ''}" aria-pressed="${n === lokal.n}" data-a="n" data-v="${n}"><b>${n}</b>${g ? ikon(g) : '<i></i>'}<span>${teks}</span></button>` }).join('')}</div></div>${tombol(`Maju ${lokal.n} petak`, 'pilih')}`
}
/** Hasil duel di HP kedua pemainnya, sejak pemenangnya diumumkan di layar utama. Tanpa kepala, supaya isinya tidak berubah dan animasinya tidak terulang di tengah jalan. */
let hasil = null   // { k, mulai }
const hasilTampil = () => !!hasil && kini() < hasil.mulai + (giliranku() && !bergerak ? 2500 : 4000)   // lebih singkat bila sudah ada pertanyaan untuk pemain ini
function umumkanDuel(k) { duel = null; if (k.p !== aku() && k.q !== aku()) return; hasil = { k, mulai: kini() }; getar(k.menang === aku() ? [70, 60, 70, 60, 260] : 400); nanti(2500, tampil); nanti(4000, tampil) }
const CONFETTI = Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37 + 5) % 100}%;--w:${WARNA[i % WARNA.length][0]};--j:${(i * 7 % 10) / 10}s;--r:${i * 71 % 360}deg"></i>`).join('')
const hasilDuel = k => { const m = k.mundur.find(x => x.p === aku()), l = k.mundur.find(x => x.p !== aku()), apa = k.menang === null ? 'seri' : k.menang === aku() ? 'menang' : 'kalah'; return `<div class="tengah hasil-duel ${apa}" role="status"><h1>${{ seri: 'Seri', menang: 'Kamu menang', kalah: 'Kamu kalah' }[apa]}</h1><div class="panggung">${apa === 'menang' ? CONFETTI : ''}<img alt="" width="322" height="290" src="${badan(orang(aku()).karakter)}">${apa === 'kalah' ? '<span class="pusing"><i></i><i></i><i></i></span>' : ''}</div><p>${m ? `Kamu mundur ${m.dari - m.ke} petak, dari ${m.dari} ke ${m.ke}.` : `Kamu tetap di petak ${l.dari}.`}</p>${l ? `<p>${nama(l.p)} mundur ke petak ${l.ke}.</p>` : ''}</div>` }
const tertahan = k => `${kepala('Giliran ' + nama(k.p))}<h1 class="tengahkan">${k.dengan === 'payung' ? 'Serangan ditahan' : 'Serangan dibalikkan'}</h1><div class="tengah atas-rapat">${kartuBesar(k.dengan)}</div><p class="tengahkan">${nama(k.p)} memakai ${kartu(k.kartu).nama} kepadamu. ${kartu(k.dengan).nama} ${k.dengan === 'payung' ? 'menahannya' : 'membalikkannya'}, jadi kamu tidak terkena.</p>`
const kartuDapat = () => `${kepala('Kartu Misteri')}<h1 class="tengahkan">Kartu tersimpan</h1><div class="tengah atas-rapat">${kartuBesar(dapat, false, true)}</div><p class="tengahkan">${dapat === 'penawar' ? 'Terpakai otomatis saat digigit ular' : 'Terpakai otomatis saat diserang'}. Hanya kamu yang melihat kartu ini.</p>`
/** Kartu yang dipakai siapa pun, lalu akibatnya. Tampil di semua HP selama lima detik sejak kabar terakhir, dan selama animasinya belum selesai. */
const sorot = () => {
  const { k, hasil, baru } = sorotan, N = R.orang.map(o => o.nama), siapa = k.p === aku() ? 'Kamu' : nama(k.p), c = hasil && (hasil.j === 'dadu' ? { ikon: ['gambar', k.kartu], judul: `${N[hasil.p]} melangkah ${hasil.langkah} petak`, teks: `Angka ${hasil.angka.join(' + ')} dikali ${hasil.kali}.` } : cerita(hasil, N)), gagal = hasil && (hasil.j === 'percuma' || hasil.j === 'tahan')
  const ket = c ? `<div class="pita-hp ${gagal ? 'gagal' : 'jadi'}">${ikon(c.ikon)}<div><b>${aman(c.judul)}</b>${aman(c.teks)}</div></div>` : `<p class="tengahkan sasarannya">${k.q === undefined ? 'Lihat layar utama.' : k.q === aku() ? 'Sasarannya kamu.' : `Sasarannya ${nama(k.q)}.`}</p>`
  return `${kepala(k.j === 'bencana' ? 'Kartu Bencana' : 'Kartu dipakai')}<div class="sorot" role="status"><h1 class="tengahkan">${siapa} ${k.j === 'bencana' ? 'membuka' : 'memakai'} ${kartu(k.kartu).nama}</h1><div class="tengah atas-rapat">${kartuBesar(k.kartu, true, baru && !hasil)}</div>${ket}</div>`
}
const tidur = () => `${kepala('Giliran ' + nama(K.s.giliran))}<div class="tengah"><img alt="" width="120" height="120" style="border-radius:22px;background:var(--serang-muda)" src="${gambar('ketiduran')}"><h1>Kamu tertidur</h1><p>${['Kamu bangun saat melempar dadu di giliranmu yang berikutnya.', 'Giliranmu yang berikutnya terlewat. Kamu bangun saat melempar dadu di giliran sesudahnya.', 'Dua giliranmu yang berikutnya terlewat. Kamu bangun saat melempar dadu di giliran sesudahnya.'][saya().lewat ?? 1]} Bila petakmu didatangi, duel tetap berlaku.</p></div>`
let tertutup = null   // kejadian landmark yang tidak bisa dipakai; tetap terbaca beberapa detik walaupun giliran berikutnya sudah mulai
const bonusTutup = c => `${kepala('Giliran ' + nama(K.s.giliran))}<div class="tengah" role="status">${gambarLandmark(tertutup.landmark)}<h1>${aman(c.judul)}</h1><p>${aman(c.teks)}</p></div>`
function menunggu() {
  const N = R.orang.map(o => o.nama), L = K.kejadian.map(k => [k, cerita(k, N)]).filter(x => x[1]), ku = L.findLast(([k]) => mengenaiku(k)), c = (ku ?? L.at(-1))?.[1], S = `Giliran ${nama(K.s.giliran)}`
  const pita = bergerak ? '<div class="pita-hp"><div><b>Lihat layar utama</b>Papan sedang bergerak.</div></div>' : c ? `<div class="pita-hp">${ikon(c.ikon)}<div><b>${aman(c.judul)}</b>${aman(c.teks)}</div></div>` : ''
  if (!saya().petak) return antre(); if (tertutup && !bergerak) return bonusTutup(cerita(tertutup, N))
  return `${kepala(`${S}. Kamu di petak ${saya().petak}`)}${pita}${petaHTML()}<span class="label">Kartumu</span>${K.kartu.length ? `<div class="gulir">${K.kartu.map(barisKartu).join('')}</div>` : '<div class="kartu-kosong" style="margin:0"><b>Belum ada kartu</b>Injak Kartu Misteri di papan untuk mendapat kartu.</div>'}`
}
const medaliku = () => { const L = (K.s.medali?.[aku()] ?? []).slice(0, 3); return L.length ? `<div class="medaliku">${L.map(m => `<div>${gambarMedali(m)}<b>${MEDALI[m].nama}</b><span>${MEDALI[m].jasa(K.s.stat[aku()][m])}</span></div>`).join('')}</div>` : '' }
/** Hanya hasil dan medali pemilik HP; peringkat dan statistik semua pemain ada di layar utama. */
const selesai = () => `${kepala(akuKetua() ? 'Kamu ketua' : 'Permainan selesai')}<div class="tengah akhir-hp"><img alt="" width="266" height="240" src="${badan(orang(aku()).karakter)}"><h1>Juara ${K.s.urutan.indexOf(aku()) + 1}</h1><p>${saya().petak ? `Kamu sampai di petak ${saya().petak}.` : 'Kamu belum sempat masuk papan.'}</p>${medaliku()}</div>${!akuKetua() ? '<p class="dorong tengahkan">Menunggu ketua memilih: main lagi atau kembali ke lobi.</p>' : `<div class="dorong">${tombol('Main lagi', 'lagi', 'emas')}${tombol('Kembali ke lobi', 'lobi', 'kedua')}</div>`}`
const pindah = () => `<div class="tengah"><h1>Dibuka di tempat lain</h1><p>Kamu sudah bermain dari halaman lain dengan HP yang sama.</p></div>${tombol('Main dari sini', 'ulang', 'emas')}`

// ---------- jeda dan hitungan mundur ----------
const dijeda = () => `${kepala('Permainan dijeda')}<div class="tengah"><h1>Permainan dijeda</h1><p>${akuKetua() ? 'Waktu dan papan berhenti sampai kamu melanjutkan.' : `Menunggu ${nama(R.ketua)} melanjutkan permainan.`}</p></div>${akuKetua() ? tombol('Lanjutkan', 'lanjutkan', 'emas') : ''}`
const hitungan = (judul, ms, teks) => `${kepala(judul)}<div class="tengah" role="status"><span class="besar">${Math.min(3, Math.ceil(ms / 1000))}</span><h1>${teks}</h1></div>`

// ---------- memilih layar ----------
let terpindah = false, html = null
function pilihLayar() {
  if (terpindah) return pindah(); if (!kode) return layarKode(); if (keluar) return sudahKeluar(); if (!R) return menyambung()
  if (aku() < 0) return R.status === 'lobi' ? gabung() : terlambat(); if (R.status === 'lobi') return akuKetua() ? lobiKetua() : tunggu(); if (R.status === 'karakter') return karakter()
  if (R.jeda) return dijeda(); if (waktu.sisa) return hitungan('Bersiap', waktu.sisa, 'Permainan dilanjutkan'); if (mundur > kini()) return hitungan('Bersiap', mundur - kini(), 'Permainan dimulai')
  if (hasilTampil()) return hasilDuel(hasil.k)
  if (sinkron?.tahap) return menyamakan(); if (sinkron?.ringkas && K && !giliranku()) return selamaPergi()
  if (duel && mulaiDuel) return [duel.p, duel.q].includes(aku()) ? hitung() : tonton()
  if (!K) return persen < 100 ? memuat() : antre(); if (R.status === 'selesai' && K.s.urutan) return selesai();
  const t = K.tanya, milikku = t?.pemain.includes(aku()) && K.sampai && !bergerak; if (milikku && JAWAB[t.jenis] && (!K.jawabku || t.jenis === 'kgb' || t.jenis === 'otak')) return JAWAB[t.jenis](t)
  if (dapat) return kartuDapat(); if (bergerak && K.intip && (!sorotan || (sorotan.k.p === aku() && sorotan.k.kartu === 'intip'))) return lawanKartu(); if (sorotan) return sorot()
  if (duel && (bergerak || GAME.includes(t?.jenis))) return tonton()
  if (bergerak) return saya().tidur ? tidur() : menunggu()
  const a = K.kejadian.findLast(k => k.j === 'tahan' && k.q === aku()); if (a) return tertahan(a); if (saya().tidur) return tidur(); return menunggu()
}
/** Layar dadu dipakai bila sistem meminta kocokan, atau dadunya sedang bergulir. */
const butuhDadu = () => !waktu.beku && !hasilTampil() && !sinkron?.tahap && !keluar && (D.sibuk || (!!giliranku() && !bergerak && R.status === 'main' && (K.tanya.jenis === 'kocok' || (K.tanya.jenis === 'giliran' && (lokal.dadu || !K.tanya.kartu.some(k => k.bisa))))))
/** Selama tombol masih ditekan, tombolnya tidak diganti: peramban membuang klik bila tombolnya berubah di antara menekan dan melepas. Pertanyaan baru tetap langsung tampil, supaya jawaban lama tidak terkirim untuk pertanyaan berikutnya. */
let ditekan = null; const kiniTampil = () => `${R?.status} ${K?.no} ${K?.tanya?.jenis} ${bergerak}`
isi.addEventListener('pointerdown', () => { ditekan = kiniTampil() }); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => { if (ditekan !== null) setTimeout(() => { ditekan = null; tampil() }) })
function tampil() {
  const dadu = !!R && aku() >= 0 && !terpindah && butuhDadu(); $('dadu').hidden = !dadu; isi.hidden = dadu; $('ruang').textContent = kode && R ? `Ruang ${kode}` : 'Game Keluarga'; $('keluar').hidden = !R || aku() < 0 || R.status !== 'main' || keluar || terpindah; $('jeda').hidden = $('keluar').hidden || !akuKetua() || waktu.beku
  if (!dadu && $('apa-tenaga').open) $('apa-tenaga').close()
  if (dadu) { D.siapkan(); return detak() }
  const baru = pilihLayar(); if (baru !== html && ditekan !== kiniTampil()) {
    html = baru; const f = document.activeElement?.closest?.('[data-a]'), p = f && `[data-a="${f.dataset.a}"]${f.dataset.v ? `[data-v="${f.dataset.v}"]` : ''}`, g = isi.querySelector('.gulir')?.scrollTop ?? 0, ketik = document.activeElement?.id === 'nama' ? document.activeElement.value : null
    isi.innerHTML = baru; if (p) isi.querySelector(p)?.focus(); if (g && isi.querySelector('.gulir')) isi.querySelector('.gulir').scrollTop = g; if (ketik !== null && $('nama')) { $('nama').value = ketik; $('nama').focus() } gambarPeta(); pasangTekan()
  } detak()
}
function detak() {
  const kabar = !kode || terpindah || keluar || !R ? '' : !tersambung ? R.status === 'main' ? 'Koneksi terputus. Menyambung lagi. Sistem bermain untukmu sampai kamu kembali.' : 'Koneksi terputus. Menyambung lagi.' : selaan ? selaan : !R.adaLayar ? 'Layar utama terputus. Permainan menunggu.' : ''; if ($('kabar-hp').textContent !== kabar) { $('kabar-hp').textContent = kabar; $('kabar-hp').className = kabar ? 'jeda' : '' }
  if (duel && mulaiDuel) { const n = Math.floor((kini() - mulaiDuel) / 1000); if (n !== detak.n) { detak.n = n; if (n > 0) tampil() } }
  const w = document.querySelector('section:not([hidden]) .waktu-hp, main:not([hidden]) .waktu-hp'); if (!w || !K?.sampai) return; const s = Math.max(0, K.sampai - kini()); w.style.setProperty('--sisa', s / (K.tanya.detik * 10) + '%'); w.lastElementChild.textContent = Math.ceil(s / 1000)
}
setInterval(() => { if (waktu.sisa || mundur) { if (mundur && mundur <= kini()) mundur = 0; tampil() } detak() }, 100)

// ---------- dadu ----------
// bar tenaga: penanda bolak-balik selama dadu ditahan; tempatnya saat dilepas menentukan pasangan angka yang lebih sering keluar
const TENAGA = [['lemah', 'Tenaga lemah'], ['sedang', 'Tenaga sedang'], ['kuat', 'Tenaga kuat']]
const D = {
  K: null, n: 0, sibuk: false, fase: 'siap', mulai: 0, waktu: 0, angka: null, gagal3d: false, tahan: null, no: -1, letak: 0, ayun: 1.6, area: null
  , tenaga(i) { $('tenaga').dataset.pilih = i === null ? '' : TENAGA[i][0] }
  , async muat() { if (this.modul) return this.modul; return this.modul = import('/ular-tangga/kocok-dadu.js').catch(() => { this.modul = null; return null }) }   // gagal karena koneksi: dicoba lagi lain kali, sementara itu angkanya tampil sebagai tulisan
  , async siapkan() {   // dipanggil setiap kali layar dadu tampil
    const t = K.tanya; $('dadu-kepala').innerHTML = kepala(t?.jenis === 'kocok' && t.alasan === 'landmark' ? 'Bonus landmark' : 'Giliranmu')
    if (this.sibuk || this.no === K.no) return; this.no = K.no; this.fase = 'siap'; this.angka = null; this.area = null; this.letak = 0; this.tenaga(null); $('tenaga').style.setProperty('--letak', 0); $('dadu-angka').hidden = true; const luar = !saya().petak, lm = K.kejadian.findLast(k => k.j === 'landmark' && k.p === aku()), [j, k] = t.jenis === 'giliran' ? luar ? ['Butuh angka 6', 'Dapatkan angka 6 untuk masuk papan, lalu kocok sekali lagi.'] : ['Kocok dadumu', petunjuk()] : t.alasan === 'enam' ? ['Angka 6, kocok lagi', `Kocokan ${t.ke} dari 3.${t.ke === 3 ? ' Bila dapat 6 lagi, langkahnya hangus.' : ''}`] : t.alasan === 'kembar' ? ['Angka kembar, kocok lagi', `Kocokan ${t.ke} dari 3.${t.ke === 3 ? ' Bila kembar lagi, langkahnya hangus.' : ''}`] : t.alasan === 'landmark' ? [lm ? LANDMARK[lm.landmark][0] : 'Kocok dadu bonus', lm ? LANDMARK[lm.landmark][2] : petunjuk()] : ['Kocok dadumu', petunjuk()]
    const sia = K.kejadian.findLast(k => (k.j === 'percuma' || k.j === 'landmarkTutup') && k.p === aku()), c = sia && cerita(sia, R.orang.map(o => o.nama))   // kartu yang baru dipakai tidak berefek, atau landmark di petaknya tidak bisa dipakai
    this.tulis(j, c ? `${c.judul}. ${c.teks}` : k); $('dadu-ket').classList.toggle('sia', !!c); $('kocok').disabled = false; $('kocok').textContent = 'Tahan untuk mengocok'; await this.pasang(t.dadu)
  }
  , async pasang(n) { const m = await this.muat(); if (!m || this.gagal3d) return; if (this.K && this.n === n) { this.K.ukur(); if (this.fase === 'siap') this.K.siap(); return } try { this.K?.buang(); const c = $('kanvas').cloneNode(); $('kanvas').replaceWith(c); this.n = n; this.K = new m.Kocok(c, n, { kena: k => getar(Math.round(14 * k)) }); if (this.fase === 'kocok') this.K.mulai() } catch { this.gagal3d = true; this.K = null } }
  , tulis(j, k) { $('dadu-judul').textContent = j; $('dadu-ket').textContent = k }
  , kocok() { if (this.fase !== 'siap' || $('dadu').hidden || !giliranku()) return; this.fase = 'kocok'; this.mulai = this.waktu; this.area = null; this.ayun = 1.3 + Math.random() * 0.6; this.K?.mulai(); if (!diam) $('dadu').classList.add('goyang'); $('kocok').classList.add('tekan-kini'); $('kocok').textContent = 'Lepas untuk melempar'; this.tulis('Terus kocok', 'Lepaskan saat penanda ada di warna yang kamu mau.') }
  , lepas() {   // angka diminta ke server; dadu terus terkocok sampai jawabannya tiba
    if (this.fase !== 'kocok') return; this.area ??= Math.min(2, Math.floor(this.letak * 3)); this.tenaga(this.area); if (this.waktu - this.mulai < 0.5) { this.tahan = this.mulai + 0.5; return } this.tahan = null; this.fase = 'minta'; this.sibuk = true; $('dadu').classList.remove('goyang'); $('kocok').classList.remove('tekan-kini'); $('kocok').disabled = true; $('kocok').textContent = 'Dadu dilempar'
    const no = K.no, j = { a: 'kocok', tenaga: TENAGA[this.area][0] }; K.jawabku = j; this.tulis(TENAGA[this.area][1], 'Dadu dilempar.'); kon.kirim({ t: 'jawab', no, j }); setTimeout(() => { if (this.fase === 'minta' && K?.no === no) { this.sibuk = false; this.no = -1; K.jawabku = null; tampil() } }, 5000)   // pesan hilang karena koneksi: boleh mengocok lagi
  }
  /** Hasil dari server, juga bila waktunya habis dan sistem yang melempar. */
  , async hasil(d, lagi) {
    const sistem = this.fase !== 'minta'; this.sibuk = true; this.fase = 'lempar'; this.tahan = null; $('dadu').classList.remove('goyang'); $('kocok').classList.remove('tekan-kini'); $('kocok').disabled = true; $('kocok').textContent = 'Dadu dilempar'; tampil(); this.tulis(d.tenaga ? TENAGA.find(x => x[0] === d.tenaga)[1] : 'Dadu dilempar', sistem ? 'Waktu habis, sistem yang melempar.' : 'Angkanya juga tampil di layar utama.')
    await this.pasang(d.angka.length); if (this.K) { if (!document.hidden) await Promise.race([this.K.lepas(d.angka), new Promise(r => setTimeout(r, 2500))]) } else { $('dadu-angka').hidden = false; $('dadu-angka').textContent = d.angka.join(' + ') }
    const j = d.angka.reduce((a, b) => a + b); this.tulis(d.angka.length > 1 ? `${d.angka.join(' + ')} = ${j}` : `Angka ${j}`, lagi ? `Tiga kali angka ${d.angka.length > 1 ? 'kembar' : '6'}. Langkah ini hangus.` : d.kali > 1 ? `Dikali ${d.kali}, jadi ${d.langkah} langkah.` : d.langkah ? `${d.langkah} langkah. Lihat bidakmu di layar utama.` : 'Lihat layar utama.'); getar([40, 40, 40])
    setTimeout(() => { this.sibuk = false; this.no = -1; if (this.nanti) { const m = this.nanti; this.nanti = null; pesan(m) } else tampil() }, 1500)
  }
  , maju(dt) { this.waktu += dt; if (this.fase === 'kocok' && this.area === null) { const k = (this.waktu - this.mulai) / this.ayun % 1; this.letak = k < 0.5 ? k * 2 : 2 - k * 2; $('tenaga').style.setProperty('--letak', this.letak) } if (this.tahan !== null && this.waktu >= this.tahan) this.lepas(); if (this.K && !$('dadu').hidden) this.K.maju(dt) }
}
const petunjuk = () => TANPA_SENTUH ? 'Tahan tombol atau spasi, lepaskan di warna yang kamu mau.' : 'Goyangkan HP atau tahan tombol, lepaskan di warna yang kamu mau.'
{
  const b = $('kocok'); b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId) } catch { /* penunjuk sudah lepas */ } D.kocok() }); for (const e of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(e, () => D.lepas()); b.addEventListener('contextmenu', e => e.preventDefault())
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); D.kocok() } }); b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); D.lepas() } })
  addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat && !$('dadu').hidden && !e.target.closest?.('button, dialog')) { e.preventDefault(); b.focus(); D.kocok() } })
  // goyangan HP. iPhone meminta izin sensor lewat sentuhan, jadi izinnya diminta saat menekan Gabung
  let tenang = 0, lewatGoyang = false; const gerak = e => { const a = e.acceleration, kuat = a ? Math.hypot(a.x || 0, a.y || 0, a.z || 0) : 0; if (kuat > 13 && !$('dadu').hidden) { tenang = performance.now(); D.kocok(); lewatGoyang = true } else if (lewatGoyang && kuat < 5 && performance.now() - tenang > 450) { lewatGoyang = false; D.lepas() } }
  addEventListener('devicemotion', gerak)
  let lalu = performance.now(); const f = t => { D.maju(Math.min(0.05, (t - lalu) / 1000)); lalu = t; requestAnimationFrame(f) }; requestAnimationFrame(f)
}
const izinSensor = () => { const f = window.DeviceMotionEvent?.requestPermission; if (f) f.call(DeviceMotionEvent).catch(() => {}) }

// ---------- Uji Cepat ----------
let ketukan = 0; function pasangTekan() { const b = $('tekan'); if (!b) return; const satu = () => { ketukan++; getar(8) }; b.addEventListener('pointerdown', satu); b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); satu() } }); b.focus({ focusVisible: false }) }
setInterval(() => { if (ketukan && K) { kon.kirim({ t: 'ketuk', no: K.no, n: ketukan }); ketukan = 0 } }, 100)

// ---------- tombol ----------
const jawab = j => { K.jawabku = j; kon.kirim({ t: 'jawab', no: K.no, j }); tampil() }
const sasaranLokal = () => { const [q, m] = lokal.sasaran.split('.'); return { sasaran: +q, ...(m === undefined ? {} : { milik: +m }) } }
isi.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const { a, v } = b.dataset
  const AKSI = {
    mode: () => kon.kirim({ t: 'atur', mode: v }), detik: () => kon.kirim({ t: 'atur', detik: +v }), salin: () => salinTautan(v, kode), hapusBot: () => kon.kirim({ t: 'hapusBot', nama: bot().at(-1)?.nama }), keluar: () => keluarRuang(), game: () => kon.kirim({ t: 'game', id: v }), ulang: () => location.reload(), kembali() { keluar = false; R = K = null; simpanan.taruh('sesi', JSON.stringify(sesi = { ...sesi, keluar: false })); hubungkan(); tampil() }, sesi() { simpanan.taruh('sesi', JSON.stringify({ ...sesi, keluar: false })); location.href = '/gabung/' + sesi.kode }, lanjut() { sinkron = null; tampil() }
    , lihat() { pilihKar = +v; tampil() }, karakter: () => { izinSensor(); kon.kirim({ t: 'karakter', n: pilihKar }) }
    , dadu() { lokal.dadu = true; tampil() }, kartu() { const k = K.tanya.kartu[+v]; if (k.sasaran.length) { lokal.kartu = +v; tampil() } else jawab({ a: 'kartu', i: k.i }) }
    , sasaran() { lokal.sasaran = v; tampil() }, batal() { lokal.kartu = undefined; tampil() }, serang() { jawab(K.tanya.jenis === 'sasaran' ? { a: 'sasaran', ...sasaranLokal() } : { a: 'kartu', i: K.tanya.kartu[lokal.kartu].i, ...sasaranLokal() }) }
    , pakai: () => jawab({ a: 'pakai' }), simpan: () => jawab({ a: 'simpan' }), ganti: () => jawab({ a: 'ganti', i: +v }), buang: () => jawab({ a: 'buang' }), selesai: () => { K.intip = sorotan = null; jawab({ a: 'selesai' }) }, tahan: () => jawab({ a: 'tahan', id: v }), n() { lokal.n = +v; tampil() }, pilih: () => jawab({ a: 'pilih', n: lokal.n }), kgb: () => jawab({ a: 'kgb', t: v }), otak: () => jawab({ a: 'otak', i: +v, ms: Math.round(kini() - K.mulai) })
  }; if (AKSI[a]) AKSI[a](); else kon.kirim({ t: a })
})
isi.addEventListener('submit', async e => {
  e.preventDefault(); salah = ''
  if (e.target.dataset.f === 'nama') { izinSensor(); ketikan = $('nama').value.trim(); simpanan.taruh('nama', ketikan); return kon.kirim({ t: 'gabung', nama: ketikan }) }
  const k = $('kode').value.trim().toUpperCase(); try { const r = await (await fetch('/api/ruang/' + k)).json(); if (r.ada) { location.href = '/gabung/' + k; return } salah = `Ruang ${aman(k)} tidak ditemukan. Periksa kodenya.` } catch { salah = 'Server tidak bisa dihubungi. Coba lagi.' } tampil()
})

// ---------- pesan server ----------
const KETUK3 = [80, 920, 80, 920, 80]
/** Dadu yang sedang dikocok saat jeda dilepas tanpa dilempar, dan getaran duel dihentikan. */
function bekukan() { getar(0); $('hp').classList.remove('getar'); if (D.fase === 'kocok') { D.fase = 'siap'; D.no = -1; D.tahan = null; $('dadu').classList.remove('goyang'); $('kocok').classList.remove('tekan-kini') } for (const d of ['apa-tenaga', 'tanya-keluar']) if ($(d).open) $(d).close() }
function lepas() { tampil() }
/** Selesai membaca kartu Intip, juga bila waktunya habis: HP langsung kembali ke tampilan biasa. */
const tutupIntip = m => { if (K?.tanya?.jenis === 'intip' && K.tanya.pemain.includes(aku()) && !m.intip) sorotan = null }
function pesan(m) {
  if (m.t === 'tutup') { if (m.sebab === 'pindah') terpindah = true; else { hapusSesi(); salah = `Ruang ${kode} tidak ditemukan. Periksa kodenya.`; kode = null; R = null; history.replaceState(null, '', '/gabung') } return tampil() }
  if (m.t === 'susul') return terimaSusul(m)
  if (m.t === 'pindah') { const nama = R && aku() >= 0 ? orang(aku()).nama : ''; hapusSesi(); kon.tutup(); return pindahHp(m.ke, kode, nama) }
  if (m.t === 'ruang') { const lama = R?.status, tadi = waktu.beku; R = m; aturKartu(m.mode); if (aku() >= 0) { muatAset(); kabariSiap() } waktu.atur(m.jeda, m.hitung, lepas); if (waktu.beku && !tadi) bekukan(); if (perluSinkron) { perluSinkron = false; mulaiSinkron() } if (m.status !== lama) { salah = ''; if (lama && (m.status === 'karakter' || m.status === 'lobi')) segarkan(); if (m.status === 'karakter' || m.status === 'lobi') { pilihKar = null; K = null } if (m.status === 'main') { K = null; persen = 0; bergerak = false; D.muat() } duel = hasil = null; mulaiDuel = 0; dapat = tertutup = sorotan = null } if (aku() < 0) { if (lama && sesi?.kode === kode) hapusSesi() } else simpanSesi(); if (pindahan) { if (aku() < 0 && m.status === 'lobi') kon.kirim({ t: 'gabung', nama: pindahan }); pindahan = '' } return tampil() }
  if (m.t === 'tolak') { salah = aman(m.sebab); return tampil() }
  if (m.t === 'muat') { persen = m.p; if (!K) tampil(); return }
  if (m.t === 'dapat') { dapat = m.kartu; getar(80); nanti(4000, () => { dapat = null; tampil() }); return tampil() }
  if (m.t === 'sorot') {
    if (!K) return; if (m.k.j === 'duelSelesai') { umumkanDuel(m.k); return tampil() } const { k } = m, mulai = k.j === 'pakai' || k.j === 'bencana' && !(sorotan?.k.j === 'bencana')
    if (mulai) sorotan = { k, hasil: k.j === 'bencana' && !m.awal ? k : null, baru: k.j === 'bencana' }; else if (sorotan) sorotan = { ...sorotan, hasil: k }; else return
    if (k.kena?.some(x => x.p === aku()) || k.tidur?.includes(aku()) || k.q === aku()) getar(80)
    const ini = sorotan; nanti(5000, () => { if (sorotan !== ini) return; ini.usang = true; if (!bergerak || ini.hasil) { sorotan = null; tampil() } }); return tampil()
  }
  if (m.t === 'terbuka') { if (K && !K.s.terbuka.includes(m.n)) { K.s.terbuka.push(m.n); gambarPeta() } return }
  if (m.t === 'mundur') { mundur = kini() + 3000; getar(KETUK3); return tampil() }
  if (m.t === 'putar') { bergerak = true; tutupIntip(m); if (K) K.intip = m.intip ?? null; if (m.tampil) persen = 100; mulaiDuel = 0; $('hp').classList.remove('getar'); const d = m.dadu?.at(-1); if (d && K) return void D.hasil(d, m.hangus); if (D.fase === 'kocok') { D.fase = 'siap'; $('dadu').classList.remove('goyang') } return tampil() }
  if (m.t === 'duel') { duel = m.duel; ronde = []; mulaiDuel = kini(); detak.n = 0; if ([duel.p, duel.q].includes(aku())) { getar([200, 100, 200, 100, 200, 100, 200, 100, 200, 100, 200, 100, 200, 100, 200, 100, 200, 100, 200]); $('hp').classList.add('getar') } return tampil() }
  if (m.t === 'meter') { const i = $('dorong'); if (i && K?.tanya) i.style.width = (K.tanya.pemain[0] === aku() ? m.dorong : 100 - m.dorong) + '%'; return }
  if (m.t !== 'keadaan') return; if (sinkron && K && m.no > K.no + 1) D.sibuk = false; if (D.sibuk && D.fase === 'lempar') { D.nanti = m; return }
  tutupIntip(m); bergerak = false; if (sorotan?.usang) sorotan = null; mulaiDuel = 0; $('hp').classList.remove('getar'); lokal = {}; ketukan = 0; K = { ...m, mulai: kini(), sampai: m.sisa === null ? 0 : kini() + m.sisa }
  for (const k of m.kejadian) {
    if (k.j === 'duel') { duel = k; ronde = [] } const u = duel ? [duel.p, duel.q].indexOf(aku()) : -1
    if (k.j === 'rondeKgb' && u >= 0) ronde[k.ronde - 1] = k.menang === null ? null : k.menang === u; if (k.j === 'rondeOtak' && u >= 0) ronde[k.ronde - 1] = k.poin.some(Boolean) ? k.poin[u] : null; if (k.j === 'duelSelesai' && duel) umumkanDuel(k)   // layar utama belum sempat mengabarkannya
    if (k.j === 'percuma' && k.p === aku()) getar(80)
    if (k.j === 'landmarkTutup' && k.p === aku()) { tertutup = k; getar(80); setTimeout(() => { if (tertutup === k) { tertutup = null; tampil() } }, 7000) }
  }
  if (!duel && m.tanya && GAME.includes(m.tanya.jenis)) duel = { p: m.tanya.pemain[0], q: m.tanya.pemain[1], jenis: m.tanya.jenis }
  simpanSesi(); if (giliranku() && sinkron?.ringkas) sinkron = null; if (giliranku() && m.tanya.jenis === 'giliran') getar(120); tampil()
}
let tingkat = null
let perluSinkron = false
function kabarSinyal(n, ms) { tersambung = n > 0; $('sinyal').innerHTML = sinyal(n, n ? `${ms} ms` : 'Terputus'); if (n && n !== tingkat) { tingkat = n; kon.kirim({ t: 'sinyal', n }) } detak() }
ukur(); addEventListener('resize', ukur)
function hubungkan() { kon = sambungRuang({ kode, jenis: 'hp', kunci: kunciUntuk('pemain'), pesan, sinyal: kabarSinyal, terhubung: () => { perluSinkron = true } }) }
$('tanya-tenaga').onclick = () => $('apa-tenaga').showModal(); $('keluar').onclick = () => $('tanya-keluar').showModal(); $('jeda').onclick = () => kon.kirim({ t: 'jeda' }); $('ya-keluar').onclick = () => { $('tanya-keluar').close(); keluar = true; simpanSesi(); kon.kirim({ t: 'keluar' }); kon.tutup(); D.sibuk = false; $('sinyal').innerHTML = ''; tampil() }; $('tetap').onclick = () => $('tanya-keluar').close()
// datang dari game lain: bergabung lagi sendiri dengan nama yang sama
let pindahan = kode ? namaPindahan(kode) : ''
if (pindahan) { hapusSesi(); keluar = false }
if (kode && !keluar) hubungkan(); if (kode) tetapMenyala()
tampil(); window.UJI = { get R() { return R }, get K() { return K }, get peta() { return peta }, D, waktu, pesan, putus: () => kon.putus() }
