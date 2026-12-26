// Menyatukan benda diam menjadi satu mesh per bahan. Arena penuh berisi ribuan balok kecil; tanpa ini HP menggambarnya satu-satu.
import * as THREE from 'three'
import { mergeGeometries } from '/ular-tangga/vendor/utils/BufferGeometryUtils.js'

/** Kelompok baru berisi salinan gabungan semua mesh yang terlihat di bawah `sumber`. `sumber` tidak diubah. */
export function satukan(sumber) {
  sumber.updateMatrixWorld(true)
  const balik = sumber.matrixWorld.clone().invert(), G = new Map(), matriks = new THREE.Matrix4()
  sumber.traverseVisible(o => {
    if (!o.isMesh || o.isInstancedMesh) return
    const kunci = [o.material.uuid, o.castShadow, o.receiveShadow, Object.keys(o.geometry.attributes).sort(), !!o.geometry.index].join()
    let k = G.get(kunci); if (!k) G.set(kunci, k = { contoh: o, bentuk: [] })
    k.bentuk.push(o.geometry.clone().applyMatrix4(matriks.multiplyMatrices(balik, o.matrixWorld)))
  })
  const hasil = new THREE.Group()
  for (const { contoh, bentuk } of G.values()) {
    const m = new THREE.Mesh(mergeGeometries(bentuk), contoh.material)
    m.castShadow = contoh.castShadow; m.receiveShadow = contoh.receiveShadow; m.renderOrder = contoh.renderOrder; hasil.add(m)
    bentuk.forEach(g => g.dispose())
  }
  return hasil
}
