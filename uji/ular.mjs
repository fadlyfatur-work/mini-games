// Memotret kepala setiap ular saat melirik ke dua arah. node uji/ular.mjs <folder> [gelut-1 ...]
import { bukaChrome } from './peramban.mjs'
const [F, ...papan] = process.argv.slice(2), ch = await bukaChrome()
try {
  for (const n of papan.length ? papan : ['gelut-1', 'gelut-3', 'santai-2']) {
    const [mode, no] = n.split('-'), h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${mode}&papan=${no}&tetap`, { w: 1200, h: 900, hp: false }); await h.sampai('!!window.PAPAN', 80000)
    const jumlah = await h.js(`(async()=>{const P=PAPAN,R=P.R3,f=R.render.bind(R);R.render=(s,c)=>{window.SC??=s;f(s,c)};await new Promise(r=>setTimeout(r,300));P.henti=true;SC.traverse(o=>{if(o.isMesh&&/^ular/.test(o.userData.tag??''))o.visible=true;if(o.userData.koin)o.visible=false});
      window.lihat=k=>{R.autoClear=false;R.setPixelRatio(1);R.setSize(1200,900);R.setScissorTest(true);R.clear();const c=P.cam.clone();c.fov=22;c.aspect=1;c.near=.01;P.SNAKES.forEach((s,i)=>{const p=s.S[0].p,x=i%5*240,y=900-240-Math.floor(i/5)*240;c.position.copy(p).add({x:-.55,y:1.5,z:1.7});c.lookAt(p.x,p.y,p.z);c.updateProjectionMatrix();c.updateMatrixWorld();R.setViewport(x,y,236,236);R.setScissor(x,y,236,236);
        if(k>=0){P.ular.mulai(s,'geliat');P.ular.maju(k*3.4)}f(SC,c);P.ular.henti(s)})};return P.SNAKES.length})()`)
    for (const [k, t] of [[-1, 'diam'], [0.3, 'kiri'], [0.72, 'kanan']]) { await h.js(`lihat(${k});new Promise(r=>requestAnimationFrame(r)).then(()=>lihat(${k}))`); await h.potret(`${F}/ular-${n}-${t}.png`) } console.log(n, jumlah, 'ular', await h.js("JSON.stringify(PAPAN.SNAKES.map(s=>s.hitung))"), h.galat); await h.tutup()
  }
} finally { await ch.tutup() }
