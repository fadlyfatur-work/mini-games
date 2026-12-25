// Pilihan bot Adu Candi. Bot memakai aturan yang sama dengan pemain: menaruh balok di mejanya, lapor, lalu menyerang.
import { main, kenai, pilihBalok, periksa, type Efek, type Meja } from '../../publik/adu-candi/meja.js'
import { BENTUK, LEBAR, TINGGI, bisaDi, taruh, type Acak } from '../../publik/adu-candi/papan.js'
import type { Kabar, Ronde } from './ronde.ts'

/** Petak kosong yang keempat sisinya sudah tertutup: sulit diisi lagi. */
function terkurung(papan: string) {
  let n = 0
  for (let i = 0; i < papan.length; i++) if (papan[i] === '.') {
    const x = i % LEBAR
    if ((x === 0 || papan[i - 1] !== '.') && (x === LEBAR - 1 || papan[i + 1] !== '.') && (i < LEBAR || papan[i - LEBAR] !== '.') && (i >= LEBAR * (TINGGI - 1) || papan[i + LEBAR] !== '.')) n++
  }
  return n
}

/** Sisi petak kosong yang menempel pada batu: makin sedikit, rongga kosong makin utuh. */
function tepi(papan: string) {
  let n = 0
  for (let i = 0; i < papan.length; i++) if (papan[i] === '.') {
    const x = i % LEBAR
    n += +(x === 0 || papan[i - 1] !== '.') + +(x === LEBAR - 1 || papan[i + 1] !== '.') + +(i < LEBAR || papan[i - LEBAR] !== '.') + +(i >= LEBAR * (TINGGI - 1) || papan[i + LEBAR] !== '.')
  }
  return n
}

/** Garis terbanyak, lalu petak terkurung paling sedikit, lalu rongga paling utuh, lalu acak. */
export function langkahBot(meja: Meja, acak: Acak): { slot: number; x: number; y: number } | null {
  let pilihan: { slot: number; x: number; y: number }[] = [], terbaik = -Infinity
  meja.tiga.forEach((id, slot) => {
    if (id === null) return
    for (let y = 0; y < TINGGI; y++) for (let x = 0; x < LEBAR; x++) {
      if (!bisaDi(meja.papan, id, x, y)) continue
      const h = taruh(meja.papan, id, x, y, 'a')!, nilai = h.garis * 100_000 - terkurung(h.papan) * 1000 - tepi(h.papan)
      if (nilai > terbaik) { terbaik = nilai; pilihan = [] }
      if (nilai === terbaik) pilihan.push({ slot, x, y })
    }
  })
  return pilihan.length ? pilihan[Math.floor(acak() * pilihan.length)] : null
}

export const jedaBot = (acak: Acak, genderang = false) => Math.round((genderang ? 2000 : 3500) + acak() * 2500)

/** Cetak Biru milik bot: tiga bentuk yang muat, diutamakan yang menyelesaikan garis lalu yang paling besar. */
function cetakBiru(papan: string) {
  const nilai = BENTUK.map((bentuk, id) => {
    let terbaik = -1
    for (let y = 0; y < TINGGI; y++) for (let x = 0; x < LEBAR; x++) { const h = taruh(papan, id, x, y, 'a'); if (h) terbaik = Math.max(terbaik, h.garis * 10 + bentuk.split('x').length - 1) }
    return { id, terbaik }
  }).filter(n => n.terbaik >= 0).sort((a, b) => b.terbaik - a.terbaik)
  return [0, 1, 2].map(i => nilai[i % nilai.length]?.id ?? 0)
}

/** Satu giliran bot. Kabar yang dikembalikan diteruskan pemanggil, termasuk ke terapkan() bila menyangkut meja bot. */
export function aksiBot(ronde: Ronde, p: number, acak: Acak): Kabar[] {
  const o = ronde.pemain[p]
  if (ronde.beku || ronde.menang !== null || o.meja.gugur) return []
  const l = langkahBot(o.meja, acak)
  const h = l && main(o.meja, l.slot, l.x, l.y, acak)
  const kabar = h ? ronde.lapor(p, h) : ronde.lapor(p, { meja: periksa(o.meja, acak).meja, garis: 0, kombo: 0, pusaka: false })
  const lawan = [...ronde.pemain.keys()].filter(i => i !== p && !ronde.pemain[i].meja.gugur)
  if (!lawan.length || ronde.menang !== null) return kabar
  const atas = Math.max(...lawan.map(i => ronde.pemain[i].candi)), teratas = lawan.filter(i => ronde.pemain[i].candi === atas)
  const sasaran = teratas[Math.floor(acak() * teratas.length)]
  if (o.simpanan >= 2) kabar.push(...ronde.kirim(p, sasaran))
  if (o.cakra >= 100) kabar.push(...ronde.skill(p, sasaran, o.tokoh === 'gunadharma' ? cetakBiru(o.meja.papan) : undefined))
  if (o.kartu) kabar.push(...ronde.pakaiKartu(p, sasaran))
  return kabar
}

/** Terapkan kabar yang mengubah meja pemain p (kena serangan, atau Cetak Biru miliknya). tunda = lama beku santet. */
export function terapkan(ronde: Ronde, p: number, kabar: Kabar, acak: Acak): { kabar: Kabar[]; tunda: number } {
  const o = ronde.pemain[p], jenis = kabar.jenis as string | undefined
  let meja = o.meja
  if (kabar.t === 'kena' && kabar.ke === p && jenis !== 'gunung' && jenis !== 'santet') meja = kenai(meja, { jenis, n: kabar.n } as Efek, acak).meja
  if (kabar.t === 'skill' && kabar.dari === p && kabar.tokoh === 'gunadharma') meja = periksa(pilihBalok(meja, kabar.balok as number[]), acak).meja
  const tunda = kabar.t === 'kena' && kabar.ke === p && jenis === 'santet' ? kabar.lama as number : 0
  return { kabar: meja === o.meja ? [] : ronde.lapor(p, { meja, garis: 0, kombo: meja.kombo, pusaka: false }), tunda }
}
