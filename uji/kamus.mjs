// Kamus Game: ikonnya di sebelah Musik hanya di dalam ruang, lima bagian, papan ketik, dan muat di tiga ukuran layar. node uji/kamus.mjs <folder>. Server harus menyala.
import { bukaChrome, tidur } from './peramban.mjs'
const F = process.argv[2] ?? '.', ch = await bukaChrome(), salah = [], cek = (b, t) => { console.log(b ? 'lolos ' : 'GAGAL ', t); if (!b) salah.push(t) }, JUMLAH = { karakter: 10, kartu: 21, landmark: 10, ular: 2, aturan: 7 }
{   // angka di bagian Ular harus sama dengan papan yang dipakai
  const { readFileSync } = await import('node:fs'), teks = readFileSync(new URL('../publik/kamus.js', import.meta.url), 'utf8')
  for (const [mode, n] of [['santai', 'Santai'], ['gelut', 'Gelut']]) for (const [warna, jenis] of [['oranye', 'sanca'], ['hijau', 'sawah']]) {
    const L = [1, 2, 3, 4].map(p => JSON.parse(readFileSync(new URL(`../publik/ular-tangga/data/papan/${mode}-${p}.json`, import.meta.url))).ular.filter(u => u.warna === warna)), T = L.flat().map(u => u.kepala - u.ekor), harap = `${n}: ${L[0].length} ekor, turun ${Math.min(...T)} sampai ${Math.max(...T)} petak`
    cek(L.every(x => x.length === L[0].length) && teks.includes(harap), `${jenis} ${harap}`)
  }
}
const LUBER = `(()=>{const d=document.querySelector('#kamus'),D=d.getBoundingClientRect(),k=document.querySelector('#kamus-isi'),X=[];if(D.top<-1||D.bottom>innerHeight+1||D.left<-1||D.right>innerWidth+1)X.push('kotak');if(k.scrollWidth>k.clientWidth+1)X.push('isi melebar');for(const e of d.querySelectorAll('h2,h3,h4,p,li,img,canvas,button')){const r=e.getBoundingClientRect();if(!r.width||r.left<D.left||r.right>D.right)X.push(e.tagName+' '+e.textContent.slice(0,20))}for(const b of d.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.height<44||r.width<44||b.scrollWidth>b.clientWidth+1)X.push('tombol '+b.textContent)}return X.slice(0,4).join()})()`
await Promise.all([[1280, 720], [1920, 1080], [390, 844, true]].map(async ([w, h, hp = false]) => { try {
  const p = await ch.perangkat('http://localhost:8787/', { w, h, hp }), buka = "document.querySelector('#kamus').open"; await p.sampai('!!window.UJI'); cek(await p.js("!document.querySelector('[data-a=kamus]')"), `${w} menu awal tanpa ikon`)
  await p.js("document.querySelector('[data-a=buat]').click()"); await p.sampai("UJI.R?.status==='lobi'"); await tidur(400); cek(await p.js("document.querySelector('[data-a=kamus]').nextElementSibling.dataset.v") === 'suara', `${w} ikon di sebelah Musik`); await p.potret(`${F}/${w}-lobi.png`)
  await p.klik('[data-a=kamus]'); await tidur(150); cek(await p.js(buka), `${w} terbuka`)
  for (const [n, j] of Object.entries(JUMLAH)) {
    await p.klik(`#tab-${n}`); await p.js("document.querySelectorAll('#kamus-isi img').forEach(i=>i.loading='eager');void 0"); await p.sampai("[...document.querySelectorAll('#kamus-isi img')].every(i=>i.naturalWidth)", 8000); await tidur(100)
    const luber = await p.js(LUBER), ada = await p.js(n === 'aturan' ? "document.querySelectorAll('#kamus-isi section').length" : "document.querySelectorAll('#kamus-isi h4').length"); cek(!luber && ada === j, `${w} ${n}: ${ada} isi ${luber}`); await p.potret(`${F}/${w}-${n}.png`)
  }
  await p.js("document.querySelector('#tab-aturan').focus();void 0"); await p.tombol('ArrowRight'); cek(await p.js("document.activeElement.id+document.activeElement.ariaSelected") === 'tab-karaktertrue', `${w} panah berputar ke bagian pertama`)
  await p.tombol('Escape'); await tidur(150); cek(!(await p.js(buka)) && await p.js("document.activeElement.dataset.a") === 'kamus', `${w} Escape menutup, fokus kembali ke ikon`)
  await p.klik('[data-a=kamus]'); await tidur(100); await p.klik('#kamus .silang'); await tidur(100); cek(!(await p.js(buka)), `${w} silang menutup`); cek(!p.galat.length, `${w} tanpa galat ${p.galat.slice(0, 2)}`)
} catch (e) { cek(false, `${w} ${e.message}`) } })); await ch.tutup(); process.exit(salah.length ? 1 : 0)
