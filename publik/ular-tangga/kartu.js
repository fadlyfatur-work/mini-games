// Benda 3D dan gambar kartu untuk papan dan dadu. Data kartunya ada di data.js.
import * as THREE from 'three'
import { KARTU, NAMA_KELOMPOK } from './data.js'
import { CHARS, buildChar } from './karakter.js'
import { kartunkan } from './finishing.js'
import { V, PI, K, vinyl, canvasTex, roundedProfile, die, portal } from './alat-bentuk.js'
import { buatDaya, ARAH_DAYA } from './daya.js'
import { BENCANA, ARAH_BENCANA } from './bencana.js'

await document.fonts.load('64px "Lilita One"'); await document.fonts.load('700 16px Nunito')

// ---------- renderer untuk gambar kartu (latar transparan, bayangan di lantai tak terlihat) ----------
const AW = 524, AH = 472
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
R.setPixelRatio(1); R.setSize(AW, AH); R.setClearColor(0x000000, 0)
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap

function envTexture() {   // lingkungan yang sama dengan papan: langit biru muda di atas, tanah hangat di bawah
  const env = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 24), col = []
  const top = new THREE.Color('#BFE2FF'), mid = new THREE.Color('#FFFFFF'), bot = new THREE.Color('#D8C6A4'), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, c = y > 0 ? mid.clone().lerp(top, Math.min(1, y * 1.4)) : mid.clone().lerp(bot, Math.min(1, -y * 2)); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  return new THREE.PMREMGenerator(R).fromScene(env, 0.04).texture
}
const ENV_TEX = envTexture()
// ---------- tekstur ----------
const INK = '#3A2A1E'
export const TEX_PUNGGUNG = canvasTex(600, 860, (g, w, h) => drawBack(g, w, h))

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r) }
// punggung kartu: emas kotak "?" dengan motif kawung timbul, motif batik Jawa yang dikenal di seluruh Nusantara
function drawBack(g, w, h) {
  const s = w / 300
  rr(g, 0, 0, w, h, 24 * s); g.save(); g.clip()
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FFD45C'); gr.addColorStop(1, '#F7B52C')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(227, 154, 30, .38)'
  const step = 46 * s
  for (let y = -step; y < h + step; y += step) for (let x = -step; x < w + step; x += step) {
    const cx = x + ((Math.round(y / step) % 2) ? step / 2 : 0)
    for (let a = 0; a < 4; a++) { g.beginPath(); g.ellipse(cx + Math.cos(a * PI / 2) * 9 * s, y + Math.sin(a * PI / 2) * 9 * s, 8.5 * s, 4.6 * s, a * PI / 2, 0, 2 * PI); g.fill() }
  }
  g.restore()
  g.fillStyle = '#E39A1E'; g.fillRect(0, h - 7 * s, w, 7 * s)
  g.lineWidth = 5 * s; g.strokeStyle = '#FFF6E0'; rr(g, 14 * s, 14 * s, w - 28 * s, h - 35 * s, 15 * s); g.stroke()
  g.beginPath(); g.arc(w / 2, h * 0.46, 78 * s, 0, 2 * PI); g.fillStyle = '#FFE58F'; g.fill()
  g.font = `${150 * s}px "Lilita One"`; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#E39A1E'; g.fillText('?', w / 2 + 5 * s, h * 0.46 + 14 * s)
  g.fillStyle = '#FFFFFF'; g.fillText('?', w / 2, h * 0.46 + 8 * s)
  g.font = `${21 * s}px "Lilita One"`; g.fillStyle = '#6E4506'; g.fillText('Ular Tangga Nusantara', w / 2, h - 50 * s)
}
const texAnyam = (a, b) => canvasTex(512, 512, (g, w, h) => {   // anyaman bambu: kotak-kotak dua warna
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) g.fillRect(x * 32, y * 32 + 3, 32, 26)
})
// Badan kereta cepat: penampang yang disusun sepanjang badan lalu mengecil ke hidung. u: ekor 0 sampai ujung hidung 1; v: lantai 0 sampai puncak atap 1, sama di kedua sisi.
function badanKereta() {
  const NU = 120, NV = 72, pos = [], uv = [], idx = [], tumpul = 0.035, lipat = (x, p) => Math.sign(x) * Math.abs(x) ** p
  for (let i = 0; i <= NU; i++) {
    const u = 1 - (1 - i / NU) ** 1.35, s = Math.min(1, Math.max(0, (u - 0.42) / 0.58)), e = u < tumpul ? Math.sqrt(1 - (1 - u / tumpul) ** 2) * 0.14 + 0.86 : 1   // tepi ekor sedikit membulat
    const bawah = 0.12 + 0.09 * s ** 9, atas = 0.21 + 0.51 * (1 - s ** 1.5) ** 0.74, y = (atas + bawah) / 2, t = (atas - bawah) / 2 * e, l = 0.285 * (1 - s ** 2.5) ** 0.5 * e
    for (let j = 0; j <= NV; j++) { const a = (j / NV * 2 - 1) * PI; pos.push(-0.94 + 1.92 * u, y + t * lipat(Math.cos(a), 0.72), l * lipat(Math.sin(a), 0.72)); uv.push(u, 1 - Math.abs(a) / PI) }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}
const texKereta = canvasTex(2048, 1024, (g, w, h) => {
  const X = u => u * w, Y = v => (1 - v) * h, bidang = (warna, ...T) => { g.fillStyle = warna; g.beginPath(); T.forEach(t => t.length > 2 ? g.bezierCurveTo(...t.map((x, i) => i % 2 ? Y(x) : X(x))) : g.lineTo(X(t[0]), Y(t[1]))); g.closePath(); g.fill() }
  g.fillStyle = '#C6CDD6'; g.fillRect(0, 0, w, h); bidang('#A3A9B2', [0, 0.27], [0.62, 0.27], [0.75, 0.25, 0.9, 0.2, 0.97, 0], [0, 0])
  bidang('#DE2436', [0, 1], [0, 0.765], [0.42, 0.765], [0.52, 0.765, 0.6, 0.735, 0.68, 0.7], [0.78, 0.655, 0.86, 0.66, 0.9, 0.72], [0.935, 0.78, 0.945, 0.9, 0.945, 1])   // atap merah turun sampai hidung
  bidang('#8D949D', [0, 1], [0, 0.885], [0.3, 0.885], [0.33, 0.93], [0.33, 1]); g.fillStyle = '#E9ECEF'; for (let i = 0; i < 6; i++) for (const v of [0.915, 0.965]) { g.beginPath(); g.ellipse(X(0.035 + i * 0.05), Y(v), 9, 7, 0, 0, 7); g.fill() }
  bidang('#1B1C22', [0, 0.605], [0.44, 0.605], [0.56, 0.6, 0.66, 0.54, 0.77, 0.415], [0.5, 0.468], [0, 0.468])   // pita jendela meruncing ke depan
  bidang('#DE2436', [0, 0.468], [0.5, 0.468], [0.77, 0.418], [0.81, 0.395], [0.5, 0.438], [0, 0.44])
  g.fillStyle = '#52647C'; for (const [a, b] of [[0.03, 0.085], [0.105, 0.16], [0.3, 0.365], [0.39, 0.455], [0.48, 0.535]]) { g.beginPath(); g.roundRect(X(a), Y(0.588), X(b - a), (0.588 - 0.488) * h, 16); g.fill() }
  g.fillStyle = 'rgba(255, 255, 255, .3)'; for (const a of [0.03, 0.105, 0.3, 0.39, 0.48]) { g.beginPath(); g.moveTo(X(a + 0.022), Y(0.582)); g.lineTo(X(a + 0.036), Y(0.582)); g.lineTo(X(a + 0.022), Y(0.494)); g.lineTo(X(a + 0.008), Y(0.494)); g.fill() }
  g.strokeStyle = '#5B616B'; g.lineWidth = 5; g.beginPath(); g.roundRect(X(0.195), Y(0.69), X(0.06), 0.37 * h, 14); g.stroke(); g.fillStyle = '#52647C'; g.beginPath(); g.roundRect(X(0.212), Y(0.6), X(0.026), 0.1 * h, 12); g.fill()   // pintu
  bidang('#1B1C22', [0.545, 0.735], [0.565, 0.665], [0.62, 0.66, 0.67, 0.64, 0.705, 0.612], [0.67, 0.67, 0.61, 0.715, 0.545, 0.735])   // sirip hitam di belakang lampu
  bidang('#2E3038', [0.7, 0.635], [0.715, 0.556], [0.77, 0.55, 0.82, 0.52, 0.86, 0.475], [0.825, 0.58, 0.77, 0.628, 0.7, 0.635]); bidang('#FFF3C4', [0.714, 0.621], [0.726, 0.571], [0.77, 0.564, 0.81, 0.541, 0.842, 0.507], [0.808, 0.58, 0.765, 0.616, 0.714, 0.621])
  bidang('#1B1C22', [0.625, 1], [0.625, 0.9, 0.655, 0.835, 0.71, 0.82], [0.765, 0.81, 0.825, 0.86, 0.835, 1]); bidang('#3E5068', [0.64, 1], [0.64, 0.915, 0.665, 0.86, 0.71, 0.848], [0.758, 0.84, 0.808, 0.885, 0.818, 1]); bidang('rgba(255, 255, 255, .38)', [0.655, 1], [0.662, 0.925], [0.69, 0.87], [0.712, 0.866], [0.69, 0.93], [0.682, 1])   // kaca depan
  g.strokeStyle = '#8D949D'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(0.955), 0); g.lineTo(X(0.955), h); g.stroke()
})
const texPayung = canvasTex(1024, 256, (g, w, h) => {
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#E35D6A' : '#EE7C86'; g.fillRect(i * w / 16, 0, w / 16 + 1, h) }
  g.fillStyle = '#FFF3DC'; g.fillRect(0, h * 0.7, w, h * 0.09)
  for (let i = 0; i < 32; i++) { g.beginPath(); g.arc(i * w / 32 + w / 64, h * 0.6, 7, 0, 2 * PI); g.fillStyle = '#FFE58F'; g.fill() }
  g.fillStyle = '#C24453'; for (let i = 0; i < 16; i++) g.fillRect(i * w / 16 - 2, 0, 4, h)
  g.fillStyle = '#C24453'; g.fillRect(0, h * 0.93, w, h * 0.07)
})

