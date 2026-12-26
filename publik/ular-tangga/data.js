// Data dan potongan tampilan yang dipakai layar utama dan HP. Tanpa Three.js, supaya HP cepat terbuka.
// Urutan karakter sama dengan karakter.js; urutan warna sama dengan PAWN_COL di papan.html.
export const KARAKTER = [['Pak RT', 'Jawa Tengah'], ['Mang Cilok', 'Jawa Barat'], ['Pace Papua', 'Papua'], ['Mbok Jamu', 'Yogyakarta'], ['Uni Padang', 'Sumatera Barat'], ['Bang Ojek', 'Jakarta'], ['Gek Penari', 'Bali'], ['Bu Klotok', 'Kalimantan'], ['Mama Papeda', 'Maluku'], ['Bokem', 'Se-Indonesia']]
export const WARNA = [['#E8453C', '#C93A32', '#FFF'], ['#3C7BE8', '#2F66C4', '#FFF'], ['#F2C230', '#F2C230', '#3A2A1E'], ['#3DB06B', '#3DB06B', '#3A2A1E'], ['#9B59D0', '#7F45AE', '#FFF']]   // alas bidak, latar huruf, huruf
export const DETIK = { santai: [15, 20, 25], gelut: [10, 15, 20] }
export const GAME = ['kgb', 'otak', 'cepat'], NAMA_DUEL = { kgb: 'Kertas, Gunting, Batu', otak: 'Uji Otak', cepat: 'Uji Cepat' }
export const LANDMARK = [['Danau Toba', 'danau-toba', 'Maju 10 petak. Lawan yang kamu lewati mundur 1 petak.'], ['Rumah Gadang', 'rumah-gadang', 'Maju 5 petak. Lawan yang ada sampai 5 petak di belakangmu ikut maju 2 petak.'], ['Monas', 'monas', 'Lihat isi 6 petak di depanmu, lalu pilih maju 1 sampai 6 petak.'], ['Angklung', 'angklung', 'Semua lawan di papan kehilangan 1 kartu. Kamu maju 3 petak untuk tiap kartu, paling sedikit 3.'], ['Borobudur', 'stupa-borobudur', 'Kocok dadu sekali lagi. Langkahmu dikali 3.'], ['Perahu Klotok', 'perahu-klotok', 'Kocok dadu, lalu pilih maju atau mundur sebanyak angkanya.'], ['Candi Bentar', 'candi-bentar', 'Pilih maju 1, 2, atau 3 petak.'], ['Kapal Pinisi', 'kapal-pinisi', 'Berlayar sampai ujung baris.'], ['Komodo', 'komodo', 'Lawan terdekat di depanmu mundur 3 sampai 6 petak, lalu kamu maju sebanyak itu. Bila tidak ada, dicari sampai 10 petak di belakangmu.'], ['Honai', 'honai', 'Kocok dua dadu, lalu pilih satu angkanya.']]

