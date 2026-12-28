// Bunyi Perang Petasan, semuanya dibuat peramban (Web Audio), tanpa berkas rekaman.
// Tiga arah (A balok mainan, B arcade 8-bit, C gang viral); PILIHAN menentukan arah tiap bunyi.
// Sumbernya docs/contoh-suara-petasan.html, tempat bunyi-bunyi ini didengar dan dipilih.

export const PILIHAN = {}
for (const [arah, daftar] of Object.entries({
  A: 'ledak rantai ambil pulih kena tarik paket-skill paket-tema pelari-skill pelari-tema mancing-skill mancing-tema',
  B: 'tombol pilih taruh armor sempit tembok motor akhir seri horeg-skill horeg-tema streamer-skill streamer-tema',
  C: 'mulai jalan lempar sumbu hancur tendang lambat pisang gugur tumbuh menang musik musik-akhir pendaki-skill pendaki-tema',
})) for (const id of daftar.split(' ')) PILIHAN[id] = arah

const hz = m => 440 * 2 ** ((m - 69) / 12)

// ---------- alat dasar ----------
function selubung(x, k, t, lama, kuat, serang = .004, tahan = 0) {
  const g = x.createGain()
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kuat, t + serang)
  if (tahan) g.gain.setValueAtTime(kuat, t + Math.max(serang, lama * tahan))
  g.gain.exponentialRampToValueAtTime(.0001, t + lama); g.connect(k); return g
}
function osc(x, k, t, f, lama, { w = 'sine', kuat = .2, ke, serang, tahan, getar, tapis, jenis = 'lowpass', q = 1 } = {}) {
  const o = x.createOscillator(); o.type = w; o.frequency.setValueAtTime(f, t)
  if (ke) o.frequency.exponentialRampToValueAtTime(ke, t + lama)
  if (getar) { const l = x.createOscillator(), d = x.createGain(); l.frequency.value = getar[0]; d.gain.value = getar[1]; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + lama + .02) }
  let ke2 = selubung(x, k, t, lama, kuat, serang, tahan)
  if (tapis) { const b = x.createBiquadFilter(); b.type = jenis; b.frequency.value = tapis; b.Q.value = q; b.connect(ke2); ke2 = b }
  o.connect(ke2); o.start(t); o.stop(t + lama + .02)
}
function derau(x, k, t, lama, { kuat = .3, f = 1000, ke, jenis = 'lowpass', q = .7, serang, tahan } = {}) {
  const isi = x.createBuffer(1, Math.ceil(x.sampleRate * lama) + 1, x.sampleRate), d = isi.getChannelData(0)
  for (let i = 0, n = 12345; i < d.length; i++) { n = n * 16807 % 2147483647; d[i] = n / 1073741824 - 1 }
  const s = x.createBufferSource(), b = x.createBiquadFilter(); s.buffer = isi; b.type = jenis; b.Q.value = q
  b.frequency.setValueAtTime(f, t); if (ke) b.frequency.exponentialRampToValueAtTime(ke, t + lama)
  s.connect(b).connect(selubung(x, k, t, lama, kuat, serang, tahan)); s.start(t)
}

