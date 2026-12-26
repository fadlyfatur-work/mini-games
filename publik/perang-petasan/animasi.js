// Gerakan robot sebagai fungsi waktu: pose(robot, id, nama, t) selalu memberi sikap yang sama untuk t yang sama,
// jadi bisa dipakai permainan, diputar ulang, dan direkam jadi GIF. Hanya sendi yang diubah; posisi robot di arena tetap urusan permainan.
export const SENDI = ['badan', 'atas', 'kepala', 'bahuKi', 'bahuKa', 'sikuKi', 'sikuKa', 'kakiKi', 'kakiKa', 'ekor']   // ekor: part belakang khas (tas, joran, ikat kepala, mik, speaker)
export const SKILL = { paket: 'tameng', horeg: 'gelombang', pelari: 'kebal', streamer: 'klon', pendaki: 'pulih', mancing: 'pancing' }

/** lama dalam detik. ulang: berputar terus. tetap: bertahan di sikap terakhir. aba: aba-aba sebelum skill berdampak. jauh: gerakannya sampai beberapa kotak. */
export const GERAK = {
  diam: { nama: 'Diam', lama: 2, ulang: true },
  jalan: { nama: 'Jalan', lama: 0.6, ulang: true },
  taruh: { nama: 'Taruh petasan', lama: 0.6 },
  lempar: { nama: 'Lempar petasan', lama: 0.9, jauh: true },
  tendang: { nama: 'Tendang petasan', lama: 0.7, jauh: true },
  ambil: { nama: 'Ambil item', lama: 0.8 },
  kena: { nama: 'Kena ledakan', lama: 1.2 },
  lambat: { nama: 'Lambat', lama: 1.5, ulang: true },
  ditarik: { nama: 'Ditarik pancing', lama: 0.8, jauh: true },
  terpeleset: { nama: 'Terpeleset kulit pisang', lama: 1.3, jauh: true },
  gugur: { nama: 'Gugur', lama: 1.6, tetap: true },
  pisang: { nama: 'Lempar kulit pisang', lama: 0.8, jauh: true },
  menang: { nama: 'Menang', lama: 2.4, ulang: true, tinggi: true },
  tameng: { nama: 'Kotak tameng', lama: 4.6, aba: 0.4 },
  gelombang: { nama: 'Gelombang suara', lama: 1.6, aba: 0.5 },
  kebal: { nama: 'Lari kebal', lama: 2.5 },
  klon: { nama: 'Klon hologram', lama: 4.4 },
  pulih: { nama: 'Healing', lama: 2.6 },
  pancing: { nama: 'Tarik pancing', lama: 2, aba: 0.4 },
}