const bambu = (k, a, b, r, col = '#E9C463') => {   // batang bambu dengan ruas
  k.cap(a, b, r, col, { mat: { clearcoat: 0.15 } })
  const A = V(...a), B = V(...b)
  for (const t of [0.22, 0.48, 0.74]) k.cap(A.clone().lerp(B, t - 0.008).toArray(), A.clone().lerp(B, t + 0.008).toArray(), r * 1.18, '#C99A3C')
}

// ---------- benda di setiap kartu (y ke atas, lantai di y = 0) ----------
const charMat = spec => typeof spec === 'string' ? vinyl(spec, { clearcoat: 0.45 }) : vinyl('#FFFFFF', { clearcoat: 0.45, ...spec })
const BUILD = {
  ...buatDaya({ K, canvasTex }),   // tujuh benda berbentuk khusus ada di daya.js
  ...BENCANA,
  payung(g) {   // payung geulis
    const k = K(g), p = new THREE.Group(); g.add(p); const q = K(p)
    q.put(new THREE.LatheGeometry([[0, 0.98], [0.2, 0.95], [0.42, 0.87], [0.6, 0.77], [0.68, 0.72]].map(([a, b]) => new THREE.Vector2(a, b)), 96),
      new THREE.MeshPhysicalMaterial({ map: texPayung, side: THREE.DoubleSide, roughness: 0.55, clearcoat: 0.25, envMapIntensity: 0.55 }))
    q.ring(0.68, 0.014, [0, 0.72, 0], '#C24453')   // pelipit tepi payung
    q.cap([0, 0.0, 0], [0, 1.02, 0], 0.022, '#B98549')
    q.sph(0.045, [0, 1.04, 0], '#F2B632')
    q.cap([0, 0.0, 0], [0, 0.18, 0], 0.04, '#8A5A2B')
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; q.cap([0.08 * Math.cos(a), 0.58, 0.08 * Math.sin(a)], [0.6 * Math.cos(a), 0.75, 0.6 * Math.sin(a)], 0.007, '#C9A15A') }
    p.rotation.set(0.12, 0, -0.32); p.position.set(0, 0.02, 0)
  },
  cermin(g) {   // cermin tangan
    const f = new THREE.Group(); f.position.set(0, 0.84, 0); g.add(f)
    const o = new THREE.Group(); o.rotation.x = PI / 2; o.scale.set(1, 1, 1.22); f.add(o); const k = K(o)
    k.disc(0.38, 0.07, [0, -0.035, 0], '#F29BB5', 0.03)
    k.disc(0.31, 0.08, [0, -0.036, 0], new THREE.MeshPhysicalMaterial({ color: '#CFEAF7', roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 }), 0.02)
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; k.sph(0.022, [0.345 * Math.cos(a), 0.035, 0.345 * Math.sin(a)], '#F2B632') }
    k.cap([-0.15, 0.046, -0.02], [-0.02, 0.046, -0.17], 0.018, '#FFFFFF', { mat: { roughness: 0.2 } }); k.cap([-0.06, 0.046, 0.05], [0.03, 0.046, -0.06], 0.012, '#FFFFFF')
    const h = K(f)
    h.cap([0, -0.45, 0], [0, -0.75, 0], 0.05, '#F29BB5'); h.sph(0.075, [0, -0.8, 0], '#F29BB5'); h.disc(0.07, 0.03, [0, -0.47, 0], '#F2B632', 0.012)
    f.rotation.set(-0.08, -0.35, 0.18)
  },
  sepeda(g) {   // sepeda onthel dengan keranjang
    const k = K(g), F = '#3FA7D6', W = '#3A3540'
    for (const x of [-0.5, 0.5]) { k.ring(0.32, 0.035, [x, 0.36, 0], W, [0, 0, 0]); k.sph(0.04, [x, 0.36, 0], '#B9B2A6'); for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.cap([x, 0.36, 0], [x + 0.29 * Math.cos(a), 0.36 + 0.29 * Math.sin(a), 0], 0.006, '#B9B2A6') } }
    const P = { R: [-0.5, 0.36, 0], B: [-0.04, 0.34, 0], S: [-0.18, 0.78, 0], H: [0.34, 0.8, 0], Hb: [0.38, 0.66, 0], F: [0.5, 0.36, 0] }
    for (const [a, b] of [['B', 'S'], ['S', 'H'], ['B', 'Hb'], ['H', 'Hb']]) k.cap(P[a], P[b], 0.03, F)
    for (const z of [0.05, -0.05]) { k.cap([-0.5, 0.36, z], [-0.04, 0.34, z], 0.018, F); k.cap([-0.5, 0.36, z], [-0.18, 0.78, z * 0.3], 0.018, F); k.cap([0.38, 0.66, z * 0.4], [0.5, 0.36, z], 0.02, F) }
    k.cap([0.34, 0.8, 0], [0.31, 0.92, 0], 0.022, '#B9B2A6'); k.cap([0.31, 0.92, -0.24], [0.31, 0.92, 0.24], 0.02, '#B9B2A6')
    for (const z of [0.24, -0.24]) k.cap([0.31, 0.92, z * 0.9], [0.31, 0.92, z * 1.25], 0.032, '#8A5A2B')
    k.box(0.24, 0.06, 0.13, [-0.2, 0.83, 0], '#8A5A2B', 0.03); k.cap([-0.18, 0.78, 0], [-0.2, 0.81, 0], 0.02, '#B9B2A6')
    k.disc(0.08, 0.03, [-0.04, 0.34, 0.06], '#B9B2A6', 0.012, { rot: [PI / 2, 0, 0] }); k.cap([-0.04, 0.34, 0.1], [0.06, 0.24, 0.1], 0.014, '#B9B2A6'); k.box(0.09, 0.025, 0.06, [0.07, 0.235, 0.13], '#3A3540', 0.01)
    k.box(0.28, 0.2, 0.3, [0.52, 0.86, 0], new THREE.MeshPhysicalMaterial({ map: texAnyam2, roughness: 0.65, envMapIntensity: 0.55 }), 0.03)
    for (const x of [-0.5, 0.5]) k.ring(0.37, 0.022, [x, 0.36, 0], '#FFF3DC', [0, 0, x < 0 ? 0.3 : PI * 0.12], PI * 0.62)
  },
  kereta(g, jalan) {   // kereta cepat di atas rel, menghadap +X. jalan: tanpa rel, karena di papan relnya digelar sepanjang jalur
    const k = K(g)
    if (!jalan) { for (const z of [0.2, -0.2]) k.box(2.1, 0.04, 0.045, [0, 0.05, z], '#8E8A86', 0.01); for (let x = -0.96; x <= 0.97; x += 0.24) k.box(0.1, 0.03, 0.62, [x, 0.015, 0], '#D8CDB8', 0.01) }
    for (const x of [-0.72, -0.44, 0.1, 0.38]) for (const z of [1, -1]) {   // jarinya terang supaya putarannya terlihat
      const r = new THREE.Group(), q = K(r); r.name = 'roda'; r.position.set(x, 0.165, z * 0.225); g.add(r); q.disc(0.095, 0.045, [0, 0, -0.0225], '#3A3540', 0.014, { rot: [PI / 2, 0, 0] })
      q.disc(0.03, 0.012, [0, 0, z > 0 ? 0.02 : -0.032], '#D8DCE2', 0.004, { rot: [PI / 2, 0, 0] }); for (let n = 0; n < 3; n++) { const a = n * PI / 3, c = Math.cos(a) * 0.068, d = Math.sin(a) * 0.068; q.cap([-c, -d, z * 0.022], [c, d, z * 0.022], 0.009, '#D8DCE2') }
    }
    k.box(0.08, 0.42, 0.38, [-0.95, 0.42, 0], '#3A3540', 0.03)
    k.put(badanKereta(), new THREE.MeshPhysicalMaterial({ map: texKereta, roughness: 0.34, metalness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 0.7 }))
  },
  teleport(g) {   // bidak jingga ditelan portal dari kepala ke bawah, bidak biru melompat keluar dari portal di petak lain
    const grup = (x, y, z, rx, rz) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); g.add(q); return q }, bidak = (q, W, T, bagian) => {
      const k = K(q), lat = L => k.put(new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), 72), W)
      if (bagian === 'kaki') { lat([[0.001, -0.6], [0.3, -0.6], [0.34, -0.57], [0.34, -0.49], [0.3, -0.45], [0.25, -0.32], [0.215, -0.14], [0.2, 0]]); k.ring(0.275, 0.032, [0, -0.42, 0], T, [PI / 2, 0, 0]); return }
      lat([[0.23, 0.02], [0.2, 0.2], [0.16, 0.36], [0.14, 0.42]]); k.ring(0.165, 0.038, [0, 0.42, 0], T, [PI / 2, 0, 0]); k.sph(0.27, [0, 0.67, 0], W)
      for (const x of [-1, 1]) { k.sph(0.062, [x * 0.1, 0.71, 0.232], '#FFFFFF', [0.85, 1.15, 0.5]); k.sph(0.034, [x * 0.094, 0.715, 0.264], '#2E1F16', [0.9, 1.1, 0.5]); k.taper([[x * 0.17, 0.26, 0.02], [x * 0.36, 0.4, 0.04], [x * 0.46, 0.62, 0.05]], 0.055, 0.048, W); k.sph(0.075, [x * 0.465, 0.66, 0.05], W) }
      k.sph(0.075, [0, 0.58, 0.245], '#7A1F2B', [1.15, 0.8, 0.4])
    }, pusaran = portal('#C46BF2', '#7A2FB8', '#33115E')
    const A = grup(-0.6, 1.1, 0, -0.75, -0.1), B = grup(0.6, 0, 0.12, 0, 0); const balik = new THREE.Group(); balik.rotation.x = PI; A.add(balik); pusaran(balik); pusaran(B); bidak(A, '#F59A2E', '#C96F12', 'kaki'); bidak(B, '#3B86C6', '#235C94')
  },
  pintas(g) {   // tangga bambu bersandar ke tebing berumput
    const k = K(g)
    k.box(0.62, 0.66, 0.66, [0.38, 0.33, 0], '#B98549', 0.05); k.box(0.68, 0.12, 0.72, [0.38, 0.7, 0], '#6DBA55', 0.05)
    for (const z of [0.15, -0.15]) bambu(k, [-0.5, 0.03, z], [0.12, 0.92, z], 0.035)
    for (let t = 0.14; t < 0.9; t += 0.16) { const x = -0.5 + 0.62 * t, y = 0.03 + 0.89 * t; k.cap([x, y, -0.15], [x, y, 0.15], 0.022, '#D6A04F') }
    k.cap([0.52, 0.76, 0.18], [0.52, 1.12, 0.18], 0.014, '#8A5A2B')
    k.put(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.2, -0.06), new THREE.Vector2(0, -0.13)]), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3 }), '#E2483C', [0.52, 1.11, 0.175])
  },
  dobel(g) { die(g, 0.42, [-0.25, 0.21, 0.05], [0, 0.45, 0]); die(g, 0.42, [0.3, 0.62, 0.0], [0.6, 0.9, 0.35]) },
  duadadu(g) {   // dua dadu di atas tampah
    const k = K(g)
    k.put(new THREE.LatheGeometry([[0, 0.02], [0.5, 0.03], [0.64, 0.08], [0.7, 0.14]].map(([a, b]) => new THREE.Vector2(a, b)), 96), new THREE.MeshPhysicalMaterial({ map: texAnyam1, side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.55 }))
    k.ring(0.7, 0.035, [0, 0.14, 0], '#C99A5B')
    die(g, 0.32, [-0.19, 0.19, 0.05], [0, 0.35, 0]); die(g, 0.32, [0.2, 0.19, -0.08], [0, -0.3, 0])
  },
  rebut(g) {   // joran bambu mengait satu kartu
    const k = K(g)
    bambu(k, [-0.7, 0.04, 0], [0.32, 1.28, 0], 0.03)
    k.disc(0.07, 0.04, [-0.5, 0.29, 0.04], '#3A3540', 0.015, { rot: [PI / 2, 0, 0] })
    k.cap([0.33, 1.28, 0], [0.36, 0.7, 0], 0.006, '#FFFFFF')
    k.ring(0.045, 0.011, [0.36, 0.66, 0], '#8E8A86', [0, 0, PI * 0.2], PI * 1.5)
    const c = new THREE.Group(); c.position.set(0.36, 0.38, 0.02); c.rotation.set(0.08, -0.45, 0.12); g.add(c)
    K(c).box(0.34, 0.49, 0.02, [0, 0, 0], new THREE.MeshPhysicalMaterial({ map: TEX_PUNGGUNG, roughness: 0.45, clearcoat: 0.6, envMapIntensity: 0.55 }), 0.03)
  },
  intip(g) {   // teropong di atas tiga kaki
    const t = new THREE.Group(); t.position.set(0, 0.72, 0); g.add(t)
    const a = new THREE.Group(); a.rotation.set(0, 0.5, PI / 2 + 0.38); t.add(a); const k = K(a)
    k.lathe([[0, -0.42], [0.11, -0.42], [0.11, -0.1], [0, -0.1]], [0, 0, 0], '#B5652F')
    k.lathe([[0, -0.1], [0.085, -0.1], [0.085, 0.18], [0, 0.18]], [0, 0, 0], '#C97B41')
    k.lathe([[0, 0.18], [0.065, 0.18], [0.065, 0.4], [0, 0.4]], [0, 0, 0], '#B5652F')
    k.lathe([[0, 0.4], [0.05, 0.4], [0.05, 0.47], [0, 0.47]], [0, 0, 0], '#3A3540')
    for (const [y, r] of [[-0.42, 0.122], [-0.1, 0.098], [0.18, 0.077]]) k.ring(r, 0.016, [0, y, 0], '#F2B632', [PI / 2, 0, 0])
    k.disc(0.1, 0.01, [0, -0.433, 0], '#BFE3F5', 0.004, { rot: [PI, 0, 0], mat: { roughness: 0.05, clearcoat: 1 } })
    const q = K(t)
    for (let i = 0; i < 3; i++) { const an = i * 2 * PI / 3 + 0.3; q.cap([0, -0.05, 0], [0.36 * Math.cos(an), -0.7, 0.36 * Math.sin(an)], 0.022, '#8A5A2B') }
    q.sph(0.05, [0, -0.04, 0], '#3A3540')
  },
}
const texAnyam1 = texAnyam('#E3C48A', '#D2AE6E'); texAnyam1.wrapS = texAnyam1.wrapT = THREE.RepeatWrapping; texAnyam1.repeat.set(4, 1)
const texAnyam2 = texAnyam('#D9B77A', '#C49A5A')

