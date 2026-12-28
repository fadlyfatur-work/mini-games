// Ketua mengganti game: kode ruang tetap, layar tetap tuan rumah, semua diberi tahu, ketua tetap ketua.
// Jalankan: ALAMAT=http://localhost:8787 node uji/pindah-server.mjs
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai, tunggu } from './pemain-tiruan.mjs'

const semua = []
function soket(api, kode, jenis, kunci) {
  const o = { pindah: [], ruang: null, ws: new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/${api}/${kode}/ws?jenis=${jenis}&kunci=${kunci}`) }
  o.ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'ruang') o.ruang = m; if (m.t === 'pindah') o.pindah.push(m.ke) }
  o.kirim = m => o.ws.send(JSON.stringify(m)); semua.push(o.ws)
  return new Promise((ya, tidak) => { o.ws.onopen = () => ya(o); o.ws.onerror = tidak })
}
const ada = async (api, kode) => (await (await fetch(`${ALAMAT}/api/${api}/${kode}`)).json()).ada
/** Semua masuk ke game `api`; urutan sengaja dibalik supaya ketua datang terakhir. */
async function masuk(api, kode, kunci) {
  const tv = await soket(api, kode, 'layar', kunci), H = {}
  for (const nama of ['Anak', 'Ayah']) { H[nama] = await soket(api, kode, 'hp', kunciBaru()); H[nama].kirim({ t: 'gabung', nama }); await sampai(() => tv.ruang?.orang.some(o => o.nama === nama), 5000, `${api}: ${nama} masuk`) }
  await sampai(() => tv.ruang.orang.length === 2, 5000, 'dua orang')
  return { tv, H }
}
const namaKetua = r => r.orang[r.ketua]?.nama

try {
  const { kode, kunci } = await (await fetch(`${ALAMAT}/api/ruang`, { method: 'POST' })).json()
  let tv = await soket('ruang', kode, 'layar', kunci), ayah = await soket('ruang', kode, 'hp', kunciBaru())
  ayah.kirim({ t: 'gabung', nama: 'Ayah' }); await sampai(() => tv.ruang?.orang.length === 1, 5000, 'ayah'); let anak = await soket('ruang', kode, 'hp', kunciBaru()); anak.kirim({ t: 'gabung', nama: 'Anak' }); await sampai(() => tv.ruang.orang.length === 2, 5000, 'anak')

  anak.kirim({ t: 'game', id: 'candi' }); ayah.kirim({ t: 'game', id: 'ngawur' }); ayah.kirim({ t: 'game', id: 'ular' }); await tunggu(600)
  assert.deepEqual(tv.pindah, []); assert.equal(await ada('candi', kode), false); console.log('lolos  bukan ketua, game tak dikenal, dan game yang sama diabaikan')

  let lama = 'ruang'
  for (const [dari, ke] of [['ruang', 'candi'], ['candi', 'petasan'], ['petasan', 'ruang'], ['ruang', 'candi']]) {
    const id = ke === 'ruang' ? 'ular' : ke, hpDulu = [ayah, anak]
    ayah.kirim({ t: 'game', id })
    await sampai(() => [tv, ...hpDulu].every(o => o.pindah.at(-1) === id), 5000, `${dari} ke ${ke}: semua diberi tahu`)
    assert.equal(await ada(ke, kode), true)
    const baru = await masuk(ke, kode, kunci)
    await sampai(() => namaKetua(baru.tv.ruang) === 'Ayah', 5000, `${ke}: ketua ${namaKetua(baru.tv.ruang)}`)
    assert.equal(baru.tv.ruang.orang.length, 2, 'lobi baru tanpa sisa pemain lama')
    if (ke !== 'petasan') assert.equal(baru.tv.ruang.tuan, true, 'layar tetap tuan rumah')
    else { baru.tv.kirim({ t: 'bot', tambah: true }); await sampai(() => baru.tv.ruang.orang.length === 3, 4000, 'layar tetap tuan rumah') }
    // HP yang baru bangun dan menyambung ke ruang lama ikut diarahkan
    const telat = await soket(dari, kode, 'hp', kunciBaru()); await sampai(() => telat.pindah.at(-1) === id, 4000, `${dari}: HP terlambat`)
    console.log(`lolos  ${dari} ke ${ke}: kode tetap, ketua tetap, layar tetap tuan`); tv = baru.tv; ayah = baru.H.Ayah; anak = baru.H.Anak
    if (ke === 'petasan') { baru.tv.kirim({ t: 'bot', hapus: baru.tv.ruang.orang.findIndex(o => o.bot) }); await sampai(() => baru.tv.ruang.orang.length === 2, 4000, 'hapus bot') }
  }
} finally { for (const w of semua) w.close() }
