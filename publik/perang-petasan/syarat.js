// Syarat memulai ronde, dipakai server, TV, dan HP ketua supaya tombol dan penolakannya sejalan.
export function syaratMulai(orang) {
  const ada = orang.filter(o => o.ada)
  if (ada.length < 2 || !ada.some(o => !o.bot)) return { boleh: false, teks: 'Butuh minimal 1 pemain dan 2 peserta' }
  const belum = ada.filter(o => !o.siap).length
  return belum ? { boleh: false, teks: `Menunggu ${belum} pemain siap` } : { boleh: true, teks: 'Semua siap' }
}
