// Finishing kartun untuk semua model 3D: garis tepi tinta dan bayangan warna yang dipanggang.
// Semuanya berupa geometri, warna titik, dan tekstur biasa (tanpa shader khusus), jadi tampil sama
// di game, di PNG, dan di GLB. Matikan dengan ?polos=1 untuk membandingkan dengan versi sebelumnya.
import * as THREE from 'three'

export const TINTA = '#2E1F16'
export const POLOS = new URLSearchParams(globalThis.location?.search || '').has('polos')
const bahanTinta = new THREE.MeshBasicMaterial({ color: TINTA, name: 'garis-tepi' })

// ---------- cangkang: titik yang berimpit disatukan supaya garis tidak putus di sudut ----------
const CANGKANG = new WeakMap()
function cangkang(geo) {
  if (CANGKANG.has(geo)) return CANGKANG.get(geo)
  const p = geo.attributes.position, src = geo.index, n = src ? src.count : p.count
  geo.computeBoundingBox()
  const size = geo.boundingBox.getSize(new THREE.Vector3()), q = 1e5 / Math.max(size.x, size.y, size.z, 1e-9)
  const peta = new Map(), ke = new Uint32Array(p.count), pos = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * q) + ',' + Math.round(y * q) + ',' + Math.round(z * q)
    let j = peta.get(k); if (j === undefined) { j = pos.length / 3; peta.set(k, j); pos.push(x, y, z) }
    ke[i] = j
  }
  const nor = new Float32Array(pos.length), idx = []
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3(), bc = new THREE.Vector3(), f = new THREE.Vector3()
  for (let t = 0; t + 2 < n; t += 3) {
    const [i, j, k] = [0, 1, 2].map(o => ke[src ? src.getX(t + o) : t + o])
    if (i === j || j === k || i === k) continue
    a.fromArray(pos, i * 3); b.fromArray(pos, j * 3); c.fromArray(pos, k * 3)
    ab.subVectors(b, a); ac.subVectors(c, a); bc.subVectors(c, b); f.crossVectors(ab, ac)
    if (f.lengthSq() < 1e-24) continue
    f.normalize(); idx.push(i, j, k)
    // bobot sudut: normal rata di sudut tidak condong ke sisi yang segitiganya lebih banyak
    const wa = ab.angleTo(ac), wb = Math.PI - ab.angleTo(bc), wc = Math.max(0, Math.PI - wa - wb)
    for (const [v, w] of [[i, wa], [j, wb], [k, wc]]) { nor[v * 3] += f.x * w; nor[v * 3 + 1] += f.y * w; nor[v * 3 + 2] += f.z * w }
  }
  const out = { pos: new Float32Array(pos), nor, idx }
  CANGKANG.set(geo, out); return out
}

const bisaDigaris = o => o.isMesh && !o.isInstancedMesh && !o.userData.garis && !o.userData.tanpaGaris &&
  !o.material.isMeshBasicMaterial && !o.material.isShadowMaterial && !o.material.transparent && o.material.side === THREE.FrontSide
const ukuran = (o, m) => {   // ukuran benda di ruang tujuan, terurut dari kecil ke besar
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
  const s = o.geometry.boundingBox.getSize(new THREE.Vector3()), k = new THREE.Vector3().setFromMatrixScale(m)
  return [s.x * k.x, s.y * k.y, s.z * k.z].sort((a, b) => a - b)
}

