// Kartu tanpa efek di papan: pesannya muncul sesudah kartu dipakai, dan animasinya selesai. node uji/percuma.mjs [gelut|santai]
import { bukaChrome, tidur } from './peramban.mjs'
const [mode = 'gelut'] = process.argv.slice(2), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
const s = { giliran: 0, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: [44, 1, 23].map(petak => ({ petak, kartu: 0, tidur: 0, duaDadu: 0 })) }, tanya = { jenis: 'giliran', pemain: [0], detik: 20, kartu: [], dadu: 1 }
const KASUS = { intip: [{ sebab: 'kosong' }], pulang: [{ sebab: 'awal', q: 1 }], pintas: [{ sebab: 'tangga' }], kerbau: [{ sebab: 'jalur' }] }
try {
  const h = await ch.perangkat('http://localhost:8787/ular-tangga/png/siap/intip.webp', { w: 860, h: 484, hp: false, awal: "window.PEMAIN_PAPAN=[{nama:'Ayah',karakter:0},{nama:'Ibu',karakter:3},{nama:'Dika',karakter:5}]" }); await h.js(`window.TEKS=[];addEventListener('message',e=>{const t=e.data?.papan?.teks;if(t)TEKS.push(t.join(' | '))});const f=document.createElement('iframe');f.src='/ular-tangga/papan.html?mode=${mode}&papan=1&tetap';f.style='position:fixed;inset:0;width:100%;height:100%;border:0';document.body.append(f);window.F=f;void 0`)   // papan hanya mengirim teks ke halaman induknya
  await h.sampai('!!F.contentWindow.PAPAN', 60000); await tidur(600)
  await h.js(`F.contentWindow.PAPAN.pasang(${JSON.stringify({ no: 1, s, tanya: null, sisa: 1 })});void 0`); await tidur(500); let no = 2
  for (const [kartu, [x]] of Object.entries(KASUS)) {
    const kejadian = [{ j: 'pakai', p: 0, kartu, langsung: false, ...(x.q ? { q: x.q } : {}) }, ...(kartu === 'kerbau' ? [{ j: 'kerbau', p: 0, dari: 44, jarak: 30, kena: [] }] : []), { j: 'percuma', p: 0, kartu, ...x }]
    await h.js(`TEKS=[];F.contentWindow.PAPAN.babak(${JSON.stringify({ no: no++, kejadian, s, tanya })});void 0`); await tidur(300); const a = Date.now(); while (Date.now() - a < 25000 && await h.js('F.contentWindow.PAPAN.sibuk')) await tidur(100)
    const T = await h.js('TEKS'), i = T.findIndex(t => /memakai/.test(t)), k = T.findIndex(t => /tidak berefek|tidak mengenai/.test(t)); cek(!(await h.js('F.contentWindow.PAPAN.sibuk')) && i >= 0 && k > i, `${kartu}: ${T.join('  >  ')}`)
  }
  cek(!h.galat.some(x => !/favicon/.test(x)) && !h.peringatan.some(x => /gagal/i.test(x)), `tanpa galat ${[...h.galat, ...h.peringatan].filter(x => !/favicon/.test(x)).slice(0, 3).join(' | ').slice(0, 300)}`)
} catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
