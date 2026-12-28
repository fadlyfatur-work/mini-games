// Layar utama (TV) Adu Candi: ruang tunggu, arena semua papan, dan hasil. Aturan permainan ada di server.
import qrcode from '/vendor/qrcode.js'
import { batasBalok } from './papan.js'
import { NYAWA, NYAWA_MAKS } from './meja.js'
import { suara } from './suara.js'
import { hentikan, putar, KARTU_ADEGAN, SKILL_ADEGAN } from './adegan.js'
import { sambung, simpanan, kunciUntuk, tetapMenyala, pindahLayar } from '/sambungan.js'
import { CHAT, EMOT, NAMA_KARTU, TOKOH, deretCandi, gambarArwah, gambarCandi, gambarIkon, gambarPapan, gambarTokoh } from './gambar.js'

const $ = s => document.querySelector(s)
const el = (tag, isi = {}, ...anak) => { const e = Object.assign(document.createElement(tag), isi); e.append(...anak); return e }
const RONDE = 600_000, LEBAR = 960, TINGGI = 540

let kon = null, kode = null, R = null, S = null, main = null, pemilik = null, nanti = {}
let panel = [], arwah = new Map(), waktuSpanduk = 0

const nama = i => R?.orang[i]?.nama ?? 'Pemain'
const tokoh = i => TOKOH[R?.orang[i]?.karakter]
const muka = (k, kelas = 'muka') => { const c = el('canvas', { className: kelas }); c.setAttribute('aria-hidden', 'true'); if (k) gambarTokoh(c, k.id); return c }
const target = () => S?.target ?? (R?.mode === 'gelut' ? 60 : 30)

// panggung 960 x 540 diperbesar mengikuti jendela
const ukur = () => document.documentElement.style.setProperty('--skala', Math.min(innerWidth / LEBAR, innerHeight / TINGGI))
addEventListener('resize', ukur); ukur()

function layar(id) { for (const l of document.querySelectorAll('.layar')) l.hidden = l.id !== id }

// ---------- ruang tunggu dan pilih tokoh ----------
function tampilLobi() {
  const tuan = R.tuan, orang = R.orang, bot = orang.filter(o => o.bot).length
  const tanda = JSON.stringify([orang.map(o => [o.nama, o.ada, o.bot]), R.ketua, tuan])
  if ($('#daftar').dataset.tanda !== tanda) {
    $('#daftar').dataset.tanda = tanda
    $('#daftar').replaceChildren(...orang.map((o, i) => el('li', {}, el('span', { textContent: `${o.nama}${o.bot ? ' (bot)' : ''}${i === R.ketua ? ', ketua' : ''}${o.ada ? '' : ', terputus'}` }),
      ...(o.bot && tuan ? [el('button', { type: 'button', textContent: 'Hapus', ariaLabel: `Hapus ${o.nama}`, onclick: () => kon.kirim({ t: 'hapusBot', nama: o.nama }) })] : []))))
  }
  for (const b of document.querySelectorAll('[data-mode]')) { b.setAttribute('aria-pressed', b.dataset.mode === R.mode); b.disabled = !tuan }
  $('#ket-mode').textContent = `Candi ${R.mode === 'gelut' ? 60 : 30}, ${batasBalok(R.mode) / 1000} detik per balok, ${NYAWA[R.mode]} nyawa, ${R.mode === 'gelut' ? 'balok diganti tiap tiga.' : 'balok langsung diganti.'}`
  $('#tambah').disabled = !tuan || orang.length >= 5 || bot >= 4
  const cukup = orang.length >= 2 && bot < orang.length
  $('#mulai-main').disabled = !tuan || !cukup
  $('#ket-lobi').textContent = !tuan ? 'Layar ini hanya menonton. Ketua memulai dari HP.' : cukup ? `${orang.length} dari 5 pemain. Ketua juga bisa memulai dari HP.` : orang.length && bot === orang.length ? 'Perlu paling sedikit 1 orang yang ikut dari HP.' : 'Perlu paling sedikit 2 pemain. Ajak keluarga atau tambah bot.'
}
function tampilKarakter() {
  $('#tokoh').replaceChildren(...TOKOH.map((t, k) => {
    const oleh = R.orang.findIndex(o => o.karakter === k)
    return el('li', { className: oleh < 0 ? '' : 'diambil' }, muka(t), el('div', {}, el('b', { textContent: t.nama }), el('em', { textContent: oleh < 0 ? `${t.skill}: ${t.efek}` : `Dipilih ${nama(oleh)}` })))
  }))
  const panduan = R.status === 'panduan', belum = R.orang.filter(o => !o.paham && !o.bot)
  $('#judul-karakter').textContent = panduan ? 'Tekan Siap di HP' : 'Pilih ksatriamu di HP'
  $('#siapa').replaceChildren(...R.orang.map((o, i) => {
    const siap = !!(o.paham || o.bot), tanda = el('i', { className: 'tanda' }, gambarIkon(siap ? 'centang' : 'tunggu'))
    tanda.setAttribute('role', 'img'); tanda.setAttribute('aria-label', siap ? 'Siap' : 'Belum siap')
    const li = el('li', {}, muka(tokoh(i)), el('span', { textContent: o.nama }), tanda); li.dataset.siap = siap; return li
  }))
  $('#paham-tv').textContent = panduan && belum.length ? `Menunggu ${belum.map(o => o.nama).join(', ')}.` : ''
  $('#ke-lobi').hidden = !R.tuan
}

