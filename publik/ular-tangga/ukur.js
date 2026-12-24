// Dipakai uji/laju.mjs: ms per gambar dengan GPU ditunggu sampai selesai, dan penyumbang terbesar.
import * as THREE from 'three'
export default function ({ scene, cam, R3 }) {
  window.UKUR = async () => {
    const gl = R3.getContext(), px = new Uint8Array(4), H = {}, L = []
    const waktu = (n = 14) => { const go = () => { R3.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) }; go(); go(); const W = []; for (let i = 0; i < n; i++) { const a = performance.now(); go(); W.push(performance.now() - a) } return +W.sort((a, b) => a - b)[n >> 1].toFixed(1) }
    R3.info.autoReset = false; R3.info.reset(); R3.render(scene, cam); H.gambar = R3.info.render.calls; H.segitiga = R3.info.render.triangles; R3.info.autoReset = true; H.lengkap = waktu()
    scene.traverseVisible(o => { if (o.isMesh) L.push(o) }); const T = {}, W = {}
    for (const o of L) { const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1), t = o.userData.hemat ? 'latar' : String(o.userData.tag).replace(/\d+$/, ''); T[t] = (T[t] ?? 0) + Math.round(n / 1000); if (o.castShadow) W[t] = (W[t] ?? 0) + Math.round(n / 1000) }
    H.ribuSegitiga = T; H.ribuBerbayang = W
    const M = L.map(o => o.castShadow); L.forEach(o => { o.castShadow = false }); H.tanpaBayanganGerak = waktu(); L.forEach((o, i) => { o.castShadow = M[i] })
    const tanpa = (n, f) => { const X = L.filter(f); X.forEach(o => { o.visible = false }); H['tanpa ' + n] = waktu() + ' (' + X.length + ')'; X.forEach(o => { o.visible = true }) }
    tanpa('karakter', o => o.userData.tag === undefined && !o.userData.hemat); tanpa('tanaman', o => o.userData.hemat); tanpa('papan', o => /^papan/.test(o.userData.tag)); tanpa('ular tangga ikon', o => /^(ular|tangga|ikon|deko|kotak)/.test(o.userData.tag)); tanpa('semua', () => true)
    const u = R3.getSize(new THREE.Vector2()), k = R3.getPixelRatio(); R3.setPixelRatio(k / 2); H.setengahUkuran = waktu(); R3.setPixelRatio(k); scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#999' }); H.bahanPolos = waktu(); scene.overrideMaterial = null; return H
  }
}
