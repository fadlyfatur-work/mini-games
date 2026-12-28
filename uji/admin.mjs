// Uji halaman admin di sisi server. Perlu .dev.vars berisi ADMIN_SANDI=sandi-uji-lokal-0123, CF_AKUN=akun-uji, CF_TOKEN=token-uji, CF_ALAMAT=http://localhost:8799, lalu:
//   npx wrangler dev --port 8793 --var PETASAN_DURASI:10
//   ALAMAT=http://localhost:8793 node uji/admin.mjs
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { ALAMAT, hp, kunciBaru, mulai, sampai, tunggu } from './pemain-tiruan.mjs'
const SANDI = 'sandi-uji-lokal-0123', api = (p, o = {}) => fetch(`${ALAMAT}/api/admin/${p}`, o)
const uji = async (nama, f) => { const a = Date.now(); try { await f(); console.log(`lolos  ${nama} (${((Date.now() - a) / 1000).toFixed(1)} dtk)`) } catch (e) { console.log(`GAGAL  ${nama}\n`, e); process.exitCode = 1 } }
const masuk = (sandi, ip) => api('masuk', { method: 'POST', headers: { 'content-type': 'application/json', ...(ip && { 'cf-connecting-ip': ip }) }, body: JSON.stringify({ sandi }) })

// Cloudflare tiruan: menjawab menurut kumpulan data yang ditanyakan
let rusak = false, tanyaan = []
const cf = createServer(async (q, r) => {
  let b = ''; for await (const c of q) b += c; const { query, variables } = JSON.parse(b), nama = query.match(/\) \{ (\w+)\(limit/)[1]; tanyaan.push([nama, variables, q.headers.authorization])
  const isi = { workersInvocationsAdaptive: [{ sum: { requests: query.includes('scriptName') ? 900 : 1200, errors: 3 }, quantiles: { cpuTimeP50: 1500, cpuTimeP99: 7200 } }], durableObjectsInvocationsAdaptiveGroups: [{ sum: { requests: 5000, errors: 1 } }], durableObjectsPeriodicGroups: [{ sum: { duration: 9500, rowsRead: 40000, rowsWritten: 2500 } }], durableObjectsSqlStorageGroups: [{ max: { storedBytes: 3e6 }, dimensions: { namespaceId: 'a' } }, { max: { storedBytes: 9e6 }, dimensions: { namespaceId: 'a' } }, { max: { storedBytes: 1e6 }, dimensions: { namespaceId: 'b' } }] }[nama]
  r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(rusak && nama === 'durableObjectsPeriodicGroups' ? { data: null, errors: [{ message: 'kumpulan ini sedang bermasalah' }] } : { data: { viewer: { accounts: [{ [nama]: isi }] } }, errors: null }))
}).listen(8799)

let kue
await uji('tanpa login semuanya ditolak, dan sandi salah tidak memberi kue', async () => {
  assert.deepEqual(await (await api('status')).json(), { siap: true, masuk: false })
  for (const p of ['ruang', 'riwayat', 'statistik', 'server', 'ws/ruang/ABCD']) assert.equal((await api(p)).status, 401, p)
  const s = await masuk('salah'); assert.equal(s.status, 401); assert.equal(s.headers.get('set-cookie'), null)
  assert.equal((await api('ruang', { headers: { cookie: `admin=9999999999.${'a'.repeat(64)}` } })).status, 401)
  assert.equal((await fetch(ALAMAT + '/api/admin/masuk', { method: 'POST', headers: { origin: 'https://contoh.test' }, body: '{}' })).status, 403)
  const b = await masuk(SANDI); assert.equal(b.status, 200); const k = b.headers.get('set-cookie'); assert.match(k, /HttpOnly; SameSite=Strict/); kue = { cookie: k.split(';')[0] }
  assert.deepEqual(await (await api('status', { headers: kue })).json(), { siap: true, masuk: true })
})
const A = async p => { const r = await api(p, { headers: kue }); assert.equal(r.status, 200, p); return r.json() }
const intip = (jenis, kode, kepala = kue) => { const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/admin/ws/${jenis}/${kode}`, { headers: kepala }), o = { ws, pesan: [], kirim: m => ws.send(JSON.stringify(m)) }; ws.onmessage = e => { if (e.data !== 'pong') o.pesan.push(JSON.parse(e.data)) }; o.siap = new Promise((ok, g) => { ws.onopen = ok; ws.onerror = () => g(new Error('ditolak')) }); return o }
const riwayat = async kode => (await A('riwayat')).baris.filter(r => r.kode === kode)

const soket = (api, kode, jenis, kunci) => { const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/${api}/${kode}/ws?jenis=${jenis}&kunci=${kunci}`), o = { ws, pesan: [], ruang: null, kirim: m => ws.readyState === 1 && ws.send(JSON.stringify(m)) }; ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); o.pesan.push(m); if (m.t === 'ruang') o.ruang = m }; const d = setInterval(() => ws.readyState === 1 && ws.send('ping'), 3000); o.putus = () => { clearInterval(d); ws.close() }; o.siap = new Promise(r => { ws.onopen = r }); return o }
const ruang = async (api, nama) => { const { kode, kunci } = await (await fetch(`${ALAMAT}/api/${api}`, { method: 'POST' })).json(), L = soket(api, kode, 'layar', kunci), H = soket(api, kode, 'hp', kunciBaru()); await L.siap; await H.siap; H.kirim({ t: 'gabung', nama }); await sampai(() => H.ruang?.aku === 0); return { kode, L, H } }

