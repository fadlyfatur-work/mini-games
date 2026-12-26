// Animasi permainan di papan: memutar kejadian dari server satu per satu. Hasil (dadu, posisi, pemenang) selalu dari server;
// berkas ini tidak pernah menentukan aturan. Semua waktu berasal dari satu jam, maju(dt), jadi bisa dikejar saat layar tertinggal.
import * as THREE from 'three'
import { Aktor, salinBenda, halus, muncul, lambung } from './gerak.js'
import { aturKartu, cerita, mukaKartu as gambarMuka } from './data.js'
import { BUILD, KARTU, TEX_PUNGGUNG, die, canvasTex } from './kartu.js'
import { kartunkan } from './finishing.js'
import { gambarDuel, PERMAINAN } from './duel.js'
import { hidupkanUlar, ularHidup } from './ular.js'
import { pasangBencana } from './animasi-bencana.js'
import { komodoHidup } from './komodo.js'

// Batas efek yang isinya bertebaran di seluruh papan: selalu tergambar di kamera, tetapi tidak saat hemat.js memperbarui bayangan.
const SELURUH = new THREE.Sphere(new THREE.Vector3(), 100)

const PI = Math.PI, { min, max, abs, floor, round, sin, cos, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o))
const campur = (a, b, k) => a + (b - a) * k, lembut = k => halus(0, 1, k), UP = V(0, 1, 0)

