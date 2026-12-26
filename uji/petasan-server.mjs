// Uji ruang Perang Petasan lewat WebSocket sungguhan. Perlu server dengan ronde pendek:
//   npx wrangler dev --port 8792 --var PETASAN_DURASI:30
//   ALAMAT=http://localhost:8792 node uji/petasan-server.mjs [saringan]
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai, tunggu } from './pemain-tiruan.mjs'
import { muncul } from '../publik/perang-petasan/aturan.js'

const SARING = process.argv[2], buka = []
async function buatRuang() { const r = await fetch(ALAMAT + '/api/petasan', { method: 'POST' }); assert.equal(r.status, 200, 'membuat ruang'); return r.json() }
function sambung(kode, jenis, kunci) {
  const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=${jenis}&kunci=${kunci}`)
  const o = { ws, kunci, no: 0, pesan: [], kejadian: [], ruang: null, keadaan: null, bisu: false, mentah: t => ws.readyState === 1 && ws.send(t), kirim: m => o.mentah(JSON.stringify(m)), gerak: (x, z) => o.kirim({ t: 'gerak', no: ++o.no, x, z }), putus: () => { clearInterval(o.denyut); ws.close() } }
  o.denyut = setInterval(() => { if (!o.bisu) o.mentah('ping') }, 3000)
  ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); o.pesan.push(m); if (o.pesan.length > 200) o.pesan.shift(); if (m.t === 'ruang') o.ruang = m; if (m.t === 'keadaan') { o.keadaan = m; o.kejadian.push(...m.kejadian) } if (m.t === 'tolak') o.tolak = m.sebab }
  o.siap = new Promise((ok, gagal) => { ws.onopen = ok; ws.onerror = () => gagal(new Error('tidak tersambung')) }); buka.push(o); return o
}
async function tv(kode, kunci) { const o = sambung(kode, 'layar', kunci); await o.siap; await sampai(() => o.ruang, 3000, 'ruang di TV'); return o }
async function hp(kode, nama, kunci = kunciBaru()) { const h = sambung(kode, 'hp', kunci); await h.siap; h.kirim({ t: 'gabung', nama }); await sampai(() => h.ruang?.aku >= 0, 5000, `gabung ${nama}`); return h }
/** Ruang baru dengan TV, orang bernama, dan sejumlah bot. */
async function ruang(nama = ['Ayah'], bot = 1) {
  const { kode, kunci } = await buatRuang(), L = await tv(kode, kunci), H = []
  for (const n of nama) H.push(await hp(kode, n))
  for (let k = 0; k < bot; k++) L.kirim({ t: 'bot', tambah: true })
  await sampai(() => L.ruang.orang.length === nama.length + bot, 3000, 'daftar peserta')
  return { kode, kunci, L, H }
}
const fase = (o, f, ms = 8000) => sampai(() => o.ruang?.fase === f, ms, `fase ${f}`)
async function siapSemua(R) { for (const h of R.H) h.kirim({ t: 'siap' }); await sampai(() => R.L.ruang.orang.every(o => !o.ada || o.siap), 3000, 'semua siap') }
async function mulai(R) { await siapSemua(R); R.L.kirim({ t: 'mulai' }); await fase(R.L, 'main'); await sampai(() => R.L.keadaan?.S && !R.L.keadaan.hitung, 2000, 'keadaan ronde') }
async function pegang(h, x, z, ms) { for (const akhir = Date.now() + ms; Date.now() < akhir;) { h.gerak(x, z); await tunggu(150) } }
const posisi = (o, i = 0) => [o.keadaan.S.R[i].x, o.keadaan.S.R[i].z]
const bomMilik = (o, i = 0) => o.keadaan.S.bom.filter(b => b.pemilik === i).length
const uji = async (nama, f) => { if (SARING && !nama.includes(SARING)) return; try { await f(); console.log(`lolos  ${nama}`) } catch (e) { console.log(`GAGAL  ${nama}\n`, e.message); process.exitCode = 1 } finally { buka.splice(0).forEach(o => o.putus()) } }

await uji('robot yang sudah dipakai ditolak', async () => {
  const { L, H: [a, b] } = await ruang(['Ayah', 'Ibu'], 0)
  a.kirim({ t: 'pilih', robot: 'paket' }); await sampai(() => L.ruang.orang[0].robot === 'paket', 2000, 'pilih')
  b.kirim({ t: 'pilih', robot: 'paket' }); await sampai(() => /sudah dipakai/.test(b.tolak ?? ''), 2000, 'tolak'); assert.equal(L.ruang.orang[1].robot, null)
  b.kirim({ t: 'pilih', robot: 'naga' }); b.kirim({ t: 'siap' }); await sampai(() => L.ruang.orang[1].siap, 2000, 'siap'); assert.equal(L.ruang.orang[1].robot, null)
})
await uji('mulai tanpa 1 orang dan 2 peserta ditolak', async () => {
  const satu = await ruang(['Ayah'], 0); satu.L.kirim({ t: 'mulai' }); await sampai(() => satu.L.tolak, 2000, 'tolak'); assert.equal(satu.L.ruang.fase, 'lobi')
  const botSaja = await ruang([], 2); botSaja.L.kirim({ t: 'mulai' }); await sampai(() => botSaja.L.tolak, 2000, 'tolak'); assert.equal(botSaja.L.ruang.fase, 'lobi')
})
await uji('bot bisa ditambah sampai lima peserta dan dihapus', async () => {
  const { L } = await ruang(['Ayah'], 4); L.kirim({ t: 'bot', tambah: true }); await tunggu(300); assert.equal(L.ruang.orang.length, 5)
  assert.equal(new Set(L.ruang.orang.slice(1).map(o => o.robot)).size, 4); L.kirim({ t: 'bot', hapus: 0 }); L.kirim({ t: 'bot', hapus: 2 }); await sampai(() => L.ruang.orang.length === 4, 2000, 'hapus'); assert.equal(L.ruang.orang[0].bot, false)
})
await uji('saat mulai: yang terputus dikeluarkan, yang belum memilih diberi robot bebas', async () => {
  const R = await ruang(['Ayah', 'Ibu'], 1); R.H[1].putus(); await sampai(() => R.L.ruang.orang[1].ada === false, 5000, 'terputus'); await mulai(R)
  assert.deepEqual(R.L.ruang.orang.map(o => o.nama)[0], 'Ayah'); assert.equal(R.L.ruang.orang.length, 2); const robot = R.L.ruang.orang.map(o => o.robot)
  assert.ok(robot.every(Boolean)); assert.equal(new Set(robot).size, 2); assert.deepEqual(R.L.keadaan.S.R.map(r => r.robot), robot)
})
await uji('orang baru di tengah ronde ditolak; keluar di lobi mengosongkan kursi', async () => {
  const R = await ruang(['Ayah', 'Ibu'], 0); R.H[1].kirim({ t: 'keluar' }); await sampai(() => R.L.ruang.orang.length === 1, 2000, 'keluar')
  R.L.kirim({ t: 'bot', tambah: true }); await mulai(R)
  const c = sambung(R.kode, 'hp', kunciBaru()); await c.siap; c.kirim({ t: 'gabung', nama: 'Adik' }); await sampai(() => /berjalan/.test(c.tolak ?? ''), 3000, 'tolak'); assert.equal(R.L.ruang.orang.length, 2)
  R.H[0].kirim({ t: 'keluar' }); await tunggu(500); assert.equal(R.L.ruang.orang.length, 2, 'kursi tetap ada sampai ronde selesai')
})
await uji('HP bukan ketua dan layar tanpa kunci tidak bisa mengatur ruang', async () => {
  const R = await ruang(['Ayah', 'Ibu'], 0); await siapSemua(R); assert.equal(R.L.ruang.ketua, 0)
  for (const m of [{ t: 'mulai' }, { t: 'bot', tambah: true }, { t: 'arena', id: 'cfd' }]) R.H[1].kirim(m)
  const palsu = sambung(R.kode, 'layar', 'bukan-kuncinya'); await palsu.siap; palsu.kirim({ t: 'mulai' }); await tunggu(600)
  assert.deepEqual([R.L.ruang.fase, R.L.ruang.orang.length, R.L.ruang.arena], ['lobi', 2, 'gudang'])
})
await uji('ketua (HP pemain pertama) memilih arena, mengatur bot, dan memulai', async () => {
  const R = await ruang(['Ayah'], 0), [a] = R.H
  a.kirim({ t: 'arena', id: 'horeg' }); a.kirim({ t: 'bot', tambah: true }); a.kirim({ t: 'bot', tambah: true }); await sampai(() => R.L.ruang.orang.length === 3 && R.L.ruang.arena === 'horeg', 3000, 'atur dari HP')
  a.kirim({ t: 'bot', hapus: 2 }); await sampai(() => R.L.ruang.orang.length === 2, 2000, 'hapus bot')
  await siapSemua(R); a.kirim({ t: 'mulai' }); await fase(R.L, 'main'); await sampai(() => R.L.keadaan?.S, 2000, 'keadaan'); assert.equal(R.L.keadaan.S.arena, 'horeg')
})
await uji('ronde baru bisa dimulai sesudah semua pemain siap', async () => {
  const R = await ruang(['Ayah', 'Ibu'], 1); R.H[0].kirim({ t: 'siap' }); await sampai(() => R.L.ruang.orang[0].siap, 2000, 'siap')
  R.L.tolak = null; R.L.kirim({ t: 'mulai' }); await sampai(() => /siap/.test(R.L.tolak ?? ''), 2000, 'tolak TV'); R.H[0].kirim({ t: 'mulai' }); await tunggu(400); assert.equal(R.L.ruang.fase, 'lobi')
  R.H[1].kirim({ t: 'siap' }); await sampai(() => R.L.ruang.orang[1].siap, 2000, 'siap kedua'); R.H[0].kirim({ t: 'mulai' }); await fase(R.L, 'hitung')
})
await uji('ketua terputus: perannya pindah ke pemain berikutnya', async () => {
  const R = await ruang(['Ayah', 'Ibu'], 0); R.H[0].putus(); await sampai(() => R.L.ruang.ketua === 1, 6000, 'ketua pindah')
  R.H[1].kirim({ t: 'bot', tambah: true }); await sampai(() => R.L.ruang.orang.length === 3, 2000, 'bot dari ketua baru')
})
await uji('sesudah mulai: hitung mundur 3 detik lalu robot bergerak', async () => {
  const R = await ruang(['Ayah'], 1), a = R.H[0], t = (await siapSemua(R), Date.now()); R.L.kirim({ t: 'mulai' }); await fase(R.L, 'hitung')
  await pegang(a, 1, 0, 1500); assert.ok(a.keadaan.hitung > 0.5 && a.keadaan.hitung <= 3, `hitung ${a.keadaan.hitung}`); assert.equal(posisi(R.L)[0], muncul(0).x)
  await fase(R.L, 'main'); assert.ok(Date.now() - t > 2800 && Date.now() - t < 4500, `${Date.now() - t} ms`)
  await pegang(a, 1, 0, 900); assert.ok(posisi(R.L)[0] > 1, `x=${posisi(R.L)[0]}`); assert.equal(a.keadaan.no[0][0], a.no); assert.ok(a.keadaan.no[0][1] >= 0)
  assert.equal(R.L.keadaan.S.isi, undefined); assert.equal(R.L.keadaan.S.lewat, undefined)
})
await uji('masukan yang berhenti dikirim dianggap nol', async () => {
  const R = await ruang(['Ayah'], 1); await mulai(R); R.H[0].gerak(0, 1); await tunggu(1500); const p = posisi(R.L); await tunggu(500)
  assert.deepEqual(posisi(R.L), p); assert.ok(p[1] > 0.5)
})
await uji('TV di layar hasil bisa kembali ke lobi sesudah semua HP pergi dan ruang tertidur', async () => {
  const R = await ruang(['Ayah'], 1); await mulai(R); await fase(R.L, 'hasil', 45000)
  R.H[0].putus(); await tunggu(20000)   // tanpa HP jamnya berhenti, lalu ruang boleh ditidurkan dan ingatan rondenya hilang
  R.L.kirim({ t: 'lagi' }); await fase(R.L, 'lobi', 3000)
})
await uji('layar memilih arena, dan ronde memakai denahnya', async () => {
  const R = await ruang(['Ayah', 'Ibu'], 0); assert.equal(R.L.ruang.arena, 'gudang')
  R.H[1].kirim({ t: 'arena', id: 'cfd' }); R.L.kirim({ t: 'arena', id: 'bulan' }); await tunggu(400); assert.equal(R.L.ruang.arena, 'gudang')
  R.L.kirim({ t: 'arena', id: 'cfd' }); await sampai(() => R.L.ruang.arena === 'cfd', 2000, 'ganti arena'); await mulai(R); assert.equal(R.L.keadaan.S.arena, 'cfd')
})
await uji('jeda menghentikan ronde; dilanjutkan tanpa masukan lama', async () => {
  const R = await ruang(['Ayah'], 1); await mulai(R); const a = R.H[0]
  a.kirim({ t: 'jeda', nyala: true }); await sampai(() => R.L.keadaan.jeda, 2000, 'jeda'); const t = R.L.keadaan.S.t, p = posisi(R.L)
  await pegang(a, 1, 0, 900); a.kirim({ t: 'petasan', arah: null }); await tunggu(400)
  assert.equal(R.L.keadaan.S.t, t); assert.deepEqual(posisi(R.L), p); assert.equal(bomMilik(R.L), 0)
  R.L.kirim({ t: 'jeda', nyala: false }); await sampai(() => !R.L.keadaan.jeda && R.L.keadaan.S.t > t + 0.3, 3000, 'lanjut')
  assert.deepEqual(posisi(R.L), p); assert.equal(bomMilik(R.L), 0)
})
await uji('jeda saat hitung mundur menahan hitungannya', async () => {
  const R = await ruang(['Ayah'], 1); await siapSemua(R); R.L.kirim({ t: 'mulai' }); await fase(R.L, 'hitung'); R.L.kirim({ t: 'jeda', nyala: true }); await tunggu(4000)
  assert.equal(R.L.ruang.fase, 'hitung'); assert.ok(R.L.keadaan.hitung > 2, `${R.L.keadaan.hitung}`)
  R.L.kirim({ t: 'jeda', nyala: false }); await fase(R.L, 'main', 5000)
})
await uji('pesan rusak diabaikan', async () => {
  const R = await ruang(['Ayah'], 1), a = R.H[0]; await mulai(R); a.kirim({ t: 'gerak', no: 5, x: 0, z: 0 })
  for (const t of ['bukan json', 'x'.repeat(5000), '{"t":"gerak","no":9,"x":NaN,"z":0}', '{"t":"gerak","no":2,"x":1,"z":0}', 'null', '{"t":"gerak","no":"10","x":1,"z":0}', '{"t":"petasan","arah":"kanan"}', '{"t":"petasan","arah":[1,0,0]}', '{"t":"petasan","arah":[1,1]}', '{"t":"petasan","arah":[null,0]}']) a.mentah(t)
  await tunggu(500); assert.deepEqual(posisi(R.L), [muncul(0).x, muncul(0).z]); assert.equal(bomMilik(R.L), 0)
})
await uji('aksi sebelum ronde diabaikan, 20 pesan petasan beruntun hanya menaruh sebanyak yang dibawa', async () => {
  const R = await ruang(['Ayah'], 1), a = R.H[0]; a.kirim({ t: 'petasan', arah: null }); a.kirim({ t: 'skill' }); await siapSemua(R); R.L.kirim({ t: 'mulai' }); await fase(R.L, 'hitung'); a.kirim({ t: 'petasan', arah: null })
  await fase(R.L, 'main'); await tunggu(400); assert.equal(bomMilik(R.L), 0)
  for (let k = 0; k < 20; k++) { a.kirim({ t: 'petasan', arah: null }); if (k % 4 === 3) await tunggu(80) }
  await tunggu(300); assert.equal(bomMilik(R.L), 1); assert.equal(R.L.kejadian.filter(k => k.jenis === 'taruh' && k.i === 0).length, 1)
})
await uji('aksi sesudah gugur diabaikan', async () => {
  const R = await ruang(['Ayah'], 2), a = R.H[0]; await mulai(R)
  for (const akhir = Date.now() + 18000; Date.now() < akhir && R.L.keadaan.S.R[0].hidup;) { a.kirim({ t: 'petasan', arah: null }); await tunggu(250) }
  assert.equal(R.L.keadaan.S.R[0].hidup, false, 'belum gugur'); await tunggu(3500); a.kirim({ t: 'petasan', arah: null }); a.kirim({ t: 'skill' }); await tunggu(400); assert.equal(bomMilik(R.L), 0)
})
await uji('HP putus lebih dari 5 detik digerakkan bot, kembali dipegang pemain lagi', async () => {
  const R = await ruang(['Ayah'], 1), a = R.H[0]; await mulai(R); a.putus(); await tunggu(3000); assert.deepEqual(posisi(R.L), [muncul(0).x, muncul(0).z]); assert.equal(bomMilik(R.L), 0)
  R.L.kejadian.length = 0; await tunggu(6000); assert.ok(R.L.kejadian.some(k => (k.jenis === 'taruh' || k.jenis === 'lempar') && k.i === 0), 'bot tidak bermain')
  const a2 = await hp(R.kode, 'Ayah', a.kunci); assert.equal(a2.ruang.aku, 0); await tunggu(3500)
  const p = posisi(R.L), n = R.L.kejadian.filter(k => k.i === 0 && k.jenis === 'taruh').length; await tunggu(1200)
  assert.deepEqual(posisi(R.L), p); assert.equal(R.L.kejadian.filter(k => k.i === 0 && k.jenis === 'taruh').length, n)
  // arah mana pun bisa terhalang tumpukan sisa permainan bot: coba empat arah
  for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { await pegang(a2, x, z, 300); if (posisi(R.L).join() !== p.join()) break }
  assert.notDeepEqual(posisi(R.L), p, 'nomor urut dari nol tidak diterima')
})
await uji('HP yang kembali langsung tercatat ada tanpa menyentuh analog', async () => {
  const R = await ruang(['Ayah'], 0), a = R.H[0]; a.bisu = true; await sampai(() => R.L.ruang.orang[0].ada === false, 20000, 'dianggap terputus')
  a.bisu = false; a.mentah('ping'); await sampai(() => R.L.ruang.orang[0].ada === true, 4000, 'tercatat ada')
})
await uji('ronde selesai mengirim urutan, lalu lagi kembali ke lobi', async () => {
  const R = await ruang(['Ayah'], 1); await mulai(R); R.L.kirim({ t: 'lagi' }); await tunggu(300); assert.equal(R.L.ruang.fase, 'main', 'lagi hanya di layar hasil')
  await fase(R.L, 'hasil', 40000); const U = R.L.keadaan.S.selesai.urutan; assert.equal(U.length, 2); assert.equal(U[0].peringkat, 1)
  const L2 = await tv(R.kode, R.kunci); await sampai(() => L2.keadaan?.S.selesai, 3000, 'hasil untuk TV yang dimuat ulang')
  R.H[0].kirim({ t: 'siap' }); await sampai(() => R.L.ruang.orang[0].siap, 2000, 'siap di layar hasil'); R.H[0].kirim({ t: 'lagi' }); await fase(R.L, 'lobi'); assert.equal(R.L.ruang.orang.length, 2); assert.equal(R.L.ruang.orang[0].siap, true, 'siap di layar hasil ikut terbawa'); await mulai(R); assert.equal(R.L.keadaan.S.selesai, null)
})
await uji('layar yang dimuat ulang di tengah ronde menerima potret lengkap', async () => {
  const R = await ruang(['Ayah'], 2), a = R.H[0]; await mulai(R); a.kirim({ t: 'petasan', arah: null }); await pegang(a, 1, 0, 400); R.L.putus()
  const L = await tv(R.kode, R.kunci); await sampai(() => L.keadaan?.S, 2000, 'potret')
  assert.equal(L.ruang.fase, 'main'); assert.equal(L.keadaan.S.tumpuk.length, 165); assert.ok(L.keadaan.S.tumpuk.includes(1)); assert.equal(L.keadaan.S.R.length, 3); assert.ok(Array.isArray(L.keadaan.S.bom) && Array.isArray(L.keadaan.S.item))
})
await uji('pemain keenam ditolak', async () => {
  const { kode } = await buatRuang(); for (const n of ['A', 'B', 'C', 'D', 'E']) await hp(kode, n)
  const f = sambung(kode, 'hp', kunciBaru()); await f.siap; f.kirim({ t: 'gabung', nama: 'F' })
  await sampai(() => /penuh/.test(f.tolak ?? ''), 5000, 'tolak'); assert.equal(f.ruang.aku, -1)
})
await uji('asal lain ditolak', async () => {
  assert.equal((await fetch(ALAMAT + '/api/petasan', { method: 'POST', headers: { origin: 'https://contoh.test' } })).status, 403)
})
await uji('alamat gabung menyajikan halaman HP', async () => {
  const r = await fetch(ALAMAT + '/perang-petasan/gabung/ABCD'); assert.equal(r.status, 200); assert.match(await r.text(), /id="gabung"/)
})