// ---------- arena ----------
// per jumlah pemain: susunan, panel per baris, lebar dan tinggi panel, sisi petak, lebar menara, lebar hati. Lebar panel mengisi 944 px
const SUSUN = {
  2: ['tinggi', 2, 466, 472, 40, 46, 20],   // papan besar, deretan candi dan keadaan di bawahnya
  3: ['tinggi', 3, 308, 446, 30, 48, 18],
  4: ['samping', 2, 466, 230, 28, 27, 16],  // dua baris, deretan candi di samping papan
  5: ['sisi', 3, 309, 232, 22, 25, 13],     // candi tiga per baris di sisi papan
}
function bangunArena() {
  const n = R.orang.length, [susun, perBaris, lebar, tinggi, sel, menara, hati] = SUSUN[n] ?? SUSUN[5], barisan = Math.ceil(n / perBaris)
  const sela = (944 - perBaris * lebar) / (perBaris - 1), atas = 62 + (474 - barisan * tinggi - (barisan - 1) * 6) / 2
  const a = $('#arena'); a.dataset.susun = susun; a.dataset.n = n
  for (const [k, v] of [['--lebar-papan', sel * 10], ['--menara', menara], ['--hati', hati]]) a.style.setProperty(k, v + 'px')
  for (const r of arwah.values()) r.el.remove()
  arwah = new Map(); nanti = {}; pemilik = null; $('#spanduk').hidden = true; hentikan($('#adegan')); $('#adegan').hidden = true
  panel = R.orang.map((o, i) => {
    const baris = Math.floor(i / perBaris), isiBaris = Math.min(perBaris, n - baris * perBaris)
    const kiri = 8 + (i % perBaris) * (lebar + sela) + (perBaris - isiBaris) * (lebar + sela) / 2
    const P = {
      kotak: el('div', { className: 'pemain' }), tingkat: el('span', { className: 'tingkat' }), mahkota: gambarIkon('mahkota'), papan: el('canvas', { width: 80, height: 64 }),
      lapis: el('div', { className: 'lapis' }), menara: el('div', { className: 'menara' }), keadaan: el('div', { className: 'keadaan' }), nyawa: el('div', { className: 'nyawa' }), cakra: el('div', { className: 'cakra' }),
    }
    P.mahkota.className = 'mahkota'; P.mahkota.removeAttribute('aria-hidden'); P.mahkota.setAttribute('role', 'img'); P.mahkota.setAttribute('aria-label', 'bermahkota')
    P.papan.setAttribute('role', 'img'); P.papan.setAttribute('aria-label', `Papan ${o.nama}`); P.menara.setAttribute('role', 'img'); P.menara.setAttribute('aria-label', `Candi ${o.nama}`)
    P.lapis.append(P.papan); P.cakra.append(el('i'), el('b'))
    P.kotak.style.cssText = `left:${kiri}px;top:${atas + baris * (tinggi + 6)}px;width:${lebar}px;height:${tinggi}px`
    P.kotak.append(el('div', { className: 'nama' }, muka(tokoh(i)), el('b', { textContent: o.nama }), P.mahkota, P.tingkat), el('div', { className: 'isi' }, P.lapis, P.menara, P.keadaan), P.cakra)
    return P
  })
  $('#papan-papan').replaceChildren(...panel.map(P => P.kotak)); $('#hias').replaceChildren()
}

