// HP pemain Adu Candi. Papan dihitung di sini lalu dilaporkan ke server; ?latihan menjalankan papan tanpa server.
import { sambung, simpanan, kunciUntuk, tetapMenyala } from '/sambungan.js'
import { putar } from './adegan.js'
import { BENTUK, bisaDi, muat } from './papan.js'
import { kenai, main, mejaBaru, periksa, pilihBalok, taruhAcak, warnaBalok, NYAWA } from './meja.js'
import { CHAT, EMOT, NAMA_KARTU, TOKOH, gambarArwah, gambarBentuk, gambarCandi, gambarIkon, gambarPapan, gambarTokoh, petakBentuk } from './gambar.js'

const $ = s => document.querySelector(s), acak = Math.random, LATIHAN = new URLSearchParams(location.search).has('latihan')
const el = (tag, isi = {}, ...anak) => { const e = Object.assign(document.createElement(tag), isi); e.append(...anak); return e }
const tombol = (teks, aksi, isi = {}) => el('button', { type: 'button', textContent: teks, onclick: aksi, ...isi })

// keadaan dari server
let kon = null, kode = null, nama = '', R = null, S = null, A = null
// keadaan di HP ini
let meja = LATIHAN ? mejaBaru(acak) : null, candiLatihan = 0, pilih = 0, seret = null, kursor = [0, 0], bidik = '', ronde = null
let sisaBalok = 10_000, lalu = performance.now(), mulaiPada = 0, beku = 0, santet = 0, abu = 0, jedaChat = 0, pilihan = []
const petak = [], bayang = $('#bayang')

const info = t => { $('#info').textContent = t }
const aku = () => R?.aku ?? -1
const sayaS = () => S?.pemain[aku()]
const namaPemain = i => R?.orang[i]?.nama ?? 'Lawan'
const bermain = () => LATIHAN ? !!meja && !meja.gugur : R?.status === 'main' && !!meja && !meja.gugur && performance.now() >= mulaiPada
const bisaTaruh = () => bermain() && !beku && !santet

// ---------- papan dan baki ----------
const pratinjau = (x, y) => pilih >= 0 && meja.tiga[pilih] !== null && bisaDi(meja.papan, meja.tiga[pilih], x, y) ? { id: meja.tiga[pilih], x, y, warna: warnaBalok(meja.tiga[pilih]) } : null
const lukis = bayangan => { if (meja) gambarPapan($('#papan'), meja.papan, bayangan) }

