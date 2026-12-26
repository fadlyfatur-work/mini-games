// Adegan ledakan untuk dilihat dan direkam. Koordinat dunia = nomor kotak arena, jadi pagar dan jangkauan sama dengan aturan main.
// ADEGAN[id] = { bidik: [x, z, jarak], siapkan(scene) -> atur(t) -> [geserX, geserY] kamera }
import * as THREE from 'three'
import { bahan, cincin, kelompok, kotak } from './bentuk.js'
import { buatPetasan, buatBahaya } from './efek.js'
import { buatRobot, penanda, ROBOT } from './robot.js'
import { benda } from './arena.js'
import { mukaSedih, naik, pose, pulsa } from './animasi.js'
import { buatEfek, buatKotakTameng, hantu, jelaga, tulisanMelayang } from './efek-gerak.js'
import { barHP, buatLedakan, pecahan } from './efek-ledak.js'
import { KEBAL_SESUDAH, KERUSAKAN, kuatJelaga, ledakan, pagar, rantai, SUMBU } from './aturan.js'

const { sin, min, max, floor, PI } = Math, T = PI * 2
const warnaRobot = id => ROBOT.find(r => r.id === id).warna
const antara = (t, a, b) => min(1, max(0, (t - a) / (b - a))), campur = (a, b, u) => a + (b - a) * u
const KARDUS = ['#C99356', '#BD8549', '#D6A265', '#E9D29A']

/** Lantai, pagar di kotak ganjil (denah 'contoh'), dan tumpukan. isi() dipakai aturan ledakan. */
function papan(s, tumpuk = []) {
  for (let x = -5; x <= 13; x++) for (let z = -5; z <= 11; z++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.98), new THREE.MeshStandardMaterial({ color: (x + z) & 1 ? '#9C9588' : '#AAA396', roughness: 0.9 })); m.position.set(x, -0.051, z); m.receiveShadow = true; s.add(m) }
  for (let x = 0; x <= 8; x++) for (let z = 0; z <= 6; z++) if (pagar(x, z, 'contoh')) { const p = benda('gudang', 'pagar', x * 7 + z); p.position.set(x, 0, z); s.add(p) }
  const T = new Map(tumpuk.map(([x, z], i) => { const o = benda('gudang', 'tumpukan', 11 + i); o.position.set(x, 0, z); s.add(o); return [`${x},${z}`, o] }))
  return { tumpukan: T, isi: (x, z) => (T.has(`${x},${z}`) ? 'tumpuk' : null) }
}
function aktor(s, id, x, z, hadap = 0) {
  const r = buatRobot(id); penanda(r, warnaRobot(id)); r.position.set(x, 0, z); r.rotation.y = hadap; s.add(r); return r
}
function petasanDi(s, x, z, pemilik) {
  const B = [0, 1, 2].map(n => { const b = buatPetasan(warnaRobot(pemilik), n); b.position.set(x, 0, z); s.add(b); return b })
  /** sisa: detik sebelum meledak. */
  return sisa => B.forEach((b, n) => { b.visible = sisa > 0 && n === (sisa > 1.6 ? 0 : sisa > 0.7 ? 1 : 2); b.scale.setScalar(1 + (0.04 + 0.1 * (1 - min(sisa, SUMBU) / SUMBU)) * sin((SUMBU - sisa) ** 2 * 9)) })
}
function bahayaDi(s, petak) {
  const B = petak.map(p => { const b = buatBahaya(); b.position.set(p.kx, 0, p.kz); s.add(b); return b })
  return sisa => B.forEach(b => { b.visible = sisa > 0 && (sisa > 1 || floor(sisa * 10) % 2 === 0) })
}
function ledakanDi(s, hasil, biji) { const l = buatLedakan(hasil.petak, biji); s.add(l.objek); return l }
function teks(s, isi, warna) { const t = tulisanMelayang(s, isi, warna); t.renderOrder = 6; return (u, x, z, y = 1.9, lama = 0.9) => { t.visible = u > 0 && u < lama; t.position.set(x, y + 0.5 * naik(u, 0, lama), z); t.material.opacity = 1 - naik(u, lama * 0.7, lama); const k = 1 + 0.5 * (1 - naik(u, 0, 0.14)); t.scale.set(1.2 * k, 0.45 * k, 1) } }
function hpDi(s, robot, b = barHP(s)) { return (hp, jejak) => { b.sprite.visible = robot.visible; b.atur(hp, jejak); b.sprite.position.set(robot.position.x, 1.95, robot.position.z) } }
/** HP turun pada detik `u`: angka putih di batang menyusul pelan. */
const turun = (u, dari, kena = KERUSAKAN) => u > 0 ? [dari - kena, dari - kena * naik(u, 0.25, 0.8)] : [dari, dari]
/** Robot kedip selama kebal sesudah kena. */
const kedip = (robot, u) => { if (u > 0.6 && u < KEBAL_SESUDAH && robot.userData.sendi.badan.visible) robot.userData.sendi.badan.visible = floor(u * 12) % 2 === 0 }
function cincinKebal(s, warna = '#FFFFFF') { const g = kelompok(s); for (let i = 0; i < 16; i++) { const a = i / 16 * T; kotak(g, 0.1, 0.03, 0.05, warna, { x: sin(a) * 0.62, z: Math.cos(a) * 0.62, ry: a, nyala: 1.2 }).castShadow = false } return (u, x, z) => { g.visible = u > 0.5 && u < KEBAL_SESUDAH; g.position.set(x, 0.06, z); g.rotation.y = u * 3 } }