// ---------- tiga arah ----------
// Tiap arah punya alat bernama sama, jadi satu susunan nada menghasilkan tiga rasa yang berbeda.
const ARAH = {
  A: { nama: 'Balok Mainan', tangga: [0, 2, 4, 7, 9], dasar: 72, alat: (x, k) => ({
    nada: (t, m, d = .25, v = .3) => { v *= 1.45; osc(x, k, t, hz(m), Math.min(d + .15, .8), { kuat: v }); osc(x, k, t, hz(m) * 3.9, .07, { kuat: v * .35 }) },
    bass: (t, m, d = .25, v = .32) => osc(x, k, t, hz(m), d + .08, { w: 'triangle', kuat: v * 1.4 }),
    bum: (t, v = .5) => osc(x, k, t, 150, .16, { kuat: v, ke: 60 }),
    tak: (t, v = .25) => { osc(x, k, t, 820, .05, { w: 'triangle', kuat: v }); derau(x, k, t, .03, { kuat: v, f: 1900, jenis: 'bandpass', q: 3 }) },
    cis: (t, v = .08) => derau(x, k, t, .035, { kuat: v, f: 6000, jenis: 'highpass' }),
    klik: (t, v = .3) => { osc(x, k, t, 1200, .03, { w: 'triangle', kuat: v, ke: 600 }); derau(x, k, t, .015, { kuat: v * .6, f: 3000, jenis: 'bandpass' }) },
    luncur: (t, a, b, d = .3, v = .25) => osc(x, k, t, hz(a), d, { kuat: v, ke: hz(b), getar: [14, 14], tahan: .7 }),
    ledak: (t, v = .8, u = 1) => {
      v *= 1.7
      osc(x, k, t, 210 * u, .22, { w: 'triangle', kuat: v * .8, ke: 45 }); derau(x, k, t, .12, { kuat: v, f: 2600, ke: 400 })
      for (let i = 0; i < 12; i++) osc(x, k, t + .08 + i * .034 + (i * 7 % 5) * .008, 500 + (i * 397 % 900), .045, { w: 'triangle', kuat: v * .22 * (1 - i / 16), ke: 300 })
    },
    desis: (t, d, v = .1) => derau(x, k, t, d, { kuat: v, f: 3800, ke: 6500, jenis: 'bandpass', q: 1.6, serang: .05, tahan: .9 }),
    pecah: t => { for (let i = 0; i < 9; i++) osc(x, k, t + i * .028, 300 + (i * 523 % 700), .06, { w: 'triangle', kuat: .3 - i * .02, ke: 180 }); derau(x, k, t, .1, { kuat: .3, f: 1500 }) },
    klakson: (t, d = .25) => { osc(x, k, t, hz(79), d, { w: 'triangle', kuat: .3, tahan: .8 }); osc(x, k, t, hz(83), d, { w: 'triangle', kuat: .25, tahan: .8 }) },
  }), ketuk: { bum: [0, 8, 16, 24], tak: [4, 12, 20, 28], cis: [2, 6, 10, 14, 18, 22, 26, 30] } },

  B: { nama: 'Arcade 8-bit', keras: .8, tangga: [0, 3, 5, 7, 10], dasar: 69, alat: (x, k) => ({
    nada: (t, m, d = .18, v = .11) => osc(x, k, t, hz(m), d, { w: 'square', kuat: v, tahan: .75 }),
    bass: (t, m, d = .2, v = .29) => osc(x, k, t, hz(m), d, { w: 'triangle', kuat: v, tahan: .8 }),
    bum: (t, v = .45) => osc(x, k, t, 200, .11, { w: 'square', kuat: v * .55, ke: 45 }),
    tak: (t, v = .25) => derau(x, k, t, .09, { kuat: v, f: 2200, jenis: 'highpass' }),
    cis: (t, v = .07) => derau(x, k, t, .025, { kuat: v, f: 8000, jenis: 'highpass' }),
    klik: (t, v = .14) => { osc(x, k, t, 880, .03, { w: 'square', kuat: v }); osc(x, k, t + .03, 1760, .03, { w: 'square', kuat: v }) },
    luncur: (t, a, b, d = .3, v = .13) => { const n = Math.max(4, Math.round(d / .03)); for (let i = 0; i < n; i++) osc(x, k, t + i * d / n, hz(a + (b - a) * i / (n - 1)), d / n + .005, { w: 'square', kuat: v, tahan: .8 }) },
    ledak: (t, v = .8, u = 1) => {
      v *= 1.15
      derau(x, k, t, .55, { kuat: v, f: 5000 * u, ke: 120, tahan: .2 }); osc(x, k, t, 180 * u, .3, { w: 'square', kuat: v * .35, ke: 35 })
      for (let i = 0; i < 5; i++) derau(x, k, t + .12 + i * .07, .05, { kuat: v * .25 * (1 - i / 6), f: 900 })
    },
    desis: (t, d, v = .06) => derau(x, k, t, d, { kuat: v, f: 7000, jenis: 'highpass', serang: .03, tahan: .92 }),
    pecah: t => { for (let i = 0; i < 6; i++) derau(x, k, t + i * .045, .035, { kuat: .35 - i * .04, f: 3000 - i * 350 }); osc(x, k, t, 240, .15, { w: 'square', kuat: .12, ke: 70 }) },
    klakson: (t, d = .25) => { osc(x, k, t, hz(76), d, { w: 'square', kuat: .12, tahan: .85 }); osc(x, k, t, hz(81), d, { w: 'square', kuat: .1, tahan: .85 }) },
  }), ketuk: { bum: [0, 6, 8, 16, 22, 24], tak: [4, 12, 20, 28], cis: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30] } },

  C: { nama: 'Gang Viral', tangga: [0, 2, 3, 7, 8], dasar: 69, alat: (x, k) => ({
    // suling: nada bergetar ditambah embusan napas
    nada: (t, m, d = .25, v = .26) => { const l = Math.max(d, .12) + .06; osc(x, k, t, hz(m), l, { w: 'triangle', kuat: v, serang: .025, tahan: .7, getar: [6, hz(m) * .012] }); derau(x, k, t, Math.min(l, .12), { kuat: v * .22, f: hz(m) * 2, jenis: 'bandpass', q: 4 }) },
    bass: (t, m, d = .25, v = .26) => osc(x, k, t, hz(m), d + .06, { w: 'sawtooth', kuat: v, tapis: 650, q: 3, tahan: .6 }),
    bum: (t, v = .55) => { osc(x, k, t, 130, .22, { kuat: v, ke: 62 }); derau(x, k, t, .02, { kuat: v * .3, f: 900 }) },
    tak: (t, v = .28) => { osc(x, k, t, 420, .07, { kuat: v, ke: 260 }); derau(x, k, t, .045, { kuat: v, f: 3200, jenis: 'bandpass', q: 2 }) },
    cis: (t, v = .07) => { derau(x, k, t, .05, { kuat: v, f: 5200, jenis: 'highpass' }) },
    klik: (t, v = .35) => { osc(x, k, t, 900, .06, { w: 'triangle', kuat: v, ke: 760 }); osc(x, k, t, 2430, .03, { kuat: v * .3 }) },   // kentongan
    luncur: (t, a, b, d = .3, v = .24) => osc(x, k, t, hz(a), d, { w: 'triangle', kuat: v, ke: hz(b), getar: [7, hz(a) * .02], tahan: .75 }),
    ledak: (t, v = .62, u = 1) => {
      for (let i = 0; i < 4; i++) derau(x, k, t + i * .045, .05, { kuat: v * (i ? .55 : 1), f: 1800 + i * 500, jenis: 'highpass' })   // renteng mercon
      osc(x, k, t, 95 * u, .7, { kuat: v, ke: 34, tahan: .35 }); derau(x, k, t, .35, { kuat: v * .7, f: 1400, ke: 160 })
      derau(x, k, t + .3, .2, { kuat: v * .2, f: 900 })
    },
    desis: (t, d, v = .1) => { derau(x, k, t, d, { kuat: v, f: 4500, jenis: 'bandpass', q: 1, serang: .04, tahan: .9 }); for (let i = 0; i < d * 9; i++) derau(x, k, t + i / 9 + (i * 3 % 5) / 90, .02, { kuat: v * 1.5, f: 7000, jenis: 'highpass' }) },
    pecah: t => { derau(x, k, t, .16, { kuat: .45, f: 2400, ke: 500 }); for (let i = 0; i < 5; i++) osc(x, k, t + .02 + i * .04, 1500 - i * 190, .05, { w: 'triangle', kuat: .2 }) },
    klakson: (t, d = .25) => { for (const m of [74, 78]) osc(x, k, t, hz(m), d, { w: 'sawtooth', kuat: .13, tapis: 2600, tahan: .85 }) },   // klakson bus
  }), ketuk: { bum: [0, 3, 7, 8, 11, 16, 19, 23, 24, 27], tak: [4, 6, 12, 14, 15, 20, 22, 28, 30, 31], cis: [2, 10, 18, 26] } },
}
function siapkan(x, k, huruf) {
  const g = ARAH[huruf], a = g.alat(x, k), n = g.tangga.length
  a.x = x; a.k = k; a.g = g
  a.m = (d, oktaf = 0) => g.dasar + g.tangga[((d % n) + n) % n] + 12 * (Math.floor(d / n) + oktaf)   // derajat tangga nada ke nomor MIDI
  a.deret = (t, derajat, jarak, lama, kuat, oktaf = 0) => derajat.forEach((d, i) => a.nada(t + i * jarak, a.m(d, oktaf), lama, kuat))
  return a
}

