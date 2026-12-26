// Benda dan efek yang menyertai tiap gerakan. Ruang setempat: robot berdiri di (0, 0, 0) menghadap +z saat gerakan dimulai.
// buatEfek(nama, id, warna) -> { objek, atur(t, robot), tempat?(t) -> z robot, sasaran?(t) -> { z, gerak, t } }
import * as THREE from 'three'
import { bahan, bercak, bola, cincin, kelompok, kotak, pendar, silinder } from './bentuk.js'
import { buatApi, buatPetasan } from './efek.js'
import { buatItem } from './item.js'
import { buatRobot } from './robot.js'
import { GERAK, naik, pose, pulsa } from './animasi.js'

const { sin, cos, min, max, floor, PI } = Math, T = PI * 2
const acak = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const campur = (a, b, u) => a + (b - a) * u, antara = (t, a, b) => min(1, max(0, (t - a) / (b - a)))
const tembus = (warna, o) => new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: o, depthWrite: false, toneMapped: false })
const lepas = m => { m.castShadow = m.receiveShadow = false; return m }

/** Kepulan kecil yang menyebar dari satu titik antara detik `a` dan a + lama. */
function debu(g, x, z, a, lama = 0.35, jauh = 0.5, warna = '#D8CFBE') {
  const B = Array.from({ length: 8 }, (_, i) => lepas(kotak(g, 0.09, 0.06, 0.09, warna, { kasar: 1 })))
  return t => { const u = antara(t, a, a + lama); B.forEach((m, i) => { const s = i / 8 * T; m.visible = u > 0 && u < 1; m.position.set(x + cos(s) * jauh * u, 0.05 + 0.14 * sin(PI * u) * (0.5 + acak(i)), z + sin(s) * jauh * u); m.scale.setScalar(1 - u) }) }
}
/** Ruas lurus dari titik a ke b (joran, tali, sinar). */
function ruas(g, r, warna, o) {
  const m = lepas(silinder(g, r, r, 1, warna, o)), Y = new THREE.Vector3(0, 1, 0), arah = new THREE.Vector3()
  return (a, b) => { arah.subVectors(b, a); const p = arah.length(); m.visible = p > 0.001; m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, p, 1); if (p > 0.001) m.quaternion.setFromUnitVectors(Y, arah.divideScalar(p)); return m }
}
/** Posisi tangan kanan robot dalam ruang efek. */
function tangan(robot, g) { const s = robot.userData.sendi.sikuKa; robot.updateMatrixWorld(true); return g.worldToLocal(s.localToWorld(new THREE.Vector3(0, -0.2, 0.02))) }
/** Posisi tangan pada detik lain, untuk titik lepas lemparan. */
function tanganPada(robot, g, id, nama, ta, t) { pose(robot, id, nama, ta); const p = tangan(robot, g); pose(robot, id, nama, t); return p }

