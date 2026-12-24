// Efek dan lagu yang sungguh diputar di layar utama untuk tiap kejadian, juga sesudah halaman dimuat ulang dan hanya papannya yang ditekan. node uji/bunyi.mjs [landmark|kartu|akhir]
import { bukaChrome, tidur } from './peramban.mjs'
const [bagian = 'akhir'] = process.argv.slice(2), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
const { bacaPapan } = await import('../src/ular-tangga/papan.ts'), B = bacaPapan('gelut', 1), orang = ['Ayah', 'Ibu', 'Dina'].map((nama, i) => ({ nama, karakter: [0, 3, 6][i], sinyal: 3, ada: true })), tanya = { jenis: 'giliran', pemain: [0], detik: 22, kartu: [], dadu: 1 }
const s = (p, x = {}) => ({ giliran: 0, terbuka: [], kotakHilang: [], urutan: null, pemain: p.map((petak, i) => ({ petak, kartu: 0, tidur: x.tidur?.includes(i) ?? false, lewat: 1, duaDadu: 0, landmark: [] })), ...x.s }), L = k => [...B.landmark].find(([, v]) => v === k)[0], [bawah, atas] = [...B.tangga][0], buka = [...B.kotak].find(n => n > 40)
const NAMA = ['toba', 'gadang', 'monas', 'angklung', 'borobudur', 'klotok', 'bentar', 'pinisi', 'buas', 'honai'], bencana = (kartu, kena, tidur = []) => [[{ j: 'kotak', p: 0, petak: buka }, { j: 'bencana', p: 0, kartu, kena, tidur }], s([buka, ...[70, 20].map((n, i) => kena.find(x => x.p === i + 1)?.ke ?? n)], { tidur, s: { kotakHilang: [buka] } }), s([buka, 70, 20]), ['bencana', kartu]]
// [kejadian, akhir, awal, efek yang harus ada, lagu yang harus sempat main]
const KASUS = {
  landmark: Object.fromEntries(NAMA.map((n, k) => { const l = L(k); return [n, [[{ j: 'landmark', p: 0, landmark: k }], s([l, 70, 20]), s([l, 70, 20]), [n]]] }))
  , kartu: { longsor: bencana('longsor', [{ p: 1, dari: 70, ke: 51 }]), gempa: bencana('gempa', [{ p: 1, dari: 70, ke: 66 }]), beliung: bencana('beliung', [{ p: 1, dari: 70, ke: 56 }]), pandemi: bencana('pandemi', [], [2])
    , kereta: [[{ j: 'pakai', p: 0, kartu: 'kereta', langsung: false }, { j: 'dadu', p: 0, angka: [2], kali: 5, langkah: 10, ke: 1, alasan: 'giliran' }, { j: 'jalan', p: 0, dari: 41, langkah: 10, ke: 51 }], s([51, 70, 20]), s([41, 70, 20]), ['kereta']]
    , teleport: [[{ j: 'pakai', p: 0, kartu: 'teleport', langsung: false, q: 1 }, { j: 'teleport', p: 0, q: 1, petakP: 70, petakQ: 41 }], s([70, 41, 20]), s([41, 70, 20]), ['teleport']] }
  , akhir: { tangga: [[{ j: 'tangga', p: 0, dari: bawah, ke: atas }], s([atas, 70, 20]), s([bawah, 70, 20]), ['ayun']]
    , kerbau: [[{ j: 'pakai', p: 0, kartu: 'kerbau', langsung: false }, { j: 'kerbau', p: 0, dari: 44, jarak: 30, kena: [{ p: 1, dari: 70, ke: 66 }] }], s([44, 66, 20]), s([44, 70, 20]), ['petir'], 'kerbau']
    , duel: [[{ j: 'duel', p: 0, q: 1, jenis: 'kgb', petak: 70 }, { j: 'rondeKgb', pilihan: ['batu', 'gunting'], menang: 0, nilai: [1, 0], ronde: 1 }, { j: 'duelSelesai', p: 0, q: 1, menang: 0, mundur: [{ p: 1, dari: 70, ke: 66 }] }], s([70, 66, 20]), s([66, 70, 20]), ['gulung', 'fanfare'], 'duel']
    , menang: [[{ j: 'selesai', urutan: [0, 1, 2] }], s([150, 70, 20], { s: { urutan: [0, 1, 2] } }), s([150, 70, 20]), ['tepuk'], 'menang', null] }
}[bagian]
try {
  const H = await ch.perangkat('http://localhost:8787/?laju=2', { w: 960, h: 540, hp: false }); await H.sampai('!!window.UJI'); await H.klik('[data-a=buat]'); await H.sampai("UJI.R?.status==='lobi'"); const R = await H.js('UJI.R')
  // tanpa userGesture: hanya tekanan sungguhan yang boleh menyalakan suara
  const E = async x => { const r = (await H.C('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? x); return r.result?.value }, tunggu = async (x, ms = 60000) => { const a = Date.now(); while (Date.now() - a < ms) { try { if (await E(x)) return true } catch { /* halaman sedang berganti */ } await tidur(80) } return false }, kirim = b => E(`UJI.pesan(${JSON.stringify(b)});void 0`)
  await H.C('Page.navigate', { url: `http://localhost:8787/layar/${R.kode}?laju=2` }); await tidur(600); await tunggu("window.UJI?.R?.status==='lobi'"); await tidur(1500); await kirim({ ...R, status: 'main', mode: 'gelut', papan: 1, main: 'm', orang, ketua: 0 }); await kirim({ t: 'papan', no: 1, s: s([44, 70, 20]), tanya, sisa: 20000, sudah: [] }); cek(await tunggu('!!UJI.papan()', 30000), `papan siap ${await E('JSON.stringify([UJI.R?.status,!!document.querySelector("iframe"),UJI.G.no])')}`)
  cek(await E("!document.querySelector('[data-a=suara]').hidden") && await E('UJI.musik.uji.keadaan') !== 'running', 'sesudah dimuat ulang, tombol Nyalakan suara tampil')
  for (const type of ['mousePressed', 'mouseReleased']) await H.C('Input.dispatchMouseEvent', { type, x: 480, y: 330, button: 'left', buttons: 1, clickCount: 1 })
  await E("import('/efek.js').then(m=>{window.EF=m.efek;window.B=[];window.M=[];EF.catat=n=>B.push(n);setInterval(()=>{const n=UJI.musik.uji.main;if(n!==M.at(-1))M.push(n)},50)})"); cek(await tunggu('EF.uji.siap.length===EF.uji.semua.length', 15000), `menekan papan saja sudah menyalakan suara, ${await E('EF.uji.siap.length')} dari ${await E('EF.uji.semua.length')} efek siap`); cek(await E("document.querySelector('[data-a=suara]').hidden"), 'tombolnya hilang sesudah suara menyala')
  let no = 2; for (const [n, [kejadian, akhir, mula, efek, lagu, t = tanya]] of Object.entries(KASUS)) {
    await E(`UJI.papan().pasang(${JSON.stringify({ no: 1, s: mula, tanya: null, sisa: 1 })});void 0`); await tidur(250); await E('B=[];M=[];void 0'); await kirim({ t: 'babak', no, kejadian, s: akhir, tanya: t }); await tunggu(`UJI.G.tampilNo===${no}`, 40000); no++; await tidur(700)
    const b = await E('B'), m = await E('M'); cek(efek.every(x => b.includes(x)) && (!lagu || m.includes(lagu)), `${n}: ${[...new Set(b)].join(', ')}${lagu ? ` | lagu ${m.join(' > ')}` : ''}`)
  }
  cek(!H.galat.some(x => !/favicon/.test(x)) && !H.peringatan.some(x => /gagal/i.test(x)), `tanpa galat ${[...H.galat, ...H.peringatan].slice(0, 3).join(' | ').slice(0, 300)}`)
} catch (e) { cek(false, e.stack.slice(0, 400)) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
