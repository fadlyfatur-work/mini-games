// Uji server Adu Candi. Perlu `npm run dev` yang sedang berjalan.
// node uji/candi-server.mjs          uji cepat
// node uji/candi-server.mjs penuh    satu ronde bot penuh sampai usai (beberapa menit)
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai, tunggu } from './pemain-tiruan.mjs'

const PENUH = process.argv[2] === 'penuh'
const uji = async (nama, f) => { const a = Date.now(); try { await f(); console.log(`lolos  ${nama} (${((Date.now() - a) / 1000).toFixed(1)} dtk)`) } catch (e) { console.log(`GAGAL  ${nama}\n`, e); process.exitCode = 1 } }

async function buatRuang() { const r = await fetch(ALAMAT + '/api/candi', { method: 'POST' }); assert.equal(r.status, 200, 'POST /api/candi ' + r.status); return r.json() }
function sambung(kode, jenis, kunci) {
  const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/candi/${kode}/ws?jenis=${jenis}&kunci=${kunci}`)
  const o = { kunci, pesan: [], ruang: null, ronde: null, aku: null, meja: null, kirim: m => ws.readyState === 1 && ws.send(JSON.stringify(m)), putus() { clearInterval(o.denyut); ws.close() } }
  ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); o.pesan.push({ ...m, pada: Date.now() }); if (m.t === 'ruang') o.ruang = m; if (m.t === 'ronde') o.ronde = m; if (m.t === 'aku') { o.aku = m; if (m.meja) o.meja = m.meja } }
  o.denyut = setInterval(() => ws.readyState === 1 && ws.send('ping'), 3000); o.siap = new Promise(r => { ws.onopen = r }); return o
}
const NAMA = ['Ayah', 'Ibu', 'Dina', 'Raka', 'Sari']
async function orang(kode, nama) { const h = sambung(kode, 'hp', kunciBaru()); await h.siap; h.kirim({ t: 'gabung', nama }); await sampai(() => h.ruang?.aku >= 0, 5000, nama + ' masuk'); return h }
/** Ruang dengan n orang (dan bot) sampai hitung mundur selesai. */
async function mulai(n, bot = 0, mode = 'santai') {
  const { kode, kunci } = await buatRuang(), L = sambung(kode, 'layar', kunci); await L.siap
  const H = []; for (let i = 0; i < n; i++) H.push(await orang(kode, NAMA[i]))
  H[0].kirim({ t: 'atur', mode }); for (let i = 0; i < bot; i++) H[0].kirim({ t: 'tambahBot' }); H[0].kirim({ t: 'mulai' })
  await sampai(() => H.every(h => h.ruang.status === 'karakter'), 5000, 'pilih karakter'); H.forEach((h, i) => h.kirim({ t: 'karakter', n: i }))
  await sampai(() => H.every(h => h.ruang.status === 'panduan'), 5000, 'panduan'); H.forEach(h => h.kirim({ t: 'paham' }))
  await sampai(() => H.every(h => h.ruang.status === 'main' && h.meja), 5000, 'main'); await sampai(() => H[0].ruang.hitung === 0, 6000, 'hitung mundur')
  return { kode, kunci, L, H, tutup: () => [L, ...H].forEach(x => x.putus()) }
}
/** Laporan dari HP dengan meja buatan uji. */
const lapor = (h, { garis = 0, pusaka = false, meja = {} } = {}) => { h.meja = { ...h.meja, ...meja }; h.kirim({ t: 'lapor', l: { meja: h.meja, garis, kombo: 0, pusaka } }) }
const kabar = (x, t, sejak = 0) => x.pesan.slice(sejak).filter(m => m.t === t)

const cepat = () => [
  uji('alamat salah dan asal situs lain ditolak', async () => {
    assert.equal((await fetch(ALAMAT + '/api/candi/12/ws')).status, 400); assert.deepEqual(await (await fetch(ALAMAT + '/api/candi/ZZZZ')).json(), { ada: false })
    assert.equal((await fetch(ALAMAT + '/api/candi', { method: 'POST', headers: { origin: 'https://contoh.test' } })).status, 403)
    const h = sambung('ZZZZ', 'hp', kunciBaru()); await sampai(() => h.pesan.some(m => m.t === 'tutup' && m.sebab === 'tidakAda')); h.putus()
    for (const [alamat, isi] of [['/adu-candi/gabung/ABCD', 'hp.js'], ['/gabung/ABCD', '/hp.js']]) assert.ok((await (await fetch(ALAMAT + alamat)).text()).includes(isi), alamat)
  }),
  uji('lobi: nama kembar, pemain ke-6, tokoh ganda, dan hak mengatur', async () => {
    const { kode, kunci } = await buatRuang(), L = sambung(kode, 'layar', kunci), X = sambung(kode, 'layar', 'penonton'); await Promise.all([L.siap, X.siap]); const H = []
    for (const n of NAMA) H.push(await orang(kode, n))
    const lebih = sambung(kode, 'hp', kunciBaru()); await lebih.siap; lebih.kirim({ t: 'gabung', nama: 'Budi' }); await sampai(() => lebih.pesan.some(m => m.t === 'tolak' && /penuh/.test(m.sebab)))
    H[1].kirim({ t: 'gabung', nama: 'ayah' }); await sampai(() => H[1].pesan.some(m => m.t === 'tolak' && /sudah dipakai/.test(m.sebab)))
    H[1].kirim({ t: 'atur', mode: 'gelut' }); X.kirim({ t: 'atur', mode: 'gelut' }); await tunggu(200); assert.equal(L.ruang.mode, 'santai')
    L.kirim({ t: 'atur', mode: 'gelut' }); await sampai(() => H[4].ruang.mode === 'gelut'); assert.equal(L.ruang.tuan, true); assert.equal(X.ruang.tuan, false); assert.ok(!JSON.stringify([...L.pesan, ...H.flatMap(h => h.pesan)]).includes('kunci'))
    H[0].kirim({ t: 'mulai' }); await sampai(() => H[1].ruang.status === 'karakter'); H[0].kirim({ t: 'karakter', n: 3 }); await sampai(() => H[1].ruang.orang[0].karakter === 3); H[1].kirim({ t: 'karakter', n: 3 }); H[1].kirim({ t: 'karakter', n: 6 }); await tunggu(200); assert.equal(H[1].ruang.orang[1].karakter, null)
    H[0].kirim({ t: 'lobi' }); await sampai(() => H[1].ruang.status === 'lobi'); ;[L, X, lebih, ...H].forEach(x => x.putus())
  }),
  uji('mode menentukan nyawa, dan power up mengirim sisa jedanya', async () => {
    for (const [mode, nyawa] of [['santai', 5], ['gelut', 3]]) {
      const { L, H, tutup } = await mulai(2, 0, mode); assert.equal(H[0].meja.nyawa, nyawa); assert.equal(H[0].meja.mode, mode); assert.equal(L.ruang.cepat, undefined)
      if (mode === 'santai') {
        for (let i = 0; i < 3; i++) lapor(H[0], { garis: 4 }); await sampai(() => L.ronde?.pemain[H[0].ruang.aku].cakra === 100, 3000)
        H[0].kirim({ t: 'skill' }); await sampai(() => L.ronde.pemain[H[0].ruang.aku].jeda > 0, 3000, 'jeda terkirim'); assert.ok(L.ronde.pemain[H[0].ruang.aku].jeda <= 20_000)
      }
      tutup()
    }
  }),
  uji('panduan: ronde baru mulai setelah semua pemain menekan Paham, bot tidak ditunggu', async () => {
    const { kode, kunci } = await buatRuang(), L = sambung(kode, 'layar', kunci); await L.siap
    const H = []; for (let i = 0; i < 2; i++) H.push(await orang(kode, NAMA[i]))
    H[0].kirim({ t: 'atur', mode: 'santai' }); H[0].kirim({ t: 'tambahBot' }); H[0].kirim({ t: 'mulai' }); await sampai(() => H.every(h => h.ruang.status === 'karakter'), 5000, 'pilih karakter')
    H.forEach((h, i) => h.kirim({ t: 'karakter', n: i })); await sampai(() => L.ruang.status === 'panduan', 3000, 'panduan')
    assert.deepEqual(L.ruang.orang.map(o => !!o.paham), [false, false, true])
    H[0].kirim({ t: 'paham' }); await tunggu(400); assert.equal(L.ruang.status, 'panduan'); assert.equal(L.ruang.orang[0].paham, true)
    H[1].kirim({ t: 'paham' }); await sampai(() => H.every(h => h.ruang.status === 'main' && h.meja), 3000, 'main')
    assert.ok(H[0].ruang.hitung > 2000 && H[0].ruang.hitung <= 3000, 'hitung mundur 3 detik: ' + H[0].ruang.hitung); [L, ...H].forEach(x => x.putus())
  }),
  uji('panduan: pemain yang terputus tidak menahan yang lain lebih dari 10 detik', async () => {
    const { kode, kunci } = await buatRuang(), L = sambung(kode, 'layar', kunci); await L.siap
    const H = []; for (let i = 0; i < 2; i++) H.push(await orang(kode, NAMA[i]))
    H[0].kirim({ t: 'mulai' }); await sampai(() => H.every(h => h.ruang.status === 'karakter'), 5000, 'pilih karakter')
    H.forEach((h, i) => h.kirim({ t: 'karakter', n: i })); await sampai(() => L.ruang.status === 'panduan', 3000, 'panduan')
    H[1].putus(); H[0].kirim({ t: 'paham' }); await tunggu(2000); assert.equal(L.ruang.status, 'panduan', 'masih ditunggu sebentar')
    await sampai(() => L.ruang.status === 'main', 12_000, 'jalan tanpa yang terputus'); [L, ...H].forEach(x => x.putus())
  }),
  uji('lapor lalu kirim: lawan diaba-abakan lalu kena setelah 2 detik; data rusak diabaikan', async () => {
    const { L, H, tutup } = await mulai(2), p = H[0].ruang.aku
    H[0].kirim({ t: 'lapor', l: { meja: { ...H[0].meja, papan: 'abc' }, garis: 1, kombo: 0, pusaka: false } }); H[0].kirim({ t: 'skill', ke: 1 }); H[0].kirim({ t: 'kartu', ke: 1 }); H[0].kirim({ t: 'lapor' }); H[0].kirim(null); await tunggu(300)
    assert.equal(L.ronde.pemain[p].candi, 0); assert.equal(kabar(H[1], 'awas').length + kabar(H[1], 'skill').length, 0)
    lapor(H[0], { garis: 2 }); await sampai(() => H[0].aku.simpanan === 2 && L.ronde.pemain[p].candi === 2, 3000, 'garis tercatat')
    H[0].kirim({ t: 'kirim' }); const awas = await sampai(() => kabar(H[1], 'awas')[0], 3000), kena = await sampai(() => kabar(H[1], 'kena')[0], 5000)
    assert.equal(awas.ke, 1); assert.equal(kena.jenis, 'puing'); assert.ok(kena.pada - awas.pada > 1700 && kena.pada - awas.pada < 2700, 'jeda ' + (kena.pada - awas.pada)); await sampai(() => kabar(L, 'kena').length >= 1, 3000, 'layar utama ikut diberi tahu')
    assert.ok(L.ronde.jam > 2000 && L.ronde.sisa < 600_000); tutup()
  }),
  uji('kartu hanya diketahui pemiliknya; chat dibatasi satu tiap 5 detik', async () => {
    const { L, H, tutup } = await mulai(2)
    lapor(H[0], { pusaka: true }); await sampai(() => H[0].aku.kartu, 3000, 'kartu didapat'); await tunggu(1300)
    for (const x of [L, H[1]]) for (const m of x.pesan) assert.ok(!/"kartu":"/.test(JSON.stringify(m)), 'isi kartu bocor: ' + JSON.stringify(m))
    assert.equal(L.ronde.pemain[H[0].ruang.aku].adaKartu, true)
    H[0].kirim({ t: 'chat', i: 2 }); H[0].kirim({ t: 'chat', i: 3 }); H[0].kirim({ t: 'chat', i: 99 }); await tunggu(400); assert.deepEqual(kabar(L, 'chat').map(m => [m.dari, m.i]), [[H[0].ruang.aku, 2]]); tutup()
  }),
  uji('HP terputus lebih dari 5 detik digantikan bot, lalu mengambil alih lagi; layar menyusul', async () => {
    const { kode, kunci, L, H, tutup } = await mulai(2), p = H[1].ruang.aku
    lapor(H[1], { meja: { papan: '.'.repeat(70) + 'aaaaaaaa..', tiga: [1, null, null], pusaka: -1 } }); await tunggu(200); H[1].putus(); L.putus()
    await tunggu(3500); const B = sambung(kode, 'layar', kunci); await sampai(() => B.ronde, 3000, 'layar menyusul'); assert.equal(B.ronde.pemain[p].candi, 0, 'bot bermain sebelum 5 detik')
    await sampai(() => B.ronde.pemain[p].candi >= 1, 6000, 'bot menyelesaikan garis'); assert.ok(B.ronde.jam > 4000)
    const b = sambung(kode, 'hp', H[1].kunci); await sampai(() => b.meja && b.ruang?.aku === p && b.ronde, 3000, 'kembali'); assert.equal(b.ruang.orang[p].ada, true); assert.equal(b.meja.papan, B.ronde.pemain[p].papan); assert.equal(b.meja.tiga.length, 3)
    ;[B, b].forEach(x => x.putus()); tutup()
  }),
  uji('Tukar Sukmo: tawaran hanya ke pemiliknya, lalu meja hidup lagi', async () => {
    const { L, H, tutup } = await mulai(2), p = H[1].ruang.aku
    lapor(H[1], { garis: 12 }); await sampai(() => L.ronde.pemain[p].candi === 12, 3000, 'candi tercatat')
    lapor(H[1], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => H[1].aku.tawar, 3000, 'ditawari')
    assert.deepEqual([H[1].aku.tawar.nyawa, H[1].aku.tawar.candi], [1, 2]); assert.equal(H[0].aku.tawar, null); assert.equal(H[0].ruang.status, 'main'); assert.equal(L.ronde.pemain[p].tanya, true)
    H[1].kirim({ t: 'tukar', ya: true }); await sampai(() => H[1].meja.gugur === false && H[1].meja.nyawa === 1, 3000, 'hidup lagi'); await sampai(() => L.ronde.pemain[p].candi === 2 && !L.ronde.pemain[p].gugur, 3000, 'layar tahu'); tutup()
  }),
  uji('gugur mengakhiri ronde, hasil tersimpan, main lagi memulai ronde baru', async () => {
    const { L, H, tutup } = await mulai(2), p = H[1].ruang.aku, id = H[0].ruang.main
    lapor(H[1], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => H[0].ruang.status === 'selesai', 3000); assert.equal(H[0].ruang.hasil.menang, H[0].ruang.aku); assert.equal(H[0].ruang.hasil.pemain.length, 2); assert.equal(kabar(L, 'usai')[0].menang, H[0].ruang.aku)
    H[1].kirim({ t: 'arwah', arah: 'kiri' }); H[0].kirim({ t: 'lagi' }); await sampai(() => H[0].ruang.status === 'main' && H[0].ruang.main !== id && H[0].meja.gugur === false, 5000, 'ronde baru')
    await sampai(() => H[0].ruang.hitung === 0, 6000); lapor(H[1], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => H[0].ruang.status === 'selesai', 3000); H[0].kirim({ t: 'lobi' }); await sampai(() => H[0].ruang.status === 'lobi'); tutup(); void p
  }),
  uji('arwah: hanya pemain gugur yang bisa menggerakkan, dan hanya layar yang menerima', async () => {
    const { L, H, tutup } = await mulai(3), p = H[2].ruang.aku
    H[2].kirim({ t: 'arwah', arah: 'kiri' }); await tunggu(150); assert.equal(kabar(L, 'arwah').length, 0)
    lapor(H[2], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => L.ronde.pemain[p].gugur, 3000); H[2].kirim({ t: 'arwah', arah: 'kiri' }); H[2].kirim({ t: 'arwah', arah: 'terbang' }); await tunggu(300)
    assert.deepEqual(kabar(L, 'arwah').map(m => [m.p, m.arah]), [[p, 'kiri']]); assert.equal(kabar(H[0], 'arwah').length, 0); tutup()
  }),
  uji('arwah melewati papan: layar pemilik memberi tahu, hanya HP pemilik papan yang menerima', async () => {
    const { L, H, tutup } = await mulai(3), p = H[2].ruang.aku, ke = H[0].ruang.aku, lewat = { t: 'hantu', p, ke, x: .5, y: .25 }
    L.kirim(lewat); await tunggu(150); assert.equal(kabar(H[0], 'hantu').length, 0, 'belum gugur, belum jadi arwah')
    lapor(H[2], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => L.ronde.pemain[p].gugur, 3000)
    H[1].kirim(lewat); L.kirim({ ...lewat, x: 'kiri' }); L.kirim({ ...lewat, ke: p }); await tunggu(150); assert.equal(kabar(H[0], 'hantu').length, 0, 'dari HP atau data rusak diabaikan')
    L.kirim(lewat); L.kirim({ t: 'hantu', p, ke }); await sampai(() => kabar(H[0], 'hantu').length === 2, 2000, 'pemilik papan menerima')
    assert.deepEqual(kabar(H[0], 'hantu').map(m => [m.p, m.x, m.y]), [[p, .5, .25], [p, undefined, undefined]]); assert.equal(kabar(H[1], 'hantu').length, 0); tutup()
  }),
  uji('jeda: jam dan serangan berhenti, dijeda dari layar tuan, ketua boleh melanjutkan, lanjut dengan hitungan 3 detik', async () => {
    const { L, H, tutup } = await mulai(2), q = H[1].ruang.aku
    H[1].kirim({ t: 'jeda' }); await tunggu(200); assert.equal(L.ruang.jeda, false, 'bukan ketua')
    lapor(H[0], { garis: 2 }); await sampai(() => H[0].aku.simpanan === 2, 3000, 'simpanan'); H[0].kirim({ t: 'kirim' }); await sampai(() => kabar(H[1], 'awas')[0], 3000, 'aba-aba')
    L.kirim({ t: 'jeda' }); await sampai(() => H[1].ruang.jeda, 3000, 'dijeda'); const jam = L.ronde.jam
    await tunggu(2800); assert.equal(kabar(H[1], 'kena').length, 0, 'serangan tetap tiba saat jeda')
    lapor(H[1], { garis: 4 }); await tunggu(300); assert.equal(L.ronde.pemain[q].candi, 0, 'laporan saat jeda diterima')
    H[0].kirim({ t: 'lanjutkan' }); await sampai(() => !H[1].ruang.jeda && H[1].ruang.hitung > 2000, 3000, 'hitungan mundur')
    const a = Date.now(), kena = await sampai(() => kabar(H[1], 'kena')[0], 9000, 'tiba setelah lanjut'); assert.ok(kena.pada - a > 2700, 'tiba sebelum hitungan selesai: ' + (kena.pada - a))
    assert.ok(L.ronde.jam - jam < 3000, 'jam ikut berjalan saat jeda: ' + (L.ronde.jam - jam)); tutup()
  }),
  uji('akhiri: dari layar tuan, ronde langsung ditutup ke ruang tunggu', async () => {
    const { L, H, tutup } = await mulai(2)
    H[1].kirim({ t: 'akhiri' }); await tunggu(200); assert.equal(L.ruang.status, 'main')
    L.kirim({ t: 'akhiri' }); await sampai(() => H[1].ruang.status === 'lobi', 3000, 'ruang tunggu'); assert.equal(L.ruang.hasil, null); tutup()
  }),
  uji('lihat pemenang: hanya saat yang masih bermain tinggal bot', async () => {
    const { L, H, tutup } = await mulai(1, 2), saya = H[0].ruang.aku
    await sampai(() => L.ronde, 3000, 'ronde'); assert.equal(L.ronde.tinggalBot, false); L.kirim({ t: 'pemenang' }); await tunggu(300); assert.equal(L.ruang.status, 'main', 'masih ada orang')
    lapor(H[0], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => L.ronde.tinggalBot, 3000, 'tinggal bot'); L.kirim({ t: 'pemenang' })
    await sampai(() => L.ruang.status === 'selesai', 3000, 'hasil'); assert.notEqual(L.ruang.hasil.menang, saya); tutup()
  }),
  uji('pop-up menahan serangan susulan sampai HP korban menutupnya', async () => {
    const { L, H, tutup } = await mulai(2), q = H[1].ruang.aku
    for (let i = 0; i < 3; i++) lapor(H[1], { garis: 4 }); await sampai(() => L.ronde?.pemain[q].cakra === 100, 3000, 'cakra penuh')
    H[1].kirim({ t: 'skill' }); await sampai(() => kabar(H[0], 'skill')[0], 3000, 'power up'); H[1].kirim({ t: 'kirim' })
    await tunggu(3500); assert.equal(kabar(H[0], 'kena').length, 0, 'serangan menembus pop-up')
    H[0].kirim({ t: 'usaiSorot' }); const a = Date.now(), kena = await sampai(() => kabar(H[0], 'kena')[0], 4000, 'tiba setelah ditutup'); assert.ok(kena.pada - a > 1500 && kena.pada - a < 2800, 'jeda ' + (kena.pada - a)); tutup()
  }),
  uji('bot bermain dan menyerang sendiri', async () => {
    const { L, H, tutup } = await mulai(1, 3, 'gelut', true); assert.equal(L.ruang.orang.length, 4); assert.equal(new Set(L.ruang.orang.map(o => o.karakter)).size, 4)
    await sampai(() => L.ronde.pemain.slice(0, 4).filter((o, i) => i !== H[0].ruang.aku && /[a-gp]/i.test(o.papan)).length === 3, 9000, 'semua bot menaruh balok'); tutup()
  }),
]
if (PENUH) await uji('ronde bot penuh sampai usai', async () => {
  // manusia tunggalnya langsung gugur, lalu bot bermain sampai ada pemenang
  const { L, H, tutup } = await mulai(1, 3); lapor(H[0], { meja: { gugur: true, nyawa: 0 } }); await sampai(() => L.ruang.status === 'selesai', 640_000, 'selesai')
  console.log('       hasil:', JSON.stringify(L.ruang.hasil), 'setelah', Math.round(L.ronde.jam / 1000), 'dtk'); assert.ok(L.ruang.hasil.menang === 'seri' || L.ruang.hasil.menang >= 0); tutup()
})
else await Promise.all(cepat())
process.exit()