// lantai: garis tidak turun di bawah tanah, supaya tetap menempel di kaki benda.
// Satu mesh garis tepi untuk sekumpulan mesh. Bagian yang terlalu kecil (pupil, kilau mata) tidak diberi garis.
export function garisTepi(meshes, induk, tebal, { tag, kecil = 5, lantai = -Infinity } = {}) {
  if (POLOS) return null
  induk.updateWorldMatrix(true, false)
  const inv = induk.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3()
  const pos = [], idx = []
  for (const o of meshes) {
    if (!bisaDigaris(o)) continue
    o.updateWorldMatrix(true, false); M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M)
    const [tipis, tengah] = ukuran(o, M)
    if (tengah < tebal * kecil || tipis < tebal * 0.5) continue
    const c = cangkang(o.geometry), mulai = pos.length / 3, t = Math.min(tebal, tengah * 0.12, o.userData.garisMaks ?? o.geometry.userData.tebal ?? Infinity), balik = M.determinant() < 0
    for (let i = 0; i < c.pos.length; i += 3) {
      n.fromArray(c.nor, i).applyMatrix3(N); if (n.lengthSq() > 1e-12) n.normalize()
      v.fromArray(c.pos, i).applyMatrix4(M).addScaledVector(n, t); pos.push(v.x, Math.max(v.y, lantai), v.z)
    }
    for (let i = 0; i < c.idx.length; i += 3) {
      const [a, b, d] = [c.idx[i] + mulai, c.idx[i + 1] + mulai, c.idx[i + 2] + mulai]
      if (balik) idx.push(a, b, d); else idx.push(a, d, b)   // arah dibalik: hanya sisi dalam yang tergambar
    }
  }
  if (!idx.length) return null
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const m = new THREE.Mesh(g, bahanTinta); m.name = 'garis-tepi'; m.userData.garis = true; if (tag) m.userData.tag = tag
  induk.add(m); return m
}

// Garis tepi untuk InstancedMesh: bentuk yang sama, tiap salinan diperbesar setebal garis di setiap sumbu.
export function garisInstance(im, tebal, minimum = 0.16) {
  if (POLOS || !im.count) return null
  const geo = im.geometry; geo.computeBoundingBox()
  const c = geo.boundingBox.getCenter(new THREE.Vector3()), h = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), s2 = new THREE.Vector3(), list = []
  // bentuk gabungan (pohon): cangkang digeser menurut normal, karena diperbesar dari tengah akan meleset
  if (geo.userData.tebal) {
    const ck = cangkang(geo), pos = ck.pos.slice(), n = new THREE.Vector3(), g = new THREE.BufferGeometry(), idx = ck.idx.slice()
    for (let i = 0; i < pos.length; i += 3) { n.fromArray(ck.nor, i).normalize(); for (let o = 0; o < 3; o++) pos[i + o] += n.getComponent(o) * geo.userData.tebal }
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx)
    const o = new THREE.InstancedMesh(g, bahanTinta, im.count); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); o.setMatrixAt(i, m) }
    o.name = 'garis-tepi'; o.userData.garis = true; o.userData.tag = im.userData.tag; o.frustumCulled = false; im.parent.add(o); return o
  }
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, m); m.decompose(p, q, s)
    const d = [s.x * h.x, s.y * h.y, s.z * h.z].map(x => 2 * Math.abs(x)).sort((a, b) => a - b)
    if (d[1] < minimum || d[0] < tebal) continue
    s2.set(s.x + tebal / h.x, s.y + tebal / h.y, s.z + tebal / h.z)
    p.add(c.clone().multiply(s).sub(c.clone().multiply(s2)).applyQuaternion(q))
    list.push(new THREE.Matrix4().compose(p, q, s2))
  }
  if (!list.length) return null
  const ck = cangkang(geo), g = new THREE.BufferGeometry(), idx = ck.idx.slice()
  for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
  g.setAttribute('position', new THREE.BufferAttribute(ck.pos, 3)); g.setIndex(idx)
  const o = new THREE.InstancedMesh(g, bahanTinta, list.length); list.forEach((x, i) => o.setMatrixAt(i, x))
  o.name = 'garis-tepi'; o.userData.garis = true; o.userData.tag = im.userData.tag; o.frustumCulled = false
  im.parent.add(o); return o
}