function gambarBaki() {
  $('#baki').replaceChildren(...meja.tiga.map((id, slot) => {
    const b = el('button', { type: 'button', disabled: id === null })
    b.dataset.slot = slot; b.setAttribute('aria-pressed', slot === pilih)
    b.setAttribute('aria-label', id === null ? 'Sudah ditaruh' : `Balok ${slot + 1}, ${petakBentuk(id).length} petak`)
    if (id !== null) { const c = gambarBentuk(id, warnaBalok(id)); c.style.width = c.width * 3 + 'px'; c.style.maxWidth = '94%'; c.style.maxHeight = '94%'; c.style.objectFit = 'contain'; if (slot === meja.pusaka) b.dataset.pusaka = ''; b.append(c) }
    b.onclick = e => { pilih = slot; tandai(); if (!e.detail) petak[kursor[1] * 10 + kursor[0]].focus() }   // detail 0: dipilih lewat keyboard
    return b
  }))
}
const tandai = () => document.querySelectorAll('#baki button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.slot === pilih))

/** Meja berubah: gambar ulang papan dan baki. */
function mejaBerubah() {
  batalSeret(); pilih = meja.tiga[pilih] != null ? pilih : meja.tiga.findIndex(id => id !== null)
  const fokus = document.activeElement?.closest('#baki') ? document.activeElement.dataset.slot : null
  lukis(); gambarBaki(); if (fokus !== null) $(`#baki [data-slot="${fokus}"]:not(:disabled)`)?.focus()
  tampil()
}
function lapor(garis = 0, pusaka = false) { kon?.kirim({ t: 'lapor', l: { meja, garis, kombo: meja.kombo, pusaka } }) }
function terapkanTaruh(r, awalan = '') {
  meja = r.meja; candiLatihan = Math.min(60, candiLatihan + r.garis); sisaBalok = 10_000
  info(awalan + (r.diganti ? `Balok tidak muat, sistem menggantinya. Sisa nyawa ${meja.nyawa}.` : r.garis ? `${r.garis} garis selesai.` : 'Balok ditaruh.'))
  lapor(r.garis, r.pusaka); mejaBerubah()
}
function taruhDi(x, y) {
  if (!bisaTaruh()) return
  if (pilih < 0 || meja.tiga[pilih] === null) return info('Pilih balok dulu.')
  const r = main(meja, pilih, x, y, acak)
  if (!r) return info('Balok tidak muat di petak itu.')
  terapkanTaruh(r)
}

// petak: satu titik Tab, panah memindah
for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) {
  const b = el('button', { type: 'button', tabIndex: x || y ? -1 : 0, ariaLabel: `Baris ${y + 1} kolom ${x + 1}` })
  b.dataset.x = x; b.dataset.y = y
  b.onclick = () => taruhDi(x, y)
  b.onfocus = () => { petak[kursor[1] * 10 + kursor[0]].tabIndex = -1; kursor = [x, y]; b.tabIndex = 0; lukis(pratinjau(x, y)) }
  b.onblur = () => lukis()
  petak.push(b); $('#petak').append(b)
}
$('#petak').addEventListener('keydown', e => {
  const arah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!arah) return
  e.preventDefault(); petak[Math.max(0, Math.min(7, kursor[1] + arah[1])) * 10 + Math.max(0, Math.min(9, kursor[0] + arah[0]))].focus()
})

// seret: bayangan digambar di atas jari supaya tidak tertutup
function batalSeret() { if (seret?.aktif) lukis(); seret = null; bayang.hidden = true }
$('#baki').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return
  pilih = +b.dataset.slot; tandai(); seret = { x0: e.clientX, y0: e.clientY, aktif: false, petak: null }
})
addEventListener('pointermove', e => {
  if (!seret) return
  if (!seret.aktif && Math.hypot(e.clientX - seret.x0, e.clientY - seret.y0) < 8) return
  const id = meja.tiga[pilih], P = petakBentuk(id), w = Math.max(...P.map(p => p[0])) + 1, h = Math.max(...P.map(p => p[1])) + 1
  const papan = $('#papan').getBoundingClientRect(), sisi = papan.width / 10, kiri = e.clientX - w * sisi / 2, atas = e.clientY - (h + 1) * sisi
  if (!seret.aktif) { seret.aktif = true; const c = gambarBentuk(id, warnaBalok(id)); bayang.width = c.width; bayang.height = c.height; bayang.getContext('2d').drawImage(c, 0, 0); bayang.hidden = false }
  bayang.style.width = w * sisi + 'px'; bayang.style.transform = `translate(${kiri}px, ${atas}px)`
  const calon = pratinjau(Math.round((kiri - papan.x) / sisi), Math.round((atas - papan.y) / sisi))
  seret.petak = calon && [calon.x, calon.y]; lukis(calon)
})
addEventListener('pointerup', () => { const s = seret; batalSeret(); if (s?.aktif && s.petak) taruhDi(...s.petak) })
addEventListener('pointercancel', batalSeret)

// ---------- tampilan ----------
function layar(id) { for (const l of document.querySelectorAll('.layar')) l.hidden = l.id !== id; if (id !== 'main') { batalSeret(); $('#biru').hidden = true } }
/** Bangun ulang isi hanya bila datanya berubah, supaya fokus tidak hilang setiap kabar dari server. */
function bangun(wadah, tanda, buat) {
  if (wadah.dataset.tanda === tanda) return
  const fokus = wadah.contains(document.activeElement) ? document.activeElement.dataset.id : null
  wadah.dataset.tanda = tanda; wadah.replaceChildren(...buat())
  if (fokus) wadah.querySelector(`[data-id="${fokus}"]:not(:disabled)`)?.focus()
}
const kanvasTokoh = k => { const c = el('canvas'); c.setAttribute('aria-hidden', 'true'); gambarTokoh(c, TOKOH[k].id); return c }
const ketua = () => !!R && R.ketua === aku()