/** Jeda, akhiri, dan lihat pemenang hanya di layar tuan rumah. */
function tampilKendali() {
  const jeda = !!R.jeda
  $('#kendali').hidden = !R.tuan; $('#jeda').hidden = jeda
  $('#pemenang').hidden = jeda || !S?.tinggalBot
  const d = $('#dijeda'), baru = jeda && d.hidden; d.hidden = !jeda
  $('#lanjutkan').hidden = !R.tuan; $('#ket-jeda').textContent = R.tuan ? 'Waktu dan papan berhenti. Ketua juga bisa melanjutkan dari HP.' : 'Menunggu permainan dilanjutkan.'
  if (baru && R.tuan) $('#lanjutkan').focus()
}
const gugurTadi = []   // per kursi, supaya bunyi gugur hanya saat berubah (bukan saat halaman dimuat ulang)
function tampilArena() {
  if (!S || !panel.length || S.main !== main) return
  tampilKendali()
  const s = Math.max(0, Math.ceil(S.sisa / 1000)); $('#waktu').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  langit(S.jam / RONDE)
  $('#arena').classList.toggle('beku', S.beku > 0)
  S.pemain.forEach((p, i) => {
    const P = panel[i]; if (!P) return
    P.tingkat.textContent = `candi ${p.candi}/${target()}`
    P.kotak.classList.toggle('mahkota', S.mahkota === i); P.kotak.classList.toggle('gugur', p.gugur); P.kotak.classList.toggle('pemilik', S.beku > 0 && pemilik === i)
    P.mahkota.style.display = S.mahkota === i ? '' : 'none'
    gambarPapan(P.papan, p.papan); deretCandi(P.menara, p.candi, R.mode); P.menara.setAttribute('aria-label', `Candi ${nama(i)}: ${p.candi} dari ${target()}`)
    P.cakra.classList.toggle('penuh', p.cakra >= 100); P.cakra.firstChild.style.width = p.cakra + '%'; P.cakra.lastChild.textContent = p.cakra >= 100 ? 'Cakra penuh' : `Cakra ${p.cakra}`
    P.nyawa.replaceChildren(...Array.from({ length: Math.max(p.nyawa, NYAWA[R.mode]) }, (_, n) => n).map(n => { const c = gambarIkon('nyawa'); if (n >= p.nyawa) c.className = 'habis'; return c }))
    P.nyawa.setAttribute('role', 'img'); P.nyawa.setAttribute('aria-label', `Nyawa ${p.nyawa} dari ${NYAWA_MAKS}`)
    const puing = p.antre.filter(q => q.jenis === 'puing').reduce((a, q) => a + q.n, 0)
    const teks = [puing && `Puing ${puing}`, ...p.antre.filter(q => q.jenis !== 'puing').map(q => NAMA_KARTU[q.jenis]), p.kebal > 0 && 'Kebal', p.perisai && 'Perisai', p.adaKartu && 'Punya kartu'].filter(Boolean)
    P.keadaan.replaceChildren(...teks.map(t => el('p', { textContent: t })), P.nyawa)
    tampilLapis(i, p.gugur)
    if (gugurTadi[i] === false && p.gugur) suara.bunyi('gugur')
    gugurTadi[i] = p.gugur
    if (p.gugur && !p.tanya) bangkit(i)
  })
}
/** Tutupan di atas satu papan: gugur, santet, abu Gunung Meletus, atau tingkat yang dirobohkan Batara Kala. */
function tampilLapis(i, gugur) {
  const P = panel[i], n = nanti[i] ?? {}, kini = performance.now(), santet = n.santet > kini, abu = n.abu > kini
  const teks = gugur ? (S.pemain[i].tanya ? 'Tukar Sukmo?' : 'Gugur') : santet ? 'Kena santet' : n.kala?.sampai > kini ? `Candi roboh ${n.kala.n}` : ''
  P.lapis.classList.toggle('santet', santet && !gugur)
  const tanda = `${teks}|${abu}`; if (P.lapis.dataset.tanda === tanda) return
  P.lapis.dataset.tanda = tanda
  P.lapis.replaceChildren(P.papan, ...(abu ? [el('i')] : []), ...(teks ? [el('span', { textContent: teks })] : []))
}
/** Langit malam menuju fajar mengikuti jam ronde. */
function langit(maju) {
  const x = $('#langit').getContext('2d'), campur = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * maju))})`
  ;[[[24, 16, 48], [83, 70, 140]], [[33, 22, 62], [140, 80, 140]], [[43, 29, 77], [214, 105, 105]], [[53, 37, 92], [255, 157, 72]]].forEach(([a, b], i) => { x.fillStyle = campur(a, b); x.fillRect(0, i * 30, 240, 45) })
  x.fillStyle = `rgba(255,240,200,${1 - maju})`; for (let i = 0; i < 40; i++) x.fillRect((i * 53) % 240, (i * 29) % 70, 1, 1)
  x.fillStyle = '#2c4a38'; for (let i = 0; i < 240; i++) { const h = 14 + Math.round(8 * Math.sin(i / 23) + 4 * Math.sin(i / 7)); x.fillRect(i, 121 - h, 1, h) }
  x.fillStyle = '#59a83f'; x.fillRect(0, 118, 240, 4); x.fillStyle = '#6b4330'; x.fillRect(0, 122, 240, 13)
}

// ---------- arwah: melayang bebas, juga menembus papan pemain lain ----------
const ROH_L = 36, ROH_T = 39, LANGKAH = 36
function bangkit(i) {
  if (arwah.has(i)) return
  const c = el('canvas', { className: 'arwah' }); gambarArwah(c, (tokoh(i) ?? TOKOH[0]).id); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Arwah ${nama(i)}`)
  const r = { el: c, x: i % 2 ? LEBAR - ROH_L - 2 : 2, y: 60 + Math.floor(i / 2) * 120 }
  c.style.left = r.x + 'px'; c.style.top = r.y + 'px'; arwah.set(i, r); $('#hias').append(c)
}
/** Geser satu langkah; di tepi layar arwah berhenti. */
function geser(i, arah) {
  const r = arwah.get(i), d = { atas: [0, -1], bawah: [0, 1], kiri: [-1, 0], kanan: [1, 0] }[arah]; if (!r || !d) return
  r.x = Math.max(2, Math.min(LEBAR - ROH_L - 2, r.x + d[0] * LANGKAH)); r.y = Math.max(1, Math.min(TINGGI - ROH_T - 1, r.y + d[1] * LANGKAH))
  r.el.style.left = r.x + 'px'; r.el.style.top = r.y + 'px'; intip(i, r)
}
/** Papan yang sedang dilewati arwah dikabarkan ke HP pemiliknya, berikut posisinya di papan itu (0 sampai 1). */
function intip(i, r) {
  const h = $('#hias').getBoundingClientRect(), s = h.width / $('#hias').offsetWidth
  let ke = -1, x, y
  panel.forEach((P, j) => {
    if (j === i || S?.pemain[j]?.gugur) return
    const k = P.papan.getBoundingClientRect(), u = (r.x + ROH_L / 2 - (k.left - h.left) / s) / (k.width / s), v = (r.y + ROH_T / 2 - (k.top - h.top) / s) / (k.height / s)
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) { ke = j; x = +u.toFixed(3); y = +v.toFixed(3) }
  })
  if (r.di >= 0 && r.di !== ke) kon.kirim({ t: 'hantu', p: i, ke: r.di })
  if (ke >= 0) kon.kirim({ t: 'hantu', p: i, ke, x, y })
  r.di = ke
}

