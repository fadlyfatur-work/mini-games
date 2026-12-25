// Medali dan statistik akhir permainan, dipakai layar utama dan HP. Angkanya dihitung server (STAT dan MEDALI di aturan.ts).
import { aman, inisial } from '/ular-tangga/data.js'

const T = '#2E1F16', tepi = tebal => `stroke="${T}" stroke-width="${tebal}" stroke-linejoin="round" stroke-linecap="round"`, garis = tepi(5), tipis = tepi(4)
const bintang = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, t = Math.PI * i / n - Math.PI / 2; return `${(50 + r * Math.cos(t)).toFixed(1)},${(46 + r * Math.sin(t)).toFixed(1)}` }).join(' ')
const kelopak = (r, warna) => Array.from({ length: 10 }, (_, i) => `<circle cx="${(50 + 32 * Math.cos(i * Math.PI / 5)).toFixed(1)}" cy="${(46 + 32 * Math.sin(i * Math.PI / 5)).toFixed(1)}" r="${r}" fill="${warna}"/>`).join('')
const ganda = (d, luar, dalam, warna) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${T}" stroke-width="${luar}"/><path d="${d}" stroke="${warna}" stroke-width="${dalam}"/></g>`
const poligon = titik => (warna, x = '') => `<polygon points="${titik}" fill="${warna}" ${x}/>`

