// Gambar koin penanda (ular sanca, ular sawah, tangga). Dipakai koin melayang di papan gelut dan antarmuka.
// Koin ular: muka ular tampak atas, moncong di bawah dan lidah terjulur.
export const KOIN = { sanca: { r: 0.29, col: '#E39A43', ink: '#7A4A1C' }, sawah: { r: 0.25, col: '#5BAF4C', ink: '#2F5E24' }, tangga: { r: 0.25, col: '#E9C463', ink: '#8A6224' } }
const TINTA = '#2E1F16'

// garis luar kepala: leher di atas, rahang melebar, moncong tumpul di bawah
function garisKepala(g) {
  g.beginPath(); g.moveTo(-27, -10)
  const kiri = [[-25, 24], [-27, 46], [-46, 66, -57, 88, -54, 112], [-51, 134, -41, 152, -33, 172], [-28, 188, -14, 194, 0, 194]]
  for (const p of kiri) p.length === 2 ? g.lineTo(...p) : g.bezierCurveTo(...p)
  g.bezierCurveTo(14, 194, 28, 188, 33, 172); g.bezierCurveTo(41, 152, 51, 134, 54, 112); g.bezierCurveTo(57, 88, 46, 66, 27, 46); g.lineTo(25, 24); g.lineTo(27, -10); g.closePath()
}
function mukaUlar(g, jenis) {
  const sanca = jenis === 'sanca'
  g.save(); g.translate(128, 6); g.lineCap = g.lineJoin = 'round'
  // lidah bercabang
  const lidah = () => { g.beginPath(); g.moveTo(0, 188); g.lineTo(0, 208); g.moveTo(0, 207); g.quadraticCurveTo(-1, 215, -9, 221); g.moveTo(0, 207); g.quadraticCurveTo(1, 215, 9, 221) }
  g.strokeStyle = TINTA; g.lineWidth = 11; lidah(); g.stroke(); g.strokeStyle = '#E2475C'; g.lineWidth = 5.5; lidah(); g.stroke()
  // kulit
  garisKepala(g); g.save(); g.clip()
  const gr = g.createLinearGradient(-57, 0, 57, 0)
  for (const [t, c] of sanca ? [[0, '#F6E3B4'], [0.16, '#E9BE78'], [0.36, '#D79A4B'], [0.64, '#D79A4B'], [0.84, '#E9BE78'], [1, '#F6E3B4']]
    : [[0, '#F9DD66'], [0.13, '#F4CD3F'], [0.2, '#7FA23C'], [0.38, '#5A8232'], [0.62, '#5A8232'], [0.8, '#7FA23C'], [0.87, '#F4CD3F'], [1, '#F9DD66']]) gr.addColorStop(t, c)
  g.fillStyle = gr; g.fillRect(-80, -20, 160, 230)
  // sisik berselang, makin besar ke arah moncong
  g.strokeStyle = sanca ? 'rgba(110,64,22,.3)' : 'rgba(28,56,18,.32)'; g.lineWidth = 1.5
  for (let y = -8, b = 0; y < 150; y += 8.5, b++) for (let x = -60 + (b % 2 ? 5.5 : 0); x < 62; x += 11) { g.beginPath(); g.arc(x, y, 5.6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke() }
  if (sanca) {
    // garis gelap di tengah kepala, menyatu dengan jaring belah ketupat di leher
    g.fillStyle = '#4A2C16'
    g.beginPath(); g.moveTo(-4, -10); g.lineTo(-5.5, 60); g.quadraticCurveTo(-6, 120, -2, 176); g.lineTo(2, 176); g.quadraticCurveTo(6, 120, 5.5, 60); g.lineTo(4, -10); g.fill()
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 5, 18); g.lineTo(s * 30, 2); g.lineTo(s * 30, 12); g.lineTo(s * 5, 36); g.fill()
      g.beginPath(); g.moveTo(s * 36, 128); g.quadraticCurveTo(s * 52, 100, s * 46, 72); g.quadraticCurveTo(s * 40, 100, s * 30, 124); g.fill()   // garis dari mata ke rahang
    }
  } else {
    // lempeng besar di ubun-ubun dan punggung lebih gelap
    g.fillStyle = 'rgba(44,74,24,.45)'; g.beginPath(); g.moveTo(-9, -10); g.quadraticCurveTo(-15, 50, -20, 92); g.quadraticCurveTo(0, 112, 20, 92); g.quadraticCurveTo(15, 50, 9, -10); g.fill()
    g.strokeStyle = 'rgba(28,56,18,.6)'; g.lineWidth = 2.6
    g.beginPath(); g.moveTo(0, 62); g.lineTo(0, 104); g.moveTo(-24, 112); g.quadraticCurveTo(0, 98, 24, 112); g.moveTo(-15, 109); g.lineTo(-11, 144); g.lineTo(11, 144); g.lineTo(15, 109); g.moveTo(0, 144); g.lineTo(0, 172); g.stroke()
  }
  // kilau lembut di dahi
  g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(-17, 84, 9, 24, 0.12, 0, 7); g.fill()
  g.restore()
  garisKepala(g); g.strokeStyle = TINTA; g.lineWidth = 7; g.stroke()
  for (const s of [-1, 1]) {
    // mata menonjol di sisi kepala
    const x = s * 38, y = 136
    g.beginPath(); g.arc(x, y, 17, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke()
    if (sanca) { g.beginPath(); g.arc(x + s * 1.5, y + 3, 10.5, 0, 7); g.fillStyle = '#F28C1E'; g.fill() }
    g.beginPath(); g.arc(x + s * 1.5, y + 4, sanca ? 6 : 9.5, 0, 7); g.fillStyle = '#20160F'; g.fill()
    g.beginPath(); g.arc(x - 3, y - 2, 3.4, 0, 7); g.fillStyle = '#FFFFFF'; g.fill()
    g.beginPath(); g.ellipse(s * 11, 178, 3, 4.5, s * 0.5, 0, 7); g.fillStyle = TINTA; g.fill()   // lubang hidung
  }
  g.restore()
}
function tangga(g, T) {
  g.save(); g.translate(128, 136); g.rotate(-0.35); g.lineCap = g.lineJoin = 'round'
  for (const [col, w] of [[T.ink, 30], [T.col, 18]]) {
    g.strokeStyle = col; g.lineWidth = w
    for (const x of [-30, 30]) { g.beginPath(); g.moveTo(x, -78); g.lineTo(x, 78); g.stroke() }
    for (let y = -54; y <= 54; y += 36) { g.beginPath(); g.moveTo(-30, y); g.lineTo(30, y); g.stroke() }
  }
  g.restore()
}
// Ular utuh dari atas untuk peta kecil: badan menebal di tengah, meruncing di ekor, dengan motif sama seperti ular di papan.
// titik: [x, y] dalam piksel dari kepala ke ekor; lebar = tebal badan di bagian terbesar
export function gambarUlar(g, titik, jenis, lebar = 17) {
  const sanca = jenis === 'sanca', P = [titik[0]], JARAK = 3
  for (let i = 1, sisa = JARAK; i < titik.length; i++) { let [ax, ay] = titik[i - 1]; const [bx, by] = titik[i]; let d = Math.hypot(bx - ax, by - ay); while (d >= sisa) { ax += (bx - ax) * sisa / d; ay += (by - ay) * sisa / d; P.push([ax, ay]); d -= sisa; sisa = JARAK } sisa -= d }
  const n = P.length - 1, arah = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }
  const tebal = i => { const k = i / n; return lebar / 2 * Math.min(1, 0.1 + (1 - k) * 2.6) }
  const sisi = (i, s) => { const [x, y] = arah(i), r = tebal(i) * s; return [P[i][0] - y * r, P[i][1] + x * r] }
  const badan = (s, tambah = 0) => { g.beginPath(); for (let i = leher; i <= n; i++) g.lineTo(...sisi(i, s + tambah / tebal(i))); for (let i = n; i >= leher; i--) g.lineTo(...sisi(i, -s - tambah / tebal(i))); g.closePath() }
  // kepala dulu, lalu badan menutup pangkal lehernya
  const s = lebar / 54, L = Math.min(n, Math.round(100 * s / JARAK)), leher = Math.max(0, L - 2), [hx, hy] = [P[0][0] - P[L][0], P[0][1] - P[L][1]]
  g.save(); g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(...P[0]); g.rotate(Math.atan2(hy, hx) - Math.PI / 2); g.scale(s, s); g.translate(-128, -106); mukaUlar(g, jenis); g.restore()
  badan(1, 2.6); g.fillStyle = TINTA; g.fill(); badan(1); g.fillStyle = sanca ? '#F6E3B4' : '#F7D54E'; g.fill(); badan(sanca ? 0.82 : 0.68); g.fillStyle = sanca ? '#D79A4B' : '#5E8C35'; g.fill()
  const langkah = sanca ? 7 : 3
  for (let i = leher + 3; i + langkah < n; i += langkah) {
    const [x, y] = arah(i), r = tebal(i), [px, py] = P[i]; if (r < 2.2) break
    if (sanca) {   // jaring belah ketupat gelap dengan isi terang
      const p = r * 1.12, q = r * 0.86, ketupat = k => { g.beginPath(); g.moveTo(px + x * p * k, py + y * p * k); g.lineTo(px - y * q * k, py + x * q * k); g.lineTo(px - x * p * k, py - y * p * k); g.lineTo(px + y * q * k, py - x * q * k); g.closePath() }
      ketupat(1); g.fillStyle = '#4A2C16'; g.fill(); ketupat(0.5); g.fillStyle = '#EBC07C'; g.fill()
    } else { g.strokeStyle = 'rgba(28,56,18,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(...sisi(i, 0.62)); g.lineTo(px + x * r * 0.5, py + y * r * 0.5); g.lineTo(...sisi(i, -0.62)); g.stroke() }   // sisik menyerong
  }
  if (!sanca) { g.strokeStyle = 'rgba(28,56,18,.75)'; g.lineWidth = 2; g.beginPath(); for (let i = leher; tebal(i) > 2.2 && i < n; i++) g.lineTo(...P[i]); g.stroke() }
  g.restore()
}
// w = lebar kanvas; gambar disusun di kotak 256 lalu diperbesar
export function gambarKoin(g, w, jenis) {
  const T = KOIN[jenis]
  g.save(); g.scale(w / 256, w / 256)
  g.beginPath(); g.arc(128, 128, 128, 0, 7); g.clip()
  g.fillStyle = '#FFF6E0'; g.fillRect(0, 0, 256, 256)
  jenis === 'tangga' ? tangga(g, T) : mukaUlar(g, jenis)
  g.beginPath(); g.arc(128, 128, 119, 0, 7); g.lineWidth = 18; g.strokeStyle = T.col; g.stroke()   // bingkai warna jenis
  g.restore()
}
