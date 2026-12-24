// Bahan dan bentuk dasar, juga dadu. Terpisah dari kartu.js supaya HP hanya memuat yang dibutuhkan dadu.
import * as THREE from 'three'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const PI = Math.PI
const vinyl = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.55, ...o })
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
function roundedProfile(r, h, b, n = 6) {
  const pts = [[0, 0], [r - b, 0]]
  for (let i = 1; i <= n; i++) { const a = -PI / 2 + i / n * PI / 2; pts.push([r - b + b * Math.cos(a), b + b * Math.sin(a)]) }
  for (let i = 1; i <= n; i++) { const a = i / n * PI / 2; pts.push([r - b + b * Math.cos(a), h - b + b * Math.sin(a)]) }
  pts.push([0, h])
  return pts
}

// alat bentuk: setiap fungsi menaruh mesh di grup induk
function K(parent) {
  const put = (geo, col, pos = [0, 0, 0], o = {}) => {
    const m = new THREE.Mesh(geo, col instanceof THREE.Material ? col : vinyl(col, o.mat))
    m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); if (o.scl) m.scale.set(...o.scl)
    m.castShadow = m.receiveShadow = true; parent.add(m); return m
  }
  const lathe = (pts, pos, col, o = {}) => put(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(pts.length * 10).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), 72), col, pos, o)
  const k = {
    put, lathe,
    sph: (r, pos, col, scl, o = {}) => put(new THREE.SphereGeometry(r, 48, 32), col, pos, { scl, ...o }),
    box: (w, h, d, pos, col, rad = 0.03, o = {}) => put(new RoundedBoxGeometry(w, h, d, 5, Math.min(rad, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), col, pos, o),
    disc: (r, h, pos, col, b = 0.03, o = {}) => put(new THREE.LatheGeometry(roundedProfile(r, h, b).map(([a, c]) => new THREE.Vector2(a, c)), 72), col, pos, o),
    ring: (R0, t, pos, col, rot = [PI / 2, 0, 0], arc = 2 * PI) => put(new THREE.TorusGeometry(R0, t, 16, 64, arc), col, pos, { rot }),
    cap: (a, b, r, col, o = {}) => {
      const A = V(...a), B = V(...b), d = B.clone().sub(A)
      const m = put(new THREE.CapsuleGeometry(r, d.length(), 8, 24), col, A.clone().add(B).multiplyScalar(0.5).toArray(), o)
      m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m
    },
    // tabung meruncing sepanjang kurva halus; kedua ujung ditutup bola
    taper: (pts, r0, r1, col, o = {}) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), SEG = 64, RS = 24
      const geo = new THREE.TubeGeometry(curve, SEG, 1, RS, false), pos = geo.attributes.position, v = V(0, 0, 0)
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG, c = curve.getPointAt(t), r = r0 + (r1 - r0) * (o.ease ? o.ease(t) : t)
        for (let j = 0; j <= RS; j++) { const n = i * (RS + 1) + j; v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(r).add(c); pos.setXYZ(n, v.x, v.y, v.z) }
      }
      geo.computeVertexNormals()
      const m = put(geo, col, [0, 0, 0], o)
      k.sph(r0, pts[0], m.material); k.sph(r1, pts.at(-1), m.material)
      return { m, curve }
    },
    cone: (r, h, pos, dir, col) => { const m = put(new THREE.ConeGeometry(r, h, 32), col, pos); m.quaternion.setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()); return m },
  }
  return k
}

// ---------- dadu: mata 1 dan 4 merah seperti dadu yang dijual di warung ----------
function die(parent, s, pos, rot) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g)
  const k = K(g); k.box(s, s, s, [0, 0, 0], '#FFFFFF', s * 0.2, { mat: { clearcoat: 0.8, clearcoatRoughness: 0.15 } })
  const d = s * 0.26, L = {
    1: [[0, 0]], 2: [[-d, -d], [d, d]], 3: [[-d, -d], [0, 0], [d, d]], 4: [[-d, -d], [d, -d], [-d, d], [d, d]],
    5: [[-d, -d], [d, -d], [0, 0], [-d, d], [d, d]], 6: [[-d, -d], [-d, 0], [-d, d], [d, -d], [d, 0], [d, d]],
  }
  const faces = [[1, V(0, 1, 0)], [6, V(0, -1, 0)], [3, V(1, 0, 0)], [4, V(-1, 0, 0)], [2, V(0, 0, 1)], [5, V(0, 0, -1)]]
  for (const [n, nor] of faces) {
    const red = n === 1 || n === 4, r = s * (n === 1 ? 0.13 : 0.085)
    const u = Math.abs(nor.y) > 0.5 ? V(1, 0, 0) : V(0, 1, 0), w = nor.clone().cross(u)
    for (const [a, b] of L[n]) {
      const p = nor.clone().multiplyScalar(s / 2).addScaledVector(u, a).addScaledVector(w, b)
      const m = k.sph(r, p.toArray(), red ? '#D9302C' : '#2A211B', [1, 1, 1], { mat: { clearcoat: 0.6 } })
      m.scale.set(...[nor.x, nor.y, nor.z].map(c => Math.abs(c) > 0.5 ? 0.14 : 1)); m.userData.tanpaGaris = true
    }
  }
  return g
}

export { V, PI, K, vinyl, canvasTex, roundedProfile, die }

// ---------- portal Tukar Tempat dan Teleport: pusaran di lantai, bibir berombak ----------
export const portal = (terang, tua, gelap) => g => {
  const k = K(g), R = 0.62, tx = canvasTex(1024, 1024, (c, w, h) => {
    const m = w / 2, r = c.createRadialGradient(m, m, 0, m, m, m); r.addColorStop(0, '#120B1E'); r.addColorStop(0.35, gelap); r.addColorStop(0.8, tua); r.addColorStop(1, terang); c.fillStyle = r; c.fillRect(0, 0, w, h)
    c.lineCap = 'round'; for (let n = 0; n < 5; n++) { c.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, a = n * 2 * PI / 5 + t * 4.2, q = m * (0.1 + 0.86 * t); c.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q) } c.strokeStyle = n % 2 ? 'rgba(255,255,255,.5)' : terang; c.lineWidth = n % 2 ? 14 : 34; c.stroke() }
  })
  k.put(new THREE.CircleGeometry(R, 96), new THREE.MeshBasicMaterial({ map: tx }), [0, 0.012, 0], { rot: [-PI / 2, 0, 0] }).castShadow = false
  const bibir = Array.from({ length: 120 }, (_, i) => { const a = i / 120 * 2 * PI, q = R + 0.014 * Math.sin(a * 12); return V(Math.cos(a) * q, 0.045 + 0.012 * Math.sin(a * 12 + 1), Math.sin(a) * q) })
  k.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bibir, true), 360, 0.044, 16, true), terang, [0, 0, 0], { mat: { clearcoat: 1, roughness: 0.2 } })
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = R * (0.72 + 0.3 * ((i * 0.37) % 1)); k.sph(0.018 + 0.012 * (i % 3), [Math.cos(a) * q, 0.14 + 0.05 * (i % 4), Math.sin(a) * q], i % 3 ? terang : '#FFFFFF', [1, 1, 1], { mat: { clearcoat: 1 } }) }
}
