// Uji server. Perlu `npm run dev` yang sedang berjalan.
import assert from 'node:assert/strict'
import { ALAMAT, buatRuang, hp, kunciBaru, layar, mulai, sambung, sampai, tunggu } from './pemain-tiruan.mjs'
const SARING = process.argv[2]   // node uji/server.mjs "gelut 5" menjalankan yang cocok saja
const uji = async (nama, f) => { if (SARING && !nama.includes(SARING)) return; const a = Date.now(); try { await f(); console.log(`lolos  ${nama} (${((Date.now() - a) / 1000).toFixed(1)} dtk)`) } catch (e) { console.log(`GAGAL  ${nama}\n`, e); process.exitCode = 1 } }

const semua = [
  uji('kartu tahan: isinya langsung dikirim ke pemiliknya saja, dan hanya dari layar utama', async () => {
    let dapat = 0; for (let n = 0; n < 6 && dapat < 2; n++) {
      const { L, H } = await mulai(4, { layarLain: 1 }), asli = L[0].dengar, tamu = L[1].dengar, tunggal = m => m.t === 'babak' && m.kejadian.find((k, i) => k.j === 'kotak' && m.kejadian[i + 1]?.j === 'simpan')
      L[1].dengar = m => { if (tunggal(m)) L[1].kirim({ t: 'dapat', no: m.no, p: (tunggal(m).p + 1) % 4 }); tamu(m) }
      L[0].dengar = m => { if (tunggal(m)) { L[0].kirim({ t: 'dapat', no: m.no, p: (tunggal(m).p + 1) % 4 }); L[0].kirim({ t: 'dapat', no: m.no, p: tunggal(m).p }) } asli(m) }
      const usai = Date.now() + 7000; await sampai(() => Date.now() > usai || H[0].ruang.status === 'selesai' || H.some(h => h.pesan.some(m => m.t === 'dapat')), 9000); await tunggu(300)
      for (const h of H) for (const [n, m] of h.pesan.entries()) if (m.t === 'dapat') { dapat++; const k = h.pesan.slice(n).find(x => x.t === 'keadaan'); assert.ok(['payung', 'cermin', 'penawar'].includes(m.kartu)); assert.ok(k.kejadian.some(x => x.j === 'simpan' && x.p === h.ruang.aku), 'dikirim ke pemain yang salah'); assert.ok(k.kejadian.some(x => x.j === 'kartuku' && x.kartu.at(-1) === m.kartu)) }
      ;[...L, ...H].forEach(x => x.putus())
    } assert.ok(dapat > 0, 'tidak ada kartu tahan yang didapat selama uji')
  }),
  uji('lobi: nama kembar, ruang penuh, pengaturan hanya untuk ketua dan layar pembuat', async () => {
    const { kode, kunci } = await buatRuang(), L = layar(kode, kunci), X = layar(kode, 'orang-lain'), H = []; await Promise.all([L.siap, X.siap])
    for (const n of ['Ayah', 'Ibu', 'Dina', 'Raka', 'Sari']) { const h = hp(kode, kunciBaru(), n); await h.siap; h.kirim({ t: 'gabung', nama: n }); await sampai(() => h.ruang?.aku >= 0); H.push(h) }
    const lebih = hp(kode, kunciBaru(), 'Budi'); await lebih.siap; lebih.kirim({ t: 'gabung', nama: 'Budi' }); await sampai(() => lebih.pesan.some(m => m.t === 'tolak' && /penuh/.test(m.sebab)))
    H[1].kirim({ t: 'gabung', nama: 'ayah' }); await sampai(() => H[1].pesan.some(m => m.t === 'tolak' && /sudah dipakai/.test(m.sebab)))
    H[1].kirim({ t: 'atur', mode: 'gelut' }); X.kirim({ t: 'atur', mode: 'gelut' }); await tunggu(150); assert.equal(L.ruang.mode, 'santai')
    H[0].kirim({ t: 'atur', mode: 'gelut' }); await sampai(() => L.ruang.mode === 'gelut'); assert.equal(L.ruang.detik, 15); H[0].kirim({ t: 'atur', detik: 30 }); L.kirim({ t: 'atur', detik: 10 }); await sampai(() => H[4].ruang.detik === 10)
    assert.equal(L.ruang.tuan, true); assert.equal(X.ruang.tuan, false); assert.ok(!JSON.stringify([...L.pesan, ...H.flatMap(h => h.pesan)]).includes('kunci'))
    H[0].kirim({ t: 'mulai' }); await sampai(() => H[1].ruang.status === 'karakter'); H[0].kirim({ t: 'karakter', n: 3 }); await sampai(() => H[1].ruang.orang[0].karakter === 3); H[1].kirim({ t: 'karakter', n: 3 }); await tunggu(150); assert.equal(H[1].ruang.orang[1].karakter, null)
    ;[L, X, lebih, ...H].forEach(x => x.putus())
  }),
  uji('alamat salah, kode tidak ada, dan asal situs lain ditolak', async () => {
    assert.equal((await fetch(ALAMAT + '/api/ruang/12/ws')).status, 400); assert.deepEqual(await (await fetch(ALAMAT + '/api/ruang/ZZZZ')).json(), { ada: false }); assert.equal((await fetch(ALAMAT + '/api/ruang', { method: 'POST', headers: { origin: 'https://contoh.test' } })).status, 403)
    const h = sambung('ZZZZ', 'hp', kunciBaru()); await sampai(() => h.pesan.some(m => m.t === 'tutup' && m.sebab === 'tidakAda')); h.putus()
  }),
  ...['santai', 'gelut'].flatMap(mode => [2, 5].map(n => uji(`permainan penuh ${mode} ${n} pemain dengan 2 layar: selesai, sama di semua layar, kartu tetap rahasia`, async () => {
    const { L, H } = await mulai(n, { mode, layarLain: 1 }); await sampai(() => H.every(h => h.ruang.status === 'selesai' && h.keadaan.s.urutan), 80000, 'selesai').catch(e => { const r = h => h.pesan.slice(-4).map(m => [m.t, m.no, m.tanya?.jenis, m.tanya?.pemain?.join(), m.sisa, m.jawabku?.a, m.dorong].filter(x => x !== undefined).join(' ')); throw new Error(e.message + JSON.stringify({ layar: L.map(l => [l.ws.readyState, ...r(l)]), hp: H.map(h => [h.ws.readyState, h.ruang.status, ...r(h)]) }, null, 1)) })
    const kej = l => l.pesan.filter(m => m.t === 'babak').map(m => [m.no, m.kejadian]); assert.deepEqual(kej(L[0]), kej(L[1])); assert.ok(L[0].pesan.filter(m => m.t === 'babak').every((m, i) => m.no === i + 1))
    for (const l of L) for (const m of l.pesan) { assert.ok(!(m.kejadian ?? []).some(k => k.untuk !== undefined), 'kejadian rahasia sampai ke layar'); if (m.tanya?.jenis === 'giliran') assert.deepEqual(m.tanya.kartu, []); if (m.tanya?.jenis === 'misteri') assert.equal(m.tanya.kartu, undefined); assert.equal(m.tanya?.isi, undefined, 'isi petak Monas sampai ke layar') }
    for (const h of H) for (const m of h.pesan) { const i = h.ruang.aku; assert.ok(!(m.kejadian ?? []).some(k => k.untuk !== undefined && k.untuk !== i), 'kartu orang lain sampai ke HP'); if (m.tanya?.jenis === 'misteri' && !m.tanya.pemain.includes(i)) assert.equal(m.tanya.kartu, undefined); if (m.tanya?.landmark === 2) assert.equal(!!m.tanya.isi, m.tanya.pemain.includes(i), 'isi petak Monas hanya untuk pemakainya') }
    const u = H[0].keadaan.s.urutan; assert.equal(new Set(u).size, n); H[0].kirim({ t: 'lagi' }); await sampai(() => H[0].ruang.status === 'main'); ;[...L, ...H].forEach(x => x.putus())
  }))),
  uji('HP terputus dimainkan otomatis, lalu bisa masuk lagi dengan HP yang sama', async () => {
    const { kode, L, H } = await mulai(2, { jeda: 30 }), p = H[1].ruang.aku; const k = new URL(H[1].ws.url).searchParams.get('kunci'); await sampai(() => H[0].keadaan?.no > 3); H[1].putus(); await sampai(() => L[0].ruang.orang[p].ada === false)
    const no = H[0].keadaan.no; await sampai(() => H[0].pesan.some(m => m.t === 'keadaan' && m.no > no && m.tanya?.pemain.includes(p)), 60000); const kini = H[0].keadaan.no; await sampai(() => H[0].keadaan.no > kini + 3, 60000)
    const b = hp(kode, k, 'Ibu'); await sampai(() => b.ruang?.aku === p && (b.keadaan || b.pesan.some(m => m.t === 'putar'))); assert.equal(b.ruang.orang[p].ada, true); ;[...L, H[0], b].forEach(x => x.putus())
  }),
  uji('keluar saat bermain: sistem langsung menggantikan, ketua berpindah, lalu kembali dan sinkron', async () => {
    const { kode, L, H } = await mulai(3, { jeda: 30 }), p = H[0].ruang.aku, k = new URL(H[0].ws.url).searchParams.get('kunci'); await sampai(() => H[0].keadaan?.no > 3); const no = H[0].keadaan.no, main = H[0].ruang.main; H[0].kirim({ t: 'keluar' })
    await sampai(() => H[1].ruang.orang[p].keluar && !H[1].ruang.orang[p].ada); assert.equal(H[1].ruang.ketua, H[1].ruang.aku); await sampai(() => H[1].pesan.filter(m => m.t === 'keadaan' && m.no > no && m.tanya?.pemain.includes(p)).length > 1, 60000)
    const b = hp(kode, k, 'Ayah'); b.diam = true; await sampai(() => b.ruang?.aku === p); b.kirim({ t: 'sinkron', main, no }); const s = await sampai(() => b.pesan.find(m => m.t === 'susul')); assert.equal(b.ruang.ketua, p); assert.equal(b.ruang.orang[p].keluar, false); assert.ok(s.sistem >= 1, 'sistem ' + s.sistem)
    // kejadian susulan harus sama dengan yang ditayangkan di layar, tanpa kartu rahasia
    const tayang = L[0].pesan.filter(m => m.t === 'babak' && m.no > no && m.no <= s.no).flatMap(m => m.kejadian); assert.deepEqual(s.kejadian, tayang.slice(-80)); b.kirim({ t: 'sinkron', main: 'permainan-lain', no: 1 }); await sampai(() => b.pesan.filter(m => m.t === 'susul').length === 2); assert.deepEqual(b.pesan.filter(m => m.t === 'susul')[1].kejadian, []); ;[...L, H[1], H[2], b].forEach(x => x.putus())
  }),
  uji('waktu habis: dadu dilempar otomatis', async () => {
    const { L, H } = await mulai(2, { mode: 'gelut', detik: 10 }); H.forEach(h => { h.diam = true }); await sampai(() => H[0].keadaan?.sisa); const no = H[0].keadaan.no, a = Date.now(); await sampai(() => H[0].keadaan.no > no, 14000); assert.ok(Date.now() - a > 9000 && Date.now() - a < 12500, `${Date.now() - a}`); ;[...L, ...H].forEach(x => x.putus())
  }),
  uji('layar utama hilang: permainan menunggu, lanjut saat layar kembali', async () => {
    const { kode, L, H } = await mulai(2, { jeda: 30 }); await sampai(() => H[0].keadaan?.no > 2); L[0].putus(); await tunggu(400); const no = L[0].pesan.filter(m => m.t === 'babak').at(-1).no; const terakhir = Math.max(...H.map(h => h.pesan.filter(m => m.no).at(-1).no)); await tunggu(1500)
    assert.equal(Math.max(...H.map(h => h.pesan.filter(m => m.no).at(-1).no)), terakhir); assert.ok(H.some(h => h.pesan.at(-1).jeda || h.ruang.adaLayar === false)); const b = layar(kode, 'baru'); await sampai(() => H[0].keadaan.no > no + 2); assert.ok(b.pesan.some(m => m.t === 'papan')); ;[b, ...H].forEach(x => x.putus())
  }),
  uji('urutan main diacak tiap permainan, ketua tetap', async () => {
    const { kode, kunci } = await buatRuang(), L = layar(kode, kunci), h = hp(kode, kunciBaru(), 'Ayah'); await Promise.all([L.siap, h.siap]); h.kirim({ t: 'gabung', nama: 'Ayah' }); await sampai(() => h.ruang?.aku === 0); for (let i = 0; i < 4; i++) h.kirim({ t: 'tambahBot' }); const urut = new Set()
    for (let i = 0; i < 6; i++) { h.kirim({ t: 'mulai' }); await sampai(() => h.ruang.status === 'karakter'); h.kirim({ t: 'karakter', n: 1 }); await sampai(() => h.ruang.status === 'main'); urut.add(h.ruang.orang.map(o => o.nama).join()); assert.equal(h.ruang.orang.length, 5); assert.equal(h.ruang.orang[h.ruang.aku].nama, 'Ayah'); assert.equal(h.ruang.ketua, h.ruang.aku); h.kirim({ t: 'jeda' }); L.kirim({ t: 'akhiri' }); await sampai(() => h.ruang.status === 'lobi') }
    assert.ok(urut.size >= 4, [...urut].join(' | ')); L.putus(); h.putus()
  }),
  uji('jeda: hanya ketua dan layar pembuat, waktu berhenti, jawaban ditolak, lalu lanjut setelah 3 detik', async () => {
    const { kode, L, H } = await mulai(2, { mode: 'gelut', detik: 10, layarLain: 1 }), X = L[1]; H.forEach(h => { h.diam = true }); await sampai(() => H[0].keadaan?.sisa); const giliran = H[0].keadaan.tanya.pemain[0], lain = H[1], G = () => H.find(h => h.ruang.aku === giliran); await tunggu(2000)
    lain.kirim({ t: 'jeda' }); X.kirim({ t: 'jeda' }); await tunggu(200); assert.ok(!L[0].ruang.jeda, 'dijeda oleh yang tidak berhak'); H[0].kirim({ t: 'jeda' }); await sampai(() => [...L, ...H].every(x => x.ruang.jeda)); const no = H[0].keadaan.no
    const baru = hp(kode, new URL(H[1].ws.url).searchParams.get('kunci'), 'Ibu'); baru.diam = true; await sampai(() => baru.keadaan); assert.ok(baru.keadaan.sisa > 7000 && baru.keadaan.sisa < 8300, 'sisa ' + baru.keadaan.sisa); assert.equal(baru.ruang.jeda, true)
    H[1] = baru; const n = G().pesan.length; G().kirim({ t: 'jawab', no, j: { a: 'kocok' } }); await sampai(() => G().pesan.slice(n).some(m => m.t === 'keadaan' && m.jawabku === null)); await tunggu(11000); assert.equal(H[0].keadaan.no, no, 'waktu tetap berjalan selama jeda')
    L[0].kirim({ t: 'lanjutkan' }); await sampai(() => H.every(h => !h.ruang.jeda && h.ruang.hitung > 2500)); G().kirim({ t: 'jawab', no, j: { a: 'kocok' } }); await tunggu(2500); assert.equal(H[0].keadaan.no, no, 'jawaban diterima selama hitungan mundur')
    await tunggu(700); const a = Date.now(); await sampai(() => H[0].keadaan.no > no, 12000, 'waktu habis setelah jeda'); assert.ok(Date.now() - a > 6500 && Date.now() - a < 9500, `${Date.now() - a}`)
    H[0].kirim({ t: 'jeda' }); await sampai(() => L[0].ruang.jeda); L[0].kirim({ t: 'lanjutkan' }); await sampai(() => L[0].ruang.hitung > 0); L[0].kirim({ t: 'jeda' }); await sampai(() => L[0].ruang.jeda); L[0].kirim({ t: 'lanjutkan' }); H[1].diam = H[0].diam = false; const m = H[0].keadaan.no; await sampai(() => H[0].keadaan.no > m, 20000, 'lanjut setelah jeda kedua'); [...L, ...H].forEach(x => x.putus())
  }),
  uji('jeda saat papan bergerak, lalu bot dan hitungan mundur awal', async () => {
    const { kode, kunci } = await buatRuang(), L = sambung(kode, 'layar', kunci), h = hp(kode, kunciBaru(), 'Ayah'); await Promise.all([L.siap, h.siap]); h.kirim({ t: 'gabung', nama: 'Ayah' }); await sampai(() => h.ruang?.aku === 0); h.kirim({ t: 'tambahBot' }); h.kirim({ t: 'mulai' }); await sampai(() => h.ruang.status === 'karakter'); h.kirim({ t: 'karakter', n: 1 })
    const b = await sampai(() => L.pesan.find(m => m.t === 'babak')); L.kirim({ t: 'mundur', no: 1 }); await sampai(() => h.pesan.some(m => m.t === 'mundur')); h.kirim({ t: 'jeda' }); await sampai(() => L.ruang.jeda); L.kirim({ t: 'selesai', no: b.no }); await tunggu(500); assert.ok(!h.keadaan, 'pertanyaan terbuka selama jeda')
    h.kirim({ t: 'lanjutkan' }); await tunggu(2500); assert.ok(!h.keadaan); await sampai(() => h.keadaan, 3000); L.kirim({ t: 'terbuka', no: 1, n: 5 }); await tunggu(100); assert.ok(!h.pesan.some(m => m.t === 'terbuka')); [L, h].forEach(x => x.putus())
  }),
  uji('peta HP: jalur gelut yang terbuka di layar utama langsung dikabarkan', async () => {
    const { L, H } = await mulai(4, { mode: 'gelut', layarLain: 1 }), asli = L[0].dengar, tamu = L[1].dengar, kabar = m => { if (m.t !== 'babak') return []; return m.kejadian.filter(k => k.j === 'ular' || k.j === 'tangga').map(k => k.dari) }; let ada = 0, palsu = 0
    L[1].dengar = m => { for (const n of kabar(m)) L[1].kirim({ t: 'terbuka', no: m.no, n }); tamu(m) }; L[0].dengar = m => { for (const n of kabar(m)) { ada++; L[0].kirim({ t: 'terbuka', no: m.no, n }) } if (m.t === 'babak' && !m.s.terbuka.includes(77)) { palsu++; L[0].kirim({ t: 'terbuka', no: m.no, n: 77 }) } asli(m) }
    await sampai(() => ada > 3 || H[0].ruang.status === 'selesai', 20000); await tunggu(200); const T = H[0].pesan.filter(m => m.t === 'terbuka'); assert.ok(ada > 0 && palsu > 0); assert.equal(T.length, ada, 'jumlah kabar'); assert.ok(T.every(m => m.n !== 77)); [...L, ...H].forEach(x => x.putus())
  }),
  uji('hasil duel: diteruskan ke HP sebelum babaknya berakhir', async () => {
    let ada = 0; await Promise.all(Array.from({ length: 6 }, async () => {
      const { L, H } = await mulai(4, { mode: 'gelut' }), asli = L[0].dengar; L[0].dengar = m => { if (m.t === 'babak') { const i = m.kejadian.findIndex(k => k.j === 'duelSelesai'); if (i >= 0) { ada++; L[0].kirim({ t: 'sorot', no: m.no, i }) } } asli(m) }
      const usai = Date.now() + 15000; await sampai(() => Date.now() > usai || H[0].ruang.status === 'selesai', 17000); await tunggu(200)
      for (const h of H) { const S = [...h.pesan.entries()].filter(([, m]) => m.t === 'sorot' && m.k.j === 'duelSelesai'); for (const [n, m] of S) assert.deepEqual(h.pesan.slice(n).find(x => x.t === 'keadaan')?.kejadian.find(k => k.j === 'duelSelesai') ?? m.k, m.k); assert.equal(S.length, L[0].pesan.filter(m => m.t === 'babak' && m.kejadian.some(k => k.j === 'duelSelesai')).length, 'jumlah kabar') }
      ;[...L, ...H].forEach(x => x.putus())
    })); console.log('       duel:', ada); assert.ok(ada > 0, 'tidak ada duel selama uji')
  }),
  uji('bot: satu orang melawan 4 bot, orang baru menggantikan bot, penonton tidak bisa mengatur dan tidak menahan permainan', async () => {
    const { kode, kunci } = await buatRuang(), L = layar(kode, kunci), X = sambung(kode, 'layar', 'penonton'); await Promise.all([L.siap, X.siap])
    for (let i = 0; i < 6; i++) L.kirim({ t: 'tambahBot' }); await sampai(() => L.ruang?.orang.length === 4); X.kirim({ t: 'hapusBot', nama: L.ruang.orang[0].nama }); L.kirim({ t: 'mulai' }); await tunggu(150); assert.equal(L.ruang.orang.length, 4); assert.equal(L.ruang.status, 'lobi'); assert.equal(L.ruang.ketua, -1); assert.equal(X.ruang.tuan, false)
    const h = hp(kode, kunciBaru(), 'Ayah'); await h.siap; h.kirim({ t: 'gabung', nama: 'Ayah' }); await sampai(() => h.ruang?.aku === 4); assert.equal(h.ruang.ketua, 4); assert.ok(h.ruang.orang.slice(0, 4).every(o => o.bot && o.ada))
    const b = hp(kode, kunciBaru(), 'Ibu'); await b.siap; b.kirim({ t: 'gabung', nama: 'Ibu' }); await sampai(() => b.ruang?.aku === 4 && b.ruang.orang.length === 5 && b.ruang.orang[3].nama === 'Ayah'); b.kirim({ t: 'keluar' }); await sampai(() => h.ruang.orang.length === 4); h.kirim({ t: 'tambahBot' }); await sampai(() => h.ruang.orang.length === 5)
    h.kirim({ t: 'atur', mode: 'gelut', detik: 10 }); h.kirim({ t: 'mulai' }); await sampai(() => h.ruang.status === 'karakter'); h.kirim({ t: 'karakter', n: 2 }); await sampai(() => h.ruang.status === 'main'); assert.equal(new Set(h.ruang.orang.map(o => o.karakter)).size, 5)
    await sampai(() => h.keadaan?.no >= 6, 45000); const a = Date.now(), no = h.keadaan.no; await sampai(() => h.keadaan.no >= no + 5, 40000); console.log(`       bot: ${((Date.now() - a) / 5000).toFixed(1)} detik per babak, penonton diam`); assert.ok((Date.now() - a) / 5 < 5000, 'penonton menahan permainan'); ;[L, X, h, b].forEach(x => x.putus())
  }),
  uji('bot di Uji Cepat: meter bergerak dan duel selesai walaupun lawannya diam', async () => {
    let cukup = false   // duel jenis ini kebetulan, jadi banyak ruang dijalankan bersama sampai satu menemukannya
    const hasil = await Promise.all(Array.from({ length: 40 }, async () => {
      const { kode, kunci } = await buatRuang(), L = layar(kode, kunci); await L.siap; const h = hp(kode, kunciBaru(), 'Ayah'); h.tanpaKetuk = true; await h.siap; h.kirim({ t: 'gabung', nama: 'Ayah' }); await sampai(() => h.ruang?.aku === 0); for (let i = 0; i < 3; i++) h.kirim({ t: 'tambahBot' }); h.kirim({ t: 'atur', mode: 'gelut', detik: 10 }); h.kirim({ t: 'mulai' }); await sampai(() => h.ruang.status === 'karakter'); h.kirim({ t: 'karakter', n: 2 })
      const a = Date.now(); while (!cukup && Date.now() - a < 65000 && h.ruang.status !== 'selesai') { await tunggu(200); const i = L.pesan.findIndex(m => m.t === 'meter'); if (i >= 0 && L.pesan.slice(i).some(m => m.t === 'babak' && m.kejadian.some(k => k.j === 'duelSelesai'))) { cukup = true; [L, h].forEach(x => x.putus()); return L.pesan.filter(m => m.t === 'meter').length } } [L, h].forEach(x => x.putus()); return 0
    })); console.log('       pembaruan meter:', hasil.filter(Boolean).join(', ')); assert.ok(hasil.some(n => n >= 3), 'tidak ada Uji Cepat dalam 60 detik')
  }),
]
await Promise.all(semua); process.exit()
