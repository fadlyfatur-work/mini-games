// Menggambar lebih sedikit tanpa mengubah tampilan:
// 1. tanaman latar di luar layar dilewati, dan yang jauh memakai bentuk ringan dengan selisih di bawah seperempat piksel;
// 2. bayangan benda diam digambar sekali ke peta sendiri; setiap bingkai hanya bayangan yang bergerak yang digambar ulang.
import * as THREE from 'three'
const BEDA = [0.0015, 0.004], PIKSEL = 0.25, DIAM = 20, TARGET = 15   // sama dengan BEDA_JAUH di panggang.js; bingkai tanpa gerak sebelum dianggap diam; delapan kali lebih lama tiap kali ternyata bergerak lagi, supaya peta bayangan tidak digambar ulang terus

// matahari ke-2 hanya pembawa peta bayangan benda bergerak: cahayanya dihitung sekali, memakai bayangan yang paling gelap dari kedua peta
const S = 'bayangCepat( directionalShadowMap[ N ], directionalLightShadows[ N ].shadowMapSize, directionalLightShadows[ N ].shadowBias, directionalLightShadows[ N ].shadowRadius, vDirectionalShadowCoord[ N ] )', awal = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'
const bagian = THREE.ShaderChunk.lights_fragment_begin; if (!bagian.includes(awal)) console.error('hemat.js tidak cocok dengan versi three')
THREE.ShaderChunk.lights_fragment_begin = bagian.replace(awal, `#if defined( RE_Direct ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
	getDirectionalLightInfo( directionalLights[ 0 ], directLight );
	directLight.color *= ( directLight.visible && receiveShadow ) ? min( ${S.replaceAll('N', '0')}, ${S.replaceAll('N', '1')} ) : 1.0;
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`)

// permukaan yang seluruhnya terang atau seluruhnya teduh cukup lima bacaan; hanya tepi bayangan yang dihaluskan penuh
THREE.ShaderChunk.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
float bayangCepat( sampler2D peta, vec2 ukuran, float bias, float jari, vec4 letak ) {
	vec3 c = letak.xyz / letak.w; c.z += bias; if ( c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 ) return 1.0;
	vec2 t = 1.6 / ukuran; float n = texture2DCompare( peta, c.xy, c.z ) + texture2DCompare( peta, c.xy + t, c.z ) + texture2DCompare( peta, c.xy - t, c.z ) + texture2DCompare( peta, c.xy + vec2( t.x, - t.y ), c.z ) + texture2DCompare( peta, c.xy + vec2( - t.x, t.y ), c.z );
	return n > 4.5 ? 1.0 : n < 0.5 ? 0.0 : getShadow( peta, ukuran, bias, jari, letak );
}
#endif`

/** Resolusi papan mengikuti kerapatan layar, misalnya 1,25 di Windows 125%. Dipilih yang paling tajam yang masih 60 FPS; bila tidak tercapai di 1, yang paling tajam yang masih 30 FPS.
 *  Di bawah 1 karakter tampak buram, jadi hanya untuk perangkat yang 30 FPS pun tidak sanggup. Tulisan tidak terpengaruh karena digambar halaman, bukan papan. */
