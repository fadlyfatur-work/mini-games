// Menyusun empat papan tetap per mode: node alat/buat-papan.mjs [santai|gelut] [--coba]. Hasil: publik/ular-tangga/data/papan/<mode>-<1..4>.json
// Sesudahnya bentuk 3D-nya dibuat ulang: npm run panggang -- santai-1 ... gelut-4. Biji yang sama selalu menghasilkan papan yang sama.
// Aturan letak (diperiksa lagi di uji/aturan.test.ts):
//   - dua mulut, yaitu kaki tangga atau kepala ular, tidak pernah di nomor berurutan
//   - ular dan tangga boleh bersilangan di tengah badannya; sesama ular dan sesama tangga tidak
//   - 10 petak sebelum finis bebas dari Kartu Misteri dan landmark; di gelut 3 petak terakhir bebas dari apa pun
//   - satu landmark per baris; Pinisi selalu di 3 petak pertama barisnya
import { writeFileSync } from 'node:fs'

// selisih dan panjang dalam petak; lengkung [amplitudo min, maks]; perBaris = paling banyak per baris; lama = harapan jumlah giliran (rata) yang dituju
const MODE = {
  santai: { K: 10, sanca: 1, sawah: 8, tangga: 8, kotak: 12, bersih: 0, jarakKotak: 3, perBaris: { kotak: 2, tangga: 2, ular: 2 }, ukuran: { sanca: { selisih: [32, 60], panjang: [3.6, 6.2], lengkung: [0.3, 0.55], gelombang: [1.5, 2, 2.5] }, sawah: { selisih: [8, 24], panjang: [1.9, 3.2], lengkung: [0.12, 0.3], gelombang: [1, 1.5] }, tangga: { selisih: [12, 30], panjang: [1.9, 3.7] } } },
  gelut: { K: 15, sanca: 5, sawah: 8, tangga: 11, kotak: 26, bersih: 3, jarakKotak: 2, perBaris: { kotak: 4, tangga: 2, ular: 2 }, ukuran: { sanca: { selisih: [55, 95], panjang: [4.6, 6.8], lengkung: [0.35, 0.6], gelombang: [2, 2.5] }, sawah: { selisih: [8, 26], panjang: [1, 3.3], lengkung: [0.1, 0.25], gelombang: [1] }, tangga: { selisih: [16, 40], panjang: [1.9, 3.7] } } },
}
const B = 10, AKHIR = 10, PINISI = 7, CALON = 100, SEIMBANG = [0.92, 1.08]
// setengah lebar benda di papan, dan celah minimum
const R_BADAN = 0.085, R_KEPALA = 0.17, R_TANGGA = 0.18, R_LANDMARK = 0.3, R_KOTAK = 0.3, CELAH = 0.05, UJUNG = 0.55, SILANG = 1.1   // UJUNG: bagian ujung ular dan tangga yang tetap harus bebas. SILANG: paling panjang badan ular yang menutupi satu tangga

const pengacak = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const bulat = v => Math.round(v * 1000) / 1000
/** Harapan jumlah giliran dari petak 1, dihitung berulang sampai tetap (kelebihan langkah = mundur). */
function rata(P, N) {
  const ke = {}, E = new Float64Array(N + 1); for (const u of P.ular) ke[u.kepala] = u.ekor; for (const t of P.tangga) ke[t.bawah] = t.atas
  for (let k = 0; k < 2000; k++) { let d = 0; for (let i = N - 1; i > 0; i--) { let s = 1; for (let j = 1; j < 7; j++) { let m = i + j; if (m > N) m = 2 * N - m; s += (m === N ? 0 : E[ke[m] || m]) / 6 } d = Math.max(d, Math.abs(s - E[i])); E[i] = s } if (d < 0.01) break }
  return E[1]
}

