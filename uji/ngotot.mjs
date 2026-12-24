// Ekspresi duel semua karakter, satu gambar per saat. node uji/ngotot.mjs <folder> [banyak gambar]. Perlu `npm run dev`.
import { writeFileSync } from 'node:fs'
import { bukaChrome } from './peramban.mjs'
const [F, N = 3] = process.argv.slice(2), ch = await bukaChrome()
try {
  const h = await ch.perangkat('http://localhost:8787/ular-tangga/papan.html?mode=santai&papan=1&periksa=1', { w: 800, h: 600, hp: false }); await h.sampai('!!window.ADEGAN3D', 80000)
  await h.js(`(async()=>{const THREE=await import('three'),{Aktor}=await import('./gerak.js');const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(1500,760);R.outputColorSpace=THREE.SRGBColorSpace;const s=new THREE.Scene();s.background=new THREE.Color('#CFE0D2');s.add(new THREE.HemisphereLight('#fff','#b9a58a',2.4));const m=new THREE.DirectionalLight('#fff',2);m.position.set(2,4,5);s.add(m);const c=new THREE.PerspectiveCamera(24,1500/760,.1,60);c.position.set(0,2.6,11.8);c.lookAt(0,.45,0);const A=Array.from({length:9},(_,i)=>{const a=new Aktor(i,{wajahKali:1});a.root.position.set((i%5-(i<5?2:1.5))*1.75,i<5?0.35:-1.5,i<5?-.4:.5);a.root.rotation.y=i%2?-.42:.42;s.add(a.root);a.main('ngotot');return a});window.POTRET=dt=>{for(let t=0;t<dt-1e-6;t+=.02)A.forEach(a=>a.maju(.02));R.render(s,c);return R.domElement.toDataURL('image/jpeg',.93)}})()`)
  for (let i = 0; i < N; i++) writeFileSync(`${F}/n-${String(i).padStart(3, '0')}.jpg`, Buffer.from((await h.js(`POTRET(${i ? (N > 5 ? 0.08 : 0.24) : 0.5})`)).split(',')[1], 'base64'))
  console.log(h.galat.slice(0, 3), h.peringatan.slice(0, 3))
} finally { await ch.tutup() }