// ---------- data kartu (aturan yang sudah disetujui) ----------
export const KARTU = [
  { id: 'tersandung', k: 'serang', nama: 'Tersandung', efek: 'Satu pemain mundur 1 sampai 10 petak, lalu terkena isi petak itu.' },
  { id: 'ketiduran', k: 'serang', nama: 'Ketiduran', efek: 'Satu pemain kehilangan satu giliran.' },
  { id: 'kerbau', k: 'serang', nama: 'Kerbau Lepas', langka: 'Langka', efek: '', catatan: 'Tidak bisa ditahan kartu apa pun' },
  { id: 'pulang', k: 'serang', nama: 'Pulang Kampung', langka: 'Sangat langka', efek: 'Satu pemain kembali ke petak 1.' },
  { id: 'rebut', k: 'serang', nama: 'Rebut', efek: 'Ambil satu kartu milik pemain lain.' },
  { id: 'payung', k: 'tahan', nama: 'Payung', efek: 'Menahan satu Kartu Serang yang diarahkan kepadamu.' },
  { id: 'cermin', k: 'tahan', nama: 'Cermin', efek: 'Membalikkan Kartu Serang kepada pemain yang memakainya.' },
  { id: 'penawar', k: 'tahan', nama: 'Penawar Bisa', efek: 'Gigitan ular berikutnya tidak berpengaruh. Bidakmu tetap di petak itu.' },
  { id: 'sepeda', k: 'bantu', nama: 'Sepeda', efek: 'Langkah dari dadu dikali 2.' },
  { id: 'ojek', k: 'bantu', nama: 'Ojek', langka: 'Langka', efek: 'Langkah dari dadu dikali 4.' },
  { id: 'kereta', k: 'bantu', nama: 'Kereta', langka: 'Super langka', efek: 'Langkah dari dadu dikali 5, paling jauh 30 petak.' },
  { id: 'pintas', k: 'bantu', nama: 'Jalan Pintas', efek: 'Bidakmu pindah ke kaki tangga terdekat di depanmu, lalu naik.' },
  { id: 'tukar', k: 'bantu', nama: 'Tukar Tempat', efek: 'Bertukar petak dengan pemain tepat di depanmu. Jika kamu terdepan, tukar dengan pemain acak.' },
  { id: 'teleport', k: 'bantu', nama: 'Teleport', langka: 'Super langka', efek: 'Bertukar tempat dengan pemain yang kamu pilih.' },
  { id: 'dobel', k: 'bantu', nama: 'Dadu Dobel', efek: 'Lempar dua dadu untuk satu giliran.' },
  { id: 'duadadu', k: 'bantu', nama: 'Dua Dadu', efek: 'Lempar dua dadu selama 3 giliran berikutnya.', catatan: 'Hanya di mode gelut' },
  { id: 'intip', k: 'bantu', nama: 'Intip', efek: 'Pilih satu lawan dan lihat kartunya.' },
  { id: 'longsor', k: 'bencana', nama: 'Longsor', langka: 'Super langka', efek: 'Semua pemain turun ke baris di bawahnya. Yang berada di baris pertama aman.', catatan: 'Langsung terjadi, tidak bisa ditahan' },
  { id: 'gempa', k: 'bencana', nama: 'Gempa Bumi', langka: 'Super langka', efek: 'Semua pemain terlempar 2 sampai 10 petak, ke depan atau ke belakang.', catatan: 'Langsung terjadi, tidak bisa ditahan' },
  { id: 'beliung', k: 'bencana', nama: 'Puting Beliung', langka: 'Super langka', efek: 'Satu pemain acak mundur 10 sampai 20 petak.', catatan: 'Langsung terjadi, tidak bisa ditahan' },
  { id: 'pandemi', k: 'bencana', nama: 'Pandemi', langka: 'Super langka', efek: 'Satu pemain acak tertidur 2 giliran, atau dua bila bermain 4-5 orang. Duel tetap berlaku.', catatan: 'Langsung terjadi, tidak bisa ditahan' },
]
export const NAMA_KELOMPOK = { serang: 'Serang', tahan: 'Tahan', bantu: 'Bantu', bencana: 'Bencana' }
export const kartu = id => KARTU.find(c => c.id === id)
/** Efek Kerbau Lepas berbeda di tiap mode, sama dengan KERBAU di src/ular-tangga/kartu.ts. Tanpa mode, keduanya disebut. */
export function aturKartu(mode) {
  kartu('kerbau').efek = { santai: 'Kerbau berlari 30 petak ke depan dari tempatmu. Semua pemain di jalurnya terpental mundur 3 sampai 6 petak.', gelut: 'Kerbau berlari 40 petak ke depan dari tempatmu. Semua pemain di jalurnya terpental mundur 5 sampai 15 petak.' }[mode] ?? 'Kerbau berlari ke depan dan mementalkan semua pemain di jalurnya. Santai: lari 30 petak, mundur 3 sampai 6. Gelut: lari 40 petak, mundur 5 sampai 15.'
}
aturKartu()

