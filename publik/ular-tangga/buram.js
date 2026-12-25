// Pohon yang jauh dari papan diganti gambar buram yang selalu menghadap kamera: dua segitiga per pohon, bukan ribuan.
// Gambarnya dibuat sekali saat papan dimuat, dari bentuk, warna, dan cahaya pohon itu sendiri, lalu dihaluskan.
import * as THREE from 'three'
const SEL = 160, LEBAR = 0.86, SIGMA = 3.2   // piksel per pohon di lembar gambar, bagian sel yang terisi, dan kuatnya buram dalam piksel lembar itu

/** pohon: [{ x, z, s, b: [{ im, i, m, c, r }] }], s = tinggi pohon 0 sampai 1 (merunduk). arah: dari papan ke kamera. Mengembalikan fungsi yang dipanggil tiap bingkai. */
export function pohonBuram({ scene, R3, pohon, arah }) {
  const n = pohon.length; if (!n) return () => {}
  const kolom = Math.ceil(Math.sqrt(n)), baris = Math.ceil(n / kolom), W = kolom * SEL, H = baris * SEL, sasaran = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), A = sasaran(), C = sasaran()
  // ---------- memotret tiap pohon ----------
  const kotak = new THREE.Box3(), bagian = new THREE.Box3(), pusat = new THREE.Vector3(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), tiruan = new Map(), letak = []
  const simpan = { t: R3.getRenderTarget(), a: R3.autoClear, b: scene.background, s: R3.shadowMap.autoUpdate, w: R3.getClearColor(new THREE.Color()), wa: R3.getClearAlpha() }, sembunyi = scene.children.filter(o => o.visible && !o.isLight); for (const o of sembunyi) o.visible = false
  A.samples = 4; R3.shadowMap.autoUpdate = false; R3.autoClear = false; scene.background = null; R3.setClearColor(0, 0); R3.setRenderTarget(A); R3.clear()
  for (const [k, p] of pohon.entries()) {
    kotak.makeEmpty(); const pakai = []
    for (const b of p.b) {
      b.im.geometry.boundingBox ?? b.im.geometry.computeBoundingBox(); kotak.union(bagian.copy(b.im.geometry.boundingBox).applyMatrix4(b.m)); let t = tiruan.get(b.im); if (!t) { t = new THREE.InstancedMesh(b.im.geometry, b.im.material, 1); t.frustumCulled = false; t.receiveShadow = b.im.receiveShadow; if (b.im.instanceColor) t.setColorAt(0, new THREE.Color()); tiruan.set(b.im, t); scene.add(t) }
      t.setMatrixAt(0, b.m); t.instanceMatrix.needsUpdate = true; if (t.instanceColor) { t.instanceColor.array.set(b.im.instanceColor.array.subarray(b.i * 3, b.i * 3 + 3)); t.instanceColor.needsUpdate = true } t.visible = true; pakai.push(t)
    }
    kotak.getCenter(pusat); const r = kotak.getSize(new THREE.Vector3()).length() / 2; Object.assign(kam, { left: -r / LEBAR, right: r / LEBAR, top: r / LEBAR, bottom: -r / LEBAR }); kam.updateProjectionMatrix(); kam.position.copy(pusat).addScaledVector(arah, 25); kam.lookAt(pusat); kam.updateMatrixWorld()
    A.viewport.set(k % kolom * SEL, Math.floor(k / kolom) * SEL, SEL, SEL); A.scissor.copy(A.viewport); A.scissorTest = true; R3.setRenderTarget(A); R3.render(scene, kam); for (const t of pakai) t.visible = false
    letak.push({ p, c: pusat.clone(), r: r / LEBAR })
  }
  for (const t of tiruan.values()) { t.removeFromParent(); t.dispose() }
  // ---------- menghaluskan: mendatar lalu tegak ----------
  const layar = new THREE.Scene(), K1 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), halus = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 u; void main() { vec4 j = vec4( 0.0 ); float b = 0.0; for ( int i = -9; i <= 9; i ++ ) { float w = exp( - float( i * i ) / ${(2 * SIGMA * SIGMA).toFixed(2)} ); j += texture2D( t, u + d * float( i ) ) * w; b += w; } gl_FragColor = j / b; }`, depthTest: false, depthWrite: false, toneMapped: false })
  layar.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), halus)); for (const x of [A, C]) { x.viewport.set(0, 0, W, H); x.scissorTest = false }
  for (const [dari, ke, d] of [[A, C, [1 / W, 0]], [C, A, [0, 1 / H]]]) { halus.uniforms.t.value = dari.texture; halus.uniforms.d.value.set(...d); R3.setRenderTarget(ke); R3.render(layar, K1) }
  R3.setRenderTarget(simpan.t); R3.autoClear = simpan.a; R3.shadowMap.autoUpdate = simpan.s; R3.setClearColor(simpan.w, simpan.wa); scene.background = simpan.b; for (const o of sembunyi) o.visible = true; C.dispose(); halus.dispose()
  // ---------- papan gambar: satu benda untuk semua pohon, diurutkan dari yang terjauh ----------
  const g = new THREE.InstancedBufferGeometry(), dasar = new THREE.PlaneGeometry(2, 2); g.index = dasar.index; g.setAttribute('position', dasar.attributes.position); g.setAttribute('uv', dasar.attributes.uv); g.instanceCount = n
  const T = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), S = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('tempat', T); g.setAttribute('sel', S)
  const bahan = new THREE.ShaderMaterial({ uniforms: { t: { value: A.texture }, bagi: { value: new THREE.Vector2(1 / kolom, 1 / baris) } }, transparent: true, depthWrite: false
    , vertexShader: 'attribute vec4 tempat; attribute vec3 sel; uniform vec2 bagi; varying vec2 u; void main() { u = ( sel.xy + uv ) * bagi; vec4 p = viewMatrix * vec4( tempat.xyz, 1.0 ); p.xy += position.xy * tempat.w; gl_Position = projectionMatrix * p; }'
    , fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { vec4 c = texture2D( t, u ); if ( c.a < 0.004 ) discard; gl_FragColor = vec4( c.rgb / c.a, c.a );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })
  const benda = new THREE.Mesh(g, bahan); benda.frustumCulled = false; benda.renderOrder = 1; benda.userData.hemat = true; scene.add(benda)
  const urut = letak.map((x, k) => ({ ...x, k, d: 0 })), mata = new THREE.Vector3(Infinity); let tanda = ''
  return cam => {
    let s = 0; for (const x of urut) s += x.p.s; const kini = `${cam.position.x.toFixed(2)} ${cam.position.y.toFixed(2)} ${cam.position.z.toFixed(2)} ${s.toFixed(3)}`; if (kini === tanda) return; tanda = kini; mata.copy(cam.position)
    for (const x of urut) x.d = x.c.distanceToSquared(mata); urut.sort((a, b) => b.d - a.d); let j = 0
    for (const { p, c, r, k } of urut) { if (p.s < 0.02) continue; T.setXYZW(j, c.x, p.y0 + (c.y - p.y0) * p.s, c.z, r * p.s); S.setXYZ(j++, k % kolom, Math.floor(k / kolom), 0) } g.instanceCount = j; T.needsUpdate = S.needsUpdate = true
  }
}