export default async function pasang(X) {
  const { hiasanLepas, scene, R3, cam, KAMERA, P3, center, spots, SNAKES, LADDERS, BOXES, ICONS, TOKENS, showPath, SEMBUNYI, MODE, COLS, NROWS, NT, HIGH_YAW, HIGH_DIR, CHAR_SCALE: CS, BASE_R, BASE_H, PAWN_COL, PAWN_TOP, roundedProfile, vinyl, Q, SPECIES, PEMAIN, TUNGGU, tahap, kabari } = X
  aturKartu(MODE); const GELUT = MODE === 'gelut', KEPALA = new Map(SNAKES.map(s => [s.u.kepala, s])), KAKI = new Map(LADDERS.map(l => [l.t.bawah, l])), KOTAK = new Map(BOXES.map(b => [b.k.petak, b]))

  // ---------- bunyi: diputar halaman induk. Tidak saat layar mengejar ketinggalan, supaya bunyinya tidak bertumpuk ----------
  const bunyi = (n, x) => { if (menunggu <= 1 && !document.hidden) kabari({ bunyi: n, ...x }) }, diamkan = n => kabari({ diamkan: n })

  // ---------- jam ----------
  const tugas = new Set()
  const jalankan = (d, f = () => {}) => new Promise(r => { f(0, 0); tugas.add({ t: 0, d, f, r }) })
  const tunggu = d => jalankan(d)
  // efek yang berjalan terus sampai dihapus; mengembalikan fungsi penghapus
  const selalu = f => { const o = { t: 0, d: Infinity, f, r() {} }; tugas.add(o); return () => tugas.delete(o) }

  // ---------- peta tinggi benda di papan, dibaca dari kartu grafis: dipakai benda yang melayang di atas papan ----------
  const PETA = (() => {
    const N = 640, L = max(COLS, NROWS) + 3, k = new THREE.OrthographicCamera(-L / 2, L / 2, L / 2, -L / 2, 0.1, 10); k.position.set(0, 5, 0); k.up.set(0, 0, -1); k.lookAt(0, 0, 0); k.updateMatrixWorld()
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying float vY; void main(){ float v = clamp(vY, 0.0, 1.99) / 2.0 * 255.0; gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0); }' })
    const rt = new THREE.WebGLRenderTarget(N, N), simpanan = new Map(), latar = scene.background, kabut = scene.fog
    scene.traverse(o => { if (o.isMesh || o.isLight) { simpanan.set(o, o.visible); if (o.isMesh) o.visible = o.visible && !o.isInstancedMesh && /^(ular|tangga|kotak|ikon|deko|gerbang|papan)/.test(o.userData.tag || '') } })
    scene.background = new THREE.Color('#000'); scene.fog = null; scene.overrideMaterial = m; R3.setRenderTarget(rt); R3.clear(); R3.render(scene, k); R3.setRenderTarget(null)
    const px = new Uint8Array(N * N * 4); R3.readRenderTargetPixels(rt, 0, 0, N, N, px); scene.overrideMaterial = null; scene.background = latar; scene.fog = kabut; for (const [o, v] of simpanan) o.visible = v; rt.dispose()
    return { N, L, px }
  })()
  function tinggiDi(x, z, r) {   // benda tertinggi dalam jari-jari r
    const { N, L, px } = PETA, u = (x + L / 2) / L * N, v = (L / 2 - z) / L * N, R = r / L * N; let h = 0
    for (let j = max(0, floor(v - R)); j <= min(N - 1, v + R); j++) for (let i = max(0, floor(u - R)); i <= min(N - 1, u + R); i++) if (Math.hypot(i + 0.5 - u, j + 0.5 - v) <= R + 0.7) { const o = (j * N + i) * 4; h = max(h, (px[o] + px[o + 1] / 255) / 255 * 2) }
    return h
  }

  // ---------- bidak ----------
  const efek = new THREE.Group(); scene.add(efek)
  const BB = BASE_R / 0.16   // besar bidak terhadap ukuran awal; benda kartu ikut membesar
  const PUTAR_Y = 0.3 * BB   // titik putar saat berguling: kira-kira tengah badan
  const SUARA = { 9: { senang: 'bokem-senang', takut: 'bokem-takut', sedih: 'bokem-sedih', khas: 'bokem-menang' } }   // karakter yang bersuara
  class Bidak {
    constructor(ci, warna, nama) {
      this.ci = ci; this.nama = nama; this.warna = warna; this.a = new Aktor(ci, { tebal: 0.025, wajahKali: 1 })
      const S = SUARA[ci]; if (S) { const main = this.a.main.bind(this.a); this.a.main = (n, o) => { const s = this.bisu ? null : S[n]; if (this.suara && s !== this.suara) diamkan(this.suara); this.suara = s; if (s) bunyi(s); return main(n, o) } }   // suara mengikuti gerakan dan memudar saat gerakannya berganti
      const alas = new THREE.Mesh(new THREE.LatheGeometry(roundedProfile(BASE_R, BASE_H, 0.018).map(q => new THREE.Vector2(...q)), 48), vinyl(warna, { clearcoat: 0.7, clearcoatRoughness: 0.2 })), ga = new THREE.Group(); alas.castShadow = alas.receiveShadow = true; ga.add(alas); kartunkan(ga, { tebal: 0.0085 })
      this.g = new THREE.Group(); this.guling = new THREE.Group(); this.isi = new THREE.Group(); this.arah = new THREE.Group(); this.arah.scale.setScalar(CS); this.arah.position.y = BASE_H; this.arah.add(this.a.root)
      this.alas = ga; this.isi.add(ga, this.arah); this.isi.position.y = -PUTAR_Y; this.guling.position.y = PUTAR_Y; this.guling.add(this.isi); this.g.add(this.guling); scene.add(this.g); this.hadap(0); this.kartu = null; this.petak = 1
    }
    get pos() { return this.g.position }
    hadap(y) { this.yaw = y; this.arah.rotation.y = HIGH_YAW + y }
    pada(n) { this.petak = n; this.pos.copy(tempat(n)); this.g.visible = true; this.g.scale.setScalar(1); this.guling.quaternion.identity(); this.guling.scale.setScalar(1); this.guling.position.y = PUTAR_Y; this.hadap(0) }
    kepalaDi(h = 0.32) { return this.pos.clone().add(V(0, PAWN_TOP + h, 0)) }
    pampat(k) { this.guling.scale.set(1 + 0.16 * k, 1 - 0.26 * k, 1 + 0.16 * k); this.guling.position.y = PUTAR_Y * (1 - 0.26 * k) }   // jongkok; telapak tetap di lantai
  }
  // bidak selalu di tengah petak, menapak di lantai; benda di petak itu (ular, tangga, hiasan, kotak) dibiarkan menembus bidak
  const tempat = n => P3(...center(max(1, n)), 0)
  // mahkota di petak terakhir, rata di permukaan petak supaya bidak dan gapura tidak terhalang
  { const gambar = canvasTex(256, 256, g => {
      const bentuk = new Path2D('M40 192L24 84L82 128L128 52L174 128L232 84L216 192Z'), bulat = (x, y, r, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = w; g.fill(); g.stroke() }
      g.lineWidth = 11; g.lineJoin = 'round'; g.strokeStyle = '#3A2405'; g.fillStyle = '#FFC93C'; g.fill(bentuk); g.save(); g.clip(bentuk); g.fillStyle = '#EE9F1E'; g.fillRect(0, 160, 256, 40); g.restore(); g.stroke(bentuk); g.beginPath(); g.moveTo(35, 160); g.lineTo(221, 160); g.stroke()
      bulat(24, 80, 14, '#FFE08A'); bulat(128, 46, 16, '#FFE08A'); bulat(232, 80, 14, '#FFE08A'); g.lineWidth = 8; bulat(128, 134, 13, '#E8453C')
    }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: gambar, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.copy(tempat(NT)).add(V(0.03, 0.006, 0.05)); m.receiveShadow = true; scene.add(m) }
  // Di papan gelut yang sudah dipanggang, nomor 150 duduk di celah antarpetak dan 149 di kiri bawah. Keduanya digambar ulang di kiri atas petaknya, dan yang lama beserta pelatnya dihapus.
  if (MODE === 'gelut') {
    const v = V(0, 0, 0), cx = (tempat(NT).x + tempat(NT - 1).x) / 2, cz = tempat(NT).z, buang = (o, kena) => { const J = o.geometry.index; for (let t = 0; t < J.count; t += 3) { const s = [J.getX(t), J.getX(t + 1), J.getX(t + 2)]; if (kena(s)) { J.setX(t + 1, s[0]); J.setX(t + 2, s[0]) } } J.needsUpdate = true }
    const nomor = scene.children.find(o => o.isMesh && o.material.map?.image.width === COLS * 128 && o.material.map.image.height === NROWS * 128), U = nomor.geometry.attributes.uv, petakUv = s => Math.floor(s.reduce((n, i) => n + U.getX(i), 0) / 3 * COLS) + 1 + COLS * Math.floor(s.reduce((n, i) => n + 1 - U.getY(i), 0) / 3 * NROWS)
    buang(nomor, s => petakUv(s) >= NT - 1)
    for (const o of scene.children) if (o.isMesh && !o.isInstancedMesh && o !== nomor && o.userData.tag === 'papan') { const p = o.geometry.attributes.position; buang(o, s => s.every(i => { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); return abs(v.x - cx) < 0.085 && abs(v.z - cz - 0.36) < 0.13 }) && s.some(i => v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y > 0.004)) }
    for (const n of [NT - 1, NT]) { const g = new THREE.PlaneGeometry(0.24, 0.24).rotateX(-PI / 2), u = g.attributes.uv, c = (n - 1) % COLS, r = Math.floor((n - 1) / COLS); for (let i = 0; i < 4; i++) u.setXY(i, (c + u.getX(i)) / COLS, 1 - (r + 1 - u.getY(i)) / NROWS); const m = new THREE.Mesh(g, nomor.material); m.position.copy(tempat(n)).add(V(-0.3, 0.001, -0.3)); scene.add(m) }
  }
  const LANGKAH_TINGGI = 0.16, titikLompat = (a, b, h, k) => { const e = lembut(k); return V(campur(a.x, b.x, e), campur(a.y, b.y, k) + 4 * h * k * (1 - k), campur(a.z, b.z, e)) }
  async function lompat(p, ke, d, { h = LANGKAH_TINGGI, guling = 0, sumbu, tambah = 0, f } = {}) {
    const a = p.pos.clone(), t = h + tambah
    await jalankan(d, k => { p.pos.copy(titikLompat(a, ke, t, k)); if (guling) p.guling.quaternion.setFromAxisAngle(sumbu, guling * 2 * PI * k); f?.(k) })
  }
  const hadapKe = (p, ke, kuat = 0.55) => { const d = ke.clone().sub(p.pos); if (Math.hypot(d.x, d.z) < 0.05) return 0; let y = Math.atan2(d.x, d.z) - HIGH_YAW; y = Math.atan2(sin(y), cos(y)); return y * kuat }
  const putarKe = (p, y, d = 0.15) => { const a = p.yaw; return jalankan(d, k => p.hadap(campur(a, y, lembut(k)))) }

  // ---------- petak yang ditinggalkan dan diinjak ----------
  const larut = new Set()
  function tinggalkan(p) { const n = p.petak; p.petak = 0; if (larut.has(n) && !pemain.some(q => q.petak === n)) kotakKembali(n) }
  /** Sedih setelah terdorong mundur, kecuali bidaknya langsung dimakan ular atau naik tangga: animasi jalur itu yang langsung menyusul. */
  let susulan = []
  const meluncur = p => ['ular', 'tangga', 'penawar'].includes(susulan.find(k => pemain[k.p] === p && ['ular', 'tangga', 'penawar', 'kotak', 'landmark', 'giliran', 'dadu', 'jalan'].includes(k.j))?.j)
  async function murung(p) { if (meluncur(p)) p.a.main('menunggu'); else await p.a.main('sedih') }
  async function langkah(p, n, urutan = 0) {   // satu petak; urutan: langkah keberapa, supaya nadanya naik
    const d = 0.25, ke = tempat(n); tunggu(d * 0.9).then(() => bunyi('lompat', { ke: urutan })); tinggalkan(p); p.petak = n; await lompat(p, ke, d, { f: k => p.pampat(max(0, 1 - k * 6) * 0.35 + max(0, (k - 0.85) / 0.15) * 0.35) })
  }
  async function jalan(p, langkahnya) {
    const s = Math.sign(langkahnya); for (let i = 0; i < abs(langkahnya); i++) { const n = p.petak + s; if (n < 1) break; if (n > NT) return terpental(p, abs(langkahnya) - i); const a = p.yaw, y = hadapKe(p, tempat(n)); jalankan(0.12, k => p.hadap(campur(a, y, k))); await langkah(p, n, i) }
    p.pampat(0); putarKe(p, 0, 0.2)
  }
  // garis finis, hanya untuk pemenang: bidak berlari menembus pita di luar gapura dan pitanya putus di tengah.
  const pita = scene.children.find(o => o.userData.pita), PITA = pita && pita.position.clone(), LINTASAN = -0.378, TEPI = -NROWS / 2
  const tarikPita = d => { const q = pita.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) / 0.54; q.setY(i, (i < q.count / 2 ? 0.04 : -0.04) + d * (1 - abs(u)) * (1.35 - 0.35 * (1 - abs(u)))); q.setZ(i, -0.06 * (1 - u * u)) } q.needsUpdate = true }
  let potongan = []
  function putuskanPita(d0) {
    bunyi('pita'); pita.visible = false; potongan = [-1, 1].map(sisi => {
      const N = 24, geo = new THREE.PlaneGeometry(1, 1, N, 1), q = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2)
      const m = new THREE.Mesh(geo, pita.material); m.castShadow = true; m.frustumCulled = false; efek.add(m)
      const bentuk = t => {
        let x = PITA.x + sisi * 0.54, y = PITA.y; const ds = 0.56 / N
        for (let i = 0; i <= N; i++) {
          const s = i / N, a = 1.5 * halus(0, 0.5, t - 0.12 * s) + 0.5 * s * exp(-3 * t) * sin(11 * t - 4 * s), z = PITA.z - d0 * s * exp(-4 * t) * cos(8 * t) - 0.1 * s * sin(min(1, t) * PI), w = 0.7 * s * halus(0, 0.6, t)
          for (const j of [0, 1]) q.setXYZ(j * (N + 1) + i, x + (j ? 0.04 : -0.04) * sin(w), y, z + (j ? 0.04 : -0.04) * cos(w))
          x -= sisi * ds * (y > LINTASAN + 0.01 ? cos(a) : 1); y = max(LINTASAN + 0.008, y - ds * sin(a))
        } q.needsUpdate = true; geo.computeVertexNormals()
      }
      jalankan(1.6, (_, t) => bentuk(t)); return m
    })
  }
  // berlari: badan condong ke depan, langkah pendek dan cepat, debu di setiap tapak
  async function lari(p, titik, d, tapak, f) {
    const a = p.pos.clone(), arah = titik.clone().sub(a).setY(0), miring = V(arah.z, 0, -arah.x).normalize(), maju = arah.clone().normalize(), q = new THREE.Quaternion(), g = new THREE.Quaternion(); let n = 0
    await jalankan(d, k => {
      const e = campur(k, lembut(k), 0.5), h = e * tapak, l = halus(0, 0.12, k) * (1 - halus(0.86, 1, k)); p.pos.set(campur(a.x, titik.x, e), 0, campur(a.z, titik.z, e))
      p.pos.y = campur(LINTASAN, 0, halus(TEPI - 0.62, TEPI - 0.4, p.pos.z)) + 0.1 * abs(sin(h * PI)); p.guling.quaternion.copy(q.setFromAxisAngle(miring, 0.3 * l)).multiply(g.setFromAxisAngle(maju, 0.13 * l * sin(h * PI))); p.pampat(0.3 * l * max(0, 1 - abs(sin(h * PI)) * 3))
      if (floor(h) !== n) { n = floor(h); for (const w of [-0.1, 0.1]) debu(p.pos.clone().addScaledVector(maju, -0.2).addScaledVector(miring, w), 0.07, 0.4, maju.clone().multiplyScalar(-0.15)) } f?.(p.pos)
    }); p.guling.quaternion.identity(); p.pampat(0)
  }
  async function lewatFinis(p) {
    const b = V(PITA.x, LINTASAN, PITA.z - 1.1), depan = b.clone(), MUKA = BASE_R - 0.04, REGANG = 0.2; tinggalkan(p); fokus({ pos: V(PITA.x + 0.35, 0, PITA.z + 0.45) }, 2.8)
    const y = Math.atan2(depan.x - p.pos.x, depan.z - p.pos.z) - HIGH_YAW, hadap = Math.atan2(sin(y), cos(y)); putarKe(p, hadap, 0.2); await jalankan(0.3, k => p.pampat(0.8 * sin(k * PI))); let putus = false
    await lari(p, b, 0.85, 6, v => { const d = PITA.z - (v.z - MUKA); if (putus || d < 0) return; if (d < REGANG) return tarikPita(d); putus = true; putuskanPita(REGANG); butiran(V(PITA.x, PITA.y, PITA.z - 0.3), 0.3, 0.05, false, 34, 1.6) })
    putarKe(p, 0, 0.25); p.petak = NT; await tunggu(0.25)
  }
  // langkah berlebih: di petak terakhir bidak maju sedikit ke arah gapura, lalu terpental ke belakang sebanyak sisa langkah dalam satu lambungan
  async function terpental(p, sisa) {
    const a = tempat(NT), n = max(1, NT - sisa), ke = tempat(n), maju = V(PITA.x - a.x, 0, PITA.z - a.z).normalize(), ujung = a.clone().addScaledVector(maju, 0.2), t = ke.clone().sub(ujung), sb = V(t.z, 0, -t.x).normalize(), y = Math.atan2(maju.x, maju.z) - HIGH_YAW
    papanTeks(`${p.nama} kelebihan ${sisa} langkah`); putarKe(p, Math.atan2(sin(y), cos(y)) * 0.75, 0.15); await jalankan(0.22, k => { p.pos.lerpVectors(a, ujung, k * k); p.pampat(0.5 * k) })
    bunyi('pegas'); p.a.main('takut'); for (const w of [-0.12, 0.12]) debu(ujung.clone().add(V(w, 0, 0)), 0.07, 0.4); await jalankan(0.12, k => p.pampat(0.5 + 0.9 * sin(k * PI / 2))); tinggalkan(p)
    jalankan(0.16, k => p.pampat(1.4 * (1 - k))); await lompat(p, ke, min(1.1, 0.6 + 0.05 * sisa), { h: min(0.9, 0.32 + 0.08 * sisa), guling: sisa > 5 ? 2 : 1, sumbu: sb }); p.guling.quaternion.identity(); p.petak = n
    papanTeks(`${p.nama} mundur ${sisa} petak`); await mendarat(p); putarKe(p, 0, 0.2); await murung(p)
  }

  // ---------- giliran ----------
  const warnai = (g, c) => { g.traverse(o => { if (o.isMesh && !o.userData.garis && o.material.color.getHexString() === new THREE.Color('#F2B632').getHexString()) { o.material = o.material.clone(); o.material.color.set(c) } }); return g }
  async function giliran(p) {
    papanTeks(`Giliran ${p.nama}`); const c = warnai(salinBenda('cincin-giliran'), p.warna); efek.add(c); c.position.copy(p.pos); const a = p.pos.clone()
    await jalankan(0.5, k => { p.pos.y = a.y + lambung(0.1, 0.8, k, 0.2); p.pampat(max(0, 1 - abs(k - 0.05) / 0.1) * 0.5 + max(0, 1 - abs(k - 0.86) / 0.12) * 0.5); c.scale.setScalar(max(0.001, 0.36 * BB * muncul(0, 0.55, k) * (1 - halus(0.8, 1, k)))) }); p.pampat(0); c.removeFromParent()
  }

  // mulai permainan: semua bidak menunggu di luar papan, berjajar menurut giliran di dekat petak 1. Masuk hanya dengan angka 6
  function antre(...ps) { ps.forEach((p, i) => { p.pada(1); p.petak = 0; p.pos.copy(TUNGGU[i]) }) }
  // kamera pembuka: seluruh papan dilihat tegak dari atas, lalu kamera turun sambil berputar ke pemain yang bersiap
  async function kameraPembuka(d = 3) {
    const kutub = v => { const r = v.length(); return { r, naik: Math.asin(v.y / r), putar: Math.atan2(v.x, v.z) } }, atas = Math.max((NROWS / 2 + 1.3) / Math.tan(cam.fov * PI / 360), (COLS / 2 + 1.3) / (Math.tan(cam.fov * PI / 360) * cam.aspect)); let k = 0
    KAMERA.lintasan = (c, t) => { const b = kutub(c.position.clone().sub(t)), e = lembut(k), r = atas * (b.r / atas) ** e, naik = campur(PI / 2 - 0.002, b.naik, lembut(e)), putar = b.putar * e, T = t.clone().multiplyScalar(halus(0, 0.8, k)); c.position.set(T.x + r * cos(naik) * sin(putar), r * sin(naik), T.z + r * cos(naik) * cos(putar)); c.lookAt(T); c.updateMatrixWorld() }
    await tunggu(0.8); await jalankan(d, q => { k = q }); KAMERA.lintasan = null
  }
  async function masukPapan(p) {
    papanTeks(`${p.nama} masuk ke papan`); fokus(p, 2.2); const ke = tempat(1), depan = V(ke.x, LINTASAN, TUNGGU[0].z)
    putarKe(p, hadapKe(p, depan)); await lompat(p, depan, 0.45, { h: 0.7 }); await tunggu(0.08)
    putarKe(p, hadapKe(p, ke)); await jalankan(0.15, k => p.pampat(0.8 * k)); p.petak = 1; jalankan(0.15, k => p.pampat(0.8 * (1 - k))); await lompat(p, ke, 0.5, { h: 0.12 }); bunyi('kling'); await mendarat(p); putarKe(p, 0, 0.2); await p.a.main('senang')
  }

  // ---------- butiran emas ----------
  const bahanEmas = new THREE.MeshStandardMaterial({ color: '#FFC93C', roughness: 0.35, emissive: '#C97A00', emissiveIntensity: 0.45 }), kubus = new THREE.BoxGeometry(1, 1, 1), acak = i => (sin(i * 127.1 + 11.7) * 43758.5453) % 1
  // terbit dari permukaan kotak bersisi s, dari bawah ke atas; balik: terkumpul kembali
  function butiran(pusat, s, d = 0.8, balik = false, n = 90, sebar = 1) {
    const im = new THREE.InstancedMesh(kubus, bahanEmas, n), o = new THREE.Object3D(); im.boundingSphere = SELURUH; efek.add(im); const D = d + 0.7
    return jalankan(D, (_, t) => {
      const w = balik ? D - t : t
      for (let i = 0; i < n; i++) {
        const y = i / n, sisi = floor(abs(acak(i)) * 4), u = abs(acak(i + 50)) - 0.5, q = [[u, 0.5], [u, -0.5], [0.5, u], [-0.5, u]][sisi], v = w - y * d * 0.85, a = abs(acak(i + 90))
        const g = max(0, v); o.position.set(pusat.x + q[0] * s * (1 + g * 0.9 * sebar) + 0.05 * sin(g * 7 + i), pusat.y + (y - 0.5) * s + g * (0.35 + 0.45 * a) * sebar, pusat.z + q[1] * s * (1 + g * 0.9 * sebar) + 0.05 * cos(g * 6 + i)); o.rotation.set(g * 5 + i, g * 4 + i * 2, 0)
        o.scale.setScalar(v <= 0 ? 0 : (0.018 + 0.022 * a) * halus(0, 0.06, v) * (1 - halus(0.35, 0.68, v))); o.updateMatrix(); im.setMatrixAt(i, o.matrix)
      } im.instanceMatrix.needsUpdate = true
    }).then(() => { im.removeFromParent(); im.dispose() })
  }

  // ---------- Kartu Misteri: kotak "?" ----------
  const meshKotak = n => scene.children.find(o => o.userData.tag === 'kotak' + n && !o.userData.garis)
  function bahanLarut(b) {
    if (b.larut) return b.larut; const u = b.larut = { value: 0 }, m = meshKotak(b.k.petak), s = b.s.toFixed(3)
    m.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.onBeforeCompile = sh => {
      sh.uniforms.uLarut = u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLokal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLokal = position;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLokal; uniform float uLarut;\nfloat gores(vec3 p){ return fract(sin(dot(floor(p * 26.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfloat sisa = vLokal.y / ${s} + 0.5 + gores(vLokal) * 0.22 - uLarut * 1.35; if (uLarut > 0.0 && sisa < 0.0) discard;`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (uLarut > 0.0 && sisa < 0.09) gl_FragColor.rgb = vec3(1.0, 0.86, 0.35);')
    }; o.material.customProgramCacheKey = () => 'larut' + s }); return u
  }
  async function kotakLarut(n) {
    const b = KOTAK.get(n), u = bahanLarut(b), m = meshKotak(n); larut.add(n); bunyi('butir'); butiran(b.c, b.s)
    await (b.proses = jalankan(0.8, k => { u.value = k; m.castShadow = k < 0.5 })); m.visible = false
  }
  // kotak terbentuk lagi begitu petaknya kosong; bila ada yang berhenti lagi sebelum selesai, kotak tetap hilang
  async function kotakKembali(n) {
    const b = KOTAK.get(n), u = bahanLarut(b), m = meshKotak(n); await b.proses; larut.delete(n); await tunggu(0.25); if (larut.has(n)) return; m.visible = true; butiran(b.c, b.s, 0.8, true)
    await tunggu(0.7); await jalankan(0.8, k => { u.value = 1 - k; m.castShadow = k > 0.5 }); u.value = 0
  }

  // ---------- kartu ----------
  const KL = 0.36, KT = 0.516, tepi = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s }
  const geoKartu = new THREE.ExtrudeGeometry(tepi(KL + 0.014, KT + 0.014, 0.03), { depth: 0.01, bevelEnabled: false }).translate(0, 0, -0.005), geoMuka = new THREE.PlaneGeometry(KL, KT)
  const bahanMuka = map => new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4 }), bahanTepi = () => new THREE.MeshBasicMaterial({ color: '#2E1F16', transparent: true }), WAJAH = new Map()
  function kartuBaru(map) {   // punggung menghadap +Z; muka (bila ada) di baliknya
    const g = new THREE.Group(); g.add(new THREE.Mesh(geoKartu, bahanTepi())); const a = new THREE.Mesh(geoMuka, bahanMuka(TEX_PUNGGUNG)); a.position.z = 0.0062; g.add(a)
    const b = new THREE.Mesh(geoMuka, bahanMuka(map || TEX_PUNGGUNG)); b.position.z = -0.0062; b.rotation.y = PI; g.add(b); g.traverse(o => { o.castShadow = false }); return g
  }
  const pudar = (g, a) => g.traverse(o => { if (o.isMesh) o.material.opacity = a })
  // muka kartu: gambar kanvas dari isi yang sama dengan kartu.html
  async function mukaKartu(id) {
    if (WAJAH.has(id)) return WAJAH.get(id)
    const c = KARTU.find(x => x.id === id), im = new Image(); await new Promise((r, x) => { im.onload = r; im.onerror = x; im.src = gambarMuka(id) }); await Promise.all(['800 30px Nunito', '700 30px Nunito'].map(f => document.fonts.load(f)))
    const t = canvasTex(600, 860, (g, w, h) => {   // gambar yang sama dengan kartu di HP, tepinya 10 dari 320 x 450; teks efeknya ditulis di atasnya
      g.drawImage(im, -20, -20, 640, 900); g.textBaseline = 'middle'; g.textAlign = 'left'
      let u = c.efek.length > 120 ? 27 : 32, y = 628; g.fillStyle = '#5A4636'; g.font = `700 ${u}px Nunito, sans-serif`; let baris = ''; for (const k of [...c.efek.split(' '), null]) { const q = k === null ? null : (baris ? baris + ' ' : '') + k; if (q === null || g.measureText(q).width > w - 100) { g.fillText(baris, 48, y); y += u * 1.3; baris = k } else baris = q }
      if (c.catatan) { g.fillStyle = { serang: '#A63A25', tahan: '#285F91', bantu: '#35722A', bencana: '#46367A' }[c.k]; g.font = '800 27px Nunito, sans-serif'; g.fillText(c.catatan, 48, h - 70) }
    }); WAJAH.set(id, t); return t
  }
  const atasBidak = p => p.kepalaDi(0.3)
  // kartu melayang di atas bidak; isinya hanya ada di HP pemilik
  // batas kartu di tangan: 1 di santai, 2 di gelut. p.lama = kartu yang lebih dulu didapat; yang terlama dibuang bila penuh
  const BATAS = GELUT ? 2 : 1, isiTangan = p => (p.kartu ? 1 : 0) + (p.lama ? 1 : 0), JARAK_K = KL + 0.07
  const sampingKartu = x => V(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(x)
  function rapikanKartu(p, dt) {
    if (!p.kartu && p.lama) { p.kartu = p.lama; p.lama = null }
    for (const [g, x] of [[p.kartu, p.lama ? JARAK_K / 2 : 0], [p.lama, -JARAK_K / 2]]) if (g) { g.visible = !D && !p.ditelan;   /* selama duel hanya papan duel yang tampil */ g.userData.x = campur(g.userData.x ?? x, x, 1 - Math.exp(-dt * 14)); g.position.copy(atasBidak(p)).add(sampingKartu(g.userData.x)); g.position.y += 0.025 * sin(detik * 2.4 + p.ci); g.quaternion.copy(cam.quaternion) }
  }
  function pegang(p, g) { if (p.kartu && BATAS > 1) p.lama = p.kartu; p.kartu = g; g.userData.x = p.lama ? JARAK_K / 2 : 0; efek.add(g); g.scale.setScalar(1); g.userData.pemilik = p }
  // kartu baru melayang di samping kartu lama selama pemiliknya memilih di HP: Pakai atau Simpan
  async function dapatKartu(p, asal) {
    const g = kartuBaru(), a = asal.clone(), geser = isiTangan(p) ? JARAK_K * (isiTangan(p) + 1) / 2 : 0, tuju = () => atasBidak(p).add(sampingKartu(geser)); efek.add(g); bunyi('kartu')
    await jalankan(0.75, k => { const b = tuju(), e = lembut(k); g.position.set(campur(a.x, b.x, e), campur(a.y, b.y, k) + 0.5 * k * (1 - k) * 2, campur(a.z, b.z, e)); g.scale.setScalar(max(0.01, muncul(0, 0.5, k))); g.quaternion.copy(cam.quaternion).multiply(E(0, (1 - e) * 2 * PI, 0)) })
    const henti = selalu((_, t) => { g.position.copy(tuju()); g.position.y += 0.03 * sin(t * 5); g.quaternion.copy(cam.quaternion) }); p.pilihan = { g, ambil() { henti(); p.pilihan = null; return g } }
  }
  async function simpanKartu(p) {
    const g = p.pilihan?.ambil() ?? kartuBaru(); if (!g.parent) { efek.add(g); g.position.copy(atasBidak(p)) }
    papanTeks(`${p.nama} menyimpan kartu`); if (isiTangan(p) >= BATAS) buangKartu(p); const b = g.position.clone(), akhir = isiTangan(p) ? JARAK_K / 2 : 0; await jalankan(0.3, k => g.position.copy(b).lerp(atasBidak(p).add(sampingKartu(akhir)), lembut(k))); pegang(p, g)
  }
  /** baru: kartu yang baru didapat, bukan yang sudah dipegang. */
  async function buangKartu(p, baru) {
    const g = baru ?? (p.lama || p.kartu), a = g.position.clone(), s = V(1, 0, 0).applyQuaternion(cam.quaternion); if (!baru) { if (p.lama) p.lama = null; else p.kartu = null } g.userData.pemilik = null
    await jalankan(0.7, k => { g.position.copy(a).addScaledVector(s, 0.35 * k); g.position.y = a.y + 0.12 * sin(min(1, k * 2.5) * PI) - 0.55 * k * k; g.quaternion.copy(cam.quaternion).multiply(E(0, 0, -1.6 * k)); pudar(g, 1 - halus(0.35, 1, k)) }); g.removeFromParent()
  }

  // ---------- lapisan di depan kamera: kartu besar dan dadu ----------
  // digambar sesudah papan dengan kedalaman dikosongkan, jadi tidak pernah tertutup benda papan
  const lapis = new THREE.Scene(), camLapis = new THREE.PerspectiveCamera(cam.fov, 1, 0.1, 60); lapis.environment = scene.environment; lapis.add(new THREE.HemisphereLight('#FFFFFF', '#D9C8A3', 0.6)); { const l = new THREE.DirectionalLight('#FFE6C4', 1.75); l.position.set(-2, 5, 4); lapis.add(l) }
  const isiLapis = new THREE.Group(); lapis.add(isiLapis)
  const keKamera = p => { cam.updateMatrixWorld(); return cam.worldToLocal(p.clone()) }
  // langsung: kartu dari kotak "?" yang dipakai saat itu juga, jadi kartu yang sedang dipegang tidak ikut terpakai
  async function pakaiKartu(p, id, langsung = false) {
    const g = kartuBaru(await mukaKartu(id)), { nama, k: kelompok } = KARTU.find(c => c.id === id); if (p.kartu && !langsung) { p.kartu.removeFromParent(); p.kartu = null } if (kelompok === 'bencana') papanTeks('Kartu Bencana', nama); else papanTeks(`${p.nama} memakai ${nama}`)
    bunyi(kelompok === 'bencana' ? 'bencana' : 'buka'); isiLapis.add(g); const J = 5, S = 2 * J * Math.tan(cam.fov * PI / 360) * 0.66 / KT
    await jalankan(0.7, k => { const a = keKamera(atasBidak(p)), e = lembut(k); g.position.set(campur(a.x, 0, e), campur(a.y, 0, e), campur(a.z, -J, e)); g.scale.setScalar(campur(1, S, e * e)); g.rotation.set(0, PI * halus(0.35, 1, k), 0) })
    await jalankan(1.5, k => { g.rotation.set(0, PI + 0.06 * sin(k * 2 * PI), 0) })
    await jalankan(0.4, k => { const a = keKamera(atasBidak(p)), e = k * k; g.position.set(campur(0, a.x, e), campur(0, a.y, e), campur(-J, a.z, e)); g.scale.setScalar(campur(S, 0.4, lembut(k))); g.rotation.set(0, PI, 0) }); g.removeFromParent(); butiran(atasBidak(p), 0.25, 0.15, false, 40)
  }

  // ---------- benda kartu ----------
  const INDUK = new Map(), bendaKartu = (id, s) => { if (!INDUK.has(id)) { const g = new THREE.Group(); BUILD[id](g, true); INDUK.set(id, g) } const g = INDUK.get(id).clone(), q = new THREE.Group(); g.scale.setScalar(s); q.add(g); efek.add(q); return q }
  const bendaEfek = (n, s) => { const g = salinBenda(n), q = new THREE.Group(); g.traverse(o => { if (o.isMesh) o.visible = true }); g.scale.setScalar(s); q.add(g); efek.add(q); return q }
  const hilang = async (g, d = 0.25) => { const s = g.scale.x; await jalankan(d, k => g.scale.setScalar(max(0.001, s * (1 - lembut(k))))); g.removeFromParent() }
  const muncullah = (g, d = 0.35) => jalankan(d, k => g.scale.setScalar(max(0.001, muncul(0, 1, k))))

  // ---------- ular: benjolan di badan mengikuti bidak yang meluncur di dalamnya ----------
  const benjol = s => hidupkanUlar(s, scene.children.filter(o => o.isMesh && o.userData.tag === s.owner)).uBenjol, layarUlar = V()
  // yang bergerak hanya ular yang kepalanya terlihat di layar, supaya gerakannya tidak terbuang di luar kamera
  const ULAR = ularHidup(SNAKES, s => { if (!s.gerak || s.gerak.uBenjol.value.w || SEMBUNYI && !TERBUKA.has(s.u.kepala)) return false; layarUlar.copy(s.S[0].p).project(cam); return abs(layarUlar.x) < 0.9 && abs(layarUlar.y) < 0.85 && layarUlar.z < 1 }), TENANG = matchMedia('(prefers-reduced-motion: reduce)')
  async function turunUlar(p, s) {
    const n = s.u.kepala; if (SEMBUNYI) await munculJalur(n)
    p.a.main('takut'); tunggu(0.68).then(() => bunyi('telan')); papanTeks(`${p.nama} dimakan ular ${s.sp === SPECIES.sanca ? 'sanca' : 'sawah'}`); await tunggu(0.55)
    const S = s.S, mulut = S[2].p.clone(), maju = S[0].p.clone().sub(S[8].p).setY(0).normalize(), depan = mulut.clone().addScaledVector(maju, 0.06).setY(mulut.y + 0.02), a = p.pos.clone(), u = benjol(s); ULAR.henti(s); tinggalkan(p)
    await jalankan(0.42, k => { p.pos.set(campur(a.x, depan.x, lembut(k)), campur(a.y, depan.y, k) + 4 * 0.42 * k * (1 - k), campur(a.z, depan.z, lembut(k))); p.g.scale.setScalar(campur(1, 0.06, halus(0.45, 1, k))); p.guling.quaternion.setFromAxisAngle(V(1, 0, 0), 2.6 * halus(0.3, 1, k)) }); p.g.visible = false
    let L = 0; const J = S.map((q, i) => L += i ? q.p.distanceTo(S[i - 1].p) : 0), lama = min(2.5, max(1.5, 0.9 + L * 0.2)), P = V()
    await jalankan(lama, k => { const d = L * (0.35 * k + 0.65 * k * k * (3 - 2 * k)); let i = J.findIndex(x => x >= d); if (i < 0) i = J.length - 1; P.copy(S[i].p); p.pos.copy(P); u.value.set(P.x, P.y, P.z, halus(0.04, 0.14, k) * (1 - halus(0.93, 1, k))) }); u.value.w = 0
    const e = S.at(-1).p.clone(), ke = tempat(s.u.ekor); p.g.visible = true; p.pos.copy(e); p.petak = s.u.ekor; bunyi('letup')
    await jalankan(0.4, k => { p.pos.copy(titikLompat(e, ke, 0.45, k)); p.g.scale.setScalar(campur(0.08, 1, muncul(0, 0.8, k))); p.guling.quaternion.setFromAxisAngle(V(1, 0, 0), 2 * PI * k) }); p.guling.quaternion.identity(); p.g.scale.setScalar(1); await mendarat(p); await p.a.main('sedih')
  }
  const mendarat = p => jalankan(0.15, k => p.pampat(0.6 * sin(k * PI))).then(() => p.pampat(0))
  // gelut: jalur yang tersembunyi muncul saat petaknya diinjak, lalu tetap terlihat sampai permainan selesai; koinnya tidak kembali
  const TERBUKA = new Set()
  async function munculJalur(n) { if (TERBUKA.has(n)) return; TERBUKA.add(n); kabari({ terbuka: n }); const c = koin.find(x => x.k.petak === n); bunyi('kling'); bunyi('koin')
    if (!TENANG.matches) await jalankan(0.9, k => { c.putar = 10 * PI * k * k; c.angkat = 0.22 * lembut(min(1, k * 1.6)); c.g.position.y = c.y + c.angkat; skalaKoin(c, 1 + 0.25 * sin(PI * min(1, k * 1.2))) })   // berputar makin cepat, lalu lenyap
    await jalankan(0.2, k => { if (!TENANG.matches) c.putar += 0.5; skalaKoin(c, max(0.01, 1 - k)) }); showPath(TERBUKA); c.putar = c.angkat = 0; skalaKoin(c, 1); butiran(P3(...center(n), 0.2), 0.7, 0.2, false, 60, 0.7) }

  // ---------- tangga: sekali lompat ke puncak ----------
  async function naikTangga(p, l) {
    if (SEMBUNYI) { await munculJalur(l.t.bawah); await tunggu(0.25) }
    const ke = tempat(l.t.atas), y = hadapKe(p, ke, 0.7); putarKe(p, y, 0.12); await jalankan(0.15, k => p.pampat(k)); const a = p.pos.clone(), h = 0.75; tinggalkan(p); bunyi('ayun')
    await jalankan(0.7, k => { p.pos.copy(titikLompat(a, ke, h, k)); p.pampat(-0.45 * sin(k * PI) + max(0, 1 - k * 8)) }); p.petak = l.t.atas; await mendarat(p); putarKe(p, 0); await p.a.main('senang')
  }
  // ---------- jalur di lantai papan: sepeda, ojek, kereta, dan kerbau ----------
  // lurus lewat tengah petak pada ketinggian tetap; berbelok hanya di ujung baris. Benda yang dilewati ditembus.
  function jalur(petak) {
    const T = petak.map(n => tempat(n))
    const R = 0.45, c = new THREE.CurvePath(); let a = T[0]; for (let i = 1; i < T.length; i++) { const p = T[i], u = p.clone().sub(T[i - 1]).normalize(), v = T[i + 1]?.clone().sub(p).normalize(), belok = v && u.dot(v) < 0.9, s = belok ? p.clone().addScaledVector(u, -R) : p; if (!v || belok) { c.add(new THREE.LineCurve3(a, s)); a = s } if (belok) { a = p.clone().addScaledVector(v, R); c.add(new THREE.QuadraticBezierCurve3(s, p, a)) } }
    const L = c.getLength(), N = max(40, round(L * 24)), q = c.getSpacedPoints(N); return k => { const f = min(1, max(0, k)) * N, i = min(N - 1, floor(f)), p = q[i].clone().lerp(q[i + 1], f - i), t = q[min(N, i + 3)].clone().sub(q[max(0, i - 3)]); return { p, yaw: Math.atan2(t.x, t.z), L } }
  }
  // kendaraan: benda menghadap +X; duduk = letak bidak di atasnya
  const KENDARAAN = { sepeda: { s: 0.36 * BB, duduk: [-0.07 * BB, 0.29 * BB, 0] }, ojek: { s: 0.34 * BB, duduk: [-0.11 * BB, 0.275 * BB, 0] }, kereta: { s: 0.42 * BB, duduk: [-0.2 * BB, 0.31 * BB, 0] } }
  // rel kereta digelar di sepanjang jalur, sedikit melewati kedua ujungnya. tumbuh: 0 sampai 1 dari awal; lewat: jarak kereta, rel di belakangnya menghilang
  const bahanRel = new THREE.MeshStandardMaterial({ color: '#8E8A86', roughness: 0.4 }), bahanBantal = new THREE.MeshStandardMaterial({ color: '#D8CDB8', roughness: 0.8 }), tintaRel = new THREE.MeshBasicMaterial({ color: '#2E1F16', side: THREE.BackSide })
  function gelarRel(J, s) {
    const L = J(0).L, SISA = 1.05 * s, JARAK = 0.2 * s, N = Math.ceil((L + 2 * SISA) / JARAK), g = new THREE.Group(), T = 0.012, kotak = (w, h, d, m, n) => { const x = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), m, n); x.boundingSphere = SELURUH; x.receiveShadow = m !== tintaRel; g.add(x); return x }
    const bantal = [kotak(0.1 * s, 0.03 * s, 0.62 * s, bahanBantal, N), kotak(0.1 * s + 2 * T, 0.03 * s + T, 0.62 * s + 2 * T, tintaRel, N)], batang = [kotak(JARAK * 1.12, 0.05 * s, 0.05 * s, bahanRel, 2 * N), kotak(JARAK * 1.12, 0.05 * s + T, 0.05 * s + 2 * T, tintaRel, 2 * N)]
    const titik = i => { const d = (i + 0.5) * JARAK - SISA, j = J(d / L), a = j.yaw - PI / 2, lebih = d < 0 ? d : max(0, d - L); return { p: j.p.addScaledVector(V(1, 0, 0).applyAxisAngle(UP, a), lebih), q: new THREE.Quaternion().setFromAxisAngle(UP, a) } }, M = new THREE.Matrix4(), SATU = V(1, 1, 1), NOL = V(0, 0, 0), D = Array.from({ length: N }, (_, i) => titik(i))
    const atur = (i, e) => { const { p, q } = D[i], u = e > 0 ? SATU.clone().multiplyScalar(max(0.001, e)) : NOL; for (const b of bantal) b.setMatrixAt(i, M.compose(p.clone().setY(p.y + 0.015 * s), q, u)); for (const b of batang) for (const z of [0, 1]) b.setMatrixAt(2 * i + z, M.compose(V(0, 0.045 * s, (z ? 1 : -1) * 0.2 * s).applyQuaternion(q).add(p), q, u)) }
    const semua = f => { for (let i = 0; i < N; i++) atur(i, f(i)); for (const b of [...bantal, ...batang]) b.instanceMatrix.needsUpdate = true }; semua(() => 0); efek.add(g)
    return { g, ujung: k => D[min(N - 1, floor(k * N))].p, tumbuh: k => semua(i => muncul(0, 1, min(1, max(0, (k * (N + 6) - i) / 6)))), lewat: d => semua(i => 1 - halus(0, 0.35, d - SISA * 1.1 - ((i + 0.5) * JARAK - SISA))) }
  }
  async function naikKendaraan(p, id, n) {
    const o = KENDARAAN[id], g = id === 'ojek' ? bendaEfek('motor-ojek', o.s) : bendaKartu(id, o.s), dari = p.petak, ke = min(NT, dari + n), J = jalur(Array.from({ length: ke - dari + 1 }, (_, i) => dari + i)), D = V(...o.duduk)
    const pasang = (k, t) => { const j = J(k); g.position.copy(j.p); g.position.y += 0.015 * sin(t * 22) * (id === 'kereta' ? 0.4 : 1); g.quaternion.copy(E(0, j.yaw - PI / 2, 0)); return D.clone().applyQuaternion(g.quaternion).add(g.position) }
    const rel = id === 'kereta' && gelarRel(J, o.s), RODA = []; g.traverse(x => { if (x.name === 'roda') RODA.push(x) }); let kepul = -1
    // roda berputar sejauh jalannya, dan asapnya tertinggal di belakang
    const gelinding = (jarak, t) => { for (const r of RODA) r.rotation.z = -jarak / (0.095 * o.s); if (floor(t * 22) === kepul) return; kepul = floor(t * 22); const a = V(0, 0, 0).setFromMatrixPosition(RODA[kepul * 3 % RODA.length].matrixWorld), b = V(-1, 0, 0).applyQuaternion(g.quaternion), m = new THREE.Mesh(bolaAsap, bahanAsap); efek.add(m); jalankan(0.7, k => { m.position.copy(a).addScaledVector(b, 0.28 * k); m.position.y += 0.16 * k; m.scale.setScalar(max(0.001, 0.1 * BB * sin(PI * min(1, 0.15 + 0.85 * k)))) }).then(() => m.removeFromParent()) }
    pasang(0, 0); muncullah(g); if (rel) { const u = { pos: rel.ujung(0).clone() }; fokus(u, 1.9); await jalankan(min(1.8, 0.5 + 0.05 * n), k => { rel.tumbuh(k); u.pos.copy(rel.ujung(k)) }); rel.tumbuh(1) } fokus(g, 2.2); p.a.main('senang'); bunyi(id); const a = p.pos.clone(), arah0 = J(0).yaw - HIGH_YAW; tinggalkan(p)
    await jalankan(0.45, k => { const q = pasang(0, 0); p.pos.copy(titikLompat(a, q, max(0.5, q.y - a.y + 0.2), k)); p.hadap(Math.atan2(sin(arah0), cos(arah0)) * lembut(k)) }); if (rel) await jalankan(0.45, (k, t) => { p.pos.copy(pasang(0, t)); gelinding(0.5 * k * k, t) })   // roda berputar di tempat dulu, lalu melaju
    const lama = min(2.5, 0.8 + n * 0.085), asap = selalu((_, t) => { if (id === 'ojek' && floor(t * 14) !== asap.n) { asap.n = floor(t * 14); const s = new THREE.Mesh(bolaAsap, bahanAsap); s.position.copy(g.position).addScaledVector(V(0, 0, 1).applyAxisAngle(UP, J.y ?? 0), -0.32 * BB); s.position.y += 0.1; efek.add(s); jalankan(0.5, k => s.scale.setScalar(max(0.001, 0.05 * sin(k * PI) * (1 + k)))).then(() => s.removeFromParent()) } })
    await jalankan(lama, (k, t) => { const e = lembut(k); p.pos.copy(pasang(e, t)); if (rel) { gelinding(0.5 + e * J(0).L, t); rel.lewat(e * J(0).L) } const y = J(e).yaw; J.y = y; p.hadap(Math.atan2(sin(y - HIGH_YAW), cos(y - HIGH_YAW))) }); asap(); diamkan(id); if (rel) { const L = J(0).L; jalankan(0.6, k => rel.lewat(L + k * 3 * o.s)).then(() => rel.g.removeFromParent()) }
    p.petak = ke; const b = p.pos.clone(); jalankan(0.35, k => { g.position.y += 0.012; g.scale.setScalar(max(0.001, 1 - lembut(k))) }).then(() => g.removeFromParent()); const y0 = p.yaw
    await jalankan(0.4, k => { p.pos.copy(titikLompat(b, tempat(ke), 0.3, k)); p.hadap(y0 * (1 - k)) }); fokus(p); await mendarat(p); if (dari + n > NT) await terpental(p, dari + n - NT)
  }
  const bolaAsap = new THREE.SphereGeometry(1, 16, 12), bahanAsap = new THREE.MeshStandardMaterial({ color: '#FFF8E8', roughness: 1 })

  // ---------- jalan pintas ----------
  async function jalanPintas(p) {
    const l = LADDERS.filter(q => q.t.bawah > p.petak).sort((a, b) => a.t.bawah - b.t.bawah)[0]; if (!l) return p.a.main('sedih')
    const J = [], n = l.t.bawah - p.petak
    for (let i = 1; i <= n * 2; i++) { const a = p.petak + (i - 1) / 2, x0 = P3(...center(floor(a)), 0), x1 = P3(...center(Math.ceil(a)), 0), d = P3(...center(min(l.t.bawah, floor(a) + 1)), 0).sub(P3(...center(floor(a)), 0)), g = bendaEfek('jejak-kaki', 1.1); g.position.copy(x0.lerp(x1, a % 1)).setY(0.004); g.rotation.y = Math.atan2(-d.x, -d.z); g.scale.setScalar(0.001); J.push(g) }
    for (const g of J) { muncullah(g, 0.22); await tunggu(min(0.12, 1.4 / J.length)) } await tunggu(0.2)
    putarKe(p, hadapKe(p, tempat(l.t.bawah))); await jalankan(0.15, k => p.pampat(k)); const ke = tempat(l.t.bawah); tinggalkan(p); bunyi('portal', { nada: 5 }); await lompat(p, ke, 0.75, { h: 0.7, f: k => p.pampat(-0.4 * sin(k * PI)) }); p.petak = l.t.bawah; J.forEach(g => hilang(g)); await mendarat(p); await naikTangga(p, l)
  }

  // ---------- tukar tempat ----------
  async function tukarTempat(p, q) {
    const M = bendaEfek('portal-merah', 0.4 * BB), B = bendaEfek('portal-biru', 0.4 * BB), a = p.pos.clone(), b = q.pos.clone(), na = p.petak, nb = q.petak; M.position.copy(a); B.position.copy(b); const putar = selalu((_, t) => { M.rotation.y = B.rotation.y = t * 5 }); q.a.main('takut'); bunyi('portal'); fokus({ pos: a.clone().lerp(b, 0.5) }, 2)
    await Promise.all([muncullah(M, 0.3), muncullah(B, 0.3)]); const h = PAWN_TOP + 0.12
    await jalankan(0.4, k => { for (const [x, s] of [[p, a], [q, b]]) { x.pos.y = s.y + lambung(0, 0.4, k, 0.1) - h * halus(0.25, 1, k) ** 1.5; x.guling.rotation.y = 5 * k; x.g.scale.setScalar(1 - 0.35 * k) } })
    p.pos.copy(b); q.pos.copy(a); p.petak = nb; q.petak = na; await jalankan(0.15, () => { p.pos.y = b.y - h; q.pos.y = a.y - h })
    await jalankan(0.45, k => { for (const [x, s] of [[p, b], [q, a]]) { x.pos.y = s.y - h * (1 - halus(0, 0.6, k)) + lambung(0.3, 1, k, 0.3); x.guling.rotation.y = 5 * (1 - k); x.g.scale.setScalar(campur(0.65, 1, k)) } }); p.guling.rotation.y = q.guling.rotation.y = 0
    putar(); hilang(M); hilang(B); mendarat(p); await mendarat(q); q.a.main('sedih'); await p.a.main('senang')
  }

  // ---------- teleport: portal turun menelan pemain dari kepala ke kaki, lalu pemain dari petak lain terlempar keluar ----------
  // Bagian tubuh di atas portal tidak digambar. Bahannya disalin sekali per bidak supaya bidak dan benda lain tidak ikut terpotong.
  R3.localClippingEnabled = true; const KLIP = new Map()
  function klip(p, y) {
    let q = KLIP.get(p); if (!q) KLIP.set(p, q = { bidang: new THREE.Plane(V(0, -1, 0), 0), bahan: new Map(), asli: null }); q.bidang.constant = y; if (q.asli) return
    q.asli = []; p.g.traverse(o => { if (!o.isMesh) return; const m = o.material; let c = q.bahan.get(m); if (!c) { c = m.clone(); c.clippingPlanes = [q.bidang]; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; q.bahan.set(m, c) } if (m.map) c.map = m.map; q.asli.push([o, m]); o.material = c })
  }
  const lepasKlip = p => { const q = KLIP.get(p); q?.asli?.forEach(([o, m]) => { o.material = m }); if (q) q.asli = null }
  async function teleport(p, q) {
    const a = p.pos.clone(), b = q.pos.clone(), na = p.petak, nb = q.petak, mulai = PAWN_TOP + 0.3 + (p.kartu || q.kartu ? KL * 1.5 : 0), S = 0.5 * BB, L = [[p, a], [q, b]].map(([x, s]) => { const g = bendaEfek('portal-ungu', S); g.position.copy(s); g.position.y += mulai; return { x, s, g } })
    const putar = selalu((_, t) => { for (const { g } of L) g.children[0].rotation.y = -t * 6 }); fokus({ pos: a.clone() }, 1.9); await tunggu(0.35); bunyi('teleport'); p.a.main('takut'); q.a.main('takut'); await Promise.all(L.map(({ g }) => muncullah(g, 0.45))); await tunggu(0.2)
    await jalankan(0.95, k => { const e = k * k * (3 - 2 * k); for (const { x, s, g } of L) { const y = 0.02 + mulai * (1 - e); g.position.y = s.y + y; g.scale.setScalar(1 + 0.1 * sin(k * 5 * PI) * (1 - k)); if (y < PAWN_TOP + 0.3) x.ditelan = true; klip(x, s.y + y + 0.02 * S); x.pampat(-0.35 * sin(PI * min(1, k * 1.1))) } })
    for (const { x, s } of L) { x.g.visible = false; lepasKlip(x); x.pampat(0); debu(s, 0.16) }; await tunggu(0.35)
    p.petak = nb; q.petak = na; p.pos.copy(b); q.pos.copy(a); const h = PAWN_TOP + 0.12, H = 1.15
    const keluar = async (x, s, g) => {
      const sb = sumbuLayar(); bunyi('lompat'); x.pos.y = s.y - h; x.g.visible = true; let tutup = false
      await jalankan(1, k => { x.pos.y = s.y + (k < 0.5 ? -h + (H + h) * (1 - (1 - 2 * k) ** 2) : H * (1 - (2 * k - 1) ** 2)); x.g.scale.setScalar(campur(0.6, 1, halus(0, 0.35, k))); x.guling.quaternion.setFromAxisAngle(sb, 2 * PI * halus(0.12, 0.9, k)); g.scale.setScalar(tutup ? g.scale.x : 1 + 0.18 * sin(PI * min(1, k * 4))); if (k > 0.45 && !tutup) { tutup = true; hilang(g, 0.25) } })
      x.guling.quaternion.identity(); x.ditelan = false; await mendarat(x)
    }
    await keluar(q, a, L[0].g); q.a.main(na < nb ? 'sedih' : 'senang'); await tunggu(0.35); fokus({ pos: b.clone() }, 1.9); await tunggu(0.75); await keluar(p, b, L[1].g); putar(); fokus(p, 2.2); await p.a.main(nb > na ? 'senang' : 'sedih')
  }

  // ---------- dadu di depan kamera ----------
  const MUKA = { 1: V(0, 1, 0), 6: V(0, -1, 0), 3: V(1, 0, 0), 4: V(-1, 0, 0), 2: V(0, 0, 1), 5: V(0, 0, -1) }; let indukDadu
  const siapDadu = () => { if (!indukDadu) { indukDadu = new THREE.Group(); die(indukDadu, 0.6, [0, 0, 0], [0, 0, 0]); kartunkan(indukDadu); indukDadu.traverse(o => { o.castShadow = o.receiveShadow = false }) } return indukDadu.clone() }
  function dadu(nilai, x, yaw) {
    const g = siapDadu(), w = new THREE.Group(); w.add(g); isiLapis.add(w); w.rotation.x = 0.75; const q = E(0, yaw, 0).multiply(new THREE.Quaternion().setFromUnitVectors(MUKA[nilai], UP)); g.quaternion.copy(q)
    const jatuh = jalankan(0.9, k => { const y = k < 0.45 ? 1 - (k / 0.45) ** 2 : k < 0.75 ? 0.22 * 4 * ((k - 0.45) / 0.3) * (1 - (k - 0.45) / 0.3) : 0.05 * 4 * ((k - 0.75) / 0.25) * (1 - (k - 0.75) / 0.25), s = 1 - halus(0, 0.85, k); w.position.set(x + 0.5 * s, -0.75 + 2.9 * y, -5); g.quaternion.copy(q).multiply(E(7 * s, 5 * s, 6 * s)) }); return { w, jatuh, hapus: () => hilang(w) }
  }

  // ---------- duel: dua bidak di satu petak ----------
  // layar duel digambar di kanvas halaman (duel.js) di atas papan; bidak 3D tetap terlihat di tengahnya.
  // Jangan dijadikan tekstur: menyalin gambar sebesar layar ke GPU 30 kali per detik menurunkan papan dari 25 ke 8 FPS.
  function layarDuel() {
    const c = document.createElement('canvas'), W = 720 * cam.aspect, S = max(1, innerHeight * min(1.5, devicePixelRatio) / 720); c.className = 'duel'; c.width = round(W * S); c.height = round(720 * S); const g = c.getContext('2d'); g.scale(S, S); let fase, akhir = 0; R3.domElement.after(c)
    return { gambar: s => { const kini = performance.now(); if (s.fase === fase && kini - akhir < 30) return; fase = s.fase; akhir = kini; gambarDuel(g, W, s) }   // panel cukup 30 gambar per detik; bidaknya tetap penuh
      , hapus: () => c.remove() }
  }
  // p baru datang ke petak q. jenis: 'kgb' | 'otak' | 'cepat'; hasil: p menang (true), q menang (false), atau seri (null)
  // lagi: tidur kembali setelah dibangunkan untuk duel. giliran: banyak giliran yang hilang; pandemi 2 dan tanpa petir
  async function tidurkan(q, bantal, lagi = false, giliran = 1) {
    // rebah di lantai ke arah yang paling lapang dan tidak menimpa bidak lain
    const a = q.pos.clone(), S = 0.36 * BB, arah = Array.from({ length: 12 }, (_, i) => HIGH_YAW + (i - 5) * PI / 6), tinggi = y => { const u = V(cos(y), 0, -sin(y)); return max(...[-0.5, -0.25, 0, 0.25, 0.5].map(t => tinggiDi(a.x + u.x * t, a.z + u.z * t, 0.3) + (pemain.some(x => x !== q && x.g.visible && Math.hypot(x.pos.x - a.x - u.x * t, x.pos.z - a.z - u.z * t) < 0.55) ? 1 : 0))) }, yaw = arah.map(y => [tinggi(y) + 0.02 * abs(Math.atan2(sin(y - HIGH_YAW), cos(y - HIGH_YAW))), y]).sort((m, n) => m[0] - n[0])[0][1], y0 = 0.003
    const Y = E(0, yaw, 0), u = V(1, 0, 0).applyQuaternion(Y); bantal.quaternion.copy(Y); bantal.children[0].scale.set(S * 0.9, S * 0.75, S * 0.75)
    const dasar = a.clone().setY(y0).addScaledVector(u, 0.06 * BB); jalankan(0.35, k => { bantal.position.copy(dasar); bantal.position.y += 0.9 * (1 - k * k) }); q.a.main('takut')
    // berdiri menghadap ujung kaki, lalu jatuh ke belakang ke atas bantal
    const rebah = Y.clone().multiply(E(0, 0, PI / 2)), putar = E(0, -yaw, 0), t0 = q.arah.quaternion.clone(), t1 = E(0, PI / 2, 0); await jalankan(0.45, k => { q.pos.set(campur(a.x, dasar.x + u.x * 0.3 * BB, lembut(k)), a.y + lambung(0, 1, k, 0.5), campur(a.z, dasar.z + u.z * 0.3 * BB, lembut(k))) ; q.pos.y = campur(a.y, y0 + 0.15 * BB - PUTAR_Y, k) + lambung(0, 1, k, 0.45); const e = lembut(k); q.alas.scale.setScalar(max(0.001, 1 - e)); q.guling.quaternion.identity().slerp(rebah, e); q.arah.quaternion.slerpQuaternions(t0, t1, e); q.isi.position.set(0, campur(-PUTAR_Y, 0, e), 0) })
    if (GELUT && !lagi && giliran < 2) petir(q); q.a.main(null); q.a.wajahTetap = 'tidur'; q.a.g = { ...q.a.g, tiap: x => x.wajah('tidur') }; await tunggu(0.25); const sel = kainSelimut(q, dasar, Y)
    await jalankan(0.4, k => { sel.position.copy(dasar); sel.position.y += 0.7 * (1 - k * k) }); papanTeks(lagi ? `${q.nama} tidur lagi` : `${q.nama} tertidur, kehilangan ${giliran > 1 ? giliran : 'satu'} giliran`); const Z = [0, 1, 2].map(() => bendaEfek('huruf-z', 1)); fokus(q, 3)
    // tidur terus berjalan melewati giliran pemain lain dan gilirannya sendiri yang terlewat; q.bangun() dipanggil saat ia melempar dadu lagi
    const tidur = selalu((_, t) => { q.guling.scale.setScalar(1 + 0.02 * sin(t * 3)); sel.scale.set(1, 1 + 0.05 * sin(t * 3), 1); Z.forEach((z, i) => { const k = (t / 1.8 + i / 3) % 1; z.position.copy(dasar).addScaledVector(u, -0.25 * BB).add(V(0.1 * sin(k * 6 + i) + 0.12 * k, 0.4 + 0.65 * k, 0)); z.quaternion.copy(cam.quaternion); z.scale.setScalar(max(0.001, (0.4 + 0.7 * k) * muncul(0, 0.2, k) * (1 - halus(0.75, 1, k)))) }) })
    q.bangun = async () => { q.bangun = null; tidur(); Z.forEach(z => z.removeFromParent()); hilang(sel); q.guling.scale.setScalar(1); const b = q.pos.clone(); hilang(bantal, 0.45); await jalankan(0.45, k => { const e = lembut(k); q.alas.scale.setScalar(max(0.001, e)); q.pos.copy(titikLompat(b, a, 0.35, k)); q.guling.quaternion.copy(rebah).slerp(new THREE.Quaternion(), e); q.arah.quaternion.slerpQuaternions(t1, t0, e); q.isi.position.y = campur(0, -PUTAR_Y, e) }); q.a.main('menunggu'); await mendarat(q) }
  }
  // Duel berjalan sepotong-sepotong mengikuti server: buka (roda dan hitung mundur), tiap ronde, lalu hasil. D = duel yang sedang berlangsung
  let D = null
  async function bukaDuel(p, q, jenis, langsung = false) {
    kabari({ duel: true })   // panel halaman induk menyingkir selama duel
    // pemain yang tidur bangun untuk duel, lalu tidur lagi setelah semuanya selesai; gilirannya tetap terlewat
    if (q.bangun) { fokus(q, 2.7); papanTeks(`${q.nama} bangun untuk duel`); await q.bangun(); await tunggu(0.3) }
    const n = q.petak, c = tempat(n), s = V(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize(), arah = p.pos.clone().sub(c).dot(s) > 0 ? 1 : -1, tepi = a => c.clone().addScaledVector(s, 0.36 * a), kiri = arah < 0 ? p : q, kanan = arah < 0 ? q : p
    D = { p, q, kiri, kanan, jenis, n, c, balik: kiri !== p, nilai: [[], []], siap: [false, false], dorong: 0.5, henti: null, dasar: { kiri: { nama: kiri.nama, warna: kiri.warna }, kanan: { nama: kanan.nama, warna: kanan.warna } } }
    tinggalkan(p); p.petak = n; fokus({ pos: c }, 2.7); const geser = q.pos.clone()
    if (langsung) { p.pos.copy(tepi(arah)); q.pos.copy(tepi(-arah)); ngotot(p); ngotot(q); D.L = layarDuel(); return }
    jalankan(0.3, k => { const e = halus(0.55, 1, k); q.pos.lerpVectors(geser, tepi(-arah), e); q.pampat(sin(e * PI) * 0.8) }); await lompat(p, tepi(arah), 0.3, { h: 0.3 }); debu(c.clone(), 0.08, 0.4)
    papanTeks(`Duel: ${kiri.nama} lawan ${kanan.nama}`); putarKe(kiri, hadapKe(kiri, kanan.pos, 0.42), 0.2); putarKe(kanan, hadapKe(kanan, kiri.pos, 0.42), 0.2); ngotot(p); ngotot(q); await tunggu(0.9)
    const L = D.L = layarDuel(), ID = Object.keys(PERMAINAN), akhir = 8 * PI - ID.indexOf(jenis) * 2 * PI / 3 + 0.35
    papanTeks('Roda memilih permainan'); tunggu(0.35).then(() => bunyi('roda')); await jalankan(0.35, k => L.gambar({ fase: 'roda', putar: 0, k: muncul(0, 1, k) })); await jalankan(2.4, k => L.gambar({ fase: 'roda', putar: akhir * (1 - (1 - k) ** 3), k: 1 })); await jalankan(0.9, () => L.gambar({ fase: 'roda', putar: akhir, k: 1, hasil: jenis }))
    papanTeks(PERMAINAN[jenis], 'Lihat HP-mu'); kabari({ hitung: true }); await jalankan(3, (k, t) => L.gambar({ ...D.dasar, fase: 'hitung', t, n: 3 - min(2, floor(t)), k: t % 1 }))
  }
  const sisi = x => D.balik ? [x[1], x[0]] : [...x], sisiKe = u => u === null ? null : D.balik ? 1 - u : u   // urutan server (pendatang dulu) menjadi kiri dan kanan
  /** Ekspresi selama duel, berulang sampai hasilnya keluar. Dengan gerakan dikurangi, posenya saja. */
  const ngotot = b => { b.a.main('ngotot'); if (TENANG.matches) b.a.g = { ...b.a.g, tiap: null } }
  const reaksi = u => { if (u !== null) [D.kiri, D.kanan][u].a.main('senang', { lalu: 'ngotot' }) }   // yang kalah ronde tetap ngotot
  const nilaiDuel = dari => D.nilai.map(x => Array.from({ length: max(dari, x.length) }, (_, i) => x[i] ?? null))
  // selama kedua pemain bermain di HP: jam, siapa yang sudah menjawab, dan meteran
  function duelBerjalan(t, sisa) {
    D.siap = [false, false]; D.henti?.(); const awal = detik, total = t.detik, j = () => { const s = max(0, sisa / 1000 - (detik - awal)); return [Math.ceil(s), s / total] }; let l = 0
    papanTeks(PERMAINAN[t.jenis], t.jenis === 'cepat' ? 'Dorong meteran sampai ujung' : t.ronde > 3 ? 'Babak Penentuan' : `${t.jenis === 'kgb' ? 'Ronde' : 'Soal'} ${t.ronde} dari ${t.dari}`)
    D.henti = selalu((_, w) => {
      const jam = j(), dt = w - l; l = w
      if (t.jenis === 'kgb') D.L.gambar({ ...D.dasar, fase: 'kgb', pilihan: [null, null], siap: D.siap, nilai: nilaiDuel(t.dari), jam })
      if (t.jenis === 'otak') D.L.gambar({ ...D.dasar, fase: 'otak', soal: t.soal, opsi: t.opsi, siap: D.siap, jawab: [null, null], nilai: nilaiDuel(t.dari), jam })
      if (t.jenis === 'cepat') { D.terlihat = campur(D.terlihat ?? 0.5, D.dorong, 1 - exp(-dt * 12)); for (const [i, b] of [D.kiri, D.kanan].entries()) b.pampat(max(0, sin(w * (i ? 31 : 34))) * 0.45); D.L.gambar({ ...D.dasar, fase: 'cepat', dorong: D.terlihat, t: w, jam }) }
    })
  }
  function duelBerhenti() { D?.henti?.(); if (D) { D.henti = null; D.kiri.pampat(0); D.kanan.pampat(0) } }
  async function rondeDuel(k) {
    if (k.j === 'rondeCepat') { const dorong = D.balik ? 1 - k.dorong / 100 : k.dorong / 100, u = dorong === 0.5 ? null : dorong > 0.5 ? 0 : 1; reaksi(u); return jalankan(1.4, () => D.L.gambar({ ...D.dasar, fase: 'cepat', dorong, t: 0, selesai: true, unggul: u })) }
    if (k.j === 'rondeKgb') { const u = sisiKe(k.menang), pilihan = sisi(k.pilihan); for (const i of [0, 1]) D.nilai[i][k.ronde - 1] = u === null ? 'seri' : u === i; reaksi(u); return jalankan(1.8, q => D.L.gambar({ ...D.dasar, fase: 'kgb', pilihan, siap: [1, 1], buka: max(0.001, q), unggul: u, nilai: nilaiDuel(3) })) }
    const jawab = sisi(k.jawab), poin = sisi(k.poin), unggul = poin[0] === poin[1] ? null : poin[0] ? 0 : 1; for (const i of [0, 1]) D.nilai[i][k.ronde - 1] = poin.some(Boolean) ? poin[i] : 'seri'; reaksi(unggul)
    await jalankan(1.9, () => D.L.gambar({ ...D.dasar, fase: 'otak', soal: k.soal, opsi: k.opsi, kunci: k.kunci, jawab, poin, unggul, ms: sisi(k.ms), siap: [1, 1], buka: 1, nilai: nilaiDuel(3) }))
  }
  async function hasilDuel(k) {
    const { p, q, n, c } = D; D.L.hapus(); D = null; kabari({ duel: false }); fokus({ pos: tempat(max(1, n - 2)) }, 2.6)
    const mundur = async ({ p: i, ke }, d) => { const b = pemain[i], m = n - ke, t = tempat(ke).sub(b.pos), sb = V(t.z, 0, -t.x).normalize(); b.petak = 0; b.petak = ke; await lompat(b, tempat(ke), d, { h: m > 1 ? 0.6 : 0.3, guling: m > 1 ? 1 : 0, sumbu: sb }); b.guling.quaternion.identity(); await mendarat(b); putarKe(b, 0, 0.2) }
    if (k.menang === null) { kabari({ sorot: PUTAR.ke }); papanTeks('Seri, keduanya mundur'); p.a.main('takut'); q.a.main('takut'); await tunggu(0.5); p.petak = q.petak = 0; if (larut.has(n)) kotakKembali(n); await Promise.all(k.mundur.map((x, i) => mundur(x, 0.75 + 0.15 * i))); await Promise.all([p, q].some(meluncur) ? [p, q].filter(meluncur).map(murung) : [murung(p), murung(q)]); return }
    const M = pemain[k.menang], K = M === p ? q : p; papanTeks('Pemenang duel'); bunyi('gulung'); await tunggu(0.86); M.a.main('senang'); K.a.main('takut'); kabari({ sorot: PUTAR.ke }); bunyi('fanfare'); papanTeks(`${M.nama} menang duel`, `${K.nama} mundur ${n - k.mundur[0].ke} petak`); const [{ ke }] = k.mundur; await mundur(k.mundur[0], 0.7); diamkan('fanfare'); bunyi('kalah'); if (KOTAK.has(ke) && !larut.has(ke)) kotakLarut(ke); const lanjut = meluncur(K), a = M.pos.clone(); murung(K); await jalankan(0.3, e => M.pos.lerpVectors(a, c, lembut(e))); M.pos.copy(c); putarKe(M, 0, 0.2); const girang = M.a.main('senang'); if (!lanjut) await girang
  }

  // ---------- bonus landmark ----------
  // urutan sama dengan baris papan. Bonus langsung berlaku, bukan kartu. Sesudah dipakai, landmarknya istirahat satu putaran
  const LANDMARK = [['Danau Toba', 'maju 10 petak, yang dilewati mundur'], ['Rumah Gadang', 'maju 5, yang dekat di belakang maju 2'], ['Monas', 'lihat 6 petak di depan, lalu pilih'], ['Angklung', 'kartu semua lawan rontok, lalu maju'], ['Borobudur', 'dadu dikali 3'], ['Perahu Klotok', 'maju atau mundur sesuai dadu'], ['Candi Bentar', 'pilih maju 1, 2, atau 3'], ['Kapal Pinisi', 'maju sampai ujung baris'], ['Komodo', 'lawan mundur, pemakainya maju'], ['Honai', 'dua dadu, pilih satu angka']]
  // Landmark satu setengah kali ukuran aslinya, paling lebar satu petak. besar: perbesaran tiap landmark, supaya yang naik ke atas kepala dan yang ditumpangi tetap seukuran semula.
  const DIAM = ICONS.map(({ g }) => { const u = new THREE.Box3().setFromObject(g).getSize(V()), besar = min(1.5, 0.98 / max(u.x, u.z)); g.scale.multiplyScalar(besar); g.position.y *= besar; g.updateMatrixWorld(true); return { p: g.position.clone(), r: g.rotation.y, s: g.scale.x, besar, kotak: new THREE.Box3().setFromObject(g) } }), pulihkanLandmark = () => ICONS.forEach((i, k) => { i.g.position.copy(DIAM[k].p); i.g.rotation.set(0, DIAM[k].r, 0); i.g.scale.setScalar(DIAM[k].s); i.g.visible = true; if (k === 8) patungkanKomodo() })
  // Landmark yang menutupi bidak menjadi tembus pandang: bidak yang berdiri atau lewat di petaknya, dan yang berada di belakangnya dilihat dari kamera
  const TIRAI = ICONS.map(({ g }, k) => { const m = new Set(); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; m.add(o.material) } }); return { g, m: [...m], a: 1, d: DIAM[k] } }), sinar = new THREE.Ray(), titikKena = V()
  const tertutup = (kotak, p) => { if (kotak.containsPoint(titikKena.copy(p.pos).setY(p.pos.y + 0.05))) return true; for (const y of [0.15, 0.5, 0.85]) { const b = titikKena.copy(p.pos); b.y += PAWN_TOP * y; const jauh = b.distanceTo(cam.position); sinar.origin.copy(cam.position); sinar.direction.copy(b).sub(cam.position).normalize(); if (sinar.intersectBox(kotak, titikKena) && titikKena.distanceTo(cam.position) < jauh) return true } return false }
  function samarkanLandmark(dt) { for (const t of TIRAI) { const samar = t.g.position.distanceToSquared(t.d.p) < 1e-6 && pemain.some(p => p.g.visible && tertutup(t.d.kotak, p)), a = samar ? 0.28 : 1; if (t.a === a) continue; t.a = abs(t.a - a) < 0.01 ? a : campur(t.a, a, 1 - exp(-dt * 9)); for (const m of t.m) m.opacity = t.a } }
  /** Tiruan landmark untuk ditumpangi atau berjalan: tetap padat walau aslinya sedang tembus pandang. */
  const tiruanLandmark = k => { const c = ICONS[k].g.clone(); c.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.opacity = 1 } }); return c }
  /** Salinan komodo yang bertulang: g untuk dipasang, z dan pose untuk menggerakkannya. */
  function komodoBaru(s = 1) { const c = tiruanLandmark(8); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(s); return c }
  // selama disapa, landmark komodo diganti salinan bertulang di tempat yang sama
  let patung = null
  function patungkanKomodo() { if (!patung) return; patung.henti(); patung.c.removeFromParent(); for (const m of patung.asli) m.visible = true; patung = null }
  function sapaKomodo() {
    patungkanKomodo(); const g = ICONS[8].g, c = komodoBaru(), asli = g.children.filter(o => o.isMesh); g.add(c); const { z, pose } = komodoHidup(c); for (const m of asli) m.visible = false
    patung = { c, asli, henti: selalu((_, t) => { z.jalan = 0.55 * max(0, 1 - t / 0.9); z.fase = t * 9; z.lihat = 0.8 * sin(t * 2.4); z.angguk = 0.25 * sin(t * 1.7); pose(t) }) }
  }
  const SAPAAN = ['toba', 'gadang', 'monas', 'angklung', 'borobudur', 'klotok', 'bentar', 'pinisi', 'buas', 'honai']   // bunyi tiap landmark saat ada yang menginjaknya
  // landmark naik ke atas kepala bidak, membesar, dan berputar sekali; mengembalikan fungsi untuk melenyapkannya
  async function sapaLandmark(p, k) {
    const g = ICONS[k].g, d = DIAM[k], naik = PAWN_TOP + 0.06, atur = e => { const u = campur(1, 1.8 / d.besar, e); g.position.set(d.p.x, d.p.y * u + naik * e, d.p.z); g.scale.setScalar(d.s * u); g.rotation.y = d.r + 2 * PI * e }
    fokus(p, 2.1); bunyi(SAPAAN[k]); papanTeks(LANDMARK[k][0], LANDMARK[k][1]); p.a.main('senang'); if (k === 8) sapaKomodo(); await jalankan(0.8, q => atur(lembut(q))); butiran(g.position.clone().add(V(0, 0.25, 0)), 0.4, 0.6, false, 60); await tunggu(1.3); return () => lenyapkanLandmark(k)
  }
  const petakRata = new THREE.PlaneGeometry(0.9, 0.9).rotateX(-PI / 2)
  /** Petak yang bisa dituju: seluruh petaknya berdenyut terang, dengan cincin di tengahnya. */
  const cincinPetak = (n, warna) => {
    const c = warnai(salinBenda('cincin-giliran'), warna), a = new THREE.Mesh(petakRata, new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0, depthWrite: false })); efek.add(c, a); c.position.copy(tempat(n)).setY(0.004); a.position.copy(tempat(n)).setY(0.012); a.renderOrder = 1
    selalu((_, t) => { if (!c.parent) return; c.scale.setScalar(0.36 * BB * min(1, t * 5) * (1 + 0.07 * sin(t * 9))); a.material.opacity = min(1, t * 4) * (TENANG.matches ? 0.75 : 0.65 + 0.3 * sin(t * 6)) }); return { hapus: () => { c.removeFromParent(); a.removeFromParent() } }
  }
  async function lemparDadu(p, tenaga, ...angka) { papanTeks(`${p.nama} melempar dadu`, tenaga ? `Tenaga ${tenaga}` : ''); const D = angka.map((a, i) => dadu(a, angka.length > 1 ? i * 0.84 - 0.42 : -0.42, i ? -0.35 : 0.5)); tunggu(0.4).then(() => bunyi('dadu')); await Promise.all(D.map(d => d.jatuh)); return () => D.forEach(d => d.hapus()) }
  // bidak menumpang tiruan landmark (perahu atau kapal) sejauh n petak, boleh mundur
  async function tumpangi(p, k, n, besar, tinggi) {
    const c = tiruanLandmark(k), g = new THREE.Group(), dari = p.petak, ke = max(1, min(NT, dari + n)), J = jalur(Array.from({ length: abs(ke - dari) + 1 }, (_, i) => dari + i * Math.sign(n))), biru = new THREE.MeshStandardMaterial({ color: '#7CC8E8', roughness: 0.3 })
    c.position.set(0, DIAM[k].p.y / DIAM[k].besar, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(DIAM[k].s / DIAM[k].besar); g.add(c); efek.add(g); const pasang = (e, t) => { const j = J(e); g.position.copy(j.p); g.position.y = 0.02 + 0.02 * sin(t * 9); g.rotation.set(0.05 * sin(t * 7), j.yaw - PI / 2 + (n < 0 ? PI : 0), 0); return V(j.p.x, g.position.y + tinggi, j.p.z) }
    const suara = k === 7 ? 'layar' : 'mesin'; bunyi(suara); pasang(0, 0); fokus(g, 2.2); jalankan(0.35, q => g.scale.setScalar(max(0.001, besar * muncul(0, 1, q)))); const a = p.pos.clone(); tinggalkan(p); await jalankan(0.45, q => p.pos.copy(titikLompat(a, pasang(0, 0), 0.6, q)))
    let buih = 0; await jalankan(0.7 + 0.22 * abs(n), (q, t) => { p.pos.copy(pasang(lembut(q), t)); if (floor(t * 16) !== buih) { buih = floor(t * 16); const m = new THREE.Mesh(bolaAsap, biru), s = buih % 2 ? 1 : -1, w = V(s * 0.24, 0.02, 0).applyAxisAngle(UP, g.rotation.y + PI / 2); m.position.copy(g.position).add(w); efek.add(m); jalankan(0.55, x => { m.scale.setScalar(max(0.001, 0.07 * sin(x * PI))); m.position.addScaledVector(w, 0.02) }).then(() => m.removeFromParent()) } })
    diamkan(suara); p.petak = ke; const b = p.pos.clone(); hilang(g, 0.4); await jalankan(0.4, q => p.pos.copy(titikLompat(b, tempat(ke), 0.3, q))); fokus(p); await mendarat(p)
  }
  /** Ombak danau membawa bidak sampai petak ke. kena: bidak yang tertabrak di lintasannya, masing-masing terlempar ke petak kosong di belakangnya. */
  async function ombakToba(p, ke, kena) {
    const biru = new THREE.MeshStandardMaterial({ color: '#5EC2EE', roughness: 0.25, transparent: true, opacity: 0.85 }), dari = p.petak, n = ke - dari, J = jalur(Array.from({ length: n + 1 }, (_, i) => dari + i)), W = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), biru), antre = kena.map(x => ({ ...x, q: pemain[x.p] })), terbang = []; papanTeks(`Ombak mendorong ${p.nama}`, `${n} petak`); efek.add(W); tinggalkan(p); bunyi('ombak')
    for (const { q } of antre) q.a.main('takut')
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 48), biru.clone()); c.rotation.x = PI / 2; c.position.copy(tempat(dari)).setY(0.02); c.scale.setScalar(0.001); efek.add(c); tunggu(i * 0.2).then(() => jalankan(0.9, q => { c.scale.setScalar(0.2 + 0.6 * q); c.material.opacity = 0.85 * (1 - q) })).then(() => c.removeFromParent()) }
    const tabrak = async ({ q, ke }) => { const t = tempat(ke).sub(q.pos); bunyi('tabrak'); papanTeks(`${q.nama} tertabrak ombak`, `Mundur ke petak ${ke}`); tinggalkan(q); await lompat(q, tempat(ke), 0.7, { h: 0.75, guling: 1, sumbu: V(t.z, 0, -t.x).normalize() }); q.guling.quaternion.identity(); q.petak = ke; if (KOTAK.has(ke) && !larut.has(ke)) kotakLarut(ke); await mendarat(q); await murung(q) }
    await jalankan(0.5, q => { W.position.copy(tempat(dari)); W.scale.set(0.36 * q + 0.001, 0.2 * q + 0.001, 0.36 * q + 0.001); p.pos.y = 0.17 * lembut(q) })
    await jalankan(0.6 + 0.24 * n, (q, t) => { const e = lembut(q), j = J(e); p.pos.copy(j.p).setY(0.17 + 0.03 * sin(t * 12)); W.position.copy(j.p); W.rotation.y = j.yaw; W.scale.set(0.36, 0.2 + 0.03 * sin(t * 12), 0.44); while (antre[0] && e * n >= antre[0].dari - dari - 0.6) terbang.push(tabrak(antre.shift())) })
    p.petak = ke; await jalankan(0.3, q => { p.pos.y = 0.17 * (1 - q); W.scale.set(0.36 + 0.3 * q, max(0.001, 0.2 * (1 - q)), 0.44 + 0.3 * q) }); W.removeFromParent(); await Promise.all([mendarat(p), ...terbang])
  }
  // Landmark yang baru dipakai istirahat satu putaran: larut menjadi butiran emas, lalu muncul lagi di giliran pemakainya
  const rehat = new Set()
  /** Landmark kembali ke petaknya; kelihatan atau tidak mengikuti istirahatnya. */
  function taruhLandmark(k) { const g = ICONS[k].g, d = DIAM[k]; g.position.copy(d.p); g.rotation.set(0, d.r, 0); g.scale.setScalar(d.s); g.visible = !rehat.has(k); if (k === 8) patungkanKomodo() }
  async function lenyapkanLandmark(k) {
    rehat.add(k); const g = ICONS[k].g, s0 = g.scale.x, r = g.rotation.y; butiran(g.position.clone().add(V(0, 0.25, 0)), 0.45, 0.5, false, 70)
    await jalankan(0.5, q => { g.scale.setScalar(max(0.001, s0 * (1 - lembut(q)))); g.rotation.y = r + (TENANG.matches ? 0 : 1.5 * PI * q) }); taruhLandmark(k)
  }
  async function munculkanLandmark(L) {
    const T = L.map(k => DIAM[k].p.clone().setY(0)); if (L.length > 1) bencana.bingkai(T, 2.2); else fokus({ pos: T[0] }, 2.4)
    papanTeks(`${L.map(k => LANDMARK[k][0]).join(' dan ')} muncul lagi`, 'Bisa dipakai lagi'); await tunggu(0.45); bunyi('letup')
    await Promise.all(L.map(k => { const g = ICONS[k].g, d = DIAM[k]; rehat.delete(k); taruhLandmark(k); g.scale.setScalar(0.001); butiran(d.p.clone().add(V(0, 0.25, 0)), 0.45, 0.3, true, 70); return jalankan(0.8, q => { g.scale.setScalar(max(0.001, d.s * muncul(0.1, 1, q))); g.rotation.y = d.r - (TENANG.matches ? 0 : 1.5 * PI * (1 - lembut(q))) }).then(() => taruhLandmark(k)) })); await tunggu(0.35)
  }
  function samakanLandmark(s) { const L = s.istirahat.map(x => x.landmark).filter(k => k !== sapa?.k); ICONS.forEach((_, k) => { if (k !== sapa?.k && L.includes(k) !== rehat.has(k)) { rehat[L.includes(k) ? 'add' : 'delete'](k); taruhLandmark(k) } }) }
  const SK = 0.36 * BB   // ukuran kerbau di papan
  const PETAK_KOMODO = 0.5   // detik untuk tiap petak yang dilewati komodo
  // komodo melompat dari atas kepala bidak ke petak sebelah, membesar sampai sepanjang kerbau, menengok mencari mangsa, lalu berjalan sampai satu petak sebelum sasaran
  async function kejarKomodo(p, q, ke, hilangKotak) {
    patungkanKomodo(); const asli = ICONS[8].g, d = DIAM[8], c = komodoBaru(d.s), g = new THREE.Group(), jarak = abs(q.petak - p.petak), arah = Math.sign(q.petak - p.petak), J = jalur(Array.from({ length: jarak + 1 }, (_, i) => p.petak + i * arah)), henti = max(jarak - 1, 0.4) / jarak, turun = min(1 / jarak, henti)
    g.add(c); const kotak = new THREE.Box3().setFromObject(c), u = kotak.getSize(V()), S = panjangKerbau() / max(u.x, u.z); c.position.set(-(kotak.min.x + kotak.max.x) / 2, -kotak.min.y, -(kotak.min.z + kotak.max.z) / 2)   // berdiri di atas titik nolnya
    const { z, pose } = komodoHidup(c), henti2 = selalu((_, t) => pose(t))   // napas, lidah, dan ekor bergerak terus
    const a = asli.position.clone(), r = asli.rotation.y, s0 = asli.scale.x / d.s, kaki = J(turun).p.clone(), hadap = J(turun).yaw - PI / 2, taruh = e => { const j = J(e); g.position.copy(j.p); g.rotation.set(0, j.yaw - PI / 2, 0) }; rehat.add(8); taruhLandmark(8); efek.add(g)
    fokus({ pos: kaki.clone() }, 3); papanTeks('Komodo mencari mangsa'); q.a.main('takut'); await jalankan(0.5, e => { g.position.copy(titikLompat(a, kaki, 0.25, e)); g.scale.setScalar(s0); g.rotation.y = campur(r, hadap, lembut(e)); z.terkam = sin(e * PI) })
    for (let i = 0; i < 8; i++) debu(kaki.clone().add(V(0.45 * cos(i * PI / 4), 0.04, 0.45 * sin(i * PI / 4))), 0.12, 0.7); await jalankan(0.9, e => g.scale.setScalar(campur(s0, S, muncul(0, 1, e))))
    bunyi('komodo'); await jalankan(1.3, e => { const w = sin(e * 2 * PI); g.rotation.y = hadap + 0.14 * w; z.lihat = 1.15 * w; z.angguk = 0.3 * sin(e * PI); z.jalan = 0.35 * abs(w); z.fase = e * 8 }); fokus(g, 2.7); papanTeks(`Komodo mengejar ${q.nama}`)
    let langkah = 0; await jalankan(PETAK_KOMODO * (henti - turun) * jarak, (e, t) => { taruh(campur(turun, henti, e)); z.jalan = min(1, 0.4 + t * 3); z.fase = t * 2 * PI * 2.2; z.angguk = -0.12; const n = floor(t / PETAK_KOMODO); if (n > langkah) { langkah = n; debu(g.position.clone().setY(0.05), 0.08, 0.45); if (n % 9 === 0) bunyi('komodo') } })
    const t = tempat(ke).sub(q.pos), m = g.position.clone(); fokus(q, 2.3); await jalankan(0.3, e => { g.position.lerpVectors(m, q.pos, 0.3 * lembut(e)); g.position.y = 0.16 * sin(e * PI); z.jalan = 1 - e; z.terkam = sin(e * PI * 0.8); z.angguk = 0.8 * sin(e * PI) }); z.jalan = 0; bunyi('jatuh'); papanTeks(`${q.nama} mundur ${abs(q.petak - ke)} petak`)
    tinggalkan(q); await lompat(q, tempat(ke), 0.8, { h: 0.9, guling: 1, sumbu: V(t.z, 0, -t.x).normalize() }); q.guling.quaternion.identity(); q.petak = ke; if (hilangKotak && KOTAK.has(ke) && !larut.has(ke)) kotakLarut(ke); hilang(g, 0.4).then(henti2); await mendarat(q); await murung(q)
  }

  // ---------- rebut dan intip ----------
  async function rebut(p, q) {
    const j = bendaEfek('joran', BB * 0.62), tali = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 8), new THREE.MeshBasicMaterial({ color: '#2E1F16' })), kail = q.kartu; q.kartu = null; kail.userData.pemilik = null; q.a.main('takut')
    // joran dipegang di sisi yang dekat dengan lawan dan condong ke arahnya
    const sisi = V(1, 0, 0).applyAxisAngle(UP, HIGH_YAW), arah = Math.sign(q.pos.clone().sub(p.pos).dot(sisi)) || 1; j.quaternion.copy(E(0, HIGH_YAW, -0.5 * arah, 'YXZ')); efek.add(tali)
    const dasar = () => p.pos.clone().addScaledVector(sisi, 0.3 * arah).add(V(0, 0.5, 0)), ujung = () => V(0, 1.2 * BB * 0.62, 0).applyQuaternion(j.quaternion).add(j.position), a = kail.position.clone(); j.position.copy(dasar()); let kail3 = ujung()
    const ikat = selalu(() => { j.position.copy(dasar()); const u = ujung(), d = kail3.clone().sub(u), l = max(0.01, d.length()); tali.position.copy(u).addScaledVector(d, 0.5); tali.scale.set(1, l, 1); tali.quaternion.setFromUnitVectors(UP, d.normalize()) }); bunyi('joran'); await muncullah(j, 0.3)
    const atas = a.clone().add(V(0, KT / 2, 0)); await jalankan(0.55, k => { kail3 = titikLompat(ujung(), atas, 0.45, k) }); if (isiTangan(p) >= BATAS) buangKartu(p)
    await jalankan(0.8, k => { kail.position.copy(titikLompat(a, atasBidak(p), 0.35, k)); kail.quaternion.copy(cam.quaternion).multiply(E(0, 0, 0.35 * sin(k * 14) * (1 - k))); kail3 = kail.position.clone().add(V(0, KT / 2, 0)) }); ikat(); tali.removeFromParent(); hilang(j); pegang(p, kail); q.a.main('sedih'); await p.a.main('senang')
  }
  async function intip(p, lawan) {
    const ada = lawan.filter(q => q.kartu), M = ada.map(q => { const g = bendaEfek('mata-intip', 1); return { g, q, l: g.getObjectByName('kelopak') } }); fokus({ pos: ada.reduce((a, q) => a.add(q.pos), V()).divideScalar(ada.length) }, 1.35)
    for (const m of M) muncullah(m.g, 0.4); await jalankan(3, (_, t) => { for (const [i, m] of M.entries()) { m.g.position.copy(atasBidak(m.q)).add(V(0, 0.42 + 0.02 * sin(t * 4 + i), 0)); m.g.quaternion.copy(cam.quaternion); const kedip = [0.9, 1.9, 2.1].some(x => abs(t - x - i * 0.12) < 0.09); m.l.rotation.x = kedip ? 0.95 : -0.35; m.g.children[0].rotation.y = 0.35 * sin(t * 1.8 + i) } })
    await Promise.all(M.map(m => hilang(m.g)))
  }

  // ---------- serangan ----------
  const cahaya = new THREE.PointLight('#FFF3B0', 0, 6, 1.4); scene.add(cahaya)
  async function petir(q) { bunyi('petir'); const g = bendaEfek('petir', 1.05 * BB); g.position.copy(q.pos); g.position.y += PAWN_TOP * 0.7; cahaya.position.copy(q.pos).add(V(0, 1, 0)); g.quaternion.copy(E(0, HIGH_YAW, 0)); await jalankan(0.4, k => { const n = floor(k * 6) % 2; g.visible = k < 0.75 && !n; g.children[0].scale.set(1.05 * BB * (n ? -1 : 1), 1.05 * BB, 1.05 * BB); cahaya.intensity = (n ? 1 : 7) * (1 - k) }); cahaya.intensity = 0; g.removeFromParent() }
  // terkena serangan: gepeng lalu terguling di tempat, 0,8 detik
  async function kena(q, kilat = true) { if (GELUT && kilat) petir(q); await jalankan(0.18, k => q.pampat(1.5 * sin(k * PI / 2))); const a = q.pos.clone(); await jalankan(0.62, k => { q.pampat(1.5 * (1 - halus(0, 0.2, k)) + 0.6 * halus(0.85, 0.95, k) * (1 - halus(0.95, 1, k))); q.pos.y = a.y + lambung(0, 0.9, k, 0.38); q.guling.quaternion.setFromAxisAngle(sumbuLayar(), 2 * PI * lembut(min(1, k / 0.9))) }); q.guling.quaternion.identity(); q.pampat(0) }
  const sumbuLayar = () => V(0, 0, 1).applyAxisAngle(UP, HIGH_YAW)
  // kain yang menutupi badan bidak yang sedang rebah: tinggi tiap titik kain diambil dari badan di bawahnya, jadi tidak pernah tertembus
  const bahanSelimut = () => { let m; salinBenda('selimut').traverse(o => { if (!m && o.isMesh && o.material.map) m = o.material }); m = m.clone(); m.side = THREE.DoubleSide; m.vertexColors = false; return m }
  function kainSelimut(q, asal, Y) {
    const X0 = -0.16, X1 = 0.42, Z0 = 0.33, NX = 30, NZ = 33, H = new Float32Array(NX * NZ), balik = new THREE.Matrix4().compose(asal, Y, V(1, 1, 1)).invert(), M = new THREE.Matrix4(), v = V(0, 0, 0), dx = (X1 - X0) / (NX - 1), dz = 2 * Z0 / (NZ - 1)
    let kaki = 0; const titik = []; q.g.updateMatrixWorld(true); q.isi.traverseVisible(o => { if (!o.isMesh || o.material.transparent) return; const p = o.geometry.attributes.position; M.multiplyMatrices(balik, o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (v.x > X0 * 1.2 && abs(v.z) < Z0 && v.y > 0) { titik.push(v.clone()); kaki = max(kaki, v.x) } } })
    const geser = kaki + 0.11 - X1; for (const t of titik) { const i = (t.x - geser - X0) / dx, j = (t.z + Z0) / dz; for (let a = Math.ceil(i - 1.8); a <= i + 1.8; a++) for (let b = Math.ceil(j - 1.8); b <= j + 1.8; b++) if (a >= 0 && b >= 0 && a < NX && b < NZ) H[b * NX + a] = max(H[b * NX + a], t.y + 0.022) }
    // kain menumpang di atas benda papan yang tersentuh ujungnya, misalnya kaki tangga
    for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) { v.set(X0 + geser + a * dx, 0, b * dz - Z0).applyQuaternion(Y).add(asal); const t = tinggiDi(v.x, v.z, 0.025) - asal.y; if (t > 0.01) H[b * NX + a] = max(H[b * NX + a], t + 0.02) }
    // melandai ke lantai di luar badan; di ujung kaki kain jatuh hampir tegak supaya kaki tertutup
    for (let n = 0; n < 40; n++) for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = a + c, y = b + d; if (x >= 0 && y >= 0 && x < NX && y < NZ) H[b * NX + a] = max(H[b * NX + a], H[y * NX + x] - (c < 0 ? 9 : 2.6) * (c ? dx : dz)) }
    const G = new THREE.PlaneGeometry(1, 1, NX - 1, NZ - 1), P = G.attributes.position; for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) P.setXYZ(b * NX + a, X0 + geser + a * dx, max(0.012, H[b * NX + a]) + 0.006 * sin(b * 1.1) * (H[b * NX + a] < 0.1), b * dz - Z0); G.computeVertexNormals()
    const g = new THREE.Group(), kain = new THREE.Mesh(G, bahanSelimut()), tepi = []; kain.castShadow = kain.receiveShadow = true; const ambil = (a, b) => tepi.push(V(0, 0, 0).fromBufferAttribute(P, b * NX + a))
    for (let a = 0; a < NX - 1; a++) ambil(a, 0); for (let b = 0; b < NZ - 1; b++) ambil(NX - 1, b); for (let a = NX - 1; a > 0; a--) ambil(a, NZ - 1); for (let b = NZ - 1; b > 0; b--) ambil(0, b)
    g.add(kain, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tepi, true), 220, 0.007, 6, true), new THREE.MeshBasicMaterial({ color: '#2E1F16' }))); g.quaternion.copy(Y); efek.add(g); return g
  }
  const SERANGAN = {
    tersandung: { lempar: () => bendaKartu('tersandung', 0.4), async kena(q, g, n = 4) {
      bunyi('jatuh')
      g.position.copy(q.pos); await jalankan(0.3, k => { q.pos.y = tempat(q.petak).y + 0.2 * sin(k * PI / 2); g.quaternion.copy(E(0, 6 * (1 - k), 0)) }); papanTeks(`${q.nama} mundur ${n} petak`); const s = V(0, 0, 0); hilang(g, 0.4)
      for (let i = 0; i < n && q.petak > 1; i++) { const ke = tempat(q.petak - 1), d = ke.clone().sub(q.pos); s.set(d.z, 0, -d.x).normalize(); tinggalkanKe(q, q.petak - 1); await lompat(q, ke, 0.24, { guling: 1, sumbu: s.clone(), tambah: 0.06 }) } q.guling.quaternion.identity(); await mendarat(q); await murung(q)
    } },
    rebut: { lempar: () => bendaKartu('rebut', 0.4), kena: (q, g) => hilang(g) },   // hanya saat ditahan; tarikan jorannya dimainkan rebut()
    ketiduran: { lempar: () => bendaEfek('bantal', 0.36 * BB), async kena(q, bantal) { await tidurkan(q, bantal); await tunggu(2.2) } },
    pulang: { lempar: () => bendaKartu('pulang', 0.3 * BB), async kena(q, g) {
      const a = q.pos.clone(), y = 0.003, atas = 0.21 * BB; if (GELUT) petir(q); g.quaternion.copy(E(0, HIGH_YAW, 0)); const dari = g.position.clone()
      await jalankan(0.4, k => { g.position.set(a.x + 0.06, campur(dari.y, y, k * k), a.z); q.pos.y = max(a.y, y + atas) * halus(0, 0.6, k) + lambung(0, 1, k, 0.35) }); papanTeks(`${q.nama} pulang kampung ke petak 1`); await tunggu(0.25); tinggalkan(q); bunyi('portal')
      const ke = tempat(1), d = V(0, y + atas, 0), awal = V(a.x, y, a.z), tujuan = ke.clone(); fokus(g, 2); await jalankan(1.7, (k, t) => { const e = lembut(k); g.position.set(campur(awal.x, tujuan.x, e) + 0.05 * sin(t * 6), campur(awal.y, 0.75, halus(0.75, 1, k)) + 1.15 * sin(PI * min(1, k * 1.05)) * (k < 0.95), campur(awal.z, tujuan.z, e)); g.rotation.set(0, HIGH_YAW + 0.4 * sin(t * 3), 0.09 * sin(t * 5)); q.pos.copy(g.position); q.pos.y += atas; q.guling.rotation.z = 0.12 * sin(t * 5) }); q.guling.quaternion.identity(); fokus(q)
      jalankan(0.4, k => { g.position.y += 0.012 }); hilang(g, 0.4); q.petak = 1; await lompat(q, ke, 0.4, { h: 0.2 }); await mendarat(q); await q.a.main('sedih')
    } },
  }
  const tinggalkanKe = (q, n) => { tinggalkan(q); q.petak = n }
  // serangan bersasaran: ancang-ancang, bidik, Kartu Tahan, lalu serangan. jawab: null, 'payung', atau 'cermin'
  async function serang(p, q, id, jawab = null, ...lagi) {
    const S = SERANGAN[id], tengah = { pos: p.pos.clone().lerp(q.pos, 0.5) }; fokus(tengah, max(1.3, min(2.4, 9 / (2 + p.pos.distanceTo(q.pos))))); const g = S.lempar(); q.a.main('takut'); putarKe(p, hadapKe(p, q.pos, 0.8))
    await jalankan(0.6, k => { g.position.copy(p.pos).add(V(0, PAWN_TOP + 0.12 + 0.05 * sin(k * PI), 0)); g.scale.setScalar(max(0.001, muncul(0, 0.5, k))); p.pampat(0.7 * halus(0.4, 1, k)); g.rotation.y = 3 * k })
    // bidik: garis lengkung putus-putus dan cincin merah di bawah sasaran
    const A = g.position.clone(), B = q.pos.clone().add(V(0, 0.35, 0)), h = 0.5 + 0.12 * A.distanceTo(B), n = max(8, round(A.distanceTo(B) * 5)), garis = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.02, 0.07, 4, 10), new THREE.MeshStandardMaterial({ color: '#E1261C', roughness: 0.4, emissive: '#7A0D08' }), n), o = new THREE.Object3D(), c = bendaEfek('cincin-bidik', 0.42 * BB); garis.frustumCulled = false; efek.add(garis); c.position.copy(q.pos).setY(q.pos.y + 0.003)
    const titik = k => titikLempar(A, B, h, k), gambar = (sampai, t) => { for (let i = 0; i < n; i++) { const k = (i + (t * 1.5) % 1) / n; o.position.copy(titik(k)); o.quaternion.setFromUnitVectors(UP, titik(min(1, k + 0.01)).sub(titik(max(0, k - 0.01))).normalize()); o.scale.setScalar(k < sampai ? 1 : 0); o.updateMatrix(); garis.setMatrixAt(i, o.matrix) } garis.instanceMatrix.needsUpdate = true }
    let sampai = 0; const bidik = selalu((_, t) => { gambar(sampai, t); c.rotation.y = t * 1.6; c.scale.setScalar(1 + 0.08 * sin(t * 12)) }); await jalankan(0.5, k => { sampai = lembut(k) })
    if (jawab) { const NAMA = { payung: 'Payung', cermin: 'Cermin' }; papanTeks(`${NAMA[jawab]} ${q.nama} otomatis terpakai`); if (q.kartu) { const kk = q.kartu; q.kartu = null; kk.userData.pemilik = null; hilang(kk) } }
    const tamat = () => { bidik(); garis.removeFromParent(); garis.dispose(); hilang(c) }
    if (!jawab) { tamat(); jalankan(0.2, k => p.pampat(0.7 * (1 - k) - 0.3 * sin(k * PI))); await jalankan(0.5, k => { g.position.copy(titik(k)); g.rotation.set(0, 10 * k, id === 'pulang' ? 0 : 4 * PI * k) }); g.rotation.set(0, 0, 0); p.a.main('senang'); putarKe(p, 0); fokus(q, 2.4); await kena(q, id !== 'tersandung'); await S.kena(q, g, ...lagi); return }
    const ke = p.pos.clone().sub(q.pos).setY(0).normalize(), yaw = Math.atan2(ke.x, ke.z); let alat; bunyi(jawab)
    if (jawab === 'payung') { alat = bendaEfek('payung-terbuka', 0.62 * BB); alat.position.copy(q.pos).add(V(ke.x * 0.05, PAWN_TOP + 0.03, ke.z * 0.05)); alat.quaternion.copy(E(0.55, yaw, 0, 'YXZ')); jalankan(0.35, k => { const s = muncul(0.1, 1, k); alat.scale.set(max(0.06, s), min(1, k * 4) || 0.01, max(0.06, s)) }) }
    else { alat = bendaKartu('cermin', 0.5 * BB); alat.position.copy(q.pos).add(V(ke.x * 0.5, max(0.05, tinggiDi(q.pos.x + ke.x * 0.5, q.pos.z + ke.z * 0.5, 0.2) + 0.02), ke.z * 0.5)); alat.quaternion.copy(E(0, yaw, 0)); muncullah(alat) }
    await tunggu(0.4); tamat(); const T = jawab === 'payung' ? alat.position.clone().addScaledVector(ke, 0.2).add(V(0, 0.42, 0)) : alat.position.clone().addScaledVector(ke, 0.12).add(V(0, 0.42, 0)); p.pampat(0)
    await jalankan(0.5, k => { g.position.copy(titikLempar(A, T, h, k)); g.rotation.set(0, 10 * k, 4 * PI * k) }); jalankan(0.3, k => { const s = 1 + 0.18 * sin(k * PI); alat.scale.set(s, 2 - s, s) }); kilau(T)
    if (jawab === 'payung') { papanTeks('Serangan ditahan'); q.a.main('senang'); p.a.main('sedih'); const s = V(-ke.z, 0, ke.x); await jalankan(0.8, k => { g.position.copy(T).addScaledVector(ke, 0.7 * k).addScaledVector(s, 0.9 * k); g.position.y = T.y + 1.1 * k - 1.3 * k * k; g.rotation.set(9 * k, 8 * k, 5 * k); g.scale.setScalar(max(0.001, 1 - halus(0.6, 1, k))) }); g.removeFromParent(); await tunggu(0.9); await hilang(alat); putarKe(p, 0); return }
    papanTeks('Serangan dibalikkan'); q.a.main('senang'); p.a.main('takut'); const B2 = p.pos.clone().add(V(0, 0.35, 0)); await jalankan(0.5, k => { g.position.copy(titikLempar(T, B2, h, k)); g.rotation.set(0, 10 * k, -4 * PI * k) }); g.rotation.set(0, 0, 0); hilang(alat); putarKe(p, 0, 0.1); fokus(p, 2.4); if (id !== 'rebut') await kena(p, id !== 'tersandung'); await S.kena(p, g, ...lagi)
  }
  const titikLempar = (a, b, h, k) => a.clone().lerp(b, k).add(V(0, 4 * h * k * (1 - k), 0))
  function kilau(p) { cahaya.position.copy(p); jalankan(0.35, k => { cahaya.intensity = 2.5 * (1 - k) }); butiran(p, 0.16, 0.05, false, 36, 1.6) }

  // ---------- penawar bisa ----------
  async function penawarBisa(p, s) {
    if (SEMBUNYI) await munculJalur(s.u.kepala); p.a.main('takut'); const S = s.S, maju = S[0].p.clone().sub(S[8].p).setY(0).normalize(), m = S[2].p.clone().addScaledVector(maju, 0.07), a = tempat(p.petak), b = p.pos.clone(); await tunggu(0.4)
    papanTeks(`${p.nama} digigit ular`); await jalankan(0.35, k => { p.pos.copy(titikLompat(b, m, 0.35, k)); p.g.scale.setScalar(campur(1, 0.45, k)); p.guling.quaternion.setFromAxisAngle(sumbuLayar(), 1.1 * k) }); const goyang = selalu((_, t) => { p.guling.quaternion.setFromAxisAngle(sumbuLayar(), 1.1 + 0.16 * sin(t * 26)) }); await tunggu(0.35); await pakaiKartu(p, 'penawar')
    const j = bendaKartu('penawar', 0.4), T = S[26].p.clone().add(V(0, S[26].r + 0.4, 0)); j.position.copy(T).add(V(0, 0.45, 0)); await muncullah(j, 0.3); cahaya.color.set('#C77BFF'); cahaya.position.copy(T).add(V(0, 0.25, 0.3))
    await jalankan(0.7, k => { cahaya.intensity = 3.5 * sin(k * PI); j.scale.setScalar(1 + 0.06 * sin(k * 5 * PI)) }); await jalankan(0.22, k => { j.position.y = T.y + 0.45 * (1 - k * k) }); cahaya.intensity = 3; const u = benjol(s); u.value.set(S[20].p.x, S[20].p.y, S[20].p.z, 0); jalankan(0.5, k => { u.value.w = sin(k * PI); cahaya.intensity = 3 * (1 - k) }).then(() => cahaya.color.set('#FFF3B0'))
    goyang(); papanTeks('Ular melepas gigitannya'); const c = p.pos.clone(), q0 = p.guling.quaternion.clone(); await jalankan(0.5, k => { p.pos.copy(titikLompat(c, a, 0.55, k)); p.g.scale.setScalar(campur(0.45, 1, k)); p.guling.quaternion.copy(q0).slerp(new THREE.Quaternion(), lembut(k)) }); hilang(j); await mendarat(p); await p.a.main('senang')
  }

  // ---------- hujan badai: layar menggelap, hujan miring, percikan di lantai, dan petir berulang ----------
  const bahanHujan = new THREE.MeshBasicMaterial({ color: '#F2F9FF', toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }), bahanPercik = new THREE.MeshBasicMaterial({ color: '#EAF5FF', transparent: true, opacity: 0.6, depthWrite: false })
  bahanHujan.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (gl_FragCoord.w > 1.0 / 5.5) discard;') }   // tetes yang terlalu dekat kamera tidak digambar
  function badai() {
    const N = 600, H = 7, LUAS = 13, ANGIN = 0.32, tetes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.75, 0.03), bahanHujan, N * 2), percik = new THREE.InstancedMesh(new THREE.RingGeometry(0.6, 1, 14).rotateX(-PI / 2), bahanPercik.clone(), 45), o = new THREE.Object3D(), a = i => abs(acak(i))
    // separuh kedua adalah salinan separuh pertama satu tinggi H di atasnya, jadi geseran turun bisa diulang tanpa sambungan
    for (let i = 0; i < N; i++) for (const j of [0, 1]) { const y = a(i) * H + j * H; o.position.set((a(i + 900) - 0.5) * LUAS + y * ANGIN, y, (a(i + 1800) - 0.5) * LUAS); o.rotation.set(0, 0, -Math.atan(ANGIN)); o.scale.set(1, 0.7 + 0.6 * a(i + 2700), 1); o.updateMatrix(); tetes.setMatrixAt(i * 2 + j, o.matrix) }
    tetes.boundingSphere = percik.boundingSphere = SELURUH; efek.add(tetes, percik); o.rotation.set(0, 0, 0)
    const gelap = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#0E1A33', transparent: true, opacity: 0, depthTest: false, depthWrite: false })); gelap.position.z = -40; gelap.renderOrder = -1; isiLapis.add(gelap)
    let kuat = 0, tuju = 1, kilat = 0, berikut = 1.3; const pusat = () => sasaranKamera?.position || sasaranKamera?.pos || V()
    // kilat hanya menerangkan layar sebentar lalu meredup halus, paling sering dua kali per detik, supaya tidak berkedip menyilaukan
    let jeda = 0; const sambar = v => { if (jeda <= 0) { kilat = 1; jeda = 0.5 } petir({ pos: v }) }
    bunyi('hujan')
    const henti = selalu((_, t) => {
      const dt = t - (henti.t || 0); henti.t = t; kuat += (tuju - kuat) * (1 - exp(-dt * 4)); kilat = max(0, kilat - dt * 2.4); jeda -= dt; const c = pusat(), g = (t * 9) % H
      tetes.position.set(c.x - g * ANGIN - H * ANGIN / 2, 0.5 - g, c.z); tetes.material.opacity = 0.9 * kuat
      for (let i = 0; i < 45; i++) { const u = t * 2.6 + a(i + 40) * 9, k = u % 1, n = i * 7 + floor(u) * 13; o.position.set(c.x + (a(n) - 0.5) * 9, 0.012, c.z + (a(n + 500) - 0.5) * 9); o.scale.setScalar(max(0.001, 0.02 + 0.07 * k) * (k < 0.85 ? 1 : 0.001)); o.updateMatrix(); percik.setMatrixAt(i, o.matrix) } percik.instanceMatrix.needsUpdate = true; percik.material.opacity = 0.6 * kuat
      gelap.material.opacity = kuat * (GELUT ? 0.34 : 0.5) * (1 - 0.7 * kilat)
      if (tuju && t > berikut) { berikut = t + 1.1 + 0.9 * a(floor(t * 10)); const s = a(floor(t * 7)) * 2 * PI; sambar(V(c.x + 3.2 * cos(s) - HIGH_DIR.x * 1.5, 0, c.z + 2.2 * sin(s) - HIGH_DIR.z * 2.5)) }
    })
    return { sambar, reda: async () => { diamkan('hujan'); tuju = 0; await tunggu(1.1); henti(); tetes.removeFromParent(); tetes.dispose(); percik.removeFromParent(); percik.dispose(); gelap.removeFromParent() } }
  }

  // ---------- kerbau lepas: muncul dari petak pemakai, berlari ke depan, dan menyeruduk semua bidak di jalurnya ----------
  const bahanDebu = new THREE.MeshStandardMaterial({ color: '#D9C9A6', roughness: 1 })
  const debu = (p, r, d = 0.45, arah = null) => { const m = new THREE.Mesh(bolaAsap, bahanDebu), a = p.clone(); efek.add(m); jalankan(d, k => { m.position.copy(a); m.position.y += r * (0.4 + 0.9 * k); if (arah) m.position.addScaledVector(arah, k * (2 - k)); m.scale.setScalar(max(0.001, r * (0.5 + 0.8 * k) * (1 - halus(0.45, 1, k)))) }).then(() => m.removeFromParent()) }
  const panjangKerbau = () => { const g = bendaEfek('kerbau-lari', SK), u = new THREE.Box3().setFromObject(g).getSize(V()); g.removeFromParent(); return max(u.x, u.z) }
  // z = {fase: putaran derap, lari: 0 diam sampai 1 berderap, tunduk, garuk, condong, napas}
  function kerbauHidup() {
    const g = bendaEfek('kerbau-lari', SK), b = n => g.getObjectByName(n), tubuh = b('tubuh'), kepala = b('kepala'), ekor = b('ekor'), napas = b('napas'), KAKI4 = [['depan-kanan', 0], ['depan-kiri', 0.55], ['belakang-kanan', PI + 0.2], ['belakang-kiri', PI + 0.75]].map(([n, f]) => [b('paha-' + n), b('betis-' + n), f])
    const z = { fase: 0, lari: 1, tunduk: 0, garuk: 0, condong: 0, napas: 0 }
    const pose = () => {
      const l = z.lari; for (const [p, t, f] of KAKI4) { const h = z.fase + f; p.rotation.z = l * (0.8 * sin(h) + 0.05); t.rotation.z = -l * (0.15 + 1.25 * max(0, cos(h))) }
      if (z.garuk) { const [p, t] = KAKI4[0], h = z.garuk * 2 * PI; p.rotation.z += 0.75 * sin(h); t.rotation.z -= 1.2 * max(0, cos(h)) }
      tubuh.rotation.z = l * 0.13 * sin(z.fase + 0.9) + z.condong; tubuh.position.y = l * 0.05 * (0.5 + 0.5 * cos(z.fase + 0.4)); kepala.rotation.z = -0.22 - l * 0.16 * sin(z.fase + 1.4) - z.tunduk
      ekor.rotation.set(0, 0.35 * sin(z.fase * 0.5 + z.garuk * 6), -0.35 * l + 0.2 * l * sin(z.fase)); napas.scale.setScalar(max(0.001, z.napas))
    }
    pose(); return { g, z, pose }
  }
  // Tidak bisa ditahan kartu. hasil: petak baru tiap bidak yang kena, selalu petak kosong dan isinya tidak berlaku.
  async function kerbauLepas(p, hasil, langsung, jarak) {
    await pakaiKartu(p, 'kerbau', langsung); const JARAK = min(jarak, NT - p.petak), dari = p.petak, cuaca = badai(); papanTeks('Badai datang'); fokus(p, 2.1); await tunggu(0.7)
    const J = jalur(Array.from({ length: JARAK + 1 }, (_, i) => dari + i)), B = J(0).L, { g, z, pose } = kerbauHidup(), LAJU = 4.4, LANGKAH = 2 * PI / 1.35, KONTAK = 0.8
    // letak tiap sasaran di jalur
    const tujuan = new Map(hasil.map(x => [pemain[x.p], x.ke])), antre = [...tujuan.keys()].map(q => { let u = 0, d = Infinity; for (let x = 0; x <= B; x += 0.05) { const v = J(x / B).p.distanceTo(q.pos); if (v < d) { d = v; u = x } } return { q, u: max(0.1, u - KONTAK) } }).sort((a, b) => a.u - b.u)
    let s = 0, derap = 0; const taruh = () => { const j = J(s / B); g.position.copy(j.p); g.quaternion.copy(E(0, j.yaw - PI / 2, 0)); pose() }
    const belakang = () => V(-1, 0, 0).applyQuaternion(g.quaternion).setY(0).normalize(), kaki = (x, w) => V(x * SK, 0, w * SK).applyQuaternion(g.quaternion).add(g.position)
    const tiap = f => { let l = 0; return selalu((_, t) => { const d = t - l; l = t; f(d) }) }
    const maju = (dt, v) => { s = min(B, s + v * dt); z.fase += v * dt * LANGKAH; if (floor(z.fase / PI) !== derap) { derap = floor(z.fase / PI); for (const w of [0.2, -0.2]) debu(kaki(derap % 2 ? 0.1 : -0.6, w), 0.085, 0.5, belakang().multiplyScalar(0.15)) } }
    // petir menyambar petak pemakai dan kerbau keluar dari sana, menggaruk tanah, lalu melaju
    cuaca.sambar(p.pos.clone()); p.a.main('senang'); for (const { q } of antre) q.a.main('takut'); z.lari = 0; taruh(); fokus(g, 2.1); const keluar = min(0.95, B * 0.3, antre[0] ? antre[0].u * 0.7 : 9)
    await jalankan(0.45, k => { s = keluar * lembut(k); z.lari = 1 - k; z.fase = 6 * k; g.scale.setScalar(max(0.001, muncul(0, 0.9, k))); taruh() }); g.scale.setScalar(1); papanTeks('Kerbau lepas', `sisa ${JARAK} petak`)
    bunyi('lenguh'); let n = -1; await jalankan(0.9, k => { z.garuk = 2 * k; z.tunduk = 0.42 * lembut(min(1, k * 2)); z.condong = -0.05 * lembut(min(1, k * 2)) + 0.012 * sin(k * 40); z.napas = max(0, sin(k * 4 * PI)) * 1.05; if (floor(k * 2 - 0.45) !== n && k < 0.98) { n = floor(k * 2 - 0.45); if (n >= 0) for (const w of [0.12, 0.24, 0.3]) debu(kaki(0.2, w), 0.085, 0.5, belakang().multiplyScalar(0.4 + w)) } taruh() }); z.garuk = 0
    bunyi('derap'); const terbang = []; let sejak = 9, laju = 0, teksKena = 0
    const seruduk = q => {
      const n = tujuan.get(q), m = q.petak - n, a = q.pos.clone(), ke = tempat(n), t = ke.clone().sub(a), sb = t.lengthSq() ? V(t.z, 0, -t.x).normalize() : V(1, 0, 0); teksKena = 1.3; papanTeks(`${q.nama} mundur ${m} petak`); tinggalkan(q); bunyi('tabrak')
      cuaca.sambar(a); butiran(a.clone().lerp(g.position, 0.35).setY(0.35), 0.2, 0.05, false, 60, 2)
      terbang.push((async () => { await jalankan(0.1, k => q.pampat(1.3 * k)); jalankan(0.16, k => q.pampat(1.3 * (1 - k))); await lompat(q, ke, 0.95, { h: 1.35, guling: m > 5 ? 3 : 2, sumbu: sb }); q.guling.quaternion.identity(); q.petak = n; if (KOTAK.has(n)) kotakLarut(n); await mendarat(q); q.a.main('sedih') })())
    }
    await new Promise(beres => { const lepas = tiap(dt => {
      sejak += dt; teksKena -= dt; const d = antre.length ? antre[0].u - s : 9, sisa = B - s
      // menunduk menjelang sasaran; sesudah benturan berhenti sekejap, tanduk menyentak ke atas, lalu melaju lagi
      const sentak = sejak < 0.1 ? 0.62 : sejak < 0.28 ? campur(0.62, -0.75, lembut((sejak - 0.1) / 0.18)) : campur(-0.75, 0, lembut(min(1, (sejak - 0.28) / 0.35))), bidik = 0.62 * (1 - halus(0.3, 2.2, d)); z.tunduk = sejak < 0.63 ? sentak : bidik; z.condong = sejak < 0.63 ? 0.24 * max(0, -sentak / 0.75) - 0.1 * max(0, sentak) : -0.1 * (1 - halus(0.3, 2.2, d))
      laju = sejak < 0.1 ? 0 : sejak < 0.3 ? 0.6 : campur(laju, LAJU * (d < 2 ? 1.3 : 1) * min(1, max(0.12, sisa / 1.3)), 1 - exp(-dt * 7)); z.lari = campur(z.lari, min(1, laju / 2), 1 - exp(-dt * 14)); z.napas = max(0, sin(z.fase * 0.5)) ** 3 * 0.8
      maju(dt, laju); taruh(); if (teksKena <= 0) papanTeks('Kerbau lepas', `sisa ${max(0, Math.ceil(JARAK * (1 - s / B)))} petak`)
      if (antre.length && s >= antre[0].u) { sejak = 0; const u = antre[0].u; while (antre.length && antre[0].u <= u + 0.05) seruduk(antre.shift().q) }
      if (s >= B - 0.01) { lepas(); beres() }
    }) })
    // habis jaraknya: berhenti, mendengus, lalu lenyap dalam kepulan debu
    diamkan('derap'); papanTeks('Kerbau berhenti'); await jalankan(0.55, k => { z.lari *= 0.8; z.condong = 0.12 * sin(k * PI); z.tunduk = 0.2 * sin(k * PI); z.napas = sin(k * PI); taruh() }); for (let i = 0; i < 9; i++) debu(g.position.clone().add(V(0.32 * cos(i * 0.7), 0.13 * (i % 3), 0.32 * sin(i * 0.7))), 0.18, 0.7); await jalankan(0.3, k => g.scale.setScalar(max(0.001, 1 - lembut(k)))); g.removeFromParent()
    await Promise.all(terbang); const reda = cuaca.reda(); papanTeks(''); await reda; await petakSatu()
  }

  // petak 1 bebas duel: beberapa bidak di sana berdiri berdampingan
  async function petakSatu() {
    const L = pemain.filter(x => x.g.visible && x.petak === 1), c = tempat(1); if (!L.length) return
    await Promise.all(L.map(async (x, i) => { const a = x.pos.clone(), b = c.clone().add(L.length < 2 ? V() : V((i % 2 ? 1 : -1) * 0.24, 0, L.length < 3 ? 0 : (i > 1 ? 1 : -1) * 0.24)); await jalankan(0.3, k => x.pos.lerpVectors(a, b, lembut(k))); x.pos.copy(b) }))
  }
  // ---------- kamera mengikuti dan papan teks ----------
  // kunci: 'pemain' mengikuti yang bergerak, 'papan' memperlihatkan seluruh papan, 'bebas' setelah orang menggeser sendiri. Zoom tidak melepas kunci: hanya mengubah ketinggian (skala)
  const DEKAT = 0.75   // semua bidikan dimundurkan 25 persen
  let kunci = 'pemain', skala = 1, sasaranKamera = null, zoom = 1, lekat = 0, pelan = false, teks = ['', '']; const fokus = (o, z = 2.6, halusSekali = false) => { if (o !== sasaranKamera) { lekat = 0; pelan = halusSekali } sasaranKamera = o; zoom = max(1, (1 + (z - 1) * 0.8) * DEKAT) }
  function papanTeks(a, b = '') { if (teks[0] === a && teks[1] === b) return; teks = [a, b]; kabari({ teks }) }
  // pegas teredam: kamera mulai dan berhenti perlahan, T = kira-kira lamanya menyusul (detik)
  const laju = { x: 0, z: 0, zoom: 0, m: 0 }
  function pegas(n, tuju, T, dt) { const v = KAMERA.view, w = 2 / T, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3), d = v[n] - tuju, q = (laju[n] + w * d) * dt; laju[n] = (laju[n] - w * q) * e; v[n] = tuju + (d + q) * e }
  function kamera(dt, langsung) {
    if (kunci === 'bebas') return
    const papan = kunci === 'papan', rapat = 0.06 / max(1, skala) ** 2, f = cam.userData.fit.t, s = papan ? null : sasaranKamera?.position || sasaranKamera?.pos, y = s?.y || 0, b = ((y < 0 ? y : max(0, y - 0.2)) + PAWN_TOP / 2) / HIGH_DIR.y   // badan bidak tepat di tengah layar; lompatan kecil saat berjalan tidak ikut menggoyang kamera
    const tuju = { x: s ? s.x - HIGH_DIR.x * b - f.x : 0, z: s ? s.z - HIGH_DIR.z * b - f.z : 0, zoom: (s ? zoom : 1) * skala, m: papan ? 1 : 0 }; lekat += dt
    const T = papan ? 0.45 : pelan ? campur(0.55, rapat, halus(1, 2, lekat)) : campur(0.3, rapat, halus(0.35, 0.9, lekat))   // berpindah sasaran pelan, lalu menempel supaya bidak yang berlari tidak keluar bingkai
    for (const n in tuju) if (langsung) { KAMERA.view[n] = tuju[n]; laju[n] = 0 } else pegas(n, tuju[n], n === 'm' ? 0.45 : T, dt)
  }
  function aturKunci(k) { skala = 1; if (k === kunci) return;   // menekan kunci lagi mengembalikan ketinggian semula
    kunci = k; lekat = 0; pelan = true; for (const n in laju) laju[n] = 0 }
  KAMERA.tinggi = f => { if (kunci === 'bebas') return false; const dasar = kunci === 'papan' ? 1 : zoom; skala = min(2.8 / dasar, max(0.6 / dasar, skala * f)); return true }
  KAMERA.lepas = () => { if (kunci === 'bebas') return; kunci = 'bebas'; kabari({ kunci }) }

  // koin penanda (gelut) melayang pelan di petaknya: bidak dan kendaraan menembusnya. Koin hanya mengecil saat jalurnya terbuka.
  const koin = TOKENS.map(k => { const g = k.meshes[0].parent; return { k, g, asal: g.scale.x, y: g.position.y, s: 1, putar: 0, angkat: 0, atas: 0, awal: g.quaternion.clone(), garis: k.meshes.filter(m => m.parent === scene) } })
  function skalaKoin(c, s) { c.s = s; c.g.scale.setScalar(c.asal * s); garisKoin(c) }
  // garis tepi memakai koordinat papan, jadi letak dan putarannya dihitung dari titik asal koin
  const arahKoin = new THREE.Quaternion()
  function garisKoin(c) { arahKoin.setFromAxisAngle(UP, c.putar); c.g.quaternion.copy(c.awal).premultiply(arahKoin); for (const m of c.garis) { m.scale.setScalar(c.s); m.quaternion.copy(arahKoin); m.position.copy(c.g.position).setY(c.y).multiplyScalar(-c.s).applyQuaternion(arahKoin).add(c.g.position) } }
  // hanya naik dari tempat asalnya, supaya tepi bawah koin tidak menyentuh badan ular; tiap koin mulai di saat yang berbeda
  const LAMA_KOIN = 3.6, NAIK_KOIN = 0.14
  // Pemain bisa diam di petak yang jalurnya masih tertutup, misalnya terlempar ke kaki tangga. Koinnya naik ke atas kepala supaya mukanya terlihat.
  const ATAS_KOIN = 0.95
  function ayunKoin(dt) {
    for (const [i, c] of koin.entries()) {
      if (!c.k.meshes[0].visible) continue; const n = c.k.petak; c.atas = campur(c.atas, !TERBUKA.has(n) && pemain.some(p => p.petak === n) ? ATAS_KOIN : 0, 1 - Math.exp(-dt * 7))
      c.g.position.y = c.y + c.angkat + c.atas + (TENANG.matches ? 0 : NAIK_KOIN * (0.5 - 0.5 * cos((detik / LAMA_KOIN + i * 0.382) * 2 * PI))); garisKoin(c)
    }
  }

  // gapura menjadi tembus pandang selama menutupi bidak: START untuk bidak di petak 1, FINIS untuk bidak yang berlari di bawah dan di luarnya
  const GAPURA = [['start', p => p.petak === 1], ['finis', p => p.pos.z < TEPI + 0.2]].map(([n, kena]) => ({ kena, a: 1, m: scene.children.filter(o => o.userData.tag === 'gerbang-' + n && (n === 'start' || abs(o.position.z) < NROWS / 2 + 0.45)).flatMap(o => { const m = []; o.traverse(x => { if (x.isMesh) { x.material = x.material.clone(); x.material.transparent = true; m.push(x.material) } }); return m }) }))
  function samarkan(dt) { for (const g of GAPURA) { g.a = campur(g.a, pemain.some(p => p.g.visible && g.kena(p)) ? 0.3 : 1, 1 - Math.exp(-dt * 10)); for (const m of g.m) m.opacity = g.a } }

  // pohon yang terlalu dekat dengan kamera, atau berdiri di antara kamera dan bidak, merunduk ke tanah supaya daunnya tidak menutupi permainan
  const TANAH = -0.392, POHON = [], bagian = scene.children.filter(o => o.isInstancedMesh && o.userData.tag === 'latar').flatMap(im => { im.geometry.computeBoundingSphere(); const S = im.geometry.boundingSphere; return Array.from({ length: im.count }, (_, i) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return { im, i, m, c: S.center.clone().applyMatrix4(m), r: S.radius * m.getMaxScaleOnAxis() } }) })
  for (const b of bagian.filter(b => b.r >= 0.9)) { const x = b.m.elements[12], z = b.m.elements[14]; let p = POHON.find(p => Math.hypot(p.x - x, p.z - z) < 0.01); if (!p) POHON.push(p = { x, z, s: 1, b: [] }); p.b.push(b) }
  for (const b of bagian) if (b.r < 0.9 && b.c.y > 0.6) POHON.find(p => p.b.some(q => q.r >= 0.9 && q.c.distanceTo(b.c) < q.r + 0.1))?.b.push(b)   // bunga di tajuk ikut pohonnya
  // hutan gelut: pohon yang agak jauh dari bingkai papan digambar sebagai gambar buram (buram.js); bentuk aslinya hanya dipakai untuk bayangan
  const JAUH = GELUT ? POHON.filter(p => Math.hypot(max(0, abs(p.x) - COLS / 2), max(0, abs(p.z) - NROWS / 2)) > 3.2) : []; for (const p of JAUH) { p.y0 = TANAH; p.buram = true; for (const b of p.b) (b.im.userData.buram ??= new Set()).add(b.i) }
  const mp = new THREE.Matrix4(), mr = new THREE.Matrix4()
  const garis = new THREE.Line3(), dekat = V()
  /** Jarak tajuk ke garis pandang kamera menuju bidak terdekatnya. */
  const jarakPandang = b => { let d = Infinity; for (const q of pemain) if (q.g.visible) { garis.start.copy(cam.position); garis.end.copy(q.pos).setY(q.pos.y + PAWN_TOP / 2); d = min(d, garis.closestPointToPoint(b.c, true, dekat).distanceTo(b.c) - b.r) } return d }
  function rundukkanPohon(dt) {
    for (const p of POHON) {
      const tuju = min(halus(2.2, 3.4, min(...p.b.map(b => cam.position.distanceTo(b.c) - b.r))), halus(0.3, 0.8, min(...p.b.map(jarakPandang)))), k = abs(tuju - p.s) < 0.002 ? tuju : campur(p.s, tuju, 1 - Math.exp(-dt * 9)); if (k === p.s) continue; p.s = k; if (p.buram) continue
      const q = max(0.001, k); mr.makeScale(q, q, q).setPosition(p.x * (1 - q), TANAH * (1 - q), p.z * (1 - q))
      for (const b of p.b) { b.im.setMatrixAt(b.i, mp.copy(b.m).premultiply(mr)); b.im.instanceMatrix.needsUpdate = true }
    }
  }

  // ---------- pemain ----------
  const pemain = []; for (const [k, p] of PEMAIN.entries()) { await tahap(58 + 7 * k); pemain.push(new Bidak(p.karakter, PAWN_COL[k], p.nama)) } await tahap(93)
  let detik = 0
  function maju(dt) {
    detik += dt; for (const o of [...tugas]) { if (!tugas.has(o)) continue; o.t += dt; const k = min(1, o.t / o.d); o.f(k, min(o.t, o.d)); if (k >= 1) { tugas.delete(o); o.r() } }
    for (const p of pemain) { if (p.g.visible) p.a.maju(dt); rapikanKartu(p, dt) }
    samarkan(dt); samarkanLandmark(dt); kamera(dt); rundukkanPohon(dt); if (!TENANG.matches) ULAR.maju(dt); ayunKoin(dt)
  }
  // ---------- podium: bidak yang sama berdiri di tempat yang ditentukan halaman induk ----------
  let pentas = null
  /** L: urutan juara, tiap isi { i, x, y, tinggi } dalam piksel layar; y = tempat berpijak. Empat atau lima pemain: tiga pertama bersorak. Dua atau tiga pemain: hanya juara 1. Sisanya sedih. */
  async function podium(L) {
    if (!pentas) {
      bersihkan(); R3.setPixelRatio(min(2, max(1, devicePixelRatio))); await document.fonts.load('700 24px Nunito'); const s = new THREE.Scene(), k = new THREE.OrthographicCamera(); s.background = new THREE.Color('#F4EEE3'); s.environment = scene.environment; s.add(new THREE.HemisphereLight('#FFFFFF', '#D9C8A3', 0.6)); const l = new THREE.DirectionalLight('#FFE6C4', 1.75); l.position.set(-2, 5, 4); s.add(l); k.position.set(0, 2.5, 14); k.lookAt(0, 0, 0); k.updateMatrixWorld()
      const ini = { s, k, L, siap: false }; pentas = ini; for (const { i } of L) { const p = pemain[i]; s.add(p.g); p.g.visible = true; p.hadap(-HIGH_YAW); p.alas.visible = false; p.arah.position.y = 0 } susunPodium(); await R3.compileAsync(s, k); ini.siap = true; kabari({ podium: true })
      const diam = matchMedia('(prefers-reduced-motion: reduce)').matches
      // gerakan di podium berulang terus, suaranya cukup sekali (bisu)
      L.forEach(async ({ i }, n) => {
        const p = pemain[i], dasar = () => ini.L[n].alas
        if (n > 2 || n && L.length < 4) { for (;;) { const tangis = p.a.main('sedih', { lalu: 'sedih' }); p.bisu = true; await tangis; if (diam) return } }
        await tunggu(0.3 * n); for (let r = 0; ; r++) {
          if (diam) { p.a.main('senang'); return }
          p.bisu = r > 0
          const sorak = p.a.main('senang'); for (let j = 0; j < 3; j++) { await jalankan(0.5, q => { p.pos.copy(dasar()).y += lambung(0.14, 0.86, q, 0.16 * ini.L[n].besar); p.pampat(max(0, 1 - abs(q - 0.06) / 0.1) * 0.5 + max(0, 1 - abs(q - 0.93) / 0.1) * 0.5) }) } p.pampat(0); p.pos.copy(dasar()); await sorak; await p.a.main('khas'); await tunggu(0.4)
        }
      })
    } else { Object.assign(pentas.L, L); susunPodium() }
  }
  function susunPodium() {
    const { k, L } = pentas, S = 100, w = innerWidth / S, h = innerHeight / S; Object.assign(k, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2, near: 0.1, far: 60 }); k.updateProjectionMatrix(); const kanan = V(1, 0, 0).applyQuaternion(k.quaternion), atas = V(0, 1, 0).applyQuaternion(k.quaternion)
    for (const o of L) { const p = pemain[o.i]; o.besar = o.tinggi / S / PAWN_TOP; o.alas = kanan.clone().multiplyScalar((o.x - innerWidth / 2) / S).addScaledVector(atas, (innerHeight / 2 - o.y) / S); p.g.scale.setScalar(o.besar); p.pos.copy(o.alas) }
  }
  const gambar = () => { if (pentas?.siap) return R3.render(pentas.s, pentas.k); KAMERA.draw(); if (!isiLapis.children.length) return; camLapis.fov = cam.fov; camLapis.aspect = cam.aspect; camLapis.updateProjectionMatrix(); R3.autoClear = false; R3.clearDepth(); R3.render(lapis, camLapis); R3.autoClear = true }

  // ---------- menyusun papan dari keadaan server, tanpa animasi: untuk layar yang baru dibuka atau tersambung lagi ----------
  const LUAR = { pos: TUNGGU[min(1, PEMAIN.length - 1)].clone().add(V(0, 0, 0.35)) }, bantalBaru = () => bendaEfek('bantal', 0.36 * BB)
  function bersihkan() {
    tugas.clear(); diamkan(); KAMERA.lintasan = null; rehat.clear(); pulihkanLandmark(); D?.L?.hapus(); D = serangan = sapa = null; cincin = []; for (const g of [...efek.children, ...isiLapis.children]) g.removeFromParent(); cahaya.intensity = 0; papanTeks(''); kabari({ duel: false, kerbau: false })
    TERBUKA.clear(); showPath(null); for (const c of koin) skalaKoin(c, 1); larut.clear(); for (const b of BOXES) { if (b.larut) b.larut.value = 0; b.proses = null; const m = meshKotak(b.k.petak); m.visible = m.castShadow = true }
    for (const s of SNAKES) if (s.gerak) s.gerak.uBenjol.value.w = 0; if (pita) { tarikPita(0); pita.visible = true; pita.scale.set(1, 1, 1); potongan = [] }
    for (const p of pemain) { p.kartu = p.lama = p.pilihan = p.bangun = null; p.isi.position.set(0, -PUTAR_Y, 0); p.alas.scale.setScalar(1); p.arah.quaternion.identity(); p.guling.scale.setScalar(1); p.a.nama = null; p.a.selesai = null; p.a.wajahTetap = null; p.a.main('menunggu'); p.pampat(0) }
  }
  function samakanKartu(p, n) {   // jumlah punggung kartu selalu mengikuti server
    while (isiTangan(p) > n) { const g = p.lama || p.kartu; if (p.lama) p.lama = null; else p.kartu = null; g.removeFromParent() }
    while (isiTangan(p) < n) { pegang(p, kartuBaru()); p.kartu.position.copy(atasBidak(p)) }
  }
  function letakkan(p, i, n) { if (n) p.pada(n); else { p.pada(1); p.petak = 0; p.pos.copy(TUNGGU[i]) } p.pampat(0) }
  function susun(s, t) {
    bersihkan(); s.pemain.forEach((x, i) => { letakkan(pemain[i], i, x.petak); samakanKartu(pemain[i], x.kartu) })
    if (s.terbuka.length) { for (const n of s.terbuka) TERBUKA.add(n); showPath(TERBUKA) }
    samakanLandmark(s); for (const n of s.kotakHilang) { larut.add(n); bahanLarut(KOTAK.get(n)).value = 1; meshKotak(n).visible = false }
    petakSatu(); if (['kgb', 'otak', 'cepat'].includes(t?.jenis)) bukaDuel(pemain[t.pemain[0]], pemain[t.pemain[1]], t.jenis, true); else tidurkanLagi(s)
    fokus(giliranLalu = pemain[s.giliran], 2.2); kamera(0, true)
  }

  // ---------- memutar kejadian dari server ----------
  let serangan = null, sapa = null, cincin = []
  const KENDARA = { 2: 'sepeda', 4: 'ojek', 5: 'kereta' }, SERANG = ['tersandung', 'ketiduran', 'pulang', 'rebut']
  const bangunkan = async (...i) => { for (const k of i) if (pemain[k].bangun) await pemain[k].bangun() }
  /** Pemain yang bangun karena duel atau terdorong tidur lagi di petak barunya. */
  async function tidurkanLagi(s) { for (const [i, x] of s.pemain.entries()) if (x.tidur && !pemain[i].bangun && !D) await tidurkan(pemain[i], bantalBaru(), true) }
  const turunkan = () => { sapa?.turun?.(); sapa = null }, hapusCincin = () => { cincin.forEach(c => c.hapus()); cincin = [] }
  const luncurkan = (jawab, ...lagi) => { const { p, q, id } = serangan; if (jawab !== 'cermin') serangan = null; return serang(pemain[p], pemain[q], id, jawab, ...lagi) }
  const kenaSerang = async (k, ...lagi) => { if (serangan?.sudah) { serangan = null; return } await bangunkan(k.p); await luncurkan(null, ...lagi) }

  /** Kamera berpindah ke pemain berikutnya sebelum ia melempar dadu. Di santai ada jeda setengah detik dulu. */
  async function keGiliran(p, z) { const pindah = p !== giliranLalu && giliranLalu; giliranLalu = p; if (!GELUT && pindah) await tunggu(0.5); kabari({ giliran: pemain.indexOf(p) }); papanTeks(`Giliran ${p.nama}`); fokus(p, z, !GELUT); if (!GELUT && pindah) await tunggu(0.5) }
  let giliranLalu = null
  /** Sesudah animasi yang membawa kamera ke tempat lain, kamera menempel lagi ke pemain yang sedang bergiliran, kecuali gilirannya memang sudah habis. */
  function kembali(lagi) { if (giliranLalu && !D && sasaranKamera !== giliranLalu && !['giliran', 'terlewat', 'selesai'].includes(lagi.find(k => PUTAR[k.j])?.j)) fokus(giliranLalu, 2.2) }

  const bencana = pasangBencana({ pemain, efek, isiLapis, KAMERA, COLS, NROWS, TENANG, BB, PAWN_TOP, KOTAK, larut, kotakLarut, kotakKembali, tempat, lompat, mendarat, tidurkan, bantalBaru, petakSatu, fokus, papanTeks, bunyi, diamkan, jalankan, tunggu, selalu, debu })
  /** Sesudah bencana, ujung ular atau tangga yang sudah terisi membuat bidaknya melompat ke petak kosong di dekatnya. */
  async function geserKe(p, ke, s, lanjut) { if (p.petak !== ke) { papanTeks(`${p.nama} bergeser ke petak ${ke}`, 'Petak ujungnya sudah terisi'); await tunggu(0.2); tinggalkan(p); bunyi('lompat'); await lompat(p, tempat(ke), 0.55, { h: 0.5 }); p.petak = ke; await mendarat(p) } if (KOTAK.has(ke) && !larut.has(ke) && s.kotakHilang.includes(ke) && lanjut?.j !== 'kotak') kotakLarut(ke) }   // kotak hilang tanpa dibuka sesudah bencana, dan untuk yang kalah duel
  // kartu yang dipakai dan akibatnya juga tampil di semua HP. Akibat yang baru jelas di akhir animasi dikabarkan sesudahnya
  const SOROT = ['pakai', 'percuma', 'tahan', 'tersandung', 'tidur', 'pulang', 'pintas', 'tukar', 'teleport', 'rebut', 'intip'], SOROT_AKHIR = k => k.j === 'bencana' || (k.j === 'kerbau' && k.kena.length) || (k.j === 'dadu' && k.kali > 1 && k.alasan !== 'landmark')
  const PUTAR = {
    async giliran(k, s) { turunkan(); await tidurkanLagi(s); const p = pemain[k.p]; await keGiliran(p, 2.2); if (k.masukOtomatis) papanTeks(`Giliran ${p.nama}`, 'Tiga kali gagal, masuk otomatis'); if (!p.bangun) await giliran(p); if (k.masukOtomatis) { papanTeks(`Giliran ${p.nama}`, 'Tiga kali gagal, masuk otomatis'); await tunggu(0.8) } },
    async terlewat(k, s) { turunkan(); await tidurkanLagi(s); const p = pemain[k.p]; await keGiliran(p, 2.4); papanTeks(`Giliran ${p.nama} terlewat`); await tunggu(1.6) },
    async dadu(k) {
      this.susul = false
      const p = pemain[k.p], bangun = p.bangun?.(); const hapus = await lemparDadu(p, k.tenaga, ...k.angka); await bangun; const n = k.angka.reduce((a, b) => a + b), lagi = k.angka.length > 1 && k.angka[0] === k.angka[1] && k.alasan !== 'landmark'
      papanTeks(k.angka.length > 1 && k.langkah ? `${k.angka.join(' + ')} = ${n}` : `${p.nama} mendapat ${k.angka.join(' dan ')}`, k.kali > 1 ? `x ${k.kali} = ${k.langkah} langkah` : lagi && k.ke < 3 ? 'Angka kembar, kocok lagi' : ''); if (lagi || (k.angka.length === 1 && n === 6)) bunyi('enam'); await tunggu(0.7); hapus(); await tunggu(0.15); this.kendaraan = k.kali > 1 && k.alasan !== 'landmark' ? KENDARA[k.kali] : null
    },
    async gagalMasuk(k) { const p = pemain[k.p]; papanTeks(`${p.nama} belum masuk`, k.gagal < 3 ? `Gagal ${k.gagal} dari 3` : 'Giliran depan masuk otomatis'); await Promise.all([p.a.main('sedih'), tunggu(1)]) },
    async masuk(k) { await masukPapan(pemain[k.p]); await petakSatu() },
    async hangus(k) { const p = pemain[k.p]; papanTeks(k.kembar ? 'Angka kembar ketiga' : 'Angka 6 ketiga', 'Langkah hangus, giliran selesai'); await Promise.all([p.a.main('sedih'), tunggu(1.4)]) },
    async jalan(k, s, lanjut) {
      const p = pemain[k.p], naik = this.kendaraan, dariSatu = k.dari === 1, l = sapa?.k; this.kendaraan = null; await bangunkan(k.p); fokus(p); turunkan()
      if (naik) await naikKendaraan(p, naik, k.langkah)
      else if (l === 7 || (l === 5 && k.langkah)) { papanTeks(`${p.nama} berlayar ${abs(k.langkah)} petak`, k.langkah < 0 ? 'mundur' : ''); await tumpangi(p, l, k.langkah, 2, l === 7 ? 0.22 : 0.16) }
      else { if (l !== undefined || this.susul) papanTeks(`${p.nama}${p === giliranLalu ? '' : ' ikut'} maju ${k.langkah} petak`); const duel = lanjut?.j === 'duel' && lanjut.p === k.p && k.dari + k.langkah === k.ke; await jalan(p, duel ? k.langkah - 1 : k.langkah) }
      if (dariSatu) petakSatu()
    },
    async ular(k, s, lanjut) { const p = pemain[k.p]; fokus(p, 2.2); await turunUlar(p, KEPALA.get(k.dari)); await geserKe(p, k.ke, s, lanjut) },
    async tangga(k, s, lanjut) { const p = pemain[k.p]; fokus(p, 2); await naikTangga(p, KAKI.get(k.dari)); await geserKe(p, k.ke, s, lanjut) },
    async penawar(k) { await penawarBisa(pemain[k.p], KEPALA.get(k.petak)) },
    async kotak(k, s, lanjut) { const p = pemain[k.p], b = KOTAK.get(k.petak); fokus(p, 2.4); papanTeks(`${p.nama} mendapat Kartu Misteri`); await kotakLarut(k.petak); await dapatKartu(p, b.c.clone().add(V(HIGH_DIR.x, 0, HIGH_DIR.z).setLength(0.5))); if (lanjut?.j === 'simpan') kabari({ dapat: k.p }); if (lanjut?.j === 'bencana') kabari({ sorot: this.ke + 1, awal: true }) },   // Kartu Tahan langsung disimpan tanpa bertanya, jadi HP pemiliknya diberi tahu di sini. Kartu Bencana tampil di semua HP begitu terbuka
    async simpan(k) { const p = pemain[k.p]; await simpanKartu(p); await p.a.main('senang') },
    async buang(k) { const p = pemain[k.p]; if (k.lama) { papanTeks(`${p.nama} membuang kartu lama`); if (p.kartu) await buangKartu(p); return } const g = p.pilihan?.ambil(); papanTeks(`${p.nama} membuang kartu baru`); if (g) await buangKartu(p, g); await tunggu(0.3) },
    async pakai(k) {
      const p = pemain[k.p]; fokus(p); if (k.langsung) p.pilihan?.ambil().removeFromParent(); this.langsung = k.langsung
      if (k.kartu !== 'kerbau') await pakaiKartu(p, k.kartu, k.langsung)   // kerbau membuka kartunya sendiri bersama badai
      if (SERANG.includes(k.kartu)) serangan = { p: k.p, q: k.q, id: k.kartu }
    },
    async percuma(k) { serangan = null; const p = pemain[k.p], c = cerita(k, pemain.map(x => x.nama)); fokus(p); papanTeks(c.judul, c.teks); await Promise.all([p.a.main('sedih'), tunggu(2.4)]) },
    // Cermin: serangan terpental ke pemakainya, jadi kejadian sesudahnya sudah dimainkan di sini
    async tahan(k, s, lanjut) { await bangunkan(k.q); if (k.dengan === 'payung') return luncurkan('payung'); await bangunkan(k.p); serangan ??= { p: k.p, q: k.q, id: k.kartu }; await luncurkan('cermin', ...(lanjut?.j === 'tersandung' ? [lanjut.dari - lanjut.ke] : [])); serangan = { sudah: true } },
    async tersandung(k) { await kenaSerang(k, k.dari - k.ke); if (k.ke === 1) await petakSatu() },
    async tidur(k) { await kenaSerang(k); await tunggu(0.8) },
    async pulang(k) { await kenaSerang(k); await petakSatu() },
    async kerbau(k) { kabari({ kerbau: true }); await bangunkan(...k.kena.map(x => x.p)); fokus(pemain[k.p]); await kerbauLepas(pemain[k.p], k.kena, this.langsung, k.jarak); kabari({ kerbau: false }) },
    // langsung terjadi begitu kotaknya terbuka; yang sedang tidur bangun dulu bila akan berpindah
    async bencana(k) { const p = pemain[k.p]; fokus(p, 2.4); p.pilihan?.ambil().removeFromParent(); await pakaiKartu(p, k.kartu, true); await bangunkan(...k.kena.map(x => x.p)); await bencana.putar(k) },
    async pintas(k) { const p = pemain[k.p]; fokus(p, 2.2); await jalanPintas(p); if (k.dari === 1) petakSatu() },
    async tukar(k) { await bangunkan(k.p, k.q); await tukarTempat(pemain[k.p], pemain[k.q]); await petakSatu() },
    async teleport(k) { const p = pemain[k.p], q = pemain[k.q]; await bangunkan(k.p, k.q); papanTeks(`${p.nama} bertukar tempat dengan ${q.nama}`); await teleport(p, q); await petakSatu() },
    async rebut(k) { serangan = null; const p = pemain[k.p], q = pemain[k.q]; if (!q.kartu) samakanKartu(q, 1); fokus({ pos: p.pos.clone().lerp(q.pos, 0.5) }, 2.1); await rebut(p, q) },
    async intip(k) { const L = pemain.filter((x, i) => i !== k.p && x.kartu); if (L.length) await intip(pemain[k.p], L) },
    async landmark(k) {
      const p = pemain[k.p], g = ICONS[k.landmark].g; turunkan(); sapa = { k: k.landmark, turun: await sapaLandmark(p, k.landmark) }; this.susul = [1, 3, 8].includes(k.landmark)   // langkah yang menyusul efek landmark diberi keterangan
      if (k.landmark === 3) { papanTeks('Angklung berbunyi'); bunyi('getar'); await jalankan(0.9, (q, t) => { g.rotation.z = 0.28 * sin(t * 38) * sin(q * PI) }); g.rotation.z = 0 }
      if (k.landmark === 2) { papanTeks(`${p.nama} melihat 6 petak di depan`, `Isinya hanya terlihat di HP ${p.nama}`); cahaya.position.copy(g.position).add(V(0, 0.5, 0)); await jalankan(1.6, q => { cahaya.intensity = 5 * sin(q * PI) }); cahaya.intensity = 0 }
    },
    async ombak(k) { const p = pemain[k.p]; await bangunkan(k.p, ...k.kena.map(x => x.p)); fokus(p); turunkan(); const duel = susulan.some(x => x.j === 'duel' && x.p === k.p && x.petak === k.ke); await ombakToba(p, k.ke - (duel ? 1 : 0), k.kena); if (k.dari === 1) petakSatu() },   // bila berduel di petak tujuan, ombak berhenti satu petak sebelumnya
    async rontok(k) {
      const L = k.kena.map(i => pemain[i]), g = ICONS[3].g, a = g.rotation.z; bencana.bingkai([pemain[k.p].pos, ...L.map(q => q.pos)], 2.2); papanTeks(`Kartu ${L.map(q => q.nama).join(' dan ')} rontok`, 'Kehilangan 1 kartu'); bunyi('getar')
      await jalankan(0.9, (q, t) => { g.rotation.z = 0.28 * sin(t * 38) * sin(q * PI); for (const x of L) if (x.kartu) x.kartu.rotateZ(0.12 * sin(t * 45)) }); g.rotation.z = a; turunkan(); for (const q of L) if (!q.bangun) q.a.main('sedih'); await Promise.all(L.map(q => q.kartu || q.lama ? buangKartu(q) : null)); await tunggu(0.7)
    },
    /** Alasannya tampil di sini hanya untuk yang sedang bergiliran; pemain lain membacanya di HP masing-masing. */
    async landmarkTutup(k) { if (pemain[k.p] !== giliranLalu) return; const p = pemain[k.p], c = cerita(k, pemain.map(x => x.nama)), gagal = k.sebab === 'mangsa'; if (gagal) turunkan(); papanTeks(c.judul, c.teks); await Promise.all([gagal && p.a.main('sedih'), tunggu(2.2)]) },
    async landmarkMuncul(k) { turunkan(); await munculkanLandmark(k.landmark) },
    async dipilih(k) { hapusCincin(); fokus(pemain[k.p], 2.2); papanTeks(`${pemain[k.p].nama} memilih ${k.landmark === 9 ? 'angka' : k.n < 0 ? 'mundur' : 'maju'} ${abs(k.n)}`); await tunggu(0.8) },
    async komodo(k, s) { const q = pemain[k.q]; await bangunkan(k.q); sapa = null; await kejarKomodo(pemain[k.p], q, k.ke, s.kotakHilang.includes(k.ke)); if (k.ke === 1) await petakSatu() },
    async duel(k) { turunkan(); await bangunkan(k.p); await bukaDuel(pemain[k.p], pemain[k.q], k.jenis) },
    rondeKgb: k => rondeDuel(k), rondeOtak: k => rondeDuel(k), rondeCepat: k => rondeDuel(k),
    async duelSelesai(k) { await hasilDuel(k); await petakSatu() },
    async selesai(k) { const [m, ...lain] = k.urutan.map(i => pemain[i]); turunkan(); kabari({ menang: true }); bunyi('tepuk'); fokus(m, 2.4); papanTeks(`${m.nama} menang`); for (const x of lain) if (!x.bangun) x.a.main('sedih'); await m.a.main('khas'); await lewatFinis(m); await m.a.main('senang'); await tunggu(0.6) },
  }
  /** Layar tidak boleh berbeda dari server. Bila berbeda, papan disusun ulang dan dicatat supaya terlihat saat diuji. */
  function cocokkan(s, t) {
    samakanLandmark(s); const beda = s.pemain.map((x, i) => pemain[i].petak !== x.petak ? `${pemain[i].nama}: layar ${pemain[i].petak}, server ${x.petak}` : '').filter(Boolean)
    if (beda.length) { console.warn('Papan tidak cocok dengan server. ' + beda.join('; ')); susun(s, t); return }
    s.pemain.forEach((x, i) => { if (!pemain[i].pilihan) samakanKartu(pemain[i], x.kartu) })
  }
  async function putar({ no, kejadian, s, tanya }) {
    duelBerhenti()
    if (no === 1) { bersihkan(); giliranLalu = null; pemain.forEach((p, i) => letakkan(p, i, 0)); fokus(LUAR, 2.2); kamera(0, true); papanTeks('Permainan dimulai'); await kameraPembuka(); papanTeks('Semua pemain bersiap', 'Butuh angka 6 untuk masuk'); kabari({ mundur: true }); await tunggu(3) }
    for (const [i, k] of kejadian.entries()) if (PUTAR[k.j]) { PUTAR.ke = i; susulan = kejadian.slice(i + 1); if (SOROT.includes(k.j)) kabari({ sorot: i }); await PUTAR[k.j](k, s, kejadian[i + 1]); if (SOROT_AKHIR(k)) kabari({ sorot: i }); kembali(susulan) }
    if (tanya?.jenis === 'landmark') { const p = pemain[tanya.pemain[0]]; cincin = tanya.pilihan.filter(n => p.petak + n >= 1).map(n => cincinPetak(min(NT, p.petak + n), n < 0 ? '#E8453C' : '#FFB300')); bencana.bingkai([p.pos, ...tanya.pilihan.filter(n => p.petak + n >= 1).map(n => tempat(min(NT, p.petak + n)))], 2) }   // semua petak yang menyala terlihat selama memilih
    if (!tanya || tanya.jenis === 'giliran') turunkan()
    await tidurkanLagi(s); cocokkan(s, tanya)
  }

  // ---------- jam layar ----------
  // Antrean babak: bila layar tertinggal atau tabnya tersembunyi, jam dipercepat sampai terkejar, jadi urutan kejadiannya tetap utuh
  let rantai = Promise.resolve(), menunggu = 0, beku = false; const LAJU = +(Q.get('laju') || 1)
  const denyutTab = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0) })
  async function kejar() { while (document.hidden && menunggu && !beku) { maju(1 / 20); await denyutTab() } }
  function babak(m) { menunggu++; if (document.hidden) kejar(); rantai = rantai.then(() => putar(m)).catch(e => { console.error('Animasi gagal', e); susun(m.s, m.tanya) }).then(() => { menunggu--; kabari({ selesai: m.no }) }) }
  function pasang(m) { rantai = rantai.then(() => { susun(m.s, m.tanya); if (m.sisa === null) kabari({ selesai: m.no }) }) }
  function buka(t, sisa) { const awal = performance.now(); rantai.then(() => { if (D && t) duelBerjalan(t, sisa - (performance.now() - awal)) }) }
  document.addEventListener('visibilitychange', kejar)
  let lalu = performance.now(); const bingkai = t => { const dt = min(0.05, (t - lalu) / 1000), n = LAJU * (menunggu > 1 ? 6 : 1); lalu = t; if (!beku) for (let i = 0; i < n; i++) maju(dt); gambar(); requestAnimationFrame(bingkai) }
  fokus(LUAR, 2.2); pemain.forEach((p, i) => letakkan(p, i, 0)); requestAnimationFrame(bingkai)
  ;(async () => { for (const c of KARTU) { await mukaKartu(c.id); await tunggu(0.3) } })()   // muka kartu disiapkan sedikit demi sedikit supaya tidak tersendat saat dipakai
  // semua lampu sudah terpasang di sini, jadi tiap shader cukup disusun sekali, bersamaan, tanpa membekukan halaman
  // benda yang baru muncul di tengah permainan ikut disiapkan, karena shader dan bentuk yang dibuat saat itu juga membekukan layar
  async function susunShader() {
    for (const b of BOXES) bahanLarut(b); for (const s of SNAKES) benjol(s)
    const depan = new THREE.Group(), papan = new THREE.Group(), polos = o => new THREE.Mesh(geoMuka, new THREE.MeshBasicMaterial({ transparent: true, ...o }))
    depan.add(siapDadu(), kartuBaru(), polos({ map: TEX_PUNGGUNG, toneMapped: false }), polos({ depthTest: false, depthWrite: false }))
    papan.add(kartuBaru(), ...['cermin', 'penawar', 'pulang', 'tersandung', 'sepeda', 'kereta'].map(id => bendaKartu(id, 1)), ...['bantal', 'cincin-bidik', 'huruf-z', 'jejak-kaki', 'joran', 'kerbau-lari', 'mata-intip', 'motor-ojek', 'payung-terbuka', 'petir', 'portal-biru', 'portal-merah', 'portal-ungu'].map(n => bendaEfek(n, 1)), ...bencana.contoh(), gelarRel(jalur([1, 2]), 0.1).g); const biawak = komodoBaru(); komodoHidup(biawak); papan.add(biawak, new THREE.Mesh(bolaAsap, bahanDebu))
    lapis.add(depan); scene.add(papan); await Promise.all([R3.compileAsync(scene, cam), R3.compileAsync(lapis, camLapis)]); depan.removeFromParent(); papan.removeFromParent()
    for (const p of pemain) klip(p, 99); biawak.position.copy(center); efek.add(biawak); R3.render(scene, cam); biawak.removeFromParent(); for (const p of pemain) lepasKlip(p)   // bahan yang terpotong hanya bisa disusun dengan digambar sekali
  }
  return { susunShader, JAUH, ular: ULAR, SNAKES, info: R3.info, babak, pasang, buka, pemain, jeda: ya => { if (beku === ya) return; beku = ya; kejar() }, sudah: i => { if (D) D.siap[pemain[i] === D.kiri ? 0 : 1] = true }, meter: d => { if (D) D.dorong = D.balik ? 1 - d / 100 : d / 100 }, kunci: aturKunci, perbesar: f => KAMERA.perbesar(f), podium: L => { rantai = rantai.then(() => podium(L)) }, get kamera() { return { kunci, ...KAMERA.view, sasaran: pemain.indexOf(sasaranKamera), get layar() { const q = sasaranKamera?.pos?.clone().add(V(0, PAWN_TOP / 2, 0)).project(cam); return q && [q.x, q.y] } } }, get sibuk() { return menunggu } }
}
