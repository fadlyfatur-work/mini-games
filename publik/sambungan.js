// Koneksi ke ruang: menyambung lagi sendiri dan mengukur sinyal. Ping dijawab Cloudflare tanpa membangunkan server.
const JEDA_PING = 3000, SEDANG = 150, LEMAH = 400   // milidetik
/** Halaman ini dibuka admin dari /admin untuk melihat ruang yang sedang berjalan. */
export const MENONTON = new URLSearchParams(location.search).has('admin')
export function sambung({ kode, jenis, kunci, pesan, sinyal = () => {}, terhubung = () => {}, api = 'ruang' }) {
  let ws, gagal = 0, henti = false, dikirim = 0, hilang = 0, ulang; const alamat = MENONTON ? `admin/ws/${api}/${kode}` : `${api}/${kode}/ws?jenis=${jenis}&kunci=${kunci}`
  if (MENONTON) { document.documentElement.classList.add('menonton', `menonton-${api}`); document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/admin/tonton.css' })) }
  const buka = () => {
    clearTimeout(ulang); if (henti) return; ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/${alamat}`); const w = ws; dikirim = hilang = 0
    w.onopen = () => { gagal = 0; terhubung(); ping() }
    w.onmessage = e => { if (w !== ws) return; if (e.data === 'pong') { const ms = Math.round(performance.now() - dikirim); dikirim = hilang = 0; return sinyal(ms < SEDANG ? 3 : ms < LEMAH ? 2 : 1, ms) } const m = JSON.parse(e.data); if (m.t === 'tutup') { henti = true; if (MENONTON) return location.replace('/admin/') } pesan(m) }
    w.onclose = () => { if (w !== ws || henti) return; sinyal(0, null); ulang = setTimeout(buka, Math.min(8000, 500 * 2 ** gagal++)) }
  }
  const ping = () => { if (ws?.readyState !== 1) return; if (dikirim) { sinyal(0, null); if (++hilang >= 2) { const w = ws, tutup = w.onclose; w.onclose = null; w.close(); tutup(); return } } else hilang = 0; dikirim = performance.now(); ws.send('ping') }
  const denyut = setInterval(ping, JEDA_PING); buka()
  document.addEventListener('visibilitychange', () => { if (document.hidden || henti) return; if (ws.readyState > 1) { gagal = 0; buka() } else { dikirim = 0; ping() } })
  return { putus: () => ws.close(), kirim: m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)) }, tutup() { henti = true; clearInterval(denyut); clearTimeout(ulang); ws.close() } }
}
export const simpanan = { ambil(k) { try { return localStorage.getItem(k) } catch { return null } }, taruh(k, v) { try { localStorage.setItem(k, v) } catch { /* mode pribadi: kunci hanya berlaku sampai halaman ditutup */ } } }
/** Pengunjung dihitung sekali sehari per perangkat. Yang disimpan hanya tanggal di peramban ini; server hanya menambah angka. */
function kunjungan() {
  const hari = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10), lalu = simpanan.ambil('kunjung'); if (MENONTON || lalu === hari) return
  simpanan.taruh('kunjung', hari); if (simpanan.ambil('kunjung') !== hari) return
  const q = [lalu ? '' : 'baru', matchMedia('(pointer: coarse) and (max-width: 950px)').matches ? 'hp' : ''].filter(Boolean).join('&'); fetch('/api/kunjung' + (q && `?${q}`), { method: 'POST', keepalive: true }).catch(() => {})
}
kunjungan()
export function kunciUntuk(nama) { let k = simpanan.ambil(nama); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); simpanan.taruh(nama, k) } return k }
/** Halaman yang dibiarkan terbuka tetap memakai berkas lama walaupun server sudah diperbarui. Fungsi yang dikembalikan memuat ulang halaman bila salah satu berkasnya berubah. */
export function penjagaVersi(...berkas) {
  const tanda = () => Promise.all(berkas.map(b => fetch(b, { method: 'HEAD', cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.headers.get('etag') }))).then(L => L.join()).catch(() => null), awal = tanda()
  return async () => { const [a, b] = [await awal, await tanda()]; if (a && b && a !== b) location.reload() }
}
/** Layar tidak padam selama bermain, bila perambannya mengizinkan. */
export function tetapMenyala() { const minta = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}) }; minta(); document.addEventListener('visibilitychange', minta) }
const TAUTAN = { gabung: 'Tautan main', nonton: 'Tautan nonton' }, LOKAL = ['localhost', '127.0.0.1'].includes(location.hostname)
let hilang
function kabar(teks, ms) { let k = document.getElementById('kabar'); if (!k) { k = document.createElement('div'); k.id = 'kabar'; k.setAttribute('role', 'status'); document.body.append(k) } k.textContent = teks; k.classList.add('tampil'); clearTimeout(hilang); hilang = setTimeout(() => k.classList.remove('tampil'), ms) }
/** jenis: gabung untuk ikut bermain, nonton untuk hanya melihat papan. */
export async function salinTautan(jenis, kode) {
  const url = `${location.origin}/${jenis}/${kode}`; let ok = false
  try { await navigator.clipboard.writeText(url); ok = true } catch {   // alamat http di WiFi rumah tidak punya navigator.clipboard
    const fokus = document.activeElement, t = document.createElement('textarea'); t.value = url; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); fokus?.focus()
  }
  if (!ok) kabar(`Tidak bisa menyalin otomatis. Salin sendiri: ${url}`, 15000)
  else kabar(`${TAUTAN[jenis]} disalin.${LOKAL ? ' Alamat localhost hanya bisa dibuka di komputer ini.' : ''}`, LOKAL ? 7000 : 3500)
}

// ---------- ganti game dengan kode yang sama ----------
export const GAME_PINDAH = {
  ular: { nama: 'Ular Tangga Nusantara', hp: k => `/gabung/${k}`, layar: k => `/layar/${k}`, tonton: k => `/nonton/${k}?admin`, kunci: 'layar:' },
  candi: { nama: 'Adu Candi', hp: k => `/adu-candi/gabung/${k}`, layar: k => `/adu-candi/layar/${k}`, tonton: k => `/adu-candi/layar/${k}?admin`, kunci: 'candi-layar:' },
  petasan: { nama: 'Perang Petasan', hp: k => `/perang-petasan/gabung/${k}`, layar: k => `/perang-petasan/?kode=${k}`, tonton: k => `/perang-petasan/?kode=${k}&admin`, kunci: 'petasan:' },
}
/** Layar ikut pindah. Kuncinya sama di game tujuan, jadi tetap menjadi tuan rumah. */
export function pindahLayar(dari, ke, kode) { if (MENONTON) return location.replace(GAME_PINDAH[ke].tonton(kode)); const k = simpanan.ambil(GAME_PINDAH[dari].kunci + kode); if (k) simpanan.taruh(GAME_PINDAH[ke].kunci + kode, k); location.assign(GAME_PINDAH[ke].layar(kode)) }
/** HP ikut pindah; yang sudah duduk bergabung lagi sendiri dengan nama yang sama. */
export function pindahHp(ke, kode, nama) { try { if (nama) sessionStorage.setItem('pindah', JSON.stringify({ kode, nama })) } catch { /* tanpa penyimpanan: nama diisi lagi */ } location.assign(GAME_PINDAH[ke].hp(kode)) }
export function namaPindahan(kode) { try { const p = JSON.parse(sessionStorage.getItem('pindah')); if (p?.kode !== kode) return ''; sessionStorage.removeItem('pindah'); return p.nama } catch { return '' } }
