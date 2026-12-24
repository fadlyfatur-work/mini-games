// Biaya menggambar papan: jumlah gambar, segitiga, dan waktu GPU per bingkai. node uji/laju.mjs [santai|gelut] [lebar] [tinggi]
import { bukaChrome, tidur } from './peramban.mjs'
const [MODE = 'santai', W = 1920, H = 1080] = process.argv.slice(2), ch = await bukaChrome()
try {
  const h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${MODE}&papan=1&ukur=1&tetap=1${process.argv[5] ?? ""}`, { w: +W, h: +H, hp: false, awal: "window.PEMAIN_PAPAN=[0,3,6,5,2].map((k,i)=>({nama:'P'+i,karakter:k}))" }); await h.sampai('!!window.PAPAN', 80000); await tidur(1500)
  console.log(MODE, W + 'x' + H, await h.js("(()=>{const g=document.querySelector('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"))
  console.log('bebas', JSON.stringify(await h.js("new Promise(r=>{const B=[];let l=0;const f=t=>{if(l)B.push(t-l);l=t;if(B.length<150)requestAnimationFrame(f);else{B.sort((a,b)=>a-b);r({fps:Math.round(150000/B.reduce((a,b)=>a+b)),p50:B[75],p95:B[142]})}};requestAnimationFrame(f)})"))); if (await h.js('!!window.UKUR')) console.log(JSON.stringify(await h.js('UKUR()'), null, 1))
} finally { await ch.tutup() }