export const ADEGAN = {
  'ledak-sumbu': { bidik: [3.8, 3.2, 0.9], siapkan(s) {
    const P = papan(s, [[6, 3]]), h = ledakan(4, 3, 2, P.isi, 'contoh'), robot = aktor(s, 'paket', 4, 3), bom = petasanDi(s, 4, 3, 'paket'), bahaya = bahayaDi(s, h.petak), l = ledakanDi(s, h, 3)
    const pecah = pecahan(s, { x: 6, z: 3, warna: KARDUS, jumlah: 22, biji: 4 }), angka = ['3', '2', '1'].map(n => teks(s, n, '#FFD23F')), MULAI = 0.3, meledak = MULAI + SUMBU
    return t => {
      // taruh, lalu menghindar: turun satu kotak dan belok keluar garis api
      const turunZ = naik(t, 1.0, 1.55), kiri = naik(t, 1.55, 2.5); robot.position.set(4 - 2 * kiri, 0, 3 + turunZ)
      robot.rotation.y = t < 1.0 ? 0 : t < 1.55 ? 0 : t < 2.55 ? -PI / 2 : PI / 2
      if (t < 0.6) pose(robot, 'paket', 'taruh', t); else pose(robot, 'paket', t > 1.0 && t < 2.5 ? 'jalan' : 'diam', t)
      const sisa = t < MULAI ? 0 : meledak - t; bom(sisa); bahaya(sisa); angka.forEach((a, i) => a(t - MULAI - i, 4, 3, 1.1, 0.8))
      const u = t - meledak; l.atur(u); P.tumpukan.get('6,3').visible = u < 0.11; pecah(u - 0.11); return l.guncang(u)
    }
  } },
  'ledak-hancur': { bidik: [2.8, 2.1, 0.72], siapkan(s) {
    const P = papan(s, [[4, 2]]), h = ledakan(3, 2, 2, P.isi, 'contoh'), bom = petasanDi(s, 3, 2, 'horeg'), bahaya = bahayaDi(s, h.petak), l = ledakanDi(s, h, 9)
    const pecah = pecahan(s, { x: 4, z: 2, warna: KARDUS, jumlah: 26, tinggi: 3.6, biji: 8 }), ambil = buatEfek('ambil', 'paket', '#fff'), item = ambil.objek.children[0]; s.add(item)
    const tahan = [[3, 1], [3, 3]].map(([x, z]) => ({ x, z, teks: teks(s, 'TERTAHAN', '#9CD3FF') })), stop = teks(s, 'ITEM!', '#FFD23F')
    return t => {
      const u = t - 1.1; bom(1.1 - t + 0); bahaya(-u); l.atur(u); tahan.forEach(x => x.teks(u - 0.25, x.x, x.z, 0.9, 1.1))
      P.tumpukan.get('4,2').visible = u < 0.06; pecah(u - 0.06)
      item.visible = u > 0.45; item.position.set(4, 0.04 + 0.5 * sin(PI * antara(u, 0.45, 0.85)), 2); item.rotation.y = u * 2.5; item.scale.setScalar(naik(u, 0.45, 0.65)); stop(u - 0.7, 4, 2, 0.8, 1)
      return l.guncang(u)
    }
  } },
  'ledak-rantai': { bidik: [3, 2.8, 1.08], siapkan(s) {
    const P = papan(s, [[6, 2], [4, 0], [0, 4]]), B = [[0, 2, 'paket'], [2, 2, 'horeg'], [4, 2, 'mancing'], [4, 4, 'pendaki']]
    const urut = rantai(B.map(([kx, kz]) => ({ kx, kz, jangkauan: 2 })), 0, P.isi, 'contoh')
    const R = urut.map((r, n) => ({ ...r, bom: petasanDi(s, B[r.i][0], B[r.i][1], B[r.i][2]), bahaya: bahayaDi(s, r.petak), l: ledakanDi(s, r, 20 + n * 6) }))
    const hancur = urut.flatMap(r => r.hancur.map(c => ({ kunci: `${c.kx},${c.kz}`, t: r.t + c.jarak * 0.055, pecah: pecahan(s, { x: c.kx, z: c.kz, warna: KARDUS, biji: c.kx * 3 + c.kz }) })))
    const angka = R.map((_, n) => teks(s, String(n + 1), '#FFD23F'))
    return t => {
      let gx = 0, gy = 0
      R.forEach((r, n) => { const u = t - 1.4 - r.t * 2.2; r.bom(n ? -u + 0.9 : -u); r.bahaya(n ? 0 : -u); r.l.atur(u); angka[n](u, B[r.i][0], B[r.i][1], 1.3, 0.8); const [x, y] = r.l.guncang(u); gx += x * 0.6; gy += y * 0.6 })   // jeda diperlambat 2,2x supaya urutannya terbaca
      hancur.forEach(c => { const u = t - 1.4 - c.t * 2.2; P.tumpukan.get(c.kunci).visible = u < 0; c.pecah(u) })
      return [gx, gy]
    }
  } },
  'ledak-kena': { bidik: [4, 2.2, 0.72], siapkan(s) {
    papan(s); const robot = aktor(s, 'pelari', 4, 2, -0.45), bom = petasanDi(s, 2, 2, 'horeg'), bom2 = petasanDi(s, 6, 2, 'streamer')
    const h = ledakan(2, 2, 2, () => null, 'contoh'), h2 = ledakan(6, 2, 2, () => null, 'contoh'), b1 = bahayaDi(s, h.petak), b2 = bahayaDi(s, h2.petak), l = ledakanDi(s, h, 31), l2 = ledakanDi(s, h2, 47)
    const hp = hpDi(s, robot), min35 = teks(s, '-35', '#FF5A4F'), aman = teks(s, 'KEBAL', '#9CD3FF'), kebal = cincinKebal(s)
    return t => {
      const u = t - 0.9, u2 = t - 2.15; bom(-u); b1(-u); l.atur(u); bom2(-u2); b2(u > 0.5 ? -u2 : 0); l2.atur(u2)
      pose(robot, 'pelari', u > 0 && u < 1.2 ? 'kena' : 'diam', u > 0 && u < 1.2 ? u : t); jelaga(robot, kuatJelaga(u - 0.08)); kedip(robot, u)
      hp(...turun(u, 100)); min35(u, 4.9, 2, 1.1); aman(u2 - 0.05, 2.9, 2, 1.1, 0.7); kebal(u, robot.position.x, robot.position.z)
      const [ax, ay] = l.guncang(u), [bx, by] = l2.guncang(u2); return [ax + bx * 0.5, ay + by * 0.5]
    }
  } },
  'ledak-gugur': { bidik: [1.1, 2.3, 0.86], siapkan(s) {
    papan(s); const robot = aktor(s, 'streamer', 3, 2, -0.45), bom = petasanDi(s, 4, 2, 'mancing'), h = ledakan(4, 2, 2, () => null, 'contoh'), b = bahayaDi(s, h.petak), l = ledakanDi(s, h, 13)
    const batang = barHP(s), hp = hpDi(s, robot, batang), min35 = teks(s, '-35', '#FF5A4F'), kata = teks(s, 'GUGUR', '#FF5A4F'), lempar = buatEfek('pisang', 'streamer', '#fff'); s.add(lempar.objek)
    const asapAwal = pecahan(s, { x: 3, z: 2, y: 0.5, warna: ['#B4B1BA', '#8D8A93'], jumlah: 18, ukuran: [0.18, 0.18, 0.18], laju: 0.8, tinggi: 2, biji: 2 }), asapTiba = pecahan(s, { x: -1, z: 2, y: 0.4, warna: ['#B4B1BA', '#E8E6EE'], jumlah: 14, ukuran: [0.15, 0.15, 0.15], laju: 0.7, tinggi: 2, biji: 6 })
    return t => {
      const u = t - 0.9, pindah = 3.0, lemparMulai = 3.45; bom(-u); b(-u); l.atur(u)
      if (t < pindah) { robot.position.set(3, 0, 2); robot.rotation.y = -0.45; pose(robot, 'streamer', u > 0 ? 'gugur' : 'diam', u > 0 ? u : t) }
      else { robot.position.set(-1, 0, 2); robot.rotation.y = PI / 2; pose(robot, 'streamer', t > lemparMulai && t < lemparMulai + 0.8 ? 'pisang' : 'diam', t > lemparMulai && t < lemparMulai + 0.8 ? t - lemparMulai : t) }
      jelaga(robot, kuatJelaga(u - 0.08)); if (t >= pindah) mukaSedih(robot, true); hp(...turun(u, 30, 30)); if (t >= pindah) batang.sprite.visible = false; min35(u, 3.9, 2, 1.1); kata(u - 0.55, 3, 2, 0.9, 1.3)
      asapAwal(t > pindah - 0.05 && t < pindah + 0.5 ? t - pindah + 0.05 : -1); asapTiba(t > pindah && t < pindah + 0.55 ? t - pindah : -1)
      lempar.objek.visible = t > lemparMulai; if (lempar.objek.visible) { lempar.objek.position.set(-1, 0, 2); lempar.objek.rotation.y = PI / 2; lempar.atur(min(t - lemparMulai, 1.2), robot) }
      return l.guncang(u)
    }
  } },
  'ledak-armor': { bidik: [3.3, 2.1, 0.68], siapkan(s) {
    papan(s); const robot = aktor(s, 'mancing', 4, 2, -PI / 2), bom = petasanDi(s, 2, 2, 'pendaki'), h = ledakan(2, 2, 2, () => null, 'contoh'), b = bahayaDi(s, h.petak), l = ledakanDi(s, h, 17)
    const lapis = kelompok(s), kaca = new THREE.MeshBasicMaterial({ color: '#3D9BFF', transparent: true, opacity: 0.3, depthWrite: false })
    for (const [x, z, w, d] of [[0, 0.52, 0.8, 0.05], [0, -0.52, 0.8, 0.05], [0.52, 0, 0.05, 0.8], [-0.52, 0, 0.05, 0.8]]) kotak(lapis, w, 0.95, d, bahan('#9CD3FF', { nyala: 0.7 }), { x, y: 0.6, z }).material = kaca
    for (const y of [0.12, 1.1]) cincin(lapis, 0.66, 0.03, '#3D9BFF', { y, rx: PI / 2, nyala: 1.2 })
    const pecah = pecahan(s, { x: 4, z: 2, y: 0.7, warna: ['#9CD3FF', '#3D9BFF', '#FFFFFF'], jumlah: 30, ukuran: [0.17, 0.17, 0.03], laju: 1.8, tinggi: 3, biji: 12 })
    const hp = hpDi(s, robot), kata = teks(s, 'ARMOR PECAH', '#9CD3FF')
    return t => {
      const u = t - 1.0; bom(-u); b(-u); l.atur(u); pose(robot, 'mancing', 'diam', t)
      robot.position.x = 4 + 0.22 * pulsa(u, 0, 0.1, 0.16, 0.5)   // terdorong sedikit, HP utuh
      lapis.visible = u < 0.08; lapis.position.set(4, 0, 2); lapis.rotation.y = t * 0.8; pecah(u - 0.08); hp(100); kata(u - 0.1, 2.9, 2, 1.1, 1.2); return l.guncang(u)
    }
  } },
  'ledak-tahan': { bidik: [2.8, 2.1, 0.7], siapkan(s) {
    papan(s); const robot = aktor(s, 'paket', 4, 2, -PI / 2), bom = petasanDi(s, 1, 2, 'horeg'), h = ledakan(1, 2, 3, (x, z) => (x === 3 && z === 2 ? 'tameng' : null), 'contoh'), b = bahayaDi(s, h.petak), l = ledakanDi(s, h, 23)
    const K = buatKotakTameng(s); K.k.position.set(3, 0, 2)
    const pecah = pecahan(s, { x: 3, z: 2, y: 0.45, warna: KARDUS, jumlah: 30, ukuran: [0.22, 0.06, 0.16], laju: 1.4, tinggi: 3.4, biji: 19 }), hp = hpDi(s, robot), kata = teks(s, 'AMAN', '#7CFF9E')
    return t => {
      const u = t - 1.3; bom(-u); b(-u); l.atur(u); pose(robot, 'paket', 'diam', t); K.k.visible = u < 0.14; pecah(u - 0.14); hp(100); kata(u - 0.35, 4.7, 2.5, 0.5, 1.1); return l.guncang(u)
    }
  } },
  'ledak-klonpecah': { bidik: [4, 2.6, 0.82], siapkan(s) {
    papan(s); const asli = aktor(s, 'streamer', 6, 4, -PI / 2), klon = hantu('streamer', '#00B8D9', 0.6); klon.position.set(4, 0, 2); klon.rotation.y = -PI / 2; s.add(klon)
    const bom = petasanDi(s, 2, 2, 'pelari'), h = ledakan(2, 2, 2, () => null, 'contoh'), b = bahayaDi(s, h.petak), l = ledakanDi(s, h, 29)
    const alas = cincin(s, 0.55, 0.028, '#00B8D9', { x: 4, y: 0.03, z: 2, rx: PI / 2, nyala: 0.6 }), pecah = pecahan(s, { x: 4, z: 2, y: 0.6, warna: ['#00D5F0', '#9CFBFF'], jumlah: 34, ukuran: [0.13, 0.06, 0.13], laju: 1.3, tinggi: 2.8, biji: 33 }), kata = teks(s, 'KLON PECAH', '#7FEFFF')
    return t => {
      const u = t - 1.2; bom(-u); b(-u); l.atur(u); pose(asli, 'streamer', 'diam', t); pose(klon, 'streamer', 'diam', t + 0.7)
      const rusak = u > 0.06; klon.visible = u < 0.4 && !(rusak && floor(t * 30) % 2); klon.scale.set(1 + (rusak ? 0.3 * sin(t * 90) : 0), 1, 1); klon.userData.bahan.opacity = 0.55 + 0.15 * sin(t * 37)
      alas.visible = u < 0.1; pecah(u - 0.12); kata(u - 0.15, 4, 2, 1.5, 1.2); return l.guncang(u)
    }
  } },
  'ledak-batal': { bidik: [3.3, 2.1, 0.68], siapkan(s) {
    papan(s); const robot = aktor(s, 'pendaki', 4, 2, -0.45), bom = petasanDi(s, 2, 2, 'paket'), h = ledakan(2, 2, 2, () => null, 'contoh'), b = bahayaDi(s, h.petak), l = ledakanDi(s, h, 37)
    const isi = buatEfek('pulih', 'pendaki', warnaRobot('pendaki')); isi.objek.position.set(4, 0, 2); isi.objek.rotation.y = -0.45; s.add(isi.objek)
    const pecah = pecahan(s, { x: 4, z: 2, y: 0.1, warna: ['#12B84C', '#2BD566'], jumlah: 24, ukuran: [0.12, 0.04, 0.09], laju: 1.6, tinggi: 2.4, biji: 41 })
    const hp = hpDi(s, robot), min35 = teks(s, '-35', '#FF5A4F'), kata = teks(s, 'BATAL', '#FFD23F')
    return t => {
      const meledak = 1.5, u = t - meledak; bom(-u); b(-u); l.atur(u)
      if (u < 0) { pose(robot, 'pendaki', 'pulih', t); isi.atur(t, robot) } else pose(robot, 'pendaki', u < 1.2 ? 'kena' : 'diam', u < 1.2 ? u : t)
      isi.objek.visible = u < 0; pecah(u); jelaga(robot, kuatJelaga(u - 0.08)); kedip(robot, u); hp(...turun(u, 65)); min35(u, 4.9, 2, 1.1); kata(u - 0.25, 3.1, 2, 1.1, 1.1); return l.guncang(u)
    }
  } },
}