await Promise.all([
  uji('alamat health: 200, penyimpanan menjawab, tanpa data rahasia', async () => {
    const r = await fetch(ALAMAT + '/api/health'), d = await r.json(); assert.equal(r.status, 200); assert.equal(d.status, 'ok'); assert.equal(d.simpanan, 'ok'); assert.ok(d.milidetik >= 0); assert.deepEqual(Object.keys(d).sort(), ['milidetik', 'server', 'simpanan', 'status', 'versi', 'waktu'])
  }),
  uji('pemakaian Cloudflare: dijumlahkan benar, dan satu data yang rusak tidak menggagalkan yang lain', async () => {
    const d = await A('server'); assert.deepEqual([d.permintaan, d.ruang, d.durasi, d.baca, d.tulis, d.simpanan], [1200, 5000, 9500, 40000, 2500, 4e6]); assert.deepEqual(d.kinerja, { permintaan: 900, galat: 3, galatRuang: 1, cpu50: 1500, cpu99: 7200 }); assert.deepEqual(d.salah, {})
    assert.ok(tanyaan.every(([, v, t]) => v.akun === 'akun-uji' && t === 'Bearer token-uji')); assert.ok(!JSON.stringify(d).includes('token-uji'))
    rusak = true; const e = await A('server'); rusak = false; assert.equal(e.durasi, null); assert.equal(e.salah.jalan, 'kumpulan ini sedang bermasalah'); assert.equal(e.permintaan, 1200)
  }),
  uji('Ular Tangga: admin melihat yang dilihat layar, tidak terlihat, tidak bisa mengatur, tidak ditunggu; juara tercatat', async () => {
    const { kode, L, H } = await mulai(3, {}); const W = intip('ruang', kode); await W.siap
    await sampai(() => W.pesan.some(m => m.t === 'papan')); assert.equal(W.pesan[0].t, 'ruang'); assert.equal(W.pesan[0].tuan, false)
    W.kirim({ t: 'akhiri' }); W.kirim({ t: 'jeda' }); W.kirim({ t: 'atur', mode: 'gelut' })   // tidak pernah mengirim `selesai`, jadi permainan akan macet bila admin ikut ditunggu
    const r = (await A('ruang')).ruang.find(r => r.kode === kode); assert.equal(r.status, 'main'); assert.equal(r.layar, 1); assert.deepEqual(r.orang.map(o => o.nama).sort(), ['Ayah', 'Dina', 'Ibu']); assert.ok(r.orang.every(o => o.ada)); assert.ok(!JSON.stringify(r).includes(H[0].kunci ?? 'kunci'))
    await sampai(() => H.every(h => h.ruang.status === 'selesai' && h.keadaan.s.urutan), 90000, 'selesai')
    const babak = o => o.pesan.filter(m => m.t === 'babak').map(m => m.no), a = babak(W); assert.deepEqual(a, babak(L[0]).filter(n => n >= a[0])); assert.ok(!W.pesan.some(m => (m.kejadian ?? []).some(k => k.untuk !== undefined)), 'kejadian rahasia sampai ke admin'); assert.ok(!JSON.stringify(H[0].pesan).toLowerCase().includes('admin'))
    await tunggu(300); const [m, ...lain] = await riwayat(kode); assert.equal(lain.length, 0); assert.equal(m.akhir, 'selesai'); assert.equal(m.orang[m.juara].nama, H[0].ruang.orang[H[0].keadaan.s.urutan[0]].nama); assert.ok(m.lama > 0)
    ;[...L, ...H].forEach(x => x.putus()); W.ws.close()
  }),
  uji('Adu Candi: permainan yang diakhiri tercatat tidak selesai, admin menerima ronde', async () => {
    const { kode, L, H } = await ruang('candi', 'Raka'), W = intip('candi', kode); await W.siap
    H.kirim({ t: 'tambahBot' }); await sampai(() => H.ruang.orang.length === 2); H.kirim({ t: 'mulai' }); await sampai(() => H.ruang.status === 'karakter'); H.kirim({ t: 'karakter', n: 1 }); await sampai(() => H.ruang.status === 'panduan'); H.kirim({ t: 'paham' }); await sampai(() => H.ruang.status === 'main')
    await sampai(() => W.pesan.filter(m => m.t === 'ronde').length > 3); assert.ok(!W.pesan.some(m => m.t === 'aku')); assert.equal((await A('ruang')).ruang.find(r => r.kode === kode).status, 'main')
    await tunggu(300); assert.equal((await riwayat(kode))[0].akhir, null); L.kirim({ t: 'akhiri' }); await sampai(() => H.ruang.status === 'lobi'); await tunggu(400)
    const [m] = await riwayat(kode); assert.equal(m.akhir, 'berhenti'); assert.deepEqual(m.orang.map(o => o.bot), [false, true]); L.putus(); H.putus(); W.ws.close()
  }),
  uji('Perang Petasan: ronde penuh tercatat dengan juaranya, dua ronde jadi dua baris', async () => {
    const { kode, L, H } = await ruang('petasan', 'Sari'), W = intip('petasan', kode); await W.siap; L.kirim({ t: 'bot', tambah: true }); await sampai(() => L.ruang.orang.length === 2)
    for (let n = 1; n <= 2; n++) {
      H.kirim({ t: 'siap' }); await sampai(() => L.ruang.orang[0].siap); W.kirim({ t: 'mulai' }); L.kirim({ t: 'mulai' }); await sampai(() => L.ruang.fase === 'hasil', 40000, 'ronde selesai'); await tunggu(400)
      const R = await riwayat(kode); assert.equal(R.length, n); assert.equal(R[0].akhir, 'selesai'); const satu = L.pesan.findLast(m => m.t === 'keadaan').S.selesai.urutan.filter(u => u.peringkat === 1).map(u => u.i); assert.equal(R[0].juara, satu.length > 1 ? -1 : satu[0])
      L.kirim({ t: 'lagi' }); await sampai(() => L.ruang.fase === 'lobi')
    } assert.ok(W.pesan.some(m => m.t === 'keadaan')); L.putus(); H.putus(); W.ws.close()
  }),
  uji('menonton tanpa login ditolak, juga lewat alamat biasa', async () => {
    const { kode, L, H } = await ruang('petasan', 'Budi'); await assert.rejects(intip('petasan', kode, {}).siap)
    for (const a of ['ruang', 'candi', 'petasan']) assert.equal((await fetch(`${ALAMAT}/api/${a}/${kode}/ws?jenis=admin`)).status, 404); assert.equal((await api('ws/lain/ABCD', { headers: kue })).status, 404)
    H.putus(); await sampai(async () => 0 || (await tunggu(300), true)); const r = (await A('ruang')).ruang.find(r => r.kode === kode); assert.equal(r.orang[0].ada, false); L.putus()
  }),
  uji('pengunjung hanya menambah angka hari ini', async () => {
    const kini = async () => (await A('statistik?hari=7')).harian.at(-1), a = await kini(); assert.equal((await fetch(ALAMAT + '/api/kunjung')).status, 404)
    await fetch(ALAMAT + '/api/kunjung?baru&hp', { method: 'POST' }); await fetch(ALAMAT + '/api/kunjung', { method: 'POST' }); const b = await kini(); assert.deepEqual([b.kunjung - a.kunjung, b.baru - a.baru, b.hp - a.hp], [2, 1, 1])
    assert.equal((await A('statistik?hari=30')).harian.length, 30); assert.equal((await A('statistik?hari=999')).harian.length, 7)
  }),
])
await uji('ruang yang sedang bermain tetap di daftar walau ada 45 ruang yang lebih baru', async () => {
  const { kode, L, H } = await mulai(2, { jeda: 60000 }); for (let i = 0; i < 9; i++) await Promise.all(Array.from({ length: 5 }, () => fetch(`${ALAMAT}/api/ruang`, { method: 'POST' })))
  const d = await A('ruang'); assert.ok(d.total > 45); assert.equal(d.ruang.length, 40); assert.equal(d.ruang.find(r => r.kode === kode)?.status, 'main'); [...L, ...H].forEach(x => x.putus())
})
await uji('statistik cocok dengan riwayat', async () => { const s = await A('statistik?hari=7'), n = Object.values(s.perGame).reduce((a, g) => a + g.n, 0); assert.equal(s.jam.reduce((a, b) => a + b, 0), n); assert.equal(s.harian.reduce((a, h) => a + h.ular + h.candi + h.petasan, 0), n); assert.ok(n >= 4) })
await uji('lima sandi salah mengunci, sandi benar pun ditolak selama terkunci, sesi yang ada tetap jalan', async () => {
  const kode = []; for (let i = 0; i < 6; i++) kode.push((await masuk('salah')).status); assert.deepEqual(kode, [401, 401, 401, 401, 429, 429]); assert.equal((await masuk(SANDI)).status, 429); await A('ruang')
})
cf.close(); process.exit()
