import type { Acak } from './papan.js'
export type Mode = 'santai' | 'gelut'
export const NYAWA: Record<Mode, number>
export const TIAP_PUSAKA: 8
export const PULIH: 5
export const NYAWA_MAKS: 10
export const TIAP_CANDI: { santai: 5; gelut: 10 }
export const TUKAR: 2
export function hidupLagi(meja: Meja, nyawa: number, acak: () => number): Meja
export type Meja = { mode: Mode; papan: string; tiga: (number | null)[]; nyawa: number; kombo: number; ke: number; pusaka: number; gugur: boolean; garis?: number; dapat?: number; sejak?: number }
export type Langkah = { meja: Meja; garis: number; kombo: number; pusaka: boolean; diganti: boolean }
export type Efek = { jenis: 'puing' | 'banjir'; n: number } | { jenis: 'gempa' | 'buto' | 'jin' }
export function warnaBalok(id: number): string
export function mejaBaru(acak: Acak, mode?: Mode): Meja
export function periksa(meja: Meja, acak: Acak): { meja: Meja; diganti: boolean }
export function main(meja: Meja, slot: number, x: number, y: number, acak: Acak): Langkah | null
export function taruhAcak(meja: Meja, acak: Acak): Langkah | null
export function kenai(meja: Meja, efek: Efek, acak: Acak): { meja: Meja; diganti: boolean }
export function pilihBalok(meja: Meja, ids: number[]): Meja
