// Satu Chrome dengan beberapa perangkat terpisah (penyimpanan sendiri-sendiri), dipakai uji tampilan.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export const tidur = ms => new Promise(r => setTimeout(r, ms))
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
export async function bukaChrome() {
  const dir = mkdtempSync(join(tmpdir(), 'mini-')), port = 9400 + Math.floor(Math.random() * 500), p = spawn(CHROME, ['--headless=new', `--user-data-dir=${dir}`, `--remote-debugging-port=${port}`, '--use-angle=d3d11', '--hide-scrollbars', '--host-resolver-rules=MAP game.lan 127.0.0.1', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' })
  let info; for (let i = 0; !info; i++) { try { info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json() } catch { if (i > 80) throw new Error('Chrome tidak jalan'); await tidur(200) } }
  const ws = new WebSocket(info.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r }); let id = 0; const janji = new Map(), sesi = new Map()
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { janji.get(m.id)?.(m); janji.delete(m.id) } else sesi.get(m.sessionId)?.(m) }
  const kirim = (method, params = {}, sessionId) => new Promise(r => { janji.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })) })
  return {
    async tutup() { await Promise.race([kirim('Browser.close'), tidur(2000)]); p.kill(); await tidur(400); try { rmSync(dir, { recursive: true, force: true }) } catch { /* Chrome belum melepas berkasnya */ } }
    , async perangkat(url, { w = 390, h = 844, hp = true, skala = 1, awal = '', siap, tutorial = false, panduan = false } = {}) {
      const { browserContextId } = (await kirim('Target.createBrowserContext')).result, { targetId } = (await kirim('Target.createTarget', { url: 'about:blank', browserContextId })).result, { sessionId } = (await kirim('Target.attachToTarget', { targetId, flatten: true })).result
      const C = (m, x) => kirim(m, x, sessionId), o = { galat: [], peringatan: [] }
      sesi.set(sessionId, m => {
        o.dengar?.(m)
        if (m.method === 'Runtime.exceptionThrown') o.galat.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
        if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) o.peringatan.push(m.params.args.map(a => a.description ?? a.value).join(' '))
        if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) o.galat.push(m.params.response.status + ' ' + m.params.response.url)
      })
      await C('Runtime.enable'); await C('Page.enable'); await C('Network.enable'); await C('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: skala, mobile: hp }); if (hp) await C('Emulation.setTouchEmulationEnabled', { enabled: true })
      o.C = C; await siap?.(o); if (!panduan) await C('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('panduan-home','sembunyi')}catch{}" }); if (!tutorial) await C('Page.addScriptToEvaluateOnNewDocument', { source: "new MutationObserver(()=>document.querySelector('#tutorial[open]')?.close()).observe(document,{subtree:true,attributes:true,attributeFilter:['open']})" }); if (awal) await C('Page.addScriptToEvaluateOnNewDocument', { source: awal }); await C('Page.navigate', { url })
      o.js = async x => { const r = (await C('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? x); return r?.result?.value }
      o.sampai = async (x, ms = 20000) => { const a = Date.now(); while (Date.now() - a < ms) { try { if (await o.js(x)) return } catch { /* halaman sedang berganti */ } await tidur(80) } throw new Error('Tidak tercapai: ' + x + ' | tampil: ' + await o.js("document.body.innerText.slice(0, 300)")) }
      o.klik = async (sel, tahan = 40) => { const r = await o.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`); if (!r) return false; const m = t => C('Input.dispatchMouseEvent', { type: t, x: r[0], y: r[1], button: 'left', buttons: 1, clickCount: 1 }); await m('mousePressed'); await tidur(tahan); await m('mouseReleased'); return true }
      o.ketik = t => C('Input.insertText', { text: t }); o.tombol = async (key, code = key) => { for (const type of ['keyDown', 'keyUp']) await C('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: { Tab: 9, Enter: 13, Escape: 27, ' ': 32 }[key] ?? 0, ...(key === 'Enter' ? { text: '\r' } : key === ' ' ? { text: ' ' } : {}) }) }
      // saat kartu grafis sibuk, percobaan pertama bisa ditolak
      o.potret = async berkas => { let r; for (let i = 0; i < 4 && !(r = await C('Page.captureScreenshot', { format: 'png' })).result; i++) await tidur(400); if (!r.result) throw new Error('Gambar layar gagal: ' + r.error?.message); writeFileSync(berkas, Buffer.from(r.result.data, 'base64')) } ; o.C = C; o.tutup = () => kirim('Target.disposeBrowserContext', { browserContextId }); return o
    }
  }
}
