// Pose contoh dari puncak tiap gerakan khas karakter (lihat animasi.md). Satu pose = satu gambar diam.
// Koordinat memakai satuan karakter: +Y atas, +Z arah hadap, tangan kanan karakter di X negatif.
import * as THREE from 'three'
import { CHARS, buildChar } from './karakter.js'
import { charMat } from './kartu.js'
import { kartunkanRangka } from './finishing.js'
import { properti } from './properti.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z), E = r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), dua = (a, b) => new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize())

// alat pose untuk satu karakter; juga berguna untuk animasi karena semua gerakan lewat fungsi yang sama
export function alatPose(root) {
  const B = root.userData.bagian, S = root.userData.sendi, qA = {}
  const p = {
    B, wajah: n => root.userData.wajah(n),
    // geser, putar, dan besarkan satu bagian dari posisi diamnya
    gerak(n, { rot = [0, 0, 0], pos = [0, 0, 0], skala = 1 } = {}) { const g = B[n]; g.quaternion.copy(E(rot)); g.position.copy(g.userData.awal).add(V(...pos)); g.scale.setScalar(skala); if (n === 'badan') g.scale.set(...[skala].flat().length === 3 ? skala : [skala, skala, skala]) },
    // tangan menuju titik (koordinat badan). Barang di tangan tetap tegak seperti posisi diam, lalu diputar `barang`.
    raih(sisi, t, { barang = [0, 0, 0], siku = null, ikut = false } = {}) {
      const L = B['lengan' + sisi], T = B['tangan' + sisi], G = B['barang' + sisi], s = S['lengan' + sisi], h0 = S['barang' + sisi], a = V(...t).sub(s); let q
      if (!T) { L.quaternion.copy(dua(h0.clone().sub(s), a)); q = L.quaternion }
      else {
        const e0 = S['tangan' + sisi], l1 = e0.distanceTo(s), l2 = h0.distanceTo(e0), d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, a.length())), n = a.clone().normalize(), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
        const arah = V(...(siku || [sisi === 'Kanan' ? -1 : 1, -0.35, -0.1])); arah.addScaledVector(n, -arah.dot(n)).normalize()
        const e = n.clone().multiplyScalar(x).addScaledVector(arah, Math.sqrt(Math.max(0, l1 * l1 - x * x))), h = n.clone().multiplyScalar(d)
        L.quaternion.copy(dua(e0.clone().sub(s), e)); const iL = L.quaternion.clone().invert(); T.quaternion.copy(dua(h0.clone().sub(e0), h.clone().sub(e).applyQuaternion(iL))); q = L.quaternion.clone().multiply(T.quaternion)
      }
      if (ikut) G.quaternion.copy(E(barang)); else G.quaternion.copy(q.clone().invert().multiply(E(barang)))
    },
    // lepas barang dari tangan ke posisi di sekitar karakter (koordinat akar)
    lepas(n, pos, rot = [0, 0, 0]) { const g = B[n]; root.add(g); g.position.set(...pos); g.quaternion.copy(E(rot)); return g },
    sembunyi(n) { for (const o of B[n].children) if (!o.name || o.isMesh) o.visible = false },
    // benda tambahan, ditempel ke satu bagian atau ke akar
    benda(nama, pos = [0, 0, 0], rot = [0, 0, 0], skala = 1, induk = root) { const g = properti(nama); g.position.set(...pos); g.quaternion.copy(E(rot)); g.scale.setScalar(skala); (typeof induk === 'string' ? B[induk] : induk).add(g); return g },
  }
  return p
}
const getar = (p, x = 0.56, y = 0.75) => { p.benda('garis-getar', [-x, y, 0.12], [0, 0, 0.1], 1); p.benda('garis-getar', [x, y, 0.12], [0, Math.PI, -0.1], 1) }