function coba(M, acak) {
  const { K } = M, N = K * B, baris = n => Math.floor((n - 1) / K), pusat = n => { const r = baris(n); let c = (n - 1) % K; if (r % 2) c = K - 1 - c; return [c + 0.5, r + 0.5] }
  const antara = ([a, b]) => a + (b - a) * acak(), pilih = L => L[Math.floor(acak() * L.length)], kocok = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [L[i], L[j]] = [L[j], L[i]] } return L }
  const ikon = [], batas = N - AKHIR
  for (let d = 0; d < B; d++) {   // dua landmark berurutan tidak berdekatan supaya tidak bertumpuk
    const r = d * K + 1 < batas ? d : d - 1, lalu = ikon.at(-1)?.pusat, L = Array.from({ length: d === PINISI ? 3 : K }, (_, i) => r * K + i + 1).filter(n => n > 1 && n < batas && !ikon.some(i => i.petak === n) && (!lalu || Math.abs(pusat(n)[0] - lalu[0]) >= (r === d ? 1 : 2))); if (!L.length) return null
    const n = pilih(L); ikon.push({ petak: n, daerah: d, pusat: pusat(n), radius_maks: 0.3 })
  }
  // jalur = { jenis, titik: [x, y, setengah lebar, bagian ujung] }; benda diam berupa satu titik
  const jalur = [], dipakai = new Set([1, N, ...ikon.map(i => i.petak), ...Array.from({ length: M.bersih }, (_, i) => N - 1 - i)]), mulut = new Set(), hitung = { ular: {}, tangga: {}, kotak: {} }, ular = [], tangga = [], kotak = []
  const kotakBatas = P => [Math.min(...P.map(p => p[0] - p[2])), Math.min(...P.map(p => p[1] - p[2])), Math.max(...P.map(p => p[0] + p[2])), Math.max(...P.map(p => p[1] + p[2]))]
  const isi = (jenis, titik, ...petak) => { jalur.push({ jenis, titik, b: kotakBatas(titik) }); for (const n of petak) dipakai.add(n) }
  for (const i of ikon) isi('diam', [[...i.pusat, R_LANDMARK]]); for (const n of [1, N]) isi('diam', [[...pusat(n), 0.35]])
  const kena = ([x, y, r], [u, v, s]) => Math.hypot(x - u, y - v) < r + s + CELAH
  const muat = (jenis, P) => { const b = kotakBatas(P); return b[0] > 0.06 && b[1] > 0.06 && b[2] < K - 0.06 && b[3] < B - 0.06 && jalur.every(J => {
    if (J.b[0] > b[2] + CELAH || J.b[2] < b[0] - CELAH || J.b[1] > b[3] + CELAH || J.b[3] < b[1] - CELAH) return true
    const silang = [jenis, J.jenis].sort().join() === 'tangga,ular'; if (!silang) return !P.some(p => J.titik.some(q => kena(p, q)))
    let n = 0; const badan = jenis === 'ular' ? P : J.titik, lain = jenis === 'ular' ? J.titik : P
    for (const p of badan) { const T = lain.filter(q => kena(p, q)); if (!T.length) continue; if (p[3] || T.some(q => q[3])) return false; n++ } return n * 0.08 <= SILANG
  }) }
  const garis = (a, b, f, n = 1 + Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08)) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i, n))
  const pasangan = ({ selisih: [s0, s1], panjang: [p0, p1] }) => { const L = []; for (let bawah = 2; bawah < N; bawah++) for (let atas = bawah + s0; atas <= Math.min(N - 1, bawah + s1); atas++) { const a = pusat(bawah), b = pusat(atas), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d >= p0 && d <= p1) L.push([bawah, atas]) } return kocok(L) }
  const penuh = (jenis, n) => (hitung[jenis][baris(n)] || 0) >= M.perBaris[jenis], catat = (jenis, n) => { hitung[jenis][baris(n)] = (hitung[jenis][baris(n)] || 0) + 1 }, dekat = n => mulut.has(n - 1) || mulut.has(n + 1)
  function taruhUlar(warna, aturan, sebanyak) {
    let ada = 0; for (const [ekor, kepala] of pasangan(aturan)) {
      if (ada === sebanyak) break
      if (dipakai.has(ekor) || dipakai.has(kepala) || penuh('ular', kepala) || dekat(kepala) || (kepala > N - 7 && ular.filter(u => u.kepala > N - 7).length > 1)) continue
      const a = pusat(kepala), b = pusat(ekor), d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d
      for (let k = 0; k < 4; k++) {
        const amp = antara(aturan.lengkung) * (acak() < 0.5 ? -1 : 1), g = pilih(aturan.gelombang), titik = t => { const w = amp * Math.sin(Math.PI * g * t) * Math.sin(Math.PI * t) ** 0.6; return [a[0] + ux * d * t - uy * w, a[1] + uy * d * t + ux * w] }
        const P = garis(a, b, t => [...titik(t), t * d < 0.3 ? R_KEPALA : R_BADAN, t * d < UJUNG || (1 - t) * d < UJUNG]); if (!muat('ular', P)) continue
        // profil ular: kepala 0,25, badan 0,16, ekor meruncing; badan berbaring di papan
        const n = Math.max(31, Math.round(d * 5) + 1), ujung = [0.149, 0.128, 0.107, 0.085, 0.072, 0.072, 0.072, 0.072]
        ular.push({ kepala, ekor, warna, titik_xyh_r: garis(a, b, (t, i) => { const r = i < 4 ? 0.25 : i < n - 8 ? 0.16 : ujung[i - n + 8], [x, y] = titik(t); return [bulat(x), bulat(y), i < 4 ? 0.25 : bulat(r + 0.0015), r] }, n) })
        isi('ular', P, kepala, ekor); mulut.add(kepala); catat('ular', kepala); ada++; break
      }
    } return ada === sebanyak
  }
  if (!taruhUlar('oranye', M.ukuran.sanca, M.sanca)) return null
  for (const [bawah, atas] of pasangan(M.ukuran.tangga)) {
    if (tangga.length === M.tangga) break
    if (dipakai.has(bawah) || dipakai.has(atas) || penuh('tangga', bawah) || dekat(bawah)) continue
    const a = pusat(bawah), b = pusat(atas), d = Math.hypot(b[0] - a[0], b[1] - a[1]), P = garis(a, b, t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, R_TANGGA, t * d < UJUNG || (1 - t) * d < UJUNG]); if (!muat('tangga', P)) continue
    tangga.push({ bawah, atas, dari: a, ke: b, h: 0.05, lebar_total: 0.48, radius_batang: 0.05 }); isi('tangga', P, bawah, atas); mulut.add(bawah); catat('tangga', bawah)
  }
  if (tangga.length < M.tangga || !taruhUlar('hijau', M.ukuran.sawah, M.sawah)) return null
  const kosong = kocok(Array.from({ length: N - AKHIR - 2 }, (_, i) => i + 2)).filter(n => !dipakai.has(n) && muat('kotak', [[...pusat(n), R_KOTAK]]))
  while (kotak.length < M.kotak) {   // selalu mengisi bagian yang paling kosong, supaya kotak menyebar di sepanjang papan
    const jauh = n => { const u = [...kotak, 0, N - AKHIR + 1].map(k => Math.abs(k - n)).sort((a, b) => a - b); return u[0] * 3 + u[1] }
    const n = kosong.filter(n => !penuh('kotak', n) && !kotak.some(k => Math.abs(k - n) < M.jarakKotak)).sort((a, b) => jauh(b) - jauh(a))[0]; if (!n) return null; kotak.push(n); catat('kotak', n)
  }
  const urut = (L, k) => L.sort((a, b) => a[k] - b[k])
  return { ikon, ular: urut(ular, 'kepala').reverse(), tangga: urut(tangga, 'bawah'), kotak_tanya: kotak.sort((a, b) => a - b).map(petak => ({ petak, pusat: pusat(petak), sisi_maks: 0.42 })) }
}