// ---------- aksi: [kode, nama, keterangan, lama detik, susunan] ----------
const AKSI = [
  ['Menu dan mulai', [
    ['tombol', 'Ketuk tombol', 'HP dan TV', .2, (a, t) => a.klik(t)],
    ['pilih', 'Pilih robot', 'HP', .5, (a, t) => a.deret(t, [2, 4], .08, .14)],
    ['mulai', 'Hitung mundur 3, 2, 1, mulai', 'TV', 4, (a, t) => { for (let i = 0; i < 3; i++) { a.nada(t + i, a.m(0), .16); a.tak(t + i) } a.bum(t + 3); a.deret(t + 3, [2, 4, 5], .001, .6, .2); a.klakson(t + 3, .4) }],
  ]],
  ['Gerak dan petasan', [
    ['jalan', 'Langkah robot', 'HP pemilik, pelan', 1.1, (a, t) => { for (let i = 0; i < 4; i++) a.klik(t + i * .24, .09) }],
    ['taruh', 'Taruh petasan', 'HP dan TV', .6, (a, t) => { a.klik(t); a.bum(t + .03, .35); a.desis(t + .08, .35, .05) }],
    ['lempar', 'Lempar petasan', 'HP dan TV', .6, (a, t) => { a.luncur(t, a.m(0), a.m(7), .18); a.luncur(t + .18, a.m(7), a.m(2), .2); a.klik(t + .4) }],
    ['sumbu', 'Sumbu menyala 3 detik', 'TV, makin cepat', 3.1, (a, t) => { a.desis(t, 2.9); let s = 0, j = .45; while (s < 2.85) { a.klik(t + s, .16); s += j; j = Math.max(.1, j * .82) } }],
    ['ledak', 'Ledakan', 'TV', 1, (a, t) => a.ledak(t)],
    ['rantai', 'Ledakan berantai', 'TV, nada naik', 1.3, (a, t) => { for (let i = 0; i < 3; i++) a.ledak(t + i * .16, .6, 1 + i * .25) }],
    ['hancur', 'Tumpukan hancur', 'TV', .6, (a, t) => a.pecah(t)],
    ['tendang', 'Tendang petasan', 'HP dan TV', .6, (a, t) => { a.bum(t, .6); a.tak(t, .35); a.luncur(t + .05, a.m(5), a.m(0), .25) }],
  ]],
  ['Item dan akibat', [
    ['ambil', 'Ambil item', 'HP pemilik', .6, (a, t) => a.deret(t, [0, 2, 4, 5], .06, .1)],
    ['pulih', 'HP bertambah', 'HP pemilik', 1, (a, t) => a.deret(t, [2, 4, 7], .14, .35, .22)],
    ['kena', 'Kena ledakan', 'HP korban, dengan getar', .9, (a, t) => { a.bum(t, .7); a.luncur(t + .04, a.m(4), a.m(-3), .35, .25); a.pecah(t + .02) }],
    ['armor', 'Armor menahan', 'HP korban', .8, (a, t) => { for (const [f, l] of [[523, .6], [1397, .35], [2217, .2]]) osc(a.x, a.k, t, f, l, { w: 'triangle', kuat: .25 }); a.tak(t, .35) }],
    ['lambat', 'Kena lambat', 'HP korban', 1, (a, t) => { for (let i = 0; i < 4; i++) a.luncur(t + i * .2, a.m(3 - i), a.m(1 - i), .18, .2) }],
    ['tarik', 'Ditarik kail', 'HP korban', .9, (a, t) => { for (let i = 0; i < 9; i++) a.klik(t + i * .05, .2); a.luncur(t + .1, a.m(-3), a.m(7), .5) }],
    ['pisang', 'Terpeleset kulit pisang', 'HP korban', .9, (a, t) => { a.luncur(t, a.m(9), a.m(-2), .45); a.bum(t + .48, .6); a.tak(t + .6) }],
    ['gugur', 'Gugur', 'HP dan TV', 1.6, (a, t) => { [4, 3, 2].forEach((d, i) => a.nada(t + i * .22, a.m(d, -1), .2)); a.luncur(t + .66, a.m(0, -1), a.m(-4, -1), .6, .28); a.bum(t + 1.2) }],
  ]],
  ['Arena', [
    ['tumbuh', 'Tanda tumpukan tumbuh lagi', 'TV', .8, (a, t) => a.deret(t, [4, 7], .22, .25, .18, 1)],
    ['sempit', 'Aba-aba arena menyempit', 'TV dan HP', 1.6, (a, t) => { for (let i = 0; i < 6; i++) a.nada(t + i * .22, a.m(i % 2 ? 1 : 4), .18, .24) }],
    ['tembok', 'Tembok jatuh', 'TV', .8, (a, t) => { a.bum(t, .8); osc(a.x, a.k, t, 70, .4, { kuat: .5, ke: 35 }); derau(a.x, a.k, t, .3, { kuat: .35, f: 500 }) }],
    ['motor', 'Motor kurir "PAKEEET"', 'TV', 1.8, (a, t) => {
      osc(a.x, a.k, t, 75, 1.6, { w: 'sawtooth', kuat: .2, ke: 150, getar: [38, 22], tapis: 1200, tahan: .8 })
      a.klakson(t + .1, .12); a.klakson(t + .28, .12)
      const seru = (s, lama, f, ke, huruf) => { for (const [fk, q] of huruf) osc(a.x, a.k, t + s, f, lama, { w: 'sawtooth', kuat: .5, ke, tapis: fk, jenis: 'bandpass', q, serang: .02, tahan: .6 }) }
      seru(.5, .18, 230, 250, [[800, 6], [1200, 8]]); derau(a.x, a.k, t + .72, .04, { kuat: .3, f: 1800 }); seru(.76, .72, 300, 390, [[450, 7], [2100, 9]]); derau(a.x, a.k, t + 1.5, .05, { kuat: .25, f: 4000, jenis: 'highpass' })
    }],
    ['akhir', '30 detik terakhir', 'TV', 2.1, (a, t) => { for (let i = 0; i < 8; i++) { a.tak(t + i * .25, .3); a.nada(t + i * .25, a.m(i % 2 ? 2 : 4, 1), .08, .12) } }],
    ['menang', 'Menang', 'TV dan HP pemenang', 2.2, (a, t) => { [[0, 0], [.14, 2], [.28, 4], [.42, 5], [.7, 4], [.84, 5]].forEach(([s, d]) => { a.nada(t + s, a.m(d), .16); a.bass(t + s, a.m(d, -2), .14) }); a.deret(t + 1.1, [5, 7, 9], .002, .8, .18); a.bum(t + 1.1); a.klakson(t + 1.1, .5) }],
    ['seri', 'Waktu habis, seri', 'TV dan HP', 1.3, (a, t) => { a.nada(t, a.m(3), .3); a.nada(t + .35, a.m(1), .7); a.bum(t + .35, .4) }],
  ]],
]

