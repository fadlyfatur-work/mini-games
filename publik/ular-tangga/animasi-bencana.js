// Animasi empat Kartu Bencana. Seperti adegan.js: siapa yang kena dan ke petak mana selalu dari server.
import * as THREE from 'three'
import { V, halus, acak, Bentuk } from './bentuk.js'
import { vinyl } from './alat-bentuk.js'
import { kartunkan } from './finishing.js'
import { batu, corong, kuman } from './bencana.js'

// Batas efek yang isinya bertebaran di seluruh papan: selalu tergambar di kamera, tetapi tidak saat hemat.js memperbarui bayangan.
const SELURUH = new THREE.Sphere(new THREE.Vector3(), 100)

const PI = Math.PI, { min, max, sin, cos, abs, floor, hypot } = Math, campur = (a, b, k) => a + (b - a) * k, lembut = k => halus(0, 1, k)
/** Satukan semua bentuk menjadi dua mesh berwarna titik: bergaris tepi dan tidak. Benda yang tampil banyak sekaligus jadi ringan digambar. */
function gabung(g) {
  g.updateMatrixWorld(true); const B = [new Bentuk(), new Bentuk()], q = new THREE.Group()
  g.traverse(o => { if (o.isMesh) B[o.userData.tanpaGaris ? 1 : 0].tambah(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material.color) })
  B.forEach((b, i) => { if (!b.pos.length) return; const m = new THREE.Mesh(b.geo(), vinyl('#FFFFFF', { vertexColors: true })); m.userData.tanpaGaris = !!i; m.castShadow = !i; q.add(m) }); return q
}

