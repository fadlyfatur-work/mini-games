import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

// robot asli di node: jalur /ular-tangga/ diarahkan ke publik/, dan kanvas gambar diganti tiruan yang menelan semua panggilan
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, next) => next(s.startsWith('/ular-tangga/') ? new URL('../publik' + s, ${JSON.stringify(import.meta.url)}).href : s, c)`))
const semu: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(1 << 22) : semu), apply: () => semu, set: () => true })
Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => semu }) } })
// @ts-expect-error berkas peramban tanpa tipe
const { buatRobot, ROBOT } = await import('../publik/perang-petasan/robot.js')
// @ts-expect-error berkas peramban tanpa tipe
const { pose } = await import('../publik/perang-petasan/animasi.js')

test('tiap robot asli punya muka gugur yang benar-benar ditukar oleh pose', () => {
  for (const { id } of ROBOT) {
    const r = buatRobot(id), muka = r.userData.sendi.kepala.userData.muka
    assert.ok(muka, id)
    pose(r, id, 'gugur', 0.5); assert.deepEqual([muka[0].visible, muka[1].visible], [false, true], id)
    pose(r, id, 'diam', 0.5); assert.deepEqual([muka[0].visible, muka[1].visible], [true, false], id)
  }
})