// ---------- robot ----------
// lagu: [ketukan seperenambelas, derajat, panjang]; 32 ketukan = dua birama, diputar dua kali
const ROBOT = [
  { id: 'paket', nama: 'Si Paket', warna: '#EE8A2B', ciri: 'Kurir yang mantap: langkah pasti, lakban, bel rumah', bpm: 112, bass: [0, 0, -3, -2],
    lagu: [[0, 0, 2], [3, 0, 1], [4, 2, 2], [6, 4, 2], [8, 3, 4], [12, 2, 3], [16, 0, 2], [19, 0, 1], [20, 2, 2], [22, 4, 2], [24, 5, 2], [26, 4, 2], [28, 2, 4]],
    khas: (a, t) => { a.nada(t, a.m(4, 1), .18, .18); a.nada(t + .2, a.m(2, 1), .3, .18) },
    skillKet: 'Lakban ditarik, kardus berdiri, terkunci', skill: (a, t) => { derau(a.x, a.k, t, .35, { kuat: .35, f: 800, ke: 4200, jenis: 'bandpass', q: 4, tahan: .8 }); a.bum(t + .4, .7); a.pecah(t + .42); a.nada(t + .6, a.m(5, 1), .2, .22) } },
  { id: 'horeg', nama: 'DJ Horeg', warna: '#7347CF', ciri: 'Berat dan berulang: dada speaker, scratch piringan', bpm: 128, bass: [0, 0, 0, 1],
    lagu: [[0, 4, 1], [2, 4, 1], [3, 4, 1], [6, 3, 2], [8, 4, 6], [16, 4, 1], [18, 4, 1], [19, 5, 1], [22, 4, 2], [24, 2, 3], [28, 0, 3]],
    khas: (a, t) => { for (let i = 0; i < 4; i++) derau(a.x, a.k, t + i * .085, .07, { kuat: .3, f: i % 2 ? 2600 : 700, ke: i % 2 ? 700 : 2600, jenis: 'bandpass', q: 6 }) },
    skillKet: 'Ancang-ancang setengah detik, lalu tiga dentum horeg', skill: (a, t) => { a.luncur(t, a.m(-5), a.m(5), .48, .2); for (let i = 0; i < 3; i++) { const s = t + .5 + i * .2; osc(a.x, a.k, s, 72, .19, { kuat: .85, ke: 46, tahan: .5 }); a.bass(s, a.m(0, -2), .14, .3); a.tak(s, .2) } a.klakson(t + 1.12, .3) } },
  { id: 'pelari', nama: 'Si Pelari', warna: '#E5433D', ciri: 'Paling cepat: peluit, kaki per, nada berlari', bpm: 160, bass: [0, 2, 3, 4],
    lagu: [[0, 0, 1], [1, 1, 1], [2, 2, 1], [3, 4, 1], [4, 5, 3], [8, 4, 1], [9, 5, 1], [10, 6, 1], [11, 7, 1], [12, 9, 3], [16, 7, 1], [18, 5, 1], [19, 7, 1], [20, 9, 3], [24, 7, 1], [25, 6, 1], [26, 5, 1], [27, 4, 1], [28, 5, 4]],
    khas: (a, t) => osc(a.x, a.k, t, 2300, .28, { kuat: .14, getar: [28, 160], tahan: .85 }),
    skillKet: 'Peluit, per melenting, langkah makin rapat', skill: (a, t) => { osc(a.x, a.k, t, 2300, .25, { kuat: .16, getar: [28, 160], tahan: .85 }); a.luncur(t + .25, a.m(-4), a.m(8), .22); let s = .5, j = .14; for (let i = 0; i < 12; i++) { a.tak(t + s, .22); s += j; j = Math.max(.055, j * .88) } a.luncur(t + .5, a.m(0, 1), a.m(5, 1), .8, .1) } },
  { id: 'streamer', nama: 'Si Gamer', warna: '#15AFA4', ciri: 'Arpeggio naik turun, papan ketik, bunyi naik level', bpm: 140, bass: [0, 0, 3, 4],
    lagu: [[0, 0, 1], [2, 2, 1], [4, 4, 1], [6, 5, 1], [8, 7, 2], [11, 5, 1], [12, 4, 3], [16, 1, 1], [18, 3, 1], [20, 5, 1], [22, 6, 1], [24, 8, 2], [27, 7, 1], [28, 5, 4]],
    khas: (a, t) => { for (let i = 0; i < 7; i++) derau(a.x, a.k, t + i * .055 + (i % 3) * .012, .018, { kuat: .28, f: 2600 + (i % 3) * 700, jenis: 'bandpass', q: 3 }) },
    skillKet: 'Muncul hologram dengan suara glitch, lalu tukar tempat', skill: (a, t) => { for (let i = 0; i < 12; i++) a.nada(t + i * .035, a.m((i * 7) % 11, 1), .04, .14); derau(a.x, a.k, t, .45, { kuat: .12, f: 500, ke: 6000, jenis: 'bandpass', q: 3 }); a.luncur(t + .6, a.m(9), a.m(-1), .12, .2); a.luncur(t + .72, a.m(-1), a.m(9), .14, .2); a.klik(t + .9) } },
  { id: 'pendaki', nama: 'Pendaki Healing', warna: '#3F9E58', ciri: 'Tenang dan lapang: angin gunung, burung', bpm: 84, bass: [0, 3, 2, 0], sepi: true,
    lagu: [[0, 4, 6], [6, 2, 4], [10, 3, 6], [16, 5, 8], [24, 4, 4], [28, 2, 4]],
    khas: (a, t) => { for (const s of [0, .18, .5]) osc(a.x, a.k, t + s, 2600, .12, { kuat: .12, ke: 3900 }) },
    skillKet: 'Embusan angin, denting pemulihan, kicau burung', skill: (a, t) => { derau(a.x, a.k, t, 2, { kuat: .12, f: 500, ke: 1100, jenis: 'bandpass', q: 1.2, serang: .7 }); a.deret(t + .15, [0, 2, 4, 5, 7], .28, .7, .2); for (const s of [1.6, 1.78]) osc(a.x, a.k, t + s, 2700, .12, { kuat: .12, ke: 4000 }) } },
  { id: 'mancing', nama: 'Mancing Mania', warna: '#2F72BF', ciri: 'Santai bergoyang: cipratan air, gulungan joran', bpm: 96, bass: [0, -2, 1, 0],
    lagu: [[0, 2, 3], [3, 1, 1], [4, 0, 4], [10, 2, 2], [12, 4, 4], [16, 5, 3], [19, 4, 1], [20, 2, 4], [26, 1, 2], [28, 0, 4]],
    khas: (a, t) => { osc(a.x, a.k, t, 320, .09, { kuat: .35, ke: 900 }); derau(a.x, a.k, t + .06, .18, { kuat: .14, f: 2500, ke: 600 }) },
    skillKet: 'Kail diayun, plung, digulung, ditarik', skill: (a, t) => { derau(a.x, a.k, t, .35, { kuat: .25, f: 600, ke: 3600, jenis: 'bandpass', q: 2.5, serang: .15 }); osc(a.x, a.k, t + .4, 300, .1, { kuat: .45, ke: 950 }); derau(a.x, a.k, t + .45, .2, { kuat: .2, f: 2500, ke: 500 }); for (let i = 0; i < 12; i++) a.klik(t + .65 + i * .045, .2); a.luncur(t + 1.2, a.m(-3), a.m(6), .35) } },
]