/** Tiap medali: julukan, jasanya, nama barisnya di tabel, warna, warna pita, bentuk luarnya, dan gambarnya. */
export const MEDALI = {
  ular: { nama: 'Si Umpan Ular', jasa: n => `Paling banyak dimakan ular: ${n} kali`, baris: 'Dimakan ular', w: '#4E9E52', pita: '#F2B632', bentuk: (w, x = '') => `<circle cx="50" cy="46" r="42" fill="${w}" ${x}/>`,
    isi: ganda('M27 62 C42 76 76 74 72 58 C68 44 34 54 32 40 C31 28 46 24 56 28', 17, 10, '#F6E27A') + `<ellipse cx="62" cy="29" rx="13" ry="10" fill="#F6E27A" ${tipis}/><path d="M75 31 l9 2 m-9 -2 l8 -4" fill="none" stroke="#D9473B" stroke-width="3" stroke-linecap="round"/><circle cx="64" cy="26" r="4" fill="#FFF"/><circle cx="65" cy="26" r="2.2" fill="${T}"/>` },
  tangga: { nama: 'Si Paling Panjat', jasa: n => `Paling banyak naik tangga: ${n} kali`, baris: 'Naik tangga', w: '#E58A2B', pita: '#2F7FC4', bentuk: (w, x = '') => `<path d="M50 3 L90 14 V48 C90 70 72 84 50 90 C28 84 10 70 10 48 V14Z" fill="${w}" ${x}/>`,
    isi: ganda('M35 62 L45 62 M37 50 L63 50 M39 38 L65 38 M42 26 L67 26 M34 62 L61 62', 11, 5, '#FFE9B8') + ganda('M32 72 L42 16', 12, 6, '#FFD27A') + ganda('M60 72 L70 16', 12, 6, '#FFD27A') },
  landmark: { nama: 'Si Paling Wisata', jasa: n => `Paling banyak mengunjungi landmark: ${n} kali`, baris: 'Mengunjungi landmark', w: '#2F86CC', pita: '#D9473B', bentuk: poligon('50,2 90,24 90,68 50,90 10,68 10,24'),
    isi: `<path d="M44 58 L46.5 29 H53.5 L56 58Z" fill="#FFF6E0" ${tipis}/><path d="M36 54 H64 L58 63 H42Z" fill="#FFF6E0" ${tipis}/><rect x="30" y="63" width="40" height="10" rx="2" fill="#FFF6E0" ${tipis}/><path d="M50 11 C58 18 57 28 50 30 C43 28 42 18 50 11Z" fill="#FFC83D" ${tipis}/>` },
  serang: { nama: 'Si Galak', jasa: n => `Paling banyak menyerang: ${n} kali`, baris: 'Menyerang', w: '#DB4A3C', pita: '#3A2A1E', bentuk: poligon(bintang(11, 47, 36)),
    isi: `<circle cx="37" cy="44" r="10" fill="#FFF" ${tipis}/><circle cx="63" cy="44" r="10" fill="#FFF" ${tipis}/><circle cx="40" cy="46" r="4" fill="${T}"/><circle cx="60" cy="46" r="4" fill="${T}"/><path d="M24 29 L46 38 M76 29 L54 38" fill="none" stroke="${T}" stroke-width="8" stroke-linecap="round"/><path d="M33 62 Q50 56 67 62 Q62 72 50 72 Q38 72 33 62Z" fill="#7C1F18" ${tipis}/><path d="M39 61 l4 8 4 -9Z M53 60 l4 9 4 -8Z" fill="#FFF"/>` },
  diserang: { nama: 'Si Samsak', jasa: n => `Paling banyak diserang: ${n} kali`, baris: 'Diserang', w: '#8A6BBE', pita: '#4E9E52', bentuk: (w, x = '') => `<rect x="9" y="5" width="82" height="82" rx="20" fill="${w}" ${x}/>`,
    isi: `<path d="M50 11 V22 M38 25 L50 17 L62 25" fill="none" ${tipis}/><rect x="33" y="24" width="34" height="50" rx="9" fill="#D9473B" ${tipis}/><path d="M33 36 H67 M33 63 H67" stroke="${T}" stroke-width="3.5"/><g transform="rotate(-32 50 50)"><rect x="38" y="45" width="24" height="9" rx="4.5" fill="#FFE3B8" stroke="${T}" stroke-width="3"/><path d="M47 45 v9 M53 45 v9" stroke="${T}" stroke-width="2"/></g><path d="M20 30 l6 4 M18 44 h7 M80 30 l-6 4 M82 44 h-7" stroke="#FFE27A" stroke-width="5" stroke-linecap="round"/>` },
  misteri: { nama: 'Si Kolektor', jasa: n => `Paling banyak mendapat Kartu Misteri: ${n} kali`, baris: 'Mendapat Kartu Misteri', w: '#1FA19A', pita: '#E58A2B', bentuk: poligon('50,-1 97,46 50,93 3,46'),
    isi: [[-24, '#D9473B'], [24, '#2F86CC'], [0, '#FFC83D']].map(([r, w]) => `<rect x="36" y="22" width="28" height="42" rx="6" fill="${w}" ${tipis} transform="rotate(${r} 50 74)"/>`).join('') + `<path d="M43.5 37 C43.5 28 57 29 56 37 C55.5 42 50 42 50 48" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="56" r="3.2" fill="${T}"/>` },
  menang: { nama: 'Si Jago', jasa: n => `Paling banyak menang duel: ${n} kali`, baris: 'Menang duel', w: '#F5BC38', pita: '#DB4A3C', bentuk: (w, x = '') => `<g ${x.includes('stroke') ? '' : x}>${x.includes('stroke') ? kelopak(14.5, T) : ''}${kelopak(x.includes('stroke') ? 10.5 : 14.5, w)}<circle cx="50" cy="46" r="34" fill="${w}"/></g>`,
    isi: `<path d="M34 34 C30 20 40 18 43 25 C44 12 56 12 56 24 C62 16 71 22 65 34Z" fill="#DB4A3C" ${tipis}/><path d="M34 76 C26 62 30 30 50 30 C66 30 70 44 66 54 C64 62 66 70 68 76 L59 72 L51 78 L43 72Z" fill="#FFF6E0" ${tipis}/><path d="M66 42 L84 48 L66 54Z" fill="#F08A24" ${tipis}/><path d="M62 56 C70 56 71 68 64 69 C58 68 58 60 62 56Z" fill="#DB4A3C" ${tipis}/><circle cx="55" cy="44" r="4.5" fill="${T}"/><path d="M47 35 L60 38" stroke="${T}" stroke-width="4" stroke-linecap="round"/>` },
  poin: { nama: 'Si Maksimal', jasa: n => `Total angka dadu terbanyak: ${n}`, baris: 'Total angka dadu', w: '#44549E', pita: '#1FA19A', bentuk: poligon('32,3 68,3 93,28 93,64 68,89 32,89 7,64 7,28'),
    isi: `<g transform="rotate(-10 50 46)"><rect x="27" y="23" width="46" height="46" rx="11" fill="#FFF6E0" ${tipis}/>${[33, 46, 59].map(y => `<circle cx="39" cy="${y}" r="4.8" fill="#DB4A3C"/><circle cx="61" cy="${y}" r="4.8" fill="#DB4A3C"/>`).join('')}</g>` },
}
/** Gambar satu medali. Pita di belakang, bentuk luar, garis dalam, lalu lambangnya. */
export function gambarMedali(id) {
  const m = MEDALI[id]
  return `<svg viewBox="-2 -4 104 128" aria-hidden="true"><path d="M30 74 L22 118 L37 108 L48 118 L52 78Z M70 74 L78 118 L63 108 L52 118 L48 78Z" fill="${m.pita}" ${garis}/>${m.bentuk(m.w, garis)}<g transform="translate(50 46) scale(.84) translate(-50 -46)" opacity=".28">${m.bentuk('#FFF')}</g>${m.isi}</svg>`
}

