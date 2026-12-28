// HP pemain Adu Candi. Papan dihitung di sini lalu dilaporkan ke server; ?latihan menjalankan papan tanpa server.
import { sambung, simpanan, kunciUntuk, tetapMenyala, pindahHp, namaPindahan } from '/sambungan.js'
import { IKON_GAME, bukaPilihGame } from '/ganti-game.js'
import { hentikan, putar, KARTU_ADEGAN, SKILL_ADEGAN } from './adegan.js'
import { suara } from './suara.js'
import { jamHp } from './jam.js'
import { BENTUK, bisaDi, muat, tempel, batasBalok } from './papan.js'
import { kenai, main, mejaBaru, periksa, pilihBalok, taruhAcak, warnaBalok, NYAWA, NYAWA_MAKS, PULIH } from './meja.js'
import { CHAT, EMOT, NAMA_KARTU, TOKOH, deretCandi, gambarArwah, gambarBentuk, gambarCandi, gambarIkon, gambarPapan, gambarTokoh, petakBentuk } from './gambar.js'

const $ = s => document.querySelector(s), acak = Math.random, CARI = new URLSearchParams(location.search), LATIHAN = CARI.has('latihan')
const MODE_LATIHAN = CARI.get('mode') === 'gelut' ? 'gelut' : 'santai', TARGET = { santai: 30, gelut: 60 }
const el = (tag, isi = {}, ...anak) => { const e = Object.assign(document.createElement(tag), isi); e.append(...anak); return e }
const tombol = (teks, aksi, isi = {}) => el('button', { type: 'button', textContent: teks, onclick: aksi, ...isi })

// keadaan dari server
let kon = null, kode = null, nama = '', R = null, S = null, A = null
// keadaan di HP ini
let meja = LATIHAN ? mejaBaru(acak, MODE_LATIHAN) : null, candiLatihan = 0, pilih = 0, seret = null, kursor = [0, 0], ronde = null
let detikBunyi = 0, tutupSpanduk = 0, tutupHantu = 0, candiTadi = null
let sisaBalok = 30_000, lalu = performance.now(), mulaiPada = 0, beku = 0, santet = 0, abu = 0, jedaChat = 0, pilihan = []
const petak = [], bayang = $('#bayang')

// teks serangan ditahan 3 detik supaya tidak langsung tertimpa "Balok ditaruh."
let infoSampai = 0, hapusTanda = 0
const info = t => { if (performance.now() >= infoSampai) $('#info').textContent = t }
function infoKena(t) {
  const e = $('#info'); e.textContent = t; e.classList.add('kena'); infoSampai = performance.now() + 3000
  clearTimeout(hapusTanda); hapusTanda = setTimeout(() => e.classList.remove('kena'), 3000)
}
const aku = () => R?.aku ?? -1
const sayaS = () => S?.pemain[aku()]
const namaPemain = i => R?.orang[i]?.nama ?? 'Lawan'
const bermain = () => LATIHAN ? !!meja && !meja.gugur : R?.status === 'main' && !R.jeda && !!meja && !meja.gugur && performance.now() >= mulaiPada
const bisaTaruh = () => bermain() && !beku && !santet && $('#sorot').hidden

// waktu, nyawa, dan cara balok diganti mengikuti mode: dari ruang, atau dari alamat saat latihan
const modeKini = () => LATIHAN ? MODE_LATIHAN : R?.mode ?? 'santai'
const batasMs = genderang => batasBalok(modeKini(), genderang)

// ---------- adegan, notif, dan getar: spanduk kecil di atas, tidak menerima sentuhan, permainan jalan terus ----------
// hanya power up dan kartu yang menimpaku tampil besar (sorot); serangan puing cukup teks di bawah papan
function buka(judul, ket, penting = false) {
  const k = $('#adegan-hp'), c = $('#adegan-mini')
  if (!penting && !k.hidden && k.classList.contains('penting')) return null   // kabar penting tidak ditimpa kabar lain
  clearTimeout(tutupSpanduk); hentikan(c); $('#deret-kabar').hidden = true; k.hidden = c.hidden = false; k.classList.toggle('penting', penting); c.classList.remove('ikon')
  k.querySelector('b').textContent = judul; k.querySelector('span').textContent = ket
  return c
}
const tutupAdegan = () => { $('#adegan-hp').hidden = true }
function adegan(nama, data, judul, ket, kena) {
  if (kena) { sorot(judul, ket); const c = $('#sorot-adegan'); c.hidden = false; return void putar(c, nama, data) }
  const c = buka(judul, ket); if (!c) return
  tutupSpanduk = setTimeout(tutupAdegan, LAMA_POPUP); putar(c, nama, data).then(habis => { if (habis) tutupAdegan() })
}
function notif(judul, ket, gambar, penting) {
  const c = buka(judul, ket, penting); if (!c) return
  c.hidden = !gambar; if (gambar) { c.classList.add('ikon'); gambar(c) }
  tutupSpanduk = setTimeout(tutupAdegan, penting ? LAMA_POPUP : 2200)
  return true
}
const dataAdegan = (m, korban = null, n) => ({ pelaku: m.dari ?? aku(), korban, n, target: S?.target ?? 30, sisa: S?.sisa ?? 0, detik: batasMs(true) / 1000, pemain: R.orang.map((o, i) => ({ nama: o.nama, tokoh: TOKOH[o.karakter]?.id, candi: S?.pemain[i]?.candi ?? 0, rontok: m.rontok?.[i] ?? 0 })) })
const getar = pola => navigator.vibrate?.(pola)   // iPhone tidak mendukung getar dari halaman web
function guncang(pola, e = $('#main')) { getar(pola); e.classList.remove('guncang'); void e.offsetWidth; e.classList.add('guncang') }
const GETAR = { puing: [150], santet: [300], gempa: [100, 50, 100, 50, 300] }
function candiNaik(n, candi, target) {
  getar([60, 60, 120])
  if (!notif(`Candi +${n}`, `Candimu ${candi} dari ${target} tingkat.`)) return
  const d = $('#deret-kabar'); d.hidden = false; deretCandi(d, candi, modeKini())   // berjejer samar di belakang teks
}

