// Aturan arena yang dipakai bersama server, HP, dan TV. Tanpa jaringan dan jam nyata.
export const LEBAR = 15, TINGGI = 11
// Denah pagar tiap arena. Ditulis separuh kiri plus kolom tengah (x 0..7), separuh kanan cerminannya. '#' = pagar.
const DENAH = {
  // lorong rak: rak memanjang atas-bawah, pindah lorong hanya lewat celah
  gudang: [
    '........',
    '.#.#...#',
    '.#.#.#..',
    '.#...#.#',
    '.....#..',
    '...#....',
    '.....#..',
    '.#...#.#',
    '.#.#.#..',
    '.#.#...#',
    '........',
  ],
  // panggung tengah: jalur melingkar mengelilingi panggung berpintu empat
  horeg: [
    '........',
    '.#..##..',
    '........',
    '.#..###.',
    '....#...',
    '.#......',
    '....#...',
    '.#..###.',
    '........',
    '.#..##..',
    '........',
  ],
  // jalur jalan: pembatas memanjang kiri-kanan, menyeberang lewat celah
  cfd: [
    '........',
    '.##..##.',
    '........',
    '..###..#',
    '........',
    '..#.#...',
    '........',
    '..###..#',
    '........',
    '.##..##.',
    '........',
  ],
  // gang serong: warung berjajar miring dari tiap sudut menuju tengah
  jajanan: [
    '........',
    '.#..#...',
    '..#...#.',
    '.....#..',
    '....#..#',
    '..#.....',
    '....#..#',
    '.....#..',
    '..#...#.',
    '.#..#...',
    '........',
  ],
  // kotak teratur, hanya untuk adegan contoh dan uji aturan ledakan
  contoh: Array.from({ length: 11 }, (_, z) => (z % 2 === 0 ? '........' : z === 5 ? '.#.#.#..' : '.#.#.#.#')),
}
/** Kotak yang tidak bisa dilewati maupun dihancurkan: di luar arena, atau pagar menurut denah arenanya. */
export function pagar(kx, kz, arena = 'gudang') { return kx < 0 || kz < 0 || kx >= LEBAR || kz >= TINGGI || DENAH[arena][kz][Math.min(kx, LEBAR - 1 - kx)] === '#' }
export const TITIK_MUNCUL = [[0, 0], [14, 10], [14, 0], [0, 10], [7, 5]]
export function muncul(i) { const [kx, kz] = TITIK_MUNCUL[i]; return { x: kx + 0.5, z: kz + 0.5, hadap: 0 } }

export const LAJU = 3.5, RADIUS = 0.35, DETAK = 20
const LANGKAH = 0.05, jepit = (v, a, b) => Math.min(b, Math.max(a, v))

export function bersihkan(m) {
  const x = Number.isFinite(m?.x) ? m.x : 0, z = Number.isFinite(m?.z) ? m.z : 0, p = Math.max(1, Math.hypot(x, z))
  return { x: x / p, z: z / p }
}

/** Keluarkan lingkaran robot dari benda padat, hanya sepanjang sumbu yang baru saja digeser ke arah `arah`, dari posisi `asal`.
 * Kotak yang sudah tertindih sebelum bergerak tidak pernah mementalkan robot: di depan ia menahan, di belakang ia dibiarkan. */
function dorong(p, sumbu, arah, padat, asal) {
  if (!arah) return
  for (let kx = Math.floor(p.x - RADIUS); kx <= Math.floor(p.x + RADIUS); kx++) for (let kz = Math.floor(p.z - RADIUS); kz <= Math.floor(p.z + RADIUS); kz++) {
    if (!padat(kx, kz)) continue
    const dx = p.x - jepit(p.x, kx, kx + 1), dz = p.z - jepit(p.z, kz, kz + 1)
    if (dx * dx + dz * dz >= RADIUS * RADIUS - 1e-12) continue
    const beda = sumbu === 'x' ? dz : dx, butuh = Math.sqrt(RADIUS * RADIUS - beda * beda), tepi = sumbu === 'x' ? kx : kz
    if ((tepi + 0.5 - asal) * arah <= 0) continue
    p[sumbu] = arah > 0 ? Math.min(p[sumbu], Math.max(asal, tepi - butuh)) : Math.max(p[sumbu], Math.min(asal, tepi + 1 + butuh))
  }
}

/** Terhalang di sudut tiang: geser ke tengah lorong yang sebagian sudah dimasuki badan robot, supaya pemain tidak harus pas. */
function bantuBelok(p, sumbu, arah, dt, padat, laju) {
  const lain = sumbu === 'x' ? 'z' : 'x', depan = Math.floor(p[sumbu]) + arah
  const tengah = [p[lain] - RADIUS, p[lain], p[lain] + RADIUS].map(Math.floor)
    .filter(k => !(sumbu === 'x' ? padat(depan, k) : padat(k, depan))).map(k => k + 0.5)
    .sort((a, b) => Math.abs(a - p[lain]) - Math.abs(b - p[lain]))[0]
  if (tengah === undefined) return
  const geser = jepit(tengah - p[lain], -laju * dt, laju * dt)
  const asal = p[lain]
  p[lain] += geser; dorong(p, lain, Math.sign(geser), padat, asal)
}

