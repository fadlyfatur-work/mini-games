// Lapisan duel untuk layar utama: roda pemilih permainan, panel kedua pemain, dan tiga permainannya.
// Hanya menggambar di kanvas 2D (tinggi 720 satuan); bidak 3D tetap terlihat di tengah. Dipakai adegan.js.
const TINTA = '#2E1F16', ALAS = '#FFF6E0', EMAS = '#F2B632', BENAR = '#2F7A35', SALAH = '#B3321F', H = 720
export const PERMAINAN = { kgb: 'Kertas, Gunting, Batu', otak: 'Uji Otak', cepat: 'Uji Cepat' }
const WARNA_RODA = { kgb: '#F7C9B8', otak: '#BFDDF2', cepat: '#CBE6B4' }

function kotak(g, x, y, w, h, r, isi, tebal = 5, garis = TINTA) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = isi; g.fill(); if (tebal) { g.lineWidth = tebal; g.strokeStyle = garis; g.stroke() } }
function tulis(g, t, x, y, s, { warna = TINTA, rata = 'center', maks } = {}) { g.font = `${s}px "Lilita One"`; if (maks) while (g.measureText(t).width > maks && s > 14) g.font = `${--s}px "Lilita One"`; g.textAlign = rata; g.textBaseline = 'middle'; g.fillStyle = warna; g.fillText(t, x, y) }

// benda pilihan, berpusat di (0, 0) dan muat dalam jari-jari 60
const BENDA = {
  kertas(g) { g.rotate(-0.12); kotak(g, -42, -54, 84, 108, 8, '#FFFFFF', 6); g.strokeStyle = '#8FB4CF'; g.lineWidth = 5; for (const y of [-28, -8, 12, 32]) { g.beginPath(); g.moveTo(-26, y); g.lineTo(y === 32 ? 6 : 26, y); g.stroke() } },
  gunting(g) {
    for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.3); g.beginPath(); g.moveTo(-7, 8); g.lineTo(-5, -56); g.quadraticCurveTo(7, -46, 8, 8); g.closePath(); g.fillStyle = '#D5DEE3'; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke(); g.restore() }
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 21, 34, 15, 20, s * -0.35, 0, 7); g.lineWidth = 21; g.strokeStyle = TINTA; g.stroke(); g.lineWidth = 11; g.strokeStyle = '#D9553B'; g.stroke() }
    g.beginPath(); g.arc(0, 6, 6, 0, 7); g.fillStyle = TINTA; g.fill()
  },
  batu(g) { g.beginPath(); g.moveTo(-52, 22); g.quadraticCurveTo(-58, -18, -26, -34); g.quadraticCurveTo(6, -52, 34, -30); g.quadraticCurveTo(60, -8, 52, 24); g.quadraticCurveTo(44, 44, 0, 44); g.quadraticCurveTo(-46, 44, -52, 22); g.closePath(); g.fillStyle = '#9A958C'; g.fill(); g.lineWidth = 6; g.strokeStyle = TINTA; g.stroke(); g.beginPath(); g.moveTo(-30, -14); g.quadraticCurveTo(-8, -32, 16, -26); g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#C9C5BC'; g.stroke() },
  tanya(g) { tulis(g, '?', 0, 4, 110, { warna: '#C98A12' }) },
  hp(g) { kotak(g, -34, -60, 68, 120, 14, TINTA, 0); kotak(g, -27, -50, 54, 96, 6, '#BFDDF2', 0); g.strokeStyle = '#D9553B'; g.lineWidth = 6; g.lineCap = 'round'; for (const s of [-1, 1]) for (const r of [50, 66]) { g.beginPath(); g.arc(s * 6, 0, r, s < 0 ? Math.PI - 0.42 : -0.42, s < 0 ? Math.PI + 0.42 : 0.42); g.stroke() } },
  otak(g) { tulis(g, '2 + 3', 0, 0, 44) },
  cepat(g) { g.beginPath(); g.ellipse(0, 18, 46, 26, 0, 0, 7); g.fillStyle = TINTA; g.fill(); g.beginPath(); g.ellipse(0, 4, 40, 24, 0, 0, 7); g.fillStyle = '#D9553B'; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke() },
}
export function benda(g, id, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; BENDA[id](g); g.restore() }
function tanda(g, ok, x, y, r) { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = ok === 'seri' ? '#8A745A' : ok ? BENAR : SALAH; g.fill(); g.lineWidth = r * 0.28; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#FFFFFF'; g.beginPath(); if (ok === 'seri') { g.moveTo(-r * 0.42, 0); g.lineTo(r * 0.42, 0) } else if (ok) { g.moveTo(-r * 0.45, 0); g.lineTo(-r * 0.1, r * 0.38); g.lineTo(r * 0.48, -r * 0.36) } else { g.moveTo(-r * 0.36, -r * 0.36); g.lineTo(r * 0.36, r * 0.36); g.moveTo(r * 0.36, -r * 0.36); g.lineTo(-r * 0.36, r * 0.36) } g.stroke(); g.restore() }

function roda(g, W, { putar, hasil, k }) {   // putar: sudut roda; k: 0..1 kemunculan
  const x = W / 2, y = 405, R = 215 * k; if (R < 2) return
  g.fillStyle = `rgba(30,18,10,${0.45 * k})`; g.fillRect(0, 0, W, H)
  g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, R + 16, 0, 7); g.fillStyle = TINTA; g.fill(); g.beginPath(); g.arc(0, 0, R + 10, 0, 7); g.fillStyle = EMAS; g.fill()
  g.save(); g.rotate(putar); g.scale(k, k)
  Object.keys(PERMAINAN).forEach((id, i) => {
    const a = i * Math.PI * 2 / 3 - Math.PI / 2 - Math.PI / 3; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 215, a, a + Math.PI * 2 / 3); g.closePath(); g.fillStyle = WARNA_RODA[id]; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke()
    g.save(); g.rotate(i * Math.PI * 2 / 3)
    if (id === 'kgb') { benda(g, 'kertas', -62, -128, 0.5); benda(g, 'gunting', 0, -150, 0.55); benda(g, 'batu', 62, -128, 0.5); tulis(g, 'Kertas, Gunting,', 0, -82, 23); tulis(g, 'Batu', 0, -58, 23) } else { benda(g, id, 0, -140, 1); tulis(g, PERMAINAN[id], 0, -80, 30) }
    g.restore()
  }); g.restore()
  g.beginPath(); g.arc(0, 0, 24 * k, 0, 7); g.fillStyle = ALAS; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke()
  g.beginPath(); g.moveTo(-24, -R - 36); g.lineTo(24, -R - 36); g.lineTo(0, -R + 14); g.closePath(); g.lineJoin = 'round'; g.fillStyle = '#D9302C'; g.fill(); g.lineWidth = 6; g.stroke(); g.restore()
  if (hasil) { g.font = '40px "Lilita One"'; const t = PERMAINAN[hasil], w = g.measureText(t).width + 60; kotak(g, x - w / 2, y + R + 26, w, 64, 16, ALAS); tulis(g, t, x, y + R + 60, 40) }
}

