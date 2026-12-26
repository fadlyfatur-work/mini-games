// Prototipe layar HP dan TV. Datanya contoh; aturan main sesungguhnya belum ada, jadi gerak, petasan, dan jeda skill di sini hanya tiruan.
import * as THREE from 'three'
import { RoomEnvironment } from '/ular-tangga/vendor/RoomEnvironment.js'
import qrcode from '/vendor/qrcode.js'
import { ARENA, buatArena } from './arena.js'
import { susunTumpukan } from './ronde.js'
import { ROBOT, buatRobot, penanda } from './robot.js'
import { LEBAR, TINGGI, ledakan, muncul, pagar } from './aturan.js'
import { pasangCahaya, STUDIO } from './cahaya.js'
import { buatItem } from './item.js'
import { buatApi, buatBahaya, buatPetasan } from './efek.js'

const q = new URL(location).searchParams
if (q.has('foto')) document.body.classList.add('foto')
const $ = s => document.querySelector(s), ui = $('#ui')
const JURUS = {
  paket: { ket: 'Taruh kotak tameng di depan', jeda: 12, ikon: '<path d="M8 16l16-8 16 8v18l-16 8-16-8z M8 16l16 8 16-8 M24 24v18"/>' },
  horeg: { ket: 'Gelombang suara memperlambat lawan', jeda: 14, ikon: '<path d="M8 19h7l10-9v28l-10-9H8z M31 17c4 4 4 10 0 14 M36 11c8 8 8 18 0 26"/>' },
  pelari: { ket: 'Lari cepat dan kebal ledakan', jeda: 24, ikon: '<path d="M27 6L12 27h11l-2 15 15-21H25z"/>' },
  streamer: { ket: 'Klon hologram, lalu tukar tempat', jeda: 14, ikon: '<path d="M8 12h18v24H8z M22 12h18v24H22" stroke-dasharray="4 4"/><path d="M8 12h18v24H8z"/>' },
  pendaki: { ket: 'Diam 2 detik, HP tambah 25', jeda: 20, ikon: '<path d="M18 8h12v10h10v12H30v10H18V30H8V18h10z"/>' },
  mancing: { ket: 'Kail menarik lawan mendekat', jeda: 15, ikon: '<path d="M30 6v24a9 9 0 0 1-18 0v-4l6 6 M30 6h6"/>' },
}
const ikonJurus = id => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${JURUS[id].ikon}</svg>`
const PESERTA = [['Pemain 1', 'streamer', 65], ['Pemain 2', 'paket', 100], ['Pemain 3', 'horeg', 30], ['Pemain 4', 'pelari', 0], ['Bot', 'pendaki', 85]]
const info = id => ROBOT.find(r => r.id === id)

// ---------- 3D ----------
const r = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true })
r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08
const lingkungan = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture

/** Gambar kecil (wajah robot, ikon bekal, contoh arena) dipotret dari model yang sama dengan permainannya. */
const potret = (() => {
  const c = document.createElement('canvas'), p = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true })
  p.toneMapping = THREE.ACESFilmicToneMapping; p.shadowMap.enabled = true
  const env = new THREE.PMREMGenerator(p).fromScene(new RoomEnvironment(), 0.04).texture
  return (w, h, isi, dari, ke, fov, cahaya = STUDIO, latar = false) => { p.setSize(w, h, false); const s = new THREE.Scene(); s.environment = env; pasangCahaya(s, cahaya, { luas: latar ? 13 : 2, tengah: new THREE.Vector3(...ke), bayang: 1024 }); if (!latar) s.background = null; s.add(isi); const k = new THREE.PerspectiveCamera(fov, w / h, 0.1, 90); k.position.set(...dari); k.lookAt(...ke); p.render(s, k); return c.toDataURL() }
})()
const WAJAH = Object.fromEntries(ROBOT.map(d => { const o = buatRobot(d.id); o.rotation.y = 0.45; return [d.id, potret(220, 250, o, [0, 1.3, 3.1], [0, 0.66, 0], 30)] }))
const BEKAL = Object.fromEntries(['petasan', 'ledakan', 'sepatu', 'tendang', 'armor'].map(id => [id, potret(72, 72, buatItem(id, { alas: false }), [0.2, 0.9, 1.5], [0, 0.3, 0], 30)]))
const BOM = potret(160, 160, buatPetasan('#FFC53D', 0), [0, 1.25, 1.9], [0, 0.42, 0], 32)
let CONTOH = null
const contohArena = () => CONTOH ??= Object.fromEntries(ARENA.map(a => { const x = buatArena(a.id); return [a.id, potret(480, 390, x.adegan, [7.5, 17, 14.5], [7.5, 0, 5.3], 34, x.cahaya, true)] }))

const wajah = (id, kelas = '') => `<img class="wajah ${kelas}" src="${WAJAH[id]}" alt="" width="220" height="250" style="--w:${info(id).warna}">`
let dunia = null, arenaPilih = q.get('arena') ?? 'gudang'
function susun(genting) {
  const BAHAYA = ledakan(8, 4, 2, () => null, arenaPilih).petak.map(p => [p.kx, p.kz])   // jangkauan contoh petasan di (8, 4)
  const tumpuk = susunTumpukan(arenaPilih, 7); for (const [x, z] of BAHAYA) tumpuk[z * LEBAR + x] = 0
  const a = buatArena(arenaPilih, 7, { tumpuk }), s = new THREE.Scene(); s.environment = lingkungan
  pasangCahaya(s, a.cahaya, { tengah: new THREE.Vector3(LEBAR / 2, 0, TINGGI / 2), luas: 13, kabut: true, bayang: 2048 }); s.add(a.adegan)
  const robot = PESERTA.map(([, id], i) => { const o = buatRobot(id), m = muncul([4, 1, 2, 3, 0][i]); o.position.set(m.x, 0, m.z); penanda(o, info(id).warna); s.add(o); return o })
  const bom = buatPetasan(info('paket').warna, genting ? 2 : 1); bom.position.set(8.5, 0, 4.5); s.add(bom)
  const awas = BAHAYA.map(([x, z]) => { const b = buatBahaya(); b.position.set(x + 0.5, 0, z + 0.5); s.add(b); return [x, z] })
  const kilat = new THREE.PointLight('#FF9A3C', 0, 6, 1.6); s.add(kilat)   // satu lampu tetap: menambah lampu saat main menyusun ulang shader dan tersendat
  return { s, kilat, petak: a.petak, robot, saya: robot[0], bahaya: awas, bom: [] }
}
const kam = new THREE.PerspectiveCamera(32, 1, 0.1, 80)
let mode = 'tv'
function gambar() {
  r.setSize(innerWidth, innerHeight, false); if (!dunia) return
  kam.aspect = innerWidth / innerHeight
  if (mode === 'hp') { const p = dunia.saya.position; kam.fov = 46; kam.position.set(p.x, 5.4, p.z + 4); kam.lookAt(p.x, 0, p.z - 0.9) }
  else { kam.fov = 32; const miring = 0.42, t = Math.tan(kam.fov * Math.PI / 360), jauh = Math.max((TINGGI + 7.6) / 2 / t, (LEBAR + 6.6) / 2 / t / kam.aspect), z = TINGGI / 2 - 0.9; kam.position.set(LEBAR / 2, jauh * Math.cos(miring), z + jauh * Math.sin(miring)); kam.lookAt(LEBAR / 2, 0, z) }
  kam.updateProjectionMatrix(); r.render(dunia.s, kam); gambarPeta()
}
function gambarPeta() {
  const c = $('.peta'); if (!c || !dunia) return
  const g = c.getContext('2d'), u = c.width / LEBAR, v = c.height / TINGGI
  for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) { const t = dunia.petak.get(`${x},${z}`); g.fillStyle = t === 'pagar' ? '#2E1F16' : t === 'tumpuk' ? '#C99356' : '#F4EEE3'; g.fillRect(x * u, z * v, u + 1, v + 1) }
  g.fillStyle = 'rgba(217,60,45,.75)'; for (const [x, z] of dunia.bahaya) g.fillRect(x * u, z * v, u, v)
  dunia.robot.forEach((o, i) => { if (!PESERTA[i][2]) return; g.beginPath(); g.arc(o.position.x * u, o.position.z * v, u * (i ? 0.42 : 0.55), 0, 7); g.fillStyle = info(PESERTA[i][1]).warna; g.fill(); g.lineWidth = i ? 1.5 : 3; g.strokeStyle = i ? '#2E1F16' : '#FFF'; g.stroke() })
}

// ---------- kendali tiruan ----------
let arah = [0, 0], hadap = [0, 1], petasanSisa = 2, jalan = 0, lalu = 0
const tembok = (x, z) => [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].some(([dx, dz]) => { const kx = Math.floor(x + dx), kz = Math.floor(z + dz); return pagar(kx, kz, arenaPilih) || dunia.petak.has(`${kx},${kz}`) })
function langkah(kini) {
  const dt = Math.min(0.05, (kini - lalu) / 1000); lalu = kini; const p = dunia?.saya.position
  if (!p || (!arah[0] && !arah[1])) { jalan = 0; return }
  const x = p.x + arah[0] * 3.5 * dt, z = p.z + arah[1] * 3.5 * dt
  if (!tembok(x, p.z)) p.x = x; if (!tembok(p.x, z)) p.z = z
  gambar(); jalan = requestAnimationFrame(langkah)
}
function gerakkan(x, y) {
  arah = [x, y]; if (x || y) { hadap = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]; if (dunia) dunia.saya.rotation.y = Math.atan2(x, y) }
  if ((x || y) && !jalan) { lalu = performance.now(); jalan = requestAnimationFrame(langkah) }
}
function petasan(lempar) {
  if (petasanSisa < 1 || !dunia) return
  const d = dunia, p = d.saya.position; let x = Math.floor(p.x), z = Math.floor(p.z)
  if (lempar) for (let j = 3; j > 0; j--) { const tx = x + lempar[0] * j, tz = z + lempar[1] * j; if (!pagar(tx, tz, arenaPilih) && !d.petak.has(`${tx},${tz}`)) { x = tx; z = tz; break } }
  const kena = [[x, z]]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let j = 1; j <= 2; j++) { const tx = x + dx * j, tz = z + dz * j; if (pagar(tx, tz, arenaPilih) || d.petak.has(`${tx},${tz}`)) break; kena.push([tx, tz]) }
  const taruh = (o, [cx, cz]) => { o.position.set(cx + 0.5, 0, cz + 0.5); d.s.add(o); return o }
  const bom = taruh(buatPetasan(info('streamer').warna, 0), [x, z]), lantai = kena.map(c => taruh(buatBahaya(), c)); d.bahaya.push(...kena); petasanSisa--; segarPetasan(); gambar()
  setTimeout(() => {
    d.s.remove(bom, ...lantai); const api = kena.map((c, i) => taruh(buatApi({ pusat: !i, biji: i + 3, lampu: false }), c)); d.kilat.position.set(x + 0.5, 0.9, z + 0.5); d.kilat.intensity = 6; if (d === dunia) gambar()
    setTimeout(() => { d.s.remove(...api); d.kilat.intensity = 0; d.bahaya = d.bahaya.filter(c => !kena.includes(c)); petasanSisa++; segarPetasan(); if (d === dunia) gambar() }, 450)
  }, 3000)
}
function segarPetasan() { const b = $('.analog.petasan'), n = $('#sisa'); if (b) { b.disabled = petasanSisa < 1; n.textContent = petasanSisa } }
function analog(el, { geser, lepas }) {
  let id = null, asal, v = [0, 0]
  const set = e => { let x = e.clientX - asal[0], y = e.clientY - asal[1]; const j = Math.hypot(x, y), maks = 46; if (j > maks) { x *= maks / j; y *= maks / j } v = [x / maks, y / maks]; el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); geser?.(v) }
  el.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id) } catch { /* penunjuk tiruan tidak bisa ditangkap */ } const b = el.getBoundingClientRect(); asal = [b.x + b.width / 2, b.y + b.height / 2]; set(e) })
  el.addEventListener('pointermove', e => { if (e.pointerId === id) set(e) })
  const usai = e => { if (e.pointerId !== id) return; id = null; el.style.setProperty('--x', '0px'); el.style.setProperty('--y', '0px'); const akhir = v; v = [0, 0]; lepas?.(akhir, e.type === 'pointercancel') }
  el.addEventListener('pointerup', usai); el.addEventListener('pointercancel', usai)
}
const tombolArah = new Set(), PANAH = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const dariPanah = () => { let x = 0, y = 0; for (const k of tombolArah) { x += PANAH[k][0]; y += PANAH[k][1] } const j = Math.hypot(x, y) || 1; gerakkan(x / j, y / j) }
addEventListener('keydown', e => {
  if (!$('.analog.gerak') || $('#keluar').open) return
  if (PANAH[e.key]) { e.preventDefault(); tombolArah.add(e.key); dariPanah() } else if (e.key === 'f') petasan(hadap); else if (e.key === 'e') $('.jurus')?.click()
})
addEventListener('keyup', e => { if (tombolArah.delete(e.key)) dariPanah() })
let hitung = 0
function pakaiJurus(b, lama) {
  let sisa = lama; b.disabled = true; const s = b.querySelector('span'); s.textContent = sisa
  clearInterval(hitung); hitung = setInterval(() => { s.textContent = --sisa || ''; if (sisa <= 0) { clearInterval(hitung); b.disabled = false } }, 1000)
}

// ---------- layar ----------
const hp = (isi, kelas = '') => `<div class="hp ${kelas}">${isi}</div>`, tv = isi => `<div class="tv">${isi}</div>`
const bagikan = (...n) => n.map(x => `<li><img src="${BEKAL[x[0]]}" alt="${x[1]}" width="72" height="72">${x[2] ?? ''}</li>`).join('')
const hud = ({ genting = false } = {}) => `
  <section class="kartu-saya plat" aria-label="Keadaanmu">${wajah('streamer')}<div><div class="baris"><span>Pemain 1</span><span>65 HP</span></div><div class="darah" role="img" aria-label="HP 65 dari 100"><i style="width:65%"></i></div><ul class="bekal">${bagikan(['petasan', 'Petasan sekaligus:', 2], ['ledakan', 'Jangkauan:', 2], ['sepatu', 'Sepatu:', 1], ['armor', 'Armor terpasang'])}</ul></div></section>
  <div class="atas-tengah"><div class="waktu plat${genting ? ' genting' : ''}" role="timer" aria-label="Sisa waktu">${genting ? '0:48' : '2:14'}</div>${genting ? '<div class="awas plat" role="alert">Arena menyempit. Menjauh dari tepi!</div>' : ''}</div>
  <button class="keluar plat" type="button" data-keluar aria-label="Keluar dari ronde"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H4v16h6 M15 8l5 4-5 4 M20 12H9"/></svg></button>
  <canvas class="peta" width="300" height="220" role="img" aria-label="Peta arena: posisi robot dan petak yang akan meledak"></canvas>
  <div class="analog gerak" tabindex="0" role="application" aria-label="Analog gerak. Di keyboard pakai tombol panah."><i></i><b>gerak</b></div>
  <button class="jurus" type="button" data-jurus aria-label="Skill: klon hologram">${ikonJurus('streamer')}<span></span><b>klon</b></button>
  <button class="analog petasan" type="button" aria-label="Petasan. Ketuk untuk menaruh, geser lalu lepas untuk melempar."><i><img src="${BOM}" alt="" width="160" height="160"></i><b>ketuk taruh, geser lempar</b></button>
  <span hidden id="sisa">${petasanSisa}</span>`
let pilihan = 'streamer', pemainTv = null
const kursi = () => `<ul class="kursi">${[0, 1, 2, 3, 4].map(i => { const p = pemainTv[i]; return p ? `<li>${wajah(p[1])}<b>${p[0]}</b><span>${info(p[1]).nama}</span></li>` : `<li class="kosong"><b>Kosong</b><span>${i ? 'Menunggu pemain' : 'Belum ada pemain'}</span></li>` }).join('')}</ul>`
const bolehMulai = () => pemainTv.some(p => p[0] !== 'Bot') && pemainTv.length > 1
const lobi = () => { const k = qrcode(0, 'M'); k.addData(new URL('?layar=gabung', location).href); k.make(); const c = contohArena(); return tv(`
  <section class="lobi-kiri plat"><h1>Perang Petasan</h1><div class="qr" role="img" aria-label="Kode QR untuk bergabung">${k.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><p>Pindai dengan kamera HP, atau ketik kode</p><div class="kode">ABCD</div></section>
  <section class="lobi-kanan plat"><h2>Pemain</h2>${kursi()}<h2>Arena</h2><div class="arena-daftar">${ARENA.map(a => `<button class="plat" type="button" data-arena="${a.id}" aria-pressed="${a.id === arenaPilih}"><img src="${c[a.id]}" alt="" width="480" height="390">${a.nama}</button>`).join('')}</div>
  <div class="lobi-aksi"><p>${bolehMulai() ? 'Siap dimulai' : 'Butuh minimal 1 pemain dan 2 peserta'}</p><button class="tbl polos" type="button" data-bot ${pemainTv.length >= 5 ? 'disabled' : ''}>Tambah bot</button><button class="tbl" type="button" data-ke="tv-main" ${bolehMulai() ? '' : 'disabled'}>Mulai ronde</button></div></section>`) }
const papanNama = () => { const kartu = ([n, id, d]) => `<div class="pemain plat${d ? '' : ' gugur'}">${wajah(id)}<div><div class="baris"><span>${n}</span><span>${d ? d : 'Gugur'}</span></div><div class="darah${d <= 35 ? ' tipis' : ''}" role="img" aria-label="HP ${d} dari 100"><i style="width:${d}%"></i></div></div></div>`; return tv(`<div class="papan-nama">${PESERTA.slice(0, 2).map(kartu).join('')}<div class="waktu plat" role="timer" aria-label="Sisa waktu">2:14</div>${PESERTA.slice(2).map(kartu).join('')}</div>`) }
const hasil = () => tv(`<section class="hasil plat"><h1>Pemain 2 menang!</h1>${wajah('paket')}<ol>${[['Pemain 2', 'paket', '100 HP'], ['Bot', 'pendaki', '85 HP'], ['Pemain 1', 'streamer', '65 HP'], ['Pemain 3', 'horeg', '30 HP'], ['Pemain 4', 'pelari', 'Gugur']].map(([n, id, d], i) => `<li>${wajah(id)}<span>${i + 1}. ${n}</span><span>${d}</span></li>`).join('')}</ol><div class="aksi"><button class="tbl" type="button" data-ke="tv-main">Main lagi</button><button class="tbl polos" type="button" data-ke="tv-lobi">Kembali ke lobi</button></div></section>`)

const LAYAR = {
  gabung: { judul: 'HP: gabung', buat: () => hp(`<form class="gabung" novalidate><h1>Perang Petasan</h1><div class="dua"><div><label for="nama">Namamu</label><input id="nama" maxlength="12" autocomplete="off" required></div><div><label for="kode">Kode ruang</label><input id="kode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${q.get('kode') ?? ''}" required></div></div><p class="salah" role="alert"></p><button class="tbl">Gabung</button></form>`, 'kertas') },
  pilih: { judul: 'HP: pilih robot', buat: () => hp(`<div class="pilih"><header><h1>Pilih robotmu</h1><button class="tbl" type="button" data-sudah>Siap</button></header><div class="robot-daftar">${ROBOT.map(d => { const dipakai = d.id === 'paket'; return `<button class="plat" type="button" data-robot="${d.id}" aria-pressed="${d.id === pilihan}" ${dipakai ? 'disabled' : ''}>${wajah(d.id)}<span>${d.nama}<small>${dipakai ? 'Dipakai Pemain 2' : JURUS[d.id].ket + '. Jeda ' + JURUS[d.id].jeda + ' detik.'}</small></span></button>` }).join('')}</div></div>`, 'kertas') },
  main: { judul: 'HP: bermain', dunia: {}, datar: true, buat: () => hp(hud()) },
  akhir: { judul: 'HP: menit terakhir', dunia: { genting: true }, datar: true, buat: () => hp(hud({ genting: true })) },
  gugur: { judul: 'HP: gugur', dunia: {}, datar: true, buat: () => hp(`<div class="pita plat"><h2>Kamu gugur</h2><p>Ganggu yang masih bertahan dari pinggir.</p></div><canvas class="peta" width="300" height="220" role="img" aria-label="Peta arena"></canvas><div class="analog gerak" tabindex="0" role="application" aria-label="Analog gerak. Di keyboard pakai tombol panah."><i></i><b>pindah</b></div><button class="tbl pisang" type="button" data-pisang>Lempar kulit pisang</button>`) },
  putus: { judul: 'HP: sambungan putus', dunia: {}, datar: true, buat: () => hp(`<div class="tirai"><div class="plat" role="alert"><h2>Sambungan terputus</h2><p>Menyambung lagi. Bila lebih dari 5 detik, bot memainkan robotmu.</p><button class="tbl" type="button" data-ke="main">Coba sekarang</button></div></div>`) },
  hasil: { judul: 'HP: hasil', dunia: {}, buat: () => hp(`<div class="tirai"><div class="plat">${wajah('streamer').replace('class="wajah ', 'style="margin:0 auto;width:74px;height:84px;--w:#15AFA4" class="wajah ')}<h2>Kamu peringkat 3</h2><p>Pemain 2 menang.</p><button class="tbl" type="button" data-ke="pilih">Main lagi</button><button class="tbl polos" type="button" data-ke="gabung">Keluar ruang</button></div></div>`) },
  'tv-kosong': { judul: 'TV: lobi kosong', dunia: {}, tv: true, pemain: [], buat: lobi },
  'tv-lobi': { judul: 'TV: lobi', dunia: {}, tv: true, pemain: PESERTA.slice(0, 3), buat: lobi },
  'tv-main': { judul: 'TV: bermain', dunia: {}, tv: true, buat: papanNama },
  'tv-hasil': { judul: 'TV: hasil', dunia: {}, tv: true, buat: hasil },
}
let kini = q.get('layar') in LAYAR ? q.get('layar') : 'main'
function tampil(nama = kini) {
  kini = nama; const L = LAYAR[nama]; clearInterval(hitung); tombolArah.clear(); gerakkan(0, 0); petasanSisa = 2
  mode = L.tv ? 'tv' : 'hp'; if (L.pemain) pemainTv = [...L.pemain]
  dunia = L.dunia ? susun(L.dunia.genting) : null; $('#c').hidden = !dunia
  document.body.classList.toggle('perlu-datar', !!L.datar); ui.innerHTML = L.buat(); if (!ui.querySelector('h1')) ui.insertAdjacentHTML('afterbegin', `<h1 class="sr">${L.judul}</h1>`); pasang(); gambar()
  history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(new URL(location).searchParams), layar: nama })}`); $('#daftar select').value = nama
}
function pasang() {
  const g = $('.analog.gerak'); if (g) analog(g, { geser: ([x, y]) => gerakkan(x, y), lepas: () => gerakkan(0, 0) })
  const p = $('.analog.petasan'); if (p) { analog(p, { lepas: ([x, y], batal) => { if (!batal) petasan(Math.hypot(x, y) > 0.45 ? (Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]) : null) } }); p.addEventListener('click', e => { if (!e.detail) petasan(null) }) }   // detail 0: dari keyboard
  const f = $('.gabung'); if (f) f.addEventListener('submit', e => {
    e.preventDefault(); const salah = f.querySelector('.salah'), kode = f.kode.value.trim().toUpperCase()
    if (!f.nama.value.trim()) { salah.textContent = 'Isi namamu dulu.'; return f.nama.focus() }
    if (kode !== 'ABCD') { salah.textContent = 'Ruang tidak ditemukan. Cek kode di layar TV.'; return f.kode.focus() }
    const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Menyambung...'; salah.textContent = ''; setTimeout(() => tampil('pilih'), 700)
  })
  ui.querySelectorAll('.tv, .hp').forEach(skala)
}
ui.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset
  if (d.ke) tampil(d.ke)
  else if (d.jurus !== undefined) pakaiJurus(b, JURUS.streamer.jeda)
  else if (d.pisang !== undefined) { b.disabled = true; let s = 8; b.textContent = `Siap lagi ${s} detik`; clearInterval(hitung); hitung = setInterval(() => { if (--s) b.textContent = `Siap lagi ${s} detik`; else { clearInterval(hitung); b.disabled = false; b.textContent = 'Lempar kulit pisang' } }, 1000) }
  else if (d.keluar !== undefined) $('#keluar').showModal()
  else if (d.robot) { pilihan = d.robot; ui.querySelectorAll('[data-robot]').forEach(x => x.setAttribute('aria-pressed', x === b)) }
  else if (d.sudah !== undefined) { b.disabled = true; b.textContent = 'Menunggu ketua memulai'; setTimeout(() => { if (kini === 'pilih') tampil('main') }, 1500) }
  else if (d.arena) { arenaPilih = d.arena; dunia = susun(); ui.querySelectorAll('[data-arena]').forEach(x => x.setAttribute('aria-pressed', x === b)); gambar() }
  else if (d.bot !== undefined) { pemainTv.push(['Bot', ['pendaki', 'mancing', 'pelari', 'horeg', 'paket'].find(id => !pemainTv.some(p => p[1] === id))]); ui.innerHTML = lobi(); pasang() }
})
$('#keluar').addEventListener('close', e => { if (e.target.returnValue === 'ya') tampil('gabung'); e.target.returnValue = '' })
function skala(el) { el.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080)) }
addEventListener('resize', () => { ui.querySelectorAll('.tv').forEach(skala); gambar() })
$('#daftar').innerHTML = `<span>Data contoh</span><select aria-label="Layar yang ditampilkan">${Object.entries(LAYAR).map(([k, v]) => `<option value="${k}">${v.judul}</option>`).join('')}</select>`
$('#daftar select').addEventListener('change', e => tampil(e.target.value))
tampil()
requestAnimationFrame(() => { gambar(); document.title = 'Perang Petasan: ' + LAYAR[kini].judul; document.body.dataset.siap = '1' })