function lagu(a, t, { bpm, lagu: nadanya, bass, sepi }, putaran = 2) {
  const k = 60 / bpm / 4, K = a.g.ketuk
  for (let p = 0; p < putaran; p++) {
    const awal = t + p * 32 * k
    for (const [s, d, l] of nadanya) a.nada(awal + s * k, a.m(d), l * k * .9, sepi ? .2 : undefined)
    for (let i = 0; i < 16; i++) { if (sepi && i % 4) continue; a.bass(awal + i * 2 * k, a.m(bass[i >> 2], -2) + (i % 2 ? 12 : 0), sepi ? k * 6 : k * 1.4, sepi ? .2 : undefined) }
    if (sepi) { for (const s of [0, 16]) a.bum(awal + s * k, .3); for (const s of [8, 24]) a.cis(awal + s * k, .05); continue }
    for (const s of K.bum) a.bum(awal + s * k)
    for (const s of K.tak) a.tak(awal + s * k, .18)
    for (const s of K.cis) a.cis(awal + s * k)
  }
  return putaran * 32 * k
}
const ARENA = { bpm: 124, bass: [0, 0, 3, 4], lagu: [[0, 0, 2], [4, 2, 2], [8, 3, 2], [11, 2, 1], [12, 0, 4], [16, 4, 2], [20, 5, 2], [24, 4, 2], [27, 3, 1], [28, 2, 4]] }

