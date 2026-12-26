// Beranda: game dipilih lewat kartu kotak di kiri, cuplikannya diputar di belakang, OK membuat ruang.
import { musik } from '/musik.js'

export const GAME = [
  { id: 'ular', nama: 'Ular Tangga Nusantara', ket: '2 sampai 5 pemain, mode santai dan gelut', sampul: '/ular-tangga/png/sampul.webp', tombol: 'Gabung', api: '/api/ruang', layar: '/layar/',
    adegan: ['Dapat angka 6, bidak masuk papan', 'Kocok dadu dari HP masing-masing', 'Pakai kartu, lempar dua dadu', 'Kartu serang membuat lawan mundur'] },
  { id: 'candi', nama: 'Adu Candi', ket: '2 sampai 5 pemain, susun batu sampai candimu berdiri', sampul: '/adu-candi/sampul.webp', tombol: 'Masuk ruang', api: '/api/candi', layar: '/adu-candi/layar/',
    adegan: ['Seret balok di HP, hapus garisnya', 'Candi semua pemain tumbuh di layar', 'Isi cakra, pakai power up ke lawan', 'Amuk Batara Kala merobohkan candi'] },
  { id: 'petasan', nama: 'Perang Petasan', ket: '2 sampai 5 pemain, robot terakhir yang bertahan menang', sampul: '/perang-petasan/sampul.webp', tombol: 'Ikut bermain', api: '/api/petasan', layar: '/perang-petasan/?kode=',
    adegan: ['Taruh petasan, lalu cepat menjauh', 'Ledakan membongkar kotak dan membuka jalan', 'Awas, motor kurir melintasi arena', 'Kena ledakan, nyawa robot berkurang'] },
]
const LAMA = 2.5, KUNCI = 'panduan-home'
const IKON = { jalan: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', henti: '<path d="M7 4l13 8-13 8z"/>' }
const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">${d}</svg>`

let akar, video, buatRuang, i = 0, tampil = false, jalan = !matchMedia('(prefers-reduced-motion: reduce)').matches, mundur = 0, jam = 0, bingkai = 0, disapa = false
const berkas = new Map(), $ = s => akar.querySelector(s), dialogBuka = () => !!document.querySelector('dialog[open]')
export const pilihan = () => GAME[i]

const sembunyi = () => { try { return localStorage.getItem(KUNCI) === 'sembunyi' } catch { return false } }
const simpan = ya => { try { ya ? localStorage.setItem(KUNCI, 'sembunyi') : localStorage.removeItem(KUNCI) } catch { /* penyimpanan ditutup: panduan muncul lagi lain kali */ } }

export function pasang(elemen, aksi) {
  akar = elemen; buatRuang = aksi.buat
  akar.innerHTML = `<div class="film"><video muted loop playsinline preload="none"></video><div class="belum" hidden></div></div>
  <header><h1>Game Keluarga</h1><div class="alat-atas"><button type="button" data-a="panduan">Panduan</button><button type="button" data-a="lain">Tampilkan ruang yang sudah ada</button><button type="button" data-a="musik"></button>${document.fullscreenEnabled ? '<button type="button" data-a="penuh">Layar penuh</button>' : ''}</div></header>
  <div class="dek">
    <nav class="rak-game" aria-label="Pilih game">${GAME.map((g, n) => `<button type="button" data-a="game" data-v="${n}">${g.sampul ? `<img alt="" width="184" height="184" src="${g.sampul}">` : '<i></i>'}<em>${n + 1}</em><span>${g.nama}</span></button>`).join('')}</nav>
    <div class="info"><h2></h2><p class="adegan"></p><div class="kendali"><button type="button" class="putar" data-a="putar"></button>${[0, 1, 2, 3].map(n => `<button type="button" class="ruas" data-a="adegan" data-v="${n}"><i></i></button>`).join('')}</div><p class="ket"></p><p class="salah" role="alert"></p></div>
    <button type="button" class="ok" data-a="ok"></button>
  </div>
  <div class="hitung" role="alertdialog" aria-labelledby="hitung-judul" hidden><span id="hitung-judul"></span><b aria-live="assertive"></b><button type="button" data-a="batal">Batal</button></div>`
  video = $('video')
  akar.addEventListener('click', klik)
  for (const e of ['play', 'pause', 'seeked', 'loadeddata']) video.addEventListener(e, gambar)
  addEventListener('keydown', tombol)
  document.addEventListener('visibilitychange', atur)
  addEventListener('pageshow', e => { if (e.persisted) batal() })   // kembali dari halaman game: hitungan lama dibuang
  musik.saatBerubah(suara)
  const panduan = document.getElementById('panduan')
  panduan.addEventListener('close', () => { simpan(document.getElementById('panduan-jangan').checked); atur() })
  document.getElementById('lain').addEventListener('close', atur)
  ganti(0, true); suara()
}
export function tampilkan(ya) {
  if (ya === tampil) return
  tampil = ya; akar.hidden = !ya
  if (!ya) batal()
  else if (!disapa) { disapa = true; if (!sembunyi()) panduan() }
  atur()
}

function panduan() {
  document.getElementById('panduan-langkah').innerHTML = ['Buka halaman ini di laptop atau TV.', 'Pilih game lewat kartunya, atau tekan angka 1 sampai 3.',
    'Tekan OK. Ruang dibuat setelah hitungan 3, dan bisa dibatalkan.', `Pindai kode QR dengan kamera HP, isi nama, lalu tekan <b>${pilihan().tombol ?? 'Gabung'}</b>.`].map(t => `<li>${t}</li>`).join('')
  document.getElementById('panduan-jangan').checked = sembunyi()
  document.getElementById('panduan').showModal(); atur()
}
function ganti(n, awal) {
  if (n === i && !awal) return
  batal(); i = n
  const g = pilihan(), ada = !!g.adegan
  for (const b of akar.querySelectorAll('[data-a=game]')) b.setAttribute('aria-pressed', +b.dataset.v === i)
  $('h2').textContent = g.nama; $('.ket').textContent = g.ket; $('.salah').textContent = ''
  $('.belum').hidden = ada; video.hidden = !ada; $('.kendali').hidden = !ada; $('.adegan').textContent = ada ? g.adegan[0] : 'Belum ada cuplikan.'
  for (const b of akar.querySelectorAll('.ruas')) b.setAttribute('aria-label', ada ? `Adegan ${+b.dataset.v + 1}: ${g.adegan[b.dataset.v]}` : '')
  const ok = $('.ok'); ok.disabled = !ada; ok.innerHTML = ada ? 'OK<small>untuk main</small>' : '<small>belum ada</small>'
  video.pause(); video.removeAttribute('src')
  if (ada) { video.poster = `/cuplikan/${g.id}.webp`; video.setAttribute('aria-label', 'Cuplikan ' + g.nama); muat(g) } else video.removeAttribute('poster')
  video.load(); gambar()
  if (!awal) { const f = $('.film'); f.classList.remove('ganti'); void f.offsetWidth; f.classList.add('ganti') }
}
/** Diunduh utuh dulu: server aset tidak melayani potongan, padahal Safari dan loncat adegan memerlukannya. */
async function muat(g) {
  if (!berkas.has(g.id)) berkas.set(g.id, fetch(`/cuplikan/${g.id}.mp4`).then(r => r.ok ? r.blob() : Promise.reject(new Error(r.status))).then(b => URL.createObjectURL(b)).catch(() => { berkas.delete(g.id); return null }))   // gagal: poster tetap tampil, dicoba lagi saat dipilih ulang
  const alamat = await berkas.get(g.id)
  if (alamat && g === pilihan() && video.getAttribute('src') !== alamat) { video.src = alamat; atur() }
}
/** Video hanya berputar saat memang terlihat. */
function atur() {
  const boleh = tampil && jalan && !mundur && !document.hidden && !dialogBuka() && !!video.getAttribute('src')
  if (boleh) video.play().catch(() => {}); else video.pause()
  gambar()
}
function gambar() {
  cancelAnimationFrame(bingkai)
  const g = pilihan(), putar = $('.putar')
  if (putar.dataset.s !== String(jalan)) { putar.dataset.s = jalan; putar.innerHTML = svg(jalan ? IKON.jalan : IKON.henti); putar.setAttribute('aria-label', jalan ? 'Jeda cuplikan' : 'Putar cuplikan') }
  if (!g.adegan) return
  const n = Math.min(3, Math.floor(video.currentTime / LAMA)), teks = $('.adegan')
  if (teks.textContent !== g.adegan[n]) teks.textContent = g.adegan[n]
  akar.querySelectorAll('.ruas').forEach((r, k) => { r.firstChild.style.transform = `scaleX(${k < n ? 1 : k > n ? 0 : video.currentTime / LAMA - n})`; r.setAttribute('aria-current', k === n) })
  if (!video.paused) bingkai = requestAnimationFrame(gambar)
}

function hitung() {
  if (mundur || !pilihan().adegan) return
  mundur = 3; $('.salah').textContent = ''
  const h = $('.hitung'); h.hidden = false; $('#hitung-judul').textContent = 'Membuat ruang ' + pilihan().nama; h.querySelector('b').textContent = mundur; h.querySelector('button').focus(); atur()
  jam = setInterval(async () => {
    if (--mundur > 0) return void (h.querySelector('b').textContent = mundur)
    clearInterval(jam); mundur = -1   // sedang meminta ruang: tombol Batal tidak berlaku lagi
    h.querySelector('b').textContent = ''; h.querySelector('button').hidden = true
    try { await buatRuang(pilihan()) } catch (e) { batal(); $('.salah').textContent = e instanceof TypeError ? 'Server tidak bisa dihubungi. Coba lagi.' : e.message; $('.ok').focus() }
  }, 1000)
}
function batal() {
  clearInterval(jam); mundur = 0
  const h = $('.hitung'); if (h.hidden) return
  h.hidden = true; h.querySelector('button').hidden = false; atur()
}
function suara() {
  const b = $('[data-a=musik]'); b.textContent = musik.bunyi ? 'Matikan musik' : 'Nyalakan musik'
}
function klik(e) {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return
  const { a, v } = b.dataset
  if (a === 'game') ganti(+v)
  else if (a === 'putar') { jalan = !jalan; atur() }
  else if (a === 'adegan') { video.currentTime = v * LAMA; gambar() }
  else if (a === 'ok') hitung()
  else if (a === 'batal') { batal(); $('.ok').focus() }
  else if (a === 'panduan') panduan()
  else if (a === 'lain') { document.getElementById('lain').showModal(); atur() }
  else if (a === 'musik') musik.ganti()
  else if (a === 'penuh') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}) }
}
/** Remote TV dan papan ketik: panah atau angka memindah saluran, Escape membatalkan hitungan. */
function tombol(e) {
  if (!tampil || dialogBuka() || e.ctrlKey || e.metaKey || e.altKey) return
  if (mundur) { if (e.key === 'Escape' && mundur > 0) { batal(); $('.ok').focus() } return }
  const arah = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]
  const n = arah ? (i + arah + GAME.length) % GAME.length : GAME[+e.key - 1] ? +e.key - 1 : null
  if (n === null) return
  e.preventDefault(); const diKartu = document.activeElement?.dataset.a === 'game'; ganti(n); if (diKartu) $(`[data-a=game][data-v="${n}"]`).focus()
}
