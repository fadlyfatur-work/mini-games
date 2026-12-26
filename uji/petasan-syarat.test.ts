import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { syaratMulai } from '../publik/perang-petasan/syarat.js'

const orang = (o: Record<string, unknown> = {}) => ({ ada: true, bot: false, siap: true, ...o })
const bot = orang({ bot: true })

test('perlu satu pemain dan dua peserta yang tersambung', () => {
  for (const L of [[], [orang()], [bot, bot], [orang(), orang({ ada: false })]]) assert.equal(syaratMulai(L).boleh, false)
  assert.equal(syaratMulai([orang(), bot]).boleh, true)
})
test('semua pemain yang tersambung harus siap; yang terputus tidak ditunggu', () => {
  assert.deepEqual(syaratMulai([orang(), orang({ siap: false }), bot]), { boleh: false, teks: 'Menunggu 1 pemain siap' })
  assert.equal(syaratMulai([orang(), orang({ siap: false, ada: false }), bot]).boleh, true)
})
