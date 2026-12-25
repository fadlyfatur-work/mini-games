// Animasi hasil duel di HP: muncul saat diumumkan, bertahan cukup lama, lalu HP kembali ke halaman utama. node uji/hasil-duel.mjs <folder>. Server harus menyala.
import { bukaChrome, tidur } from './peramban.mjs'
import { ALAMAT, buatRuang } from './pemain-tiruan.mjs'
const F = process.argv[2] ?? '.', { kode } = await buatRuang(), ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }
try {
  const H = await ch.perangkat(`${ALAMAT}/gabung/${kode}`, { w: 390, h: 844, awal: "const W=window.WebSocket;window.WebSocket=class extends W{send(x){if(!window.BEKU||x==='ping')super.send(x)}set onmessage(f){super.onmessage=e=>{if(!window.BEKU||e.data==='pong')f(e)}}};" }); await H.sampai("!!document.querySelector('#nama')"); await H.js("document.querySelector('#nama').value='Ayah';document.querySelector('form .tombol').click()"); await H.sampai('UJI.R?.aku===0'); await H.js('BEKU=1')
  let no = 10; const P = m => H.js(`UJI.pesan(${JSON.stringify(m)});void 0`), orang = ['Ayah', 'Ibu', 'Dika'].map((nama, i) => ({ nama, karakter: [0, 3, 5][i], sinyal: 3, ada: true, keluar: false })), s = giliran => ({ giliran, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: [27, 27, 40].map(petak => ({ petak, kartu: 0, tidur: false, lewat: 0, duaDadu: 0 })) })
  const giliran = p => ({ jenis: 'giliran', pemain: [p], detik: 20, kartu: [], dadu: 1 }), kgb = { jenis: 'kgb', pemain: [0, 1], detik: 5, ronde: 3, dari: 3 }, K = (tanya, kejadian = []) => P({ t: 'keadaan', no: no++, s: s(tanya.pemain[0]), kartu: [], intip: null, tanya, sisa: tanya.detik * 1000, jawabku: null, kejadian })
  const layar = async () => { const [t, dadu, h] = await H.js("[document.querySelector('#isi').innerText,!document.querySelector('#dadu').hidden,document.querySelector('.hasil-duel')?.className]"); return dadu ? 'dadu' : h ? h.split(' ').at(-1) : /Kartumu/.test(t) ? 'biasa' : /lawan layar utama|Tonton/i.test(t) ? 'tonton' : t.replace(/\s+/g, ' ').slice(0, 60) }, harus = async (mau, t) => { const l = await layar(); cek(l === mau, `${t}: ${l}`) }
  const selesai = (menang, mundur, p = 0, q = 1) => ({ j: 'duelSelesai', p, q, menang, mundur }), M = p => ({ p, dari: 27, ke: 26 })
  const mulai = async (p = 0, q = 1) => { await K({ ...kgb, pemain: [p, q] }, [{ j: 'duel', p, q, jenis: 'kgb', petak: 27 }]); await P({ t: 'putar', no, dadu: [] }); await tidur(150) }
  await H.js("UJI.R.status='main';void 0"); await P({ ...await H.js('UJI.R'), status: 'main', mode: 'gelut', papan: 1, orang, aku: 0, adaLayar: true })
  for (const [apa, k] of [['menang', selesai(0, [M(1)])], ['kalah', selesai(1, [M(0)])], ['seri', selesai(null, [M(0), M(1)])]]) {
    await mulai(); cek(!['menang', 'kalah', 'seri'].includes(await layar()), `${apa}: belum bocor sebelum diumumkan`); await P({ t: 'sorot', k }); const a = Date.now(); for (const [n, t] of [150, 650, 1500].entries()) { await tidur(Math.max(0, t - (Date.now() - a))); await H.potret(`${F}/${apa}-${n}.png`) }
    await H.js("window.TANDA=document.querySelector('.hasil-duel')"); await K(giliran(1), [k]); await tidur(100); await harus(apa, `${apa}: tetap tampil saat giliran lawan mulai`); cek(await H.js("TANDA===document.querySelector('.hasil-duel')"), `${apa}: animasinya tidak terulang`)
    await tidur(Math.max(0, 4350 - (Date.now() - a))); await harus('biasa', `${apa}: lalu halaman utama`)
  }
  await mulai(); await P({ t: 'sorot', k: selesai(0, [M(1)]) }); let a = Date.now(); await tidur(1500); await K(giliran(0), [selesai(0, [M(1)])]); await tidur(100); await harus('menang', 'giliran sendiri: hasil terbaca dulu'); await tidur(2850 - (Date.now() - a)); await harus('dadu', 'giliran sendiri: lalu dadu')
  await mulai(); await K(giliran(2), [selesai(1, [M(0)])]); await tidur(150); await harus('kalah', 'tanpa kabar dari layar utama tetap tampil'); await tidur(4200)
  await mulai(1, 2); await P({ t: 'sorot', k: selesai(1, [M(2)], 1, 2) }); await tidur(150); await harus('biasa', 'penonton tidak melihat hasil di HP')
  cek(!H.galat.length, `tanpa galat ${H.galat.slice(0, 2)}`)
} catch (e) { cek(false, e.message) } finally { await ch.tutup() } process.exit(salah.length ? 1 : 0)
