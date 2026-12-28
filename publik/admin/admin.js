// Halaman admin. Nama pemain berasal dari orang lain, jadi semua teks dipasang sebagai teks, tidak pernah sebagai HTML.
const $ = s => document.querySelector(s)
const el = (tag, sifat = {}, ...isi) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(sifat)) k === 'class' ? e.className = v : k in e ? e[k] = v : e.setAttribute(k, v); e.append(...isi.filter(x => x !== null && x !== undefined && x !== false)); return e }
const NAMA = { ular: 'Ular Tangga', candi: 'Adu Candi', petasan: 'Perang Petasan' }, GAME = Object.keys(NAMA)
const MODE = { santai: 'Santai', gelut: 'Gelut', gudang: 'Arena gudang', horeg: 'Arena horeg', cfd: 'Arena car free day', jajanan: 'Arena jajanan' }
const STATUS = { lobi: 'Di lobi', bersiap: 'Bersiap mulai', main: 'Sedang main', selesai: 'Baru selesai' }
const TONTON = { ular: k => `/nonton/${k}?admin`, candi: k => `/adu-candi/layar/${k}?admin`, petasan: k => `/perang-petasan/?kode=${k}&admin` }
const angka = n => Math.round(n).toLocaleString('id-ID'), persen = (a, b) => b ? Math.round(a / b * 100) : 0
const lama = ms => { const m = Math.round(ms / 60_000); return ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} detik` : m < 60 ? `${m} menit` : m < 1440 ? `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ''}` : `${Math.floor(m / 1440)} hari` }
const jam = (ms, opsi) => new Date(ms).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', ...opsi }), tanggal = h => new Date(`${h}T12:00:00+07:00`).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' })

const tandaBot = o => o.bot && !/\bbot\b/i.test(o.nama) ? ' (bot)' : ''   // sebagian nama bot sudah memuat kata Bot

class Keluar extends Error {}
async function ambil(apa, opsi) {
  const r = await fetch(`/api/admin/${apa}`, opsi), isi = await r.json().catch(() => ({}))
  if (r.status === 401 && apa !== 'masuk') { tampilMasuk(true); throw new Keluar() }
  if (!r.ok) throw new Error(isi.salah ?? `Server menjawab ${r.status}`)
  return isi
}

// ---------- masuk dan pindah bagian ----------
let bagian = null, pewaktu = 0, nomor = 0, hari = 7
function tampilMasuk(siap) { clearTimeout(pewaktu); bagian = null; $('#isi').hidden = true; $('#masuk').hidden = false; $('#masuk-isi').hidden = !siap; $('#masuk-belum').hidden = siap; $('#sandi').value = ''; if (siap) $('#sandi').focus() }
$('#masuk-isi').addEventListener('submit', async e => {
  e.preventDefault(); const tombol = e.submitter ?? $('#masuk .utama'); tombol.disabled = true; $('#masuk-salah').textContent = ''
  try { await ambil('masuk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sandi: $('#sandi').value }) }); $('#sandi').value = ''; buka() } catch (e) { $('#masuk-salah').textContent = e instanceof TypeError ? 'Server tidak terjangkau. Periksa internetmu.' : e.message } finally { tombol.disabled = false }
})
$('#keluar').onclick = async () => { await ambil('keluar', { method: 'POST' }).catch(() => {}); tampilMasuk(true) }
const BAGIAN = { sekarang: [muatRuang, 10_000], server: [muatServer, 60_000], riwayat: [() => muatRiwayat(), 0], statistik: [muatStatistik, 0] }
function buka() {
  $('#masuk').hidden = true; $('#isi').hidden = false
  bagian = location.hash.slice(1) in BAGIAN ? location.hash.slice(1) : 'sekarang'
  for (const k in BAGIAN) $(`#${k}`).hidden = k !== bagian
  for (const a of document.querySelectorAll('nav a')) a.hash === `#${bagian}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')
  scrollTo(0, 0); muat()
}
/** Muat bagian yang tampil, lalu ulangi selama halamannya terlihat. */
async function muat() {
  clearTimeout(pewaktu); const ini = ++nomor, [f, jeda] = BAGIAN[bagian]
  try { await f(() => ini === nomor); if (ini === nomor) $('#putus').hidden = true } catch (e) {
    if (e instanceof Keluar || ini !== nomor) return
    $('#putus').textContent = `Data belum bisa dimuat. ${e instanceof TypeError ? 'Periksa internetmu.' : e.message}`; $('#putus').hidden = false
  }
  if (ini === nomor && jeda && !document.hidden) pewaktu = setTimeout(muat, jeda)
}
addEventListener('hashchange', () => { if (!$('#isi').hidden) buka() })
document.addEventListener('visibilitychange', () => { if (!bagian) return; if (document.hidden) clearTimeout(pewaktu); else if (BAGIAN[bagian][1]) muat() })

// ---------- 1 sekarang ----------
let bukaKosong = false
async function muatRuang(masih) {
  const { ruang, total } = await ambil('ruang'); if (!masih()) return
  const orang = r => r.orang.filter(o => !o.bot && o.ada).length, isi = ruang.filter(r => orang(r) || r.layar), main = isi.filter(r => r.status === 'main' || r.status === 'bersiap'), n = main.reduce((a, r) => a + orang(r), 0), tunggu = isi.filter(r => !main.includes(r)), kosong = ruang.filter(r => !isi.includes(r))
  $('#sekarang-judul').textContent = main.length ? `${n} orang sedang bermain di ${main.length} ruang` : tunggu.length ? `Belum ada yang bermain, ${tunggu.length} ruang menunggu` : 'Tidak ada yang bermain'
  const baris = r => el('li', {},
    el('div', { class: 'game' }, el('b', {}, NAMA[r.game]), el('span', { class: 'kode' }, r.kode)),
    el('div', { class: 'tengah' },
      el('div', { class: 'pemain' }, ...r.orang.map(o => el('span', { class: o.bot ? 'bot' : o.ada ? '' : 'pergi' }, o.nama, o.bot ? tandaBot(o) : o.ada ? '' : el('span', {}, ' (terputus)'))), !r.orang.length && el('span', { class: 'redup' }, 'Belum ada pemain')),
      el('div', { class: 'keadaan' }, [r.jeda ? 'Dijeda' : STATUS[r.status], MODE[r.mode] ?? r.mode, r.status === 'main' && r.mulai ? `sudah ${lama(Date.now() - r.mulai)}` : `dibuat ${lama(Date.now() - r.dibuat)} lalu`, r.layar ? '' : 'tanpa layar utama'].filter(Boolean).join(', '))),
    el('a', { class: main.includes(r) ? 'tonton utama' : 'tonton', href: TONTON[r.game](r.kode), target: '_blank', rel: 'noopener', 'aria-label': `Tonton ${NAMA[r.game]} ruang ${r.kode}` }, 'Tonton'))
  const daftar = (judul, L) => L.length ? el('div', {}, el('h3', {}, judul), el('ul', {}, ...L.map(baris))) : null
  const lipat = kosong.length ? el('details', { open: bukaKosong, ontoggle: e => { bukaKosong = e.target.open } }, el('summary', {}, `${kosong.length} ruang kosong`), el('p', { class: 'redup' }, 'Dihapus otomatis 1 jam setelah ditinggalkan.'), el('ul', {}, ...kosong.map(baris))) : null
  const fokus = document.activeElement?.closest?.('#ruang')?.querySelector(':focus')?.getAttribute('href')
  $('#ruang').replaceChildren(...[daftar('Sedang bermain', main), daftar('Menunggu', tunggu), lipat, total > 40 && el('p', { class: 'redup' }, `Menampilkan 40 dari ${angka(total)} ruang, yang sedang bermain dan yang terbaru dulu.`), !ruang.length && el('p', { class: 'redup' }, 'Ruang muncul di sini begitu seseorang membuatnya dari halaman utama.')].filter(Boolean))
  if (fokus) $(`#ruang a[href="${CSS.escape(fokus)}"]`)?.focus()
  if (!$('#sekarang-batas').dataset.pada || Date.now() - $('#sekarang-batas').dataset.pada > 60_000) { $('#sekarang-batas').dataset.pada = Date.now(); ringkasBatas().catch(() => {}) }
}

