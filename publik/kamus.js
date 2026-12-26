// Kamus Game: karakter, kartu, landmark, ular, dan aturan dalam satu pop up di ruang main. Teks kartu dan landmark diambil dari data.js, jadi selalu sama dengan yang tampil saat bermain.
import { KARAKTER, KARTU, LANDMARK, NAMA_KELOMPOK, badan, gambar } from '/ular-tangga/data.js'
import { gambarKoin } from '/ular-tangga/koin.js'

const ARTI = { serang: 'Mengganggu pemain lain.', tahan: 'Bekerja sendiri saat dibutuhkan, juga di luar giliranmu.', bantu: 'Menguntungkan pemakainya.', bencana: 'Terjadi begitu kotaknya dibuka. Pembuka kotaknya juga bisa kena.' }
const baris = (src, nama, teks, tanda = '', catatan = '', id = '') => `<li>${src ? `<img alt="" width="84" height="84" loading="lazy" src="${src}">` : `<canvas width="168" height="168" data-koin="${id}"></canvas>`}<div><h4>${nama}${tanda && ` <span class="tag">${tanda}</span>`}</h4><p>${teks}</p>${catatan && `<p class="catatan">${catatan}.</p>`}</div></li>`
const aturan = L => L.map(([judul, isi]) => `<section><h3 class="judul">${judul}</h3><ul>${isi.map(t => `<li>${t}</li>`).join('')}</ul></section>`).join('')

const BAGIAN = {
  karakter: ['Karakter', () => `<p>Setiap karakter mewakili satu daerah. Kemampuannya sama, dan satu karakter hanya untuk satu pemain.</p>
    <ul class="wajah">${KARAKTER.map(([n, d], i) => `<li><img alt="" width="270" height="250" loading="lazy" src="${badan(i)}"><h4>${n}</h4><p>${d}</p></li>`).join('')}</ul>`],
  kartu: ['Kartu', () => `<p>Kartu didapat dari kotak bertanda tanya. Kamu bisa menyimpan 1 kartu di mode santai dan 2 kartu di mode gelut.</p>${Object.entries(NAMA_KELOMPOK).map(([k, n]) => `<h3 class="judul">Kartu ${n}</h3><p>${ARTI[k]}</p><ul class="daftar">${KARTU.filter(c => c.k === k).map(c => baris(gambar(c.id), c.nama, c.efek, c.langka, c.catatan)).join('')}</ul>`).join('')}`],
  landmark: ['Landmark', () => `<p>Bonusnya hanya untuk pemain yang tiba dengan langkah dadu. Setelah dipakai, landmark hilang dan muncul lagi di giliran pemakainya berikutnya.</p><p>Pemain yang terlempar karena Danau Toba atau Komodo tidak mendapat Kartu Misteri dan tidak bisa naik tangga di petak barunya. Ular di sana tetap berlaku.</p>
    <ul class="daftar">${LANDMARK.map(([n, g, teks]) => baris(`./aset/landmark/${g}.webp`, n, teks)).join('')}</ul>`],
  ular: ['Ular', () => `<p>Berhenti di kepala ular berarti turun ke ekornya.</p>
    <ul class="daftar">${baris('', 'Ular sanca', 'Besar dan panjang, warnanya oranye.<br>Santai: 1 ekor, turun 33 sampai 52 petak.<br>Gelut: 5 ekor, turun 56 sampai 93 petak.', '', '', 'sanca')}${baris('', 'Ular sawah', 'Lebih kecil dan pendek, warnanya hijau.<br>Santai: 8 ekor, turun 10 sampai 22 petak.<br>Gelut: 8 ekor, turun 8 sampai 26 petak.', '', '', 'sawah')}</ul>
    <p>Di mode gelut hanya koin ular dan tangga yang terlihat. Ujungnya baru terbuka setelah ada yang berhenti di sana.</p><p>Kartu Penawar Bisa menahan satu gigitan ular.</p>`],
  aturan: ['Aturan', () => `<div class="kolom">${aturan([
    ['Tujuan', ['Jadilah yang pertama sampai di petak terakhir: 100 di mode santai, 150 di mode gelut.', 'Bila angka dadu lebih besar dari sisa petak, bidakmu berjalan mundur sebanyak kelebihannya.']],
    ['Masuk papan', ['Semua mulai dari luar papan. Butuh angka 6 untuk masuk ke petak 1.', 'Setelah 3 kali gagal, kamu masuk sendiri di giliran berikutnya.']],
    ['Dadu', ['Angka 6 memberi satu kocokan lagi. Bila memakai dua dadu, yang memberi kocokan lagi adalah angka kembar.', 'Kocokan ketiga yang juga angka 6 atau kembar hangus, dan giliranmu selesai.', 'Tahan dadu di HP untuk memilih tenaga. Peluang angkanya bertambah 15%: lemah untuk 1 dan 2, sedang untuk 3 dan 4, kuat untuk 5 dan 6.']],
    ['Kartu', ['Kartu dipakai di giliranmu sendiri, paling banyak satu kali per giliran. Kartu Tahan tidak dihitung.', 'Bila simpananmu penuh, buang satu kartu dulu.']],
    ['Duel', ['Berhenti di petak yang ditempati pemain lain memulai duel. Petak 1 aman.', 'Yang kalah mundur 3 petak, atau lebih bila petaknya terisi, dan tidak mendapat Kartu Misteri di sana. Di mode gelut, tangga di sana juga tidak bisa dinaiki. Bila seri, keduanya mundur 1 sampai 5 petak.', 'Kertas, Gunting, Batu: 3 ronde.', 'Uji Otak: 3 soal hitungan. Poin untuk jawaban benar yang paling cepat.', 'Uji Cepat: tekan tombol secepatnya selama 10 detik.']],
    ['Mode', ['Santai: 100 petak, semua ular dan tangga terlihat.', 'Gelut: 150 petak, ular dan tangga tertutup, bencana lebih sering muncul, dan waktu memutuskan lebih singkat.']],
    ['Bila HP terputus', ['Sistem memainkan bidakmu sampai kamu kembali. Buka lagi halaman yang sama di HP itu untuk melanjutkan.']],
  ])}</div>`],
}

