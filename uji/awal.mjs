// Dari menu sampai giliran pertama lewat klik sungguhan. node uji/awal.mjs <folder potret> [santai|gelut] [jumlah pemain]
import { bukaChrome, tidur } from './peramban.mjs'
const [F = '.', MODE = 'santai', N = 3] = process.argv.slice(2), U = 'http://localhost:8787', ch = await bukaChrome(), semua = []
try {
  const L = await ch.perangkat(U + '/', { w: 1920, h: 1080, hp: false }); semua.push(L); await L.sampai("document.querySelector('[data-a=buat]')"); await tidur(700); await L.potret(F + '/tv-menu.png')
  await L.klik('[data-a=buat]'); await L.sampai("document.querySelector('.kode')"); const kode = await L.js("document.querySelector('.kode').textContent"); console.log('ruang', kode)
  const H = []; for (let i = 0; i < +N; i++) { const h = await ch.perangkat(`${U}/gabung/${kode}`, { w: [390, 360, 320, 412, 390][i], h: [844, 640, 568, 915, 664][i], skala: 2 }); H.push(h); semua.push(h); await h.sampai("document.querySelector('#nama')"); if (!i) await h.potret(F + '/hp-gabung.png'); await h.klik('#nama'); await h.ketik(['Ayah', 'Ibu', 'Dina', 'Raka', 'Sari'][i]); await h.klik('form .tombol'); await h.sampai('UJI.R?.aku===' + i) }
  await H[0].klik(`[data-v=${MODE}]`); await L.sampai(`UJI.R.mode==='${MODE}'`); await tidur(500); await H[0].potret(F + '/hp-lobi.png'); await H[1].potret(F + '/hp-tunggu.png'); await L.potret(F + '/tv-lobi.png')
  await H[0].klik('[data-a=mulai]'); await L.sampai("UJI.R.status==='karakter'"); await H[1].klik('[data-v="3"]'); await tidur(120); await H[1].klik('[data-a=karakter]'); await tidur(500); await H[0].potret(F + '/hp-karakter.png'); await H[1].potret(F + '/hp-karakter-2.png'); await L.potret(F + '/tv-karakter.png')
  for (const i of H.keys()) if (i !== 1) { await H[i].klik(`[data-v="${[0, 3, 6, 5, 2][i]}"]`); await tidur(120); await H[i].klik('[data-a=karakter]') }
  const a = Date.now(); await L.sampai("UJI.R.status==='main'"); await tidur(1500); await L.potret(F + '/tv-muat.png'); await H[2 % N].potret(F + '/hp-muat.png')
  await L.sampai('!!UJI.papan()', 90000); console.log('papan siap', Date.now() - a, 'ms'); await H[0].sampai('!!UJI.K?.sampai', 60000); console.log('giliran pertama', Date.now() - a, 'ms'); await tidur(700); await L.potret(F + '/tv-giliran.png'); await H[0].potret(F + '/hp-dadu.png'); await H[1].potret(F + '/hp-antre.png')
  await H[0].klik('#kocok', 900); await tidur(1300); await H[0].potret(F + '/hp-dadu-hasil.png'); await L.potret(F + '/tv-dadu.png')
} finally { for (const [i, x] of semua.entries()) { const g = [...x.galat, ...x.peringatan]; if (g.length) console.log('perangkat', i, [...new Set(g)].slice(0, 8)) } await ch.tutup() }