// ---------- potongan HTML ----------
export const aman = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])   // nama diketik pemain
export const gambar = n => `./png/siap/${n}.webp`
/** Orang yang HP-nya tersambung tetapi masih memuat gambar, dalam satu kalimat: "Ayah, Ibu, dan Dika". Kosong bila semua siap. */
export const belumSiap = O => new Intl.ListFormat('id').format(O.filter(o => !o.bot && o.ada && !o.siap).map(o => aman(o.nama)))
export const badan = c => gambar('badan-' + c)
// di layar 1x dipakai gambar kecil supaya wajah tidak pecah
export const muka = (i, karakter, s = 76) => `<div class="muka" style="--c:${WARNA[i][0]};width:${s}px;height:${s}px"><img alt="" width="${s}" height="${s}" ${s > 60 ? `src="${gambar('wajah-' + karakter)}"` : `srcset="${gambar('kecil-' + karakter)} 1x, ${gambar('wajah-' + karakter)} 2x" src="${gambar('wajah-' + karakter)}"`}></div>`
export const inisial = (i, nama, s = 68) => `<div class="inisial" style="--c:${WARNA[i][1]};--t:${WARNA[i][2]};width:${s}px;height:${s}px;font-size:${Math.max(19, Math.round(s * 0.5))}px" aria-hidden="true">${aman([...nama][0].toUpperCase())}</div>`
/** Kartu yang berkilau di HP, dan berputar saat baru didapat: semua yang berlabel langka. */
export const berkilau = c => !!c.langka
export const mukaKartu = (id, kecil) => `./png/kartu/${id}${kecil ? '-kecil' : ''}.webp`
/** Bingkai, kelompok, ilustrasi, nama, dan label langka adalah satu gambar dari alat/muka-kartu.mjs; hanya teks efeknya HTML. kecil: untuk dua kartu berdampingan. putar: kartu baru didapat. */
export const kartuHTML = (c, { kecil, putar } = {}) => `<article class="kartu ${c.k}${kecil ? ' kecil' : ''}${berkilau(c) ? ` super${putar ? ' putar' : ''}` : ''}"><img class="muka-kartu" width="${kecil ? 180 : 320}" height="${kecil ? 298 : 450}" src="${mukaKartu(c.id, kecil)}" alt="${c.nama}. Kartu ${NAMA_KELOMPOK[c.k]}.${c.langka ? ` ${c.langka}.` : ''}"><div class="teks"><p class="efek">${c.efek}</p>${c.catatan ? `<p class="catatan">${c.catatan}</p>` : ''}</div>${putar && berkilau(c) ? `<img class="balik" alt="" width="300" height="430" src="${gambar('punggung')}">` : ''}</article>`
/** Posisi pemain di antara semua pemain di papan, 1 untuk yang terdepan; 0 selama di luar papan. */
export const posisi = (pemain, i) => pemain[i].petak ? 1 + pemain.filter(x => x.petak > pemain[i].petak).length : 0
export const punggung = (w = 44) => `<img class="pk" alt="Memegang kartu" width="${w}" height="${Math.round(w * 1.43)}" src="${gambar('punggung')}">`
export const SINYAL = ['Terputus', 'Lemah', 'Sedang', 'Bagus']
export const sinyal = (n, ket = '') => `<span class="sinyal" data-n="${n}" title="Sinyal ${SINYAL[n].toLowerCase()}"><i aria-hidden="true"><u></u><u></u><u></u></i><span class="sembunyi">Sinyal ${SINYAL[n].toLowerCase()}</span>${ket}</span>`

