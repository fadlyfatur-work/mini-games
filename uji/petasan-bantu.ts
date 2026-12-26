// Pembantu uji aturan ronde: ronde tanpa tumpukan, item, dan motor lewat, supaya tiap skenario pasti.
// @ts-expect-error berkas peramban tanpa tipe
import { buatRonde, langkahDunia } from '../publik/perang-petasan/ronde.js'

export function ronde(robot: string[] = ['paket', 'horeg'], o: Record<string, unknown> = {}): any {
  const S = buatRonde({ robot, ...o }); S.tumpuk.fill(0); S.isi = {}; S.lewat = []; return S
}
/** Jalankan dunia per 0,05 detik. Aksi hanya diberikan pada detak pertama. */
export function lanjut(S: any, detik: number, aksi: unknown[] = []): any[] {
  const hasil: any[] = []
  for (let k = 0, n = Math.round(detik / 0.05); k < n; k++) hasil.push(...langkahDunia(S, k ? [] : aksi, 0.05))
  return hasil
}
export function di(S: any, i: number, kx: number, kz: number, hadap?: number) { S.R[i].x = kx + 0.5; S.R[i].z = kz + 0.5; if (hadap !== undefined) S.R[i].hadap = hadap }
export function bom(S: any, kx: number, kz: number, o: Record<string, unknown> = {}) { S.bom.push({ id: ++S.nomor, x: kx + 0.5, z: kz + 0.5, pemilik: 0, jangkauan: 2, sisa: 0.05, luncur: null, ...o }) }
export const tumpuk = (S: any, kx: number, kz: number) => { S.tumpuk[kz * 15 + kx] = 1 }
export const jenis = (K: any[], j: string) => K.filter(k => k.jenis === j)
