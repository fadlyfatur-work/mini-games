// TV dimuat ulang di tengah ronde: yang digambar harus sama dengan potret server, tanpa galat konsol.
// Perlu server yang sedang berjalan: ALAMAT=http://localhost:8792 node uji/petasan-gambar-peramban.mjs [folderGambar]
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai, tunggu } from './pemain-tiruan.mjs'
import { bukaChrome } from './peramban.mjs'

const folder = process.argv[2]
const chrome = await bukaChrome(), buka = []
try {
  const tv = await chrome.perangkat(`${ALAMAT}/perang-petasan/?ukur`, { w: 1280, h: 720, hp: false })
  await tv.sampai("document.querySelector('#kode').textContent.length === 4", 20000)
  const kode = await tv.js("document.querySelector('#kode').textContent"), kunci = await tv.js(`localStorage.getItem('petasan:${kode}')`)
  const sambung = (jenis, k) => { const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=${jenis}&kunci=${k}`); const o = { ws, S: null, ruang: null, kirim: m => ws.send(JSON.stringify(m)) }; ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'keadaan') o.S = m.S; if (m.t === 'ruang') o.ruang = m }; o.siap = new Promise(r => { ws.onopen = r }); o.denyut = setInterval(() => ws.readyState === 1 && ws.send('ping'), 3000); buka.push(o); return o }
  const layar = sambung('layar', kunci), hp = sambung('hp', kunciBaru())
  await layar.siap; await hp.siap; hp.kirim({ t: 'gabung', nama: 'Ayah' }); await sampai(() => hp.ruang?.aku >= 0, 5000, 'gabung')
  for (let k = 0; k < 3; k++) layar.kirim({ t: 'bot', tambah: true })
  await tunggu(300); hp.kirim({ t: 'siap' }); await tunggu(300); layar.kirim({ t: 'mulai' }); await sampai(() => layar.ruang?.fase === 'main', 8000, 'main')
  await tunggu(9000)
  if (folder) await tv.potret(`${folder}/tv-tengah-ronde.png`)
  await tv.C('Page.reload'); await tv.sampai('document.body.dataset.gambar', 20000); await tunggu(700)
  for (let k = 0; k < 5; k++) {
    const d = JSON.parse(await tv.js('document.body.dataset.gambar'))
    for (const n of ['tumpuk', 'item', 'bom', 'robot']) assert.equal(d.gambar[n], d.potret[n], `${n}: digambar ${d.gambar[n]}, potret ${d.potret[n]}`)
    console.log(`cocok: ${JSON.stringify(d.gambar)} beban ${d.beban}`); await tunggu(600)
  }
  if (folder) await tv.potret(`${folder}/tv-sesudah-muat-ulang.png`)
  await tunggu(9000); if (folder) await tv.potret(`${folder}/tv-lanjut.png`)
  // TV menyala banyak ronde: isi kartu grafis tidak boleh terus bertambah
  const RONDE = Number(process.env.RONDE ?? 1), memori = []
  for (let n = 2; n <= RONDE; n++) {
    await sampai(() => layar.ruang?.fase === 'hasil', 60000, 'hasil'); await tunggu(500)
    memori.push(JSON.parse(await tv.js('document.body.dataset.gambar')).memori)
    layar.kirim({ t: 'lagi' }); await sampai(() => layar.ruang?.fase === 'lobi', 8000, 'lobi'); hp.kirim({ t: 'siap' }); await tunggu(300); layar.kirim({ t: 'mulai' }); await sampai(() => layar.ruang?.fase === 'main', 8000, 'main')
  }
  if (RONDE > 1) {
    console.log('memori di akhir tiap ronde: ' + JSON.stringify(memori))
    // cadangan (ragam ledakan, petasan tiap warna, efek tiap robot) terisi di ronde-ronde awal, sesudah itu mendatar
    const isi = m => m.geometries + m.textures, tengah = Math.floor(memori.length / 2), naik = (isi(memori.at(-1)) - isi(memori[tengah])) / (memori.length - 1 - tengah)
    assert.ok(naik < 10, `bentuk dan tekstur masih bertambah ${naik.toFixed(1)} per ronde sesudah ronde ${tengah + 1}`)
  }
  // perangkat yang meminta gerak dikurangi: penonton diam
  await tv.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await tv.C('Page.reload'); await tv.sampai('document.body.dataset.gambar', 20000); await tunggu(1500)
  // potongan berhenti sebelum panel hasil (x 271): ronde pendek bisa sudah selesai, dan panel muncul di antara dua potret
  const tribun = async () => (await tv.C('Page.captureScreenshot', { format: 'png', clip: { x: 195, y: 250, width: 70, height: 300, scale: 1 } })).result.data
  const satu = await tribun(); await tunggu(700); assert.ok(satu === await tribun(), 'penonton masih bergerak walau gerak diminta dikurangi')
  console.log('lolos  penonton diam bila gerak dikurangi')
  assert.deepEqual(tv.galat, []); assert.deepEqual(tv.peringatan.filter(p => !/fonts\.g/.test(p)), [])
  console.log('lolos  TV dimuat ulang di tengah ronde menggambar potret dengan tepat, tanpa galat konsol')
} finally { buka.forEach(o => { clearInterval(o.denyut); o.ws.close() }); await chrome.tutup() }