export function pisang(g) {
  const p = kelompok(g)
  for (let i = 0; i < 3; i++) { const s = i * T / 3; lepas(kotak(p, 0.09, 0.04, 0.24, '#FFD93D', { x: sin(s) * 0.1, y: 0.04, z: cos(s) * 0.1, ry: s, rx: 0.12, r: 0.015 })) }
  lepas(kotak(p, 0.07, 0.09, 0.07, '#E8B923', { y: 0.08, r: 0.02 })); lepas(kotak(p, 0.035, 0.05, 0.035, '#6B4A1E', { y: 0.15 }))
  return p
}
/** Kotak lantai yang berkedip sebelum skill berdampak. */
function abaLantai(g, petak, warna) {
  const b = tembus(warna, 0.5), B = petak.map(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), b); m.rotation.x = -PI / 2; m.position.set(x, 0.02, z); g.add(m); return m })
  return (t, a) => { const nyala = t < a ? 0.25 + 0.3 * Math.abs(sin(t * 20)) : 0.55 * (1 - antara(t, a, a + 0.45)); b.opacity = nyala; B.forEach(m => { m.visible = nyala > 0.01 }) }
}
export function tulisanMelayang(g, teks, warna) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'); let ukuran = 120; x.font = `900 ${ukuran}px "Arial Black", Arial`; while (x.measureText(teks).width > 470) x.font = `900 ${ukuran -= 4}px "Arial Black", Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 22; x.lineJoin = 'round'; x.strokeStyle = '#2E1F16'; x.strokeText(teks, 256, 100); x.fillStyle = warna; x.fillText(teks, 256, 100)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(1.2, 0.45, 1); g.add(s); return s
}
function not(g, warna) { const n = kelompok(g); lepas(bola(n, 0.055, warna, { nyala: 0.8 })); lepas(kotak(n, 0.022, 0.2, 0.022, warna, { x: 0.045, y: 0.1, nyala: 0.8 })); lepas(kotak(n, 0.09, 0.04, 0.022, warna, { x: 0.085, y: 0.19, nyala: 0.8 })); return n }
/** Salinan bahan dengan jelaga di permukaan yang menghadap depan, berbintik supaya tidak rata seperti cat. */
function berjelaga(asli, U) {
  const b = asli.clone()
  b.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uJelaga: U.kuat, uDepan: U.depan })
    s.vertexShader = 'uniform vec3 uDepan;\nvarying float vDepan;\nvarying vec3 vBintik;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBintik = position; vDepan = dot(normalize(mat3(modelMatrix) * objectNormal), uDepan);')
    s.fragmentShader = 'uniform float uJelaga;\nvarying float vDepan;\nvarying vec3 vBintik;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat jelaga = uJelaga * smoothstep(0.15, 0.65, vDepan) * (0.86 + 0.09 * sin(vBintik.x * 9.0 + 1.3) * sin(vBintik.y * 11.0 + 0.6) + 0.05 * sin(vBintik.z * 8.0 + vBintik.y * 6.0));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.009, 0.008), jelaga);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1.0, jelaga);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - jelaga;\n#endif')
  }
  return b
}
/** Jelaga bekas ledakan di bagian depan robot, kuat 0..1. Bagian yang menyala seperti layar muka dibiarkan. */
export function jelaga(robot, kuat) {
  const U = robot.userData.jelaga ??= { kuat: { value: 0 }, depan: { value: new THREE.Vector3() }, terpasang: false }
  U.kuat.value = kuat; if (kuat <= 0) return
  ;(robot.userData.sendi.atas ?? robot).getWorldDirection(U.depan.value)   // ikut badan, juga saat rebah
  if (U.terpasang) return
  U.terpasang = true
  const salinan = new Map()
  robot.traverse(m => {
    if (!m.isMesh || m.material.isMeshBasicMaterial || !m.material.color || (m.material.emissiveIntensity && m.material.emissive?.getHex())) return
    if (!salinan.has(m.material)) salinan.set(m.material, berjelaga(m.material, U))
    m.material = salinan.get(m.material)
  })
}
/** Salinan robot dari bahan tembus pandang: hologram dan bayangan lari. */
export function hantu(id, warna, o) {
  const r = buatRobot(id), b = tembus(warna, o), buang = []
  r.traverse(m => { if (m.isSprite) buang.push(m); else if (m.isMesh) { if (m.material.isMeshBasicMaterial) buang.push(m); else { m.material = b; lepas(m) } } })
  buang.forEach(m => m.removeFromParent()); r.userData.bahan = b; return r
}

export function buatKotakTameng(g) {
  const k = kelompok(g), W = '#C99356', o = { kasar: 0.92, tekstur: 'kardus' }
  const sisi = [[0, -0.4, 0.86, 0.07], [0, 0.4, 0.86, 0.07], [-0.4, 0, 0.07, 0.86], [0.4, 0, 0.07, 0.86]].map(([x, z, w, d]) => { const s = kelompok(k, x, 0, z); kotak(s, w, 0.82, d, W, { y: 0.41, ...o }); kotak(s, w > d ? 0.16 : w + 0.02, 0.83, w > d ? d + 0.02 : 0.16, '#E7C98A', { y: 0.41 }); return s })
  const tutup = kelompok(k, 0, 0.82, 0); kotak(tutup, 0.94, 0.09, 0.94, '#BD8549', o); kotak(tutup, 0.18, 0.1, 0.95, '#E7C98A')
  return { k, sisi, tutup }
}

