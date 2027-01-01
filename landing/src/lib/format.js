const rp = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export const rupiah = (n) => rp.format(Number(n) || 0)

export const hhmm = (t) => (t ? String(t).slice(0, 5) : '')

export const waNumber = (phone) => {
  const d = (phone || '').replace(/\D/g, '')
  if (!d) return ''
  return d.startsWith('0') ? '62' + d.slice(1) : d.startsWith('62') ? d : '62' + d
}

export const DAY_ORDER = [
  [1, 'Senin'],
  [2, 'Selasa'],
  [3, 'Rabu'],
  [4, 'Kamis'],
  [5, 'Jumat'],
  [6, 'Sabtu'],
  [0, 'Minggu'],
]
