// HP memuat semua gambar, peta, dan dadu 3D sejak lobi, lalu layar utama menulis "HP siap". Sesudah itu tidak satu pun aset boleh diambil lagi dari jaringan. node uji/muat.mjs <folder>. Server harus menyala.
import { bukaChrome, tidur } from './peramban.mjs'
import { ALAMAT, buatRuang, hp, kunciBaru, layar, sampai } from './pemain-tiruan.mjs'
const F = process.argv[2]; if (!F) throw new Error('Beri folder untuk gambar layar'); const { kode, kunci } = await buatRuang(), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
const ASET = /ular-tangga\/(png|aset|data|vendor)\/|kocok-dadu/
try {
  const L = await ch.perangkat(`${ALAMAT}/layar/${kode}`, { w: 1920, h: 1080, hp: false, awal: `localStorage.setItem('layar:${kode}','${kunci}')` }); await L.sampai('!!UJI.R')
  const baris = "[...document.querySelectorAll('.siapa')].map(d=>d.innerText.replace(/\\n+/g,':')).join('|')"
  const P = await ch.perangkat(`${ALAMAT}/gabung/${kode}`, { siap: o => o.C('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 2_500_000, uploadThroughput: 200_000 }) }); await P.sampai("!!document.querySelector('#nama')", 20000)
  await P.C('Network.setBlockedURLs', { urls: ['*/png/kartu/payung.webp*'] })   // satu gambar gagal dulu, lalu harus dicoba lagi
  await P.js("document.querySelector('#nama').value='Ayah';document.querySelector('[data-f=nama]').requestSubmit();void 0"); await P.sampai('UJI.R.aku===0'); 
  await L.sampai(`${baris}==='Ayah:HP memuat gambar'`, 8000); cek(true, 'layar utama: HP memuat gambar'); await L.potret(`${F}/lobi-memuat.png`)
  await P.klik('[data-a=tambahBot]'); await L.sampai('UJI.R.orang.length===2', 5000); await tidur(200); cek(/HP Ayah masih memuat gambar\. Kamu tetap bisa mulai\./.test(await P.js('document.body.innerText')) && !await P.js("document.querySelector('[data-a=mulai]').disabled"), 'HP ketua: tetap bisa dipakai dan boleh mulai'); await P.potret(`${F}/hp-memuat.png`)
  const ibu = hp(kode, kunciBaru(), 'Ibu', 300); await ibu.siap; ibu.kirim({ t: 'gabung', nama: 'Ibu' }); await sampai(() => ibu.ruang?.aku >= 0); ibu.kirim({ t: 'siap' }); await L.sampai(`${baris}.includes('Ibu:HP siap')`, 5000); cek(true, `status tiap pemain sendiri-sendiri: ${await L.js(baris)}`)
  await tidur(6000); cek(!(await L.js(baris)).includes('Ayah:HP siap'), 'satu gambar gagal: belum ditulis siap'); await P.C('Network.setBlockedURLs', { urls: [] })
  await L.sampai(`${baris}.includes('Ayah:HP siap')`, 20000); cek(true, 'gambar yang gagal dicoba lagi, lalu HP siap'); await tidur(200); await L.potret(`${F}/lobi-siap.png`); cek(/Semua HP siap/.test(await P.js('document.body.innerText')), 'HP ketua: Semua HP siap'); await P.potret(`${F}/hp-siap.png`)
  await P.js('UJI.putus();void 0'); await tidur(300); await L.sampai(`UJI.R.orang[0].ada&&UJI.R.orang[0].siap`, 15000); cek(true, 'tersambung lagi: siap dikabarkan ulang')
  // mulai dari sini tidak satu pun aset boleh diambil lagi
  const minta = new Map(); P.dengar = m => { if (m.method === 'Network.requestWillBeSent' && ASET.test(m.params.request.url)) minta.set(m.params.requestId, m.params.request.url); if (m.method === 'Network.requestServedFromCache') minta.delete(m.params.requestId) }
  await P.js("fetch('./png/siap/punggung.webp?uji',{cache:'no-store'}).then(r=>r.blob()).then(()=>1)"); await tidur(200); cek(minta.size === 1, 'penghitung permintaan bekerja'); minta.clear()
  const G = await P.js(`(async()=>{const d=await import('/ular-tangga/data.js'),L=[...d.KARTU.flatMap(c=>[d.mukaKartu(c.id),d.mukaKartu(c.id,true),d.gambar(c.id)]),d.gambar('punggung'),...d.LANDMARK.map(l=>'./aset/landmark/'+l[1]+'.webp'),...d.KARAKTER.flatMap((_,c)=>[d.badan(c),d.gambar('wajah-'+c),d.gambar('kecil-'+c)])];const h=await Promise.all(L.map(s=>new Promise(r=>{const i=new Image();i.onload=()=>r(null);i.onerror=()=>r(s);i.src=s})));return [L.length,h.filter(Boolean)]})()`); cek(!G[1].length, `${G[0]} gambar tampil ${G[1].slice(0, 5)}`)
  await L.tutup(); const T = layar(kode, kunci, 200); await T.siap; await P.klik('[data-a=mulai]'); await P.sampai("UJI.R.status==='karakter'"); await tidur(300); ibu.kirim({ t: 'karakter', n: 5 }); await P.klik('[data-a=lihat][data-v="2"]'); await tidur(200); await P.klik('[data-a=karakter]'); await P.sampai("UJI.R.status==='main'", 30000)
  // giliran pertama acak: dadu dan peta ditunggu dalam urutan mana pun
  let dadu = false, peta = false; for (const a = Date.now(); Date.now() - a < 40000 && !(dadu && peta); await tidur(150)) { if (!dadu && await P.js('!!UJI.D.K&&!UJI.D.gagal3d')) { dadu = true; await tidur(400); await P.potret(`${F}/dadu.png`) } if (dadu) await P.klik('#kocok', 300); if (!peta && await P.js("!!document.querySelector('canvas.peta')&&!!UJI.peta.data")) { peta = true; await tidur(200); await P.potret(`${F}/peta.png`) } }
  cek(dadu, 'dadu 3D tampil'); cek(peta, 'peta tampil'); cek(!minta.size, `tidak ada aset yang diambil lagi dari jaringan (${minta.size}) ${[...minta.values()].slice(0, 5).join(' ')}`)
  cek(!P.galat.filter(t => !/favicon/.test(t)).length, `tanpa galat ${P.galat.slice(0, 3).join(' ; ')}`); ibu.putus(); T.putus()
} catch (e) { salah.push(e.message); console.log('GAGAL', e) } finally { await ch.tutup() }
process.exit(salah.length ? 1 : 0)