// ---------- 2 server ----------
const GB = 0.128 * 3600   // GB-detik untuk satu ruang yang aktif satu jam
const UKURAN = [
  ['durasi', 'Waktu aktif ruang', 'Berjalan selama permainan berlangsung', (v, b) => `${(v / GB).toLocaleString('id-ID', { maximumFractionDigits: 1 })} dari ${Math.floor(b / GB)} jam`],
  ['permintaan', 'Permintaan halaman', 'Seluruh akun Cloudflare'],
  ['ruang', 'Pesan ke ruang', 'Batas sebenarnya lebih longgar: 20 pesan HP dihitung 1'],
  ['tulis', 'Baris ditulis', 'Penyimpanan ruang dan riwayat'],
  ['baca', 'Baris dibaca', 'Penyimpanan ruang dan riwayat'],
  ['simpanan', 'Penyimpanan', 'Jumlah keseluruhan, tidak direset', (v, b) => `${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB dari ${b / 1e9} GB`],
]
const KUMPULAN = { durasi: 'jalan', tulis: 'jalan', baca: 'jalan', permintaan: 'akun', ruang: 'ruang', simpanan: 'simpanan' }
async function ringkasBatas() {
  const d = await ambil('server'), p = $('#sekarang-batas'); if (!d.siap) return p.replaceChildren('Pemakaian server belum tersambung. ', el('a', { href: '#server' }, 'Lihat caranya'))
  const [tinggi] = UKURAN.filter(([k]) => d[k] !== null).map(([k, nama]) => ({ nama, p: d[k] / d.batas[k] * 100 })).sort((a, b) => b.p - a.p)
  p.replaceChildren(tinggi ? `Batas gratis yang paling banyak terpakai: ${tinggi.nama.toLowerCase()}, ${tinggi.p < 1 ? 'kurang dari 1' : Math.round(tinggi.p)}%. ` : 'Pemakaian server belum bisa dibaca. ', el('a', { href: '#server' }, 'Rinciannya'))
}
async function kesehatan() { const a = performance.now(); try { const r = await fetch('/api/health', { cache: 'no-store' }), d = await r.json(); return { ok: r.ok, ms: Math.round(performance.now() - a), versi: d.versi } } catch { return { ok: false, ms: null } } }
async function muatServer(masih) {
  const [d, s] = await Promise.all([ambil('server'), kesehatan()]); if (!masih()) return
  const butir = (nama, isi, ket) => el('div', {}, el('dt', {}, nama), el('dd', {}, isi, ket && el('small', {}, ket)))
  const sehat = butir('Kesehatan server', s.ok ? 'Normal' : 'Ada gangguan', s.ms === null ? 'Tidak menjawab' : `Dijawab dalam ${angka(s.ms)} milidetik`)
  $('#dasbor').parentElement.hidden = false
  if (!d.siap) {
    $('#batas').replaceChildren(el('p', {}, 'Data Cloudflare belum tersambung. Pasang dua rahasia di server: ', el('code', {}, 'CF_AKUN'), ' (ID akun) dan ', el('code', {}, 'CF_TOKEN'), ' (token API dengan izin Account Analytics: Read).')); return $('#kinerja').replaceChildren(sehat)
  }
  $('#batas').replaceChildren(...UKURAN.map(([k, nama, ket, tulis]) => {
    const v = d[k], b = d.batas[k], p = v / b * 100, tingkat = p >= 90 ? 'gawat' : p >= 70 ? 'awas' : ''
    if (v === null) return el('div', { class: 'meter' }, el('div', {}, nama), el('div', { class: 'salah' }, `Belum bisa dibaca. ${d.salah[KUMPULAN[k]] ?? ''}`))
    const teks = tulis ? tulis(v, b) : `${angka(v)} dari ${angka(b)}`, isi = el('i'); isi.style.width = `${Math.min(100, p)}%`
    return el('div', { class: 'meter' }, el('div', {}, nama, el('small', {}, ket)), el('div', { class: `rel ${tingkat}`, role: 'meter', 'aria-label': nama, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.min(100, Math.round(p)), 'aria-valuetext': teks }, isi), el('div', {}, teks, el('small', { class: tingkat ? 'tanda' : '' }, tingkat === 'gawat' ? `${Math.round(p)}%, hampir habis` : tingkat === 'awas' ? `${Math.round(p)}%, mendekati batas` : p && p < 1 ? 'kurang dari 1%' : `${Math.round(p)}%`)))
  }))
  const k = d.kinerja, mili = v => v === null ? 'Belum ada data' : `${(v / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} milidetik`
  $('#kinerja').replaceChildren(sehat, ...(k ? [
    butir('Permintaan yang gagal', k.permintaan ? `${angka(k.galat)} dari ${angka(k.permintaan)}` : 'Belum ada permintaan'),
    butir('Galat di dalam ruang', k.galatRuang === null ? 'Belum bisa dibaca' : angka(k.galatRuang)),
    butir('Kerja prosesor, biasanya', mili(k.cpu50), 'Batas gratis 10 milidetik per permintaan'), butir('Kerja prosesor, terberat', mili(k.cpu99), '1 dari 100 permintaan')] : [butir('Kinerja', 'Belum bisa dibaca', d.salah.kerja)]))
}

