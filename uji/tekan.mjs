// Tekanan tombol tidak hilang walaupun layar digambar ulang di antara jari menekan dan melepas. node uji/tekan.mjs. Server harus menyala.
import { bukaChrome, tidur } from './peramban.mjs'
import { ALAMAT } from './pemain-tiruan.mjs'
const ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
try {
  const L = await ch.perangkat(ALAMAT + '/', { w: 1280, h: 720, hp: false }); await L.sampai('!!window.UJI'); await L.klik('[data-a=buat]'); await L.sampai("UJI.R?.status==='lobi'"); const kode = await L.js('UJI.R.kode')
  const H = await ch.perangkat(`${ALAMAT}/gabung/${kode}`, { w: 390, h: 844 }); await H.sampai('!!window.UJI&&!!document.querySelector("input")'); await H.js("document.querySelector('#nama').value='Ayah';document.querySelector('form .tombol').click()"); await H.sampai('UJI.R?.aku===0')
  const orang = [{ nama: 'Ayah', karakter: 0, sinyal: 3, ada: true }], ubah = n => L.js(`UJI.pesan({...UJI.R,orang:${JSON.stringify(orang)}.map(o=>({...o,nama:'Ayah${n}'}))});void 0`)
  const p = L.klik('[data-v=suara]', 500); await tidur(200); await ubah(1); await tidur(100); await ubah(2); await p; await tidur(150)
  cek(await L.js("!!document.querySelector('.rinci')"), 'layar utama: tombol tetap bekerja walaupun layar berganti saat ditekan'); cek(/Ayah2/.test(await L.js('document.body.innerText')), 'perubahan terakhir tampil setelah dilepas')
  // HP ketua di lobi: ganti mode sambil ada pemain lain yang masuk
  const mode = await H.js("document.querySelector('[data-a=mode]:not([aria-checked=true]):not([aria-pressed=true]):not(.pilih)')?.dataset.v??'gelut'"), q = H.klik(`[data-a=mode][data-v=${mode}]`, 500); await tidur(200); await H.js("UJI.pesan({...UJI.R,orang:[...UJI.R.orang,{nama:'Ibu',karakter:-1,sinyal:3,ada:true}]});void 0"); await q; await tidur(500)
  cek(await H.js('UJI.R.mode') === mode, `HP: mode berganti ke ${mode} walaupun layar berganti saat ditekan`)
  cek(!H.galat.length, 'HP tanpa galat ' + H.galat.slice(0, 2).join(' ; '))
  cek(!L.galat.length, 'tanpa galat ' + L.galat.slice(0, 2).join(' ; '))
} catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
