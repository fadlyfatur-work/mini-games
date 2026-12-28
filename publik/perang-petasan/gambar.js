// Adegan 3D yang dipakai TV dan HP. Benda di lantai selalu disamakan dengan potret dari server;
// kejadian hanya memicu yang sesaat: ledakan, gerakan, tulisan, motor lewat, dan reaksi penonton.
import { batasGeser, IKUT, intip, penuh } from './kamera.js'
import * as THREE from 'three'
import { RoomEnvironment } from '/ular-tangga/vendor/RoomEnvironment.js'
import { bahayaSempit, tertutup } from './akhir.js'
import { jelaga, buatEfek, buatKotakTameng, hantu, pisang, tulisanMelayang } from './efek-gerak.js'
import { kuatJelaga, ledakan, LEBAR, muncul, SUMBU, TINGGI } from './aturan.js'
import { buatBahaya, buatPetasan } from './efek.js'
import { barHP, buatLedakan } from './efek-ledak.js'
import { mukaSedih, pose } from './animasi.js'
import { ARENA, buatArena, buatMotor } from './arena.js'
import { cincin, pendar } from './bentuk.js'
import { pasangCahaya } from './cahaya.js'
import { satukan } from './gabung.js'
import { buatItem } from './item.js'
import { buatRobot, penanda, ROBOT } from './robot.js'
import { buatJejak, putarHalus } from './sinkron.js'
import { LAMA_GUGUR, pilihGerak } from './tampil.js'

const PETAK = LEBAR * TINGGI
const RAGAM_LEDAKAN = 8   // bentuk acak ledakan dipakai bergiliran, supaya isi kartu grafis tidak terus bertambah
const LAMA_LEDAKAN = 1.7, LAMA_TEKS = 0.9, LAMA_MOTOR = 1.2, LAMA_LEMPAR = 0.35   // detik
const EFEK = ['gelombang', 'pancing', 'pulih', 'kena', 'gugur', 'menang', 'lambat', 'terpeleset', 'ditarik']
const DIAM_DI_TEMPAT = ['gelombang', 'pancing']   // efeknya tertinggal di tempat skill dipakai
const warnaRobot = id => ROBOT.find(r => r.id === id).warna
const tanpaBayang = o => { o.traverse(m => { m.castShadow = false }); return o }
const arah4 = h => (Math.abs(Math.sin(h)) >= Math.abs(Math.cos(h)) ? Math.sign(Math.sin(h)) * Math.PI / 2 : Math.cos(h) >= 0 ? 0 : Math.PI)

/** Banyak salinan satu benda kecil dengan sedikit panggilan gambar. Hasilnya atur(daftar [x, z]). */
function salinan(induk, contoh, maks) {
  const M = satukan(contoh).children.map(m => {
    const n = new THREE.InstancedMesh(m.geometry, m.material, maks); n.count = 0; n.frustumCulled = false; n.renderOrder = m.renderOrder; induk.add(n); return n
  })
  const t = new THREE.Matrix4()
  return daftar => M.forEach(n => { daftar.forEach(([x, z], i) => n.setMatrixAt(i, t.makeTranslation(x + 0.5, 0, z + 0.5))); n.count = daftar.length; n.instanceMatrix.needsUpdate = true })
}
/** Samakan isi peta benda dengan daftar di potret. */
function samakan(peta, daftar, kunci, buat, induk) {
  const ada = new Set()
  for (const x of daftar) {
    const k = kunci(x); ada.add(k)
    let o = peta.get(k)
    if (!o) { o = buat(x); peta.set(k, o); induk.add(o.objek) }
    o.data = x
  }
  for (const [k, o] of peta) if (!ada.has(k)) { induk.remove(o.objek); peta.delete(k) }
}

