// Ketua mengganti game dari lobi HP: layar dan semua HP berpindah sendiri, kode dan nama tetap.
// Jalankan: ALAMAT=http://localhost:8787 node uji/pindah-peramban.mjs <folderPotret>
import assert from 'node:assert/strict'
import { bukaChrome } from './peramban.mjs'
import { ALAMAT } from './pemain-tiruan.mjs'

const folder = process.argv[2] ?? '.'
const chrome = await bukaChrome()
const terlihat = sel => `!!document.querySelector('${sel}')?.getClientRects().length`
const siap = "document.getElementById('muat')?.hidden !== false"
/** Ketuk dengan penunjuk sungguhan; halaman yang baru dimuat bisa belum siap menerimanya, jadi ditunggu dulu. */
async function ketuk(p, sel) { await p.sampai(`${siap} && ${terlihat(sel)}`, 40000); await p.js(`document.querySelector('${sel}').scrollIntoView({ block: 'center' })`); await p.klik(sel) }
try {
  const { kode, kunci } = await (await fetch(`${ALAMAT}/api/ruang`, { method: 'POST' })).json()
  const tv = await chrome.perangkat(`${ALAMAT}/`, { w: 1280, h: 720, hp: false })
  await tv.js(`localStorage.setItem('layar:${kode}', '${kunci}'); location.href = '/layar/${kode}'`)
  const HP = []
  for (const nama of ['Ayah', 'Anak']) {
    const p = await chrome.perangkat(`${ALAMAT}/gabung/${kode}`, { w: 390, h: 844 })
    await p.sampai(terlihat('#nama'), 30000); await p.js(`document.querySelector('#nama').value = '${nama}'`); await ketuk(p, 'form[data-f=nama] button')
    await tv.sampai(`document.body.innerText.includes('${nama}')`, 20000); HP.push(p)
  }
  const [ayah, anak] = HP
  const semuaDi = async (jalurHp, jalurTv) => {
    await tv.sampai(`location.pathname + location.search === '${jalurTv}${kode}'`, 30000)
    for (const p of HP) await p.sampai(`location.pathname === '${jalurHp}${kode}'`, 30000)
    for (const nama of ['Ayah', 'Anak']) await tv.sampai(`${siap} && document.body.innerText.includes('${nama}')`, 40000)
  }
  const potret = async nama => { await new Promise(r => setTimeout(r, 1200)); await ayah.potret(`${folder}/pindah-hp-${nama}.png`); await tv.potret(`${folder}/pindah-tv-${nama}.png`) }
  const IKON = '[data-ganti-game]', pilihan = id => `#ganti-game button[value=${id}]`
  /** Ganti game hanya satu tombol ikon; pilihannya baru muncul setelah diketuk. */
  const buka = async () => {
    await ayah.sampai(`${siap} && ${terlihat(IKON)}`, 40000)
    assert.equal(await ayah.js(`(b => [b.getAttribute('aria-label'), b.textContent.trim(), !!b.querySelector('svg'), b.offsetWidth >= 44 && b.offsetHeight >= 44].join())(document.querySelector('${IKON}'))`), 'Ganti game,,true,true')
    assert.equal(await ayah.js(`!!document.querySelector('#ganti-game')`), false, 'pilihan belum tampil sebelum diketuk')
    await ketuk(ayah, IKON); await ayah.sampai(terlihat('#ganti-game button'), 10000)
  }
  await buka(); await potret('pilihan-ular')
  assert.equal(await anak.js(terlihat(IKON)), false, 'hanya ketua yang bisa ganti game')
  await ketuk(ayah, '#ganti-game button[value=""]'); await ayah.sampai(`!document.querySelector('#ganti-game')`, 5000)
  assert.equal(await ayah.js('location.pathname'), `/gabung/${kode}`, 'Batal tidak memindahkan'); await potret('ular')

  await buka(); await ketuk(ayah, pilihan('candi'))
  await semuaDi('/adu-candi/gabung/', '/adu-candi/layar/')
  await ayah.sampai(terlihat(IKON), 20000); await potret('candi')
  assert.equal(await anak.js(terlihat(IKON)), false); console.log('lolos  ular ke Adu Candi: kode, nama, dan ketua tetap')

  await buka(); await potret('pilihan-candi'); await ketuk(ayah, pilihan('petasan'))
  await semuaDi('/perang-petasan/gabung/', '/perang-petasan/?kode=')
  await ayah.sampai(`${siap} && ${terlihat(IKON)}`, 40000); await potret('petasan')
  await anak.sampai(`${siap} && ${terlihat('#daftar button')}`, 40000); assert.equal(await anak.js(terlihat(IKON)), false); console.log('lolos  ke Perang Petasan')

  await buka(); await potret('pilihan-petasan'); await ketuk(ayah, pilihan('ular'))
  await semuaDi('/gabung/', '/layar/')
  await ayah.sampai(terlihat(IKON), 30000); console.log('lolos  kembali ke Ular Tangga')
  for (const p of [tv, ...HP]) assert.deepEqual(p.galat.filter(g => !g.includes('favicon.ico')), [])   // sebagian halaman memang tanpa ikon
} finally { await chrome.tutup() }