function tampil() {
  if (LATIHAN) { layar('main'); return tampilMain() }
  if (!R || aku() < 0 || !kon) return layar('gabung')
  if (R.status === 'lobi') { layar('tunggu'); return tampilTunggu() }
  if (R.status === 'karakter') { layar('pilih'); return tampilPilih() }
  if (R.status === 'selesai') { layar('hasil'); return tampilHasil() }
  if (!meja) return
  if (meja.gugur) { layar('arwah'); const k = R.orang[aku()].karakter; if (k !== null) gambarArwah($('#roh'), TOKOH[k].id); return }
  layar('main'); tampilMain()
}
function tampilTunggu() {
  $('#judul-tunggu').textContent = `Ruang ${kode}`
  bangun($('#daftar-orang'), JSON.stringify([R.orang, R.ketua, ketua()]), () => R.orang.map((o, i) => el('li', {},
    el('span', { textContent: `${o.nama}${i === aku() ? ' (kamu)' : ''}${o.bot ? ' (bot)' : ''}${i === R.ketua ? ', ketua' : ''}${o.ada ? '' : ', terputus'}` }),
    ...(o.bot && ketua() ? [tombol('Hapus', () => kon.kirim({ t: 'hapusBot', nama: o.nama }), { ariaLabel: `Hapus ${o.nama}` })] : []))))
  bangun($('#atur'), JSON.stringify([ketua(), R.mode, R.orang.length, R.orang.filter(o => o.bot).length]), () => {
    if (!ketua()) return []
    const mode = (m, teks) => { const b = tombol(teks, () => kon.kirim({ t: 'atur', mode: m })); b.setAttribute('aria-pressed', R.mode === m); b.dataset.id = m; return b }
    const bot = tombol('Tambah bot', () => kon.kirim({ t: 'tambahBot' }), { disabled: R.orang.length >= 5 || R.orang.filter(o => o.bot).length >= 4 }), mulai = tombol('Mulai', () => kon.kirim({ t: 'mulai' }), { disabled: R.orang.length < 2, className: 'utama' })
    bot.dataset.id = 'bot'; mulai.dataset.id = 'mulai'
    return [el('div', { className: 'baris' }, mode('santai', 'Santai, 30 candi'), mode('gelut', 'Gelut, 60 candi')), bot, mulai]
  })
  $('#ket-tunggu').textContent = ketua() ? (R.orang.length < 2 ? 'Butuh paling sedikit 2 pemain. Ajak keluarga atau tambah bot.' : 'Tekan Mulai bila semua sudah masuk.') : `Mode ${R.mode === 'gelut' ? 'Gelut' : 'Santai'}. Tunggu ${namaPemain(R.ketua)} memulai.`
}
// tombol dibuat sekali lalu diperbarui di tempat: ketukan tidak hilang saat pemain lain memilih di saat yang sama
function tampilPilih() {
  const wadah = $('#daftar-tokoh')
  if (!wadah.children.length) wadah.replaceChildren(...TOKOH.map((t, k) => {
    const b = el('button', { type: 'button', onclick: () => kon.kirim({ t: 'karakter', n: k }) }, kanvasTokoh(k), el('b', { textContent: t.nama }), el('span'))
    b.dataset.tokoh = k; return b
  }))
  TOKOH.forEach((t, k) => {
    const oleh = R.orang.findIndex(o => o.karakter === k), lain = oleh >= 0 && oleh !== aku(), b = wadah.children[k]
    b.disabled = lain; b.lastChild.textContent = lain ? `Dipakai ${namaPemain(oleh)}` : `${t.skill}: ${t.efek}`; b.setAttribute('aria-pressed', oleh === aku())
  })
}
function tampilMain() {
  const s = sayaS(), target = LATIHAN ? 60 : S?.target ?? 30, candi = LATIHAN ? candiLatihan : s?.candi ?? 0, k = LATIHAN ? null : R.orang[aku()]?.karakter
  $('#namaku').textContent = LATIHAN ? 'Latihan' : namaPemain(aku())
  $('#wajah').hidden = k == null; if (k != null) gambarTokoh($('#wajah'), TOKOH[k].id)
  const bermahkota = !LATIHAN && S?.mahkota === aku()
  bangun($('#candi'), `${candi}/${target}/${bermahkota}`, () => { const i = bermahkota ? gambarIkon('mahkota') : null; if (i) { i.removeAttribute('aria-hidden'); i.setAttribute('role', 'img'); i.setAttribute('aria-label', 'bermahkota') } return [`candi ${candi}/${target}`, ...(i ? [i] : [])] })
  gambarCandi($('#gambar-candi'), candi, target)
  const nyawa = $('#nyawa'); nyawa.setAttribute('aria-label', `Nyawa ${meja.nyawa} dari ${NYAWA}`)
  bangun(nyawa, String(meja.nyawa), () => Array.from({ length: NYAWA }, (_, n) => { const c = gambarIkon('nyawa'); if (n >= meja.nyawa) c.className = 'habis'; return c }))
  $('#serang').hidden = LATIHAN
  if (!LATIHAN) return tampilSerang()
  const gugur = $('#gugur'); if (gugur.hidden !== meja.gugur) return
  gugur.hidden = !meja.gugur; if (meja.gugur) { $('#ket-gugur').textContent = `Tidak ada balok yang muat dan nyawamu habis. Candimu ${candi} tingkat.`; $('#lagi').focus() }
}

