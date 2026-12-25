// Uji ruang Perang Petasan lewat WebSocket sungguhan. Perlu `npm run dev` yang sedang berjalan (atau ALAMAT=...).
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai, tunggu } from './pemain-tiruan.mjs'
import { muncul } from '../publik/perang-petasan/aturan.js'

const SARING = process.argv[2], buka = []
async function buatRuang() { const r = await fetch(ALAMAT + '/api/petasan', { method: 'POST' }); assert.equal(r.status, 200, 'membuat ruang'); return r.json() }
function sambung(kode, jenis, kunci) {
  const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=${jenis}&kunci=${kunci}`)
  const o = { ws, kunci, no: 0, pesan: [], ruang: null, keadaan: null, mentah: t => ws.readyState === 1 && ws.send(t), kirim: m => o.mentah(JSON.stringify(m)), gerak: (x, z) => o.kirim({ t: 'gerak', no: ++o.no, x, z }), putus: () => ws.close() }
  ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); o.pesan.push(m); if (m.t === 'ruang') o.ruang = m; if (m.t === 'keadaan') o.keadaan = m }
  o.siap = new Promise((ok, gagal) => { ws.onopen = ok; ws.onerror = () => gagal(new Error('tidak tersambung')) }); buka.push(o); return o
}
async function tv(kode, kunci) { const o = sambung(kode, 'layar', kunci); await o.siap; return o }
async function hp(kode, nama, kunci = kunciBaru()) { const h = sambung(kode, 'hp', kunci); await h.siap; h.kirim({ t: 'gabung', nama }); await sampai(() => h.ruang?.aku >= 0, 5000, `gabung ${nama}`); return h }
async function pegang(h, x, z, ms) { for (const akhir = Date.now() + ms; Date.now() < akhir;) { h.gerak(x, z); await tunggu(300) } }
const uji = async (nama, f) => { if (SARING && !nama.includes(SARING)) return; try { await f(); console.log(`lolos  ${nama}`) } catch (e) { console.log(`GAGAL  ${nama}\n`, e.message); process.exitCode = 1 } }

await uji('dua HP bergabung, yang digerakkan saja yang pindah', async () => {
  const { kode, kunci } = await buatRuang(), L = await tv(kode, kunci), a = await hp(kode, 'Ayah'), b = await hp(kode, 'Ibu')
  assert.deepEqual([a.ruang.aku, b.ruang.aku], [0, 1]); await pegang(a, 1, 0, 1200)
  const [p, q] = L.keadaan.R, m = muncul(1); assert.ok(p[0] > 3, `x=${p[0]}`); assert.deepEqual([q[0], q[1]], [m.x, m.z]); assert.equal(p[3], a.no)
})
await uji('masukan yang berhenti dikirim dianggap nol', async () => {
  const { kode, kunci } = await buatRuang(), L = await tv(kode, kunci), a = await hp(kode, 'Ayah')
  a.gerak(1, 0); await tunggu(1500); const x = L.keadaan.R[0][0]; await tunggu(500)
  assert.ok(x > 2 && x < 5, `x=${x}`); assert.equal(L.keadaan.R[0][0], x)
})
await uji('sambung ulang mendapat robot yang sama', async () => {
  const { kode, kunci } = await buatRuang(), L = await tv(kode, kunci), a = await hp(kode, 'Ayah'), b = await hp(kode, 'Ibu')
  await pegang(a, 1, 0, 600); a.putus(); await sampai(() => L.ruang.orang[0].ada === false, 5000, 'terputus')
  const a2 = await hp(kode, 'Ayah', a.kunci); assert.equal(a2.ruang.aku, 0); assert.equal(a2.ruang.orang.length, 2)
  const x = L.keadaan.R[0][0]; await pegang(a2, 1, 0, 600); assert.ok(L.keadaan.R[0][0] > x, 'nomor urut dari nol tidak diterima'); b.putus()
})
await uji('pesan rusak diabaikan', async () => {
  const { kode, kunci } = await buatRuang(), L = await tv(kode, kunci), a = await hp(kode, 'Ayah')
  a.kirim({ t: 'gerak', no: 5, x: 0, z: 0 })
  for (const t of ['bukan json', 'x'.repeat(5000), '{"t":"gerak","no":9,"x":NaN,"z":0}', '{"t":"gerak","no":2,"x":1,"z":0}', 'null', '{"t":"gerak","no":"10","x":1,"z":0}']) a.mentah(t)
  await tunggu(400); const n = L.pesan.length; await tunggu(300)
  assert.ok(L.pesan.length > n, 'keadaan berhenti berdatangan'); assert.deepEqual(L.keadaan.R[0].slice(0, 2), [muncul(0).x, muncul(0).z]); assert.ok(L.keadaan.R[0].every(Number.isFinite))
})
await uji('TV yang baru tersambung langsung mendapat ruang dan keadaan', async () => {
  const { kode, kunci } = await buatRuang(), a = await hp(kode, 'Ayah'); await pegang(a, 1, 0, 600); a.putus(); await tunggu(300)
  const L = await tv(kode, kunci); await sampai(() => L.ruang && L.keadaan, 2000, 'ruang dan keadaan')
  assert.equal(L.ruang.orang[0].nama, 'Ayah'); assert.ok(L.keadaan.R[0][0] > 1)
})
await uji('pemain keenam ditolak', async () => {
  const { kode } = await buatRuang(); for (const n of ['A', 'B', 'C', 'D', 'E']) await hp(kode, n)
  const f = sambung(kode, 'hp', kunciBaru()); await f.siap; f.kirim({ t: 'gabung', nama: 'F' })
  await sampai(() => f.pesan.some(m => m.t === 'tolak' && /penuh/.test(m.sebab)), 5000, 'tolak'); assert.equal(f.ruang.aku, -1)
})
await uji('asal lain ditolak', async () => {
  assert.equal((await fetch(ALAMAT + '/api/petasan', { method: 'POST', headers: { origin: 'https://contoh.test' } })).status, 403)
})
await uji('alamat gabung menyajikan halaman HP', async () => {
  const r = await fetch(ALAMAT + '/perang-petasan/gabung/ABCD'); assert.equal(r.status, 200); assert.match(await r.text(), /id="gabung"/)
})
buka.forEach(o => o.putus())