const PW = 236, PY = 170, PH = 300   // panel pemain di kiri dan kanan
function panel(g, W, sisi, p, { menang, ket, nilai }) {
  const x = sisi ? W - 34 - PW : 34; kotak(g, x, PY, PW, PH, 22, ALAS, menang ? 11 : 5, menang ? EMAS : TINTA); if (menang) { g.lineWidth = 4; g.strokeStyle = TINTA; g.beginPath(); g.roundRect(x - 7, PY - 7, PW + 14, PH + 14, 28); g.stroke() }
  tulis(g, p.nama, x + PW / 2, PY + 34, 32, { maks: PW - 28 }); g.fillStyle = p.warna; g.beginPath(); g.roundRect(x + 22, PY + 58, PW - 44, 12, 6); g.fill()
  if (ket) tulis(g, ket, x + PW / 2, PY + PH - 72, 24, { maks: PW - 24 })
  if (nilai) nilai.forEach((v, i) => { const cx = x + PW / 2 + (i - (nilai.length - 1) / 2) * 46, cy = PY + PH - 34; if (v === null) { g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fillStyle = '#E3D2B2'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#8A745A'; g.stroke() } else tanda(g, v, cx, cy, 17) })
  return [x + PW / 2, PY + 146]
}
function jam(g, W, detik, sisa, ket) { const x = W / 2, y = 150; if (ket) { g.font = '26px "Lilita One"'; const w = g.measureText(ket).width + 120; kotak(g, x - w / 2, y - 28, w, 56, 28, ALAS); tulis(g, ket, x + 34, y + 1, 26); lingkar(x - w / 2 + 28) } else lingkar(x)
  function lingkar(cx) { g.beginPath(); g.arc(cx, y, 34, 0, 7); g.fillStyle = TINTA; g.fill(); g.lineWidth = 8; g.strokeStyle = EMAS; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sisa); g.stroke(); tulis(g, String(detik), cx, y + 1, 32, { warna: '#FFFFFF' }) } }

// s: { fase: 'roda' | 'hitung' | 'kgb' | 'otak' | 'cepat', kiri, kanan, ... }
export function gambarDuel(g, W, s) {
  g.clearRect(0, 0, W, H); if (s.fase === 'roda') return roda(g, W, s)
  const dua = [s.kiri, s.kanan]
  if (s.fase === 'hitung') {   // tiga detik sebelum mulai; HP kedua pemain bergetar
    dua.forEach((p, i) => { const [x, y] = panel(g, W, i, p, { ket: 'Lihat HP-mu' }); g.save(); g.translate(x, y); g.rotate(0.11 * Math.sin(s.t * 52)); benda(g, 'hp', 5 * Math.sin(s.t * 67), 0, 1); g.restore() })
    const r = 118 * (1 + 0.22 * Math.max(0, 1 - s.k * 5)); g.beginPath(); g.arc(W / 2, 330, r, 0, 7); g.fillStyle = ALAS; g.fill(); g.lineWidth = 7; g.strokeStyle = TINTA; g.stroke(); g.lineWidth = 14; g.strokeStyle = EMAS; g.beginPath(); g.arc(W / 2, 330, r - 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - s.k)); g.stroke(); tulis(g, String(s.n), W / 2, 336, r * 1.15)
  }
  if (s.fase === 'kgb') dua.forEach((p, i) => {
    const [x, y] = panel(g, W, i, p, { menang: s.buka && s.unggul === i, nilai: s.nilai[i], ket: s.buka ? ({ kertas: 'Kertas', gunting: 'Gunting', batu: 'Batu' }[s.pilihan[i]] ?? 'Tidak memilih') : s.siap[i] ? 'Sudah memilih' : 'Memilih' })
    benda(g, (s.buka && s.pilihan[i]) || 'tanya', x, y, s.buka ? 0.6 + 0.4 * Math.min(1, s.buka * 4) + 0.12 * Math.sin(Math.min(1, s.buka * 4) * Math.PI) : 0.8)
  })
  if (s.fase === 'otak') {
    dua.forEach((p, i) => { const [x, y] = panel(g, W, i, p, { menang: s.unggul === i, nilai: s.nilai[i], ket: s.buka ? (s.jawab[i] === null ? 'Tidak menjawab' : s.jawab[i] === s.kunci ? `${s.poin[i] ? 'Tercepat' : 'Benar'}, ${(s.ms[i] / 1000).toFixed(1).replace('.', ',')} dtk` : 'Salah') : s.siap[i] ? 'Sudah menjawab' : 'Berpikir' }); if (s.buka && s.jawab[i] !== null) tulis(g, String(s.opsi[s.jawab[i]]), x, y, 84); else benda(g, 'tanya', x, y, 0.8) })
    const w = Math.min(560, W - 2 * PW - 110), x = W / 2 - w / 2, y = 192; kotak(g, x, y, w, 172, 22, ALAS); tulis(g, s.soal, W / 2, y + 50, 62)
    s.opsi.forEach((o, i) => { const b = (w - 50) / 4, ox = x + 13 + i * (b + 8), ok = s.buka && i === s.kunci; kotak(g, ox, y + 96, b, 60, 14, ok ? BENAR : '#FFFFFF', 4); tulis(g, String(o), ox + b / 2, y + 127, 34, { warna: ok ? '#FFFFFF' : TINTA }) })
  }
  if (s.fase === 'cepat') {
    dua.forEach((p, i) => { const [x, y] = panel(g, W, i, p, { menang: s.unggul === i, ket: s.selesai ? `${Math.round((i ? 1 - s.dorong : s.dorong) * 100)}%` : 'Tekan secepatnya' }), t = s.selesai ? 0 : Math.max(0, Math.sin(s.t * (i ? 31 : 34))); benda(g, 'cepat', x, y + 4, 1.25 - 0.14 * t) })
    const x = 60, w = W - 120, y = 588, m = x + 8 + (w - 16) * s.dorong; kotak(g, x, y, w, 74, 37, ALAS, 6)
    g.save(); g.beginPath(); g.roundRect(x + 8, y + 8, w - 16, 58, 29); g.clip(); g.fillStyle = s.kiri.warna; g.fillRect(x, y, m - x, 74); g.fillStyle = s.kanan.warna; g.fillRect(m, y, x + w - m, 74); g.restore()
    g.fillStyle = TINTA; g.fillRect(W / 2 - 2, y - 14, 4, 14); g.fillRect(W / 2 - 2, y + 74, 4, 14); kotak(g, Math.min(x + w - 22, Math.max(x + 2, m - 10)), y - 12, 20, 98, 10, '#FFFFFF', 5)
  }
  if (s.jam) jam(g, W, ...s.jam)
}
