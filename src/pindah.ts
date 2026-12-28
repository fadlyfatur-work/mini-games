// Ganti game dari lobi tanpa kode baru: ruang di game tujuan disiapkan dengan kode dan kunci layar yang sama.
import type { Env } from './worker.ts'

const GAME = { ular: 'RUANG', candi: 'RUANG_CANDI', petasan: 'RUANG_PETASAN' } as const
export type Game = keyof typeof GAME

/** null: tidak dijalankan (game tak dikenal, game yang sama, atau kodenya sedang dipakai ruang orang lain). */
export async function pindahkan(env: Env, dari: Game, ke: unknown, kode: string, kunciLayar: string, ketua: string): Promise<Game | null> {
  if (typeof ke !== 'string' || !Object.hasOwn(GAME, ke) || ke === dari) return null
  return (await env[GAME[ke as Game]].getByName(kode).siapkan(kode, kunciLayar, ketua)) ? ke as Game : null
}
