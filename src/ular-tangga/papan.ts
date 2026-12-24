import santai1 from '../../publik/ular-tangga/data/papan/santai-1.json' with { type: 'json' }
import santai2 from '../../publik/ular-tangga/data/papan/santai-2.json' with { type: 'json' }
import santai3 from '../../publik/ular-tangga/data/papan/santai-3.json' with { type: 'json' }
import santai4 from '../../publik/ular-tangga/data/papan/santai-4.json' with { type: 'json' }
import gelut1 from '../../publik/ular-tangga/data/papan/gelut-1.json' with { type: 'json' }
import gelut2 from '../../publik/ular-tangga/data/papan/gelut-2.json' with { type: 'json' }
import gelut3 from '../../publik/ular-tangga/data/papan/gelut-3.json' with { type: 'json' }
import gelut4 from '../../publik/ular-tangga/data/papan/gelut-4.json' with { type: 'json' }

export type Mode = 'santai' | 'gelut'
export type Papan = { akhir: number; ular: Map<number, number>; tangga: Map<number, number>; kotak: Set<number>; landmark: Map<number, number> }

const MENTAH = { santai: [santai1, santai2, santai3, santai4], gelut: [gelut1, gelut2, gelut3, gelut4] }

export function bacaPapan(mode: Mode, nomor: number): Papan {
  const d = MENTAH[mode][nomor - 1]
  return {
    akhir: mode === 'gelut' ? 150 : 100,
    ular: new Map(d.ular.map(u => [u.kepala, u.ekor])),
    tangga: new Map(d.tangga.map(t => [t.bawah, t.atas])),
    kotak: new Set(d.kotak_tanya.map(k => k.petak)),
    landmark: new Map(d.ikon.map((i, k) => [i.petak, k])),
  }
}