// ---------- bayangan kartun: sisi yang menghadap ke bawah dan kaki benda lebih gelap keunguan ----------
const TEDUH = new THREE.Color(0.66, 0.56, 0.72), BAHAN = new WeakMap()
const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export function teduh(meshes, induk) {
  if (POLOS) return
  induk.updateWorldMatrix(true, false)
  const inv = induk.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3()
  const list = meshes.filter(o => o.isMesh && !o.isInstancedMesh && !o.userData.garis && !o.material.isMeshBasicMaterial && !o.material.isShadowMaterial && !o.material.transparent)
  const box = new THREE.Box3()
  for (const o of list) { o.updateWorldMatrix(true, false); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))) }
  const tinggi = Math.max(1e-6, box.max.y - box.min.y)
  for (const o of list) {
    M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M)
    const g = o.geometry.clone(), p = g.attributes.position, nn = g.attributes.normal, asli = g.userData.warna && g.attributes.color, duaSisi = o.material.side === THREE.DoubleSide, col = new Uint8Array(p.count * 4)
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(nn, i).applyMatrix3(N).normalize(); v.fromBufferAttribute(p, i).applyMatrix4(M)
      const terang = halus(-0.7, -0.05, duaSisi ? Math.abs(n.y) : n.y), kaki = 0.92 + 0.08 * halus(0, 0.45, (v.y - box.min.y) / tinggi)
      const w = [TEDUH.r, TEDUH.g, TEDUH.b].map(x => (x + (1 - x) * terang) * kaki)
      if (asli) { w[0] *= asli.getX(i); w[1] *= asli.getY(i); w[2] *= asli.getZ(i) }   // warna titik milik bentuk dikalikan
      col.set([w[0] * 255, w[1] * 255, w[2] * 255, 255], i * 4)
    }
    if (asli) g.userData = { tebal: g.userData.tebal }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); o.geometry = g
    let b = BAHAN.get(o.material); if (!b) { b = o.material.clone(); b.vertexColors = true; BAHAN.set(o.material, b) }
    o.material = b
  }
}

// finishing lengkap untuk satu benda utuh; tebal garis mengikuti ukuran benda
export function kartunkan(root, { tebal = null, tag } = {}) {
  if (POLOS) return root
  root.updateMatrixWorld(true)
  const list = []; root.traverse(o => { if (o.isMesh) list.push(o) })
  const box = new THREE.Box3().setFromObject(root).applyMatrix4(root.matrixWorld.clone().invert())
  if (tebal == null) tebal = box.getBoundingSphere(new THREE.Sphere()).radius * 0.014
  teduh(list, root); garisTepi(list, root, tebal, { tag, lantai: box.min.y + tebal * 0.15 })
  return root
}

// Karakter bersendi: tiap bagian mendapat garis tepi sendiri supaya garisnya ikut bergerak.
export function kartunkanRangka(root, tebal) {
  if (POLOS) return root
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root).applyMatrix4(root.matrixWorld.clone().invert()); tebal ??= box.getBoundingSphere(new THREE.Sphere()).radius * 0.014
  const semua = []; root.traverse(o => { if (o.isMesh) semua.push(o) }); teduh(semua, root)
  for (const [n, g] of Object.entries(root.userData.bagian)) garisTepi(g.children.filter(o => o.isMesh), g, tebal, { lantai: n === 'badan' ? box.min.y + tebal * 0.15 : -Infinity })
  return root
}