// ---------- serangan, power up, chat ----------
function tampilSerang() {
  const s = sayaS(); if (!s || !R || aku() < 0) return
  const k = R.orang[aku()].karakter; if (k === null) return
  const t = TOKOH[k], penuh = s.cakra >= 100, kartu = A?.kartu ?? null
  $('.cakra').classList.toggle('penuh', penuh); $('.cakra i').style.width = s.cakra + '%'; $('.cakra b').textContent = penuh ? 'Cakra penuh' : `Cakra ${s.cakra}`
  const skill = $('#skill'); skill.disabled = !penuh || !!santet || !!beku; skill.classList.toggle('utama', !skill.disabled); skill.setAttribute('aria-pressed', bidik === 'skill')
  bangun(skill.firstElementChild, 'ikon', () => [gambarIkon('cakra')]); skill.querySelector('small').textContent = s.perisai ? `${t.skill} terpasang` : penuh ? t.skill : `${t.skill} (${s.cakra}/100)`
  const bk = $('#kartu'); if (!kartu && bidik === 'kartu') bidik = ''
  bk.disabled = !kartu || !!beku; bk.setAttribute('aria-label', kartu ? `Kartu ${NAMA_KARTU[kartu]}` : 'Belum punya kartu serangan'); bk.setAttribute('aria-pressed', bidik === 'kartu'); bk.style.borderColor = kartu === 'kala' ? 'var(--jingga)' : ''
  bangun(bk, String(kartu), () => kartu ? [gambarIkon(kartu)] : [el('span', { textContent: 'Kartu' })])
  const bc = $('#chat'), tunggu = Math.ceil(jedaChat / 1000); bc.disabled = tunggu > 0; bc.setAttribute('aria-label', tunggu ? `Chat, tunggu ${tunggu} detik` : 'Chat')
  bangun(bc, String(tunggu), () => tunggu ? [el('b', { textContent: tunggu })] : [gambarIkon('chat')])
  tampilSasaran(s, kartu)
}
function tampilSasaran(s, kartu) {
  if (bidik === 'skill' && s.cakra < 100) bidik = ''
  const lawan = [...S.pemain.keys()].filter(i => i !== aku() && !S.pemain[i].gugur)
  const judul = bidik === 'skill' ? 'Keris Gandring ke:'
    : bidik === 'kartu' ? (kartu === 'kala' ? 'Amuk Batara Kala kena semua lawan' : `${NAMA_KARTU[kartu]} ke:`)
    : s.simpanan ? `Kirim ${s.simpanan} puing${s.roboh ? ' dan robohkan candi' : ''} ke:`
    : s.roboh ? 'Robohkan candi milik:' : ''
  const wadah = $('#sasaran'); wadah.hidden = !judul || !lawan.length; if (wadah.hidden) return
  $('#judul-sasaran').textContent = judul
  bangun(wadah.lastElementChild, JSON.stringify([bidik, kartu, lawan, S.mahkota, R.orang.map(o => o.nama)]), () => {
    if (bidik === 'kartu' && kartu === 'kala') { const b = tombol('Lepaskan', () => { bidik = ''; kon.kirim({ t: 'kartu' }) }, { className: 'utama' }); b.dataset.id = 'lepas'; return [b] }
    return lawan.map(i => { const b = tombol(namaPemain(i) + (S.mahkota === i ? ' (mahkota)' : ''), () => serang(i)); b.dataset.id = i; return b })
  })
}
function serang(ke) {
  kon.kirim({ t: bidik === 'skill' ? 'skill' : bidik === 'kartu' ? 'kartu' : 'kirim', ke })
  bidik = ''; tampilSerang()
}
$('#skill').onclick = () => {
  const s = sayaS(); if (!s || s.cakra < 100) return
  const id = TOKOH[R.orang[aku()].karakter].id
  if (id === 'arok') { bidik = bidik === 'skill' ? '' : 'skill'; info(bidik ? 'Pilih lawan di bawah.' : 'Power up dibatalkan.'); return tampilSerang() }
  if (id === 'gunadharma') return bukaBiru()
  kon.kirim({ t: 'skill' })
}
$('#kartu').onclick = () => { bidik = bidik === 'kartu' ? '' : 'kartu'; info(!bidik ? 'Kartu batal dipakai.' : A.kartu === 'kala' ? 'Tekan Lepaskan di bawah.' : 'Pilih lawan di bawah.'); tampilSerang() }