/** Benda khas saat menang, per robot. */
const PIALA = {
  paket(g) {
    const B = [0, 1, 2].map(i => { const k = kelompok(g); lepas(kotak(k, 0.24, 0.2, 0.24, '#C99356', { kasar: 0.92, tekstur: 'kardus' })); lepas(kotak(k, 0.06, 0.205, 0.25, '#E9D29A')); return k })
    return t => B.forEach((k, i) => { const a = T * 2 * t / 2.4 + i * T / 3; k.position.set(0.5 * cos(a), 1.45 + 0.55 * sin(a), 0.3); k.rotation.set(a * 2, a, 0) })
  },
  horeg(g) {
    const R = [0, 1, 2].map(i => lepas(cincin(g, 1, 0.022, i % 2 ? '#F0288C' : '#00C7A0', { rx: PI / 2, y: 0.06, nyala: 0.9 }))), N = [0, 1, 2, 3].map(i => not(g, i % 2 ? '#F0288C' : '#00C7A0'))
    const U = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(z => { const m = lepas(kotak(g, 0.46, 0.012, 0.46, '#FFFFFF', {})); m.material = tembus('#F0288C', 0.55); m.position.set(x * 0.48, 0.008, z * 0.48); return { m, i: (x + 1) * 3 + z + 1 } }))
    return t => {
      const ketuk = floor(t / 0.3)
      U.forEach(({ m, i }) => m.material.color.set(['#F0288C', '#00C7A0', '#FFB000', '#7C5BFF'][(i + ketuk) % 4]))
      R.forEach((m, i) => { const v = (t / 0.6 + i / 3) % 1; m.scale.setScalar(0.4 + 0.9 * v); m.visible = v < 0.92 })
      N.forEach((n, i) => { const v = (t / 1.2 + i / 4) % 1; n.position.set((i % 2 ? 1 : -1) * (0.6 + 0.2 * v), 0.8 + v * 1.1, 0.2 * sin(v * 9 + i)); n.scale.setScalar(1.5 * sin(PI * v)) })
    }
  },
  pelari(g, warna) {
    const p = kelompok(g), emas = { logam: 0.85, kasar: 0.3, nyala: 0.25 }
    lepas(silinder(p, 0.17, 0.09, 0.24, '#FFC93D', { y: 0.22, ...emas })); lepas(silinder(p, 0.03, 0.03, 0.1, '#FFC93D', { y: 0.06, ...emas })); lepas(kotak(p, 0.18, 0.06, 0.18, '#7A4A1E', { y: -0.01 })); for (const s of [-1, 1]) lepas(cincin(p, 0.075, 0.018, '#FFC93D', { x: s * 0.18, y: 0.23, ...emas }))
    const S = Array.from({ length: 10 }, () => lepas(kotak(g, 0.022, 0.022, 0.34, '#FFB000', { nyala: 1 })))
    return t => {
      const angkat = pulsa(t, 1.45, 1.7, 2.15, 2.4), lari = pulsa(t, 0, 0.18, 1.3, 1.48), a = T * naik(t, 0, 1.45)
      p.visible = angkat > 0.02; p.scale.setScalar(angkat * 1.15); p.position.set(0, 1.85 + 0.25 * angkat + 0.22 * max(0, sin(T * (t - 1.7) / 0.45)) * angkat, 0.05); p.rotation.y = t * 3
      S.forEach((m, i) => { const b = a - 0.25 - i * 0.13; m.visible = lari > 0.3 && b > -0.2; m.position.set(0.42 * sin(b), 0.2 + acak(i) * 0.9, 0.42 * (cos(b) - 1)); m.rotation.y = b + PI / 2; m.scale.z = 1 - i / 12 })
    }
  },
  streamer(g) {
    const H = [-1, 1].map(s => { const h = hantu('streamer', '#00B8D9', 0.55); h.position.set(s * 0.85, 0, -0.35); h.scale.setScalar(0.82); g.add(h); return { h, s } })
    const C = Array.from({ length: 7 }, () => { const c = kelompok(g); for (const s of [-1, 1]) lepas(kotak(c, 0.085, 0.14, 0.05, '#FF2E7E', { x: s * 0.032, rz: -s * 0.75, r: 0.035, nyala: 0.6 })); return c }), gg = tulisanMelayang(g, 'GG!', '#7FEFFF')
    return t => {
      const ada = pulsa(t, 0.1, 0.45, 2.0, 2.35)
      H.forEach(({ h, s }) => { h.visible = ada > 0.05 && !(ada < 0.8 && floor(t * 30) % 2); pose(h, 'streamer', 'menang', t + (s > 0 ? 0.3 : 0)); h.userData.bahan.opacity = 0.55 * ada })
      C.forEach((c, i) => { const v = (t / 1.2 + i / 7) % 1; c.position.set((acak(i) - 0.5) * 1.8, 0.5 + v * 1.7, 0.4 * (acak(i + 3) - 0.5)); c.scale.setScalar(sin(PI * v) * 1.1) })
      const v = pulsa(t, 0.6, 0.75, 1.7, 1.95); gg.visible = v > 0.02; gg.position.set(0, 2.05, 0); gg.scale.set(0.95 * v, 0.36 * v, 1)
    }
  },
  pendaki(g) {
    const gunung = kelompok(g), o = { kasar: 0.95, tekstur: 'beton' }
    for (const [w, h, y, ry] of [[1.15, 0.18, 0.09, 0.2], [0.86, 0.16, 0.25, -0.25], [0.62, 0.14, 0.39, 0.15]]) lepas(kotak(gunung, w, h, w, '#8B8274', { y, ry, r: 0.06, ...o }))
    const rumput = lepas(kotak(gunung, 0.56, 0.05, 0.56, '#5BAE4E', { y: 0.47, ry: 0.15 }))
    const tiang = lepas(silinder(g, 0.022, 0.022, 1.35, '#7A5233', {})), ujung = lepas(bola(g, 0.04, '#FFC93D', { nyala: 0.6 }))
    const kain = Array.from({ length: 5 }, (_, i) => lepas(kotak(g, 0.1, 0.3, 0.02, i === 2 ? '#F3F0E8' : '#2E9E4F', { r: 0.005 })))
    const P = Array.from({ length: 6 }, () => { const p = kelompok(g); lepas(kotak(p, 0.13, 0.045, 0.045, '#12B84C', { nyala: 0.55 })); lepas(kotak(p, 0.045, 0.13, 0.045, '#12B84C', { nyala: 0.55 })); return p })
    return (t, robot) => {
      const u = pulsa(t, 0.15, 0.6, 2.05, 2.35); gunung.visible = u > 0.02; gunung.scale.set(0.5 + 0.5 * u, max(0.02, u), 0.5 + 0.5 * u)
      const p = tangan(robot, g), atas = p.y + 0.85
      tiang.visible = ujung.visible = u > 0.5; tiang.position.set(p.x, p.y + 0.17, p.z); ujung.position.set(p.x, atas, p.z)
      kain.forEach((m, i) => { m.visible = u > 0.5; m.position.set(p.x + 0.07 + i * 0.095, atas - 0.19 + 0.035 * sin(t * 11 - i) * (i / 4), p.z + 0.06 * sin(t * 9 - i * 0.9) * (i / 4)) })
      P.forEach((x, i) => { const v = (t / 1.2 + i / 6) % 1; x.visible = u > 0.6; x.position.set((i % 2 ? 1 : -1) * (0.55 + 0.2 * acak(i)), 0.5 + v * 1.3, 0.3 * sin(i * 2)); x.scale.setScalar(sin(PI * v)) })
    }
  },
  mancing(g) {
    const ikan = kelompok(g), badan = '#3E8FD0'
    lepas(kotak(ikan, 0.72, 0.34, 0.2, badan, { r: 0.1 })); lepas(kotak(ikan, 0.6, 0.12, 0.21, '#CFE8F7', { y: -0.1, r: 0.05 })); lepas(kotak(ikan, 0.2, 0.1, 0.05, '#FF9F2E', { x: -0.02, y: 0.2, rz: 0.25 }))
    for (const s of [-1, 1]) { lepas(bola(ikan, 0.05, '#FFFFFF', { x: 0.23, y: 0.05, z: s * 0.1 })); lepas(bola(ikan, 0.025, '#14161C', { x: 0.245, y: 0.05, z: s * 0.14 })) }
    const ekor = kelompok(ikan, -0.36, 0, 0); for (const s of [-1, 1]) lepas(kotak(ekor, 0.22, 0.12, 0.05, '#FF9F2E', { x: -0.08, y: s * 0.08, rz: -s * 0.6, r: 0.02 }))
    const kolam = lepas(silinder(g, 0.42, 0.42, 0.015, '#2F9BE0', { y: 0.009, z: 0.75, sisi: 18 })), riak = lepas(cincin(g, 0.45, 0.02, '#CFE8F7', { y: 0.03, z: 0.75, rx: PI / 2, nyala: 0.5 }))
    const air = debu(g, 0, 0.75, 0.5, 0.5, 0.75, '#8FD3FF'), strike = tulisanMelayang(g, 'STRIKE!', '#FFD23F')
    return t => {
      const loncat = antara(t, 0.5, 0.85), turunLagi = antara(t, 2.05, 2.35)
      kolam.visible = riak.visible = t < 0.9 || t > 2.05; riak.scale.setScalar(1 + 0.12 * sin(t * 14))
      ikan.visible = t > 0.5 && t < 2.35
      ikan.position.set(0, campur(campur(0.05, 1.72 + 0.11 * Math.abs(sin(T * 4 * t / 2.4)), loncat), 0.05, turunLagi) + 0.45 * sin(PI * loncat), campur(campur(0.75, 0.02, loncat), 0.75, turunLagi))
      ikan.rotation.set(0, 0, (1 - loncat) * 1.3 + 0.07 * sin(t * 22)); ekor.rotation.y = 0.6 * sin(t * 20); air(t)
      const v = pulsa(t, 0.8, 0.95, 1.7, 1.95); strike.visible = v > 0.02; strike.position.set(0, 2.3, 0); strike.scale.set(1.15 * v, 0.43 * v, 1)
    }
  },
}