// ---------- kejadian menjadi kalimat ----------
const ceritaBencana = (k, N) => {
  const nama = L => L.map(p => N[p]).join(' dan ')
  return { longsor: k.kena.length ? 'Longsor menyeret semua pemain turun' : 'Longsor tidak mengenai siapa pun', gempa: 'Gempa bumi melempar semua pemain', beliung: `Puting beliung membawa ${nama(k.kena.map(x => x.p))}`, pandemi: `${nama(k.tidur)} terkena pandemi` }[k.kartu]
}
/** { ikon, judul, teks } atau null bila tidak perlu diceritakan. N: nama pemain. */
export function cerita(k, N) {
  const K = id => kartu(id).nama, X = N[k.p], Q = N[k.q]
  switch (k.j) {
    case 'masuk': return { ikon: ['muka', k.p], judul: `${X} masuk ke papan`, teks: 'Mulai dari petak 1.' }
    case 'hangus': return { ikon: ['muka', k.p], judul: `${X} dapat tiga kali angka ${k.kembar ? 'kembar' : '6'}`, teks: 'Langkah ketiga hangus.' }
    case 'terlewat': return { ikon: ['gambar', 'ketiduran'], judul: `${X} masih tidur`, teks: 'Gilirannya terlewat.' }
    case 'ular': return { ikon: ['ular'], judul: `${X} dimakan ular`, teks: `Turun dari ${k.dari} ke ${k.ke}.` }
    case 'tangga': return { ikon: ['tangga'], judul: `${X} naik tangga`, teks: `Naik dari ${k.dari} ke ${k.ke}.` }
    case 'penawar': return { ikon: ['gambar', 'penawar'], judul: `${X} selamat dari ular`, teks: `Penawar Bisa terpakai di petak ${k.petak}.` }
    case 'kotak': return { ikon: ['punggung'], judul: `${X} dapat Kartu Misteri`, teks: `Di petak ${k.petak}.` }
    case 'buang': return k.lama ? { ikon: ['punggung'], judul: `${X} membuang kartu lama`, teks: 'Supaya ada tempat untuk kartu baru.' } : { ikon: ['punggung'], judul: `${X} membuang kartu baru`, teks: 'Kartu lamanya tetap disimpan.' }
    case 'pakai': return { ikon: ['gambar', k.kartu], judul: `${X} memakai ${K(k.kartu)}`, teks: k.q === undefined ? kartu(k.kartu).efek : `Sasarannya ${Q}.` }
    case 'percuma': return { ikon: ['gambar', k.kartu], judul: k.kartu === 'kerbau' ? 'Kerbau Lepas tidak mengenai siapa pun' : `${K(k.kartu)} tidak berefek`, teks: { sendiri: 'Belum ada pemain lain di papan.', kosong: 'Belum ada lawan yang memegang kartu.', habis: `${X} tidak punya kartu lain untuk diambil.`, tangga: `Tidak ada tangga lagi di depan ${X}.`, jalur: `Tidak ada pemain di jalur kerbau di depan ${X}.`, dadu: 'Dua Dadu masih berlaku.', sama: 'Semua pemain ada di petak yang sama.', awal: `${Q} masih di petak 1.`, tidur: `${Q} sudah tertidur.` }[k.sebab] }
    case 'tahan': return { ikon: ['gambar', k.dengan], judul: k.dengan === 'payung' ? `${Q} menahan ${K(k.kartu)}` : `${Q} membalikkan ${K(k.kartu)}`, teks: `${K(k.dengan)} otomatis terpakai.` }
    case 'tersandung': return { ikon: ['gambar', 'tersandung'], judul: `${X} tersandung`, teks: `Mundur dari ${k.dari} ke ${k.ke}.` }
    case 'tidur': return { ikon: ['gambar', 'ketiduran'], judul: `${X} tertidur`, teks: 'Kehilangan satu giliran.' }
    case 'pulang': return { ikon: ['gambar', 'pulang'], judul: `${X} pulang kampung`, teks: `Dari petak ${k.dari} kembali ke petak 1.` }
    case 'kerbau': return k.kena.length ? { ikon: ['gambar', 'kerbau'], judul: `Kerbau menabrak ${k.kena.map(x => N[x.p]).join(', ')}`, teks: k.kena.map(x => `${N[x.p]} ke ${x.ke}`).join(', ') } : null   // tanpa korban diceritakan oleh 'percuma'
    case 'bencana': return { ikon: ['gambar', k.kartu], judul: ceritaBencana(k, N), teks: k.kena.length ? k.kena.map(x => `${N[x.p]} ke ${x.ke}`).join(', ') + '.' : k.tidur.length ? 'Tertidur selama 2 giliran.' : 'Semua pemain di baris pertama.' }
    case 'tukar': return { ikon: ['gambar', 'tukar'], judul: `${X} bertukar dengan ${Q}`, teks: `${X} ke ${k.petakP}, ${Q} ke ${k.petakQ}.` }
    case 'teleport': return { ikon: ['gambar', 'teleport'], judul: `${X} bertukar tempat dengan ${Q}`, teks: `${X} ke ${k.petakP}, ${Q} ke ${k.petakQ}.` }
    case 'rebut': return { ikon: ['gambar', 'rebut'], judul: `${X} merebut kartu ${Q}`, teks: 'Isinya hanya diketahui pemiliknya.' }
    case 'intip': return { ikon: ['gambar', 'intip'], judul: `${X} mengintip kartu ${Q}`, teks: `Isinya hanya terlihat di HP ${X}.` }
    case 'landmark': return { ikon: ['landmark', k.landmark], judul: `${X} tiba di ${LANDMARK[k.landmark][0]}`, teks: LANDMARK[k.landmark][2] }
    case 'landmarkTutup': { const L = LANDMARK[k.landmark][0], [judul, teks] = { istirahat: [`${L} sedang istirahat`, k.oleh === k.p ? `Baru saja dipakai ${X}. Muncul lagi di giliran ${X} berikutnya.` : `Sudah dipakai ${N[k.oleh]}. Muncul lagi di giliran ${N[k.oleh]}.`], langkah: [`${L} tidak bisa dipakai`, `Bonusnya hanya untuk langkah dari dadu. ${X} tiba di sini dengan cara lain.`], mangsa: ['Komodo tidak menemukan mangsa', 'Tidak ada lawan di depan atau di 10 petak ke belakang.'] }[k.sebab]; return { ikon: ['landmark', k.landmark], judul, teks } }
    case 'ombak': return { ikon: ['landmark', 0], judul: k.kena.length ? `Ombak menabrak ${k.kena.map(x => N[x.p]).join(', ')}` : `Ombak membawa ${X} maju`, teks: [{ p: k.p, ke: k.ke }, ...k.kena].map(x => `${N[x.p]} ke ${x.ke}`).join(', ') + '.' }
    case 'rontok': return { ikon: ['landmark', 3], judul: `Kartu ${k.kena.map(i => N[i]).join(' dan ')} rontok`, teks: `Kehilangan 1 kartu karena Angklung. ${X} maju ${3 * k.kena.length} petak.` }
    case 'komodo': return { ikon: ['landmark', 8], judul: `Komodo mengejar ${Q}`, teks: `Mundur dari ${k.dari} ke ${k.ke}. ${X} maju ${k.dari - k.ke} petak.` }
    case 'duelSelesai': return { ikon: ['muka', k.menang ?? k.p], judul: k.menang === null ? `Duel ${X} dan ${Q} seri` : `${N[k.menang]} menang duel`, teks: k.mundur.map(x => `${N[x.p]} ke ${x.ke}`).join(', ') + '.' }
    case 'selesai': return { ikon: ['muka', k.urutan[0]], judul: `${N[k.urutan[0]]} sampai di finis`, teks: 'Permainan selesai.' }
  } return null
}