const tutupChat = () => { $('#pilih-chat').hidden = true; $('#chat').setAttribute('aria-expanded', false) }
function kirimChat(i) { tutupChat(); kon.kirim({ t: 'chat', i }); jedaChat = 5000; info(i < EMOT.length ? `Emot ${EMOT[i][1].toLowerCase()} muncul di TV.` : `"${CHAT[i - EMOT.length]}" muncul di TV.`); tampilSerang() }
$('#chat').onclick = () => { const buka = $('#pilih-chat').hidden; $('#pilih-chat').hidden = !buka; $('#chat').setAttribute('aria-expanded', buka); if (buka) $('#pilih-chat button').focus() }
$('#pilih-chat').append(...EMOT.map(([ikon, teks], i) => el('button', { type: 'button', ariaLabel: teks, onclick: () => kirimChat(i) }, gambarIkon(ikon))), ...CHAT.map((teks, i) => tombol(teks, () => kirimChat(EMOT.length + i), { className: 'teks' })))
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  if (!$('#pilih-chat').hidden) { tutupChat(); $('#chat').focus() } else if (!$('#biru').hidden) { $('#biru').hidden = true; $('#skill').focus() } else if (bidik) { bidik = ''; tampil() }
})

// ---------- Cetak Biru: pilih tiga bentuk yang muat ----------
function bukaBiru() {
  pilihan = []; $('#biru').hidden = false
  $('#bentuk').replaceChildren(...[...BENTUK.keys()].filter(id => muat(meja.papan, id)).map(id => {
    const c = gambarBentuk(id, warnaBalok(id)); c.style.width = c.width * 1.1 + 'px'
    const b = el('button', { type: 'button', onclick: () => { if (pilihan.length < 3) pilihan.push(id); isiBiru() } }, c, el('b')); b.dataset.bentuk = id; return b
  }))
  isiBiru(); $('#bentuk button').focus()
}
function isiBiru() {
  for (const b of $('#bentuk').children) {
    const id = +b.dataset.bentuk, n = pilihan.filter(x => x === id).length
    b.querySelector('b').textContent = n || ''; b.setAttribute('aria-label', `Bentuk nomor ${id + 1}, ${petakBentuk(id).length} petak${n ? `, dipilih ${n} kali` : ''}`)
  }
  $('#ket-biru').textContent = pilihan.length < 3 ? `Pilih ${3 - pilihan.length} balok lagi.` : 'Tiga balok siap.'; $('#biru-pakai').disabled = pilihan.length < 3
  if (pilihan.length === 3) $('#biru-pakai').focus()
}
$('#biru-batal').onclick = () => { $('#biru').hidden = true; $('#skill').focus() }
$('#biru-pakai').onclick = () => { $('#biru').hidden = true; kon.kirim({ t: 'skill', balok: pilihan }) }

