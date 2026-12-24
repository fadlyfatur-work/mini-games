// Memuat papan jadi (aset/papan/*.glb.gz) dan menyambungkan lagi bagian yang digerakkan animasi.
import * as THREE from 'three'
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js'
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js'
export async function muatPapan(scene, nama, maju) {
  const r = await fetch(`./aset/papan/${nama}.glb.gz`); if (!r.ok) throw new Error(`Papan ${nama}: ${r.status}`)
  const total = +r.headers.get('content-length'); let sudahMuat = 0; const hitung = new TransformStream({ transform(b, k) { sudahMuat += b.length; if (total) maju(Math.min(1, sudahMuat / total)); k.enqueue(b) } })
  const isi = await new Response(r.body.pipeThrough(hitung).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), { scene: g } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(isi, '')
  let akar = g; while (!akar.userData.data) akar = akar.children[0]
  const jauh = []; for (const o of [...akar.children]) if (o.userData.jauh) { const [i, t] = o.userData.jauh; (jauh[i] ??= [])[t] = o.geometry; o.removeFromParent() }
  const X = akar.userData.data, V = a => a && new THREE.Vector3(...a), sudah = new Set(); for (const o of [...akar.children]) scene.add(o); scene.updateMatrixWorld(true)
  X.ICONS.forEach(i => { i.meshes = [] }); X.TOKENS.forEach(t => { t.meshes = []; t.c = V(t.c) })
  scene.traverse(o => {
    const u = o.userData; if (u.ikon !== undefined) { X.ICONS[u.ikon].g = o; o.traverse(m => { if (m.isMesh) X.ICONS[u.ikon].meshes.push(m) }) }
    if (!o.isMesh) return
    if (u.koin) X.TOKENS[u.koin[0]].meshes[u.koin[1]] = o
    const [c, r, urut, lihat, saring] = u.bayang; Object.assign(o, { castShadow: !!c, receiveShadow: !!r, renderOrder: urut, visible: !!lihat, frustumCulled: !!saring }); delete u.bayang
    const b = o.material; if (!sudah.has(b)) { sudah.add(b); const t = new THREE[b.type](); for (const s of ['side', 'depthWrite', 'transparent', 'vertexColors', 'opacity', 'alphaTest']) b[s] = t[s]; Object.assign(b, b.userData.sifat); b.userData = {}; b.needsUpdate = true; if (b.map) b.map.anisotropy = 8 }
  })
  for (const s of X.SNAKES) s.S = s.S.map(([x, y, z, r, t]) => ({ p: new THREE.Vector3(x, y, z), r, t }))
  for (const l of X.LADDERS) for (const k of ['a', 'b', 'side']) l[k] = V(l[k])
  for (const i of X.ICONS) i.base = V(i.base); for (const b of X.BOXES) b.c = V(b.c); X.TUNGGU = X.TUNGGU.map(V); X.FRAME_PTS = X.FRAME_PTS.map(V); for (const o of scene.children) if (o.isInstancedMesh) o.userData.bentukJauh = jauh[o.userData.idJauh]; return X
}
