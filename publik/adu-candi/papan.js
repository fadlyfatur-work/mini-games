// Aturan papan Adu Candi: bentuk balok dan operasi papan. Dipakai HP, bot, dan uji.
// Papan = 80 huruf: '.' kosong, 'a'-'g' warna batu, 'p' puing, huruf besar = batu pusaka.
export const LEBAR = 10, TINGGI = 8
export const BENTUK = [
  'x', 'xx', 'x/x', 'xxx', 'x/x/x', 'xxxx', 'x/x/x/x', 'xxxxx', 'x/x/x/x/x', 'xx/xx',
  'xx/x.', 'xx/.x', 'x./xx', '.x/xx',
  'x./x./xx', '.x/.x/xx', 'xx/x./x.', 'xx/.x/.x', 'xxx/x..', 'xxx/..x', 'x../xxx', '..x/xxx',
  'xxx/x../x..', 'xxx/..x/..x', 'x../x../xxx', '..x/..x/xxx',
  'xxx/.x.', '.x./xxx', 'x./xx/x.', '.x/xx/.x',
]
const PETAK = BENTUK.map(b => b.split('/').flatMap((baris, y) => [...baris].flatMap((c, x) => c === 'x' ? [[x, y]] : [])))
const nomor = (x, y) => y * LEBAR + x
const pilih = (daftar, acak) => daftar.splice(Math.floor(acak() * daftar.length), 1)[0]

export const kosong = () => '.'.repeat(LEBAR * TINGGI)
export const terisi = papan => [...papan].filter(c => c !== '.').length
export const bisaDi = (papan, id, x, y) => PETAK[id].every(([a, b]) => x + a >= 0 && x + a < LEBAR && y + b >= 0 && y + b < TINGGI && papan[nomor(x + a, y + b)] === '.')
export function muat(papan, id) {
  for (let y = 0; y < TINGGI; y++) for (let x = 0; x < LEBAR; x++) if (bisaDi(papan, id, x, y)) return true
  return false
}
// Batas waktu tiap balok dalam milidetik. Santai 30 detik, Gelut 20 detik, Genderang Perang separuhnya.
export const batasBalok = (mode, genderang = false) => (mode === 'gelut' ? 20_000 : 30_000) / (genderang ? 2 : 1)
// Tempat muat terdekat dari balok yang diseret (posisi dalam petak, boleh pecahan); null bila tidak ada yang cukup dekat.
export function tempel(papan, id, x, y, jangkau = 1.2) {
  let hasil = null, jarak = jangkau
  for (let b = Math.floor(y) - 1; b <= Math.ceil(y) + 1; b++) for (let a = Math.floor(x) - 1; a <= Math.ceil(x) + 1; a++) {
    const d = Math.hypot(a - x, b - y); if (d < jarak && bisaDi(papan, id, a, b)) { hasil = [a, b]; jarak = d }
  }
  return hasil
}
export function bersihkan(papan) {
  const baris = [...Array(TINGGI).keys()].map(y => [...Array(LEBAR).keys()].map(x => nomor(x, y)))
  const kolom = [...Array(LEBAR).keys()].map(x => [...Array(TINGGI).keys()].map(y => nomor(x, y)))
  const penuh = [...baris, ...kolom].filter(g => g.every(i => papan[i] !== '.'))
  const p = [...papan]; let pusaka = false
  for (const i of penuh.flat()) { if (/[A-Z]/.test(papan[i])) pusaka = true; p[i] = '.' }
  return { papan: p.join(''), garis: penuh.length, pusaka }
}
export function taruh(papan, id, x, y, warna, pusakaKe = -1) {
  if (!bisaDi(papan, id, x, y)) return null
  const p = [...papan]
  PETAK[id].forEach(([a, b], n) => { p[nomor(x + a, y + b)] = n === pusakaKe ? warna.toUpperCase() : warna })
  return bersihkan(p.join(''))
}
// Garis yang penuh karena puing, gempa, atau bongkah langsung bersih tanpa hadiah.
export function puing(papan, n, acak, baris) {
  const p = [...papan], kosongan = [...p.keys()].filter(i => p[i] === '.' && (!baris || baris.includes(Math.floor(i / LEBAR))))
  while (n-- > 0 && kosongan.length) p[pilih(kosongan, acak)] = 'p'
  return bersihkan(p.join('')).papan
}
export function gempa(papan, acak) {
  const baris = [...Array(TINGGI).keys()].map(y => papan.slice(y * LEBAR, (y + 1) * LEBAR)), berisi = [...baris.keys()].filter(y => /[^.]/.test(baris[y]))
  for (let n = 0; n < 3 && berisi.length; n++) { const y = pilih(berisi, acak), r = baris[y]; baris[y] = acak() < 0.5 ? r.slice(1) + r[0] : r.at(-1) + r.slice(0, -1) }
  return bersihkan(baris.join('')).papan
}
export function bongkah(papan, acak) {
  const tempat = [], persegi = BENTUK.indexOf('xx/xx')
  for (let y = 0; y < TINGGI; y++) for (let x = 0; x < LEBAR; x++) if (bisaDi(papan, persegi, x, y)) tempat.push([x, y])
  if (!tempat.length) return papan
  const [x, y] = pilih(tempat, acak)
  return taruh(papan, persegi, x, y, 'p').papan
}
export const pasukanJin = papan => papan.slice(0, (TINGGI - 2) * LEBAR) + '.'.repeat(2 * LEBAR)
