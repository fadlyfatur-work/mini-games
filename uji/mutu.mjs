// Papan GLB harus terlihat sama dengan papan asli dari bengkel. Potret dari kamera yang sama; `python uji/mutu.py <folder>` membandingkannya.
// node uji/mutu.mjs <folder> [santai-1 ...]
import { writeFileSync } from 'node:fs'
import { bukaChrome } from './peramban.mjs'
const [F = '.', ...L] = process.argv.slice(2), Q = L.length ? L : ['santai-1', 'gelut-1'], ch = await bukaChrome()
const SUDUT = [[0, 0, 24, 40], [-3, 3, 9, 40], [3, 3, 9, 40], [-3, -3, 9, 40], [3, -3, 9, 40], [0, 0, 9, 40], [-6, 6, 9, 40], [7, -2, 9, 40]]   // sasaran x z, jarak, sudut pandang: seluruh papan lalu sedekat kamera permainan
try { await Promise.all(Q.flatMap(n => ['bengkel', 'papan'].map(async a => {
  const [m, p] = n.split('-'), h = await ch.perangkat(`http://localhost:8787/ular-tangga/${a}.html?mode=${m}&papan=${p}&periksa=1`, { w: 1600, h: 900, hp: false }); await h.sampai('!!window.ADEGAN3D', 80000)
  for (const [i, [x, z, d, f]] of SUDUT.entries()) { const u = await h.js(`(()=>{const {scene,cam,R3,HIGH_DIR}=ADEGAN3D;R3.setSize(1600,900);cam.aspect=16/9;cam.fov=${f};cam.up.set(0,1,0);cam.position.set(${x},0,${z}).addScaledVector(HIGH_DIR,${d});cam.lookAt(${x},0,${z});cam.updateProjectionMatrix();R3.render(scene,cam);return R3.domElement.toDataURL('image/png')})()`); writeFileSync(`${F}/q-${n}-${i}-${a}.png`, Buffer.from(u.split(',')[1], 'base64')) }
  if (h.galat.length) console.log(n, a, h.galat.slice(0, 3)); await h.tutup()
}))) } finally { await ch.tutup() }
