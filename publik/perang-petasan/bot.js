// Cara bot memilih masukan. Hanya melihat potret (sama dengan yang dilihat HP), jadi tidak tahu isi tumpukan.
// Sengaja tidak sempurna: lebih pelan dari pemain, petasan orang lain disadari terlambat, sesekali bengong,
// dan sering menaruh petasan tanpa memeriksa jalan kabur.
// Urutan pikirannya: selamatkan diri, ambil item, serang lawan atau bongkar tumpukan, lalu dekati lawan.
import { bahayaSempit, tertutup } from './akhir.js'
import { pengacak } from './acak.js'
import { ledakan, LEBAR, pagar, rantai, SUMBU, TINGGI } from './aturan.js'
import { laju, padat } from './ronde.js'
import { arah4, petakGelombang } from './skill.js'

const REAKSI = [0.8, 1.8], NEKAT = 0.4   // detik sebelum petasan lawan disadari; peluang tidak memeriksa jalan kabur
const KECEPATAN = 0.8                     // bagian dari laju pemain
const BENGONG = 0.25, SELANG_BENGONG = 1.5, LAMA_BENGONG = [0.4, 1]   // peluang per selang; detik
const EMPAT = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const kunci = (x, z) => z * LEBAR + x
const diam = () => ({ x: 0, z: 0 })
const jarak = (a, b) => Math.abs(Math.floor(a.x) - Math.floor(b.x)) + Math.abs(Math.floor(a.z) - Math.floor(b.z))
const isiArena = P => (x, z) => (P.tumpuk[kunci(x, z)] ? 'tumpuk' : P.tameng.some(t => t.kx === x && t.kz === z) ? 'tameng' : null)

/** Kotak berbahaya: indeks kotak ke berapa detik lagi apinya datang. */
function petaBahaya(P) {
  const hasil = new Map(), catat = (x, z, t) => { const k = kunci(x, z); if (!hasil.has(k) || hasil.get(k) > t) hasil.set(k, t) }
  const petak = P.bom.map(b => ({ kx: Math.floor(b.x), kz: Math.floor(b.z), jangkauan: b.jangkauan })), sudah = new Set()
  for (const j of P.bom.map((_, j) => j).sort((a, b) => P.bom[a].sisa - P.bom[b].sisa)) {
    if (sudah.has(j)) continue
    for (const h of rantai(petak, j, isiArena(P), P.arena, (x, z) => tertutup(P, x, z))) { sudah.add(h.i); for (const p of h.petak) catat(p.kx, p.kz, P.bom[j].sisa) }
  }
  for (const [x, z] of bahayaSempit(P)) catat(x, z, 2)
  return hasil
}

/** Cari melebar dari kotak robot. cocok(x, z, langkah, ke) menentukan tujuan; boleh(x, z) membatasi kotak yang dilewati; maks membatasi jauhnya. */
function cari(P, i, cocok, boleh = () => true, maks = Infinity) {
  const R = P.R[i], halang = padat(P, i), awal = [Math.floor(R.x), Math.floor(R.z)]
  const antre = [[...awal, 0, null]], dilihat = new Set([kunci(...awal)])
  for (let n = 0; n < antre.length; n++) {
    const [x, z, langkah, pertama] = antre[n]
    const ke = pertama ?? [x, z]
    if (cocok(x, z, langkah, ke)) return { x, z, langkah, ke }
    if (langkah + 1 > maks) continue
    for (let a = 0; a < 4; a++) {
      const [dx, dz] = EMPAT[(a + i) % 4], p = x + dx, q = z + dz   // urutan arah berbeda tiap kursi supaya bot tidak seragam
      if (p < 0 || q < 0 || p >= LEBAR || q >= TINGGI || dilihat.has(kunci(p, q)) || halang(p, q) || !boleh(p, q)) continue
      dilihat.add(kunci(p, q)); antre.push([p, q, langkah + 1, pertama ?? [p, q]])
    }
  }
  return null
}