// ---------- tekstur yang dipanggang ----------
const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function tekstur(c, wrapT) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrapT) t.wrapT = THREE.RepeatWrapping
  return t
}
// Kulit ular: motif badan, warna kepala dan perut, sisik, dan garis perut digambar ke satu tekstur sepanjang badan.
export function kulitUlar(geo, pola, atas, perut) {
  const uv = geo.attributes.uv, pl = geo.attributes.aPlain
  let u0 = Infinity, u1 = -Infinity; for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)) }
  const polosDi = []; for (let i = 0; i < uv.count; i++) if (uv.getY(i) === 0) polosDi.push([uv.getX(i), pl.getX(i)])
  polosDi.sort((a, b) => a[0] - b[0])
  const W = Math.min(4096, Math.round((u1 - u0) * 160)), H = 256, c = kanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }), px = W / (u1 - u0)
  for (let k = Math.floor(u0); k < u1; k++) g.drawImage(pola.image, (k - u0) * px, 0, px + 0.5, H)
  const im = g.getImageData(0, 0, W, H), d = im.data, A = new THREE.Color(atas), B = new THREE.Color(perut)
  const rgb = x => { const h = x.getHex(); return [h >> 16 & 255, h >> 8 & 255, h & 255] }, a = rgb(A), b = rgb(B), fr = x => x - Math.floor(x)
  for (let x = 0, k = 0; x < W; x++) {
    const u = u0 + (x + 0.5) / px; while (k < polosDi.length - 2 && polosDi[k + 1][0] < u) k++
    const [p0, p1] = [polosDi[k], polosDi[k + 1]], f = Math.min(1, Math.max(0, (u - p0[0]) / Math.max(1e-9, p1[0] - p0[0]))), polos = p0[1] + (p1[1] - p0[1]) * f
    for (let y = 0; y < H; y++) {
      const v = 1 - (y + 0.5) / H, jauh = Math.abs(v - 0.5), bl = halus(0.15, 0.25, jauh), i = (y * W + x) * 4
      const sy = v * 22, sx = u * 8.5 + 0.5 * (Math.floor(sy) % 2), tepi = halus(0.28, 0.5, Math.hypot(fr(sx) - 0.5, (fr(sy) - 0.5) * 1.2))
      const punggung = 1 - halus(0.33, 0.39, jauh), lempeng = halus(0.4, 0.48, Math.abs(fr(u * 5) - 0.5)) * (1 - punggung)
      const s = 1 - (0.1 * tepi * punggung + 0.16 * lempeng) * (1 - 0.7 * polos)
      for (let o = 0; o < 3; o++) { const kepala = a[o] + (b[o] - a[o]) * bl; d[i + o] = (d[i + o] + (kepala - d[i + o]) * polos) * s }
    }
  }
  g.putImageData(im, 0, 0)
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) - u0) / (u1 - u0))
  geo.deleteAttribute('aPlain'); geo.deleteAttribute('aV')
  return tekstur(c)
}
// Satu ruas bambu: buku gelap di tengah dengan bibir terang; diulang sepanjang batang.
export function ruasBambu(dasar = '#E9C463') {
  const c = kanvas(8, 256), g = c.getContext('2d'); g.fillStyle = dasar; g.fillRect(0, 0, 8, 256)
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,240,180,.35)'); gr.addColorStop(0.44, 'rgba(255,240,180,0)'); gr.addColorStop(0.56, 'rgba(160,100,20,.22)'); gr.addColorStop(1, 'rgba(160,100,20,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256)
  g.fillStyle = '#F8DF92'; g.fillRect(0, 106, 8, 44); g.fillStyle = '#8F6420'; g.fillRect(0, 119, 8, 18)
  return tekstur(c, true)
}
export function uvBatang(geo, langkah) {   // v = jarak sepanjang batang dalam satuan ruas
  const p = geo.attributes.position, uv = geo.attributes.uv; geo.computeBoundingBox()
  for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - geo.boundingBox.min.y) / langkah)
}

// lingkungan pantulan yang sama dengan papan: langit biru muda di atas, tanah hangat di bawah
export function lingkungan(renderer) {
  const env = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 24), col = [], p = g.attributes.position
  const top = new THREE.Color('#BFE2FF'), mid = new THREE.Color('#FFFFFF'), bot = new THREE.Color('#D8C6A4')
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, c = y > 0 ? mid.clone().lerp(top, Math.min(1, y * 1.4)) : mid.clone().lerp(bot, Math.min(1, -y * 2)); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  return new THREE.PMREMGenerator(renderer).fromScene(env, 0.04).texture
}