const BUAT = {
  jalan(g) { const D = [debu(g, -0.25, -0.1, 0.02, 0.26, 0.2), debu(g, 0.25, -0.1, 0.32, 0.26, 0.2)]; return { atur: t => D.forEach(d => d(t % 0.6)) } },
  taruh(g, id, warna) {
    const bom = buatPetasan(warna); g.add(bom); bom.position.z = 0.55; const d = debu(g, 0, 0.55, 0.3, 0.35, 0.55)
    return { atur: t => { bom.visible = t >= 0.28; bom.scale.setScalar(0.85 + 0.35 * sin(PI * antara(t, 0.28, 0.52)) + 0.15 * naik(t, 0.28, 0.5)); d(t) } }
  },
  lempar(g, id, warna) {
    const bom = buatPetasan(warna); g.add(bom); const d = debu(g, 0, 3, 0.82, 0.4, 0.6)
    return { atur(t, robot) {
      const dari = tanganPada(robot, g, id, 'lempar', 0.46, t), u = antara(t, 0.46, 0.82)
      bom.visible = t > 0.1; bom.children.forEach((c, i) => { c.visible = i === 0 || u >= 1 })
      if (t < 0.46) { bom.position.copy(tangan(robot, g)); bom.scale.setScalar(0.6); bom.rotation.x = 0 }
      else { bom.position.set(campur(dari.x, 0, u), campur(dari.y, 0, u) + 1.2 * sin(PI * u), campur(dari.z, 3, u)); bom.scale.setScalar(campur(0.6, 1, u)); bom.rotation.x = T * u }
      d(t)
    } }
  },
  tendang(g, id, warna) {
    const bom = buatPetasan(warna); g.add(bom); const D = [0.34, 0.44, 0.54].map((a, i) => debu(g, 0, 0.6 + i * 0.55, a, 0.3, 0.3))
    return { atur(t) { const u = antara(t, 0.3, 0.68); bom.position.z = 0.65 + 2 * (1 - (1 - u) ** 2); bom.rotation.z = 0.12 * sin(u * 20) * (1 - u); D.forEach(d => d(t)) } }
  },
  ambil(g) {
    const item = buatItem('ledakan'); g.add(item); const K = Array.from({ length: 10 }, () => lepas(kotak(g, 0.05, 0.05, 0.05, '#FFE27A', { nyala: 2 })))
    return { atur(t) {
      const u = naik(t, 0.14, 0.42); item.position.set(0, campur(0.04, 0.72, u), campur(0.75, 0.1, u)); item.scale.setScalar(1 - 0.85 * u); item.rotation.y = t * 5; item.visible = t < 0.42
      const v = antara(t, 0.4, 0.78); K.forEach((m, i) => { const s = i / 10 * T; m.visible = v > 0 && v < 1; m.position.set(cos(s) * 0.7 * v, 0.9 + sin(s * 2) * 0.2 + 0.5 * v, sin(s) * 0.7 * v); m.scale.setScalar(1.4 * (1 - v)); m.rotation.set(t * 9, t * 7, 0) })
    } }
  },
  kena(g) {
    const api = buatApi({ pusat: true, lampu: false }); g.add(api); const A = Array.from({ length: 7 }, (_, i) => lepas(kotak(g, 0.16, 0.14, 0.16, i % 2 ? '#8D8A93' : '#5F5C66', { kasar: 1 })))
    return { atur(t, robot) {
      jelaga(robot, t > 0.25 ? 1 : 0); api.visible = t < 0.42; api.scale.setScalar(campur(0.3, 1.05, naik(t, 0, 0.14)) * (1 - 0.6 * naik(t, 0.26, 0.42)))
      A.forEach((m, i) => { const v = antara(t, 0.3 + i * 0.05, 1.0 + i * 0.03); m.visible = v > 0 && v < 1; m.position.set((acak(i) - 0.5) * 0.9, 0.5 + v * (0.8 + acak(i + 9) * 0.5), (acak(i + 4) - 0.5) * 0.7); m.scale.setScalar(sin(PI * v) * 1.2); m.rotation.set(v * 3, v * 2, 0) })
    } }
  },
  lambat(g) {
    const R = [0, 1].map(() => lepas(cincin(g, 0.5, 0.022, '#57B8FF', { rx: PI / 2, nyala: 1.2 }))), N = [0, 1, 2].map(() => not(g, '#57B8FF'))
    return { atur(t) {
      R.forEach((m, i) => { const v = (t / 1.5 + i / 2) % 1; m.position.y = 0.05 + v * 0.35; m.scale.setScalar(1.1 - 0.4 * v) })
      N.forEach((n, i) => { const v = (t / 1.5 + i / 3) % 1, s = v * T + i * 2; n.position.set(cos(s) * 0.55, 0.9 + v * 0.8, sin(s) * 0.55); n.scale.setScalar(sin(PI * v)) })
    } }
  },
  ditarik(g) {
    const tali = ruas(g, 0.018, '#F3F0E8'), kail = lepas(cincin(g, 0.07, 0.022, '#C9CDD6', { logam: 0.8 })), a = new THREE.Vector3(), b = new THREE.Vector3()
    return { atur(t) { const u = pulsa(t, 0, 0.12, 0.65, 0.8); a.set(0, 0.7, 0.3); b.set(0, 0.8, 2.6); const m = tali(a, b); m.visible = kail.visible = u > 0.05; kail.position.copy(a) } }
  },
  terpeleset(g) { const p = pisang(g); return { atur(t) { const u = antara(t, 0.04, 0.5); p.position.set(0.1 * u, 0.5 * sin(PI * u), 0.2 + 1.7 * (1 - (1 - u) ** 2)); p.rotation.set(u * 2 * T, u * 7, 0) } } },
  gugur(g) {
    const B = Array.from({ length: 5 }, () => lepas(kotak(g, 0.09, 0.09, 0.09, '#FFD23F', { nyala: 1.4 }))), d = debu(g, 0, -0.2, 0.68, 0.5, 0.8), p = new THREE.Vector3()
    return { atur(t, robot) {
      robot.updateMatrixWorld(true); g.worldToLocal(robot.userData.sendi.kepala.getWorldPosition(p))
      jelaga(robot, t > 0.1 ? 1 : 0)
      B.forEach((m, i) => { const s = t * 4 + i / 5 * T; m.visible = t > 0.75; m.position.set(p.x + cos(s) * 0.38, p.y + 0.42 + 0.07 * sin(s * 2), p.z + sin(s) * 0.38); m.rotation.set(s, s, 0.6) }); d(t)
    } }
  },
  pisang(g, id) {
    const p = pisang(g); const d = debu(g, 0, 2.6, 0.72, 0.3, 0.35)
    return { atur(t, robot) {
      const dari = tanganPada(robot, g, id, 'pisang', 0.46, t), u = antara(t, 0.46, 0.72)
      if (t < 0.46) { p.position.copy(tangan(robot, g)); p.rotation.set(0.5, 0, 0) } else { p.position.set(campur(dari.x, 0, u), campur(dari.y, 0, u) + 0.9 * sin(PI * u), campur(dari.z, 2.6, u)); p.rotation.set(u * T, u * 5, 0) }
      d(t)
    } }
  },
  menang(g, id, warna) {
    const W = ['#E02F34', '#FFC93D', '#35B56A', '#2F9BE0', '#FF5BA8'], K = Array.from({ length: 36 }, (_, i) => lepas(kotak(g, 0.07, 0.012, 0.05, W[i % 5], { nyala: 0.35 })))
    const khas = PIALA[id](g, warna)
    return { atur(t, robot) {
      K.forEach((m, i) => { const v = (t / 2.4 + acak(i)) % 1; m.position.set((acak(i + 40) - 0.5) * 1.9 + 0.1 * sin(v * T * 2 + i), 2.5 * (1 - v), (acak(i + 80) - 0.5) * 1.6); m.rotation.set(v * T * 2 + i, i, v * T + i) })
      khas(t, robot)
    } }
  },

  // ---------- skill ----------
  tameng(g, id, warna) {
    const { k, sisi, tutup } = buatKotakTameng(g)
    const lingkar = lepas(cincin(g, 0.66, 0.02, warna, { y: 0.03, z: 1, rx: PI / 2, nyala: 1.2 })), d = debu(g, 0, 1, 0.6, 0.45, 0.95)
    return { atur(t) {
      const u = antara(t, 0.34, 0.6), bangun = naik(t, 0.6, 0.82), roboh = naik(t, 4.32, 4.6), lewat = sin(PI * antara(t, 0.74, 0.96))
      k.visible = t > 0.32 && t < 4.6; k.position.set(0, campur(1.0, 0, u) + 0.8 * sin(PI * u), campur(-0.35, 1, u)); k.scale.setScalar(campur(0.3, 1, u)); k.rotation.set(T * u, 0, t > 3.8 && t < 4.32 ? 0.07 * sin(t * 45) : 0)
      sisi.forEach(s => { s.scale.y = max(0.02, (bangun + 0.12 * lewat) * (1 - roboh)) }); tutup.position.y = 0.82 * max(0.03, bangun * (1 - roboh)) + 0.1 * lewat
      lingkar.visible = t > 0.6 && t < 4.6; lingkar.scale.setScalar(1 + 0.05 * sin(t * 8)); d(t)
    } }
  },
  gelombang(g) {
    const aba = abaLantai(g, [[0, 1], [-1, 2], [0, 2], [1, 2], [-1, 3], [0, 3], [1, 3]], '#00C7A0'), BUSUR = 2.1
    const W = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 40, BUSUR), tembus(i % 2 ? '#F0288C' : '#00C7A0', 1)); m.rotation.set(PI / 2, 0, PI / 2 - BUSUR / 2); m.position.y = 0.5; g.add(m); return m })
    const N = Array.from({ length: 6 }, (_, i) => not(g, i % 2 ? '#FF5BA8' : '#35F2C9'))
    return { atur(t) {
      aba(t, 0.5)
      W.forEach((m, i) => { const u = antara(t, 0.5 + i * 0.12, 1.02 + i * 0.12); m.visible = u > 0 && u < 1; const r = 0.45 + 2.9 * u; m.scale.set(r, r, 5 - 3 * u); m.material.opacity = 0.95 * (1 - u * u) })
      N.forEach((n, i) => { const u = antara(t, 0.52 + i * 0.09, 1.15 + i * 0.09); n.visible = u > 0 && u < 1; n.position.set((i / 5 - 0.5) * 2.2 * u, 0.7 + 0.5 * sin(u * 9 + i), 0.5 + 2.8 * u); n.scale.setScalar(1.4 * sin(PI * u)) })
    }, sasaran: t => ({ z: 3 + 0.35 * naik(t, 0.85, 1.05), gerak: t > 0.9 ? 'lambat' : 'diam', t: t > 0.9 ? t - 0.9 : t }) }
  },
  kebal(g, id, warna) {
    const tempat = t => -1.6 + 5.2 * antara(t, 0.1, 2.4)
    const aura = kelompok(g); pendar(aura, '#FFB000', 1.6, { y: 0.65, kuat: 0.16 }); lepas(cincin(aura, 0.55, 0.035, '#FFC93D', { y: 0.04, rx: PI / 2, nyala: 1.8 }))
    const B = [1, 2, 3].map(i => { const h = hantu(id, i === 1 ? '#FFB000' : warna, 0.5 - i * 0.12); g.add(h); return h })
    const S = Array.from({ length: 12 }, (_, i) => lepas(kotak(g, 0.022, 0.022, 0.55, i % 3 ? '#FFF6C2' : '#FFC93D', { nyala: 1.6 })))
    const bom = buatPetasan('#2F72BF', 2); bom.position.z = 1.2; g.add(bom); const api = buatApi({ pusat: true, lampu: false }); api.position.z = 1.2; g.add(api)
    return { tempat, atur(t) {
      const a = pulsa(t, 0, 0.15, 2.3, 2.5), z = tempat(t)
      aura.visible = a > 0.05; aura.position.z = z; aura.scale.setScalar(a * (1 + 0.09 * sin(t * 25))); if (t > 1.95) aura.visible &&= Math.floor(t * 16) % 2 === 0   // hampir habis: berkedip
      B.forEach((h, i) => { const ta = t - 0.085 * (i + 1); h.visible = a > 0.3 && ta > 0.1; if (h.visible) { pose(h, id, 'kebal', ta); h.position.z = tempat(ta) - 0.12 * (i + 1) } })
      S.forEach((m, i) => { const v = (t * 3.2 + acak(i)) % 1; m.visible = a > 0.3; m.position.set((acak(i + 7) - 0.5) * 1.1, 0.12 + acak(i + 19) * 1.15, z - 0.3 - v * 1.5); m.scale.z = 1 - v })
      bom.visible = t < 1.35; bom.scale.setScalar(1 + 0.12 * sin(t * 22)); api.visible = t >= 1.35 && t < 1.85; api.scale.setScalar(campur(0.5, 1.15, naik(t, 1.35, 1.5)) * (1 - 0.5 * naik(t, 1.6, 1.85)))
    } }
  },
  klon(g, id) {
    const h = hantu(id, '#00B8D9', 0.6); g.add(h)
    const G = Array.from({ length: 24 }, () => lepas(kotak(g, 0.11, 0.05, 0.11, '#00D5F0', { nyala: 0.6 })))
    const pindai = lepas(cincin(g, 0.55, 0.012, '#00D5F0', { rx: PI / 2, nyala: 0.7 })), alas = lepas(cincin(g, 0.55, 0.028, '#00B8D9', { y: 0.03, rx: PI / 2, nyala: 0.6 })), sinar = ruas(g, 0.035, '#00D5F0', { nyala: 0.9 }), a = new THREE.Vector3(), b = new THREE.Vector3()
    const posKlon = t => t < 3.2 ? 3 * naik(t, 0.4, 1.75) : 0
    return { tempat: t => t < 3.2 ? 0 : 3, atur(t) {
      const z = posKlon(t), ada = t > 0.34 && t < 3.2
      const v = antara(t, 3.05, 3.6); G.forEach((m, i) => { m.visible = v > 0 && v < 1; m.position.set((acak(i) - 0.5) * (0.5 + v), 0.1 + acak(i + 30) * 1.2 + 0.3 * v, (i % 2 ? 3 : 0) + (acak(i + 60) - 0.5) * (0.5 + v)); m.scale.setScalar(sin(PI * v)) })
      h.visible = ada && !(t < 0.62 && Math.floor(t * 30) % 2); h.position.z = z
      pose(h, id, t < 1.75 && t > 0.4 ? 'jalan' : 'diam', t); h.userData.bahan.opacity = 0.55 + 0.15 * sin(t * 37)
      pindai.visible = alas.visible = ada; pindai.position.set(0, (t * 1.3) % 1.3, z); alas.position.z = z; alas.scale.setScalar(1 + 0.08 * sin(t * 9))
      a.set(0, 0.8, 0); b.set(0, 0.8, 3); sinar(a, b).visible = t > 2.95 && t < 3.45
    } }
  },
  pulih(g) {
    const R = Array.from({ length: 28 }, (_, i) => { const s = i / 28 * T; return lepas(kotak(g, 0.09, 0.035, 0.09, '#12B84C', { x: sin(s) * 0.68, y: 0.03, z: cos(s) * 0.68, ry: s, nyala: 0.6 })) })
    const P = Array.from({ length: 9 }, () => { const p = kelompok(g); lepas(kotak(p, 0.17, 0.055, 0.055, '#12B84C', { nyala: 0.55 })); lepas(kotak(p, 0.055, 0.17, 0.055, '#12B84C', { nyala: 0.55 })); return p })
    const sinar = pendar(g, '#22C55E', 2, { y: 0.55, kuat: 0.14 }), ledak = lepas(cincin(g, 0.68, 0.04, '#2BD566', { y: 0.08, rx: PI / 2, nyala: 0.8 })), teks = tulisanMelayang(g, '+25 HP', '#7CFF9E')
    return { atur(t) {
      const isi = antara(t, 0.15, 2.05), a = pulsa(t, 0.1, 0.4, 2.3, 2.55)
      R.forEach((m, i) => { m.visible = t < 2.1 && i / 28 <= isi })
      P.forEach((p, i) => { const v = (t * 0.75 + i / 9) % 1, s = i * 2.4; p.visible = a > 0.2; p.position.set(sin(s) * (0.45 + 0.2 * acak(i)), 0.15 + v * 1.4, cos(s) * (0.45 + 0.2 * acak(i))); p.scale.setScalar(sin(PI * v) * a); p.rotation.y = -PI / 4 })
      sinar.material.opacity = 0.16 * a * (1 + 0.25 * sin(t * 6))
      const v = antara(t, 2.08, 2.5); ledak.visible = v > 0 && v < 1; ledak.scale.setScalar(1 + 1.1 * v); ledak.position.y = 0.08 + v * 0.7
      teks.visible = t > 2.08; teks.position.set(0, 1.5 + 0.2 * naik(t, 2.08, 2.6), 0); teks.material.opacity = 1 - naik(t, 2.45, 2.62)
    } }
  },
  pancing(g) {
    const aba = abaLantai(g, [[0, 1], [0, 2], [0, 3]], '#1E90FF'), joran = ruas(g, 0.022, '#8A5A2B'), tali = ruas(g, 0.009, '#F3F0E8'), gagang = ruas(g, 0.04, '#2B2E37')
    const kail = kelompok(g); lepas(bola(kail, 0.085, '#E5433D')); lepas(silinder(kail, 0.088, 0.088, 0.055, '#F3F0E8')); lepas(cincin(kail, 0.075, 0.02, '#C9CDD6', { y: -0.13, logam: 0.8 }))
    const percik = debu(g, 0, 3, 0.8, 0.35, 0.55, '#FFF3B0'), ujung = new THREE.Vector3(), pangkal = new THREE.Vector3(), tengah = new THREE.Vector3()
    const sasaranZ = t => 3 - 2 * naik(t, 1.0, 1.65)
    return { atur(t, robot) {
      const p = tangan(robot, g), miring = t < 0.4 ? campur(0, -1.15, naik(t, 0, 0.34)) : t < 0.95 ? campur(-1.15, 1.15, naik(t, 0.4, 0.56)) : campur(1.15, 0.25, naik(t, 0.95, 1.1)) + 0.09 * sin(t * 24) * (t < 1.65 ? 1 : 0)
      const ada = t > 0.04 && t < 1.9
      ujung.set(p.x, p.y + cos(miring) * 1.15, p.z + sin(miring) * 1.15); pangkal.set(p.x, p.y - cos(miring) * 0.2, p.z - sin(miring) * 0.2)
      joran(pangkal, ujung).visible = ada; tengah.copy(pangkal).lerp(ujung, 0.2); gagang(pangkal, tengah).visible = ada
      const lempar = antara(t, 0.46, 0.8)
      if (t < 0.46 || t > 1.68) kail.position.set(ujung.x, ujung.y - 0.35, ujung.z)
      else if (t < 0.8) kail.position.set(campur(ujung.x, 0, lempar), campur(ujung.y - 0.35, 0.75, lempar) + 0.55 * sin(PI * lempar), campur(ujung.z, 3, lempar))
      else kail.position.set(0, 0.75, sasaranZ(t) - 0.25 * naik(t, 0.8, 0.95))
      tali(ujung, kail.position).visible = ada; kail.visible = ada; aba(t, 0.4); percik(t)
    }, sasaran: t => ({ z: sasaranZ(t), gerak: t > 0.86 && t < 1.68 ? 'ditarik' : 'diam', t: t > 0.86 && t < 1.68 ? (t - 0.86) * 0.97 : t }) }
  },
}

export function buatEfek(nama, id, warna) {
  const objek = kelompok(null)
  return BUAT[nama] ? { objek, ...BUAT[nama](objek, id, warna) } : { objek, atur() {} }
}
export { GERAK }
