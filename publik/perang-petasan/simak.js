// Memilih bunyi dari potret dan kejadian yang diterima TV atau HP. Tanpa suara, gambar, dan jam nyata.
// TV membunyikan seisi arena; HP hanya yang menyangkut robot pemiliknya (aku) dan aba-aba untuk semua.
import { bahayaSempit } from './akhir.js'
import { SKILL_ROBOT } from './suara.js'

const SUMBU_SERENTAK = 2   // lebih dari ini desisnya menutupi bunyi lain
// kejadian: [bunyi, di TV]. Di HP, semuanya hanya untuk pemilik kejadiannya.
const KEJADIAN = {
  taruh: ['taruh', true], lempar: ['lempar', true], tendang: ['tendang', true], pisang: ['lempar', true], gugur: ['gugur', true],
  kena: ['kena', false], armor: ['armor', false], lambat: ['lambat', false], tarik: ['tarik', false], terpeleset: ['pisang', false],
  ambil: ['ambil', false], pulih: ['pulih', false],
}

/** Robot yang baru dipilih seorang pemain (bukan bot), atau null. */
export function robotBaru(lama, baru) {
  return baru.find((o, i) => !o.bot && o.robot && o.robot !== lama[i]?.robot)?.robot ?? null
}

/** aku: nomor robot pemilik HP; null untuk TV. Hasilnya fungsi yang dipanggil tiap ada potret baru. */
export function buatSimak({ aku = null } = {}) {
  const tv = aku === null
  let fase = null, tumpukan = null, tunas = 0, aba = false, sisa = Infinity
  const sumbu = new Set()

  return ({ fase: faseBaru, S, kejadian = [] }) => {
    const bunyi = [], henti = [], main = faseBaru === 'main' && !S?.selesai
    const tambah = (id, kunci) => bunyi.push(kunci === undefined ? { id } : { id, kunci })
    if (tv && faseBaru === 'hitung' && fase !== 'hitung') tambah('mulai')
    fase = faseBaru
    if (!S) { tumpukan = null; tunas = 0; aba = false; sisa = Infinity; for (const k of sumbu) henti.push(k); sumbu.clear(); return { bunyi, henti, musik: null } }

    const gugur = new Set(kejadian.filter(k => k.jenis === 'gugur').map(k => k.i))
    const ledakan = kejadian.filter(k => k.jenis === 'ledakan').length
    if (tv && ledakan) tambah(ledakan > 1 ? 'rantai' : 'ledak')
    for (const k of kejadian) {
      const [id, diTv] = KEJADIAN[k.jenis] ?? []
      if (id && (tv ? diTv : k.i === aku) && !(k.jenis === 'kena' && gugur.has(k.i))) tambah(k.jenis === 'ambil' && k.item?.startsWith('hp') ? 'pulih' : id)
      if ((k.jenis === 'skill' || k.jenis === 'tukar') && (tv || k.i === aku)) tambah(SKILL_ROBOT[S.R[k.i].robot])
      if (k.jenis === 'klonpecah' && tv) tambah('hancur')
      if (k.jenis === 'sempit' && tv) tambah('tembok')
      if (k.jenis === 'abaLewat' && tv) tambah('motor')
      if (k.jenis === 'selesai') {
        const juara = k.urutan.filter(u => u.peringkat === 1)
        if (juara.length > 1) { if (tv || juara.some(u => u.i === aku) || aku !== null) tambah('seri') }
        else if (tv) { tambah('menang'); tambah(`${S.R[juara[0].i].robot}-tema`) }
        else if (juara[0].i === aku) tambah('menang')
      }
    }

    const kini = S.tumpuk.filter(Boolean).length
    if (tv && ledakan && tumpukan !== null && kini < tumpukan) tambah('hancur')
    tumpukan = kini
    if (tv && S.tunas.length > tunas) tambah('tumbuh')
    tunas = S.tunas.length

    const menyempit = main && bahayaSempit(S).length > 0
    if (menyempit && !aba) tambah('sempit')
    aba = menyempit
    const tinggal = S.durasi - S.t
    if (tv && main && sisa > 30 && tinggal <= 30) tambah('akhir')
    sisa = tinggal

    if (tv) {
      const ada = new Set(S.bom.map(b => b.id))
      for (const k of sumbu) if (!ada.has(k) || !main) { sumbu.delete(k); henti.push(k) }
      if (main) for (const b of S.bom) if (!sumbu.has(b.id) && sumbu.size < SUMBU_SERENTAK) { sumbu.add(b.id); tambah('sumbu', b.id) }
    }
    return { bunyi, henti, musik: tv && main ? (S.t >= S.durasi * 2 / 3 ? 'musik-akhir' : 'musik') : null }
  }
}