export function resolusi(R3, terkecil = 0.7) {
  const tertinggi = Math.min(1.5, Math.max(1, devicePixelRatio)); let skala = 1, lalu = 0, W = [], lambat = 0, ulang = false
  const pasang = s => { skala = Math.max(terkecil, Math.min(tertinggi, s)); R3.setPixelRatio(skala) }
  // Diukur sekali di layar muat, karena mengganti resolusi saat bermain membekukan gambar sampai setengah detik.
  const kalibrasi = async gambar => {
    const gl = R3.getContext(), px = new Uint8Array(4), ukur = s => { R3.setPixelRatio(s); const H = []; for (let i = 0; i < 7; i++) { const a = performance.now(); gambar(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); H.push(performance.now() - a) } return H.slice(2).sort((a, b) => a - b)[2] }
    const penuh = ukur(tertinggi); if (penuh <= TARGET) return pasang(tertinggi)
    const kecil = ukur(terkecil), b = Math.max(1e-3, (penuh - kecil) / (tertinggi ** 2 - terkecil ** 2)), a = penuh - b * tertinggi ** 2, muat = ms => ms > a ? Math.floor(Math.sqrt((ms - a) / b) * 20) / 20 : 0
    if (a + b > 3 * TARGET && !ulang) { ulang = true; pasang(1); await new Promise(r => setTimeout(r, 700)); return kalibrasi(gambar) }   // laptop yang sedang sibuk sesaat terbaca lambat, jadi diukur sekali lagi sebelum diputuskan buram
    pasang(muat(TARGET) >= 1 ? muat(TARGET) : Math.max(muat(2 * TARGET), a + b <= 3 * TARGET ? 1 : terkecil))
  }
  // Hanya turun bila dua kali berturut-turut (masing-masing 90 bingkai) di bawah 25 FPS: beberapa detik pertama selalu berat, dan 30 FPS bisa berarti peramban sendiri yang membatasi, misalnya saat hemat baterai.
  const jaga = t => {
    const d = t - lalu; lalu = t; if (d <= 0 || d > 250) return; W.push(d); if (W.length < 90) return
    const tengah = W.sort((a, b) => a - b)[45]; W = []; lambat = tengah < 40 ? 0 : lambat + 1; if (lambat < 2 || skala <= terkecil) return
    lambat = 0; pasang(skala - 0.1)
  }
  return { kalibrasi, jaga }
}