/** Masukan analog menuju kotak sebelah: luruskan dulu ke tengah lorong, baru maju. */
function menuju(P, i, [kx, kz]) {
  const R = P.R[i], v = (laju(P, i) || 1) * 0.05, ke = d => Math.max(-1, Math.min(1, d / v))
  const sx = Math.floor(R.x), sz = Math.floor(R.z), lx = sx + 0.5 - R.x, lz = sz + 0.5 - R.z
  if (kx !== sx) return Math.abs(lz) > 0.12 ? { x: 0, z: ke(lz) } : { x: ke(kx + 0.5 - R.x), z: 0 }
  if (kz !== sz) return Math.abs(lx) > 0.12 ? { x: ke(lx), z: 0 } : { x: 0, z: ke(kz + 0.5 - R.z) }
  return Math.abs(lx) > Math.abs(lz) ? { x: ke(lx), z: 0 } : { x: 0, z: ke(lz) }
}
const pelan = m => ({ x: m.x * KECEPATAN, z: m.z * KECEPATAN })

/** Adakah tempat aman yang sempat dicapai bila petasan ditaruh di (kx, kz)? */
function bisaKabur(P, i, bahaya, kx, kz) {
  const api = new Set(ledakan(kx, kz, P.R[i].jangkauan, isiArena(P), P.arena).petak.map(p => kunci(p.kx, p.kz)))
  const sempat = (SUMBU - 0.8) * (laju(P, i) || 1) * KECEPATAN
  const bayangan = { ...P, R: P.R.map((R, j) => (j === i ? { ...R, x: kx + 0.5, z: kz + 0.5 } : R)) }
  return !!cari(bayangan, i, (x, z) => !api.has(kunci(x, z)) && !bahaya.has(kunci(x, z)), (x, z) => !bahaya.has(kunci(x, z)), sempat)
}

/** Apa yang kena bila petasan ditaruh di (kx, kz): 2 lawan, 1 tumpukan, 0 tidak ada. */
function nilaiTaruh(P, i, kx, kz, lawan) {
  const h = ledakan(kx, kz, P.R[i].jangkauan, isiArena(P), P.arena)
  if (h.petak.some(p => lawan.some(L => Math.floor(L.x) === p.kx && Math.floor(L.z) === p.kz))) return 2
  return h.hancur.some(b => b.jenis === 'tumpuk') ? 1 : 0
}

/** Perlu menekan skill sekarang? */
function pakaiSkillBot(P, i, lawan, bahaya, di) {
  const R = P.R[i], klon = P.klon.find(k => k.pemilik === i), terancam = bahaya.get(di)
  if (klon) return terancam !== undefined && !bahaya.has(kunci(Math.floor(klon.x), Math.floor(klon.z)))
  if (R.jeda > 0 || R.kunci > 0 || R.lari > 0) return false
  const dekat = n => lawan.some(L => jarak(R, L) <= n)
  if (R.robot === 'pelari') return terancam !== undefined && terancam < 1.2
  if (R.robot === 'pendaki') return R.hp <= 75 && terancam === undefined && !dekat(3)
  if (R.robot === 'streamer') return dekat(6)
  if (R.robot === 'horeg') { const petak = petakGelombang(P, i); return lawan.some(L => petak.some(([x, z]) => Math.floor(L.x) === x && Math.floor(L.z) === z)) }
  const [dx, dz] = arah4(R.hadap), kx = Math.floor(R.x), kz = Math.floor(R.z)
  if (R.robot === 'paket') return terancam === undefined && dekat(4) && !pagar(kx + dx, kz + dz, P.arena) && !P.tumpuk[kunci(kx + dx, kz + dz)]
  for (let n = 1; n <= 3; n++) {   // pancing: lawan lurus di depan, 2 sampai 3 kotak
    const x = kx + dx * n, z = kz + dz * n
    if (pagar(x, z, P.arena) || P.tumpuk[kunci(x, z)]) return false
    if (lawan.some(L => Math.floor(L.x) === x && Math.floor(L.z) === z)) return n > 1
  }
  return false
}

/** Potret menurut mata bot: petasan orang lain baru tampak sesudah waktu reaksinya lewat. */
function terlihat(P, i, ingatan) {
  const lama = ingatan.lihat ?? new Map(), lihat = new Map()
  for (const b of P.bom) lihat.set(b.id, lama.get(b.id) ?? (b.pemilik === i ? P.t : P.t + REAKSI[0] + ingatan.acak() * (REAKSI[1] - REAKSI[0])))
  ingatan.lihat = lihat
  return { ...P, bom: P.bom.filter(b => P.t >= lihat.get(b.id) - 1e-9) }
}

