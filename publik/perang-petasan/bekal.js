// Item: isi tumpukan ditentukan saat ronde dibuat, muncul saat tumpukannya hancur, berlaku saat diinjak. Gambarnya di item.js.
import { pengacak } from './acak.js'
import { LEBAR } from './aturan.js'

const PELUANG = 0.35   // bagian tumpukan yang berisi item
const BOBOT = [['petasan', 20], ['ledakan', 20], ['sepatu', 15], ['tendang', 10], ['armor', 10], ['hp5', 13], ['hp10', 8], ['hp15', 4]]
const JUMLAH = BOBOT.reduce((a, [, b]) => a + b, 0)

/** Satu item menurut bobotnya. a: pengacak. */
export function pilihItem(a) { let u = a() * JUMLAH; return BOBOT.find(([, b]) => (u -= b) < 0)[0] }

/** Isi tiap tumpukan yang berisi: { 'x,z': id }. */
export function bagiIsi(tumpuk, biji) {
  const a = pengacak(biji ^ 0x5EED), isi = {}
  tumpuk.forEach((ada, i) => {
    if (!ada || a() >= PELUANG) return
    isi[`${i % LEBAR},${Math.floor(i / LEBAR)}`] = pilihItem(a)
  })
  return isi
}

const PAKAI = {
  petasan: R => { R.bawa = Math.min(4, R.bawa + 1) },
  ledakan: R => { R.jangkauan = Math.min(4, R.jangkauan + 1) },
  sepatu: R => { R.sepatu = Math.min(3, R.sepatu + 1) },
  tendang: R => { R.tendang = true },
  armor: R => { R.armor = true },
  hp5: R => { R.hp = Math.min(100, R.hp + 5) },
  hp10: R => { R.hp = Math.min(100, R.hp + 10) },
  hp15: R => { R.hp = Math.min(100, R.hp + 15) },
}
/** Robot i mengambil item di kotak tempatnya berdiri. */
export function ambil(S, i, K) {
  const R = S.R[i], kx = Math.floor(R.x), kz = Math.floor(R.z), n = S.item.findIndex(([x, z]) => x === kx && z === kz)
  if (!R.hidup || n < 0) return
  const [, , item] = S.item.splice(n, 1)[0]
  PAKAI[item](R); K.push({ jenis: 'ambil', i, item })
}