// ---------- 3 riwayat ----------
let terakhir = null
async function muatRiwayat(masih = () => true, tambah = false) {
  const game = $('#saring-game').value, tombol = $('#riwayat-lagi'); tombol.disabled = true   // tidak boleh menambah selagi daftarnya dimuat ulang
  let isi; try { isi = await ambil(`riwayat?game=${game}${tambah ? `&sebelum=${terakhir}` : ''}`) } finally { if (masih()) tombol.disabled = false }
  const { baris, lagi } = isi; if (!masih()) return
  const wadah = $('#riwayat-isi'); terakhir = baris.at(-1)?.mulai ?? terakhir; $('#riwayat-lagi').hidden = !lagi
  if (!tambah && !baris.length) return wadah.replaceChildren(el('p', { class: 'redup' }, game ? `Belum ada permainan ${NAMA[game]} yang tercatat.` : 'Belum ada permainan yang tercatat. Permainan masuk ke sini begitu dimulai.'))
  if (!tambah) wadah.replaceChildren(el('div', { class: 'gulir' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Mulai', 'Game', 'Pemain', 'Hasil'].map(t => el('th', { scope: 'col' }, t)))), el('tbody'))))
  wadah.querySelector('tbody').append(...baris.map(r => {
    const nama = o => o.nama + tandaBot(o)
    const pemain = r.orang.flatMap((o, i) => [i ? ', ' : '', el('span', { class: i === r.juara ? 'juara' : '' }, nama(o))])
    const hasil = !r.akhir ? ['Sedang berlangsung'] : r.akhir === 'berhenti' ? ['Tidak selesai', `berhenti setelah ${lama(r.lama)}`] : [r.juara === -1 ? 'Seri' : r.juara === null ? 'Selesai' : `Juara: ${nama(r.orang[r.juara])}`, lama(r.lama)]
    return el('tr', {}, el('td', {}, jam(r.mulai, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), el('td', {}, NAMA[r.game], el('small', {}, `${MODE[r.mode] ?? r.mode ?? ''}, ruang ${r.kode}`)), el('td', {}, ...pemain), el('td', {}, hasil[0], hasil[1] && el('small', {}, hasil[1])))
  }))
}
$('#saring-game').onchange = () => muat()
$('#riwayat-lagi').onclick = async () => { const ini = nomor; try { await muatRiwayat(() => ini === nomor, true) } catch (x) { if (!(x instanceof Keluar)) { $('#putus').textContent = `Data belum bisa dimuat. ${x.message}`; $('#putus').hidden = false } } }

// ---------- 4 statistik ----------
const petunjuk = $('#petunjuk')
function sebut(e, judul, L) {
  petunjuk.replaceChildren(el('b', {}, judul), ...L.map(t => el('div', {}, t))); petunjuk.hidden = false
  const r = petunjuk.getBoundingClientRect(); petunjuk.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, e.clientX + 14))}px`; petunjuk.style.top = `${Math.max(8, e.clientY - r.height - 14)}px`
}
/** Angka bulat di atas nilai tertinggi, supaya garis bantunya mudah dibaca. */
const puncak = n => { if (n <= 4) return 4; const s = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 6, 8, 10].map(k => k * s).find(k => k >= n) }
function grafik({ judul, seri, data, bawah, kepala }) {
  const atas = puncak(Math.max(...data.map(d => d.nilai.reduce((a, b) => a + b, 0)))), garis = [0, atas / 2, atas], di = v => `${v / atas * 100}%`
  const sumbu = el('div', { class: 'sumbu', 'aria-hidden': 'true' }, ...garis.map(v => { const s = el('span', {}, angka(v)); s.style.bottom = di(v); return s }))
  const batang = el('div', { class: 'batang', role: 'img', 'aria-label': `${judul}. Angkanya ada di tabel di bawah grafik.` }, ...garis.slice(1).map(v => { const h = el('hr'); h.style.bottom = di(v); return h }),
    ...data.map(d => { const tunjuk = e => sebut(e, d.nama, seri.length > 1 ? seri.map((s, i) => `${s.nama}: ${angka(d.nilai[i])}`) : [`${angka(d.nilai[0])} ${seri[0].nama}`]); return el('div', { class: 'slot', onpointermove: tunjuk, onpointerdown: tunjuk, onpointerleave: () => { petunjuk.hidden = true } }, ...d.nilai.map((v, i) => { if (!v) return null; const b = el('i'); b.style.height = di(v); b.style.background = seri[i].warna; return b })) }))
  const tabel = el('details', {}, el('summary', {}, 'Lihat angkanya'), el('div', { class: 'gulir' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, kepala), ...seri.map(s => el('th', { scope: 'col', class: 'angka' }, s.judul ?? s.nama)))), el('tbody', {}, ...data.map(d => el('tr', {}, el('td', {}, d.nama), ...d.nilai.map(v => el('td', { class: 'angka' }, angka(v)))))))))
  return el('figure', {}, el('figcaption', {}, el('h3', {}, judul), seri.length > 1 && el('div', { class: 'legenda' }, ...seri.map(s => { const i = el('i'); i.style.background = s.warna; return el('span', {}, i, s.nama) }))), el('div', { class: 'plot' }, sumbu, batang, el('div', { class: 'bawah', 'aria-hidden': 'true' }, ...bawah.map(t => el('span', {}, t)))), tabel)
}
async function muatStatistik(masih) {
  for (const b of document.querySelectorAll('#rentang button')) b.setAttribute('aria-pressed', Number(b.dataset.hari) === hari)
  const d = await ambil(`statistik?hari=${hari}`); if (!masih()) return
  const wadah = $('#statistik-isi'), jumlah = k => d.harian.reduce((a, h) => a + h[k], 0), n = GAME.reduce((a, g) => a + d.perGame[g].n, 0), kunjung = jumlah('kunjung')
  if (!d.sejak && !n) return wadah.replaceChildren(el('p', { class: 'redup' }, 'Belum ada kunjungan atau permainan yang tercatat. Pencatatan dimulai sejak halaman ini dipasang.'))
  const tebal = t => el('b', {}, t), ujung = [d.harian[0], d.harian[Math.floor((hari - 1) / 2)], d.harian.at(-1)].map(h => tanggal(h.hari))
  wadah.replaceChildren(
    el('p', { class: 'pokok' }, tebal(`${angka(kunjung)} kunjungan`), `, ${angka(jumlah('baru'))} dari perangkat baru. `, tebal(`${angka(n)} permainan`), ` dengan ${angka(d.orang)} kursi pemain, tidak termasuk bot.`),
    el('p', { class: 'redup' }, `Satu perangkat dihitung sekali sehari. ${persen(jumlah('hp'), kunjung)}% kunjungan dari HP. ${angka(jumlah('ruang'))} ruang dibuat. Sejak awal tercatat ${angka(d.total)} permainan${d.sejak ? `, mulai ${tanggal(d.sejak)}` : ''}.`),
    grafik({ judul: 'Permainan per hari', kepala: 'Tanggal', bawah: ujung, seri: GAME.map(g => ({ nama: NAMA[g], warna: `var(--${g})` })), data: d.harian.map(h => ({ nama: tanggal(h.hari), nilai: GAME.map(g => h[g]) })) }),
    el('div', { class: 'gulir' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Game'), ...['Dimainkan', 'Sampai selesai', 'Rata-rata lama'].map(t => el('th', { scope: 'col', class: 'angka' }, t)))), el('tbody', {}, ...GAME.map(g => ({ g, ...d.perGame[g] })).sort((a, b) => b.n - a.n).map(r => el('tr', {}, el('td', {}, NAMA[r.g]), el('td', { class: 'angka' }, angka(r.n)), el('td', { class: 'angka' }, r.n ? `${persen(r.tamat, r.n)}%` : '-'), el('td', { class: 'angka' }, r.tamat ? lama(r.lama / r.tamat) : '-')))))),
    el('div', { class: 'dua' },
      grafik({ judul: 'Kunjungan per hari', kepala: 'Tanggal', bawah: ujung, seri: [{ nama: 'kunjungan', judul: 'Kunjungan', warna: '#9aa4b5' }], data: d.harian.map(h => ({ nama: tanggal(h.hari), nilai: [h.kunjung] })) }),
      grafik({ judul: 'Jam mulai bermain (WIB)', kepala: 'Jam', bawah: ['00.00', '12.00', '23.00'], seri: [{ nama: 'permainan', judul: 'Permainan', warna: '#9aa4b5' }], data: d.jam.map((v, i) => ({ nama: `Pukul ${String(i).padStart(2, '0')}.00`, nilai: [v] })) })))
}
$('#rentang').onclick = e => { const n = Number(e.target.dataset.hari); if (n) { hari = n; muat() } }
addEventListener('scroll', () => { petunjuk.hidden = true }, { passive: true })

async function mulai() {
  try { const s = await ambil('status'); s.masuk ? buka() : tampilMasuk(s.siap) } catch (e) { tampilMasuk(true); $('#masuk-salah').textContent = `Server belum bisa dihubungi. ${e instanceof TypeError ? 'Periksa internetmu.' : e.message}` }
}
mulai()