const SATUAN = "1 petak = 1 unit; x ke kanan, y ke atas papan, h tinggi dari permukaan petak (pusat badan)"
const LAMA = { santai: 47.9, gelut: 92 }   // rata-rata papan versi pertama, supaya lama mainnya tetap sama
const minta = process.argv.slice(2).filter(a => !a.startsWith('--'))
for (const mode of minta.length ? minta : ['santai', 'gelut']) {
  const M = MODE[mode], N = M.K * B, calon = []; let ulang = 0
  while (calon.length < CALON && ulang < 5000) { const P = coba(M, pengacak(++ulang * 7919)); if (!P) continue; const lama = rata(P, N) / LAMA[mode]; if (lama >= SEIMBANG[0] && lama <= SEIMBANG[1]) calon.push({ b: ulang, P, lama, k: new Set([...P.ular.map(u => 'u' + u.kepala), ...P.tangga.map(t => 't' + t.bawah), ...P.kotak_tanya.map(k => 'k' + k.petak), ...P.ikon.map(i => 'l' + i.petak)]) }) }
  const sama = (a, b) => [...a].filter(x => b.has(x)).length, pilih = [calon.sort((x, y) => Math.abs(x.lama - 1) - Math.abs(y.lama - 1)).shift()]
  while (pilih.length < 4) { const nilai = c => pilih.reduce((s, p) => s + sama(c.k, p.k) ** 2, 0); calon.sort((x, y) => nilai(x) - nilai(y) || x.b - y.b); pilih.push(calon.shift()) }
  pilih.forEach(({ P, b, lama, k }, i) => { if (!process.argv.includes('--coba')) writeFileSync(new URL(`../publik/ular-tangga/data/papan/${mode}-${i + 1}.json`, import.meta.url), JSON.stringify({ satuan: SATUAN, ...(mode === 'gelut' ? { kolom: M.K, baris: B } : {}), ...P, papan: i + 1 })); console.log(`${mode} ${i + 1}: biji ${b} dari ${ulang}, lama main ${lama.toFixed(2)}, petak sama dengan papan lain ${pilih.filter(p => p.b !== b).map(p => sama(k, p.k)).join(' ')} dari ${k.size}`) })
}
