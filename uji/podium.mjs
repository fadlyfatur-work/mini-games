// Podium akhir: medali dan nama tidak tertutup bidak lain, medali, atau tombol. node uji/podium.mjs <folder> [lebar x tinggi,...] [jumlah pemain,...]. Server harus menyala.
import { bukaChrome, tidur } from './peramban.mjs'
const [F = '.', pilih = '1920x1080,1024x768,1080x1920,768x1024', jumlah = '5,4,3'] = process.argv.slice(2), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
// kasus terberat: setiap pemain mendapat tiga medali
const M = [['misteri', 'serang', 'menang'], ['ular', 'diserang', 'poin'], ['tangga', 'landmark', 'misteri'], ['serang', 'ular', 'poin'], ['menang', 'tangga', 'diserang']], NAMA = ['Ayah', 'Ibu Sariwulan', 'Dika', 'Sari', 'Budi'], KAR = [0, 3, 5, 6, 2]
const ruang = (R, n, status) => ({ ...R, status, mode: 'santai', papan: 1, lama: 754000, jeda: false, hitung: 0, orang: NAMA.slice(0, n).map((nama, i) => ({ nama, karakter: KAR[i], sinyal: 3, ada: true, keluar: false })) })
const akhir = n => ({ giliran: 0, terbuka: [], kotakHilang: [], istirahat: [], urutan: [0, 1, 2, 3, 4].slice(0, n), medali: M.slice(0, n), stat: M.slice(0, n).map(() => Object.fromEntries(['ular', 'tangga', 'landmark', 'serang', 'diserang', 'misteri', 'menang', 'poin', 'kocok', 'enam', 'giliran', 'terlewat', 'duel', 'kartu', 'tangkis'].map(k => [k, 4]))), pemain: [100, 88, 71, 52, 34].slice(0, n).map(petak => ({ petak, kartu: 0, tidur: false, lewat: 0, duaDadu: 0 })) })
// kotak tiap bidak dihitung dari titik-titik modelnya, jadi topi dan bawaan yang lebar ikut terhitung
const UKUR = `(()=>{const f=document.querySelector('iframe'),P=UJI.papan().pemain,k=v=>{const r=v.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]},O=[...document.querySelectorAll('.orang')].map(e=>({n:+e.dataset.n,k:k(e)}));return {orang:O,balok:[...document.querySelectorAll('.balok')].map(e=>({n:+e.previousElementSibling.dataset.n,k:k(e),teks:[...e.children].map(k)})),medali:[...document.querySelectorAll('.medali')].map(e=>({n:G_N(e),k:k(e)})),tombol:[...document.querySelectorAll('.lagi-tv button,.lagi-tv p')].map(k),judul:[...document.querySelectorAll('.judul-juara h1,.judul-juara p')].map(e=>{const r=document.createRange();r.selectNodeContents(e);return k(r)}),alat:[...document.querySelectorAll('.alat button')].filter(e=>e.offsetWidth).map(k),lebar:innerWidth,tinggi:innerHeight}})()`.replace('G_N(e)', "+e.closest('.podium>div,.sisa-tv>div').querySelector('.orang').dataset.n")
const timpa = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2
const satu = async (ch, ukuran) => { const [w, h] = ukuran.split('x').map(Number); try {
  const p = await ch.perangkat('http://localhost:8787/', { w, h, hp: false, awal: "const W=window.WebSocket;window.WebSocket=class extends W{send(x){if(!window.BEKU||x==='ping')super.send(x)}set onmessage(f){super.onmessage=e=>{if(!window.BEKU||e.data==='pong')f(e)}}};" }), P = m => p.js(`UJI.pesan(${JSON.stringify(m)});void 0`)
  await p.sampai('!!window.UJI'); await p.js("document.querySelector('[data-a=buat]').click()"); await p.sampai("UJI.R?.status==='lobi'"); await p.js('BEKU=1'); const R = await p.js('UJI.R')
  for (const n of jumlah.split(',').map(Number)) {
    await P(R); await tidur(200); await P(ruang(R, n, 'main')); const s = akhir(n), no = 90 + 2 * n
    if (n === 4) { await P({ t: 'papan', no, s: { ...s, urutan: null, pemain: s.pemain.map((p, i) => i ? p : { ...p, petak: 98 }) }, tanya: { jenis: 'giliran', pemain: [0], detik: 20, kartu: [], dadu: 1 }, sisa: 9000, sudah: [] }); await p.sampai('UJI.G.buka>0', 60000); await P({ t: 'babak', no: no + 1, s, tanya: null, kejadian: [{ j: 'jalan', p: 0, dari: 98, langkah: 2, ke: 100 }, { j: 'selesai', urutan: s.urutan }] }) }   // sampai finis di layar ini
    else await P({ t: 'papan', no, s, tanya: null, sisa: 1, sudah: [] })   // layar dimuat ulang setelah permainan selesai
    await P(ruang(R, n, 'selesai')); await p.sampai('UJI.G.podium', 60000); await tidur(700)
    const u = await p.js(UKUR), X = [], nama = `${ukuran} ${n} pemain`; await p.potret(`${F}/podium-${ukuran}-${n}.png`)
    for (const m of u.medali) { for (const o of u.orang) if (o.n > 2 && o.n !== m.n && timpa(m.k, o.k)) X.push(`medali ${m.n + 1} di belakang peringkat ${o.n + 1}`); for (const t of u.tombol) if (timpa(m.k, t)) X.push(`medali ${m.n + 1} kena tombol`); for (const x of u.medali) if (x.n > m.n && timpa(m.k, x.k)) X.push(`medali ${m.n + 1} dan ${x.n + 1}`); if (m.k[3] > u.tinggi || m.k[0] < 0 || m.k[2] > u.lebar) X.push(`medali ${m.n + 1} keluar layar`) }
    for (const b of u.balok) for (const t of b.teks) { for (const o of u.orang) if (o.n > 2 && timpa(t, o.k)) X.push(`tulisan ${b.n + 1} di belakang peringkat ${o.n + 1}`); for (const m of u.medali) if (timpa(t, m.k)) X.push(`tulisan ${b.n + 1} kena medali`) }
    for (const j of u.judul) { for (const o of u.orang) if (timpa(j, o.k)) X.push(`judul kena peringkat ${o.n + 1}`); for (const a of u.alat) if (timpa(j, a)) X.push('judul kena tombol pojok') }
    for (const b of u.balok) for (const t of u.tombol) if (timpa(b.k, t)) X.push(`balok ${b.n + 1} kena tombol`)
    for (const o of u.orang) for (const t of u.tombol) if (timpa(o.k, t)) X.push(`peringkat ${o.n + 1} kena tombol`)
    cek(!X.length, `${nama} ${[...new Set(X)].join('; ')}`)
  }
  cek(!p.galat.length, `${ukuran} tanpa galat ${p.galat.slice(0, 2)}`)
} catch (e) { cek(false, `${ukuran} ${e.message}`) } }
const L = pilih.split(','); for (let i = 0; i < L.length; i += 2) { const ch = await bukaChrome(); await Promise.all(L.slice(i, i + 2).map(u => satu(ch, u))); await ch.tutup() }   // dua papan 3D per Chrome, supaya kartu grafis tidak kehabisan memori
process.exit(salah.length ? 1 : 0)
