// Memutar permainan acak di papan 3D sungguhan dan mencocokkan posisi bidak dengan aturan. node uji/papan.mjs [detik per papan] [papan, mis. gelut-2]
import { bukaChrome, tidur } from './peramban.mjs'
import { Permainan } from '../src/ular-tangga/aturan.ts'
const BATAS = +(process.argv[2] ?? 40) * 1000, HANYA = process.argv[3], ch = await bukaChrome(), jumlah = {}
const umum = g => { const s = g.s; return { giliran: s.giliran, terbuka: [...s.terbuka], kotakHilang: [...s.kotakHilang], istirahat: s.istirahat.map(x => ({ ...x })), urutan: s.urutan, pemain: s.pemain.map(p => ({ petak: p.petak, kartu: p.kartu.length, tidur: p.tidur > 0, duaDadu: p.duaDadu })) } }
function permainan(mode, papan, n, biji) {
  let r = biji; const acak = () => { r = (r * 1664525 + 1013904223) % 4294967296; return r / 4294967296 }, g = new Permainan({ biji, mode, papan, pemain: n, detik: 15 }), B = []
  for (let no = 1; ; no++) { const t = g.tanya; B.push({ no, kejadian: g.ambil().filter(k => k.untuk === undefined), s: umum(g), tanya: t && structuredClone(t) }); if (!t) return B; const j = {}; for (const p of t.pemain) j[p] = t.jenis === 'cepat' ? { a: 'cepat', dorong: Math.floor(acak() * 101) } : t.jenis === 'misteri' && t.bisa && acak() < 0.6 ? { a: 'pakai' } : g.otomatis(p, acak); g.jawab(j) }
}
const daftar = ['santai', 'gelut'].flatMap(m => [1, 2, 3, 4].map(p => [m, p])).filter(([m, p]) => !HANYA || HANYA === `${m}-${p}`)
async function satu([mode, papan]) {
  const n = 2 + (papan + (mode === 'gelut')) % 4, awal = `window.PEMAIN_PAPAN=${JSON.stringify([0, 1, 2, 3, 4].slice(0, n).map(i => ({ nama: 'P' + i, karakter: (papan * 2 + i) % 10 })))}`, h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${mode}&papan=${papan}`, { w: 480, h: 270, hp: false, awal })
  try {
    await h.sampai('!!window.PAPAN', 80000); h.galat.length = 0
    // tab dianggap tersembunyi: animasi dihitung tanpa digambar, jalur yang sama dengan layar yang tertinggal
    await h.js(`Object.defineProperty(document,'hidden',{get:()=>true});window.requestAnimationFrame=()=>0;window.putar=async B=>{const S=[];for(const b of B){const n=CATAT.length;PAPAN.babak(b);if(['kgb','otak','cepat'].includes(b.tanya?.jenis))PAPAN.buka(b.tanya,3000);const w=performance.now();while(PAPAN.sibuk){if(performance.now()-w>8000)return [...S,'MACET '+JSON.stringify(b.kejadian)];await new Promise(r=>setTimeout(r))}if(CATAT.length>n)S.push(CATAT.slice(n).join(' ')+' <- babak '+b.no+' '+JSON.stringify(b.kejadian))}return S};window.CATAT=[];for(const k of ['warn','error']){const f=console[k];console[k]=(...x)=>{CATAT.push(x.map(y=>y?.stack??y).join(' '));f(...x)}};void 0`)
    const a = Date.now(); let main = 0, babak = 0; const salah = []
    while (Date.now() - a < BATAS && salah.length < 4) { const B = permainan(mode, papan, n, 1000 * papan + main + Math.floor(Date.now() % 1e6)); for (const b of B) for (const k of b.kejadian) { const x = k.j + (k.j === 'pakai' ? ':' + k.kartu : k.j === 'landmark' ? ':' + k.landmark : k.j === 'tahan' ? ':' + k.dengan : ''); jumlah[x] = (jumlah[x] ?? 0) + 1 } salah.push(...await h.js(`putar(${JSON.stringify(B)})`)); babak += B.length; main++; if (salah.at(-1)?.startsWith('MACET')) break }
    console.log(`${salah.length ? 'GAGAL' : 'lolos'} ${mode}-${papan} (${n} pemain): ${main} permainan, ${babak} babak`); for (const x of salah.slice(0, 4)) console.log('   ', x.slice(0, 1100))
  } catch (e) { console.log(`GAGAL ${mode}-${papan}:`, e.message.slice(0, 900), h.galat.slice(0, 3)) } finally { await h.tutup() }
}
try { const Q = [...daftar]; await Promise.all(Array.from({ length: 3 }, async () => { while (Q.length) await satu(Q.shift()) })) } finally { await ch.tutup(); console.log(JSON.stringify(jumlah)) }