/** Masukan bot di kursi i: { x, z, petasan?, skill?, pisang? }. `ingatan` objek milik pemanggil, satu per bot;
 * ingatan.acak boleh diisi pengacak sendiri. */
export function pikir(P, i, ingatan) {
  const R = P.R[i], lawan = P.R.filter((L, j) => j !== i && L.hidup)
  if (!R.hidup) {   // susuri pinggir mendekati lawan, lempar pisang begitu jedanya habis
    const L = lawan.sort((a, b) => jarak(R, a) - jarak(R, b))[0]
    if (!L) return diam()
    const p = Math.hypot(L.x - R.x, L.z - R.z) || 1
    return { x: (L.x - R.x) / p, z: (L.z - R.z) / p, pisang: R.pisangJeda <= 0 }
  }
  ingatan.acak ??= pengacak(i * 7919 + 1)
  ingatan.nekat ??= ingatan.acak() < NEKAT   // diundi sekali untuk tiap petasan yang akan ditaruh
  const bahaya = petaBahaya(terlihat(P, i, ingatan)), sx = Math.floor(R.x), sz = Math.floor(R.z), di = kunci(sx, sz)
  const hasil = m => (pakaiSkillBot(P, i, lawan, bahaya, di) ? { ...m, skill: true } : m)
  const aman = (x, z) => !bahaya.has(kunci(x, z))

  if (bahaya.has(di)) {
    let t = cari(P, i, aman)
    if (!t) {   // tidak ada tempat aman: cari yang apinya paling lambat
      let lama = bahaya.get(di)
      cari(P, i, (x, z, _, ke) => { const u = bahaya.get(kunci(x, z)); if (u > lama) { lama = u; t = { ke } } return false })
    }
    return hasil(t ? pelan(menuju(P, i, t.ke)) : diam())
  }
  if (R.pulih > 0) return diam()
  if (P.t >= (ingatan.cek ??= P.t + SELANG_BENGONG)) {
    ingatan.cek = P.t + SELANG_BENGONG
    if (ingatan.acak() < BENGONG) ingatan.bengong = P.t + LAMA_BENGONG[0] + ingatan.acak() * (LAMA_BENGONG[1] - LAMA_BENGONG[0])
  }
  if (P.t < ingatan.bengong) return diam()
  const skill = hasil(diam())
  if (skill.skill && R.robot === 'pendaki') return skill

  const item = P.item.length ? cari(P, i, (x, z) => P.item.some(([a, b]) => a === x && b === z), aman) : null
  if (item) return hasil(pelan(menuju(P, i, item.ke)))

  const punya = P.bom.filter(b => b.pemilik === i).length
  if (punya < R.bawa && R.kunci <= 0) {
    // lempar ke lawan yang berdiri tepat 3 kotak lurus di depan salah satu arah
    for (const [dx, dz] of EMPAT) {
      const x = sx + dx * 3, z = sz + dz * 3
      if (!lawan.some(L => Math.floor(L.x) === x && Math.floor(L.z) === z) || pagar(x, z, P.arena) || P.tumpuk[kunci(x, z)]) continue
      if (ledakan(x, z, R.jangkauan, isiArena(P), P.arena).petak.some(p => p.kx === sx && p.kz === sz)) continue
      ingatan.nekat = undefined
      return hasil({ ...diam(), petasan: { arah: [dx, dz] } })
    }
    const berani = (x, z) => ingatan.nekat || bisaKabur(P, i, bahaya, x, z)
    if (nilaiTaruh(P, i, sx, sz, lawan) && berani(sx, sz)) { ingatan.nekat = undefined; return hasil({ ...diam(), petasan: { arah: null } }) }
    const sasaran = cari(P, i, (x, z) => nilaiTaruh(P, i, x, z, lawan) > 0 && berani(x, z), aman)
    if (sasaran) return hasil(pelan(menuju(P, i, sasaran.ke)))
  }
  // tidak ada yang bisa diserang: dekati lawan lewat kotak aman
  let dekat = null, nilai = Infinity
  cari(P, i, (x, z, _, ke) => { for (const L of lawan) { const d = Math.abs(x - Math.floor(L.x)) + Math.abs(z - Math.floor(L.z)); if (d < nilai) { nilai = d; dekat = ke } } return false }, aman)
  return hasil(dekat ? pelan(menuju(P, i, dekat)) : diam())
}
