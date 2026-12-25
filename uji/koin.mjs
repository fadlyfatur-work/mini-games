// Koin gelut melayang pelan: garis tepinya ikut, tidak turun di bawah tempat asal, dan diam bila gerakan dikurangi. node uji/koin.mjs <folder>
import { bukaChrome, tidur } from './peramban.mjs'
const F = process.argv[2], ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
const awal = `window.PEMAIN_PAPAN=[{nama:'Ayah',karakter:0},{nama:'Ibu',karakter:3}];(()=>{const r=window.requestAnimationFrame.bind(window);let Q=[],T=0;window.requestAnimationFrame=f=>window.PALSU?Q.push(f):r(t=>{T=t;window.PALSU?Q.push(f):f(t)});window.maju=n=>{for(let i=0;i<n;i++){T+=40;const q=Q;Q=[];for(const f of q)f(T)}}})()`
const buka = async tenang => { const h = await ch.perangkat('http://localhost:8787/ular-tangga/papan.html?mode=gelut&papan=1&tetap', { w: 1000, h: 562, hp: false, awal, siap: o => tenang && o.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }) }); await h.sampai('!!window.PAPAN', 60000)
  await h.js(`(()=>{const R=PAPAN.R3,f=R.render.bind(R);R.render=(s,c)=>{window.SC??=s;f(s,c)};PAPAN.babak(${JSON.stringify({ no: 1, kejadian: [], s: { giliran: 0, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: [22, 3].map(petak => ({ petak, kartu: 0, tidur: false, duaDadu: 0 })) }, tanya: { jenis: 'giliran', pemain: [0], detik: 15, kartu: [], dadu: 1 } })})})()`); await tidur(2500)
  // tinggi tiap bagian koin di dunia: badan koin dan garis tepinya harus selalu bergeser sama jauh
  await h.js(`PALSU=1;const K={};SC.traverse(o=>{const k=o.userData.koin;if(k)(K[k[0]]??=[]).push(o)});window.tinggi=()=>Object.values(K).map(L=>L.map(m=>{m.updateWorldMatrix(true,false);m.geometry.boundingSphere??m.geometry.computeBoundingSphere();return m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld).y}));void 0`); await tidur(150); return h }
try {
  const [h, d] = await Promise.all([buka(false), buka(true)]), H = [], D = [await d.js('tinggi()')]
  for (let i = 0; i < 46; i++) { await h.js('maju(2)'); H.push(await h.js('tinggi()')); if (F) await h.potret(`${F}/${String(i).padStart(3, 0)}.png`) }
  await d.js('maju(40)'); D.push(await d.js('tinggi()'))
  const n = H[0].length, rentang = Array.from({ length: n }, (_, k) => H.map(x => x[k][0])).map(l => [Math.min(...l), Math.max(...l)]); let geser = 0, turun = 0, cepat = 0
  for (const [i, x] of H.entries()) for (let k = 0; k < n; k++) { const naik = x[k].map((y, m) => y - D[0][k][m]); geser = Math.max(geser, Math.max(...naik) - Math.min(...naik)); turun = Math.min(turun, ...naik); if (i) cepat = Math.max(cepat, Math.abs(x[k][0] - H[i - 1][k][0]) / 0.08) }
  cek(n > 20 && rentang.every(([a, b]) => b - a > 0.13 && b - a < 0.15), `${n} koin naik turun ${(rentang[0][1] - rentang[0][0]).toFixed(3)} petak, paling cepat ${cepat.toFixed(2)} petak per detik`)
  cek(geser < 1e-3, `garis tepi menempel pada koin (selisih ${geser.toFixed(5)})`); cek(turun > -1e-3, 'koin tidak turun di bawah tempat asalnya'); cek(new Set(H[10].map((x, k) => (x[0] - D[0][k][0]).toFixed(2))).size > 5, 'koin tidak bergerak serempak'); cek(JSON.stringify(D[0]) === JSON.stringify(D[1]), 'diam bila perangkat meminta gerakan dikurangi'); cek(!h.galat.length && !d.galat.length, `tanpa galat ${h.galat[0] ?? ''}`)
} catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