// ---------- hasil dan arwah ----------
function tampilHasil() {
  const H = R.hasil; if (!H) return
  $('#kala').hidden = true
  $('#judul-hasil').textContent = H.menang === 'seri' ? 'Seri' : `${namaPemain(H.menang)} menang`
  const target = R.mode === 'gelut' ? 60 : 30
  bangun($('#peringkat'), JSON.stringify([H, R.orang.map(o => o.nama)]), () => [...H.pemain.keys()].sort((a, b) => Number(b === H.menang) - Number(a === H.menang) || H.pemain[b].candi - H.pemain[a].candi).map(i => {
    const c = el('canvas'); c.setAttribute('aria-hidden', 'true'); gambarCandi(c, H.pemain[i].candi, target)
    return el('li', {}, c, el('span', { textContent: `${namaPemain(i)}: candi ${H.pemain[i].candi}/${target}${H.pemain[i].gugur ? ', gugur' : ''}` }))
  }))
  bangun($('#lanjut-hasil'), String(ketua()), () => ketua()
    ? [el('div', { className: 'baris' }, tombol('Main lagi', () => kon.kirim({ t: 'lagi' }), { className: 'utama' }), tombol('Ke ruang tunggu', () => kon.kirim({ t: 'lobi' })))]
    : [el('p', { textContent: `Tunggu ${namaPemain(R.ketua)} memulai lagi.` })])
}
for (const b of document.querySelectorAll('#arwah [data-arah]')) b.onclick = () => kon.kirim({ t: 'arwah', arah: b.dataset.arah })
$('#keluar-lobi').onclick = () => { kon.kirim({ t: 'keluar' }); kon.tutup(); kon = null; R = null; simpanan.taruh('candi-kode', ''); tampil() }

