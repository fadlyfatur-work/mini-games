export const LEBAR: 10
export const TINGGI: 8
export const BENTUK: string[]
export type Acak = () => number
export type Bersih = { papan: string; garis: number; pusaka: boolean }
export function kosong(): string
export function terisi(papan: string): number
export function bisaDi(papan: string, id: number, x: number, y: number): boolean
export function muat(papan: string, id: number): boolean
export function batasBalok(mode: 'santai' | 'gelut', genderang?: boolean): number
export function tempel(papan: string, id: number, x: number, y: number, jangkau?: number): [number, number] | null
export function bersihkan(papan: string): Bersih
export function taruh(papan: string, id: number, x: number, y: number, warna: string, pusakaKe?: number): Bersih | null
export function puing(papan: string, n: number, acak: Acak, baris?: number[]): string
export function gempa(papan: string, acak: Acak): string
export function bongkah(papan: string, acak: Acak): string
export function pasukanJin(papan: string): string
