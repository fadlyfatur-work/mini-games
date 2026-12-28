// Timer ronde di HP: teks menit:detik dan tingkat desaknya (gayanya di hp.css).
export function jamHp(sisaMs, genderang) {
  const s = Math.max(0, Math.ceil(sisaMs / 1000))
  const tingkat = s <= 10 ? 'akhir' : s <= 30 ? 'dekat' : s <= 60 || genderang ? 'genting' : ''
  return { teks: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, tingkat }
}