export const BUNYI = Object.fromEntries([...AKSI.flatMap(([, daftar]) => daftar).map(([id, , , , main]) => [id, main]), ...ROBOT.map(r => [r.id + '-skill', r.skill])])
// satu langkah kaki; 'jalan' di contoh adalah empat langkah berturut-turut
BUNYI.langkah = (a, t) => a.klik(t, .09)
PILIHAN.langkah = PILIHAN.jalan
export const SKILL_ROBOT = Object.fromEntries(ROBOT.map(r => [r.id, r.id + '-skill']))

const LAGU = { musik: ARENA, 'musik-akhir': { ...ARENA, bpm: 152 } }
const KERAS_MUSIK = .45, KERAS_INDUK = .8

let ctx = null, induk = null, keras = null, nyala = true, dijeda = false, mau = null, berikut = 0, busLagu = null, busTema = null
const saluran = new Map(), pendengar = [], riwayat = []
try { nyala = localStorage.getItem('petasan-suara') !== 'mati' } catch { /* tanpa simpanan: nyala */ }
const terdengar = () => nyala && ctx?.state === 'running'
const kabari = () => pendengar.forEach(f => f())
const tersembunyi = () => typeof document !== 'undefined' && document.hidden

function bus(volume = 1) { const g = ctx.createGain(); g.gain.value = volume; g.connect(induk); return g }
/** Jeda permainan atau halaman tersembunyi membekukan jam suara, jadi sumbu dan musik lanjut dari tempatnya. */
function atur() {
  if (!ctx) return
  if (dijeda || tersembunyi()) ctx.suspend().catch(() => {})
  else if (ctx.state !== 'running') ctx.resume().catch(() => {})
}
// peramban baru mengizinkan suara sesudah halaman disentuh
function bangun() {
  if (!ctx) {
    try { ctx = new AudioContext() } catch { return }
    induk = ctx.createDynamicsCompressor(); keras = ctx.createGain(); keras.gain.value = nyala ? KERAS_INDUK : 0
    induk.connect(keras).connect(ctx.destination); ctx.onstatechange = kabari
  }
  atur()
}
function mainkan(id, ke) {
  const huruf = PILIHAN[id], g = ctx.createGain(); g.gain.value = ARAH[huruf].keras ?? 1; g.connect(ke)
  const a = siapkan(ctx, g, huruf), t = ctx.currentTime + .01
  const tema = ROBOT.find(r => r.id + '-tema' === id)
  if (tema) { tema.khas(a, t); lagu(a, t + .5, tema) } else BUNYI[id](a, t)
  return g
}