// ---------- kabar ----------
/** Adegan di tengah arena; yang baru menggantikan yang sedang diputar. */
function mainkan(nama_, m, korban = null, x = {}) {
  if (!S) return
  const c = $('#adegan'); c.hidden = false; c.classList.toggle('besar', nama_ === 'kartu-amuk-batara-kala')
  putar(c, nama_, { pelaku: m.dari, korban, target: target(), sisa: S.sisa, detik: batasBalok(R.mode, true) / 1000, ...x, pemain: R.orang.map((o, i) => ({ nama: o.nama, tokoh: tokoh(i)?.id, candi: S.pemain[i].candi, rontok: m.rontok?.[i] ?? 0 })) }).then(habis => { if (habis) c.hidden = true })
}
function spanduk(judul, rincian = '', lama = 2200) {
  const s = $('#spanduk'); s.replaceChildren(judul, ...(rincian ? [el('small', { textContent: rincian })] : [])); s.hidden = false
  clearTimeout(waktuSpanduk); waktuSpanduk = setTimeout(() => { s.hidden = true }, lama)
}
function balon(i, isi) {
  const P = panel[i]; if (!P) return
  P.balon?.remove()
  const b = P.balon = el('div', { className: 'balon' })
  if (isi < EMOT.length) { const c = gambarIkon(EMOT[isi][0]); c.removeAttribute('aria-hidden'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${nama(i)}: ${EMOT[isi][1]}`); b.append(c) }
  else b.textContent = CHAT[isi - EMOT.length]
  b.style.left = P.kotak.offsetLeft + 60 + 'px'; b.style.top = P.kotak.offsetTop + 30 + 'px'
  $('#hias').append(b); setTimeout(() => b.remove(), 3000)
}
function kabar(m) {
  if (m.t === 'chat') return balon(m.dari, m.i)
  if (m.t === 'arwah') return geser(m.p, m.arah)
  if (m.t === 'tukar') { suara.bunyi('pulih'); return spanduk('TUKAR SUKMO!', `${nama(m.dari)} menukar candi dengan ${m.nyawa} nyawa.`) }
  if (m.t === 'genderang') { mainkan('sistem-genderang-perang', m); suara.bunyi('genderang') }
  if (m.t === 'genderang') return spanduk('GENDERANG PERANG!', `Batas waktu tiap balok jadi ${batasBalok(R.mode, true) / 1000} detik.`)
  if (m.t === 'skill') { suara.bunyi(SKILL_ADEGAN[m.tokoh]); mainkan(SKILL_ADEGAN[m.tokoh], m, m.q ?? null); const t = TOKOH.find(t => t.id === m.tokoh); return spanduk(t.skill.toUpperCase(), `${nama(m.dari)} memakai power up.`) }
  if (m.t === 'awas') { if (m.jenis !== 'puing') spanduk(`${NAMA_KARTU[m.jenis].toUpperCase()} KE ${nama(m.ke).toUpperCase()}!`, `Dikirim ${nama(m.dari)}.`); return }
  if (m.t === 'kena') {
    const n = nanti[m.ke] ??= {}
    if (KARTU_ADEGAN[m.jenis]) { mainkan(KARTU_ADEGAN[m.jenis], m, m.ke, { n: m.roboh || m.n }); suara.bunyi(m.jenis) }
    if (m.jenis === 'santet') n.santet = performance.now() + m.lama
    if (m.jenis === 'gunung') n.abu = performance.now() + m.lama
    return
  }
  if (m.t === 'kala') {
    pemilik = m.dari
    mainkan('kartu-amuk-batara-kala', m); suara.bunyi('kala')
    const korban = m.rontok.map((n, i) => [n, i]).filter(([n]) => n > 0)
    for (const [n, i] of korban) (nanti[i] ??= {}).kala = { n, sampai: performance.now() + m.lama }
    spanduk('AMUK BATARA KALA!', `Dilepas ${nama(m.dari)}. ${korban.length ? 'Candi roboh: ' + korban.map(([n, i]) => `${nama(i)} ${n}`).join(', ') + '.' : 'Tidak ada candi yang roboh.'}`, m.lama)
  }
}

// ---------- hasil ----------
function tampilHasil() {
  const H = R.hasil; if (!H) return
  $('#judul-hasil').textContent = H.menang === 'seri' ? 'Seri' : `${nama(H.menang)} menang`
  const urut = [...H.pemain.keys()].sort((a, b) => Number(b === H.menang) - Number(a === H.menang) || H.pemain[b].candi - H.pemain[a].candi)
  $('#peringkat').replaceChildren(...urut.map((i, n) => {
    const c = el('canvas', { className: 'menara' }); c.setAttribute('aria-hidden', 'true'); gambarCandi(c, H.pemain[i].candi, target())
    return el('li', {}, el('b', { textContent: n + 1 }), muka(tokoh(i)), el('span', { textContent: nama(i) }), c, el('span', { textContent: `candi ${H.pemain[i].candi}/${target()}${H.pemain[i].gugur ? ', gugur' : ''}` }))
  }))
  $('#lagi').disabled = $('#hasil-lobi').disabled = !R.tuan
  $('#ket-hasil').textContent = R.tuan ? '' : 'Ketua memulai lagi dari HP.'
}

// ---------- pesan server ----------
function tampil() {
  suara.musik(!R || R.status === 'selesai' ? null : R.status === 'main' ? 'arena' : 'lobi', !!S?.genderang)
  if (!R) return layar('mulai')
  if (R.status === 'lobi') { layar('lobi'); return tampilLobi() }
  if (R.status === 'karakter' || R.status === 'panduan') { layar('karakter'); return tampilKarakter() }
  if (R.status === 'selesai') { layar('hasil'); return tampilHasil() }
  layar('arena'); tampilKendali(); tampilArena()
}
function pesan(m) {
  if (m.t === 'pindah') { kon.tutup(); return pindahLayar('candi', m.ke, kode) }
  if (m.t === 'tutup') { kon.tutup(); kon = R = S = null; history.replaceState(null, '', '/adu-candi/'); $('#ket-mulai').textContent = 'Ruang tidak ditemukan. Buat ruang baru.'; return tampil() }
  if (m.t === 'ruang') {
    if (R?.status === 'main' && m.status === 'selesai') suara.bunyi('menang')
    R = m
    if (R.status === 'main' && R.main !== main) { main = R.main; S = null; mulai = performance.now() + R.hitung; bangunArena(); hitungMundur() }
    if (R.status === 'main') mulai = performance.now() + R.hitung   // sesudah jeda hitungannya mulai lagi
    else { main = null; S = null; $('#tanya-akhiri').close() }
    return tampil()
  }
  if (m.t === 'ronde') { S = m; suara.musik('arena', !!S.genderang); return tampilArena() }
  if (R?.status === 'main' && panel.length) kabar(m)
}
let mulai = 0, hitungTadi = 0
function hitungMundur() {
  const n = Math.max(0, Math.ceil((mulai - performance.now()) / 1000)); $('#hitung').hidden = n <= 0; if (n > 0) $('#hitung').textContent = n
  if (n !== hitungTadi) { if (n > 0) suara.bunyi('hitung'); else suara.bunyi('mulai'); hitungTadi = n }
}
setInterval(() => {
  if (R?.status !== 'main') return
  hitungMundur()
  if (S) S.pemain.forEach((p, i) => { if (panel[i]) tampilLapis(i, p.gugur) })
}, 200)

// ---------- masuk ----------
function sambungkan(k) {
  kode = k; history.replaceState(null, '', `/adu-candi/layar/${kode}`)
  const alamat = `${location.origin}/adu-candi/gabung/${kode}`, q = qrcode(0, 'M'); q.addData(alamat); q.make()
  $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
  $('#kode').textContent = kode; $('#alamat').replaceChildren(location.host, el('br'), '/adu-candi/gabung')
  kon = sambung({ kode, jenis: 'layar', kunci: simpanan.ambil('candi-layar:' + kode) ?? kunciUntuk('layar-tamu'), api: 'candi', pesan, sinyal: n => { $('#putus').hidden = n !== 0 } })
  tetapMenyala()
}
$('#ya').onclick = async () => {
  const ket = $('#ket-mulai'); ket.textContent = 'Membuat ruang...'; $('#ya').disabled = true
  try {
    const r = await fetch('/api/candi', { method: 'POST' }), d = await r.json(); if (!r.ok) throw new Error(d.salah)
    simpanan.taruh('candi-layar:' + d.kode, d.kunci); ket.textContent = ''; sambungkan(d.kode)
  } catch (e) { ket.textContent = e instanceof TypeError || e instanceof SyntaxError ? 'Server tidak terjangkau. Periksa WiFi, lalu coba lagi.' : e.message }
  $('#ya').disabled = false
}
$('#tidak').onclick = () => { $('#ket-mulai').textContent = 'Santai dulu. Tekan YA kalau sudah siap.' }
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => kon.kirim({ t: 'atur', mode: b.dataset.mode })
$('#tambah').onclick = () => kon.kirim({ t: 'tambahBot' })
$('#mulai-main').onclick = () => kon.kirim({ t: 'mulai' })
$('#ke-lobi').onclick = $('#hasil-lobi').onclick = () => kon.kirim({ t: 'lobi' })
$('#lagi').onclick = () => kon.kirim({ t: 'lagi' })
$('#jeda').onclick = () => kon.kirim({ t: 'jeda' })
$('#lanjutkan').onclick = () => kon.kirim({ t: 'lanjutkan' })
$('#pemenang').onclick = () => kon.kirim({ t: 'pemenang' })
$('#akhiri').onclick = () => $('#tanya-akhiri').showModal()
$('#batal-akhiri').onclick = () => $('#tanya-akhiri').close()
$('#ya-akhiri').onclick = () => { $('#tanya-akhiri').close(); kon.kirim({ t: 'akhiri' }) }
const keBeranda = () => location.assign('/')
$('#pilih-game').onclick = () => { if (R?.status !== 'main') return keBeranda(); $('#tanya-pilih').returnValue = ''; $('#tanya-pilih').showModal() }
$('#tanya-pilih').addEventListener('close', () => { if ($('#tanya-pilih').returnValue === 'ya') keBeranda() })

$('#tambah').prepend(gambarIkon('robot'))
$('#barisan').append(...TOKOH.map(t => muka(t, '')))
const dariAlamat = location.pathname.match(/\/layar\/([A-Za-z]{4})\/?$/)?.[1].toUpperCase()
if (dariAlamat) sambungkan(dariAlamat)
else tampil()