// arah pandang per kartu (kamera menatap pusat benda); bawaan sedikit dari kanan atas
// finishing kartun dipasang di sini supaya gambar kartu, PNG, dan GLB memakai benda yang sama
for (const [id, buat] of Object.entries(BUILD)) BUILD[id] = (g, jalan) => { buat(g, jalan); kartunkan(g) }
const ARAH = { ...ARAH_DAYA, ...ARAH_BENCANA, sepeda: [0.25, 0.3, 1], kereta: [1, 0.5, 0.95], pintas: [0.2, 0.32, 1], rebut: [0.2, 0.25, 1], intip: [0.5, 0.35, 1], teleport: [0.1, 0.3, 1], payung: [0.3, 0.55, 1], cermin: [0.3, 0.25, 1] }
export function render(build, arah = [0.45, 0.5, 1], fill = 0.84, fokus = null, ukuran = null) {
  const [W, H] = ukuran || [AW, AH]; R.setSize(W, H)
  const scene = new THREE.Scene(); scene.environment = ENV_TEX
  const g = new THREE.Group(); scene.add(g); build(g); g.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(g), sph = box.getBoundingSphere(new THREE.Sphere())
  scene.add(new THREE.HemisphereLight('#EAF5FF', '#D9C8A3', 0.6))
  const sun = new THREE.DirectionalLight('#FFE6C4', 1.75); sun.position.copy(sph.center).add(V(-1.6, 8, 2)); sun.target.position.copy(sph.center)
  sun.castShadow = true; { const e = sph.radius * 2.6; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 0.5, far: 20 }) } sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01; sun.shadow.radius = 6
  scene.add(sun, sun.target)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -PI / 2; floor.position.y = box.min.y + 0.001; floor.receiveShadow = true; scene.add(floor)
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 50), dir = V(...arah).normalize()
  // jarak: perkecil sampai semua sudut kotak masuk layar dengan tepi yang sama
  // titik permukaan nyata (dijarangkan) supaya benda yang miring tetap mengisi jendela gambar
  let corners = []
  g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 400)); for (let i = 0; i < p.count; i += st) corners.push(V(0, 0, 0).fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)) })
  if (fokus) { const y0 = box.max.y - fokus * (box.max.y - box.min.y); corners = corners.filter(c => c.y >= y0); box.min.y = y0; box.getBoundingSphere(sph) }
  let lo = 0.5, hi = 30
  for (let i = 0; i < 40; i++) {
    const d = (lo + hi) / 2; cam.position.copy(sph.center).addScaledVector(dir, d); cam.lookAt(sph.center); cam.updateMatrixWorld(); cam.updateProjectionMatrix()
    const ok = corners.every(c => { const p = c.clone().project(cam); return Math.abs(p.x) < fill && Math.abs(p.y) < fill * 0.92 })
    if (ok) hi = d; else lo = d
  }
  cam.position.copy(sph.center).addScaledVector(dir, hi); cam.lookAt(sph.center)
  // pusatkan: geser kamera agar kotak proyeksi berada di tengah, sedikit ke bawah memberi ruang label kelompok
  cam.updateMatrixWorld()
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const c of corners) { const p = c.clone().project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y) }
  cam.setViewOffset(W, H, (x0 + x1) / 4 * W, -((y0 + y1) / 4 + 0.03) * H, W, H)
  R.render(scene, cam)
  const url = R.domElement.toDataURL('image/png')
  if (ukuran) R.setSize(AW, AH)
  return url
}

// ---------- gambar siap pakai (dibuat sekali, disimpan) ----------
// Halaman dengan <body data-gambar="siap"> membaca PNG di png/siap/ (dibuat alat/buat-gambar-siap.py), jadi tidak merender 3D setiap dibuka
const ART = {}, SIAP = document.body?.dataset.gambar === 'siap', siap = n => `./png/siap/${n}.webp`
export const artOf = id => ART[id] ??= SIAP ? siap(id) : render(BUILD[id], ARAH[id])
const FACE = {}, BODY = {}
const charGroup = ci => g => { const c = buildChar(CHARS[ci], charMat); c.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); g.add(c); kartunkan(g) }
export const wajah = ci => FACE[ci] ??= SIAP ? siap('wajah-' + ci) : render(charGroup(ci), [0, 0.05, 1], 0.95, 0.4)
export const badan = ci => BODY[ci] ??= SIAP ? siap('badan-' + ci) : render(charGroup(ci), [0.12, 0.12, 1], 0.86)
export const punggungURL = () => TEX_PUNGGUNG.image.toDataURL()
export { CHARS }
export { KARTU, NAMA_KELOMPOK, BUILD, ARAH, charGroup, charMat, K, vinyl, canvasTex, die }