const { sin, cos, abs, max, min, floor, PI } = Math, T = PI * 2
/** 0 sebelum a, 1 sesudah b, halus di antaranya. */
export const naik = (t, a, b) => { const u = min(1, max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
/** Naik dari a ke b, tahan, turun dari c ke d. */
export const pulsa = (t, a, b, c, d) => naik(t, a, b) * (1 - naik(t, c, d))
const busur = (t, a, b) => t > a && t < b ? sin(PI * (t - a) / (b - a)) : 0

function sikapAsal(robot) {
  const S = robot.userData.sendi
  robot.userData.asal ??= { sendi: SENDI.map(n => S[n] && { p: S[n].position.toArray(), r: [S[n].rotation.x, S[n].rotation.y, S[n].rotation.z], s: S[n].scale.toArray() }), tapak: (S.tapak ?? []).map(m => m.position.z) }
  const { sendi, tapak } = robot.userData.asal
  SENDI.forEach((n, i) => { const o = S[n], a = sendi[i]; if (!o) return; o.position.set(...a.p); o.rotation.set(...a.r); o.scale.set(...a.s); o.visible = true })
  tapak.forEach((z, i) => { S.tapak[i].position.z = z })
}

/** Tambahkan ke sikap asal. */
function ubah(S, n, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 }) {
  const o = S[n]; if (!o) return
  o.position.set(o.position.x + x, o.position.y + y, o.position.z + z)
  o.rotation.set(o.rotation.x + rx, o.rotation.y + ry, o.rotation.z + rz)
  o.scale.set(o.scale.x * sx, o.scale.y * sy, o.scale.z * sz)
}
/** Kedua lengan sekaligus. buka: menjauh dari badan. rx negatif: tangan ke depan lalu ke atas. */
const lengan = (S, { rx = 0, buka = 0, siku = 0 }) => { ubah(S, 'bahuKi', { rx, rz: -buka }); ubah(S, 'bahuKa', { rx, rz: buka }); ubah(S, 'sikuKi', { rx: siku }); ubah(S, 'sikuKa', { rx: siku }) }
const tapakJalan = (S, jarak) => S.tapak?.forEach(m => { m.position.z = (((m.position.z + jarak + 0.275) % 0.55) + 0.55) % 0.55 - 0.275 })

/** Gaya menang tiap robot, terkait skill atau sifatnya. Semuanya berputar tiap 2,4 detik; w = sudut putaran itu. */
const MENANG = {
  paket(S, t, w) {   // juggling paket, lalu berputar di roda tanknya
    const a = sin(4 * w); ubah(S, 'bahuKi', { rx: -1.25 - 0.65 * a }); ubah(S, 'bahuKa', { rx: -1.25 + 0.65 * a }); ubah(S, 'sikuKi', { rx: -0.3 }); ubah(S, 'sikuKa', { rx: -0.3 })
    ubah(S, 'badan', { ry: T * naik(t, 1.7, 2.3), y: 0.04 * abs(sin(4 * w)) }); ubah(S, 'atas', { rz: 0.07 * sin(2 * w) }); ubah(S, 'kepala', { rx: -0.22, ry: 0.25 * sin(2 * w) }); ubah(S, 'ekor', { sy: 1 + 0.12 * abs(sin(4 * w)) }); tapakJalan(S, 0.55 * t / 0.6)
  },
  horeg(S, t, w) {   // nge-DJ: satu tangan ke headphone, satu tangan menghentak, speaker ikut berdentum
    const ketuk = max(0, sin(8 * w))
    ubah(S, 'bahuKi', { rz: -2.5, rx: -0.3 }); ubah(S, 'sikuKi', { rx: -1.4 }); ubah(S, 'bahuKa', { rx: -1.5 - 1.2 * abs(sin(4 * w)), rz: 0.35 }); ubah(S, 'sikuKa', { rx: -0.4 })
    ubah(S, 'badan', { y: 0.07 * ketuk, ry: 0.3 * sin(w) }); ubah(S, 'atas', { rz: 0.1 * sin(4 * w) }); ubah(S, 'kepala', { rx: 0.3 * ketuk }); ubah(S, 'ekor', { sx: 1 + 0.22 * ketuk, sy: 1 + 0.22 * ketuk, sz: 1 + 1.1 * ketuk })
    ubah(S, 'kakiKi', { y: 0.06 * max(0, sin(4 * w)) }); ubah(S, 'kakiKa', { y: 0.06 * max(0, -sin(4 * w)) })
  },
  pelari(S, t, w) {   // satu putaran kemenangan, lalu angkat piala sambil melompat
    const u = naik(t, 0, 1.45), a = T * u, lari = pulsa(t, 0, 0.18, 1.3, 1.48), angkat = pulsa(t, 1.45, 1.7, 2.15, 2.4), ayun = sin(T * 4 * t) * lari
    ubah(S, 'badan', { x: 0.42 * sin(a), z: 0.42 * (cos(a) - 1), ry: a + PI / 2 * lari, y: 0.08 * abs(ayun) + 0.22 * max(0, sin(T * (t - 1.7) / 0.45)) * angkat })
    ubah(S, 'atas', { rx: 0.4 * lari }); ubah(S, 'kakiKi', { rx: 1.1 * ayun }); ubah(S, 'kakiKa', { rx: -1.1 * ayun }); ubah(S, 'ekor', { rx: 0.9 * lari })
    ubah(S, 'bahuKi', { rx: -1.3 * ayun - 2.9 * angkat, rz: -0.25 * angkat }); ubah(S, 'bahuKa', { rx: 1.3 * ayun - 2.9 * angkat, rz: 0.25 * angkat }); ubah(S, 'kepala', { rx: -0.2 * angkat })
  },
  streamer(S, t, w) {   // joget siaran bareng dua hologramnya
    const a = sin(4 * w)
    ubah(S, 'bahuKi', { rz: -1.2 - 1.3 * max(0, a), rx: -0.3 }); ubah(S, 'bahuKa', { rz: 1.2 + 1.3 * max(0, -a), rx: -0.3 }); ubah(S, 'sikuKi', { rx: -0.5 }); ubah(S, 'sikuKa', { rx: -0.5 })
    ubah(S, 'badan', { x: 0.1 * sin(2 * w), y: 0.09 * abs(a), ry: 0.35 * sin(2 * w) }); ubah(S, 'kepala', { rz: 0.24 * a }); ubah(S, 'kakiKi', { rz: -0.3 * max(0, -a) }); ubah(S, 'kakiKa', { rz: 0.3 * max(0, a) }); ubah(S, 'atas', { sy: 1 + 0.05 * cos(8 * w) })
  },
  pendaki(S, t, w) {   // puncak gunung muncul di bawah kaki, bendera diangkat
    const naikPuncak = pulsa(t, 0.15, 0.6, 2.05, 2.35), lompat = pulsa(t, 0.6, 0.75, 0.8, 0.95)
    ubah(S, 'badan', { y: 0.46 * naikPuncak + 0.16 * lompat, ry: 0.22 * sin(w) }); ubah(S, 'bahuKa', { rx: -2.75 * naikPuncak, rz: 0.35 * naikPuncak }); ubah(S, 'sikuKa', { rx: -0.2 * naikPuncak })
    ubah(S, 'bahuKi', { rz: -0.7 * naikPuncak }); ubah(S, 'sikuKi', { rz: 1.2 * naikPuncak }); ubah(S, 'kakiKa', { rx: -0.7 * naikPuncak, y: 0.07 * naikPuncak }); ubah(S, 'kepala', { rx: -0.2 * naikPuncak, ry: 0.3 * sin(2 * w) }); ubah(S, 'ekor', { rz: 0.05 * sin(3 * w) })
  },
  mancing(S, t, w) {   // STRIKE: tarik kuat-kuat, ikan raksasa diangkat di atas kepala
    const tarik = pulsa(t, 0, 0.2, 0.45, 0.62), angkat = pulsa(t, 0.55, 0.85, 2.05, 2.35), gulung = sin(T * 7 * t) * tarik
    lengan(S, { rx: -1.1 * tarik - 3 * angkat, buka: 0.32 * angkat, siku: -0.25 * angkat }); ubah(S, 'sikuKi', { rx: 0.4 * gulung }); ubah(S, 'atas', { rx: -0.3 * tarik - 0.08 * angkat })
    ubah(S, 'badan', { y: -0.06 * tarik + 0.11 * abs(sin(4 * w)) * angkat, z: -0.1 * tarik, ry: 0.22 * sin(2 * w) * angkat }); ubah(S, 'kakiKa', { rx: -0.35 * tarik }); ubah(S, 'kepala', { rz: 0.16 * sin(4 * w) * angkat, rx: -0.2 * angkat })
  },
}

const POSE = {
  diam(S, t, id) {
    const w = T * t / 2, ketuk = max(0, sin(4 * w))
    ubah(S, 'atas', { sy: 1 + 0.018 * sin(w) }); ubah(S, 'kepala', { ry: 0.22 * sin(w) }); lengan(S, { buka: 0.07 + 0.05 * sin(w) })
    if (id === 'paket') ubah(S, 'kepala', { ry: 0.3 * sin(w) })
    if (id === 'horeg') { ubah(S, 'kepala', { rx: 0.16 * ketuk }); ubah(S, 'ekor', { sx: 1 + 0.09 * ketuk, sy: 1 + 0.09 * ketuk, sz: 1 + 0.5 * ketuk }) }
    if (id === 'pelari') { ubah(S, 'badan', { y: 0.03 * abs(sin(2 * w)) }); ubah(S, 'bahuKi', { rx: 0.35 * sin(2 * w) }); ubah(S, 'bahuKa', { rx: -0.35 * sin(2 * w) }); ubah(S, 'ekor', { rx: 0.15 * sin(3 * w) }) }
    if (id === 'streamer') { ubah(S, 'kepala', { rz: 0.11 * sin(w) }); ubah(S, 'sikuKa', { rx: -0.18 * max(0, sin(3 * w)) }) }
    if (id === 'pendaki') { ubah(S, 'atas', { rz: 0.05 * sin(w) }); ubah(S, 'ekor', { rz: -0.04 * sin(w + 1) }) }
    if (id === 'mancing') ubah(S, 'ekor', { rz: 0.09 * sin(w), rx: 0.05 * sin(2 * w) })
  },
  jalan(S, t, id) {
    const w = T * t / 0.6
    if (id === 'paket') { tapakJalan(S, 0.55 * t / 0.6); ubah(S, 'atas', { rz: 0.06 * sin(w), rx: 0.08 }); ubah(S, 'badan', { y: 0.015 * abs(sin(2 * w)) }); lengan(S, { rx: 0.12 * sin(w), buka: 0.06 }); return }
    ubah(S, 'kakiKi', { rx: 0.65 * sin(w), y: 0.07 * max(0, cos(w)) }); ubah(S, 'kakiKa', { rx: -0.65 * sin(w), y: 0.07 * max(0, -cos(w)) })
    ubah(S, 'badan', { y: 0.05 * abs(sin(w)) }); ubah(S, 'atas', { ry: 0.1 * sin(w), rz: 0.04 * sin(w) })
    ubah(S, 'bahuKi', { rx: -0.7 * sin(w) }); ubah(S, 'bahuKa', { rx: 0.7 * sin(w) }); ubah(S, 'ekor', { rx: 0.08 * sin(2 * w) })
    if (id === 'horeg') ubah(S, 'atas', { rz: 0.06 * sin(w) })
    if (id === 'streamer') ubah(S, 'kepala', { rz: 0.09 * sin(w) })
  },
  taruh(S, t) {
    const a = pulsa(t, 0, 0.22, 0.34, 0.6)
    ubah(S, 'atas', { rx: 0.6 * a }); ubah(S, 'badan', { y: -0.07 * a }); ubah(S, 'kakiKi', { rx: -0.35 * a }); ubah(S, 'kakiKa', { rx: 0.35 * a })
    lengan(S, { rx: -1.15 * a, siku: -0.2 * a }); ubah(S, 'kepala', { rx: 0.15 * a })
  },
  lempar(S, t) {
    const siap = pulsa(t, 0, 0.3, 0.36, 0.46), lepas = pulsa(t, 0.36, 0.48, 0.6, 0.9)
    ubah(S, 'bahuKa', { rx: -3.3 * siap - 1.25 * lepas, rz: 0.15 * siap }); ubah(S, 'sikuKa', { rx: -0.7 * siap + 0.25 * lepas }); ubah(S, 'bahuKi', { rx: -0.9 * siap + 0.5 * lepas })
    ubah(S, 'atas', { rx: -0.28 * siap + 0.4 * lepas, ry: -0.4 * siap + 0.3 * lepas }); ubah(S, 'kakiKa', { rx: 0.3 * siap }); ubah(S, 'badan', { z: 0.1 * lepas, y: 0.06 * busur(t, 0.36, 0.58) })
  },
  tendang(S, t, id) {
    const tarik = pulsa(t, 0, 0.2, 0.22, 0.32), sepak = pulsa(t, 0.22, 0.32, 0.44, 0.7)
    if (id === 'paket') { ubah(S, 'badan', { z: -0.14 * tarik + 0.34 * sepak }); ubah(S, 'atas', { rx: -0.15 * tarik + 0.3 * sepak }); tapakJalan(S, 0.2 * sepak); lengan(S, { rx: 0.5 * tarik - 0.8 * sepak }); return }
    ubah(S, 'kakiKa', { rx: 0.75 * tarik - 1.45 * sepak, y: 0.05 * sepak }); ubah(S, 'atas', { rx: 0.18 * tarik - 0.28 * sepak })
    ubah(S, 'bahuKi', { rx: -0.8 * sepak, rz: -0.3 * sepak }); ubah(S, 'bahuKa', { rx: 0.8 * sepak, rz: 0.3 * sepak }); ubah(S, 'badan', { z: 0.08 * sepak })
  },
  ambil(S, t) {
    const a = pulsa(t, 0, 0.2, 0.5, 0.8)
    ubah(S, 'badan', { y: 0.24 * busur(t, 0.05, 0.5) }); lengan(S, { buka: 2.2 * a, siku: -0.2 * a }); ubah(S, 'kepala', { rx: -0.25 * a }); ubah(S, 'atas', { sy: 1 + 0.07 * a, sx: 1 - 0.03 * a })
  },
  kena(S, t) {
    const jatuh = pulsa(t, 0, 0.2, 0.8, 1.2), a = pulsa(t, 0, 0.12, 0.55, 1.05)
    ubah(S, 'badan', { z: -0.35 * jatuh, y: 0.4 * busur(t, 0, 0.55), ry: T * naik(t, 0, 0.6) })
    ubah(S, 'atas', { rx: -0.35 * a }); lengan(S, { rx: -0.6 * a, buka: 1.7 * a }); ubah(S, 'kakiKi', { rx: -0.6 * a }); ubah(S, 'kakiKa', { rx: 0.4 * a })
    ubah(S, 'kepala', { rz: 0.3 * sin(17 * t) * pulsa(t, 0.45, 0.65, 0.95, 1.2) })
    if (S.badan && t > 0.6 && t < 1.15) S.badan.visible = floor(t * 16) % 2 === 0   // kedip: sedang kebal sesudah kena
  },
  lambat(S, t, id) {
    const w = T * t / 1.5
    ubah(S, 'atas', { rx: 0.17 }); ubah(S, 'kepala', { rx: 0.13 + 0.08 * sin(w), rz: 0.14 * sin(w) }); ubah(S, 'badan', { y: 0.025 * abs(sin(w)) }); lengan(S, { rx: 0.22 * sin(w) - 0.1 })
    if (id === 'paket') return tapakJalan(S, 0.55 * t / 1.5)
    ubah(S, 'kakiKi', { rx: 0.35 * sin(w) }); ubah(S, 'kakiKa', { rx: -0.35 * sin(w) })
  },
  ditarik(S, t) {
    const a = pulsa(t, 0, 0.12, 0.65, 0.8)
    ubah(S, 'badan', { rx: 0.4 * a, y: 0.14 * a }); ubah(S, 'kakiKi', { rx: 0.75 * a + 0.15 * sin(30 * t) * a }); ubah(S, 'kakiKa', { rx: 0.75 * a - 0.15 * sin(30 * t) * a })
    lengan(S, { rx: -1.9 * a, buka: 0.25 * a }); ubah(S, 'kepala', { rx: -0.4 * a })
  },
  terpeleset(S, t) {
    const j = pulsa(t, 0, 0.28, 0.85, 1.25)
    ubah(S, 'badan', { rx: -1.35 * j, y: 0.4 * busur(t, 0, 0.36) + 0.28 * j, z: 0.45 * j }); ubah(S, 'kakiKi', { rx: -0.7 * j }); ubah(S, 'kakiKa', { rx: -0.3 * j })
    lengan(S, { rx: -2.2 * j, buka: 0.5 * j }); ubah(S, 'kepala', { rx: 0.35 * j, rz: 0.25 * sin(14 * t) * pulsa(t, 0.4, 0.55, 0.8, 1) })
  },
  gugur(S, t) {
    const j = naik(t, 0.15, 0.7), pantul = t > 0.7 ? 0.1 * abs(sin((t - 0.7) * 13)) * (1 - naik(t, 0.7, 1.25)) : 0
    ubah(S, 'badan', { rx: -1.45 * j, y: 0.3 * j + 0.35 * busur(t, 0, 0.4) + pantul, z: 0.45 * j })
    lengan(S, { rx: -0.4 * j, buka: 1.5 * j }); ubah(S, 'kakiKi', { rx: -0.25 * j, rz: -0.2 * j }); ubah(S, 'kakiKa', { rx: -0.1 * j, rz: 0.2 * j }); ubah(S, 'kepala', { ry: 0.5 * j, rz: 0.2 * j })
  },
  pisang(S, t) {
    const siap = pulsa(t, 0, 0.28, 0.34, 0.44), lepas = pulsa(t, 0.34, 0.46, 0.56, 0.8)
    ubah(S, 'bahuKa', { rx: 1.3 * siap - 2.1 * lepas }); ubah(S, 'sikuKa', { rx: -0.3 * siap }); ubah(S, 'atas', { ry: -0.35 * siap + 0.25 * lepas, rx: 0.2 * siap - 0.1 * lepas })
    ubah(S, 'kepala', { rz: 0.25 * lepas }); ubah(S, 'badan', { y: 0.12 * busur(t, 0.34, 0.62) })
  },
  menang(S, t, id) { MENANG[id](S, t, T * t / 2.4) },

  // ---------- skill ----------
  tameng(S, t) {   // tepuk tas, lalu ayun dua tangan: kotak terlempar ke depan dan berdiri
    const ambil = pulsa(t, 0, 0.18, 0.22, 0.34), lempar = pulsa(t, 0.26, 0.4, 0.55, 0.8)
    lengan(S, { rx: -3.1 * ambil - 1.5 * lempar, buka: 0.3 * ambil, siku: -0.8 * ambil })
    ubah(S, 'atas', { rx: -0.25 * ambil + 0.4 * lempar }); ubah(S, 'ekor', { sx: 1 + 0.3 * ambil, sy: 1 + 0.3 * ambil, sz: 1 + 0.3 * ambil }); ubah(S, 'badan', { y: -0.05 * lempar })
    ubah(S, 'kepala', { ry: 0.35 * sin(t * 2.4) * pulsa(t, 0.8, 1.2, 4, 4.5) })
  },
  gelombang(S, t) {   // ancang-ancang 0,5 detik, lalu dada speaker menghentak
    const siap = pulsa(t, 0, 0.36, 0.46, 0.54), letup = pulsa(t, 0.46, 0.55, 1.05, 1.5), getar = sin(62 * t)
    ubah(S, 'atas', { rx: -0.38 * siap + 0.3 * letup, rz: 0.035 * getar * siap }); ubah(S, 'badan', { y: -0.07 * siap + 0.04 * letup * abs(sin(19 * t)), z: -0.12 * letup })
    lengan(S, { rx: 0.9 * siap - 0.35 * letup, buka: 0.4 * siap + 1.35 * letup, siku: -0.6 * siap })
    const k = siap * 0.12 + letup * (0.45 + 0.3 * getar)
    ubah(S, 'ekor', { sx: 1 + k, sy: 1 + k, sz: 1 + 2 * k }); ubah(S, 'kepala', { rx: 0.25 * siap - 0.3 * letup })
  },
  kebal(S, t, id) {   // lari sangat condong dengan kaki secepat baling-baling
    const a = pulsa(t, 0, 0.15, 2.3, 2.5), w = T * 4.5 * t, ayun = sin(w) * a
    ubah(S, 'atas', { rx: 0.5 * a }); ubah(S, 'badan', { y: 0.09 * abs(sin(w)) * a })
    ubah(S, 'kakiKi', { rx: 1.15 * ayun, y: 0.1 * max(0, cos(w)) * a }); ubah(S, 'kakiKa', { rx: -1.15 * ayun, y: 0.1 * max(0, -cos(w)) * a })
    ubah(S, 'bahuKi', { rx: -1.35 * ayun }); ubah(S, 'bahuKa', { rx: 1.35 * ayun }); ubah(S, 'kepala', { rx: -0.25 * a }); ubah(S, 'ekor', { rx: (1 + 0.3 * sin(3 * w)) * a })
    if (id === 'paket') tapakJalan(S, t * 2)
  },
  klon(S, t) {   // sentuh headset (klon keluar), lalu 3 detik kemudian berkedip-gepeng saat bertukar tempat
    const sentuh = pulsa(t, 0, 0.15, 0.4, 0.62), ganti = pulsa(t, 2.95, 3.2, 3.2, 3.5), gaya = pulsa(t, 3.45, 3.65, 4.1, 4.4)
    ubah(S, 'bahuKi', { rz: -2.35 * sentuh, rx: -0.3 * sentuh }); ubah(S, 'sikuKi', { rx: -1.5 * sentuh }); ubah(S, 'kepala', { rz: 0.22 * sentuh - 0.18 * gaya })
    ubah(S, 'bahuKa', { rz: 2.2 * gaya, rx: -0.4 * gaya }); ubah(S, 'badan', { sx: 1 - 0.85 * ganti, sz: 1 - 0.85 * ganti, sy: 1 + 0.4 * ganti, y: 0.14 * busur(t, 3.45, 3.85) })
    if (S.badan && ganti > 0.45) S.badan.visible = floor(t * 34) % 2 === 0
  },
  pulih(S, t) {   // duduk bersila 2 detik, lalu melompat segar
    const a = pulsa(t, 0, 0.3, 1.95, 2.2), c = pulsa(t, 2.05, 2.22, 2.35, 2.6)
    ubah(S, 'badan', { y: -0.17 * a + 0.26 * busur(t, 2.05, 2.5) }); ubah(S, 'kakiKi', { rx: -1.45 * a, rz: -0.35 * a, y: 0.05 * a }); ubah(S, 'kakiKa', { rx: -1.45 * a, rz: 0.35 * a, y: 0.05 * a })
    lengan(S, { rx: -0.85 * a, siku: -0.95 * a, buka: 2.3 * c }); ubah(S, 'atas', { sy: 1 + 0.035 * sin(T * t) * a }); ubah(S, 'kepala', { rx: (0.16 + 0.1 * sin(T * t)) * a - 0.25 * c }); ubah(S, 'ekor', { rx: -0.08 * a })
  },
  pancing(S, t) {   // ayun joran ke belakang (aba-aba), lempar, lalu gulung sambil mundur
    const aba = pulsa(t, 0, 0.34, 0.4, 0.5), lempar = pulsa(t, 0.4, 0.52, 0.8, 0.95), tarik = pulsa(t, 0.86, 1.02, 1.6, 2), gulung = sin(24 * t) * tarik
    ubah(S, 'bahuKa', { rx: -3.1 * aba - 1.35 * lempar - 1.15 * tarik }); ubah(S, 'sikuKa', { rx: -0.6 * aba - 0.4 * tarik }); ubah(S, 'bahuKi', { rx: -0.9 * lempar - 1 * tarik + 0.25 * gulung }); ubah(S, 'sikuKi', { rx: -0.6 * tarik })
    ubah(S, 'atas', { rx: -0.32 * aba + 0.34 * lempar - 0.3 * tarik, ry: -0.25 * aba }); ubah(S, 'badan', { z: -0.14 * tarik, y: 0.015 * gulung })
    ubah(S, 'kakiKa', { rx: -0.3 * tarik }); ubah(S, 'kepala', { rx: -0.15 * aba })
    if (S.ekor && t > 0.04 && t < 1.9) S.ekor.visible = false   // joran pindah dari punggung ke tangan (digambar oleh efeknya)
  },
}

/** Adegan ledakan (isi adegannya di adegan-ledak.js). */
export const LEDAK = {
  'ledak-sumbu': { nama: 'Sumbu, menghindar, meledak', lama: 5.6 },
  'ledak-hancur': { nama: 'Api tertahan pagar dan tumpukan', lama: 3 },
  'ledak-rantai': { nama: 'Ledakan berantai', lama: 4 },
  'ledak-kena': { nama: 'Kena ledakan lalu kebal', lama: 6.6 },
  'ledak-gugur': { nama: 'Gugur lalu pindah ke pinggir', lama: 4.8 },
  'ledak-armor': { nama: 'Armor menahan ledakan', lama: 2.8 },
  'ledak-tahan': { nama: 'Kotak tameng menahan api', lama: 3 },
  'ledak-klonpecah': { nama: 'Klon terkena ledakan', lama: 2.8 },
  'ledak-batal': { nama: 'Healing batal terkena ledakan', lama: 3.4 },
}

/** Tukar muka biasa dengan mata silang dan mulut sedih. */
export function mukaSedih(robot, ya) {
  const m = robot.userData.sendi.kepala?.userData.muka
  if (m) { m[0].visible = !ya; m[1].visible = ya }
}

/** Atur sikap robot (dari buatRobot) untuk gerakan `nama` pada detik ke-t. */
export function pose(robot, id, nama, t) {
  const g = GERAK[nama]; sikapAsal(robot); mukaSedih(robot, nama === 'gugur')
  if (g.ulang) t = ((t % g.lama) + g.lama) % g.lama
  else if (g.tetap) t = min(t, g.lama)
  else if (t >= g.lama || t <= 0) return
  POSE[nama](robot.userData.sendi, t, id)
}
