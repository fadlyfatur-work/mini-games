// Panggung untuk melihat dan merekam gerakan. ?g=<nama> memilih; &foto mematikan jam dan menyediakan window.bingkai(t).
import * as THREE from 'three'
import { RoomEnvironment } from '/ular-tangga/vendor/RoomEnvironment.js'
import { ADEGAN } from './adegan-ledak.js'
import { GERAK, LEDAK, pose, SKILL } from './animasi.js'
import { buatEfek } from './efek-gerak.js'
import { MALAM, pasangCahaya, STUDIO } from './cahaya.js'
import { buatRobot, penanda, ROBOT } from './robot.js'

const q = new URL(location).searchParams, nama = GERAK[q.get('g')] || LEDAK[q.get('g')] ? q.get('g') : 'diam', ledak = LEDAK[nama], g = GERAK[nama] ?? ledak
const skill = Object.values(SKILL).includes(nama), pemilik = ROBOT.find(r => SKILL[r.id] === nama)
// kamera skill: [titik tengah di sumbu maju, jarak]
const BIDIK = { tameng: [0.5, 0.52], gelombang: [1.6, 0.72], kebal: [1, 0.85], klon: [1.5, 0.68], pulih: [0.05, 0.5], pancing: [1.6, 0.68] }
// gerakan yang sampai beberapa kotak dilihat dari samping: titik tengahnya
const SAMPING = { lempar: 1.5, tendang: 1.5, pisang: 1.3, ditarik: 1.2, terpeleset: 0.5 }
export const total = ledak || g.ulang ? g.lama : g.lama + (g.tetap ? 1.1 : 0.45)

if (q.has('foto')) document.body.classList.add('foto')
document.querySelector('#judul').textContent = skill ? `${pemilik.nama}: ${g.nama}` : g.nama
document.querySelector('nav').innerHTML = Object.entries({ ...LEDAK, ...GERAK }).map(([id, x]) => `<a href="?g=${id}"${id === nama ? ' aria-current="page"' : ''}>${x.nama}</a>`).join('')

const r = new THREE.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: true })
r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08
const lingkungan = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture

/** Satu panggung: lantai petak, satu robot dengan efeknya, dan sasaran bila skillnya mengenai lawan. */
function panggung(d) {
  const s = new THREE.Scene(); s.environment = lingkungan; pasangCahaya(s, STUDIO, { luas: 5, tengah: new THREE.Vector3(0, 0, 1) })
  const warna = skill ? ['#565B73', '#616780'] : ['#B9C0D0', '#C6CCDA']
  for (let x = -12; x <= 14; x++) for (let z = -14; z <= 14; z++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.98), new THREE.MeshStandardMaterial({ color: warna[(x + z) & 1], roughness: 0.95 })); m.position.set(x, -0.051, z); m.receiveShadow = true; s.add(m) }
  const robot = buatRobot(d.id), efek = buatEfek(nama, d.id, d.warna); penanda(robot, d.warna); s.add(robot, efek.objek)
  let lawan = null
  const idLawan = nama === 'pancing' ? 'paket' : 'pendaki', tandaLambat = nama === 'gelombang' && buatEfek('lambat', idLawan)
  if (efek.sasaran) { lawan = buatRobot(idLawan); penanda(lawan, '#E5433D'); lawan.rotation.y = Math.PI; s.add(lawan) }
  if (tandaLambat) s.add(tandaLambat.objek)
  return {
    s, d,
    atur(t) {
      pose(robot, d.id, nama, t); robot.position.z = efek.tempat?.(t) ?? 0; efek.atur(g.ulang ? t % g.lama : t, robot)
      if (!lawan) return
      const x = efek.sasaran(t); lawan.position.z = x.z; pose(lawan, idLawan, x.gerak, x.t)
      if (tandaLambat) { tandaLambat.objek.visible = x.gerak === 'lambat'; tandaLambat.objek.position.z = x.z; tandaLambat.atur(x.t) }
    },
  }
}