export function pasangBencana({ pemain, efek, isiLapis, KAMERA, COLS, NROWS, TENANG, BB, PAWN_TOP, KOTAK, larut, kotakLarut, kotakKembali, tempat, lompat, mendarat, tidurkan, bantalBaru, petakSatu, fokus, papanTeks, bunyi, diamkan, jalankan, tunggu, selalu, debu }) {
  const di = q => q.pos.clone(), hadir = () => pemain.filter(q => q.g.visible && q.petak > 0)
  const bahanTanah = new THREE.MeshStandardMaterial({ color: '#A9713C', roughness: 1 }), bola = new THREE.SphereGeometry(1, 14, 10)
  const INDUK = {}, induk = (n, buat) => INDUK[n] ??= kartunkan(buat())
  const batuan = i => induk('batu' + i, () => batu(0.5, i + 1, ['#9A938C', '#B08457', '#B4ACA2', '#8C6239'][i])), virus = i => induk('kuman' + i, () => gabung(kuman(0.5, i ? '#9ACB55' : undefined, undefined, true)))
  // tiap cincin diberi garis tepi sendiri, karena masing-masing berputar
  const angin = () => INDUK.angin ??= (() => { const g = corong(); for (const c of g.children) { const r = c.rotation.clone(), p = c.position.clone(); c.rotation.set(0, 0, 0); c.position.set(0, 0, 0); const m = gabung(c); c.clear(); c.add(...m.children); kartunkan(c); c.rotation.copy(r); c.position.copy(p) } return g })()

  /** Bidikan yang memuat semua titik; sisanya diatur kamera seperti biasa. */
  function bingkai(titik, terdekat = 1.7) {
    const x = titik.map(p => p.x), z = titik.map(p => p.z), a = [min(...x), max(...x)], b = [min(...z), max(...z) + 1.4], lebar = max(a[1] - a[0], (b[1] - b[0]) * COLS / NROWS), besar = max(1, min(terdekat, COLS / (lebar + 4.5)))
    fokus({ pos: V((a[0] + a[1]) / 2, 0, (b[0] + b[1]) / 2) }, (besar / 0.75 - 1) / 0.8 + 1)
  }
  /** Guncangan kamera. Tidak dipakai bila perangkat meminta gerakan dikurangi. */
  function guncangan() {
    const o = { kuat: 0 }, s = V(0, 0, 0), henti = selalu((_, t) => { s.set(0.6 * sin(t * 47) + 0.4 * sin(t * 31 + 1), 0.6 * sin(t * 53 + 2) + 0.4 * sin(t * 37), 0) })
    KAMERA.lintasan = c => { if (!o.kuat || TENANG.matches) return; c.position.add(s.clone().multiplyScalar(o.kuat).applyQuaternion(c.quaternion)); c.updateMatrixWorld() }
    o.reda = async d => { const a = o.kuat; await jalankan(d, k => { o.kuat = a * (1 - k) }); henti(); KAMERA.lintasan = null }; return o
  }
  /** Layar diwarnai tipis selama bencana berlangsung. */
  function suasana(warna, kuat) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); m.position.z = -40; m.renderOrder = -1; isiLapis.add(m); jalankan(0.5, k => { m.material.opacity = kuat * k })
    return async () => { await jalankan(0.6, k => { m.material.opacity = kuat * (1 - k) }); m.removeFromParent(); m.geometry.dispose(); m.material.dispose() }
  }
  /** Petak asal dikosongkan dan petak tujuan ditempati sekaligus, supaya kotak "?" muncul dan hilang dengan benar walau semua bidak pindah bersamaan. */
  function pindahkan(kena) {
    const asal = kena.map(x => pemain[x.p].petak); for (const x of kena) pemain[x.p].petak = x.ke
    for (const n of asal) if (larut.has(n) && !pemain.some(q => q.petak === n)) kotakKembali(n)
  }
  const datang = async (q, sedih = true) => { q.guling.quaternion.identity(); bunyi('jatuh'); for (const w of [-0.14, 0.14]) debu(di(q).add(V(w, 0, 0.05)), 0.09, 0.5); if (KOTAK.has(q.petak) && !larut.has(q.petak)) kotakLarut(q.petak); await mendarat(q); if (sedih) q.a.main('sedih') }
  const sumbu = (a, b) => { const t = b.clone().sub(a); return hypot(t.x, t.z) < 0.01 ? V(1, 0, 0) : V(t.z, 0, -t.x).normalize() }
  const kepul = (p, r, warna, n = 8) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(bola, new THREE.MeshStandardMaterial({ color: warna, roughness: 1 })), a = i / n * 2 * PI, u = V(cos(a), 0.5 + acak(i), sin(a)); efek.add(m); jalankan(0.6, k => { m.position.copy(p).addScaledVector(u, r * k * (2 - k)); m.scale.setScalar(max(0.001, r * 0.5 * (1 - k * k))) }).then(() => { m.removeFromParent(); m.material.dispose() }) } }

  // ---------- longsor: tanah dan batu meluncur dari tepi atas papan, menyeret bidak ke baris di bawahnya, lalu habis di atas baris pertama ----------
  async function longsor(kena) {
    const G = guncangan(), AWAL = -NROWS / 2 - 0.6, AKHIR = NROWS / 2 - 1.1, EKOR = 2.6, L = kena.map(x => ({ q: pemain[x.p], ke: tempat(x.ke) })), terseret = []
    fokus({ pos: V(0, 0, 0.6) }, 1.3); papanTeks('Longsor', L.length ? 'Semua pemain turun satu baris' : 'Pemain di baris pertama aman'); bunyi('longsor'); for (const { q } of L) q.a.main('takut'); await jalankan(0.8, k => { G.kuat = 0.05 * k })
    const LEBAR = COLS - 0.5, x = (i, n) => -LEBAR / 2 + LEBAR * ((i * 0.618034 + 0.13 * acak(i)) % 1), NB = COLS * 3, NT = COLS * 16
    const B = Array.from({ length: NB }, (_, i) => { const g = batuan(i % 4).clone(), r = 0.15 + 0.2 * acak(i, 1); g.scale.setScalar(r * 2); efek.add(g); return { g, r, x: x(i), lag: EKOR * 0.8 * acak(i, 2), f: acak(i, 3) * 6, hancur: false } })
    const tanah = new THREE.InstancedMesh(bola, bahanTanah, NT), o = new THREE.Object3D(); tanah.boundingSphere = SELURUH; tanah.castShadow = tanah.receiveShadow = true; efek.add(tanah); let d0 = 0
    pindahkan(kena)
    await jalankan(3, (k, t) => {
      const depan = AWAL + (AKHIR + EKOR - AWAL) * k ** 1.25; G.kuat = 0.05 + 0.03 * sin(k * PI)
      for (const b of B) {
        const z = depan - b.lag; b.g.visible = z > AWAL && !b.hancur; if (!b.g.visible) continue
        if (z >= AKHIR) { b.hancur = true; b.g.visible = false; debu(V(b.x, b.r * 0.5, AKHIR), b.r * 0.9, 0.6); continue }
        const jatuh = halus(AWAL, AWAL + 0.9, z); b.g.position.set(b.x + 0.12 * sin(z * 1.7 + b.f), b.r * 0.85 + (1 - jatuh) * 0.5 + 0.2 * abs(sin(z * 1.9 + b.f)), z); b.g.rotation.set(z / b.r * 0.8, b.f, 0.4 * sin(z + b.f))
      }
      for (let i = 0; i < NT; i++) { const z = depan - EKOR * acak(i, 5) ** 1.5, s = (0.13 + 0.17 * acak(i, 6)) * halus(AWAL, AWAL + 0.4, z) * (1 - halus(AKHIR - 0.5, AKHIR, z)); o.position.set(x(i + 40), 0.02 + 0.05 * abs(sin(z * 3 + i)), min(z, AKHIR)); o.scale.set(max(0.001, s * 1.3), max(0.001, s * 0.75), max(0.001, s * 1.5)); o.updateMatrix(); tanah.setMatrixAt(i, o.matrix) } tanah.instanceMatrix.needsUpdate = true
      if (floor(t * 30) !== d0 && depan < AKHIR) { d0 = floor(t * 30); for (let j = 0; j < 2; j++) debu(V((acak(d0, j) - 0.5) * LEBAR, 0.05, depan), 0.16, 0.6, V(0, 0, 0.35)) }
      for (const l of L) if (!l.kena && depan >= l.q.pos.z - 0.2) { l.kena = true; const a = di(l.q); l.q.a.main('takut'); terseret.push(lompat(l.q, l.ke, 0.95, { h: 0.45, guling: 1, sumbu: sumbu(a, l.ke) }).then(() => datang(l.q))) }
    })
    for (const { g } of B) g.removeFromParent(); tanah.removeFromParent(); tanah.dispose(); await Promise.all([G.reda(0.6), ...terseret]); await tunggu(0.7)
  }

  // ---------- gempa bumi: papan bergetar dan retak dari kotak yang dibuka, lalu satu hentakan melempar semua bidak ----------
  const bahanRetak = new THREE.MeshBasicMaterial({ color: '#3B2416', transparent: true, side: THREE.DoubleSide, depthWrite: false })
  function retakan(pusat) {
    const tepi = p => abs(p.x) < COLS / 2 - 0.05 && abs(p.z) < NROWS / 2 - 0.05, g = new THREE.Group(), jalur = []
    const garis = (a, arah, panjang, tebal, n0) => {
      const T = [a.clone()], u = V(cos(arah), 0, sin(arah)), s = V(-u.z, 0, u.x); for (let j = 1; j * 0.42 < panjang; j++) { const p = a.clone().addScaledVector(u, j * 0.42).addScaledVector(s, (acak(n0, j) - 0.5) * 0.42); if (!tepi(p)) break; T.push(p) } if (T.length < 3) return
      const pos = [], idx = []; T.forEach((p, j) => { const w = tebal * (1 - j / (T.length - 1)) * (0.7 + 0.6 * acak(n0, j + 50)), v = T[min(T.length - 1, j + 1)].clone().sub(T[max(0, j - 1)]).normalize(); pos.push(p.x - v.z * w, 0.013, p.z + v.x * w, p.x + v.z * w, 0.013, p.z - v.x * w); if (j) { const i = j * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i) } })
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); const m = new THREE.Mesh(geo, bahanRetak); m.frustumCulled = false; m.renderOrder = 1; g.add(m); jalur.push({ geo, n: T.length - 1 }); return T
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + acak(i, 7) * 0.7, T = garis(pusat, a, 5 + 3 * acak(i, 8), 0.085, i + 1); for (const j of [3, 7]) if (T?.[j + 2]) garis(T[j], a + (j % 2 ? 0.8 : -0.8) * (i % 2 ? 1 : -1), 1.8, 0.045, i * 9 + j) }
    efek.add(g); return { panjang(k) { for (const { geo, n } of jalur) geo.setDrawRange(0, 6 * floor(n * k)) }, async hilang() { await jalankan(0.7, k => { bahanRetak.opacity = 1 - k }); g.removeFromParent(); bahanRetak.opacity = 1; for (const { geo } of jalur) geo.dispose() } }
  }
  async function gempa(kena, p) {
    const G = guncangan(), L = kena.map(x => ({ q: pemain[x.p], a: di(pemain[x.p]), ke: tempat(x.ke) })), R = retakan(p.pos.clone().setY(0)); R.panjang(0); bingkai([...L.map(l => l.a), ...L.map(l => l.ke)])
    papanTeks('Gempa bumi', 'Semua pemain terlempar'); bunyi('gempa'); for (const { q } of L) q.a.main('takut')
    const N = 90, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), bahanTanah, N), o = new THREE.Object3D(); im.boundingSphere = SELURUH; im.castShadow = true; efek.add(im); let kuat = 0
    const kerikil = selalu((_, t) => { for (let i = 0; i < N; i++) { const u = t * 2.2 + acak(i) * 5, k = u % 1, n = i * 13 + floor(u) * 31; o.position.set((acak(n) - 0.5) * (COLS - 0.6), 0.02 + 4 * k * (1 - k) * 0.35 * kuat * (0.4 + acak(n, 1)), (acak(n, 2) - 0.5) * (NROWS - 0.6)); o.rotation.set(k * 7 + i, k * 5, i); o.scale.setScalar(max(0.001, (0.025 + 0.035 * acak(n, 3)) * kuat * sin(k * PI))); o.updateMatrix(); im.setMatrixAt(i, o.matrix) } im.instanceMatrix.needsUpdate = true })
    await jalankan(1.8, (k, t) => { kuat = lembut(min(1, k * 1.6)); G.kuat = 0.075 * kuat; R.panjang(lembut(k)); L.forEach(({ q, a }, i) => { q.pos.set(a.x + 0.035 * kuat * sin(t * 41 + i * 2), abs(sin(t * 17 + i)) * 0.07 * kuat, a.z + 0.03 * kuat * sin(t * 35 + i)) }) })
    pindahkan(kena); bunyi('petir'); G.kuat = 0.15; jalankan(0.7, k => { G.kuat = campur(0.15, 0.05, k) })
    await Promise.all(L.map(async ({ q, a, ke }, i) => { q.pos.copy(a); for (const w of [-0.15, 0.15]) debu(a.clone().add(V(w, 0, 0)), 0.1, 0.5); await jalankan(0.09, k => q.pampat(1.2 * k)); jalankan(0.15, k => q.pampat(1.2 * (1 - k))); await lompat(q, ke, 1 + 0.06 * i, { h: 1.25, guling: 2, sumbu: sumbu(a, ke) }); await datang(q) }))
    jalankan(0.6, k => { kuat = 1 - k }); await Promise.all([G.reda(0.7), tunggu(0.8)]); kerikil(); im.removeFromParent(); im.dispose(); await R.hilang()
  }

  // ---------- puting beliung: berputar melewati para pemain, menyambar satu, lalu menjatuhkannya di petak tujuan ----------
  async function beliung([x], p) {
    const q = pemain[x.p], ke = tempat(x.ke), terang = suasana('#1B2740', 0.34), S = PAWN_TOP * 1.75, g = new THREE.Group(), c = angin().clone(), lain = hadir().filter(y => y !== q)
    g.scale.setScalar(S); g.add(c); efek.add(g); const daun = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(bola, vinyl(i % 3 ? '#5FAE4B' : '#B98549')); m.scale.set(0.06, 0.014, i % 3 ? 0.032 : 0.02); m.castShadow = true; g.add(m); return m })
    const cincin = c.children, tiup = selalu((_, t) => {
      cincin.forEach((r, i) => { const u = i / (cincin.length - 1); r.position.x = (0.03 + 0.09 * u) * sin(t * 5 - u * 4.5); r.position.z = (0.03 + 0.07 * u) * cos(t * 5 - u * 4.5); r.rotation.set(0.1 * sin(t * 4 - u * 5), t * (13 - 5 * u), 0.1 * cos(t * 4 - u * 5)) })
      daun.forEach((m, i) => { const h = (acak(i) + t * 0.35) % 1, a = t * (6 - 2 * h) + i * 2.4, r = 0.3 + 0.42 * h; m.position.set(r * cos(a), 0.08 + 1.1 * h, r * sin(a)); m.rotation.set(a, a * 1.3, i) })
      if (floor(t * 22) !== tiup.n) { tiup.n = floor(t * 22); const a = tiup.n * 2.4; debu(g.position.clone().add(V(0.22 * cos(a), 0.02, 0.22 * sin(a))), 0.13, 0.5, V(cos(a) * 0.25, 0, sin(a) * 0.25)) }
    })
    const batas = v => V(max(-COLS / 2 + 0.4, min(COLS / 2 - 0.4, v.x)), 0, max(-NROWS / 2 + 0.4, min(NROWS / 2 - 0.4, v.z))), mulai = batas(p.pos.clone().add(V(p.pos.x > 0 ? -2.2 : 2.2, 0, -1.2)))
    const singgah = lain.slice(0, 3).map((y, i) => y.pos.clone().add(V(i % 2 ? -0.55 : 0.55, 0, 0.1))), T = [mulai, ...singgah, ...(singgah.length ? [] : [batas(q.pos.clone().add(V(1.6, 0, 1.4))), batas(q.pos.clone().add(V(-1.6, 0, 0.8)))]), q.pos.clone()], J = new THREE.CatmullRomCurve3(T, false, 'centripetal')
    papanTeks('Puting beliung', 'Siapa yang tersambar?'); bunyi('beliung'); g.position.copy(mulai); fokus(g, 1.9); for (const y of hadir()) y.a.main('takut'); await jalankan(0.6, k => g.scale.set(S * lembut(k), S * max(0.01, lembut(min(1, k * 1.2))), S * lembut(k)))
    const lama = max(1.6, min(4, J.getLength() / 3.6)); await jalankan(lama, k => { g.position.copy(J.getPointAt(campur(k, lembut(k), 0.6))); c.rotation.z = 0.1 * sin(k * 9) })
    for (const y of lain) y.a.main('menunggu'); papanTeks(`Puting beliung membawa ${q.nama}`); pindahkan([x]); const a = q.pos.clone(), m = x.dari - x.ke; await jalankan(0.12, k => q.pampat(k)); q.pampat(0)
    const terbang = max(1.5, min(2.6, a.distanceTo(ke) / 2.4)); let akhir = V(0, 0, 0)
    await jalankan(terbang, k => { const e = lembut(k), r = 0.95 * lembut(min(1, k * 2.5)), s = k * terbang * 8.5; g.position.lerpVectors(a, ke, e); q.pos.set(g.position.x + r * cos(s), (0.95 * S / 1.3) * lembut(min(1, k * 1.6)) + 0.08 * sin(s), g.position.z + r * sin(s)); q.guling.quaternion.setFromAxisAngle(V(0.3, 0.8, 0.5).normalize(), -s * 1.3); akhir = q.pos.clone() })
    fokus(q, 2.2); papanTeks(`${q.nama} mundur ${m} petak`); jalankan(0.7, k => { g.scale.set(max(0.001, S * (1 - lembut(k))), S * (1 + 0.35 * k) * max(0.001, 1 - k ** 4), max(0.001, S * (1 - lembut(k)))) }).then(() => { tiup(); g.removeFromParent(); diamkan('beliung') })
    await lompat(q, ke, 0.6, { h: 0.25, guling: 1, sumbu: sumbu(akhir, ke) }); await datang(q); await Promise.all([terang(), tunggu(0.9)])
  }

  // ---------- pandemi: kuman keluar dari kotak, mengitari semua pemain, lalu yang tertular tertidur ----------
  async function pandemi(kena, p) {
    const terang = suasana('#3F6B1E', 0.2), H = hadir(), K0 = 0.34 * BB, korban = kena.map(i => pemain[i]), pusat = p.kepalaDi(0.3), G = Array.from({ length: max(6, H.length + 2) }, (_, i) => { const g = virus(i % 2).clone(); g.scale.setScalar(0.001); g.position.copy(pusat); efek.add(g); return { g, f: acak(i, 9) * 6, s: K0 * (i % 2 ? 0.75 : 1) } })
    const atas = (q, i, t) => q.kepalaDi(0.35).add(V(0.42 * cos(t * 3.2 + i * 2.1), 0.1 * sin(t * 4 + i), 0.42 * sin(t * 3.2 + i * 2.1))); let dari = G.map(() => pusat.clone()), tuju = G.map((_, i) => H[i % H.length]), k0 = 0, jam = 0
    const kitar = selalu((_, t) => { jam = t; G.forEach(({ g, f, s }, i) => { if (g.userData.lepas) return; const b = tuju[i] ? atas(tuju[i], i, t) : dari[i], e = lembut(k0); g.position.lerpVectors(dari[i], b, e); g.position.y += 0.7 * sin(e * PI); g.rotation.set(0.25 * sin(t * 3 + f), -0.55 + 0.5 * sin(t * 2 + f), 0.3 * sin(t * 2.6 + f)); g.scale.setScalar(max(0.001, s * min(1, t * 2.5) * (1 + 0.07 * sin(t * 7 + f)))) }) })
    papanTeks('Pandemi', 'Siapa yang tertular?'); bunyi('pandemi'); bingkai(H.map(di), 1.9); for (const q of H) q.a.main('takut')
    for (let r = 0; r < 2; r++) { await jalankan(0.75, k => { k0 = k }); await tunggu(0.35); dari = G.map(({ g }) => g.position.clone()); k0 = 0; tuju = G.map((_, i) => r ? korban[i % korban.length] : H[(i + 1) % H.length]) }
    await jalankan(0.6, k => { k0 = k }); await tunggu(0.25)
    for (const q of H) if (!korban.includes(q)) q.a.main('menunggu'); papanTeks(`${korban.map(q => q.nama).join(' dan ')} tertular`)
    await Promise.all(G.map(async ({ g, s }, i) => { const q = korban[i % korban.length], a = g.position.clone(), b = q.kepalaDi(-0.15); g.userData.lepas = true; await tunggu(0.07 * i); await jalankan(0.28, k => { g.position.lerpVectors(a, b, k * k); g.scale.setScalar(s * (1 - 0.7 * k * k)) }); g.removeFromParent(); bunyi('letup'); kepul(b, 0.3, '#A7D65F', 5) })); kitar()
    for (const q of korban) { if (q.bangun) { fokus(q, 2.6); papanTeks(`${q.nama} tetap tertidur`, 'Kehilangan 2 giliran'); await tunggu(1.2); continue } fokus(q, 2.6); await tidurkan(q, bantalBaru(), false, 2); await tunggu(1.3) }
    await terang()
  }

  return {
    async putar(k) { const p = pemain[k.p]; await { longsor: () => longsor(k.kena), gempa: () => gempa(k.kena, p), beliung: () => beliung(k.kena, p), pandemi: () => pandemi(k.tidur, p) }[k.kartu](); papanTeks(''); await petakSatu() },
    bingkai,
    /** Untuk disusun shadernya sebelum permainan mulai. */
    contoh: () => [...[0, 1, 2, 3].map(batuan), virus(0), virus(1), angin(), new THREE.Mesh(bola, bahanTanah), new THREE.InstancedMesh(bola, bahanTanah, 1), new THREE.Mesh(bola, bahanRetak), new THREE.Mesh(bola, vinyl('#5FAE4B'))],
  }
}