/** Posisi robot setelah `dt` detik dengan masukan `m`. Tidak mengubah `r`.
 * padat: kotak yang menahan (bawaan pagar saja). laju: kotak per detik. */
export function gerak(r, m, dt, arena, { padat = (kx, kz) => pagar(kx, kz, arena), laju = LAJU } = {}) {
  const { x: mx, z: mz } = bersihkan(m), p = { x: r.x, z: r.z, hadap: mx || mz ? Math.atan2(mx, mz) : r.hadap }
  const n = Math.max(1, Math.ceil(dt / LANGKAH - 1e-9)), h = dt / n, utama = Math.abs(mx) >= Math.abs(mz) ? 'x' : 'z', arah = Math.sign(utama === 'x' ? mx : mz)
  for (let i = 0; i < n; i++) {
    const tuju = p[utama] + (utama === 'x' ? mx : mz) * laju * h
    const ax = p.x; p.x += mx * laju * h; dorong(p, 'x', Math.sign(mx), padat, ax)
    const az = p.z; p.z += mz * laju * h; dorong(p, 'z', Math.sign(mz), padat, az)
    if (arah && Math.abs(p[utama] - tuju) > 1e-9) bantuBelok(p, utama, arah, h, padat, laju)
  }
  return p
}

export const SUMBU = 3, KERUSAKAN = 35, KEBAL_SESUDAH = 2, JEDA_RANTAI = 0.12   // detik, kecuali KERUSAKAN (HP)
const ARAH = [['x', 1, 0], ['x', -1, 0], ['z', 0, 1], ['z', 0, -1]]
/** Kotak yang kena ledakan berbentuk + di (kx, kz). isi(kx, kz) memberi jenis benda yang bisa hancur di kotak itu, atau kosong. */
export function ledakan(kx, kz, jangkauan, isi, arena, tutup) {
  const petak = [{ kx, kz, jarak: 0, arah: 'x' }], hancur = []
  for (const [arah, dx, dz] of ARAH) for (let j = 1; j <= jangkauan; j++) {
    const x = kx + dx * j, z = kz + dz * j
    if (pagar(x, z, arena) || tutup?.(x, z)) break
    petak.push({ kx: x, kz: z, jarak: j, arah })
    const jenis = isi(x, z); if (jenis) { hancur.push({ kx: x, kz: z, jarak: j, jenis }); break }
  }
  return { petak, hancur }
}
/** Urutan ledakan berantai mulai dari petasan[pemicu]. Semua dihitung terhadap arena sebelum ledakan pertama, jadi api tidak menembus tumpukan yang baru hancur. */
export function rantai(petasan, pemicu, isi, arena, tutup) {
  const antre = [pemicu], hasil = []
  for (let n = 0, t = [0]; n < antre.length; n++) {
    const i = antre[n], b = petasan[i], h = ledakan(b.kx, b.kz, b.jangkauan, isi, arena, tutup); hasil.push({ i, t: t[n], ...h })
    petasan.forEach((c, j) => { if (!antre.includes(j) && h.petak.some(p => p.kx === c.kx && p.kz === c.kz)) { antre.push(j); t.push(t[n] + JEDA_RANTAI) } })
  }
  return hasil
}

/** Kotak yang tidak pernah diberi tumpukan saat ronde mulai: titik muncul, sebelahnya, dan jalan kabur dari petasan pertama. */
export function kosongAwal(arena) {
  const aman = new Set()
  for (const [mx, mz] of TITIK_MUNCUL) {
    const api = ledakan(mx, mz, 2, () => null, arena).petak, dari = new Map([[`${mx},${mz}`, null]]), antre = [[mx, mz]]
    let tuju = null
    for (let i = 0; i < antre.length && !tuju; i++) {
      const [x, z] = antre[i]
      for (const [, dx, dz] of ARAH) {
        const p = x + dx, q = z + dz, k = `${p},${q}`
        if (pagar(p, q, arena) || dari.has(k)) continue
        dari.set(k, `${x},${z}`); antre.push([p, q])
        if (!api.some(a => a.kx === p && a.kz === q)) { tuju = k; break }
      }
    }
    for (let k = tuju; k; k = dari.get(k)) aman.add(k)
    for (const [, dx, dz] of ARAH) if (!pagar(mx + dx, mz + dz, arena)) aman.add(`${mx + dx},${mz + dz}`)
  }
  return aman
}

/** Jelaga di badan robot sesudah kena: penuh, memudar di detik terakhir, hilang di detik ke-5. */
export const JELAGA = 5
export const kuatJelaga = u => (u < 0 ? 0 : Math.min(1, Math.max(0, JELAGA - u)))