// ---------- sorot: power up dan kartu yang menimpaku tampil besar, tertutup sendiri. Waktu balok dijeda selama terbuka, lihat detak() ----------
const LAMA_POPUP = 3000, LAMA_SOROT = 5000, TOMBOL_SOROT = 2000
let tutupSorot = 0, munculTombol = 0, tutupBaru = 0, petakBaru = [], nyawaTadi = null, gugurTadi = false, fokusTadi = null
function sorot(judul, ket) {
  batalSeret(); tutupChat(); clearTimeout(tutupSorot); clearTimeout(munculTombol); hentikan($('#sorot-adegan')); tutupAdegan()
  if ($('#sorot').hidden) fokusTadi = document.activeElement
  $('#sorot-adegan').hidden = true; $('#sorot-judul').textContent = judul; $('#sorot-ket').textContent = ket
  const lanjut = $('#sorot-tutup'); lanjut.style.visibility = 'hidden'; $('#sorot').hidden = false
  munculTombol = setTimeout(() => { lanjut.style.visibility = ''; lanjut.focus({ preventScroll: true }) }, TOMBOL_SOROT); tutupSorot = setTimeout(tutupSorotan, LAMA_SOROT)
}
// petak yang baru terisi disorot sebentar, supaya jelas apa yang berubah
function tandaiBaru() {
  clearTimeout(tutupBaru); for (const b of petak) b.classList.remove('baru'); for (const i of petakBaru) petak[i].classList.add('baru')
  petakBaru = []; tutupBaru = setTimeout(() => { for (const b of petak) b.classList.remove('baru') }, 2500)
}
function tutupSorotan() {
  if ($('#sorot').hidden) return
  clearTimeout(tutupSorot); clearTimeout(munculTombol); hentikan($('#sorot-adegan')); $('#sorot').hidden = true; fokusTadi?.focus?.({ preventScroll: true })
  tandaiBaru(); kon?.kirim({ t: 'usaiSorot' })   // serangan susulan yang ditahan boleh datang
}
$('#sorot-tutup').onclick = tutupSorotan
// sebanyak nyawa yang dipunya, paling sedikit sebanyak nyawa awal; hati kelabu = yang hilang
const hati = () => Array.from({ length: Math.max(meja.nyawa, NYAWA[meja.mode]) }, (_, n) => { const c = gambarIkon('nyawa'); if (n >= meja.nyawa) c.className = 'habis'; return c })
function nyawaBerkurang() {
  if ($('#sorot').hidden) notif('Nyawa berkurang', `Tidak ada balok yang muat, jadi balok diganti. Nyawa tinggal ${meja.nyawa}.`, ikonNyawa(true), true)
  else $('#sorot-ket').textContent += ` Balok tidak muat: nyawa tinggal ${meja.nyawa}.`
  guncang([300, 100, 300]); suara.bunyi('nyawa')
}
const ikonNyawa = hilang => c => { const i = gambarIkon('nyawa'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); c.classList.toggle('habis', !!hilang); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Nyawa') }
function nyawaBertambah() {
  getar([60, 60, 60]); suara.bunyi('pulih')
  notif('Nyawa +1', `${PULIH} garis selesai. Nyawa ${meja.nyawa} dari ${NYAWA_MAKS}.`, c => { const i = gambarIkon('nyawa'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Nyawa bertambah') }, true)
}

// ---------- papan dan baki ----------
const pratinjau = (x, y) => pilih >= 0 && meja.tiga[pilih] !== null && bisaDi(meja.papan, meja.tiga[pilih], x, y) ? { id: meja.tiga[pilih], x, y, warna: warnaBalok(meja.tiga[pilih]) } : null
const lukis = bayangan => { if (meja) gambarPapan($('#papan'), meja.papan, bayangan) }

function gambarBaki() {
  $('#baki').replaceChildren(...meja.tiga.map((id, slot) => {
    const b = el('button', { type: 'button', disabled: id === null })
    b.dataset.slot = slot; b.setAttribute('aria-pressed', slot === pilih)
    b.setAttribute('aria-label', id === null ? 'Sudah ditaruh' : `Balok ${slot + 1}, ${petakBentuk(id).length} petak`)
    if (id !== null) { const c = gambarBentuk(id, warnaBalok(id)); c.style.width = c.width * 3 + 'px'; c.style.maxWidth = '100%'; c.style.maxHeight = '100%'; c.style.objectFit = 'contain'; if (slot === meja.pusaka) b.dataset.pusaka = ''; b.append(c) }
    b.onclick = e => { pilih = slot; tandai(); if (!e.detail) petak[kursor[1] * 10 + kursor[0]].focus() }   // detail 0: dipilih lewat keyboard
    return b
  }))
}
const tandai = () => document.querySelectorAll('#baki button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.slot === pilih))

/** Meja berubah: gambar ulang papan dan baki. */
function mejaBerubah() {
  // seretan bertahan selama baloknya masih ada, misalnya saat serangan mengubah papan
  if (seret && meja.tiga[seret.slot] !== seret.bentuk) batalSeret()
  pilih = seret ? seret.slot : meja.tiga[pilih] != null ? pilih : meja.tiga.findIndex(id => id !== null)
  const fokus = document.activeElement?.closest('#baki') ? document.activeElement.dataset.slot : null
  if (meja.gugur) tutupSorotan()   // layar gugur yang menjelaskan; sorotan tidak boleh menutupinya
  lukis(); gambarBaki(); if (fokus !== null) $(`#baki [data-slot="${fokus}"]:not(:disabled)`)?.focus()
  tampil()
  if (seret?.aktif) geser()
  if (nyawaTadi !== null && gugurTadi && !meja.gugur) sukmaKembali(); else if (nyawaTadi !== null && meja.nyawa < nyawaTadi && !meja.gugur) nyawaBerkurang(); else if (nyawaTadi !== null && meja.nyawa > nyawaTadi) nyawaBertambah()
  if (nyawaTadi !== null && !gugurTadi && meja.gugur) { suara.bunyi('gugur'); guncang([400, 120, 400]) }
  nyawaTadi = meja.nyawa; gugurTadi = meja.gugur
}
// hidup lagi lewat Tukar Sukmo
function sukmaKembali() {
  sisaBalok = batasMs(); suara.bunyi('pulih')
  notif('Tukar Sukmo', `Nyawa ${meja.nyawa}. Setengah balok di papanmu hancur.`, undefined, true)
}
// tawaran Tukar Sukmo: diam 5 detik berarti Tidak; server yang memutuskan waktunya
let tikSukma = 0, sudahDijawab = false
function tampilSukma(t) {
  const d = $('#sukma')
  if (!t) { clearInterval(tikSukma); d.hidden = true; sudahDijawab = false; return }
  if (!d.hidden || sudahDijawab) return
  const habis = performance.now() + t.sisa, tik = () => { $('#sisa-sukma').textContent = `${Math.max(0, Math.ceil((habis - performance.now()) / 1000))} detik lagi, lalu dianggap Tidak.` }
  $('#ket-sukma').textContent = `Tukar ${t.candi} candi dengan ${t.nyawa} nyawa? Setengah balok di papanmu ikut hancur. Hanya sekali per ronde.`
  d.hidden = false; tik(); tikSukma = setInterval(tik, 200); $('#sukma-tidak').focus(); getar([200, 100, 200])
}
function jawabSukma(ya) { clearInterval(tikSukma); $('#sukma').hidden = true; sudahDijawab = true; kon?.kirim({ t: 'tukar', ya }) }
$('#sukma-ya').onclick = () => jawabSukma(true)
$('#sukma-tidak').onclick = () => jawabSukma(false)

function lapor(garis = 0, pusaka = false) { kon?.kirim({ t: 'lapor', l: { meja, garis, kombo: meja.kombo, pusaka } }) }
function terapkanTaruh(r, awalan = '') {
  suara.bunyi(r.garis ? 'garis' : 'taruh')
  meja = r.meja; candiLatihan = Math.min(TARGET[MODE_LATIHAN], candiLatihan + r.garis); sisaBalok = batasMs()
  info(r.diganti ? `Tidak muat, balok diganti. Nyawa ${meja.nyawa}.` : awalan + (r.garis ? `${r.garis} garis selesai.` : 'Balok ditaruh.'))
  lapor(r.garis, r.pusaka); mejaBerubah()
  if (LATIHAN && r.garis) candiNaik(r.garis, candiLatihan, TARGET[MODE_LATIHAN])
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

// seret: balok mengikuti jari (satu petak di atasnya supaya tidak tertutup) dan menempel di tempat muat terdekat
function batalSeret() { if (seret?.aktif) lukis(); seret = null; bayang.hidden = true }
function geser() {
  const id = meja.tiga[seret.slot], P = petakBentuk(id), w = Math.max(...P.map(p => p[0])) + 1, h = Math.max(...P.map(p => p[1])) + 1
  const papan = $('#papan').getBoundingClientRect(), sisi = papan.width / 10
  let kiri = seret.x - w * sisi / 2, atas = seret.y - (h + 1) * sisi
  // menempel menurut letak balok, bukan letak jari. Batal hanya bila jari turun jauh ke dalam baki
  const baki = $('#baki').getBoundingClientRect(), batal = seret.y > baki.top + baki.height * .45
  const t = !batal && bisaTaruh() ? tempel(meja.papan, id, (kiri - papan.x) / sisi, (atas - papan.y) / sisi) : null
  if (t) { kiri = papan.x + t[0] * sisi; atas = papan.y + t[1] * sisi }
  seret.petak = t; bayang.classList.toggle('tempel', !!t)
  bayang.style.width = w * sisi + 'px'; bayang.style.transform = `translate(${kiri}px, ${atas}px)`
  lukis(t && { id, x: t[0], y: t[1], warna: warnaBalok(id) })
}
function mulaiSeret(slot, jari, x, y) { pilih = slot; tandai(); seret = { jari, slot, bentuk: meja.tiga[slot], x0: x, y0: y, x, y, aktif: false, petak: null } }
function gerakSeret(x, y) {
  if (!seret.aktif && Math.hypot(x - seret.x0, y - seret.y0) < 8) return
  if (!seret.aktif) { seret.aktif = true; const c = gambarBentuk(seret.bentuk, warnaBalok(seret.bentuk)); bayang.width = c.width; bayang.height = c.height; bayang.getContext('2d').drawImage(c, 0, 0); bayang.hidden = false }
  seret.x = x; seret.y = y; geser()
}
function lepasSeret() { const s = seret; batalSeret(); if (s?.aktif && s.petak) { pilih = s.slot; taruhDi(...s.petak) } }
const tombolBaki = e => { const b = e.target.closest('button'); return b && !b.disabled ? b : null }

// jari: pendengar dipasang di unsur yang disentuh, jadi seretan tetap hidup walau baki digambar ulang di tengah jalan
$('#baki').addEventListener('touchstart', e => {
  const b = tombolBaki(e); if (!b || (seret && e.touches.length > 1)) return   // jari kedua tidak merebut seretan
  const awal = e.changedTouches[0], asal = e.target, jari = 't' + awal.identifier
  mulaiSeret(+b.dataset.slot, jari, awal.clientX, awal.clientY)
  const milik = ev => [...ev.changedTouches].find(t => t.identifier === awal.identifier)
  const gerak = ev => { const t = milik(ev); if (!t || seret?.jari !== jari) return; ev.preventDefault(); gerakSeret(t.clientX, t.clientY) }   // preventDefault: halaman tidak ikut bergulir
  const usai = ev => {
    if (!milik(ev)) return
    for (const [n, f] of pasangan) asal.removeEventListener(n, f)
    if (seret?.jari === jari) ev.type === 'touchend' ? lepasSeret() : batalSeret()
  }
  const pasangan = [['touchmove', gerak], ['touchend', usai], ['touchcancel', usai]]
  for (const [n, f] of pasangan) asal.addEventListener(n, f, { passive: false })
}, { passive: true })

// tetikus dan pena
$('#baki').addEventListener('pointerdown', e => {
  const b = tombolBaki(e); if (!b || e.pointerType === 'touch' || (seret && !e.isPrimary)) return
  mulaiSeret(+b.dataset.slot, e.pointerId, e.clientX, e.clientY)
})
addEventListener('pointermove', e => { if (seret && e.pointerId === seret.jari) gerakSeret(e.clientX, e.clientY) })
addEventListener('pointerup', e => { if (seret && e.pointerId === seret.jari) lepasSeret() })
addEventListener('pointercancel', e => { if (seret && e.pointerId === seret.jari) batalSeret() })

// ---------- tampilan ----------
function layar(id) { for (const l of document.querySelectorAll('.layar')) l.hidden = l.id !== id; if (id !== 'main') { batalSeret(); tutupSorotan(); $('#biru').hidden = true } }
/** Bangun ulang isi hanya bila datanya berubah, supaya fokus tidak hilang setiap kabar dari server. */
function bangun(wadah, tanda, buat) {
  if (wadah.dataset.tanda === tanda) return
  const fokus = wadah.contains(document.activeElement) ? document.activeElement.dataset.id : null
  wadah.dataset.tanda = tanda; wadah.replaceChildren(...buat())
  if (fokus) wadah.querySelector(`[data-id="${fokus}"]:not(:disabled)`)?.focus()
}
const kanvasTokoh = k => { const c = el('canvas'); c.setAttribute('aria-hidden', 'true'); gambarTokoh(c, TOKOH[k].id); return c }
const ketua = () => !!R && R.ketua === aku()

// jeda dari layar utama: tirai menutup papan, ketua bisa melanjutkan dari HP
function tampilJeda() {
  const d = $('#dijeda'), tampak = !LATIHAN && R?.status === 'main' && !!R.jeda && aku() >= 0
  const baru = tampak && d.hidden; d.hidden = !tampak; if (!tampak) return
  if (baru) batalSeret()
  $('#lanjutkan').hidden = !ketua(); $('#ket-jeda').textContent = ketua() ? 'Waktu dan papan berhenti sampai kamu melanjutkan.' : 'Menunggu permainan dilanjutkan.'
  if (baru && ketua()) $('#lanjutkan').focus({ preventScroll: true })
}
$('#lanjutkan').onclick = () => kon.kirim({ t: 'lanjutkan' })
function tampil() {
  tampilJeda()
  if (R?.status !== 'main' || R.jeda) tampilSukma(null)
  if (LATIHAN) { layar('main'); return tampilMain() }
  if (!R || aku() < 0 || !kon) return layar('gabung')
  if (R.status === 'lobi') { layar('tunggu'); return tampilTunggu() }
  if (R.status === 'karakter') { layar('pilih'); return tampilPilih() }
  if (R.status === 'panduan') { const baru = $('#panduan').hidden; layar('panduan'); tampilPanduan(); if (baru) $('#paham').focus({ preventScroll: true }); return }
  if (R.status === 'selesai') { layar('hasil'); return tampilHasil() }
  if (!meja) return
  if (meja.gugur) { layar('arwah'); const k = R.orang[aku()].karakter; if (k !== null) gambarArwah($('#roh'), TOKOH[k].id); return }
  layar('main'); tampilMain()
}
// panduan singkat sebelum mulai: hitung mundur menunggu semua pemain menekan Paham
function tampilPanduan() {
  const saya = R.orang[aku()], t = TOKOH[saya.karakter]; if (!t) return
  $('#panduan-balok').textContent = `Seret ke papan, atau ketuk balok lalu petaknya. ${modeKini() === 'gelut' ? 'Tiga balok baru datang setelah ketiganya terpakai.' : 'Balok baru langsung muncul.'}`
  $('#panduan-nyawa').textContent = `Mulai dengan ${NYAWA[modeKini()]} nyawa, bisa dikumpulkan sampai ${NYAWA_MAKS}. Tiap ${PULIH} garis selesai dapat satu. Berkurang bila tidak ada balok yang muat. Saat habis, bisa Tukar Sukmo sekali: 2 candi utuh jadi 1 nyawa.`
  $('#panduan-skill').textContent = `${t.skill}: ${t.efek} Saat cakra penuh, tekan tombolnya untuk langsung memakai. Setelah dipakai, tunggu 20 detik, dan Cakra terisi lebih lambat.`
  $('#panduan-waktu').textContent = `${batasMs() / 1000} detik per balok. Bila habis, balok ditaruh sendiri.`
  const belum = R.orang.filter(o => !o.paham && !o.bot && o !== saya)
  $('#paham').disabled = !!saya.paham
  $('#ket-paham').textContent = saya.paham && belum.length ? `Menunggu ${belum.map(o => o.nama).join(', ')}.` : ''
}
$('#paham').onclick = () => kon.kirim({ t: 'paham' })
for (const e of document.querySelectorAll('#panduan [data-ikon]')) e.prepend(e.dataset.ikon === 'balok' ? gambarBentuk(13, warnaBalok(13)) : gambarIkon(e.dataset.ikon))
function tampilTunggu() {
  $('#judul-tunggu').textContent = `Ruang ${kode}`
  $('#ganti').hidden = !ketua()
  bangun($('#daftar-orang'), JSON.stringify([R.orang, R.ketua, ketua()]), () => R.orang.map((o, i) => el('li', {},
    el('span', { textContent: `${o.nama}${i === aku() ? ' (kamu)' : ''}${o.bot ? ' (bot)' : ''}${i === R.ketua ? ', ketua' : ''}${o.ada ? '' : ', terputus'}` }),
    ...(o.bot && ketua() ? [tombol('Hapus', () => kon.kirim({ t: 'hapusBot', nama: o.nama }), { ariaLabel: `Hapus ${o.nama}` })] : []))))
  bangun($('#atur'), JSON.stringify([ketua(), R.mode, R.orang.length, R.orang.filter(o => o.bot).length]), () => {
    if (!ketua()) return []
    const mode = (m, teks) => { const b = tombol(teks, () => kon.kirim({ t: 'atur', mode: m })); b.setAttribute('aria-pressed', R.mode === m); b.dataset.id = m; return b }
    const bot = tombol('Tambah bot', () => kon.kirim({ t: 'tambahBot' }), { disabled: R.orang.length >= 5 || R.orang.filter(o => o.bot).length >= 4 }), mulai = tombol('Mulai', () => kon.kirim({ t: 'mulai' }), { disabled: R.orang.length < 2, className: 'mulai' })
    bot.dataset.id = 'bot'; mulai.dataset.id = 'mulai'; bot.prepend(gambarIkon('robot'))
    const ket = el('p', { textContent: `Candi ${TARGET[R.mode]}, ${batasMs() / 1000} detik per balok, ${NYAWA[R.mode]} nyawa, ${R.mode === 'gelut' ? 'balok diganti tiap tiga.' : 'balok langsung diganti.'}` })
    return [mode('santai', 'Mode Santai'), mode('gelut', 'Mode Gelut'), ket, bot, mulai]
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
  const s = sayaS(), target = LATIHAN ? TARGET[MODE_LATIHAN] : S?.target ?? 30, candi = LATIHAN ? candiLatihan : s?.candi ?? 0, k = LATIHAN ? null : R.orang[aku()]?.karakter
  $('#namaku').textContent = LATIHAN ? 'Latihan' : namaPemain(aku())
  $('#wajah').hidden = k == null; if (k != null) gambarTokoh($('#wajah'), TOKOH[k].id)
  const bermahkota = !LATIHAN && S?.mahkota === aku()
  bangun($('#candi'), `${candi}/${target}/${bermahkota}`, () => { const i = bermahkota ? gambarIkon('mahkota') : null; if (i) { i.removeAttribute('aria-hidden'); i.setAttribute('role', 'img'); i.setAttribute('aria-label', 'bermahkota') } return [`candi ${candi}/${target}`, ...(i ? [i] : [])] })
  const deret = $('#deret'); deret.setAttribute('aria-label', `Candi ${candi} dari ${target}`); deretCandi(deret, candi, modeKini())
  const nyawa = $('#nyawa'); nyawa.setAttribute('aria-label', `Nyawa ${meja.nyawa} dari ${NYAWA_MAKS}`)
  bangun(nyawa, meja.mode + meja.nyawa, hati)
  $('#serang').hidden = LATIHAN
  if (!LATIHAN) return tampilSerang()
  const gugur = $('#gugur'); if (gugur.hidden !== meja.gugur) return
  gugur.hidden = !meja.gugur; if (meja.gugur) { $('#ket-gugur').textContent = `Tidak ada balok yang muat dan nyawamu habis. Candimu ${candi} tingkat.`; $('#lagi').focus() }
}

// ---------- serangan, power up, chat ----------
function tampilSerang() {
  const s = sayaS(); if (!s || !R || aku() < 0) return
  const k = R.orang[aku()].karakter; if (k === null) return
  const t = TOKOH[k], penuh = s.cakra >= 100, kartu = A?.kartu ?? null, jeda = Math.ceil((s.jeda ?? 0) / 1000)
  $('.cakra').classList.toggle('penuh', penuh && !jeda); $('.cakra i').style.width = s.cakra + '%'; $('.cakra b').textContent = penuh ? 'Cakra penuh' : `Cakra ${s.cakra}`
  const aman = tungguAman(), terhalang = t.id === 'arok' && aman > 0   // Keris Gandring perlu sasaran
  const skill = $('#skill'); skill.disabled = !penuh || !!jeda || !!santet || !!beku || terhalang; skill.classList.toggle('utama', !skill.disabled)
  bangun(skill.firstElementChild, 'ikon', () => [gambarIkon('cakra')]); skill.querySelector('small').textContent = s.perisai ? `${t.skill} terpasang` : jeda ? `Tunggu ${jeda} detik` : terhalang ? `Lawan aman ${aman} detik` : penuh ? t.skill : `${t.skill} (${s.cakra}/100)`
  const bk = $('#kartu')
  bk.disabled = !kartu || !!beku || aman > 0; bk.setAttribute('aria-label', kartu ? `Kartu ${NAMA_KARTU[kartu]}${aman ? `, lawan aman ${aman} detik` : ''}` : 'Belum punya kartu serangan'); bk.style.borderColor = kartu === 'kala' ? 'var(--jingga)' : ''
  bangun(bk, kartu ? `${kartu}${aman}` : '', () => !kartu ? [el('span', { textContent: 'Kartu' })] : [gambarIkon(kartu), ...(aman ? [el('b', { textContent: aman })] : [])])
  const bc = $('#chat'), tunggu = Math.ceil(jedaChat / 1000); bc.disabled = tunggu > 0; bc.setAttribute('aria-label', tunggu ? `Chat, tunggu ${tunggu} detik` : 'Chat')
  bangun(bc, String(tunggu), () => tunggu ? [el('b', { textContent: tunggu })] : [gambarIkon('chat')])
  tampilSasaran(s)
}
/** Detik sampai ada lawan yang boleh diserang lagi; 0 berarti sekarang juga bisa. */
function tungguAman() {
  const L = [...S.pemain.keys()].filter(i => i !== aku() && !S.pemain[i].gugur)
  return L.length ? Math.ceil(Math.min(...L.map(i => S.pemain[i].aman ?? 0)) / 1000) : 0
}
// tombol Serang hanya untuk mengirim puing
function tampilSasaran(s) {
  const lawan = [...S.pemain.keys()].filter(i => i !== aku() && !S.pemain[i].gugur)
  const judul = s.simpanan ? `Kirim ${s.simpanan} puing${s.roboh ? ' dan robohkan candi' : ''}` : s.roboh ? 'Robohkan candi lawan' : ''
  const wadah = $('#sasaran'); wadah.hidden = !judul || !lawan.length; if (wadah.hidden) return
  $('#judul-sasaran').textContent = judul
  // satu tombol: sasarannya dipilih sistem. Bila semua lawan baru saja diserang, tunggu yang paling cepat selesai
  const aman = tungguAman()
  bangun(wadah.lastElementChild, 'serang' + aman, () => { const b = tombol(aman ? `Lawan aman ${aman} detik` : 'Serang', () => kon.kirim({ t: 'kirim' }), { className: 'utama' }); b.disabled = aman > 0; b.dataset.id = 'serang'; return [b] })
}
$('#skill').onclick = () => {
  const s = sayaS(); if (!s || s.cakra < 100 || s.jeda > 0) return
  if (TOKOH[R.orang[aku()].karakter].id === 'gunadharma') return bukaBiru()   // satu-satunya yang perlu memilih dulu
  kon.kirim({ t: 'skill' })
}
$('#kartu').onclick = () => { if (A?.kartu) kon.kirim({ t: 'kartu' }) }

const tutupChat = () => { $('#pilih-chat').hidden = true; $('#chat').setAttribute('aria-expanded', false) }
function kirimChat(i) { tutupChat(); kon.kirim({ t: 'chat', i }); jedaChat = 5000; info(i < EMOT.length ? `Emot ${EMOT[i][1].toLowerCase()} muncul di TV.` : `"${CHAT[i - EMOT.length]}" muncul di TV.`); tampilSerang() }
$('#chat').onclick = () => { const buka = $('#pilih-chat').hidden; $('#pilih-chat').hidden = !buka; $('#chat').setAttribute('aria-expanded', buka); if (buka) $('#pilih-chat button').focus() }
$('#pilih-chat').append(...EMOT.map(([ikon, teks], i) => el('button', { type: 'button', ariaLabel: teks, onclick: () => kirimChat(i) }, gambarIkon(ikon))), ...CHAT.map((teks, i) => tombol(teks, () => kirimChat(EMOT.length + i), { className: 'teks' })))
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  if (!$('#sukma').hidden) return jawabSukma(false)
  if (!$('#pilih-chat').hidden) { tutupChat(); $('#chat').focus() } else if (!$('#biru').hidden) { $('#biru').hidden = true; $('#skill').focus() }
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
  $('#judul-hasil').textContent = H.menang === 'seri' ? 'Seri' : H.menang === aku() ? 'Kamu menang!' : `${namaPemain(H.menang)} menang`
  const target = R.mode === 'gelut' ? 60 : 30
  bangun($('#peringkat'), JSON.stringify([H, R.orang.map(o => o.nama)]), () => [...H.pemain.keys()].sort((a, b) => Number(b === H.menang) - Number(a === H.menang) || H.pemain[b].candi - H.pemain[a].candi).map(i => {
    const c = el('canvas'); c.setAttribute('aria-hidden', 'true'); gambarCandi(c, H.pemain[i].candi, target)
    return el('li', {}, c, el('span', { textContent: `${namaPemain(i)}: candi ${H.pemain[i].candi}/${target}${H.pemain[i].gugur ? ', gugur' : ''}` }))
  }))
  bangun($('#lanjut-hasil'), String(ketua()), () => ketua()
    ? [el('div', { className: 'baris' }, tombol('Main lagi', () => kon.kirim({ t: 'lagi' }), { className: 'utama' }), tombol('Ke ruang tunggu', () => kon.kirim({ t: 'lobi' })))]
    : [el('p', { textContent: `Tunggu ${namaPemain(R.ketua)} memulai lagi.` })])
}
// arwah bergerak selama tombol panah ditahan, satu langkah tiap LANGKAH_ARWAH
const LANGKAH_ARWAH = 150
for (const b of document.querySelectorAll('#arwah [data-arah]')) {
  let ulang = 0
  const kirim = () => kon?.kirim({ t: 'arwah', arah: b.dataset.arah }), lepas = () => clearInterval(ulang)
  b.append(gambarIkon('panah'))
  b.onpointerdown = e => { if (e.button) return; lepas(); kirim(); ulang = setInterval(() => b.offsetParent ? kirim() : lepas(), LANGKAH_ARWAH) }
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture', 'blur']) b.addEventListener(n, lepas)
  b.onclick = e => { if (!e.detail) kirim() }   // keyboard: Enter yang ditahan mengulang sendiri
  b.oncontextmenu = e => e.preventDefault()   // tekan lama tidak memunculkan menu
}
// arwah pemain lain melintasi papanku: hiasan saja, tidak menerima sentuhan, hilang sendiri
function hantu({ p, x, y }) {
  const h = $('#hantu')
  if (x === undefined) { if (h.dataset.p === String(p)) h.hidden = true; return }
  if (h.dataset.p !== String(p)) {
    const c = h.firstElementChild; gambarArwah(c, TOKOH[R.orang[p].karakter ?? 0].id); c.setAttribute('aria-label', `Arwah ${namaPemain(p)} lewat`)
    h.lastElementChild.textContent = namaPemain(p); h.dataset.p = p
  }
  h.style.left = x * 100 + '%'; h.style.top = y * 100 + '%'; h.hidden = false
  clearTimeout(tutupHantu); tutupHantu = setTimeout(() => { h.hidden = true }, 4000)
}
$('#ganti').innerHTML = IKON_GAME
$('#ganti').onclick = () => bukaPilihGame('candi', id => kon.kirim({ t: 'game', id }))
$('#keluar-lobi').onclick = () => { kon.kirim({ t: 'keluar' }); kon.tutup(); kon = null; R = null; simpanan.taruh('candi-kode', ''); tampil() }

// ---------- kabar dari server ----------
function kabar(m) {
  const saya = aku()
  if (m.t === 'hantu') return hantu(m)
  if (m.t === 'awas') {
    const apa = m.jenis === 'puing' ? (m.n ? `${m.n} puing` : 'Robohan candi') : NAMA_KARTU[m.jenis]
    if (m.ke === saya) infoKena(m.dari === saya ? `${apa} dari kerismu sendiri.` : `${apa} dari ${namaPemain(m.dari)}!${m.jenis === 'puing' ? ' Hapus garis.' : ''}`)
    else if (m.dari === saya) info(`${apa} ke ${namaPemain(m.ke)}.`)
    return
  }
  if (m.t === 'kena') {
    if (m.ke !== saya) {
      if (m.dari === saya) info(`${namaPemain(m.ke)} terkena.`)
      if (KARTU_ADEGAN[m.jenis]) adegan(KARTU_ADEGAN[m.jenis], dataAdegan(m, m.ke, m.roboh || m.n), NAMA_KARTU[m.jenis], `Menimpa ${namaPemain(m.ke)}.`)
      return
    }
    if (m.jenis !== 'jin') {
      suara.bunyi('kena')
      const puing = m.jenis === 'puing'
      const akibat = { banjir: `${m.n} puing menggenangi dua baris bawah`, gempa: 'baris di papanmu bergeser', buto: `batu besar jatuh ke papanmu${m.roboh ? ` dan candimu roboh ${m.roboh} tingkat` : ''}`, gunung: 'abu menutup separuh bawah papanmu', santet: 'papanmu beku 3 detik' }[m.jenis]
      // satu baris di HP sempit, jadi kalimatnya pendek
      const siapa = m.dari === saya ? 'Kerismu' : namaPemain(m.dari)
      if (puing) infoKena(!m.roboh ? `Dari ${siapa}: ${m.n} puing masuk.` : m.n ? `${siapa}: ${m.n} puing, roboh ${m.roboh}.` : `${siapa} merobohkan candimu ${m.roboh}.`)
      else adegan(KARTU_ADEGAN[m.jenis], dataAdegan(m, saya, m.roboh || m.n), NAMA_KARTU[m.jenis], `${m.dari === saya ? 'Kerismu sendiri berbalik' : `Dari ${namaPemain(m.dari)}`}: ${akibat}.`, true)
      guncang(GETAR[m.jenis] ?? [200, 100, 200])
    }
    if (m.jenis === 'gunung') { abu = m.lama; info(`Gunung Meletus dari ${namaPemain(m.dari)}.`) }
    else if (m.jenis === 'santet') { santet = m.lama; batalSeret(); info(`Santet ${namaPemain(m.dari)}: beku 3 detik.`) }
    else {
      const dulu = meja.papan, hasil = kenai(meja, { jenis: m.jenis, n: m.n }, acak); meja = hasil.meja
      if (m.jenis !== 'jin') { petakBaru = [...meja.papan].flatMap((c, i) => c !== '.' && dulu[i] === '.' ? [i] : []); if ($('#sorot').hidden) tandaiBaru() }
      const apa = m.jenis === 'puing' ? 'puing' : NAMA_KARTU[m.jenis]
      if (m.jenis !== 'puing') info(m.jenis === 'jin' ? 'Pasukan Jin: 2 baris bawah kosong.' : m.roboh ? `Candimu roboh ${m.roboh} tingkat.` : hasil.diganti ? `Kena ${apa}, balok diganti.` : `Kena ${apa} dari ${namaPemain(m.dari)}.`)
      lapor(); mejaBerubah()
    }
    return tampil()
  }
  if (m.t === 'skill') {
    const t = TOKOH.find(t => t.id === m.tokoh), kena = m.dari !== saya && (m.q === saya || m.tokoh === 'jonggrang' && !sayaS()?.kebal)
    adegan(SKILL_ADEGAN[m.tokoh], dataAdegan(m, m.q ?? null), t.skill, m.dari === saya ? 'Power up kamu.' : kena ? `${namaPemain(m.dari)} mengenaimu: ${t.efek.toLowerCase()}` : `Dipakai ${namaPemain(m.dari)}.`, kena)
    if (kena) { guncang([200, 100, 200]); suara.bunyi('kena') }
    if (m.dari !== saya) return info(`${namaPemain(m.dari)} memakai ${t.skill}.`)
    info(`${t.skill} dipakai.`)
    if (m.tokoh === 'gunadharma') { meja = periksa(pilihBalok(meja, m.balok), acak).meja; sisaBalok = batasMs(); lapor(); mejaBerubah() }
    return
  }
  if (m.t === 'genderang') { adegan('sistem-genderang-perang', dataAdegan(m), 'Genderang Perang', `Sebentar lagi ${batasMs(true) / 1000} detik per balok.`); getar([60, 60, 60]); return info(`Genderang Perang! Segera ${batasMs(true) / 1000} detik.`) }
  if (m.t === 'kala') {
    const turun = m.rontok[saya] ?? 0
    beku = m.lama; $('#biru').hidden = true; tutupChat(); batalSeret(); tutupSorotan()
    $('#kala').hidden = false
    putar($('#adegan-kala'), m.dari === saya ? 'hp-kala-pemilik' : 'hp-kala-korban', dataAdegan(m, saya))
    if (m.dari !== saya) { guncang([200, 100, 200, 100, 400], $('#adegan-kala')); suara.bunyi('kena') }
    $('#ket-kala').textContent = m.dari === saya ? 'Kartumu menghantam semua lawan. Candimu aman. Waktu berhenti.' : turun ? `${namaPemain(m.dari)} melepas Batara Kala. Candimu roboh ${turun} tingkat.` : `${namaPemain(m.dari)} melepas Batara Kala. Candimu aman.`
  }
}

function pesan(m) {
  if (m.t === 'pindah') { const n = R && aku() >= 0 ? R.orang[aku()].nama : ''; simpanan.taruh('candi-kode', ''); kon.tutup(); return pindahHp(m.ke, kode, n) }
  if (m.t === 'tolak') { $('#ket-gabung').textContent = m.sebab; if (aku() < 0) { kon.tutup(); kon = null; R = null; tampil() } return }
  if (m.t === 'tutup') { kon.tutup(); kon = null; R = null; simpanan.taruh('candi-kode', ''); $('#ket-gabung').textContent = m.sebab === 'pindah' ? 'Ruang ini dibuka di tab lain.' : 'Ruang tidak ditemukan. Cek kode di layar TV.'; return tampil() }
  if (m.t === 'ruang') {
    const selesaiBaru = R?.status === 'main' && m.status === 'selesai'
    R = m
    if (aku() >= 0) simpanan.taruh('candi-kode', kode)
    if (R.status !== 'main') { candiTadi = null; hentikan($('#adegan-mini')); tutupAdegan(); $('#hantu').hidden = true; $('#hantu').dataset.p = '' }
    if (selesaiBaru) getar(R.hasil?.menang === aku() ? [80, 60, 80, 60, 300] : [300])
    if (R.status === 'main') mulaiPada = performance.now() + R.hitung
    else { meja = null; ronde = null; A = null; S = null; $('#kala').hidden = true; $('#hitung').hidden = true }
    return tampil()
  }
  if (m.t === 'ronde') {
    S = m; terimaRonde = performance.now(); beku = m.beku; if (!beku) $('#kala').hidden = true; tampil()
    const c = m.pemain[aku()]?.candi
    if (c !== undefined) { if (candiTadi !== null && c > candiTadi) candiNaik(c - candiTadi, c, m.target); candiTadi = c }
    return
  }
  if (m.t === 'aku') {
    A = m
    if (m.main !== ronde) { ronde = m.main; nyawaTadi = null; petakBaru = []; sisaBalok = batasMs(); santet = abu = 0; info('Seret atau ketuk balok ke papan.') }
    if (m.meja) { meja = m.meja; mejaBerubah() }
    if (!R?.jeda) tampilSukma(m.tawar)
    return tampil()
  }
  if (meja && R) kabar(m)
}

// ---------- jam ----------
let terimaRonde = 0   // kapan potret ronde terakhir datang; di antaranya jam dihitung sendiri
/** Timer ronde di dasar layar. Berdiri sendiri: tetap jalan saat pop-up terbuka atau sudah jadi arwah. */
function tampilJam(kini) {
  const ada = !LATIHAN && R?.status === 'main' && !!S
  for (const e of document.querySelectorAll('.jam')) e.hidden = !ada
  if (!ada) return
  // potret datang tiap detik, jadi paling banyak sedetik yang dikira sendiri; dijeda atau Batara Kala berarti diam
  const lewat = R.jeda || S.beku ? 0 : Math.min(1000, kini - terimaRonde), { teks, tingkat } = jamHp(S.sisa - lewat, S.genderang)
  for (const e of document.querySelectorAll('.jam')) {
    if (e.dataset.tingkat !== tingkat) e.dataset.tingkat = tingkat
    if (e.lastElementChild.textContent !== teks) e.lastElementChild.textContent = teks
  }
}
function detak() {
  const kini = performance.now(), ms = kini - lalu; lalu = kini
  tampilJam(kini)
  if (jedaChat > 0) { jedaChat = Math.max(0, jedaChat - ms); if (!LATIHAN && R?.status === 'main') tampilSerang() }
  const hitung = !LATIHAN && R?.status === 'main' ? Math.ceil((mulaiPada - kini) / 1000) : 0
  $('#hitung').hidden = hitung <= 0; if (hitung > 0) $('#hitung b').textContent = hitung
  if (!bermain()) return
  if (beku) { beku = Math.max(0, beku - ms); if (!beku) $('#kala').hidden = true; return }
  if (!$('#sorot').hidden) return   // sedang disorot: waktu balok, santet, dan abu baru berjalan setelah pop-up tertutup
  santet = Math.max(0, santet - ms); abu = Math.max(0, abu - ms)
  $('#kunci').hidden = !santet; if (santet) $('#kunci b').textContent = `Santet! Beku ${Math.ceil(santet / 1000)}`
  $('#abu').hidden = !abu
  // Genderang Perang: waktu tiap balok tinggal separuh, kecuali yang sedang kebal
  const genderang = !LATIHAN && !!S?.genderang && !sayaS()?.kebal, batas = batasMs(genderang)
  sisaBalok = Math.min(sisaBalok, batas) - ms
  const detik = Math.ceil(sisaBalok / 1000)
  if (detik !== detikBunyi) { if (detik > 0 && detik <= 3) suara.bunyi('waktu'); detikBunyi = detik }
  $('.waktu').classList.toggle('genderang', genderang)
  $('.waktu i').style.width = Math.max(0, sisaBalok) / batasMs() * 100 + '%'; $('#sisa').textContent = `Taruh dalam ${Math.max(0, Math.ceil(sisaBalok / 1000))} detik`
  if (sisaBalok > 0) return
  const r = taruhAcak(meja, acak)
  if (r) terapkanTaruh(r, 'Waktu habis. ')
  else { meja = periksa(meja, acak).meja; sisaBalok = batas; lapor(); mejaBerubah() }
  getar([120, 80, 120]); notif('Waktu habis', r ? 'Balok ditaruh otomatis.' : 'Balok diganti sistem.')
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

$('#lagi').onclick = () => { meja = mejaBaru(acak, MODE_LATIHAN); nyawaTadi = null; candiLatihan = 0; pilih = 0; sisaBalok = batasMs(); info('Seret atau ketuk balok ke papan.'); mejaBerubah() }
window.UJI = {
  meja: () => meja,
  terima: m => pesan(m),   // pesan tiruan dari server, untuk hal yang sulit dipancing lewat permainan
  siap: () => bermain() && $('#hitung').hidden,
  kirim: m => kon.kirim(m),
  atur(m) { meja = periksa(m, acak).meja; sisaBalok = batasMs(); lapor(); mejaBerubah() },
  habiskan() { sisaBalok = 0; detak() },
}

if (LATIHAN) mejaBerubah()
else {
  nama = simpanan.ambil('nama') ?? ''; $('#nama').value = nama; $('#kode').value = kodePath
  // halaman dimuat ulang di tengah permainan: langsung masuk lagi
  const pindahan = kodePath ? namaPindahan(kodePath) : ''   // datang dari game lain: bergabung lagi sendiri
if (pindahan) nama = pindahan
if (kodePath && (pindahan || (nama && simpanan.ambil('candi-kode') === kodePath))) { kode = kodePath; sambungkan() }
  tampil()
}