export function hemat({ scene, R3, sun }) {
  // ---------- tanaman ----------
  const m = new THREE.Matrix4(), LATAR = scene.children.filter(o => o.isInstancedMesh && o.userData.bentukJauh).map(im => {
    im.geometry.computeBoundingSphere(); const g = [im.geometry, ...im.userData.bentukJauh], buat = (geo, bayang) => { const x = new THREE.InstancedMesh(geo, im.material, im.count); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (im.instanceColor) x.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.count * 3), 3).setUsage(THREE.DynamicDrawUsage); Object.assign(x, { receiveShadow: im.receiveShadow, castShadow: bayang, renderOrder: im.renderOrder, frustumCulled: false, matrixAutoUpdate: false }); x.userData.hemat = true; scene.add(x); return x }
    const tampil = g.map(q => buat(q, false)), bayang = im.castShadow ? buat(g[1], true) : null; if (bayang) { bayang.visible = false; bayang.frustumCulled = true; if (bayang.instanceColor) bayang.instanceColor = null }
    im.visible = false; return { im, tampil, bayang, versi: -1, bola: new Float32Array(im.count * 4) }
  })
  let runduk = 0; const pandang = new THREE.Frustum(), pv = new THREE.Matrix4(), pvLama = new THREE.Matrix4(), bola = new THREE.Sphere(), n = [0, 0, 0]
  function pilih(cam) {
    let ubah = false; for (const L of LATAR) if (L.versi !== L.im.instanceMatrix.version) {
      L.versi = L.im.instanceMatrix.version; ubah = true; const c = L.im.geometry.boundingSphere
      for (let i = 0; i < L.im.count; i++) { L.im.getMatrixAt(i, m); bola.copy(c).applyMatrix4(m); L.bola.set([bola.center.x, bola.center.y, bola.center.z, bola.radius], i * 4) }
      if (L.bayang) { L.bayang.instanceMatrix.array.set(L.im.instanceMatrix.array); L.bayang.instanceMatrix.needsUpdate = true; L.bayang.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40) }
    }
    if (ubah) runduk ||= 8; if (runduk && !--runduk) segarkan = true   // pohon yang sedang merunduk: bayangannya cukup digambar ulang tiap 8 bingkai
    cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!ubah && pv.equals(pvLama)) return
    pvLama.copy(pv); pandang.setFromProjectionMatrix(pv); const e = cam.position, f = R3.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360), J = BEDA.map(b => b * f / PIKSEL)   // jarak mulai bentuk ringan
    for (const L of LATAR) {
      n[0] = n[1] = n[2] = 0; const buram = L.im.userData.buram, A = L.im.instanceMatrix.array, C = L.im.instanceColor?.array
      for (let i = 0; i < L.im.count; i++) {
        if (buram?.has(i)) continue; const b = i * 4, r = L.bola[b + 3]; bola.center.set(L.bola[b], L.bola[b + 1], L.bola[b + 2]); bola.radius = r; if (!pandang.intersectsSphere(bola)) continue
        const d = bola.center.distanceTo(e) - r, t = d > J[1] ? 2 : d > J[0] ? 1 : 0, T = L.tampil[t], k = n[t]++, M = T.instanceMatrix.array
        for (let j = 0; j < 16; j++) M[k * 16 + j] = A[i * 16 + j]; if (C) { const D = T.instanceColor.array; D[k * 3] = C[i * 3]; D[k * 3 + 1] = C[i * 3 + 1]; D[k * 3 + 2] = C[i * 3 + 2] }
      }
      for (let t = 0; t < 3; t++) { const T = L.tampil[t]; T.count = n[t]; T.visible = n[t] > 0; if (n[t]) { T.instanceMatrix.needsUpdate = true; if (C) T.instanceColor.needsUpdate = true } }
    }
  }

  // ---------- bayangan ----------
  const gerak = sun.clone(); gerak.intensity = 1e-6; scene.add(gerak); gerak.target = sun.target; Object.assign(gerak.shadow, { bias: sun.shadow.bias, normalBias: sun.shadow.normalBias }); sun.shadow.autoUpdate = false
  const kosong = new THREE.PerspectiveCamera(1, 1, 0.1, 0.2), sasaran = new THREE.WebGLRenderTarget(1, 1); kosong.position.set(0, 900, 0); kosong.lookAt(0, 1000, 0.1); kosong.updateMatrixWorld()
  const catatan = new WeakMap(); let segarkan = true, tunggu = 0
  const sidik = o => { const e = o.matrixWorld.elements; return e[0] * 3.1 + e[1] * 5.3 + e[2] * 7.7 + e[4] * 11.9 + e[5] * 13.3 + e[6] * 17.1 + e[8] * 19.7 + e[9] * 23.3 + e[10] * 29.9 + e[12] * 31.7 + e[13] * 37.3 + e[14] * 41.1 }
  function bayangan() {
    scene.updateMatrixWorld(); const B = []; let pindah = false
    const telusur = (o, lihat) => {
      lihat &&= o.visible; if (o.isMesh && !o.userData.hemat) {
        let c = catatan.get(o); if (!c) { if (!o.castShadow) return anak(o, lihat); catatan.set(o, c = { ingin: true, kini: true, s: NaN, n: 0, diam: false, butuh: DIAM }) }
        if (o.castShadow !== c.kini) c.ingin = o.castShadow   // animasi mengubah sendiri apakah benda ini berbayang
        const s = lihat && c.ingin ? sidik(o) : -1; if (s === c.s) { if (!c.diam && ++c.n > c.butuh) { c.diam = pindah = true } } else { if (c.diam) { segarkan = true; c.butuh *= 8 } c.s = s; c.n = 0; c.diam = false }
        B.push(o, c)
      }
      anak(o, lihat)
    }, anak = (o, lihat) => { for (const a of o.children) telusur(a, lihat) }
    telusur(scene, true); if (pindah) tunggu ||= 12; if (tunggu && !--tunggu) segarkan = true   // yang baru diam dikumpulkan dulu, lalu digambar sekaligus
    if (segarkan) {
      R3.info.segar = (R3.info.segar ?? 0) + 1; segarkan = false; tunggu = 0; for (let i = 0; i < B.length; i += 2) { const c = B[i + 1]; c.dipeta = c.diam; B[i].castShadow = c.diam && c.ingin }
      for (const L of LATAR) if (L.bayang) L.bayang.visible = true
      gerak.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; const t = R3.getRenderTarget(); R3.setRenderTarget(sasaran); R3.render(scene, kosong); R3.setRenderTarget(t); gerak.shadow.autoUpdate = true
      for (const L of LATAR) if (L.bayang) L.bayang.visible = false
    }
    for (let i = 0; i < B.length; i += 2) { const c = B[i + 1]; B[i].castShadow = c.kini = c.ingin && !c.dipeta }
  }
  return cam => { pilih(cam); bayangan() }
}