// ---------- kabar dari server ----------
function kabar(m) {
  const saya = aku()
  if (m.t === 'awas') {
    const apa = m.jenis === 'puing' ? (m.n ? `${m.n} puing` : 'Robohan candi') : NAMA_KARTU[m.jenis]
    if (m.ke === saya) info(m.dari === saya ? `${apa} dari kerismu sendiri datang.` : `${apa} dari ${namaPemain(m.dari)} datang!${m.jenis === 'puing' ? ' Hapus garis untuk mengurangi.' : ''}`)
    else if (m.dari === saya) info(`${apa} meluncur ke ${namaPemain(m.ke)}.`)
    return
  }
  if (m.t === 'kena') {
    if (m.ke !== saya) { if (m.dari === saya) info(`${namaPemain(m.ke)} terkena.`); return }
    if (m.jenis === 'gunung') { abu = m.lama; info(`Gunung Meletus dari ${namaPemain(m.dari)}.`) }
    else if (m.jenis === 'santet') { santet = m.lama; batalSeret(); info(`Santet dari ${namaPemain(m.dari)}: beku 3 detik.`) }
    else {
      const hasil = kenai(meja, { jenis: m.jenis, n: m.n }, acak); meja = hasil.meja
      info(`${m.jenis === 'jin' ? 'Pasukan Jin mengosongkan dua baris bawah.' : `Kena ${m.jenis === 'puing' ? 'puing' : NAMA_KARTU[m.jenis]} dari ${namaPemain(m.dari)}.`}${m.roboh ? ` Candimu roboh ${m.roboh} tingkat.` : ''}${hasil.diganti ? ' Balok diganti sistem.' : ''}`)
      lapor(); mejaBerubah()
    }
    return tampil()
  }
  if (m.t === 'skill') {
    const t = TOKOH.find(t => t.id === m.tokoh)
    if (m.dari !== saya) return info(`${namaPemain(m.dari)} memakai ${t.skill}.`)
    info(`${t.skill} dipakai.`)
    if (m.tokoh === 'gunadharma') { meja = periksa(pilihBalok(meja, m.balok), acak).meja; sisaBalok = 10_000; lapor(); mejaBerubah() }
    return
  }
  if (m.t === 'genderang') return info('Genderang Perang! Sebentar lagi 5 detik per balok.')
  if (m.t === 'kala') {
    const turun = m.rontok[saya] ?? 0, s = sayaS(), target = S?.target ?? 30
    beku = m.lama; bidik = ''; $('#biru').hidden = true; tutupChat(); batalSeret()
    $('#kala').hidden = false
    putar($('#adegan-kala'), m.dari === saya ? 'hp-kala-pemilik' : 'hp-kala-korban', { pelaku: m.dari, korban: saya, target, sisa: S?.sisa ?? 0, pemain: R.orang.map((o, i) => ({ nama: o.nama, candi: S?.pemain[i]?.candi ?? 0, rontok: m.rontok[i] ?? 0 })) })
    $('#ket-kala').textContent = m.dari === saya ? 'Kartumu menghantam semua lawan. Candimu aman. Waktu berhenti.' : turun ? `${namaPemain(m.dari)} melepas Batara Kala. Candimu roboh ${turun} tingkat.` : `${namaPemain(m.dari)} melepas Batara Kala. Candimu aman.`
  }
}

function pesan(m) {
  if (m.t === 'tolak') { $('#ket-gabung').textContent = m.sebab; if (aku() < 0) { kon.tutup(); kon = null; R = null; tampil() } return }
  if (m.t === 'tutup') { kon.tutup(); kon = null; R = null; simpanan.taruh('candi-kode', ''); $('#ket-gabung').textContent = m.sebab === 'pindah' ? 'Ruang ini dibuka di tab lain.' : 'Ruang tidak ditemukan. Cek kode di layar TV.'; return tampil() }
  if (m.t === 'ruang') {
    R = m
    if (aku() >= 0) simpanan.taruh('candi-kode', kode)
    if (R.status === 'main') mulaiPada = performance.now() + R.hitung
    else { meja = null; ronde = null; A = null; S = null; $('#kala').hidden = true; $('#hitung').hidden = true }
    return tampil()
  }
  if (m.t === 'ronde') { S = m; beku = m.beku; if (!beku) $('#kala').hidden = true; return tampil() }
  if (m.t === 'aku') {
    A = m
    if (m.main !== ronde) { ronde = m.main; sisaBalok = 10_000; santet = abu = 0; bidik = ''; info('Seret balok ke papan, atau ketuk balok lalu petaknya.') }
    if (m.meja) { meja = m.meja; mejaBerubah() }
    return tampil()
  }
  if (meja && R) kabar(m)
}