// urutan sama dengan CHARS
export const POSE = [
  { // Pak RT
    menunggu(p) { p.wajah('lirik-kiri'); p.gerak('kepala', { rot: [0.06, 0.12, 0] }); p.raih('Kanan', [-0.14, 0.68, 0.55]); p.raih('Kiri', [0.05, 0.84, 0.54]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.1, 0], rot: [0, 0, 0.05] }); p.gerak('kepala', { rot: [-0.1, 0, 0.08] }); p.raih('Kanan', [-0.5, 1.22, 0.15], { barang: [0, 0, 0.15] }); p.raih('Kiri', [0.6, 0.95, 0.12]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.05, 0, 0] }); p.gerak('topi', { pos: [0, -0.115, 0.03], rot: [0.14, 0, 0.06], skala: 1.13 }); p.raih('Kanan', [-0.46, 0.47, 0.16], { barang: [0.5, 0, 0.5] }) },
    takut(p) { p.wajah('takut'); p.gerak('badan', { skala: [1, 0.95, 1] }); p.gerak('kepala', { rot: [0.1, 0, 0], pos: [0, -0.03, 0] }); p.raih('Kanan', [-0.07, 1.01, 0.46], { barang: [0.15, 0.2, -0.25] }); p.raih('Kiri', [0.15, 1.02, 0.45]); getar(p, 0.6) },
    khas(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.06, 0] }); p.gerak('kepala', { rot: [-0.25, 0, 0] }); p.raih('Kanan', [-0.42, 1.36, 0.12]); p.raih('Kiri', [0.42, 1.36, 0.12]); p.lepas('barangKanan', [-0.12, 1.98, 0.1], [0.2, 0.3, 0.7]); [[-0.72, 1.72, 0.1], [0.42, 2.02, 0.05], [0.74, 1.5, 0.15], [-0.5, 2.2, -0.05], [0.1, 2.36, 0], [-0.82, 1.12, 0.2], [0.8, 2.3, -0.1]].forEach((q, i) => p.benda('kertas-' + (1 + i % 2), q, [0.4 * Math.sin(i * 2), 0.5 * Math.cos(i * 3), i * 1.1])) },
  },
  { // Mang Cilok
    lirik(p) { p.wajah('lirik-kiri'); p.gerak('kepala', { rot: [0, 0.3, 0] }) },
    menunggu(p) { p.wajah('kunyah'); p.gerak('kepala', { rot: [0.05, 0.08, -0.05] }); p.raih('Kiri', [0.33, 1.03, 0.4]); p.benda('tusuk-cilok-digigit', [0, 0, 0.01], [0, 0, 1.02], 1, 'barangKiri') },
    senang(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.22, 0], rot: [0, 0, -0.06] }); p.raih('Kiri', [0.5, 1.22, 0.12]); p.benda('tusuk-cilok', [0, 0, 0.03], [0, 0, -0.2], 1.1, 'barangKiri'); p.raih('Kanan', [-0.52, 0.95, 0.2]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.26, 0.25, 0], pos: [0, -0.01, 0.02] }); p.gerak('badan', { rot: [0.05, 0, 0] }); p.raih('Kiri', [0.46, 0.6, 0.24]); p.benda('tusuk-cilok-sisa', [0, 0, 0.01], [0.3, 0, -1.2], 1, 'barangKiri'); p.benda('cilok-jatuh', [0.52, 0, 0.5]) },
    takut(p) { p.wajah('takut'); p.gerak('kepala', { rot: [0.08, 0, 0], pos: [0, -0.03, 0] }); p.raih('Kanan', [-0.1, 0.92, 0.47]); p.raih('Kiri', [0.1, 0.62, 0.55]); getar(p) },
    khas(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.34, 0] }); p.gerak('kepala', { rot: [-0.28, 0, 0] }); p.raih('Kanan', [-0.52, 1.02, 0.2]); p.raih('Kiri', [0.42, 1.34, 0.15]); p.benda('tusuk-cilok', [-0.34, 2.12, 0.1], [0, 0, 0.7], 1.1); p.benda('tusuk-cilok', [0.12, 2.3, 0.05], [0, 0, -0.25], 1.1); p.benda('tusuk-cilok', [0.56, 2.0, 0.12], [0, 0, -1.1], 1.1) },
  },
  { // Pace Papua
    menunggu(p) { p.wajah('nikmat'); p.gerak('kepala', { rot: [0.16, 0, 0.1] }); p.benda('not-tunggal', [-0.42, 1.74, 0.05], [0, 0, 0.12]); p.benda('kunci-g', [0.0, 1.98, 0.05], [0, 0, -0.08]); p.benda('not-ganda', [0.42, 1.76, 0.05], [0, 0, -0.1]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { rot: [0, 0, 0.1] }); p.gerak('kepala', { rot: [0, 0, -0.16] }); p.raih('Kanan', [-0.56, 1.0, 0.16], { siku: [-0.6, -1, 0] }); p.raih('Kiri', [0.54, 0.9, 0.2], { siku: [0.6, -1, 0] }) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.2, 0.14, 0] }); p.raih('Kiri', [0.1, 0.99, 0.37]); p.benda('hembusan-napas', [0.36, 1.14, 0.4], [0, -0.5, 0], 0.8) },
    takut(p) { p.wajah('takut'); p.gerak('badan', { rot: [-0.13, 0, 0], pos: [0, 0, -0.1] }); p.gerak('kepala', { rot: [0.1, 0, 0] }); p.raih('Kanan', [-0.15, 0.66, 0.47]); p.raih('Kiri', [0.17, 0.52, 0.52]); getar(p) },
    khas(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.24, 0] }); p.gerak('kepala', { rot: [-0.1, 0, 0.08] }); p.benda('tifa', [0.12, 0.62, 0.62], [0.28, 0.3, 0.12], 1, 'badan'); p.raih('Kiri', [0.27, 0.72, 0.52]); p.raih('Kanan', [-0.25, 1.1, 0.42]); p.benda('gelombang-bunyi', [0.5, 1.35, 0.6], [0, 0, 0.45], 1); p.benda('gelombang-bunyi', [-0.5, 1.35, 0.6], [0, Math.PI, 0.45], 1) },
  },
  { // Mbok Jamu
    menunggu(p) { p.wajah('lirik-kanan'); p.gerak('kepala', { rot: [0.14, -0.35, 0] }); p.raih('Kanan', [-0.47, 0.88, 0.27]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { rot: [0, 0, -0.07], pos: [0, 0.05, 0] }); p.gerak('bakul', { rot: [0, 0, 0.16], pos: [0, 0.05, 0] }); p.gerak('botol', { pos: [0, 0.05, 0], rot: [0, 0, -0.08] }); p.gerak('kepala', { rot: [0, 0, 0.12] }); p.benda('garis-getar', [-0.84, 0.75, 0.25], [0, 0, 0.2], 0.8) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.12, 0, 0] }); p.gerak('topi', { rot: [0.42, 0, 0], pos: [0, -0.02, 0.05] }) },
    takut(p) { p.wajah('takut'); p.sembunyi('barangKiri'); p.gerak('kepala', { rot: [0.08, 0, 0], pos: [0, -0.02, 0] }); p.raih('Kiri', [0.1, 0.62, 0.5]); p.benda('payung-terbuka', [0.1, 0.62, 0.52], [1.4, 0, 0], 1, 'badan') },
    khas(p) { p.wajah('senang'); p.sembunyi('botol'); p.gerak('badan', { pos: [0, 0.08, 0] }); p.raih('Kanan', [-0.56, 1.1, 0.12]); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * Math.PI + 0.25, x = Math.sin(a) * 1.05, z = Math.cos(a) * 1.05, y = 0.6 - 0.36 * Math.cos(a); p.benda('botol-jamu-' + (i + 1), [x, y, z], [0, 0, -0.18 * Math.sin(a)]); p.benda('percikan-jamu', [x + 0.03 * Math.sin(a), y + 0.17, z], [0, i, -0.18 * Math.sin(a)], 0.62) } },
  },
  { // Uni Padang
    menunggu(p) { p.wajah('lirik-kiri'); p.gerak('badan', { rot: [0, 0, 0.03] }); p.gerak('kepala', { rot: [0, 0.12, -0.04] }); p.raih('Kiri', [0.52, 0.68, 0.24]); p.benda('ujung-selendang', [0, 0, 0.02], [0.1, 0.4, 0.35], 1, 'barangKiri') },
    senang(p) { p.wajah('senang'); p.gerak('badan', { rot: [0, 0.35, 0], pos: [0, 0.08, 0] }); p.gerak('kepala', { rot: [0, -0.2, 0.07] }); p.raih('Kanan', [-0.055, 0.93, 0.44]); p.raih('Kiri', [0.065, 0.93, 0.44]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.12, 0, -0.08] }); p.raih('Kiri', [0.24, 1.13, 0.36]); p.benda('ujung-selendang', [0, 0.05, 0.05], [-0.1, 0.3, 0], 0.9, 'barangKiri') },
    takut(p) { p.wajah('takut'); p.gerak('topi', { rot: [0, 0, 0.2], pos: [-0.02, 0.01, 0] }); p.raih('Kanan', [-0.42, 1.33, 0.14]); p.raih('Kiri', [0.42, 1.38, 0.14]); getar(p) },
    khas(p) { p.wajah('nikmat'); p.gerak('badan', { rot: [0, -0.4, 0], pos: [0, 0.04, 0] }); p.gerak('kepala', { rot: [0, 0.2, -0.05] }); p.raih('Kanan', [-0.6, 1.08, 0.16]); p.raih('Kiri', [0.6, 1.18, 0.16]); for (const s of ['Kanan', 'Kiri']) p.benda('piring-tari', [0, 0.07, 0], [0.42, 0, s === 'Kanan' ? 0.12 : -0.12], 1.1, 'barang' + s) },
  },
  { // Bang Ojek
    menunggu(p) { p.wajah('lirik-kanan'); p.gerak('kepala', { rot: [0.14, -0.4, 0] }); p.raih('Kanan', [-0.4, 0.75, 0.24]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.06, 0] }); p.gerak('kepala', { rot: [0.14, 0, 0.05] }); p.raih('Kanan', [-0.46, 1.02, 0.1]); p.raih('Kiri', [0.5, 0.92, 0.1]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.14, 0, 0] }); p.gerak('pet', { rot: [0.62, 0, 0], skala: 1.04 }) },
    takut(p) { p.wajah('takut'); p.B.visor.visible = true; p.gerak('badan', { rot: [0, 0, 0.03] }); p.gerak('kepala', { pos: [0, -0.03, 0], rot: [0.05, 0, -0.05] }); p.raih('Kanan', [-0.3, 0.75, 0.3]); p.raih('Kiri', [0.3, 0.75, 0.3]); getar(p, 0.55, 0.95); getar(p, 0.6, 0.45) },
    khas(p, root) {
      const m = new THREE.Group(); m.rotation.y = -Math.PI / 2; root.add(m); const a = 0.5, r = 0.3375, mo = p.benda('motor-ojek', [0, 0, 0], [0, 0, 0], 1, m); mo.position.set(0.75, -r, 0); const w = new THREE.Group(); w.position.set(-0.75, r, 0); w.rotation.z = a; w.add(mo); m.add(w)   // berputar di poros roda belakang
      const t = new THREE.Group(); w.add(t); t.position.set(0.5, 0.52, 0); t.rotation.y = Math.PI / 2; t.add(p.B.badan); p.B.badan.position.set(0, 0, 0); p.B.badan.quaternion.copy(E([0.12, 0, 0]))
      p.wajah('senang'); p.raih('Kanan', [-0.33, 0.68, 0.4]); p.raih('Kiri', [0.33, 0.68, 0.4]); p.sembunyi('barangKanan'); p.gerak('kepala', { rot: [0.1, 0, 0] })
    },
  },
  { // Gek Penari
    menunggu(p) { p.wajah('lirik-kiri'); p.gerak('kepala', { rot: [0, 0.14, 0.05] }); p.raih('Kanan', [-0.36, 0.93, 0.33]); p.raih('Kiri', [0.42, 0.62, 0.2]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { rot: [0, 0, 0.1], pos: [0, 0.05, 0] }); p.gerak('kepala', { rot: [0, 0, -0.12] }); p.raih('Kanan', [-0.5, 1.12, 0.16]); p.gerak('barangKanan', { skala: 1.3 }); p.raih('Kanan', [-0.5, 1.12, 0.16]); p.raih('Kiri', [0.62, 1.0, 0.12]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.16, 0, 0] }); p.raih('Kanan', [-0.06, 0.93, 0.44], { barang: [0.12, 0, -0.55] }); p.raih('Kiri', [0.42, 0.55, 0.16]) },
    takut(p) { p.wajah('takut'); p.sembunyi('barangKanan'); p.gerak('badan', { rot: [-0.08, 0, 0] }); p.gerak('kepala', { rot: [0.1, 0.75, 0.08] }); p.raih('Kanan', [-0.3, 0.88, 0.5]); p.benda('kipas-tertutup', [0, 0, 0.02], [0.75, 0, 0], 1.05, 'barangKanan'); p.raih('Kiri', [0.36, 1.12, 0.32]); p.benda('garis-getar', [-0.5, 1.1, 0.75], [0, 0.6, 0.3], 0.8) },
    khas(p) { p.wajah('nikmat'); p.gerak('badan', { rot: [0, 0.5, 0.04], pos: [0, 0.06, 0] }); p.gerak('kepala', { rot: [0, -0.3, -0.08] }); p.raih('Kanan', [-0.62, 1.05, 0.14]); p.raih('Kiri', [0.56, 1.18, 0.05]); p.benda('selendang-melingkar', [0, 0.45, 0], [0.06, 2.4, 0.05], 1.05) },
  },
  { // Bu Klotok
    menunggu(p) { p.wajah('lirik-kiri'); p.gerak('badan', { rot: [0.03, 0, 0.06] }); p.gerak('kepala', { rot: [0.04, 0.1, 0.1] }); p.raih('Kanan', [-0.3, 0.7, 0.5]); p.raih('Kiri', [-0.06, 0.9, 0.5]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.1, 0] }); p.gerak('kepala', { rot: [0, 0, 0.06] }); p.raih('Kanan', [-0.66, 1.0, 0.2]); p.raih('Kiri', [0.6, 0.95, 0.15]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.14, 0, 0] }); p.gerak('topi', { rot: [0.5, 0, 0], pos: [0, 0.01, 0.06] }); p.raih('Kanan', [-0.55, 0.55, 0.2], { barang: [0, 0, 0.55] }) },
    takut(p) { p.wajah('takut'); p.gerak('badan', { skala: [1.04, 0.8, 1.04] }); p.gerak('kepala', { rot: [0.1, 0, 0], pos: [0, -0.05, 0.02] }); p.gerak('topi', { rot: [0.3, 0, 0], pos: [0, -0.03, 0.03], skala: 1.06 }); p.raih('Kanan', [-0.46, 1.16, 0.2]); p.raih('Kiri', [0.46, 1.16, 0.2]); p.lepas('barangKanan', [-0.78, 0.09, 0.62], [0, 0.5, Math.PI / 2]); getar(p, 0.72, 0.5) },
    khas(p) { p.benda('ombak-kecil', [0, 0, 0], [0, -Math.PI / 2, 0], 1); const h = p.benda('perahu-klotok', [0, 0, 0], [0.04, -Math.PI / 2, 0]); h.position.y = -0.02; p.wajah('senang'); p.gerak('badan', { pos: [0, 0.32, 0.36], rot: [0, 0, 0.05] }); p.raih('Kanan', [-0.5, 0.72, 0.36], { barang: [0.35, 0, -0.42] }); p.raih('Kiri', [0.0, 0.95, 0.46]) },
  },
  { // Mama Papeda
    menunggu(p) { p.wajah('lirik-kanan'); p.gerak('badan', { rot: [0, 0, 0.04] }); p.gerak('kepala', { rot: [0, 0, -0.03] }); p.gerak('topi', { rot: [0, 0, 0.07] }); p.raih('Kiri', [0.6, 0.82, 0.1]) },
    senang(p) { p.wajah('senang'); p.gerak('badan', { rot: [0, 0, -0.08], pos: [0, 0.05, 0] }); p.gerak('kepala', { rot: [0, 0, 0.06] }); p.gerak('pisang', { pos: [0, 0.14, 0], rot: [0, 0.2, 0.12] }); p.raih('Kiri', [0.6, 0.95, 0.14]) },
    sedih(p) { p.wajah('sedih'); p.gerak('kepala', { rot: [0.1, 0, 0.05], pos: [0, -0.03, 0] }); p.gerak('topi', { rot: [0.1, 0, 0.2], pos: [-0.03, 0.01, 0] }); p.raih('Kanan', [-0.38, 1.55, 0.18]); p.raih('Kiri', [0.42, 0.42, 0.14]) },
    takut(p) { p.wajah('takut'); p.gerak('badan', { rot: [0, 0, 0.07] }); p.gerak('topi', { rot: [0, 0, -0.32], pos: [0.05, 0.03, 0] }); p.raih('Kanan', [-0.24, 1.78, 0.16]); p.raih('Kiri', [0.42, 1.28, 0.16]); getar(p, 0.62, 0.7) },
    khas(p) { p.wajah('senang'); p.gerak('badan', { pos: [0, 0.26, 0] }); p.gerak('kepala', { rot: [-0.22, 0, 0] }); p.gerak('topi', { pos: [0, 0.6, 0], rot: [0.22, 0, 0.1] }); p.gerak('pisang', { pos: [0, 0.1, 0], rot: [0, 0.3, 0] }); p.raih('Kanan', [-0.42, 1.62, 0.14]); p.raih('Kiri', [0.45, 1.3, 0.14]) },
  },
  { // Bokem
    menunggu(p) { p.wajah('isap'); p.gerak('kepala', { rot: [0.1, -0.06, 0] }); p.raih('Kanan', [-0.06, 1.035, 0.49], { barang: [-0.16, 0, -0.2] }); p.raih('Kiri', [0.43, 0.55, 0.16]) },
    ejek(p) { p.wajah('ejek'); p.gerak('badan', { rot: [0.13, 0.12, 0.06] }); p.gerak('kepala', { rot: [0.02, 0.12, -0.16] }); p.raih('Kiri', [0.54, 1.16, 0.16]); p.raih('Kanan', [-0.5, 0.74, 0.24]) },
    senang(p) { p.wajah('senang'); p.gerak('kepala', { rot: [-0.1, 0, 0] }); p.raih('Kanan', [-0.53, 1.08, 0.24]); p.raih('Kiri', [0.5, 1.2, 0.14]) },
    sedih(p) { p.wajah('nangis'); p.gerak('badan', { rot: [-0.04, 0, 0] }); p.gerak('kepala', { rot: [-0.42, 0, 0], pos: [0, 0, -0.02] }); p.raih('Kanan', [-0.42, 0.56, 0.24]); p.raih('Kiri', [0.42, 0.5, 0.2]) },
    takut(p) { p.wajah('jerit'); p.gerak('kepala', { rot: [-0.46, 0, 0], pos: [0, 0, -0.02] }); p.raih('Kanan', [-0.42, 0.82, 0.36]); p.raih('Kiri', [0.4, 1.12, 0.24]) },
    khas(p) { p.wajah('teriak'); p.gerak('badan', { rot: [0.1, 0, 0] }); p.gerak('kepala', { rot: [-0.24, 0, 0], skala: 1.12 }); p.raih('Kanan', [-0.56, 0.78, 0.1]); p.raih('Kiri', [0.56, 0.78, 0.1]) },
  },
]
// karakter ke-i dalam pose `nama`; tanpa nama: posisi diam
export function karakterPose(i, nama) {
  const root = kartunkanRangka(buildChar(CHARS[i], charMat, { rangka: true }))
  if (nama) POSE[i][nama](alatPose(root), root)
  return root
}
