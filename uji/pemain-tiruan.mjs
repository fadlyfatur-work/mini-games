// Pemain dan layar tiruan lewat WebSocket sungguhan, dipakai uji server.
export const ALAMAT = process.env.ALAMAT ?? 'http://localhost:8787'
export const tunggu = ms => new Promise(r => setTimeout(r, ms))
export async function buatRuang() { return (await fetch(ALAMAT + '/api/ruang', { method: 'POST' })).json() }
export function sambung(kode, jenis, kunci) {
  const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/ruang/${kode}/ws?jenis=${jenis}&kunci=${kunci}`), o = { ws, pesan: [], ruang: null, keadaan: null, dengar: () => {}, kirim: m => ws.readyState === 1 && ws.send(JSON.stringify(m)), putus() { clearInterval(o.denyut); ws.close() } }
  ws.onmessage = e => { if (e.data === 'pong') { o.pong = (o.pong ?? 0) + 1; return } const m = JSON.parse(e.data); o.pesan.push(m); if (m.t === 'ruang') o.ruang = m; if (m.t === 'keadaan') o.keadaan = m; o.dengar(m) }
  o.denyut = setInterval(() => ws.readyState === 1 && ws.send('ping'), 3000); o.siap = new Promise(r => { ws.onopen = r }); o.tutup = new Promise(r => { ws.onclose = r }); return o
}
/** Layar yang langsung menganggap animasi selesai. */
export function layar(kode, kunci, jeda = 0) { const o = sambung(kode, 'layar', kunci); o.dengar = m => { if (m.t === 'babak' || (m.t === 'papan' && m.sisa === null)) setTimeout(() => o.kirim({ t: 'selesai', no: m.no }), jeda) }; return o }
const pilih = L => L[Math.floor(Math.random() * L.length)]
export function jawaban(t) {
  const kocok = () => ({ a: 'kocok', tenaga: pilih(['lemah', 'sedang', 'kuat']) })
  if (t.jenis === 'giliran') { const k = t.kartu.find(k => k.bisa); return k && Math.random() < 0.7 ? { a: 'kartu', i: k.i, ...(k.sasaran.length ? { sasaran: pilih(k.sasaran) } : {}) } : kocok() }
  return { kocok, misteri: () => t.bisa && !t.penuh && Math.random() < 0.5 ? { a: 'pakai' } : (t.penuh || !t.bisa) && Math.random() < 0.5 ? { a: 'buang' } : t.penuh ? { a: 'ganti', i: 0 } : { a: 'simpan' }, intip: () => ({ a: 'selesai' }), sasaran: () => ({ a: 'sasaran', sasaran: pilih(t.sasaran) }), tahan: () => ({ a: 'tahan', id: pilih(['payung', 'cermin']) }), landmark: () => ({ a: 'pilih', n: pilih(t.pilihan) }), kgb: () => ({ a: 'kgb', t: pilih(['batu', 'gunting', 'kertas']) }), otak: () => ({ a: 'otak', i: Math.floor(Math.random() * 4) }) }[t.jenis]()
}
/** HP yang menjawab semua pertanyaannya setelah jeda. */
export function hp(kode, kunci, nama, jeda = 0) {
  const o = sambung(kode, 'hp', kunci); o.nama = nama; o.jeda = jeda
  o.dengar = m => {
    if (m.t !== 'keadaan' || !m.tanya || m.sisa === null || o.diam) return; const i = o.ruang.aku, t = m.tanya; if (!t.pemain.includes(i) || m.jawabku) return
    if (t.jenis === 'cepat' && o.tanpaKetuk) return; if (t.jenis === 'cepat') { let n = 0; const j = setInterval(() => { if (o.keadaan?.no !== m.no || n++ > 60 || o.selesaiCepat === m.no) return clearInterval(j); o.kirim({ t: 'ketuk', no: m.no, n: 1 + i % 3 }) }, 120) } else setTimeout(() => o.kirim({ t: 'jawab', no: m.no, j: jawaban(t) }), o.jeda)
  }
  return o
}
export const kunciBaru = () => crypto.randomUUID()
export async function sampai(f, ms = 15000, ket = '') { const a = Date.now(); while (Date.now() - a < ms) { const v = f(); if (v) return v; await tunggu(20) } throw new Error('Tidak tercapai: ' + (ket || f)) }
/** Buka ruang dengan n pemain sampai permainan mulai. */
export async function mulai(n, { mode = 'santai', detik, layarLain = 0, jeda = 0 } = {}) {
  const { kode, kunci } = await buatRuang(), L = [layar(kode, kunci), ...Array.from({ length: layarLain }, () => layar(kode, 'lain', 60))]; await Promise.all(L.map(x => x.siap))
  const H = []; for (let i = 0; i < n; i++) { const h = hp(kode, kunciBaru(), ['Ayah', 'Ibu', 'Dina', 'Raka', 'Sari'][i], jeda); await h.siap; h.kirim({ t: 'gabung', nama: h.nama }); H.push(h); await sampai(() => h.ruang?.aku === i) }
  H[0].kirim({ t: 'atur', mode, detik }); H[0].kirim({ t: 'mulai' }); await sampai(() => H.every(h => h.ruang.status === 'karakter')); H.forEach((h, i) => h.kirim({ t: 'karakter', n: i * 2 % 9 })); await sampai(() => H[0].ruang.status === 'main')
  return { kode, kunci, L, H }
}