// ---------- jam ----------
function detak() {
  const kini = performance.now(), ms = kini - lalu; lalu = kini
  if (jedaChat > 0) { jedaChat = Math.max(0, jedaChat - ms); if (!LATIHAN && R?.status === 'main') tampilSerang() }
  const hitung = !LATIHAN && R?.status === 'main' ? Math.ceil((mulaiPada - kini) / 1000) : 0
  $('#hitung').hidden = hitung <= 0; if (hitung > 0) $('#hitung b').textContent = hitung
  if (!bermain()) return
  if (beku) { beku = Math.max(0, beku - ms); if (!beku) $('#kala').hidden = true; return }
  santet = Math.max(0, santet - ms); abu = Math.max(0, abu - ms)
  $('#kunci').hidden = !santet; if (santet) $('#kunci b').textContent = `Santet! Beku ${Math.ceil(santet / 1000)}`
  $('#abu').hidden = !abu
  // Genderang Perang: 5 detik per balok, kecuali yang sedang kebal
  const genderang = !LATIHAN && !!S?.genderang && !sayaS()?.kebal, batas = genderang ? 5000 : 10_000
  sisaBalok = Math.min(sisaBalok, batas) - ms
  $('.waktu').classList.toggle('genderang', genderang)
  $('.waktu i').style.width = Math.max(0, sisaBalok) / 100 + '%'; $('#sisa').textContent = `Taruh dalam ${Math.max(0, Math.ceil(sisaBalok / 1000))} detik`
  if (sisaBalok > 0) return
  const r = taruhAcak(meja, acak)
  if (r) terapkanTaruh(r, 'Waktu habis. ')
  else { meja = periksa(meja, acak).meja; sisaBalok = batas; lapor(); mejaBerubah() }
}
setInterval(detak, 200)

// ---------- masuk ----------
const kodePath = location.pathname.match(/\/gabung\/([A-Za-z]{4})\/?$/)?.[1].toUpperCase() ?? ''
function sambungkan() {
  kon = sambung({ kode, jenis: 'hp', kunci: kunciUntuk('pemain'), api: 'candi', pesan, sinyal: n => { $('#putus').hidden = n !== 0 }, terhubung: () => kon.kirim({ t: 'gabung', nama }) })
  history.replaceState(null, '', `/adu-candi/gabung/${kode}`); tetapMenyala()
}
$('#form').onsubmit = async e => {
  e.preventDefault()
  const ket = $('#ket-gabung'), n = $('#nama').value.trim(), k = $('#kode').value.trim().toUpperCase()
  if (!n || !/^[A-Z]{4}$/.test(k)) return ket.textContent = 'Isi nama dan 4 huruf kode ruang.'
  ket.textContent = 'Menghubungi ruang...'; $('#masuk').disabled = true
  const ada = await fetch(`/api/candi/${k}`).then(r => r.json()).then(j => j.ada, () => null)
  $('#masuk').disabled = false
  if (!ada) return ket.textContent = ada === null ? 'Server tidak terjangkau. Periksa WiFi, lalu coba lagi.' : 'Ruang tidak ditemukan. Cek kode di layar TV.'
  ket.textContent = ''; kon?.tutup(); nama = n; kode = k; simpanan.taruh('nama', n); sambungkan()
}

$('#lagi').onclick = () => { meja = mejaBaru(acak); candiLatihan = 0; pilih = 0; sisaBalok = 10_000; info('Seret balok ke papan, atau ketuk balok lalu petaknya.'); mejaBerubah() }
window.UJI = {
  meja: () => meja,
  siap: () => bermain() && $('#hitung').hidden,
  kirim: m => kon.kirim(m),
  atur(m) { meja = periksa(m, acak).meja; sisaBalok = 10_000; lapor(); mejaBerubah() },
  habiskan() { sisaBalok = 0; detak() },
}

if (LATIHAN) mejaBerubah()
else {
  nama = simpanan.ambil('nama') ?? ''; $('#nama').value = nama; $('#kode').value = kodePath
  // halaman dimuat ulang di tengah permainan: langsung masuk lagi
  if (kodePath && nama && simpanan.ambil('candi-kode') === kodePath) { kode = kodePath; sambungkan() }
  tampil()
}