const kotak = document.createElement('dialog'), nama = Object.keys(BAGIAN); kotak.id = 'kamus'; kotak.setAttribute('aria-labelledby', 'kamus-judul')
kotak.innerHTML = `<header><h2 class="judul" id="kamus-judul">Kamus Game</h2><button class="silang" type="button" aria-label="Tutup kamus"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg></button></header>
  <div class="tab" role="tablist" aria-label="Isi kamus">${nama.map(n => `<button type="button" role="tab" id="tab-${n}" aria-controls="kamus-isi" data-n="${n}">${BAGIAN[n][0]}</button>`).join('')}</div><div id="kamus-isi" role="tabpanel" tabindex="0"></div>`
document.body.append(kotak)
const isi = kotak.querySelector('#kamus-isi'), tab = [...kotak.querySelectorAll('[role=tab]')]; let kini = nama[0], kembali = null
function pilih(n) {
  kini = n; for (const b of tab) { const ya = b.dataset.n === n; b.setAttribute('aria-selected', ya); b.tabIndex = ya ? 0 : -1 }
  isi.setAttribute('aria-labelledby', 'tab-' + n); isi.dataset.bagian = n; isi.innerHTML = BAGIAN[n][1](); isi.scrollTop = 0; for (const c of isi.querySelectorAll('canvas')) gambarKoin(c.getContext('2d'), c.width, c.dataset.koin)
}
kotak.querySelector('.tab').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) pilih(b.dataset.n) })
kotak.querySelector('.tab').addEventListener('keydown', e => { const i = tab.indexOf(e.target), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tab.length - 1 }[e.key]; if (i < 0 || n === undefined) return; e.preventDefault(); const b = tab[(n + tab.length) % tab.length]; pilih(b.dataset.n); b.focus() })
kotak.querySelector('.silang').onclick = () => kotak.close()
kotak.addEventListener('click', e => { if (e.target === kotak) kotak.close() })   // latar di luar kotaknya
kotak.addEventListener('close', () => kembali?.())
/** saatTutup: mengembalikan fokus, karena tombol pembukanya bisa sudah digambar ulang. */
export function bukaKamus(saatTutup) { kembali = saatTutup; pilih(kini); kotak.showModal(); tab[nama.indexOf(kini)].focus() }