// ---------- statistik lengkap ----------
const LAIN = [['kocok', 'Mengocok dadu'], ['enam', 'Mendapat angka 6'], ['giliran', 'Giliran bermain'], ['terlewat', 'Giliran terlewat'], ['duel', 'Ikut duel'], ['kartu', 'Memakai kartu'], ['tangkis', 'Menahan serangan']]
export const lamaMain = ms => { const d = Math.round(ms / 1000), j = Math.floor(d / 3600), m = Math.floor(d / 60) % 60; return [j && `${j} jam`, m && `${m} menit`, !j && `${d % 60} detik`].filter(Boolean).join(' ') }
/** Tabel semua pemain, urut peringkat. Yang tertinggi di baris medali ditandai. s: keadaan akhir dari server. aku: kolom pemilik HP. */
export function statistik(s, orang, lama, aku) {
  const u = s.urutan, jumlah = k => s.stat.reduce((n, x) => n + x[k], 0), baris = (k, judul, gambar = '') => { const maks = Math.max(...s.stat.map(x => x[k])); return `<tr><th scope="row">${gambar}<span>${judul}</span></th>${u.map(p => `<td class="${p === aku ? 'aku' : ''}${gambar && maks && s.stat[p][k] === maks ? ' juara' : ''}">${s.stat[p][k]}</td>`).join('')}<td class="total">${jumlah(k)}</td></tr>` }
  return `<dl class="stat-ringkas">${[lama && ['Waktu permainan', lamaMain(lama)], ['Total mengocok dadu', `${jumlah('kocok')} kali`], ['Total angka dadu', jumlah('poin')]].filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
  <table class="stat"><thead><tr><th scope="col"><span class="baca">Kategori</span></th>${u.map((p, n) => `<th scope="col"><span aria-hidden="true">${inisial(p, orang[p].nama, 34)}</span><small>${n + 1}. ${aman(orang[p].nama)}</small></th>`).join('')}<th scope="col"><small>Total</small></th></tr></thead><tbody>${Object.entries(MEDALI).map(([k, m]) => baris(k, m.baris, gambarMedali(k))).join('')}${LAIN.map(([k, j]) => baris(k, j)).join('')}</tbody></table>`
}
