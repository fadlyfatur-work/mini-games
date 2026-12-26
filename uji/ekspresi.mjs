// Animasi dan bunyi: ekspresi ngotot selama duel, tidak ada sedih sebelum ular atau tangga, drum roll, swoosh tangga, dan saat menang.
// node uji/ekspresi.mjs <duel|serangan|finis|menang|tangga|toba|komodo> [folder gambar] [langkah bingkai]. Server harus menyala.
import { writeFileSync } from 'node:fs'
import { bukaChrome, tidur } from './peramban.mjs'
const [id, F, langkah = '2'] = process.argv.slice(2), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }, N = +langkah
const awal = `window.BUNYI=[];window.KABAR=[];window.parent={postMessage:({papan:m})=>{if(m?.bunyi)BUNYI.push(m.bunyi);if(m?.sorot!==undefined)BUNYI.push('sorot'+m.sorot);if(m?.menang)KABAR.push(1)}};window.PEMAIN_PAPAN=[{nama:'Ayah',karakter:0},{nama:'Ibu',karakter:3},{nama:'Dika',karakter:5}];(()=>{const r=window.requestAnimationFrame.bind(window);let Q=[],T=0;window.requestAnimationFrame=f=>window.PALSU?Q.push(f):r(t=>{T=t;window.PALSU?Q.push(f):f(t)});window.maju=n=>{for(let i=0;i<n;i++){PAPAN.henti=i<n-1;T+=40;const q=Q;Q=[];for(const f of q)f(T);window.CATAT?.()}}})()`
const s = (p, l = {}) => ({ giliran: 0, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: p.map(petak => ({ petak, kartu: 0, tidur: false, lewat: 0, duaDadu: 0 })), ...l }), giliran = { jenis: 'giliran', pemain: [1], detik: 15, kartu: [], dadu: 1 }, kgb = r => ({ jenis: 'kgb', pemain: [0, 1], detik: 7, ronde: r, dari: 3 })
// tiap babak: [kejadian, posisi akhir, pertanyaan, pilihan HP]
const ADEGAN = {
  duel: { papan: 'gelut-1', petak: [40, 45, 12], babak: [
    [[{ j: 'jalan', p: 0, dari: 40, langkah: 5, ke: 45 }, { j: 'duel', p: 0, q: 1, jenis: 'kgb', petak: 45 }], [45, 45, 12], kgb(1)],
    [[{ j: 'rondeKgb', pilihan: ['batu', 'gunting'], menang: 0, nilai: [1, 0], ronde: 1 }], [45, 45, 12], kgb(2)],
    [[{ j: 'rondeKgb', pilihan: ['kertas', 'batu'], menang: 0, nilai: [2, 0], ronde: 2 }, { j: 'duelSelesai', p: 0, q: 1, menang: 0, mundur: [{ p: 1, dari: 45, ke: 42 }] }, { j: 'ular', p: 1, dari: 42, ke: 18 }], [45, 18, 12], giliran, { terbuka: [42] }]] },
  serangan: { papan: 'santai-1', petak: [15, 39, 5], babak: [
    [[{ j: 'pakai', p: 0, kartu: 'tersandung', langsung: false, q: 1 }, { j: 'tersandung', p: 1, dari: 39, ke: 34 }, { j: 'ular', p: 1, dari: 34, ke: 13 }], [15, 13, 5], giliran],
    [[{ j: 'pakai', p: 0, kartu: 'tersandung', langsung: false, q: 1 }, { j: 'tersandung', p: 1, dari: 13, ke: 7 }, { j: 'tangga', p: 1, dari: 7, ke: 35 }], [15, 35, 5], giliran]] },
  finis: { papan: 'santai-1', petak: [98, 32, 8], babak: [[[{ j: 'jalan', p: 0, dari: 98, langkah: 5, ke: 97 }, { j: 'ular', p: 0, dari: 97, ke: 77 }], [77, 32, 8], giliran], [[{ j: 'pakai', p: 1, kartu: 'tersandung', langsung: false, q: 0 }, { j: 'tersandung', p: 0, dari: 77, ke: 76 }, { j: 'tangga', p: 0, dari: 76, ke: 98 }], [98, 32, 8], giliran]] },
  // terlempar tanpa naik tangga dan tanpa Kartu Misteri: kalah duel di gelut, tertabrak ombak, dan mangsa komodo
  tangga: { papan: 'gelut-3', petak: [30, 34, 5], babak: [
    [[{ j: 'jalan', p: 0, dari: 30, langkah: 4, ke: 34 }, { j: 'duel', p: 0, q: 1, jenis: 'kgb', petak: 34 }], [34, 34, 5], kgb(1)],
    [[{ j: 'rondeKgb', pilihan: ['gunting', 'batu'], menang: 1, nilai: [0, 2], ronde: 2 }, { j: 'duelSelesai', p: 0, q: 1, menang: 1, mundur: [{ p: 0, dari: 34, ke: 31 }] }], [31, 34, 5], giliran]] },
  toba: { papan: 'gelut-3', petak: [12, 24, 20], babak: [[[{ j: 'jalan', p: 0, dari: 12, langkah: 3, ke: 15 }, { j: 'landmark', p: 0, landmark: 0 }, { j: 'ombak', p: 0, dari: 15, ke: 25, kena: [{ p: 2, dari: 20, ke: 19 }, { p: 1, dari: 24, ke: 23 }] }, { j: 'ular', p: 2, dari: 19, ke: 10 }], [25, 23, 10], giliran, { terbuka: [19], istirahat: [{ landmark: 0, p: 0 }] }]] },
  komodo: { papan: 'gelut-3', petak: [122, 128, 10], babak: [[[{ j: 'jalan', p: 0, dari: 122, langkah: 4, ke: 126 }, { j: 'landmark', p: 0, landmark: 8 }, { j: 'komodo', p: 0, q: 1, dari: 128, ke: 125 }, { j: 'jalan', p: 0, dari: 126, langkah: 3, ke: 129 }], [129, 125, 10], giliran, { kotakHilang: [125], istirahat: [{ landmark: 8, p: 0 }] }]] },
  menang: { papan: 'santai-1', petak: [98, 32, 8], babak: [[[{ j: 'jalan', p: 0, dari: 98, langkah: 2, ke: 100 }, { j: 'selesai', urutan: [0, 1, 2] }], [100, 32, 8], null, { urutan: [0, 1, 2] }]] },
}[id]
try {
  const [mode, papan] = ADEGAN.papan.split('-'), h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${mode}&papan=${papan}&tetap`, { w: 860, h: 484, hp: false, awal }); await h.sampai('!!window.PAPAN', 60000); await tidur(500)
  await h.js(`BUNYI.length=0;PAPAN.pasang(${JSON.stringify({ no: 1000, s: s(ADEGAN.petak), tanya: null, sisa: 1 })});(async()=>{for(const n of ['tersandung']){const i=new Image();i.src='./png/kartu/'+n+'.webp';await i.decode()}})()`); await tidur(700)
  await h.js(`window.RIWAYAT=PAPAN.pemain.map(()=>[]);PAPAN.pemain.forEach((p,i)=>{const m=p.a.main.bind(p.a);p.a.main=(n,o)=>{RIWAYAT[i].push(n);return m(n,o)}});PALSU=1;void 0`)
  let i = 0, no = 1000; const nama = []; const bingkai = async () => { const u = await h.js(`maju(${N});${F ? "document.querySelector('canvas').toDataURL('image/jpeg',.93)" : 'null'}`); if (F) writeFileSync(`${F}/${String(i).padStart(3, 0)}.jpg`, Buffer.from(u.split(',')[1], 'base64')); else await tidur(4); i++ }
  for (const [kejadian, petak, tanya, lagi] of ADEGAN.babak) {
    no++; await h.js(`PAPAN.babak(${JSON.stringify({ no, kejadian, s: s(petak, lagi), tanya })});void 0`); do await bingkai(); while (await h.js('PAPAN.sibuk') && i < 900)
    if (tanya?.jenis === 'kgb') { await h.js(`PAPAN.buka(${JSON.stringify(tanya)},7000);void 0`); for (let k = 0; k < 70 / N; k++) { if (k === Math.round(30 / N)) await h.js('PAPAN.sudah(0)'); if (k === Math.round(52 / N)) await h.js('PAPAN.sudah(1)'); await bingkai(); nama.push(...await h.js('[PAPAN.pemain[0].a.nama,PAPAN.pemain[1].a.nama]')) } }
  }
  const R = await h.js('RIWAYAT'), B = (await h.js('BUNYI')).join(' '); console.log(`      ${i} gambar, ${(i * N * 0.04).toFixed(1)} detik\n      Ayah: ${R[0].join(' ')}\n      Ibu: ${R[1].join(' ')}\n      bunyi: ${B}`)
  if (id === 'duel') { cek(nama.length > 20 && nama.every(n => n === 'ngotot' || n === 'senang') && nama.filter(n => n === 'ngotot').length > nama.length * 0.8, 'kedua pemain ngotot selama duel'); cek(R[1].indexOf('sedih') > R[1].lastIndexOf('takut'), 'yang kalah langsung dimakan ular, tanpa sedih'); cek(/gulung sorot1 fanfare.*kalah.*telan/.test(B), 'drum roll, hasil dikabarkan ke HP bersama fanfare, bunyi kalah, lalu ular') }
  if (id === 'serangan') { cek(R[1].filter(n => n === 'sedih').length <= 1, 'tersandung ke ular lalu ke tangga tanpa sedih'); cek(/ayun/.test(B), 'swoosh saat naik tangga') }
  if (id === 'finis') { cek(!R[0].slice(0, R[0].indexOf('takut', R[0].indexOf('takut') + 1)).includes('sedih'), 'terpental dari finis langsung ke ular'); cek(/pegas.*telan.*ayun/.test(B), 'pegas, ular, lalu swoosh tangga') }
  if (id === 'menang') { cek((await h.js('KABAR')).length === 1, 'kabar menang dikirim ke halaman induk'); cek(/tepuk/.test(B), 'tepuk tangan berbunyi') }
  if (['tangga', 'toba', 'komodo'].includes(id)) { cek(!/ayun/.test(B), 'tidak ada yang naik tangga'); cek(R[id === 'tangga' ? 0 : 1].includes('sedih'), 'yang terlempar sedih di petaknya') }
  if (id === 'toba') cek(R[2].filter(n => n === 'sedih').length === 1 && R[2].indexOf('sedih') > R[2].lastIndexOf('takut') && /telan/.test(B), `yang terlempar ke ular langsung dimakan ular: ${R[2].join(' ')}`)
  const P = await h.js('PAPAN.pemain.map(p=>p.petak)'); cek(JSON.stringify(P) === JSON.stringify(ADEGAN.babak.at(-1)[1]), `posisi akhir ${P}`)
  cek(!h.galat.length && !h.peringatan.some(x => /tidak cocok|gagal/i.test(x)), `tanpa galat ${[...h.galat, ...h.peringatan].slice(0, 3).join(' | ').slice(0, 400)}`)
} catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