/** ringan: untuk HP, piksel, bayangan, dan serpihan lebih hemat. */
export function buatAdegan(canvas, { ringan = false, arena = ARENA[0].id } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  r.setPixelRatio(Math.min(ringan ? 1.5 : 2, devicePixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08
  // gerak hiasan (penonton, guncangan, joget pemenang) berhenti bila perangkat meminta gerak dikurangi
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches
  // arena tidak bergerak: bayangannya dihitung hanya saat tumpukan berubah; yang bergerak memakai bayangan bulat di kakinya
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true
  const s = new THREE.Scene()
  s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture
  // tiap arena dibuat sekali (beserta lampunya) lalu dipasang bergantian
  const dibuat = new Map()
  let a = null
  function pasangArena(id) {
    let baru = dibuat.get(id)
    if (baru && baru === a) return
    if (!baru) {
      const lain = new THREE.Scene(); baru = buatArena(id)
      pasangCahaya(lain, baru.cahaya, { tengah: new THREE.Vector3(LEBAR / 2, 0, TINGGI / 2), luas: 13, kabut: true, bayang: ringan ? 1024 : 2048 })
      baru.suasana = { benda: [...lain.children, baru.adegan], background: lain.background, fog: lain.fog, terang: lain.environmentIntensity }
      dibuat.set(id, baru)
    }
    if (a) s.remove(...a.suasana.benda)
    a = baru; const u = a.suasana
    s.add(...u.benda); s.background = u.background; s.fog = u.fog; s.environmentIntensity = u.terang; r.shadowMap.needsUpdate = true
  }
  pasangArena(arena)
  const kam = new THREE.PerspectiveCamera(32, 1, 0.1, 80), dunia = new THREE.Group(); s.add(dunia)
  // jumlah lampu tetap: menambah lampu saat bermain membuat shader disusun ulang dan gambar tersendat
  const lampu = [0, 1].map(() => { const l = new THREE.PointLight('#FF9A3C', 0, 9, 1.6); s.add(l); return l })

  const nyalaBahaya = salinan(dunia, buatBahaya(), PETAK)
  const dus = new THREE.Group(); {
    const badan = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 0.96), new THREE.MeshStandardMaterial({ color: '#3B3440', roughness: 0.85 })); badan.position.y = 0.31
    const garis = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.07, 0.24), new THREE.MeshStandardMaterial({ color: '#FFC53D', roughness: 0.6 })); garis.position.y = 0.62; garis.rotation.y = Math.PI / 4; dus.add(badan, garis)
  }
  const tutupLingkar = salinan(dunia, dus, PETAK)
  const bidangLewat = new THREE.Group(); {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: '#FFD23F', transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; bidangLewat.add(m)
  }
  const nyalaLewat = salinan(dunia, bidangLewat, LEBAR)
  // tanda hijau berkedip: di kotak ini sebentar lagi tumbuh tumpukan
  const bidangTunas = new THREE.Group(); {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ color: '#6FD36A', transparent: true, opacity: 0.75, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; bidangTunas.add(m)
  }
  const nyalaTunas = salinan(dunia, bidangTunas, PETAK)

  let P = null, ikut = null, K = [], paksa = [], motor = null, lewat = [], ledakanAktif = [], teksAktif = [], nomor = 0, suasana = ['santai', 0]
  const item = new Map(), bom = new Map(), tameng = new Map(), klon = new Map(), kulit = new Map(), lemparan = new Map()
  // TV menyala banyak ronde: benda dibuat sekali lalu disalin atau dipakai ulang
  const contoh = new Map(), stok = new Map(), bayanganAda = new Map()
  const ambil = (peta, kunci, buat) => peta.get(kunci) ?? peta.set(kunci, buat()).get(kunci)
  const salin = (kunci, buat) => ambil(contoh, kunci, () => tanpaBayang(buat())).clone()

  function kursi(i, id) {
    if (K[i]?.id === id) return K[i]
    if (K[i]) dunia.remove(K[i].objek, K[i].efekInduk)
    const c = ambil(stok, id, () => {
      const objek = new THREE.Group(), robot = buatRobot(id), cincinKaki = penanda(objek, warnaRobot(id)), aura = new THREE.Group(), efekInduk = new THREE.Group()
      objek.add(robot, aura); tanpaBayang(objek); cincinKaki.receiveShadow = false
      pendar(aura, '#FFB000', 1.6, { y: 0.65, kuat: 0.18 }); tanpaBayang(cincin(aura, 0.55, 0.035, '#FFC93D', { y: 0.04, rx: Math.PI / 2, nyala: 1.8 }))
      const batang = barHP(objek); batang.sprite.position.y = 1.95
      return { id, objek, robot, aura, batang, efekInduk, efek: {}, teks: {} }
    })
    for (const e of Object.values(c.efek)) e.objek.visible = false
    for (const t of Object.values(c.teks)) t.visible = false
    Object.assign(c, { jejak: buatJejak(), baru: {}, hp: [100, 100, 0], mati: null, tempat: null })
    dunia.add(c.objek, c.efekInduk)
    return (K[i] = c)
  }
  function bersihkanRonde() {
    for (const k of K) if (k) dunia.remove(k.objek, k.efekInduk)
    K = []; paksa = []; lemparan.clear(); lewat = []
    for (const l of ledakanAktif) dunia.remove(l.objek)
    ledakanAktif = []; teksAktif = []; suasana = ['santai', 0]
    for (const peta of [item, bom, tameng, klon, kulit]) { for (const o of peta.values()) dunia.remove(o.objek); peta.clear() }
  }
  function tulis(i, isi, warna, w) {
    const k = K[i]; if (!k) return
    const t = k.teks[isi] ??= tulisanMelayang(k.efekInduk, isi, warna)
    teksAktif = teksAktif.filter(x => x.t !== t); teksAktif.push({ t, k, mulai: w })
  }

  function samakanDunia() {
    P.tumpuk.forEach((ada, n) => a.tumpukan(n % LEBAR, Math.floor(n / LEBAR), !!ada))
    const tutup = [], bahaya = new Map(), tandai = (x, z) => bahaya.set(z * LEBAR + x, [x, z])
    for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) if (tertutup(P, x, z)) tutup.push([x, z])
    tutupLingkar(tutup)
    const isi = (x, z) => (P.tumpuk[z * LEBAR + x] ? 'tumpuk' : P.tameng.some(t => t.kx === x && t.kz === z) ? 'tameng' : null)
    for (const b of P.bom) for (const p of ledakan(Math.floor(b.x), Math.floor(b.z), b.jangkauan, isi, P.arena, (x, z) => tertutup(P, x, z)).petak) tandai(p.kx, p.kz)
    for (const [x, z] of bahayaSempit(P)) tandai(x, z)
    nyalaBahaya([...bahaya.values()])

    const letak = (o, x, z) => { o.position.set(x + 0.5, 0, z + 0.5); return o }
    samakan(item, P.item, x => x.join(), ([x, z, id]) => ({ objek: letak(salin(`item ${id}`, () => buatItem(id)), x, z) }), dunia)
    samakan(kulit, P.pisang, x => x.join(), ([x, z]) => ({ objek: letak(salin('pisang', () => { const g = new THREE.Group(); pisang(g); g.scale.setScalar(1.6); return g }), x, z) }), dunia)
    samakan(tameng, P.tameng, t => `${t.pemilik},${t.kx},${t.kz}`, t => ({ objek: letak(salin('tameng', () => { const g = new THREE.Group(); buatKotakTameng(g); return g }), t.kx, t.kz) }), dunia)
    samakan(bom, P.bom, b => b.id, b => {
      const objek = new THREE.Group(), warna = warnaRobot(P.R[b.pemilik].robot), tahap = [0, 1, 2].map(n => salin(`petasan ${warna} ${n}`, () => buatPetasan(warna, n)))
      objek.add(...tahap); return { objek, tahap }
    }, dunia)
    samakan(klon, P.klon, k => k.pemilik, k => {
      const id = P.R[k.pemilik].robot, ada = ambil(bayanganAda, id, () => {
        const objek = new THREE.Group(), bayangan = hantu(id, '#00B8D9', 0.6); objek.add(bayangan)
        cincin(objek, 0.55, 0.028, '#00B8D9', { y: 0.03, rx: Math.PI / 2, nyala: 0.6 })
        return { objek: tanpaBayang(objek), bayangan }
      })
      return { ...ada, gerak: false }
    }, dunia)
  }

  function catat(k, w) {
    const i = k.i, c = K[i]
    if (k.jenis === 'ledakan') {
      const l = buatLedakan(k.petak, ++nomor % RAGAM_LEDAKAN, { lampu: false, ringan }); l.objek.position.set(0.5, 0, 0.5); tanpaBayang(l.objek); l.objek.visible = false; dunia.add(l.objek)
      ledakanAktif.push({ ...l, mulai: w + k.tunda, pusat: k.petak[0] }); suasana = ['ledakan', w]
    } else if (k.jenis === 'abaLewat') lewat.push({ ...k, mulai: w, jalan: null })
    else if (k.jenis === 'lewat') { const l = lewat.find(l => l.jalan === null && l.sumbu === k.sumbu && l.lajur === k.lajur) ?? lewat[lewat.push({ ...k, mulai: w, jalan: null }) - 1]; l.jalan = w }
    else if (k.jenis === 'selesai') { for (const u of k.urutan) if (u.peringkat === 1 && K[u.i]) K[u.i].baru.menang ??= w; suasana = ['menang', w] }
    else if (!c) return
    else if (k.jenis === 'kena') { c.baru.kena = w; tulis(i, '-35', '#FF5A4F', w) }
    else if (k.jenis === 'gugur') { c.baru.gugur = w; c.mati = { x: k.x, z: k.z }; c.jejak = buatJejak(); suasana = ['gugur', w]; tulis(i, 'GUGUR', '#FF5A4F', w) }
    else if (k.jenis === 'armor') tulis(i, 'ARMOR PECAH', '#9CD3FF', w)
    else if (k.jenis === 'klonpecah') tulis(i, 'KLON PECAH', '#7FEFFF', w)
    else if (k.jenis === 'skill') { c.baru.skill = { nama: k.nama, w }; c.tempat = null }
    else if (k.jenis === 'tarik') c.baru.ditarik = w
    else if (['terpeleset', 'taruh', 'lempar', 'tendang', 'ambil', 'pisang', 'tukar', 'pulih'].includes(k.jenis)) c.baru[k.jenis] = w
  }

  /** Potret baru dari server beserta kejadian sejak potret sebelumnya. w: waktu server (detik). */
  function terima(potret, kejadian, w) {
    if (P && (potret.t < P.t - 0.001 || potret.R.some((R, i) => R.robot !== P.R[i]?.robot) || potret.R.length !== P.R.length)) { bersihkanRonde(); P = null }
    const lama = P, bomLama = new Set(bom.keys()); P = potret
    pasangArena(P.arena)
    P.R.forEach((R, i) => {
      const c = kursi(i, R.robot), dulu = lama?.R[i]
      c.baru.jalan = !!dulu && Math.hypot(R.x - dulu.x, R.z - dulu.z) > 0.01
    })
    for (const k of kejadian) catat(k, w)
    P.R.forEach((R, i) => K[i].jejak.tambah(w, R))
    for (const [n, o] of klon) { const baru = P.klon.find(k => k.pemilik === n), dulu = o.data; o.gerak = !!baru && !!dulu && Math.hypot(baru.x - dulu.x, baru.z - dulu.z) > 0.01 }
    samakanDunia()
    // petasan yang baru dilempar: terbang dari pelemparnya
    for (const k of kejadian) if (k.jenis === 'lempar') for (const b of P.bom) if (b.pemilik === k.i && !bomLama.has(b.id) && !lemparan.has(b.id)) lemparan.set(b.id, { x: P.R[k.i].x, z: P.R[k.i].z, mulai: w })
    // layar yang dimuat ulang di akhir ronde tidak menerima kejadian `selesai`
    if (P.selesai) for (const u of P.selesai.urutan) if (u.peringkat === 1) K[u.i].baru.menang ??= w
  }

  function gambarRobot(c, i, w, tunda, dt) {
    const R = P.R[i]
    let k = paksa[i] ?? c.jejak.di(w, tunda) ?? R
    const rebah = !R.hidup && c.mati && w - (c.baru.gugur ?? -Infinity) < LAMA_GUGUR
    if (rebah) k = { x: c.mati.x, z: c.mati.z, hadap: R.hadap }
    c.objek.position.set(k.x, 0, k.z); c.robot.rotation.y = c.hadap = c.hadap === undefined || tenang ? k.hadap : putarHalus(c.hadap, k.hadap, dt)
    // robot sendiri di HP: jalan atau diam mengikuti prediksi, tidak menunggu potret server
    const g = pilihGerak(R, paksa[i]?.jalan === undefined ? c.baru : { ...c.baru, jalan: paksa[i].jalan }, w)
    pose(c.robot, c.id, g.nama, tenang && g.nama === 'menang' ? 0 : g.t); mukaSedih(c.robot, !R.hidup)
    for (const nama of Object.keys(c.efek)) if (nama !== g.nama) c.efek[nama].objek.visible = false
    if (EFEK.includes(g.nama)) {
      const e = c.efek[g.nama] ??= (() => { const e = buatEfek(g.nama, c.id, warnaRobot(c.id)); tanpaBayang(e.objek); c.efekInduk.add(e.objek); return e })()
      if (!DIAM_DI_TEMPAT.includes(g.nama) || !c.tempat) c.tempat = { x: k.x, z: k.z, hadap: DIAM_DI_TEMPAT.includes(g.nama) ? arah4(k.hadap) : k.hadap }
      e.objek.position.set(c.tempat.x, 0, c.tempat.z); e.objek.rotation.y = c.tempat.hadap; e.objek.visible = true
      e.atur(g.nama === 'lambat' ? g.t % 1.5 : g.nama === 'menang' ? g.t % 2.4 : g.t, c.robot)
    }
    jelaga(c.robot, c.baru.kena === undefined ? 0 : kuatJelaga(w - c.baru.kena - 0.08))
    c.aura.visible = R.lari > 0
    // batang HP: angka lama menyusul pelan
    if (c.hp[0] !== R.hp) c.hp = [R.hp, c.hp[0], w]
    c.batang.sprite.visible = R.hidup
    c.batang.atur(R.hp, c.hp[1] + (R.hp - c.hp[1]) * Math.min(1, Math.max(0, (w - c.hp[2] - 0.25) / 0.55)))
  }

  function gambarBenda(w) {
    for (const o of item.values()) o.objek.children.at(-1).rotation.y = w * 1.2
    for (const o of tameng.values()) o.objek.rotation.y = o.data.sisa < 0.8 ? 0.07 * Math.sin(w * 45) : 0
    for (const o of klon.values()) {
      const k = o.data; o.objek.position.set(k.x, 0, k.z); o.bayangan.rotation.y = k.hadap
      pose(o.bayangan, P.R[k.pemilik].robot, o.gerak ? 'jalan' : 'diam', w); o.bayangan.userData.bahan.opacity = 0.55 + 0.15 * Math.sin(w * 37)
    }
    for (const [id, o] of bom) {
      const b = o.data, tahap = b.sisa > 1.6 ? 0 : b.sisa > 0.7 ? 1 : 2, terbang = lemparan.get(id), u = terbang ? Math.max(0, (w - terbang.mulai) / LAMA_LEMPAR) : 1
      if (terbang && u >= 1) lemparan.delete(id)
      if (terbang && u < 1) o.objek.position.set(terbang.x + (b.x - terbang.x) * u, 1.2 * Math.sin(Math.PI * u), terbang.z + (b.z - terbang.z) * u)
      else o.objek.position.set(b.x, 0, b.z)
      o.tahap.forEach((t, n) => { t.visible = n === tahap; t.scale.setScalar(1 + (0.04 + 0.1 * (1 - Math.min(b.sisa, SUMBU) / SUMBU)) * Math.sin((SUMBU - b.sisa) ** 2 * 9)) })
    }
  }

  function gambarSesaat(w) {
    let gx = 0, gy = 0
    ledakanAktif = ledakanAktif.filter(l => {
      const u = w - l.mulai
      if (u > LAMA_LEDAKAN) { dunia.remove(l.objek); return false }
      l.objek.visible = u > 0; l.atur(u); const [x, y] = l.guncang(u); gx += x; gy += y
      return true
    })
    const terang = ledakanAktif.filter(l => w > l.mulai).slice(-lampu.length)
    lampu.forEach((l, n) => { const e = terang[n]; l.intensity = e ? 16 * Math.exp(-(w - e.mulai) * 6) : 0; if (e) l.position.set(e.pusat.kx + 0.5, 1.2, e.pusat.kz + 0.5) })
    teksAktif = teksAktif.filter(({ t, k, mulai }) => {
      const u = w - mulai
      t.visible = u >= 0 && u < LAMA_TEKS
      t.position.set(k.objek.position.x, 2.3 + 0.5 * Math.min(1, u / LAMA_TEKS), k.objek.position.z); t.material.opacity = Math.min(1, (LAMA_TEKS - u) / 0.3)
      return u < LAMA_TEKS
    })
    nyalaTunas(Math.floor(w * 4) % 2 === 0 ? (P.tunas ?? []).map(t => [t.kx, t.kz]) : [])
    // motor kurir: lintasannya berkedip dulu, lalu motornya melintas
    lewat = lewat.filter(l => l.jalan === null ? w - l.mulai < 4 : w - l.jalan < LAMA_MOTOR)
    const aba = lewat.find(l => l.jalan === null)
    nyalaLewat(aba && Math.floor(w * 6) % 2 === 0 ? Array.from({ length: aba.sumbu === 'x' ? LEBAR : TINGGI }, (_, j) => (aba.sumbu === 'x' ? [j, aba.lajur] : [aba.lajur, j])) : [])
    const jalan = lewat.find(l => l.jalan !== null)
    if (jalan) {
      if (!motor) { motor = new THREE.Group(); motor.add(satukan(buatMotor())); tulisanMelayang(motor, 'PAKEEET!', '#FFD23F').position.y = 2.2; dunia.add(tanpaBayang(motor)) }
      const panjang = jalan.sumbu === 'x' ? LEBAR : TINGGI, u = (w - jalan.jalan) / LAMA_MOTOR, maju = -2 + (panjang + 4) * u, pos = jalan.arah > 0 ? maju : panjang - maju
      motor.position.set(jalan.sumbu === 'x' ? pos : jalan.lajur + 0.5, 0, jalan.sumbu === 'x' ? jalan.lajur + 0.5 : pos)
      motor.rotation.y = jalan.sumbu === 'x' ? jalan.arah * Math.PI / 2 : jalan.arah > 0 ? 0 : Math.PI
    }
    if (motor) motor.visible = !!jalan
    return [gx, gy]
  }

  function arahkan([gx, gy]) {
    if (ikut === null && ringan) {   // HP yang memilih melihat seluruh arena
      const k = penuh(kam.aspect); kam.fov = k.fov
      kam.position.set(k.x + gx, k.jauh * Math.cos(k.miring), k.z + k.jauh * Math.sin(k.miring) + gy); kam.lookAt(k.x + gx, 0, k.z + gy)
    } else if (ikut === null) {
      kam.fov = 32; const miring = 0.28, t = Math.tan(kam.fov * Math.PI / 360), jauh = Math.max((TINGGI + 7.6) / 2 / t, (LEBAR + 6.6) / 2 / t / kam.aspect), z = TINGGI / 2 - 0.9   // digeser ke bawah: papan nama ada di atas
      kam.position.set(LEBAR / 2 + gx, jauh * Math.cos(miring), z + jauh * Math.sin(miring) + gy); kam.lookAt(LEBAR / 2 + gx, 0, z + gy)
    } else {
      // arah kamera tetap, supaya "atas" di HP sama dengan "atas" di TV
      const p = K[ikut]?.objek.position ?? muncul(ikut)
      // mengintip: mengikuti jari selama ditahan, lalu kembali cepat ke robot
      if (mengintip.x || mengintip.z) terintip = batasGeser(mengintip, p)
      else if (tenang || Math.hypot(terintip.x, terintip.z) < 0.02) terintip = { x: 0, z: 0 }
      else terintip = { x: terintip.x * 0.75, z: terintip.z * 0.75 }
      const x = p.x + terintip.x + gx, z = p.z + terintip.z + gy
      kam.fov = IKUT.fov; kam.position.set(x, IKUT.tinggi, z + IKUT.mundur); kam.lookAt(x, 0, z + IKUT.pandang)
    }
    kam.updateProjectionMatrix()
  }

  let lukisTerakhir = 0, bingkai = 0, mengintip = { x: 0, z: 0 }, terintip = { x: 0, z: 0 }
  return {
    terima,
    /** Ganti rupa arena (lobi TV). Saat ronde berjalan arena mengikuti potret. */
    arena: pasangArena,
    /** Posisi yang dipaksakan untuk robot ke-i (prediksi HP untuk robot sendiri). Kosong: ikut server. */
    robot(i, k) { paksa[i] = k },
    kameraAtas() { ikut = null },
    kameraIkut(i) { ikut = i },
    /** Geseran jari di luar kontroler (piksel halaman); (0, 0) saat dilepas. */
    geser(dx, dy) { mengintip = intip(dx, dy, canvas.clientHeight) },
    /** Geseran pandangan yang sedang terpakai, dalam kotak. */
    terintip: () => terintip,
    /** w: waktu server sekarang (detik). */
    /** tunda: seberapa jauh di belakang robot lain ditampilkan (detik), lihat buatJam().tunda. */
    gambar(w = 0, tunda) {
      let guncang = [0, 0]
      const kini = performance.now(), dt = Math.min(0.1, (kini - lukisTerakhir) / 1000); lukisTerakhir = kini
      if (P) { K.forEach((c, i) => c && gambarRobot(c, i, w, tunda, dt)); gambarBenda(w); guncang = gambarSesaat(w) }
      // penonton adalah yang paling mahal digerakkan: di HP cukup sepertiga bingkai
      if (!tenang && (!ringan || bingkai++ % 3 === 0)) a.penonton(w, suasana[0], suasana[1])
      arahkan(tenang ? [0, 0] : guncang)
      if (a.segarkan()) r.shadowMap.needsUpdate = true
      r.render(s, kam)
    },
    /** Bentuk dan tekstur yang sedang tersimpan di kartu grafis, untuk uji kebocoran. */
    memori: () => ({ ...r.info.memory }),
    /** Jumlah panggilan gambar pada bingkai terakhir. */
    beban: () => r.info.render.calls,
    /** Jumlah benda yang sedang digambar, untuk uji. */
    jumlah: () => ({ tumpuk: [...a.petak.values()].filter(v => v === 'tumpuk').length, item: item.size, bom: bom.size, tameng: tameng.size, klon: klon.size, pisang: kulit.size, robot: K.filter(Boolean).length }),
    ukur() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix() },
    /** Warna robot, untuk daftar nama. */
    warna: id => ROBOT.find(r => r.id === id)?.warna ?? '#C9CDD6',
  }
}
