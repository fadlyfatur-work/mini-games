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

export function bersihkan(m) {
  const x = Number.isFinite(m?.x) ? m.x : 0, z = Number.isFinite(m?.z) ? m.z : 0, p = Math.max(1, Math.hypot(x, z))
  return { x: x / p, z: z / p }
}

// Robot berjalan di garis tengah kotak: salah satu sumbunya selalu tepat di tengah, jadi belok hanya terjadi di tengah kotak.
const BALIK = 0.3     // dilepas sesudah lewat tengah paling jauh segini: kembali ke kotak itu, selebihnya maju ke kotak depan
const PINDAH = 0.15   // selisih kedua sumbu analog di bawah ini dianggap miring 45 derajat: arah hadap dipertahankan
const KEDUA = 0.35    // arah kedua dipakai bila arah utama tertahan
const tengah = v => Math.floor(v) + 0.5
const melenceng = v => Math.abs(v - tengah(v)) > 1e-9
const seberang = sumbu => (sumbu === 'x' ? 'z' : 'x')
/** Apakah kotak pada posisi `maju` di `sumbu` dan `samping` di sumbu satunya padat? */
const halang = (padat, sumbu, maju, samping) => (sumbu === 'x' ? padat(Math.floor(maju), Math.floor(samping)) : padat(Math.floor(samping), Math.floor(maju)))
/** Dua tengah kotak yang mengapit v. */
const apit = v => { const bawah = Math.floor(v - 0.5) + 0.5; return [bawah, bawah + 1] }
/** Kotak di tengah `c` boleh dituju bila robot sudah berada di dalamnya atau kotaknya tidak padat. */
const bisa = (padat, sumbu, c, p) => Math.floor(c) === Math.floor(p[sumbu]) || !halang(padat, sumbu, c, p[seberang(sumbu)])

/** Titik berikut bila robot ingin bergerak ke arah `tanda` pada `sumbu`: { sumbu, ke }, atau kosong bila tertahan. */
function tuju(p, sumbu, tanda, padat) {
  const lain = seberang(sumbu)
  if (melenceng(p[lain])) {   // sedang di antara dua kotak: ke tengah yang terdekat yang membuka jalan, baru belok
    const c = apit(p[lain]).filter(c => bisa(padat, lain, c, p) && !halang(padat, sumbu, tengah(p[sumbu]) + tanda, c))
      .sort((a, b) => Math.abs(a - p[lain]) - Math.abs(b - p[lain]))[0]
    return c === undefined ? null : { sumbu: lain, ke: c }
  }
  const c = tengah(p[sumbu])
  if ((c - p[sumbu]) * tanda > 1e-9) return { sumbu, ke: c }
  if (!halang(padat, sumbu, c + tanda, p[lain])) return { sumbu, ke: c + tanda }
  return melenceng(p[sumbu]) ? { sumbu, ke: c, mundur: true } : null   // depan padat: kembali, tetap menghadap ke sana
}
/** Tanpa arah, atau tidak bisa belok: selesaikan perjalanan ke tengah kotak. Arah hadap tidak diubah. */
function rapikan(p, padat) {
  const [sumbu, lain] = Math.abs(p.x - tengah(p.x)) >= Math.abs(p.z - tengah(p.z)) ? ['x', 'z'] : ['z', 'x']
  if (!melenceng(p[sumbu])) return melenceng(p[lain]) ? { sumbu: lain, ke: tengah(p[lain]) } : null
  const tanda = Math.round(sumbu === 'x' ? Math.sin(p.hadap) : Math.cos(p.hadap)), [a, b] = apit(p[sumbu])
  if (!tanda) return { sumbu, ke: tengah(p[sumbu]) }
  const belakang = tanda > 0 ? a : b, depan = tanda > 0 ? b : a
  return { sumbu, ke: Math.abs(p[sumbu] - belakang) <= BALIK || !bisa(padat, sumbu, depan, p) ? belakang : depan }
}

/** Arah yang diminta analog, utama dulu: [sumbu, tanda, hadap]. */
function arahMinta(x, z, hadap) {
  const ax = Math.abs(x), az = Math.abs(z), miring = Math.abs(ax - az) < PINDAH
  const xDulu = miring ? Math.abs(Math.sin(hadap)) > 0.5 : ax > az
  const satu = (sumbu, v) => [sumbu, Math.sign(v), Math.atan2(sumbu === 'x' ? Math.sign(v) : 0, sumbu === 'z' ? Math.sign(v) : 0)]
  const [utama, kedua] = xDulu ? [['x', x], ['z', z]] : [['z', z], ['x', x]]
  return [utama[1] && satu(...utama), Math.abs(kedua[1]) > KEDUA && satu(...kedua)].filter(Boolean)
}

/** Posisi robot setelah `dt` detik dengan masukan `m`. Tidak mengubah `r`.
 * padat: kotak yang menahan (bawaan pagar saja). laju: kotak per detik. */
export function gerak(r, m, dt, arena, { padat = (kx, kz) => pagar(kx, kz, arena), laju = LAJU } = {}) {
  const { x: mx, z: mz } = bersihkan(m), p = { x: r.x, z: r.z, hadap: r.hadap }, minta = arahMinta(mx, mz, r.hadap)
  if (minta.length) p.hadap = minta[0][2]
  let sisa = laju * dt * (minta.length ? Math.min(1, Math.hypot(mx, mz)) : 1)
  while (sisa > 1e-12) {
    let t = null
    for (const [sumbu, tanda] of minta) if ((t = tuju(p, sumbu, tanda, padat))) break
    t ??= rapikan(p, padat)
    if (!t) break
    const jarak = t.ke - p[t.sumbu], jauh = Math.abs(jarak)
    if (jauh <= 1e-9) { p[t.sumbu] = t.ke; break }
    if (minta.length && !t.mundur) p.hadap = Math.atan2(t.sumbu === 'x' ? Math.sign(jarak) : 0, t.sumbu === 'z' ? Math.sign(jarak) : 0)
    p[t.sumbu] = sisa >= jauh - 1e-9 ? t.ke : p[t.sumbu] + Math.sign(jarak) * sisa
    sisa -= jauh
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