export const suara = {
  /** kunci: bunyi panjang yang bisa dihentikan lagi lewat henti(kunci). */
  bunyi(id, kunci) {
    if (!terdengar()) return
    if (id === 'mulai') { busTema?.disconnect(); busTema = null }
    if (id.endsWith('-tema')) { busTema?.disconnect(); busTema = bus(); mainkan(id, busTema) }
    else if (kunci !== undefined) { const g = bus(); saluran.set(kunci, g); mainkan(id, g) }
    else mainkan(id, induk)
    riwayat.push(id); if (riwayat.length > 200) riwayat.shift()
  },
  henti(kunci) { saluran.get(kunci)?.disconnect(); saluran.delete(kunci) },
  /** Musik ronde: 'musik', 'musik-akhir', atau null untuk diam. */
  musik(nama) {
    if (nama === mau) return
    mau = nama; busLagu?.disconnect(); busLagu = null; berikut = 0
    if (nama) { busTema?.disconnect(); busTema = null }
  },
  jeda(ya) { if (ya !== dijeda) { dijeda = ya; atur() } },
  /** Untuk tombol: menyala walau sementara dibekukan jeda atau halaman tersembunyi. */
  get aktif() { return nyala && !!ctx && (ctx.state === 'running' || dijeda || tersembunyi()) },
  get nyala() { return nyala },
  ganti() {
    nyala = !suara.aktif
    try { localStorage.setItem('petasan-suara', nyala ? 'nyala' : 'mati') } catch { /* tidak diingat */ }
    if (nyala) bangun()
    if (keras) keras.gain.value = nyala ? KERAS_INDUK : 0
    kabari()
  },
  saatBerubah(f) { pendengar.push(f); f() },
  get uji() { return { nyala, keadaan: ctx?.state ?? null, musik: mau, riwayat: [...riwayat], sumbu: saluran.size } },
}

if (typeof document !== 'undefined') {
  for (const j of ['pointerdown', 'keydown']) addEventListener(j, e => { if (nyala && !e.target.closest?.('[data-suara]')) bangun() }, true)
  document.addEventListener('visibilitychange', atur)
  setInterval(() => {
    if (!mau || !terdengar()) return
    if (berikut < ctx.currentTime) berikut = ctx.currentTime + .05
    if (berikut > ctx.currentTime + .3) return
    busLagu ??= bus(KERAS_MUSIK)
    const g = ctx.createGain(); g.gain.value = ARAH[PILIHAN[mau]].keras ?? 1; g.connect(busLagu)
    berikut += lagu(siapkan(ctx, g, PILIHAN[mau]), berikut, LAGU[mau], 1)
  }, 100)
  // tiap tombol bertanda data-suara menyalakan atau membisukan suara perangkat itu
  for (const t of document.querySelectorAll('[data-suara]')) {
    t.onclick = () => suara.ganti()
    suara.saatBerubah(() => { t.setAttribute('aria-pressed', String(suara.aktif)); t.classList.toggle('bisu', !suara.aktif) })
  }
}
