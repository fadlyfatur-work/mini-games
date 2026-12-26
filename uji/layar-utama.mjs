// Menu dan lobi di layar utama, termasuk HP yang dimiringkan: potret, tulisan yang bertumpuk, dan jarak panel pengaturan ke tombol Mulai. Server harus menyala. node uji/layar-utama.mjs <folder>
import { bukaChrome, tidur } from './peramban.mjs'
const F = process.argv[2] ?? '.', ch = await bukaChrome(), temuan = []
const periksa = `(()=>{const T=[],w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode;if(!n.data.trim()||!n.parentElement.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect();if(b.width>1&&b.height>1)T.push([n.data.trim().slice(0,24),b,n.parentElement])}const X=[];for(let i=0;i<T.length;i++){const a=T[i][1];if(a.right>innerWidth+1||a.bottom>innerHeight+1||a.left<-1||a.top<-1)X.push('keluar layar: '+T[i][0]);for(let j=i+1;j<T.length;j++){const b=T[j][1];if(T[i][2].contains(T[j][2])||T[j][2].contains(T[i][2]))continue;const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>3&&y>Math.min(a.height,b.height)*.35)X.push('bertumpuk: '+T[i][0]+' + '+T[j][0])}}return X})()`
try {
  for (const [w, h] of [[1895, 927], [1280, 720], [1024, 768], [667, 375], [844, 390]]) {
    const p = await ch.perangkat('http://localhost:8787/', { w, h, hp: false }), lihat = async n => { await tidur(900); await p.potret(`${F}/u-${w}-${n}.png`); for (const x of await p.js(periksa)) temuan.push(`${w}x${h} ${n}: ${x}`) }
    await p.sampai('!!window.UJI'); await lihat('menu'); await p.klik('[data-a=buat]'); await p.sampai("UJI.R?.status==='lobi'"); await lihat('lobi')
    const jarak = await p.js(`(()=>{const k=q=>document.querySelector(q).getBoundingClientRect(),s=+getComputedStyle(layar).getPropertyValue('--s');return Math.round((k('.mulai-tv button').top-k('.atur').bottom)/s)})()`); if (jarak < 30) temuan.push(`${w}x${h} lobi: panel pengaturan ${jarak} dari tombol Mulai, seharusnya paling sedikit 30`)
    temuan.push(...[...new Set([...p.galat, ...p.peringatan])].slice(0, 3).map(x => `${w} galat ${x}`))
  }
} catch (e) { temuan.push(e.message) }
console.log(temuan.length ? temuan.join('\n') : 'lolos'); await ch.tutup(); process.exit(temuan.length ? 1 : 0)
