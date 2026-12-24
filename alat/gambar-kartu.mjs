// Merender gambar kartu dari model 3D ke publik/ular-tangga/png/siap/<id>.png, lalu jalankan alat/ke-webp.py. Server harus menyala.
// node alat/gambar-kartu.mjs longsor gempa beliung pandemi [--ke folder]. badan-0 sampai badan-8 merender karakter, dua kali lebih besar karena di HP tampil besar
import { writeFileSync } from 'node:fs'
import { bukaChrome } from '../uji/peramban.mjs'
const a = process.argv.slice(2), i = a.indexOf('--ke'), ke = i < 0 ? 'publik/ular-tangga/png/siap' : a.splice(i, 2)[1], ch = await bukaChrome()
try {
  const h = await ch.perangkat('http://localhost:8787/ular-tangga/bengkel.html', { w: 800, h: 600, hp: false }); await h.sampai("document.readyState==='complete'")
  for (const id of a) { const u = await h.js(`import('/ular-tangga/kartu.js').then(m=>${id.startsWith('badan-') ? `m.render(m.charGroup(${id.slice(6)}),[.12,.12,1],.86,null,[1048,944])` : `m.render(m.BUILD['${id}'],m.ARAH['${id}'])`})`); writeFileSync(`${ke}/${id}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(id) }
} finally { await ch.tutup() }
