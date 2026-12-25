// Semua layar HP dengan keadaan buatan, di tiga ukuran: potret, teks yang terpotong, tombol kecil. node uji/layar-hp.mjs <folder>
import { bukaChrome, tidur } from './peramban.mjs'
import { buatRuang, layar, sambung, kunciBaru, sampai } from './pemain-tiruan.mjs'
const F = process.argv[2] ?? '.', ch = await bukaChrome(), { kode, kunci } = await buatRuang(), L = layar(kode, kunci); await L.siap
const O = ['Ayah', 'Ibu', 'Dina', 'Raka', 'Sariwulandar'].map((nama, i) => ({ nama, karakter: [0, 3, 6, 5, 2][i], sinyal: 3, ada: true, keluar: false })), R = x => ({ t: 'ruang', kode, status: 'main', mode: 'santai', detik: 20, ikuti: true, papan: 1, main: 'm', ketua: 0, adaLayar: true, orang: O, aku: 1, ...x })
const S = (petak = [30, 29, 58, 25, 0], kartuN = [1, 1, 0, 2, 0], x = {}) => ({ giliran: 1, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: petak.map((p, i) => ({ petak: p, kartu: kartuN[i], tidur: false, duaDadu: 0 })), ...x })
let no = 10; const Q = (tanya, x = {}) => ({ t: 'keadaan', no: no++, s: S(), kartu: [], intip: null, tanya: tanya && { pemain: [1], detik: 20, ...tanya }, sisa: 13000, jawabku: null, kejadian: [], ...x }), lain = { jenis: 'giliran', pemain: [2], kartu: [], dadu: 1 }, G = { mode: 'gelut', papan: 2 }, D = (p, q, jenis) => ({ j: 'duel', p, q, jenis, petak: 27 })
const Z = (k, awal = false) => ({ t: 'sorot', k, awal }), AKHIR = { urutan: [2, 1, 0, 3, 4], stat: O.map((_, i) => ({ giliran: 20 + i, kocok: 24 + i, poin: 80 + 9 * i, enam: 3 + i % 2, ular: [3, 5, 1, 5, 2][i], tangga: [4, 1, 6, 2, 0][i], landmark: [2, 3, 1, 0, 1][i], serang: [1, 0, 4, 2, 0][i], diserang: [2, 3, 0, 1, 1][i], misteri: [4, 6, 3, 5, 2][i], kartu: 3 + i, tangkis: i % 3, duel: 4, menang: [3, 1, 0, 2, 0][i], terlewat: i })), medali: [['menang'], ['landmark', 'misteri', 'diserang', 'ular'], ['tangga', 'serang'], ['ular'], ['poin']] }   // sorot: kartu yang sedang dipakai di papan
const K = {
  giliran: [R(), Q({ jenis: 'giliran', kartu: [{ i: 0, id: 'sepeda', bisa: true, sasaran: [] }], dadu: 1 }, { kartu: ['sepeda'] })],
  'giliran-gelut': [R(G), Q({ jenis: 'giliran', kartu: [{ i: 0, id: 'kereta', bisa: true, sasaran: [] }, { i: 1, id: 'payung', bisa: false, sasaran: [] }], dadu: 1 }, { kartu: ['kereta', 'payung'] })],
  'giliran-gelut-2': [R(G), Q({ jenis: 'giliran', kartu: [{ i: 0, id: 'tersandung', bisa: true, sasaran: [0, 2] }, { i: 1, id: 'duadadu', bisa: true, sasaran: [] }], dadu: 1 }, { kartu: ['tersandung', 'duadadu'] })],
  'intip-baca': [R(G), Q({ jenis: 'intip', detik: 5 }, { intip: [{ p: 0, kartu: ['kerbau', 'penawar'] }], sisa: 5000 })],
  'giliran-gelut-3': [R(G), Q({ jenis: 'giliran', kartu: [{ i: 0, id: 'kerbau', bisa: true, sasaran: [] }, { i: 1, id: 'tukar', bisa: true, sasaran: [] }], dadu: 1 }, { kartu: ['kerbau', 'tukar'] })],
  'percuma-dadu': [R(), Q({ jenis: 'giliran', kartu: [], dadu: 1 }, { kejadian: [{ j: 'pakai', p: 1, kartu: 'intip', langsung: false }, { j: 'percuma', p: 1, kartu: 'intip', sebab: 'kosong' }] })],
  'percuma-menunggu': [R(), Q(lain, { kejadian: [{ j: 'pakai', p: 1, kartu: 'kerbau', langsung: true }, { j: 'kerbau', p: 1, dari: 29, jarak: 30, kena: [] }, { j: 'percuma', p: 1, kartu: 'kerbau', sebab: 'jalur' }] })],
  misteri: [R(), Q({ jenis: 'misteri', kartu: 'kerbau', bisa: true, penuh: true, detik: 7 }, { kartu: ['intip'], sisa: 4000 })],
  'misteri-tahan': [R(), Q({ jenis: 'misteri', kartu: 'cermin', bisa: false, penuh: true, detik: 7 }, { kartu: ['intip'], sisa: 4000 })],
  'misteri-bukan-giliran': [R(G), Q({ jenis: 'misteri', kartu: 'kerbau', bisa: false, penuh: false, sebab: 'giliran', detik: 5 }, { sisa: 4000 })],
  'misteri-sekali-penuh': [R(G), Q({ jenis: 'misteri', kartu: 'kerbau', bisa: false, penuh: true, sebab: 'sekali', detik: 5 }, { kartu: ['pulang', 'penawar'], sisa: 4000 })],
  'misteri-baru': [R(), Q({ jenis: 'misteri', kartu: 'kerbau', bisa: true, penuh: false, detik: 7 }, { sisa: 4000 })],
  'misteri-gelut': [R(G), Q({ jenis: 'misteri', kartu: 'kerbau', bisa: true, penuh: true, detik: 5 }, { kartu: ['pulang', 'penawar'], sisa: 4000 })],
  'misteri-teleport': [R(), Q({ jenis: 'misteri', kartu: 'teleport', bisa: true, penuh: false, detik: 7 }, { sisa: 4000 })],
  'sasaran-teleport': [R(), Q({ jenis: 'sasaran', kartu: 'teleport', sasaran: [0, 2, 3], detik: 10 }, { sisa: 8000 })],
  'misteri-kereta': [R(), Q({ jenis: 'misteri', kartu: 'kereta', bisa: true, penuh: false, detik: 7 }, { sisa: 4000 })],
  'misteri-setelah-buang': [R(G), Q({ jenis: 'misteri', kartu: 'kerbau', bisa: true, penuh: false, detik: 5 }, { kartu: ['pulang'], sisa: 4000, kejadian: [{ j: 'buang', p: 1, lama: true }] })],
  dadu: [R(), Q({ jenis: 'giliran', kartu: [], dadu: 1 })],
  'dadu-enam': [R(), Q({ jenis: 'kocok', dadu: 1, alasan: 'enam', ke: 3 })],
  'dadu-kembar': [R(), Q({ jenis: 'kocok', dadu: 2, alasan: 'kembar', ke: 3 })],
  'landmark-rehat': [R(), Q(lain, { kejadian: [{ j: 'landmarkTutup', p: 1, landmark: 1, sebab: 'istirahat', oleh: 2 }] })],
  'landmark-dadu': [R(), Q({ jenis: 'kocok', dadu: 1, alasan: 'enam', ke: 2 }, { kejadian: [{ j: 'landmarkTutup', p: 1, landmark: 8, sebab: 'mangsa' }] })],
  sasaran: [R(), Q({ jenis: 'sasaran', kartu: 'tersandung', sasaran: [0, 2, 3] }, {})],
  rebut: [R(G), Q({ jenis: 'sasaran', kartu: 'rebut', sasaran: [0, 3] }, {})],
  tahan: [R(G), Q({ jenis: 'tahan', kartu: 'tersandung', dari: 0, detik: 5 }, { kartu: ['payung', 'cermin'], sisa: 3000 })],
  tahanrebut: [R(G), Q({ jenis: 'tahan', kartu: 'rebut', dari: 0, detik: 5 }, { kartu: ['payung', 'cermin'], sisa: 3000 })],
  bentar: [R(), Q({ jenis: 'landmark', landmark: 6, pilihan: [1, 2, 3], detik: 5 })],
  monas: [R(), Q({ jenis: 'landmark', landmark: 2, pilihan: [1, 2, 3, 4, 5, 6], isi: [{ apa: 'kosong' }, { apa: 'lawan', q: 4 }, { apa: 'tangga', ke: 64 }, { apa: 'misteri' }, { apa: 'landmark', landmark: 9 }, { apa: 'ular', ke: 7 }], detik: 10 })],
  klotok: [R(), Q({ jenis: 'landmark', landmark: 5, pilihan: [5, -5], detik: 5 })],
  honai: [R(), Q({ jenis: 'landmark', landmark: 9, pilihan: [5, 2], detik: 5 })],
  kgb: [R(), Q({ jenis: 'kgb', pemain: [1, 3], ronde: 2, dari: 3, detik: 5 }, { kejadian: [D(1, 3, 'kgb'), { j: 'rondeKgb', pilihan: ['batu', 'gunting'], menang: 0, nilai: [1, 0], ronde: 1 }], jawabku: { a: 'kgb', t: 'gunting' }, sisa: 4000 })],
  'kgb-seri': [R(), Q({ jenis: 'kgb', pemain: [1, 3], ronde: 3, dari: 3, detik: 5 }, { kejadian: [D(1, 3, 'kgb'), { j: 'rondeKgb', pilihan: ['batu', 'gunting'], menang: 0, nilai: [1, 0], ronde: 1 }, { j: 'rondeKgb', pilihan: ['batu', 'batu'], menang: null, nilai: [1, 0], ronde: 2 }], sisa: 4000 })],
  otak: [R(), Q({ jenis: 'otak', pemain: [1, 3], ronde: 1, dari: 3, soal: '7 + 5 = ?', opsi: [11, 12, 13, 10], detik: 4 }, { kejadian: [D(1, 3, 'otak')], sisa: 3000 })],
  cepat: [R(), Q({ jenis: 'cepat', pemain: [1, 3], detik: 10 }, { kejadian: [D(1, 3, 'cepat')], sisa: 6000 })],
  hitung: [R(), Q(lain), { t: 'duel', no: 1, duel: D(1, 3, 'kgb') }],
  tonton: [R(), Q(lain), { t: 'duel', no: 1, duel: D(0, 3, 'otak') }],
  'duel-menang': [R(), Q(lain, { kejadian: [{ j: 'duelSelesai', p: 1, q: 3, menang: 1, mundur: [{ p: 3, dari: 27, ke: 26 }] }] })],
  'duel-seri': [R(), Q(lain, { kejadian: [{ j: 'duelSelesai', p: 1, q: 3, menang: null, mundur: [{ p: 1, dari: 27, ke: 24 }, { p: 3, dari: 27, ke: 26 }] }] })],
  tertahan: [R(), Q(lain, { kejadian: [{ j: 'pakai', p: 0, q: 1, kartu: 'pulang', langsung: false }, { j: 'tahan', p: 0, q: 1, kartu: 'pulang', dengan: 'payung' }] })],
  tidur: [R(), Q(lain, { s: (() => { const s = S(); s.pemain[1].tidur = true; s.giliran = 2; return s })() })],
  pandemi: [R(), Q(lain, { s: (() => { const s = S(); Object.assign(s.pemain[1], { tidur: true, lewat: 2 }); s.giliran = 2; return s })(), kejadian: [{ j: 'bencana', p: 2, kartu: 'pandemi', kena: [], tidur: [1, 3] }] })],
  'menunggu-longsor': [R(), Q(lain, { s: S(undefined, undefined, { giliran: 2 }), kejadian: [{ j: 'bencana', p: 2, kartu: 'longsor', kena: [{ p: 0, dari: 51, ke: 50 }, { p: 1, dari: 32, ke: 29 }, { p: 2, dari: 63, ke: 58 }, { p: 3, dari: 36, ke: 25 }], tidur: [] }] })],
  intip: [R(G), Q(lain, { intip: [{ p: 3, kartu: ['ojek'] }] })],
  'intip-kosong': [R(G), Q(lain, { intip: [{ p: 3, kartu: [] }] })],
  'sasaran-intip': [R(G), Q({ jenis: 'sasaran', kartu: 'intip', sasaran: [0, 3], detik: 10 }, { sisa: 8000 })],
  'sorot-serang': [R(), Q(lain), Z({ j: 'pakai', p: 0, q: 1, kartu: 'tersandung', langsung: false })],
  'sorot-jadi': [R(), Q(lain), Z({ j: 'pakai', p: 0, q: 3, kartu: 'tersandung', langsung: false }), Z({ j: 'tersandung', p: 3, dari: 25, ke: 18 })],
  'sorot-gagal': [R(), Q(lain), Z({ j: 'pakai', p: 0, q: 3, kartu: 'pulang', langsung: false }), Z({ j: 'tahan', p: 0, q: 3, kartu: 'pulang', dengan: 'payung' })],
  'sorot-percuma': [R(), Q(lain), Z({ j: 'pakai', p: 0, kartu: 'kerbau', langsung: false }), Z({ j: 'percuma', p: 0, kartu: 'kerbau', sebab: 'jalur' })],
  'sorot-bencana': [R(), Q(lain), Z({ j: 'bencana', p: 2, kartu: 'longsor', kena: [], tidur: [] }, true)],
  'sorot-bencana-akhir': [R(), Q(lain), Z({ j: 'bencana', p: 2, kartu: 'longsor', kena: [{ p: 0, dari: 51, ke: 50 }, { p: 1, dari: 32, ke: 29 }, { p: 2, dari: 63, ke: 58 }, { p: 3, dari: 36, ke: 25 }], tidur: [] }, true), Z({ j: 'bencana', p: 2, kartu: 'longsor', kena: [{ p: 0, dari: 51, ke: 50 }, { p: 1, dari: 32, ke: 29 }, { p: 2, dari: 63, ke: 58 }, { p: 3, dari: 36, ke: 25 }], tidur: [] })],
  menunggu: [R(), Q(lain, { s: S(undefined, undefined, { giliran: 2 }), kartu: ['ojek'], kejadian: [{ j: 'ular', p: 1, dari: 49, ke: 29 }] })],
  'menunggu-gelut': [R(G), Q(lain, { s: S([130, 29, 58, 25, 0], undefined, { giliran: 2, terbuka: [] }), kartu: ['ojek', 'pulang'], kejadian: [{ j: 'kerbau', p: 0, dari: 20, jarak: 30, kena: [{ p: 1, dari: 49, ke: 41 }, { p: 3, dari: 33, ke: 25 }] }] })],
  selesai: [R({ status: 'selesai', lama: 1234000 }), Q(null, { sisa: null, s: S([61, 74, 100, 48, 0], undefined, AKHIR) })],
  'selesai-stat': [R({ status: 'selesai', lama: 1234000 }), Q(null, { sisa: null, s: S([61, 74, 100, 48, 0], undefined, AKHIR) }), { klik: '[data-a=stat]' }, { gulir: 'table.stat' }],
  'selesai-ketua': [R({ status: 'selesai', aku: 0, lama: 1234000 }), Q(null, { sisa: null, s: S([61, 74, 100, 48, 0], undefined, AKHIR) })],
  'putus-layar': [R({ adaLayar: false }), Q(lain, { kartu: ['ojek'] })],
}
const temuan = []
await Promise.all([[390, 844], [360, 640], [320, 568]].map(async ([w, h]) => {
  const p = await ch.perangkat(`http://localhost:8787/gabung/${kode}`, { w, h, skala: 1.5 }); await p.sampai('!!UJI.R'); await p.js('window.WebSocket=null;void 0')
  for (const [n, M] of Object.entries(K)) {
    await p.js(`for(const m of ${JSON.stringify([R({ status: 'lobi' }), ...M])})m.klik?document.querySelector(m.klik).click():m.gulir?(g=>g.scrollTop=document.querySelector(m.gulir).offsetTop-g.offsetTop)(document.querySelector('.gulir')):UJI.pesan(m);void 0`); await tidur(n.includes('menunggu') || n.startsWith('landmark') || n === 'putus-layar' ? 500 : 180); await p.potret(`${F}/s-${w}-${n}.png`)
    const c = await p.js(`(()=>{const L=document.querySelector('.layar').getBoundingClientRect(),X=[],s=+getComputedStyle(document.documentElement).getPropertyValue('--s');for(const e of document.querySelectorAll('main:not([hidden]) *, section:not([hidden]) *')){const r=e.getBoundingClientRect();if(e.matches('.kartu')&&r.width&&e.offsetWidth<110)X.push('kartu menciut '+e.offsetWidth);if(e.matches('.sasaran *')&&r.right>e.closest('.sasaran').getBoundingClientRect().right-4)X.push('isi baris keluar');if(e.matches('.dua-kartu > div > div')&&e.nextSibling&&e.firstElementChild.getBoundingClientRect().bottom>r.bottom+1)X.push('kartu menutupi teks');if(r.width&&e.matches('.teks')&&e.scrollHeight>e.clientHeight+1)X.push('efek terpotong '+e.previousElementSibling.alt+' '+(e.scrollHeight-e.clientHeight));if(!r.width||e.closest('.gulir')||e.closest('.kartu')||e.classList.contains('sembunyi'))continue;if(e.closest('.dua-kartu')){if(e.matches('.kartu')&&(r.right>L.right-6||r.left<L.left+6))X.push('kartu keluar');continue}if(r.right>L.right+1||r.left<L.left-1||r.bottom>L.bottom+1)X.push('keluar '+(e.className||e.tagName)+' '+Math.round(r.bottom-L.bottom)+','+Math.round(r.right-L.right));if(e.matches('button,input')&&r.height<43)X.push('kecil '+e.textContent.slice(0,20)+' '+Math.round(r.height))}const B=[...document.querySelectorAll('main:not([hidden]) > *, section:not([hidden]) > *')].map(e=>[e,e.getBoundingClientRect()]).filter(x=>x[1].height);for(let i=1;i<B.length;i++)if(B[i][1].top<B[i-1][1].bottom-3)X.push('tumpuk '+(B[i][0].className||B[i][0].tagName));return [...new Set(X)].slice(0,4)})()`); if (c.length) temuan.push(`${w}x${h} ${n}: ${c.join(' | ')}`)
  } if (p.galat.length || p.peringatan.length) temuan.push(w + ' galat ' + [...new Set([...p.galat, ...p.peringatan])].slice(0, 4).join(' ; '))
}))
console.log(temuan.join('\n') || 'semua layar rapi'); L.putus(); await ch.tutup(); process.exit()
