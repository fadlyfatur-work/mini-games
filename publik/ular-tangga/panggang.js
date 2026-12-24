// Dipakai bengkel.html: menandai bagian yang digerakkan animasi, meringankan bentuk, lalu mengekspor papan ke GLB.
import * as THREE from 'three'
import { GLTFExporter } from './vendor/exporters/GLTFExporter.js'
import { ringankan, sederhana } from './ringan.js'
export const SIFAT = ['side', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'envMapIntensity', 'toneMapped', 'vertexColors', 'transparent', 'opacity', 'alphaTest', 'flatShading']   // sifat bahan yang tidak punya tempat di glTF
export const BEDA_JAUH = [0.0015, 0.004]   // simpangan bentuk ringan untuk tanaman yang jauh, dalam satuan papan
export async function siapkan({ scene, R3, beda, bedaLatar, SEMBUNYI, ICONS, TOKENS, data }) {
  for (const o of [...scene.children]) if (o.isLight) o.removeFromParent()
  ICONS.forEach((x, i) => { x.g.userData.ikon = i }); TOKENS.forEach((t, i) => t.meshes.forEach((m, k) => { m.userData.koin = [i, k] }))
  scene.traverse(o => { if (o.userData.tag === 'gerbang-finis' && o.geometry?.parameters?.widthSegments === 48) o.userData.pita = true })
  await ringankan(scene, { beda, bedaLatar, lewati: o => o.userData.pita || /^(papan|ikon)/.test(o.userData.tag),   // garis tepi petak dan landmark berubah tipis bila disederhanakan, jadi dibiarkan asli
    sendiri: o => /^(ikon|ular|tangga)/.test(o.userData.tag) && (SEMBUNYI || !/^tangga/.test(o.userData.tag)),
    gabung: o => o.userData.koin === undefined && (/^ikon/.test(o.userData.tag) || (/^ular/.test(o.userData.tag) && !o.userData.garis && !o.material.map) || /^(papan|deko)/.test(o.userData.tag) || /^tangga/.test(o.userData.tag)) })
  // tanaman latar: dua bentuk yang lebih ringan, dipakai hemat.js bila letaknya jauh dari kamera
  const jauh = new Map(), m4 = new THREE.Matrix4()
  for (const im of scene.children.filter(o => o.isInstancedMesh)) {
    let k = 0; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); k = Math.max(k, m4.getMaxScaleOnAxis()) }
    if (!jauh.has(im.geometry)) { const id = jauh.size; jauh.set(im.geometry, id); BEDA_JAUH.forEach((b, t) => { const g = sederhana(im.geometry, b / k, 0.01), o = new THREE.Mesh(g, im.material); o.visible = false; o.userData.jauh = [id, t]; scene.add(o) }) }
    im.userData.idJauh = jauh.get(im.geometry)
  }
  scene.traverse(o => {
    const u = { ...o.userData }; for (const k in u) if (u[k] && typeof u[k] === 'object' && !Array.isArray(u[k])) delete u[k]
    if (u.garis && !o.renderOrder) o.renderOrder = -1   // garis tepi digambar lebih dulu, seperti urutan di bengkel; tanpa ini permukaan yang berimpit menampilkan garis
    if (o.isMesh) { Object.assign(u, { bayang: [+o.castShadow, +o.receiveShadow, o.renderOrder, +o.visible, +o.frustumCulled] }); const b = o.material; b.userData = { sifat: Object.fromEntries(SIFAT.filter(s => b[s] !== undefined && b[s] !== new THREE[b.type]()[s]).map(s => [s, b[s]])) } }
    o.userData = u; if (o.geometry) o.geometry.userData = {}
  })
  const akar = new THREE.Group(); akar.userData = { data }; for (const o of [...scene.children]) akar.add(o)
  const glb = await new GLTFExporter().parseAsync(akar, { binary: true, onlyVisible: false, maxTextureSize: 8192 }); const d = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(new Blob([glb])) }); return d.slice(d.indexOf(',') + 1)
}
