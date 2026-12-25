// Empat Kartu Bencana di papan: animasinya selesai, posisi akhirnya sama dengan server, tanpa galat. Server harus menyala.
// node uji/bencana.mjs <longsor|gempa|beliung|pandemi> [folder gambar] [santai|gelut] [langkah bingkai]
import { writeFileSync } from 'node:fs'
import { bukaChrome, tidur } from './peramban.mjs'
const [id, F, mode = 'santai', langkah = '2'] = process.argv.slice(2), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }, N = +langkah
const awal = `window.PEMAIN_PAPAN=[{nama:'Ayah',karakter:0},{nama:'Ibu',karakter:3},{nama:'Dika',karakter:5},{nama:'Sari',karakter:6}];(()=>{const r=window.requestAnimationFrame.bind(window);let Q=[],T=0;window.requestAnimationFrame=f=>window.PALSU?Q.push(f):r(t=>{T=t;window.PALSU?Q.push(f):f(t)});window.maju=n=>{for(let i=0;i<n;i++){PAPAN.henti=i<n-1;T+=40;const q=Q;Q=[];for(const f of q)f(T)}}})()`
const { bacaPapan } = await import('../src/ular-tangga/papan.ts'), kotak = [...bacaPapan(mode, 1).kotak], L = mode === 'gelut' ? 15 : 10, bawah = n => { const b = Math.floor((n - 1) / L); return b ? 2 * L * b + 1 - n : n }
const buka = kotak.find(n => n > 3 * L && n < 6 * L), petak = [buka, 2 * L + 4, 5 * L + 8, 3], s = (p, tidurnya = [], hilang = []) => ({ giliran: 0, terbuka: [], kotakHilang: hilang, istirahat: [], urutan: null, pemain: p.map((petak, i) => ({ petak, kartu: 0, tidur: tidurnya.includes(i), lewat: tidurnya.includes(i) ? 2 : 0, duaDadu: 0 })) })
const kini = { longsor: petak.map(bawah), gempa: [buka - 7, petak[1] + 9, petak[2] - 4, 3 + 6], beliung: [petak[0], petak[1], petak[2] - 17, 3], pandemi: petak }[id], tidurnya = id === 'pandemi' ? [1, 2] : [], kena = kini.map((ke, p) => ({ p, dari: petak[p], ke })).filter(x => x.ke !== x.dari)
try {
  const h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${mode}&papan=1&tetap`, { w: 860, h: 484, hp: false, awal }); await h.sampai('!!window.PAPAN', 60000); await tidur(600)
  await h.js(`window.S_=[];addEventListener('message',e=>{if(e.data?.selesai)S_.push(e.data.selesai)});PAPAN.pasang(${JSON.stringify({ no: 5, s: s(petak), tanya: null, sisa: 1 })});void 0`); await tidur(700); const segi = []
  await h.js(`(async()=>{const i=new Image();i.src='./png/kartu/${id}.webp';await i.decode()})()`)   // jam palsu tidak menunggu jaringan, jadi gambarnya diambil dulu
  await h.js(`PALSU=1;PAPAN.babak(${JSON.stringify({ no: 6, kejadian: [{ j: 'kotak', p: 0, petak: buka }, { j: 'bencana', p: 0, kartu: id, kena, tidur: tidurnya }], s: s(kini, tidurnya, kotak.filter(n => kini.includes(n))), tanya: { jenis: 'giliran', pemain: [0], detik: 15, kartu: [], dadu: 1 } })});void 0`)
  let i = 0; for (; i < 700; i++) { const u = await h.js(`maju(${N});${F ? "document.querySelector('canvas').toDataURL('image/jpeg',.93)" : 'null'}`)   // diambil langsung dari kanvas: jauh lebih cepat daripada potret halaman
    if (F) writeFileSync(`${F}/${String(i).padStart(3, 0)}.jpg`, Buffer.from(u.split(',')[1], 'base64')); else await tidur(25); segi.push(await h.js('PAPAN.info.render.triangles')); if (!(await h.js('PAPAN.sibuk'))) break; if (i > 700 / N * 1.2) break }
  cek(!(await h.js('PAPAN.sibuk')), `${id} ${mode}: selesai dalam ${(i * N * 0.04).toFixed(1)} detik`); const P = await h.js('PAPAN.pemain.map(p=>p.petak)'); cek(JSON.stringify(P) === JSON.stringify(kini), `posisi akhir ${P}`)
  console.log(`      segitiga per gambar: biasa ${Math.min(...segi)}, paling banyak ${Math.max(...segi)}`)
  cek(!h.galat.length && !h.peringatan.some(x => /tidak cocok|gagal/i.test(x)), `tanpa galat ${[...h.galat, ...h.peringatan].slice(0, 3).join(' | ').slice(0, 400)}`)
} catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
