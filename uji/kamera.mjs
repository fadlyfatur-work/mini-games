// Sesudah tiap animasi kartu, landmark, dan duel, kamera menempel lagi ke pemain yang sedang bergiliran. node uji/kamera.mjs [gelut|santai] [nama kasus,...]
import { bukaChrome, tidur } from './peramban.mjs'
const [mode = 'gelut', pilih] = process.argv.slice(2), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
const { bacaPapan } = await import('../src/ular-tangga/papan.ts'), { KERBAU } = await import('../src/ular-tangga/kartu.ts'), B = bacaPapan(mode, 1), polos = n => { while (B.tangga.has(n) || B.ular.has(n) || B.kotak.has(n) || B.landmark.has(n)) n++; return n }
const [a, b, c] = [44, 72, 20].map(polos), jauh = polos(a + KERBAU[mode].jarak - 3), s = (p, x = {}) => ({ giliran: 0, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: p.map((petak, i) => ({ petak, kartu: x.kartu?.[i] ?? 0, tidur: x.tidur?.includes(i) ?? false, lewat: 1, duaDadu: 0 })) }), tanya = { jenis: 'giliran', pemain: [0], detik: 20, kartu: [], dadu: 1 }
const pakai = (kartu, x = {}) => ({ j: 'pakai', p: 0, kartu, langsung: false, ...x }), awal = [a, b, c], K1 = { kartu: [1, 0, 0] }, kaki = [...B.tangga].map(([n]) => n).filter(n => n > a).sort((x, y) => x - y)[0], L = k => [...B.landmark].find(([, v]) => v === k)[0]
// nama: [keadaan awal, kejadian, keadaan akhir]
const KASUS = {
  teleport: [s(awal, K1), [pakai('teleport', { q: 1 }), { j: 'teleport', p: 0, q: 1, petakP: b, petakQ: a }], s([b, a, c])],
  tukar: [s(awal, K1), [pakai('tukar'), { j: 'tukar', p: 0, q: 1, petakP: b, petakQ: a }], s([b, a, c])]
  , rebut: [s(awal, { kartu: [1, 1, 0] }), [pakai('rebut', { q: 1 }), { j: 'rebut', p: 0, q: 1 }], s(awal, { kartu: [1, 0, 0] })]
  , rebutpayung: [s(awal, { kartu: [1, 1, 0] }), [pakai('rebut', { q: 1 }), { j: 'tahan', p: 0, q: 1, dengan: 'payung', kartu: 'rebut' }], s(awal)]
  , rebutcermin: [s(awal, { kartu: [2, 1, 0] }), [pakai('rebut', { q: 1 }), { j: 'tahan', p: 0, q: 1, dengan: 'cermin', kartu: 'rebut' }, { j: 'rebut', p: 1, q: 0 }], s(awal, { kartu: [0, 1, 0] })]
  , rebuthabis: [s(awal, { kartu: [1, 1, 0] }), [pakai('rebut', { q: 1 }), { j: 'tahan', p: 0, q: 1, dengan: 'cermin', kartu: 'rebut' }, { j: 'percuma', p: 0, kartu: 'rebut', sebab: 'habis' }], s(awal)]
  , intip: [s(awal, { kartu: [1, 1, 1] }), [pakai('intip'), { j: 'intip', p: 0, q: 1 }], s(awal, { kartu: [0, 1, 1] })]
  , percuma: [s(awal, K1), [pakai('intip'), { j: 'percuma', p: 0, kartu: 'intip', sebab: 'kosong' }], s(awal)]
  , tersandung: [s(awal, K1), [pakai('tersandung', { q: 1 }), { j: 'tersandung', p: 1, dari: b, ke: polos(b - 8) }], s([a, polos(b - 8), c])]
  , ketiduran: [s(awal, K1), [pakai('ketiduran', { q: 1 }), { j: 'tidur', p: 1 }], s(awal, { tidur: [1] })]
  , pulang: [s(awal, K1), [pakai('pulang', { q: 1 }), { j: 'pulang', p: 1, dari: b }], s([a, 1, c])]
  , payung: [s(awal, { kartu: [1, 1, 0] }), [pakai('pulang', { q: 1 }), { j: 'tahan', p: 0, q: 1, dengan: 'payung', kartu: 'pulang' }], s(awal)]
  , cermin: [s(awal, { kartu: [1, 1, 0] }), [pakai('ketiduran', { q: 1 }), { j: 'tahan', p: 0, q: 1, dengan: 'cermin', kartu: 'ketiduran' }, { j: 'tidur', p: 0 }], s(awal, { tidur: [0] })]
  , kerbau: [s([a, jauh, c], K1), [pakai('kerbau'), { j: 'kerbau', p: 0, dari: a, jarak: KERBAU[mode].jarak, kena: [{ p: 1, dari: jauh, ke: polos(jauh - KERBAU[mode].mundur[1]) }] }], s([a, polos(jauh - KERBAU[mode].mundur[1]), c])]
  , pintas: [s(awal, K1), [pakai('pintas'), { j: 'pintas', p: 0, dari: a, bawah: kaki, atas: B.tangga.get(kaki) }], s([B.tangga.get(kaki), b, c])]
  , beliung: [s(awal), [{ j: 'bencana', p: 0, kartu: 'beliung', kena: [{ p: 1, dari: b, ke: polos(b - 14) }], tidur: [] }], s([a, polos(b - 14), c])]
  , pandemi: [s(awal), [{ j: 'bencana', p: 0, kartu: 'pandemi', kena: [], tidur: [2] }], s(awal, { tidur: [2] })]
  , gempa: [s(awal), [{ j: 'bencana', p: 0, kartu: 'gempa', kena: [{ p: 1, dari: b, ke: polos(b - 6) }, { p: 2, dari: c, ke: polos(c + 4) }], tidur: [] }], s([a, polos(b - 6), polos(c + 4)])]
  , longsor: [s(awal), [{ j: 'bencana', p: 0, kartu: 'longsor', kena: [{ p: 1, dari: b, ke: polos(b - 12) }], tidur: [] }], s([a, polos(b - 12), c])]
  , komodo: [s([L(8), L(8) + 6, c]), [{ j: 'landmark', p: 0, landmark: 8, petak: L(8) }, { j: 'komodo', p: 0, q: 1, dari: L(8) + 6, ke: L(8) + 2 }, { j: 'jalan', p: 0, dari: L(8), langkah: 4, ke: L(8) + 4 }], s([L(8) + 4, L(8) + 2, c])]
  , ombak: [s([L(0), L(0) + 3, L(0) + 7]), [{ j: 'landmark', p: 0, landmark: 0 }, { j: 'ombak', p: 0, dari: L(0), ke: L(0) + 10, kena: [{ p: 1, dari: L(0) + 3, ke: L(0) + 2 }, { p: 2, dari: L(0) + 7, ke: L(0) + 6 }] }], s([L(0) + 10, L(0) + 2, L(0) + 6])]
  , rontok: [s([L(3), L(3) + 3, L(3) - 4], { kartu: [0, 1, 1] }), [{ j: 'landmark', p: 0, landmark: 3 }, { j: 'rontok', p: 0, kena: [1, 2] }, { j: 'jalan', p: 0, dari: L(3), langkah: 6, ke: L(3) + 6 }], s([L(3) + 6, L(3) + 3, L(3) - 4])]
  , muncul: [s([a, b, c]), [{ j: 'landmarkMuncul', landmark: [0, 9] }, { j: 'giliran', p: 0 }], s([a, b, c])]
  , tutup: [s([L(4), b, c]), [{ j: 'landmarkTutup', p: 0, landmark: 4, sebab: 'langkah' }], s([L(4), b, c])]
  , monas: [s([L(2), b, c], { kartu: [0, 1, 1] }), [{ j: 'landmark', p: 0, landmark: 2, petak: L(2) }, { j: 'dipilih', p: 0, landmark: 2, n: 5 }, { j: 'jalan', p: 0, dari: L(2), langkah: 5, ke: L(2) + 5 }], s([L(2) + 5, b, c], { kartu: [0, 1, 1] })]
}
const satu = async nama => {
  const h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${mode}&papan=1&tetap&laju=3`, { w: 640, h: 360, hp: false, awal: "window.PEMAIN_PAPAN=[{nama:'Ayah',karakter:0},{nama:'Ibu',karakter:3},{nama:'Dika',karakter:5}]" }); await h.sampai('!!window.PAPAN', 60000)
  for (const n of nama) {
    const [mula, kejadian, akhir] = KASUS[n]; await h.js(`PAPAN.pasang(${JSON.stringify({ no: 1, s: mula, tanya: null, sisa: 1 })});void 0`); await tidur(200); h.peringatan.length = 0
    await h.js(`PAPAN.babak(${JSON.stringify({ no: 2, kejadian, s: akhir, tanya })});void 0`); await tidur(200); const t = Date.now(); while (Date.now() - t < 30000 && await h.js('PAPAN.sibuk')) await tidur(100)
    await tidur(1200); const k = await h.js('({s:PAPAN.kamera.sasaran,l:PAPAN.kamera.layar})'); cek(k.s === 0 && k.l && Math.hypot(...k.l) < 0.1 && !h.peringatan.some(x => /tidak cocok|gagal/i.test(x)), `${n}: kamera ke pemain ${k.s}, jarak dari tengah ${k.l ? Math.hypot(...k.l).toFixed(2) : '?'} ${h.peringatan.join(' | ').slice(0, 200)}`)
  }
}
try { const N = pilih ? pilih.split(',') : Object.keys(KASUS), g = [0, 1].map(i => N.filter((_, k) => k % 2 === i)); await Promise.all(g.map(satu)) } catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
