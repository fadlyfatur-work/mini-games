// Menggabungkan benda yang bergerak bersama menjadi satu gambar. Titik, normal, dan warnanya sama persis, jadi tampilannya tidak berubah.
import * as THREE from 'three'

export function gabungkan(akar, { gabung, sendiri }) {
  akar.updateMatrixWorld(true)
  // benda diam dengan bahan yang sama rupa digambar sekali; warnanya pindah ke titik
  // `sendiri`: digabung di dalam induknya saja, karena induk itu bergerak atau ditampilkan sendiri
  const K = new Map(), rupa = b => [b.type, b.side, b.roughness, b.metalness, b.clearcoat, b.clearcoatRoughness, b.envMapIntensity, b.opacity, b.transparent, b.depthWrite, b.polygonOffset, b.polygonOffsetFactor, b.polygonOffsetUnits, b.toneMapped, b.flatShading, b.emissive?.getHex(), b.emissiveIntensity, b.map?.source.uuid, b.normalMap?.uuid, b.bumpMap?.uuid, b.roughnessMap?.uuid, b.alphaMap?.uuid, b.alphaTest].join()
  const polos = new THREE.Material(); akar.traverseVisible(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || Array.isArray(o.material) || !gabung(o) || (o.material.transparent && o.material.depthWrite) || o.material.onBeforeCompile !== polos.onBeforeCompile) return
    const kunci = [sendiri(o) ? o.userData.tag + '@' + o.parent.id : String(o.userData.tag).replace(/\d+$/, ''), rupa(o.material), o.castShadow, o.receiveShadow, o.renderOrder, !!o.userData.garis, !!o.geometry.attributes.uv && !!(o.material.map || o.material.bumpMap || o.material.normalMap || o.material.roughnessMap)].join('|'); if (!K.has(kunci)) K.set(kunci, []); K.get(kunci).push(o)
  })
  for (const L of K.values()) {
    if (L.length < 2) continue
    const uv = L.every(o => o.geometry.attributes.uv), n = L.reduce((a, o) => a + o.geometry.attributes.position.count, 0), ni = L.reduce((a, o) => a + (o.geometry.index ?? o.geometry.attributes.position).count, 0)
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), W = new Float32Array(n * 3), U = uv && new Float32Array(n * 2), I = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(), induk = sendiri(L[0]) ? L[0].parent : akar, balikInduk = induk.matrixWorld.clone().invert(), M4 = new THREE.Matrix4(); let a = 0, b = 0
    for (const o of L) {
      const g = o.geometry, { position: p, normal: q, color: c, uv: t2 } = g.attributes, w = o.material.color, vw = o.material.vertexColors && c, mw = M4.multiplyMatrices(balikInduk, o.matrixWorld), balik = mw.determinant() < 0; nm.getNormalMatrix(mw)
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mw).toArray(P, (a + i) * 3); if (q) v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); W[(a + i) * 3] = w.r * (vw ? c.getX(i) : 1); W[(a + i) * 3 + 1] = w.g * (vw ? c.getY(i) : 1); W[(a + i) * 3 + 2] = w.b * (vw ? c.getZ(i) : 1); if (uv) { U[(a + i) * 2] = t2.getX(i); U[(a + i) * 2 + 1] = t2.getY(i) } }
      const m2 = g.index ? g.index.count : p.count; for (let i = 0; i < m2; i += 3) { const x = g.index ? g.index.getX(i) : i, y = g.index ? g.index.getX(i + 1) : i + 1, z = g.index ? g.index.getX(i + 2) : i + 2; I[b++] = a + x; I[b++] = a + (balik ? z : y); I[b++] = a + (balik ? y : z) }
      a += p.count
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(W, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1))
    const bahan = L[0].material.clone(); bahan.color.set('#FFFFFF'); bahan.vertexColors = true; const x = new THREE.Mesh(g, bahan); Object.assign(x, { castShadow: L[0].castShadow, receiveShadow: L[0].receiveShadow, renderOrder: L[0].renderOrder, userData: { ...L[0].userData } }); for (const o of L) o.removeFromParent(); induk.add(x)
  }
}

/** Karakter: bagian yang menempel di sendi yang sama digabung. Kepala berwajah dibiarkan karena gambarnya berganti. */
export const gabungKarakter = root => gabungkan(root, { gabung: o => o !== root.userData.kepala, sendiri: () => true })
