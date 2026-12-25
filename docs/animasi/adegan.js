// Adegan animasi power up, kartu serangan, dan Genderang Perang Adu Candi.
// Disuntikkan ke mockup-adu-candi.html supaya gambar tokoh, batu, ikon, dan candinya sama.
// Kanvas logis 192 x 128, diperbesar 4x. Teks digambar setelah diperbesar agar tetap tajam.
(() => {
  const L = 192, T = 128, K = 4, N = 40
  const dasar = el('canvas', { width: L, height: T }), x = dasar.getContext('2d')
  const hasil = el('canvas', { width: L * K, height: T * K }), h = hasil.getContext('2d')
  let tulisan = [], tempelan = []

  const R = (w, a, b, c, d) => { x.fillStyle = w; x.fillRect(Math.round(a), Math.round(b), c, d) }
  const jepit = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
  const maju = (t, a, b) => jepit((t - a) / (b - a))
  const antara = (a, b, p) => a + (b - a) * p
  const teks = (isi, cx, cy, warna = '#ffe6ae', px = 40, huruf = 'VT323') => tulisan.push({ isi, cx, cy, warna, px, huruf })
  const judul = isi => teks(isi, 96, 9, '#ffa31a', 32, "'Press Start 2P'")
  const ket = isi => teks(isi, 96, 121)

  const simpan = new Map()
  const tokohKecil = id => { if (!simpan.has(id)) { const c = el('canvas', { width: 27, height: 29 }); gambarTokoh(c, id); simpan.set(id, c) } return simpan.get(id) }
  const orang = (id, a, b, skala = 2) => x.drawImage(tokohKecil(id), Math.round(a), Math.round(b), 27 * skala, 29 * skala)
  const lambang = (nama, a, b, skala = 1) => x.drawImage(ikon(nama), Math.round(a), Math.round(b), 18 * skala, 18 * skala)

  function latar(langit = '#271a44') {
    R(langit, 0, 0, L, T)
    for (let i = 0; i < L; i += 16) R('rgba(110,90,170,.28)', i, 0, 1, T)
    for (let j = 0; j < T; j += 16) R('rgba(110,90,170,.28)', 0, j, L, 1)
    R('#1a1026', 0, 0, L, 18); R('#1a1026', 0, 113, L, 15)
  }
  const salin = g => g.map(b => [...b])
  const batuDi = (a, b, k) => batu(x, a / 8, b / 8, k)
  function papan(ox, oy, g, tepi = '#1a1026') {
    R(tepi, ox - 3, oy - 3, 86, 70); R('#140d25', ox - 1, oy - 1, 82, 66)
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) R((i + j) % 2 ? '#1b1230' : '#221839', ox + i * 8, oy + j * 8, 8, 8)
    g.forEach((baris, j) => baris.forEach((k, i) => k && batuDi(ox + i * 8, oy + j * 8, k)))
  }
  // percikan debu: kotak kecil menyebar dari satu titik, p dari 0 sampai 1
  function percik(a, b, p, warna = '#ffe6ae', jauh = 10) {
    if (p <= 0 || p >= 1) return
    for (let i = 0; i < 8; i++) { const s = i * Math.PI / 4, r = 2 + p * jauh, u = p < .5 ? 2 : 1; R(warna, a + Math.cos(s) * r, b + Math.sin(s) * r, u, u) }
  }
  const getar = (t, a, b, kuat = 2) => t >= a && t < b ? [(t % 2 ? kuat : -kuat), (t % 3) - 1] : [0, 0]
  function bar(a, b, w, isi, warna = '#4fc3d9') { R('#1a1026', a - 2, b - 2, w + 4, 10); R('#140d25', a, b, w, 6); R(warna, a, b, Math.round(w * isi), 6) }
  // puing terbang dari satu titik ke titik lain dengan lintasan melengkung
  function terbang(p, a1, b1, a2, b2, tinggi, k = 'p') { if (p > 0 && p < 1) batuDi(antara(a1, a2, p), antara(b1, b2, p) - Math.sin(p * Math.PI) * tinggi, k) }

  // layar HP tegak: hanya candi milik pemain itu yang ditampilkan besar
  const kalaHp = korban => t => {
    const beku = t >= 12 && t < 64, awal = korban ? 33 : 41, rontok = korban ? Math.round(7 * maju(t, 26, 40)) : 0
    const [gx, gy] = korban ? getar(t, 26, 42, 3) : [0, 0]
    R(beku ? '#20243a' : '#271a44', 0, 0, 120, 216)
    for (let i = 0; i < 120; i += 16) R('rgba(110,90,170,.22)', i, 0, 1, 216)
    for (let j = 0; j < 216; j += 16) R('rgba(110,90,170,.22)', 0, j, 120, 1)
    R('#1a1026', 0, 0, 120, 34); R('#1a1026', 0, 196, 120, 20)
    teks('AMUK', 60, 10, '#ffa31a', 32, "'Press Start 2P'"); teks('BATARA KALA', 60, 24, '#ffa31a', 32, "'Press Start 2P'")
    R(beku ? '#8fd0f0' : '#4d3a7c', 40, 38, 40, 14); R('#1a1026', 42, 40, 36, 10)
    teks(t < 70 ? '6:12' : '6:11', 60, 45.5, beku ? '#8fd0f0' : '#ffa31a', 32, "'Press Start 2P'")
    if (t >= 8 && t < 66) { x.globalAlpha = .45 * maju(t, 8, 18); lambang('kala', 15, 62, 5); x.globalAlpha = 1 }
    const c = el('canvas', { width: 34, height: 62 }); gambarCandi(c, awal - rontok); tempelan.push([c, 26 + gx, 54 + gy, 2])
    if (korban) {
      if (t >= 18 && t < 40) for (let n = 0; n < 3; n++) { const p = ((t - 18) % 8) / 8, a = 20 + n * 40, b = 56 + p * 40; R('#ff7a2b', a, b, 7, 9); R('#ffd86b', a + 2, b + 2, 3, 5); percik(a + 3, 100 + n * 14, p, '#ffd86b', 16) }
      if (t >= 26 && t < 54) for (let n = 0; n < 16; n++) { const p = ((t - 26) * .05 + n / 16) % 1; R(n % 2 ? '#a2948f' : '#6f6478', 60 + (n % 2 ? 1 : -1) * (6 + (n * 7) % 42) * p, 80 + p * p * 96, 4, 4) }
      if (t >= 32) teks('-' + 7, 60, 112, '#ff8b7a', 112, "'Press Start 2P'")
    } else {
      if (t >= 20) { const kilau = t % 12 < 6 ? '#f6c445' : '#ffd86b'; for (const [a, b, w, tg] of [[18, 51, 84, 2], [18, 179, 84, 2], [18, 51, 2, 130], [100, 51, 2, 130]]) R(kilau, a, b, w, tg) }
      ;[['Rani -7', 22], ['Ayah -5', 60], ['Sari -9', 98]].forEach(([isi, a], n) => { if (t >= 26 + n * 8) teks(isi, a, 66, '#ff8b7a', 40) })
    }
    teks('candi ' + (awal - rontok) + '/60', 60, 186, rontok ? '#ff8b7a' : '#ffe6ae', 52)
    teks(korban ? (t < 26 ? 'Waktu berhenti' : t < 64 ? 'Candimu dihantam' : 'Waktu jalan lagi') : (t < 26 ? 'Kartumu dilepas' : t < 64 ? 'Candimu aman' : 'Waktu jalan lagi'), 60, 206)
  }

  const PADAT = () => susunan(61, .5)

  const i9 = baris => !!baris[9]
  const LAMA = { 'skill-hukum-kalingga': 76, 'skill-cetak-biru': 76, 'kartu-gempa': 56, 'kartu-amuk-batara-kala': 76 }

  const ADEGAN = {
    'skill-pasukan-jin'(t) {
      const g = PADAT()
      g[6] = [...'bcbdea', '', ...'fgc'].map(v => v); g[7] = [...'dea', '', ...'bcfgde'].map(v => v)
      const angkat = maju(t, 20, 30)
      const isi = salin(g); if (t >= 20) { isi[6].fill(''); isi[7].fill('') }
      latar(); judul('PASUKAN JIN'); ket('2 baris terbawah dikosongkan')
      orang('bandung', 16, 40 + (t % 8 < 4 ? 0 : 2))
      for (let i = 0; i < 10; i++) R('#b58cff', 18 + (i * 17 + t * 3) % 52, 98 - (i * 11 + t * 4) % 62, 2, 2)
      papan(100, 34, isi, '#ffa31a')
      if (t >= 20 && angkat < 1) for (const j of [6, 7]) g[j].forEach((k, i) => k && batuDi(100 + i * 8, 34 + j * 8 - angkat * 74, k))
      const datang = maju(t, 6, 20)
      if (t >= 6 && t < 32) for (let n = 0; n < 3; n++) {
        const a = antara(48, 104 + n * 28, datang), b = antara(60, 84, datang) - angkat * 74 + ((t + n * 3) % 6 < 3 ? 0 : 2)
        R('#1a1026', a - 1, b - 1, 13, 11); R('#b58cff', a, b, 11, 9); R('#b58cff', a + 2, b + 9, 3, 3); R('#b58cff', a + 7, b + 9, 2, 2); R('#1a1026', a + 2, b + 3, 2, 2); R('#1a1026', a + 7, b + 3, 2, 2); R('#fff', a - 2, b + 5, 3, 2); R('#fff', a + 10, b + 5, 3, 2)
      }
      for (let i = 0; i < 4; i++) percik(108 + i * 22, 90, maju(t, 20, 32), '#d9b8ff')
    },

    'skill-kokok-palsu'(t) {
      const fajar = maju(t, 6, 12) - maju(t, 30, 38)
      latar(); R(`rgba(255,157,72,${fajar * .55})`, 0, 18, L, 95)
      judul('KOKOK PALSU'); ket('Cakra semua lawan jadi 0')
      orang('jonggrang', 8, 46)
      // ayam jago
      const a = 66, b = 58 - (t >= 8 && t < 26 ? 3 : 0)
      R('#1a1026', a - 1, b + 5, 22, 18); R('#e9e3d2', a, b + 8, 16, 12); R('#c4553d', a - 4, b + 4, 6, 8); R('#3f63c9', a - 6, b + 8, 5, 6)
      R('#e9e3d2', a + 11, b, 9, 10); R('#d23b2f', a + 13, b - 4, 6, 4); R('#d23b2f', a + 18, b + 6, 3, 5); R('#1a1026', a + 16, b + 2, 2, 2)
      R('#f6c445', a + 20, b + (t >= 8 && t < 26 && t % 4 < 2 ? 1 : 3), 5, 2); if (t >= 8 && t < 26 && t % 4 < 2) R('#f6c445', a + 20, b + 6, 4, 2)
      R('#f6c445', a + 4, b + 20, 2, 6); R('#f6c445', a + 11, b + 20, 2, 6)
      if (t >= 8 && t < 26) { teks('KUKURUYUK!', 74, 30, '#fff', 44); for (let i = 1; i <= 3; i++) { const r = ((t * 2 + i * 6) % 18); R('#ffe6ae', 96 + r, 56 - r / 2, 2, 2); R('#ffe6ae', 98 + r, 62, 2, 2); R('#ffe6ae', 96 + r, 68 + r / 2, 2, 2) } }
      const turun = maju(t, 14, 30)
      for (const [nama, awal, y] of [['Lawan 1', 1, 40], ['Lawan 2', .7, 66], ['Lawan 3', .45, 92]]) {
        teks(nama, 150, y - 2, '#ffe6ae', 36); const isi = awal * (1 - turun); bar(122, y + 5, 56, isi, awal === 1 && turun === 0 ? '#ffa31a' : '#4fc3d9')
        percik(122 + 56 * isi, y + 8, t % 6 / 6 * (turun > 0 && turun < 1 ? 1 : 0), '#4fc3d9', 6)
      }
    },

    'skill-sumpah-palapa'(t) {
      latar(); judul('SUMPAH PALAPA'); ket('Kebal serangan 10 detik')
      orang('gajahmada', 16, 40 - (t >= 4 && t < 10 ? 4 : 0))
      const ada = t >= 8
      papan(100, 38, PADAT(), ada ? '#f6c445' : '#1a1026')
      if (ada) {
        const r = maju(t, 8, 14), tebal = t % 8 < 4 ? 2 : 1
        const w = Math.round(98 * r), tg = Math.round(82 * r), a = 140 - w / 2, b = 70 - tg / 2
        R('rgba(246,196,69,.16)', a, b, w, tg)
        for (const [p, q, u, v] of [[a + 6, b, w - 12, tebal], [a + 6, b + tg - tebal, w - 12, tebal], [a, b + 6, tebal, tg - 12], [a + w - tebal, b + 6, tebal, tg - 12]]) R('#f6c445', p, q, u, v)
        for (const [p, q] of [[a + 2, b + 2], [a + w - 6, b + 2], [a + 2, b + tg - 6], [a + w - 6, b + tg - 6]]) R('#f6c445', p, q, 4, 4)
        lambang('tameng', 74, 66)
      }
      for (const [mulai, a2, b2] of [[14, 116, 22], [19, 164, 22], [24, 184, 58]]) {
        const p = maju(t, mulai, mulai + 7)
        terbang(p, 186, 20 + (mulai - 14) * 2, a2, b2 + 6, 6)
        percik(a2 + 4, b2 + 10, maju(t, mulai + 7, mulai + 14), '#f6c445', 12)
        terbang(maju(t, mulai + 7, mulai + 13), a2, b2 + 6, a2 + 30, b2 - 24, 8)
      }
    },

    'skill-hukum-kalingga'(t) {
      const kiri = susunan(11, .34), kanan = susunan(29, .34), sasar = [[1, 1], [4, 2], [7, 1], [3, 4]]
      for (const [i, j] of sasar) kanan[j][i] = t >= 62 ? 'p' : ''
      const kena = t >= 40
      latar(); judul('HUKUM KALINGGA')
      ket(t < 22 ? '1. Rani pasang perisai cermin' : t < 44 ? '2. Dimas kirim 4 puing ke Rani' : '3. Puing balik ke papan Dimas')
      orang('shima', 8, 18, 1); teks('Rani', 52, 33); teks('Dimas', 144, 33)
      papan(8, 46, kiri, '#ffa31a'); papan(104, 46, kanan)
      if (t >= 8 && t < 52) {
        const c = kena && t < 46 ? '#fff' : '#8fd0f0', r = maju(t, 8, 16)
        R(`rgba(143,208,240,${kena && t < 46 ? .45 : .2})`, 4, 42, Math.round(88 * r), 72)
        for (const [a, b, w, tg] of [[4, 42, 88, 2], [4, 111, 88, 2], [4, 42, 2, 70], [90, 42, 2, 70]]) R(c, a, b, Math.round(w * r), tg)
        for (let i = 0; i < 5; i++) R('#fff', 12 + i * 16 + (t % 8), 46 + i * 5, 2, 8)
      }
      sasar.forEach(([i, j], n) => {
        const d = n * 2, a = 16 + n * 20
        terbang(maju(t, 24 + d, 38 + d), 150, 66, a, 38, 20)
        if (t >= 38 + d && t < 46 + d) batuDi(a, 38, 'p')
        percik(a + 4, 42, maju(t, 38 + d, 46 + d), '#8fd0f0', 12)
        terbang(maju(t, 46 + d, 60 + d), a, 38, 104 + i * 8, 46 + j * 8, 26)
        if (t >= 60 + d && t < 62) batuDi(104 + i * 8, 46 + j * 8, 'p')
        percik(108 + i * 8, 50 + j * 8, maju(t, 60 + d, 68 + d), '#ff7a2b', 12)
      })
      if (t >= 56) teks('Aman!', 48, 78, '#8fd0f0', 56)
    },

    'skill-keris-gandring'(t) {
      const kiri = susunan(47, .34), kanan = susunan(29, .34)
      const keLawan = [[1, 1], [3, 3], [5, 1], [6, 4], [8, 2], [2, 5]], keDiri = [[4, 2], [7, 4]]
      for (const [i, j] of keLawan) kanan[j][i] = t >= 26 ? 'p' : ''
      for (const [i, j] of keDiri) kiri[j][i] = t >= 34 ? 'p' : ''
      const [gx, gy] = getar(t, 18, 24)
      latar(); judul('KERIS GANDRING'); ket('6 puing ke lawan, 2 ke diri')
      orang('arok', 34, 19, 1); teks('Lawan', 144, 36, '#ffe6ae', 40)
      papan(8, 46, kiri, '#ffa31a'); papan(104 + gx, 46 + gy, kanan, t >= 18 && t < 24 ? '#d23b2f' : '#1a1026')
      const p = maju(t, 6, 18)
      if (t >= 2 && t < 18) {
        const a = antara(62, 138, p), b = antara(30, 72, p) - Math.sin(p * Math.PI) * 26
        for (let i = 0; i < 14; i++) { R('#1a1026', a + i - 1, b + i - 1, 5, 5) }
        for (let i = 0; i < 11; i++) R(i % 2 ? '#dfe8f5' : '#aab7cc', a + i + (i % 4 < 2 ? 0 : 1), b + i, 3, 3)
        R('#f6c445', a - 4, b - 1, 9, 3); R('#f6c445', a - 1, b - 4, 3, 9); R('#8a5a33', a - 6, b - 6, 4, 4)
        for (let i = 1; i < 6; i++) R('#ff7a2b', a - i * 5, b - i * 2 + (t % 2) * 2, 2, 2)
      }
      percik(146, 80, maju(t, 18, 28), '#ff7a2b', 26)
      keLawan.forEach(([i, j], n) => { const q = maju(t, 19 + n, 25 + n); if (q > 0 && q < 1) batuDi(104 + i * 8, antara(20, 46 + j * 8, q * q), 'p'); percik(108 + i * 8, 50 + j * 8, maju(t, 25 + n, 31 + n)) })
      keDiri.forEach(([i, j], n) => { const q = maju(t, 28 + n * 2, 34 + n * 2); if (q > 0 && q < 1) batuDi(8 + i * 8, antara(20, 46 + j * 8, q * q), 'p'); percik(12 + i * 8, 50 + j * 8, maju(t, 34 + n * 2, 40 + n * 2)) })
    },

    'skill-cetak-biru'(t) {
      latar(); judul('CETAK BIRU')
      ket(t < 16 ? '1. Tekan Gunakan power up' : t < 48 ? '2. Ketuk 3 bentuk yang kamu mau' : '3. Jadi 3 balokmu berikutnya')
      orang('gunadharma', 4, 36, 1.6)
      const gambar = k => gambarBalok(el('canvas'), k)
      const taruh = (c, cx, cy) => x.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - c.height / 2))
      const petak = i => [69 + (i % 4) * 34 + (i > 3 ? 17 : 0), i > 3 ? 63 : 35], laci = n => [78 + n * 40, 97]
      const pilihan = [['g', 6, 22], ['a', 0, 30], ['e', 4, 38]]
      if (t < 16) {
        const tekan = t >= 9 && t < 14 ? 2 : 0
        R('#1a1026', 66, 48 + tekan, 112, 30); R('#ffa31a', 68, 50 + tekan, 108, 26)
        teks('Gunakan power up', 122, 63 + tekan, '#fff', 40)
        percik(122, 63, maju(t, 10, 18), '#ffe6ae', 40)
      } else {
        R('#1a1026', 51, 20, 138, 58); R('#2f55a8', 52, 21, 136, 56)
        for (let i = 'abcdefg'.length - 1; i >= 0; i--) {
          const [cx, cy] = petak(i), dipilih = pilihan.some(([, urut, kapan]) => urut === i && t >= kapan)
          R(dipilih ? '#ffa31a' : '#8fd0f0', cx - 17, cy - 13, 33, 27); R('#1b2f66', cx - 16, cy - 12, 31, 25)
          taruh(gambar('abcdefg'[i]), cx, cy)
        }
        pilihan.forEach(([, urut, kapan]) => percik(...petak(urut), maju(t, kapan, kapan + 7), '#fff', 20))
      }
      pilihan.forEach(([k, urut, kapan], n) => {
        const [lx, ly] = laci(n)
        R(t >= 62 ? '#ffa31a' : '#4d3a7c', lx - 19, ly - 15, 38, 29); R('#140d25', lx - 17, ly - 13, 34, 25)
        const p = maju(t, 50 + n * 4, 60 + n * 4)
        if (p > 0) { const [ax, ay] = petak(urut); taruh(gambar(k), antara(ax, lx, p), antara(ay, ly, p) - 0.5) }
      })
    },

    'kartu-amuk-batara-kala'(t) {
      const beku = t >= 12 && t < 64
      const lawan = [['Rani', 33, 7, 26], ['Ayah', 18, 5, 34], ['Sari', 27, 9, 42]]
      latar(); judul('AMUK BATARA KALA')
      // wajah Kala membayang di tengah
      if (t >= 8 && t < 66) { x.globalAlpha = .4 * maju(t, 8, 18); lambang('kala', 60, 34, 4); x.globalAlpha = 1 }
      for (let i = 0; i < 4; i++) R('#1a1026', 4 + i * 48, 108, 40, 3)
      const candi = tinggi => { const c = el('canvas', { width: 34, height: 62 }); gambarCandi(c, tinggi); return c }
      lawan.forEach(([nama, awal, rontok, kapan], n) => {
        const cx = 56 + n * 48, p = maju(t, kapan, kapan + 8), [gx] = getar(t, kapan, kapan + 8, 2)
        x.drawImage(candi(awal - Math.round(rontok * p)), cx - 17 + gx, 46)
        teks(nama + ' ' + (awal - Math.round(rontok * p)), cx, 41, p ? '#ff8b7a' : '#ffe6ae', 36)
        if (t >= kapan - 4 && t < kapan) { const q = (t - kapan + 4) / 4; R('#ff7a2b', cx - 3, 20 + q * 34, 7, 9); R('#ffd86b', cx - 1, 22 + q * 34, 3, 5) }
        percik(cx, 60, maju(t, kapan, kapan + 10), '#ffd86b', 18)
        if (t >= kapan && t < kapan + 16) for (let i = 0; i < 8; i++) { const q = (t - kapan) / 16; R(i % 2 ? '#a2948f' : '#6f6478', cx + (i % 2 ? 1 : -1) * (4 + i * 2) * q, 62 + q * q * 44 - i, 3, 3) }
        if (t >= kapan + 4) teks('-' + rontok, cx, 76, '#ff8b7a', 48, "'Press Start 2P'")
      })
      // waktu berhenti: warna di sekitar memudar, lalu pemilik kartu digambar di atasnya
      if (beku) {
        x.globalCompositeOperation = 'saturation'; x.globalAlpha = .9 * maju(t, 12, 16); x.fillStyle = '#808080'; x.fillRect(0, 18, L, 95)
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; R('rgba(40,60,120,.22)', 0, 18, L, 95)
      }
      x.drawImage(candi(41), 0, 46); teks('Dimas 41', 17, 41, '#ffd86b', 36)
      if (beku) for (const [p, q, u, v] of [[0, 46, 33, 1], [0, 107, 33, 1], [0, 46, 1, 62], [32, 46, 1, 62]]) R('#f6c445', p, q, u, v)
      // gelombang saat jam berhenti dan saat jalan lagi
      for (const mulai of [12, 64]) { const r = maju(t, mulai, mulai + 8); if (r > 0 && r < 1) { const w = r * 220, tg = r * 130; for (const [p, q, u, v] of [[96 - w / 2, 28 - tg / 6, w, 3], [96 - w / 2, 28 + tg * .8, w, 3], [96 - w / 2, 28 - tg / 6, 3, tg], [96 + w / 2, 28 - tg / 6, 3, tg]]) R('#fff', p, q, u, v) } }
      // jam ronde
      R(beku ? '#8fd0f0' : '#1a1026', 76, 20, 40, 14); R('#1a1026', 78, 22, 36, 10)
      teks(t < 6 ? '6:13' : t < 70 ? '6:12' : '6:11', 96, 27.5, beku ? '#8fd0f0' : '#ffa31a', 32, "'Press Start 2P'")
      ket(t < 12 ? 'Dimas melepas kartu ultimate' : t < 26 ? 'Waktu berhenti' : t < 52 ? 'Candi semua lawan roboh' : t < 64 ? 'Candi Dimas tetap utuh' : 'Waktu berjalan lagi')
    },

    'sistem-genderang-perang'(t) {
      const pukul = t >= 4 && t % 6 < 3, [gx, gy] = t >= 10 && t % 6 < 2 ? [2, -1] : [0, 0]
      latar(t >= 10 && t % 6 < 3 ? '#4a1c36' : '#271a44'); judul('GENDERANG PERANG!'); ket('Mode gelut: taruh dalam 5 detik')
      lambang('genderang', 18, pukul ? 46 : 42, 3)
      const stik = pukul ? 8 : -4
      R('#c9a06a', 20, 36 + stik, 14, 3); R('#c9a06a', 56, 36 + (pukul ? -4 : 8), 14, 3)
      if (pukul) for (let i = 0; i < 3; i++) { const r = (t % 6) * 4 + i * 7; R('#ffa31a', 44 - r - 8, 66, 3, 3); R('#ffa31a', 44 + r + 8, 66, 3, 3); R('#ffa31a', 44, 66 - r - 14, 3, 3) }
      papan(100 + gx, 28 + gy, PADAT(), t >= 10 ? '#d23b2f' : '#1a1026')
      const sisa = t < 12 ? 10 : 5, isi = t < 12 ? 1 - t * .02 : 1 - ((t - 12) % 14) / 14
      bar(100, 99, 80, isi, sisa === 5 ? '#d23b2f' : '#ffe6ae')
      teks(sisa + ' detik', 46, 96, sisa === 5 ? '#ff8b7a' : '#ffe6ae', 56)
    },

    'kartu-gunung-meletus'(t) {
      const [gx, gy] = getar(t, 6, 14, 1)
      latar(); judul('GUNUNG MELETUS!'); ket('Separuh papan lawan tertutup abu')
      for (let j = 0; j < 46; j++) { const w = 18 + j * 1.3; R(j % 9 === 8 ? '#5d5368' : '#6f6478', 44 - w / 2 + gx, 62 + j + gy, Math.round(w), 1) }
      R('#ff7a2b', 36 + gx, 62 + gy, 17, 4); R('#ffd86b', 40 + gx, 62 + gy, 9, 2); R('#ff7a2b', 40 + gx, 66 + gy, 3, 14); R('#ff7a2b', 49 + gx, 66 + gy, 2, 8)
      if (t >= 6) for (let i = 0; i < 16; i++) { const p = ((t - 6) * .07 + i / 16) % 1; R(i % 3 ? '#ff7a2b' : '#ffd86b', 44 + (i % 2 ? 1 : -1) * (4 + (i * 7) % 30) * p, 60 - Math.sin(p * Math.PI) * (22 + i % 4 * 6), 3, 3) }
      if (t >= 8) for (let i = 0; i < 5; i++) { const p = maju(t, 8 + i * 2, 24 + i * 2), r = 6 + p * 8; R('rgba(154,148,164,.85)', 40 + i * 9 * p - r / 2, 56 - p * (20 + i * 3) - r / 2, Math.round(r), Math.round(r)) }
      papan(100, 34, PADAT())
      const tutup = maju(t, 16, 30), tinggi = Math.round(32 * tutup)
      for (let j = 0; j < tinggi; j++) for (let i = j % 2; i < 80; i += 2) R((i * 7 + j * 3) % 11 ? '#59545f' : '#8d8896', 100 + i, 98 - j - 1, 1, 1)
      if (tinggi) R('rgba(89,84,95,.6)', 100, 98 - tinggi, 80, tinggi)
      if (t >= 12) for (let i = 0; i < 34; i++) R('#b6b0bf', 100 + (i * 23 + t) % 80, 24 + (i * 17 + t * 3) % 74, 2, 2)
    },

    'kartu-gempa'(t) {
      const baris = [
        ['a', 'b', 'c', '', '', '', '', '', '', 'd'],
        ['', '', 'e', '', 'f', 'f', '', '', 'g', ''],
        ['', '', '', '', 'f', 'f', '', '', '', 'g'],
        ['b', '', '', '', '', 'c', '', 'd', '', ''],
        ['', 'e', 'e', 'e', '', '', '', '', '', 'a'],
      ], bergerak = [0, 2, 4]
      const geser = maju(t, 18, 36), [gx, gy] = getar(t, 2, 16, 3)
      latar(); judul('GEMPA!')
      ket(t < 17 ? '3 baris papan lawan diguncang' : t < 38 ? 'Bergeser 1 petak ke kanan' : 'Balok ujung muncul lagi di kiri')
      const ox = 16 + gx, oy = 26 + gy
      R(t < 16 && t % 6 < 3 ? '#ffa31a' : '#1a1026', ox - 3, oy - 3, 166, 86); R('#140d25', ox - 1, oy - 1, 162, 82)
      x.save(); x.translate(ox, oy); x.scale(2, 2); x.beginPath(); x.rect(0, 0, 80, 40); x.clip()
      baris.forEach((b, j) => {
        const kena = bergerak.includes(j)
        for (let i = 0; i < 10; i++) R(kena ? ((i + j) % 2 ? '#4a3418' : '#584020') : ((i + j) % 2 ? '#1b1230' : '#221839'), i * 8, j * 8, 8, 8)
        // bayangan posisi lama
        if (kena && t >= 18) b.forEach((k, i) => { if (k) for (const [a, c, w, tg] of [[0, 0, 7, 1], [0, 6, 7, 1], [0, 0, 1, 7], [6, 0, 1, 7]]) R('rgba(255,230,174,.4)', i * 8 + a, j * 8 + c, w, tg) })
        b.forEach((k, i) => {
          if (!k) return
          const a = i * 8 + (kena ? geser * 8 : 0)
          batuDi(a, j * 8, k); if (a + 8 > 80) batuDi(a - 80, j * 8, k)
        })
        if (!kena) R('rgba(20,13,37,.55)', 0, j * 8, 80, 8)
        if (kena && i9(b) && t >= 38 && t % 6 < 4) for (const [a, c, w, tg] of [[0, 0, 8, 1], [0, 7, 8, 1], [0, 0, 1, 8], [7, 0, 1, 8]]) R('#fff', a, j * 8 + c, w, tg)
      })
      x.restore()
      if (t >= 12) for (const j of bergerak) {
        const y = oy + j * 16 + 8, maj = t >= 18 && t < 38 ? t % 4 : 0
        for (const a of [2 + maj, 180 + maj]) for (let n = 0; n < 4; n++) R('#ffa31a', a + n * 2, y - 6 + n * 2, 2, 13 - n * 4)
      }
    },

    'kartu-banjir'(t) {
      const g = PADAT(), tempat = [[1, 6], [6, 6], [3, 7], [8, 7]]
      for (const [i, j] of tempat) g[j][i] = t >= 24 ? 'p' : ''
      latar(); judul('BANJIR!'); ket('4 puing di 2 baris bawah lawan')
      lambang('banjir', 18, 38, 3)
      papan(100, 34, g, t >= 8 && t < 32 ? '#4fc3d9' : '#1a1026')
      const naik = maju(t, 6, 20) - maju(t, 28, 38), muka = 112 - Math.round(36 * naik)
      if (naik > 0) for (let a = 0; a < L; a += 2) {
        const b = muka + Math.round(Math.sin((a + t * 6) / 9) * 2)
        R('rgba(63,143,208,.6)', a, b, 2, 113 - b); R('#8fd0f0', a, b, 2, 2)
      }
      for (const [i, j] of tempat) percik(104 + i * 8, 38 + j * 8, maju(t, 24, 34), '#fff')
    },

    'kartu-buto-ijo'(t) {
      const g = PADAT()
      for (const [i, j] of [[4, 3], [5, 3], [4, 4], [5, 4]]) g[j][i] = t >= 28 ? 'p' : ''
      const [gx, gy] = getar(t, 28, 34, 2), kaki = t < 16 && t % 4 < 2
      latar(); judul('BUTO IJO LEWAT!'); ket('Bongkah jatuh, candi lawan roboh')
      // candi lawan di belakang
      const candi = el('canvas', { width: 34, height: 62 }); gambarCandi(candi, t >= 28 ? 39 : 48); x.drawImage(candi, 6 + gx, 49 + gy)
      papan(100 + gx, 34 + gy, g)
      const a = antara(-44, 46, maju(t, 0, 16)), naik = kaki ? -2 : 0
      R('#1a1026', a + 11, 87, 12, 24); R('#4f9a46', a + 12, 88, 10, 22 + naik); R('#1a1026', a + 30, 87, 12, 24); R('#4f9a46', a + 31, 88, 10, 22 - (t < 16 && !kaki ? 2 : 0))
      R('#1a1026', a + 7, 67 + naik, 40, 24); R('#4f9a46', a + 8, 68 + naik, 38, 22); R('#f6c445', a + 8, 84 + naik, 38, 6)
      lambang('buto', a, 22 + naik, 3)
      const lempar = maju(t, 20, 28), bx = antara(a + 44, 132, lempar), by = antara(t < 18 ? 70 : 52, 58, lempar) - Math.sin(lempar * Math.PI) * 30
      R('#4f9a46', a + 42, t < 18 ? 72 + naik : 66, 14, 8)
      if (t < 28) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) batuDi(bx + i * 8, by + j * 8, 'p')
      percik(140, 66, maju(t, 28, 38), '#ffe6ae', 24); percik(23, 66, maju(t, 28, 38), '#a2948f', 14)
      if (t >= 28) teks('-3', 8, 44, '#ff8b7a', 48)
    },

    'kartu-santet'(t) {
      const kena = t >= 14
      latar(kena ? '#2a1140' : '#271a44'); judul('SANTET!'); ket('Lawan membeku 3 detik')
      const layang = (t % 10 < 5 ? 0 : 2)
      lambang('santet', antara(16, 62, maju(t, 6, 14)), 34 + layang, 2)
      papan(100, 34, PADAT(), kena ? '#a25a9e' : '#1a1026')
      if (t >= 8) for (let i = 0; i < 22; i++) {
        const p = ((t - 8) * .04 + i / 22) % 1, r = 4 + (i % 4) * 3
        R(`rgba(${i % 2 ? '162,90,158' : '95,40,130'},${.75 - p * .6})`, 100 + (i * 31) % 80 + Math.sin(p * 7 + i) * 6 - r / 2, 100 - p * 66 - r / 2, r, r)
      }
      if (kena) {
        R('rgba(120,40,160,.42)', 100, 34, 80, 64)
        const sisa = t < 22 ? 3 : t < 30 ? 2 : t < 38 ? 1 : 0
        if (sisa) teks(String(sisa), 140, 66, '#fff', 120, "'Press Start 2P'")
        percik(140, 66, maju(t, 14, 22), '#d9b8ff', 40)
      }
      orang('gajahmada', 20, 62, 1.6)
      if (kena && t < 38) { R('#d9b8ff', 26, 58 + layang, 3, 3); R('#d9b8ff', 56, 56 - layang, 3, 3); R('#d9b8ff', 42, 54 + layang, 2, 2) }
    },
  }

  ADEGAN['hp-kala-korban'] = kalaHp(true)
  ADEGAN['hp-kala-pemilik'] = kalaHp(false)
  const UKURAN = { 'hp-kala-korban': [120, 216], 'hp-kala-pemilik': [120, 216] }
  LAMA['hp-kala-korban'] = LAMA['hp-kala-pemilik'] = 76

  window.adegan = {
    nama: Object.keys(ADEGAN), jumlah: N, lama: LAMA,
    async siap() { await Promise.all([document.fonts.load("32px 'Press Start 2P'"), document.fonts.load("40px VT323")]) },
    bingkai(nama, t) {
      const [w, tg] = UKURAN[nama] ?? [L, T]
      dasar.width = w; dasar.height = tg; hasil.width = w * K; hasil.height = tg * K
      tulisan = []; tempelan = []; x.imageSmoothingEnabled = false
      ADEGAN[nama](t)
      h.imageSmoothingEnabled = false; h.drawImage(dasar, 0, 0, w * K, tg * K)
      for (const [c, a, b, s] of tempelan) h.drawImage(c, a * K, b * K, c.width * s * K, c.height * s * K)
      h.textAlign = 'center'; h.textBaseline = 'middle'
      for (const s of tulisan) {
        h.font = `${s.px}px ${s.huruf}`
        h.fillStyle = '#1a1026'; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) h.fillText(s.isi, s.cx * K + a, s.cy * K + b)
        h.fillStyle = s.warna; h.fillText(s.isi, s.cx * K, s.cy * K)
      }
      return hasil.toDataURL('image/png')
    },
  }
})()
