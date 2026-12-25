// Aturan arena yang dipakai bersama server, HP, dan TV. Tanpa jaringan dan jam nyata.
export const LEBAR = 15, TINGGI = 11
/** Kotak yang tidak bisa dilewati maupun dihancurkan: di luar arena, atau tiang di baris dan kolom ganjil. Tengah arena dibiarkan kosong untuk titik muncul kelima. */
export function pagar(kx, kz) { return kx < 0 || kz < 0 || kx >= LEBAR || kz >= TINGGI || (kx % 2 === 1 && kz % 2 === 1 && !(kx === 7 && kz === 5)) }
export const TITIK_MUNCUL = [[0, 0], [14, 10], [14, 0], [0, 10], [7, 5]]
export function muncul(i) { const [kx, kz] = TITIK_MUNCUL[i]; return { x: kx + 0.5, z: kz + 0.5, hadap: 0 } }

export const LAJU = 3.5, RADIUS = 0.35, DETAK = 20
const LANGKAH = 0.05, jepit = (v, a, b) => Math.min(b, Math.max(a, v))

export function bersihkan(m) {
  const x = Number.isFinite(m?.x) ? m.x : 0, z = Number.isFinite(m?.z) ? m.z : 0, p = Math.max(1, Math.hypot(x, z))
  return { x: x / p, z: z / p }
}

/** Keluarkan lingkaran robot dari pagar, hanya sepanjang sumbu yang baru saja digeser ke arah `arah`. */
function dorong(p, sumbu, arah) {
  if (!arah) return
  for (let kx = Math.floor(p.x - RADIUS); kx <= Math.floor(p.x + RADIUS); kx++) for (let kz = Math.floor(p.z - RADIUS); kz <= Math.floor(p.z + RADIUS); kz++) {
    if (!pagar(kx, kz)) continue
    const dx = p.x - jepit(p.x, kx, kx + 1), dz = p.z - jepit(p.z, kz, kz + 1)
    if (dx * dx + dz * dz >= RADIUS * RADIUS - 1e-12) continue
    const beda = sumbu === 'x' ? dz : dx, butuh = Math.sqrt(RADIUS * RADIUS - beda * beda), tepi = sumbu === 'x' ? kx : kz
    p[sumbu] = arah > 0 ? Math.min(p[sumbu], tepi - butuh) : Math.max(p[sumbu], tepi + 1 + butuh)
  }
}

/** Terhalang di sudut tiang: geser ke tengah lorong yang sebagian sudah dimasuki badan robot, supaya pemain tidak harus pas. */
function bantuBelok(p, sumbu, arah, dt) {
  const lain = sumbu === 'x' ? 'z' : 'x', depan = Math.floor(p[sumbu]) + arah
  const tengah = [p[lain] - RADIUS, p[lain], p[lain] + RADIUS].map(Math.floor)
    .filter(k => !(sumbu === 'x' ? pagar(depan, k) : pagar(k, depan))).map(k => k + 0.5)
    .sort((a, b) => Math.abs(a - p[lain]) - Math.abs(b - p[lain]))[0]
  if (tengah === undefined) return
  const geser = jepit(tengah - p[lain], -LAJU * dt, LAJU * dt)
  p[lain] += geser; dorong(p, lain, Math.sign(geser))
}

/** Posisi robot setelah `dt` detik dengan masukan `m`. Tidak mengubah `r`. */
export function gerak(r, m, dt) {
  const { x: mx, z: mz } = bersihkan(m), p = { x: r.x, z: r.z, hadap: mx || mz ? Math.atan2(mx, mz) : r.hadap }
  const n = Math.max(1, Math.ceil(dt / LANGKAH - 1e-9)), h = dt / n, utama = Math.abs(mx) >= Math.abs(mz) ? 'x' : 'z', arah = Math.sign(utama === 'x' ? mx : mz)
  for (let i = 0; i < n; i++) {
    const tuju = p[utama] + (utama === 'x' ? mx : mz) * LAJU * h
    p.x += mx * LAJU * h; dorong(p, 'x', Math.sign(mx))
    p.z += mz * LAJU * h; dorong(p, 'z', Math.sign(mz))
    if (arah && Math.abs(p[utama] - tuju) > 1e-9) bantuBelok(p, utama, arah, h)
  }
  return p
}

export const SUMBU = 3, KERUSAKAN = 35, KEBAL_SESUDAH = 2, JEDA_RANTAI = 0.12   // detik, kecuali KERUSAKAN (HP)
const ARAH = [['x', 1, 0], ['x', -1, 0], ['z', 0, 1], ['z', 0, -1]]
/** Kotak yang kena ledakan berbentuk + di (kx, kz). isi(kx, kz) memberi jenis benda yang bisa hancur di kotak itu, atau kosong. */
export function ledakan(kx, kz, jangkauan, isi) {
  const petak = [{ kx, kz, jarak: 0, arah: 'x' }], hancur = []
  for (const [arah, dx, dz] of ARAH) for (let j = 1; j <= jangkauan; j++) {
    const x = kx + dx * j, z = kz + dz * j
    if (pagar(x, z)) break
    petak.push({ kx: x, kz: z, jarak: j, arah })
    const jenis = isi(x, z); if (jenis) { hancur.push({ kx: x, kz: z, jarak: j, jenis }); break }
  }
  return { petak, hancur }
}
/** Urutan ledakan berantai mulai dari petasan[pemicu]. Semua dihitung terhadap arena sebelum ledakan pertama, jadi api tidak menembus tumpukan yang baru hancur. */
export function rantai(petasan, pemicu, isi) {
  const antre = [pemicu], hasil = []
  for (let n = 0, t = [0]; n < antre.length; n++) {
    const i = antre[n], b = petasan[i], h = ledakan(b.kx, b.kz, b.jangkauan, isi); hasil.push({ i, t: t[n], ...h })
    petasan.forEach((c, j) => { if (!antre.includes(j) && h.petak.some(p => p.kx === c.kx && p.kz === c.kz)) { antre.push(j); t.push(t[n] + JEDA_RANTAI) } })
  }
  return hasil
}

/** Jelaga di badan robot sesudah kena: penuh, memudar di detik terakhir, hilang di detik ke-5. */
export const JELAGA = 5
export const kuatJelaga = u => (u < 0 ? 0 : Math.min(1, Math.max(0, JELAGA - u)))