/** Adegan ledakan: satu panggung sendiri, kamera ikut terguncang. */
function panggungLedak() {
  const s = new THREE.Scene(), [x, z, k] = ADEGAN[nama].bidik; s.environment = lingkungan; s.background = new THREE.Color('#3A3F58'); pasangCahaya(s, MALAM, { luas: 7, tengah: new THREE.Vector3(x, 0, z) })
  const atur = ADEGAN[nama].siapkan(s)
  return { s, d: {}, atur(t) { const [gx, gy] = atur(t); kam.position.set(x - 0.9 * k + gx, 8.3 * k + gy, z + 4.4 * k); kam.lookAt(x + gx, 0.3 + gy, z - 0.3) } }
}
const tunggal = skill || !!ledak
const P = ledak ? [panggungLedak()] : (skill ? [pemilik] : ROBOT).map(panggung), kam = new THREE.PerspectiveCamera(tunggal ? 33 : 30, 1, 0.1, 80)
if (!tunggal) for (const p of P) { p.label = document.createElement('div'); p.label.className = 'label'; p.label.style.setProperty('--w', p.d.warna); p.label.textContent = p.d.nama; document.body.append(p.label) }

export function bingkai(t) {
  const w = innerWidth, h = innerHeight; r.setSize(w, h, false); r.setScissorTest(true)
  const kolom = tunggal ? 1 : g.jauh || w < h ? 2 : 3, baris = Math.ceil(P.length / kolom), cw = w / kolom, ch = h / baris
  P.forEach((p, i) => {
    const x = (i % kolom) * cw, y = Math.floor(i / kolom) * ch; const sela = tunggal ? 0 : 2; r.setViewport(x, h - y - ch, cw - sela, ch - sela); r.setScissor(x, h - y - ch, cw - sela, ch - sela)
    kam.aspect = cw / ch
    if (ledak) { /* kamera diatur adegannya */ }
    else if (skill) { const [z, k] = BIDIK[nama]; kam.position.set(-8.2 * k, 0.6 + 4.6 * k, z + 3.2 * k); kam.lookAt(0, 0.6, z) }
    else if (g.tinggi) { kam.position.set(2.7, 3.2, 5.4); kam.lookAt(0, 1.02, 0) }
    else if (g.jauh) { const z = SAMPING[nama]; kam.position.set(-5.2, 2.3, z + 0.9); kam.lookAt(0, 0.55, z) }
    else if (nama === 'taruh' || nama === 'ambil') { kam.position.set(-3.7, 2.6, 2.8); kam.lookAt(0, 0.6, 0.35) }
    else if (nama === 'gugur') { kam.position.set(2.4, 4.3, 3.6); kam.lookAt(0, 0.25, -0.35) }
    else { kam.position.set(2.3, 2.5, 4.3); kam.lookAt(0, 0.72, 0) }
    kam.updateProjectionMatrix(); p.atur(ledak ? t % g.lama : t); r.render(p.s, kam)
    if (p.label) { p.label.style.left = x + 8 + 'px'; p.label.style.top = Math.max(y + 8, w <= 700 && !q.has('foto') ? 52 : 8) + 'px' }   // 52: di HP baris teratas tertutup menu
  })
}

window.bingkai = bingkai; window.total = total
if (q.has('foto')) { bingkai(0); requestAnimationFrame(() => { bingkai(0); document.title = 'siap' }) }
else {   // gerakan berulang terus, jadi harus bisa dijeda; "kurangi gerak" mulai dalam keadaan jeda
  const tombol = document.createElement('button'); tombol.type = 'button'; document.querySelector('nav').prepend(tombol)
  let jalan = !matchMedia('(prefers-reduced-motion: reduce)').matches, t = jalan ? 0 : total / 2, lalu = performance.now()
  const tulis = () => { tombol.textContent = jalan ? 'Jeda' : 'Putar' }
  tombol.onclick = () => { jalan = !jalan; tulis() }; tulis()
  ;(function putar(kini) { if (jalan) t = (t + Math.min(0.1, Math.max(0, kini - lalu) / 1000)) % total; lalu = kini; bingkai(t); requestAnimationFrame(putar) })(lalu)
}
