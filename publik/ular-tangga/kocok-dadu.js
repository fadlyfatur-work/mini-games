// Kocok dadu di layar HP: dadu memantul di dalam nampan selama dikocok, lalu dilempar dan berhenti pada angka yang ditentukan.
// Angka berasal dari luar (server), jadi animasi hanya mengarahkan dadu ke sisi yang benar. Semua waktu lewat maju(dt).
import * as THREE from 'three'
import { die } from './alat-bentuk.js'
import { kartunkan } from './finishing.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), S = 1
const MUKA = { 1: V(0, 1, 0), 6: V(0, -1, 0), 3: V(1, 0, 0), 4: V(-1, 0, 0), 2: V(0, 0, 1), 5: V(0, 0, -1) }
const LAMA = 1.15   // detik dari dilepas sampai dadu diam

export class Kocok {
  // kena(kuat): dipanggil saat dadu menabrak dinding atau lantai, misalnya untuk menggetarkan HP
  constructor(kanvas, jumlah = 1, { kena = () => {}, biji = Math.random() * 1e9 } = {}) {
    this.kena = kena; this.n = Math.floor(biji) || 1; this.fase = 'diam'; this.t = 0
    this.r = new THREE.WebGLRenderer({ canvas: kanvas, alpha: true, antialias: true }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40)
    this.scene.add(new THREE.HemisphereLight('#FFFFFF', '#D8C6A8', 2.1)); const l = new THREE.DirectionalLight('#FFFFFF', 2.2); l.position.set(-2.5, 7, 2.5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); l.shadow.radius = 5; this.scene.add(l)
    const lantai = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.22 })); lantai.rotation.x = -Math.PI / 2; lantai.receiveShadow = true; this.scene.add(lantai)
    this.dadu = Array.from({ length: jumlah }, (_, i) => { const g = new THREE.Group(); die(g, S, [0, 0, 0], [0, 0, 0]); kartunkan(g); this.scene.add(g); return { g, x0: (i - (jumlah - 1) / 2) * 1.5, p: V(), v: V(), w: V() } })
    this.ukur(); this.siap()
  }
  acak(a = 0, b = 1) { this.n = (this.n * 1664525 + 1013904223) % 4294967296; return a + (b - a) * this.n / 4294967296 }
  // nampan mengikuti ukuran kanvas: x dan z terjauh yang boleh dicapai titik tengah dadu
  ukur() {
    const c = this.r.domElement, w = c.clientWidth || 300, h = c.clientHeight || 300; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false)
    this.cam.aspect = w / h; const lebar = this.dadu.length > 1 ? 4.2 : 3.5, jarak = lebar / 2 / (Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect); this.cam.position.set(0, jarak * 0.94, jarak * 0.34); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix()
    this.X = lebar / 2 - 0.95; this.Z = Math.max(0.3, lebar / 2 / this.cam.aspect - 0.95)
  }
  siap() { this.fase = 'diam'; this.t = 0; for (const d of this.dadu) { d.p.set(d.x0, S / 2, 0); d.g.quaternion.setFromEuler(new THREE.Euler(0, 0.35 - d.x0 * 0.3, 0)) } this.gambar() }
  mulai() { if (this.fase === 'kocok') return; this.fase = 'kocok'; this.t = 0; for (const d of this.dadu) { d.v.set(this.acak(-1, 1) * 9, 4, this.acak(-1, 1) * 9); d.w.set(this.acak(-9, 9), this.acak(-9, 9), this.acak(-9, 9)) } }
  // angka: satu nilai per dadu. Janji selesai saat semua dadu diam
  lepas(angka) {
    this.fase = 'lempar'; this.t = 0
    this.dadu.forEach((d, i) => { const q = new THREE.Quaternion().setFromAxisAngle(UP, this.acak(-0.5, 0.5)).multiply(new THREE.Quaternion().setFromUnitVectors(MUKA[angka[i]], UP)); d.akhir = q; d.dari = d.p.clone(); d.ke = V(d.x0, S / 2, this.acak(-0.15, 0.15)); d.sumbu = V(this.acak(-1, 1), this.acak(-0.4, 0.4), this.acak(-1, 1)).normalize(); d.sudut0 = d.g.quaternion.clone(); d.tunda = i * 0.12; d.lantai = 0 })
    return new Promise(r => { this.beres = r })
  }
  maju(dt) {
    this.t += dt
    if (this.fase === 'diam') this.dadu.forEach((d, i) => { d.p.y = S / 2 + 0.07 * Math.abs(Math.sin(this.t * 2.4 + i)) })
    if (this.fase === 'kocok') {
      const kuat = Math.min(1, 0.55 + this.t)
      for (const d of this.dadu) {
        d.v.x += this.acak(-1, 1) * 120 * kuat * dt; d.v.z += this.acak(-1, 1) * 120 * kuat * dt; d.v.y -= 26 * dt; d.p.addScaledVector(d.v, dt)
        for (const [s, B] of [['x', this.X], ['z', this.Z]]) if (Math.abs(d.p[s]) > B) { d.p[s] = Math.sign(d.p[s]) * B; d.v[s] = -Math.sign(d.p[s]) * this.acak(7, 11) * kuat; d.w.set(this.acak(-15, 15), this.acak(-15, 15), this.acak(-15, 15)); this.kena(kuat) }
        if (d.p.y < S / 2) { d.p.y = S / 2; d.v.y = this.acak(3, 5.5) * kuat } if (d.p.y > 1.9) { d.p.y = 1.9; d.v.y = -2 }
        const w = d.w.length(); if (w) d.g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(d.w.clone().divideScalar(w), w * dt))
      }
      // dua dadu saling mendorong supaya tidak bertumpuk
      if (this.dadu.length > 1) { const [a, b] = this.dadu, s = a.p.clone().sub(b.p), j = s.length() || 0.01; if (j < 1.35) { s.multiplyScalar((1.35 - j) / 2 / j); a.p.add(s); b.p.sub(s); a.p.y = Math.max(S / 2, a.p.y); b.p.y = Math.max(S / 2, b.p.y); a.v.addScaledVector(s, 12); b.v.addScaledVector(s, -12) } }
    }
    if (this.fase === 'lempar') {
      let semua = true
      for (const d of this.dadu) {
        const k = Math.min(1, Math.max(0, (this.t - d.tunda) / LAMA)), e = 1 - (1 - k) ** 2; if (k < 1) semua = false
        // satu lambungan tinggi lalu dua pantulan yang mengecil
        const P = [[0, 0.52, 1.55], [0.52, 0.8, 0.45], [0.8, 1, 0.12]], i = k < 0.52 ? 0 : k < 0.8 ? 1 : 2, [a, b, h] = P[i], f = (k - a) / (b - a), dasar = S / 2 + (i ? 0 : (d.dari.y - S / 2) * (1 - f))
        if (i > d.lantai) { d.lantai = i; this.kena(i === 1 ? 1.6 : 0.7) }
        d.p.lerpVectors(d.dari, d.ke, e); d.p.y = dasar + h * 4 * f * (1 - f)
        d.g.quaternion.copy(d.akhir).premultiply(new THREE.Quaternion().setFromAxisAngle(d.sumbu, 13 * (1 - k) ** 1.6)); if (k < 0.12) d.g.quaternion.slerp(d.sudut0, 1 - k / 0.12)
      }
      if (semua) { this.fase = 'hasil'; this.t = 0; this.beres?.(); this.beres = null }
    }
    if (this.fase === 'hasil') for (const d of this.dadu) d.g.scale.setScalar(1 + 0.12 * Math.sin(Math.min(1, this.t / 0.35) * Math.PI)); else for (const d of this.dadu) d.g.scale.setScalar(1)
    this.gambar()
  }
  gambar() { for (const d of this.dadu) d.g.position.copy(d.p); this.r.render(this.scene, this.cam) }
  buang() { this.r.dispose() }
}
