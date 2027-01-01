const rp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
export const rupiah = (n) => rp.format(Number(n) || 0)
export const num = (n) => new Intl.NumberFormat('id-ID').format(Number(n) || 0)

const pad = (n) => String(n).padStart(2, '0')
// Tanggal lokal -> 'YYYY-MM-DD' (bukan toISOString, yang bergeser ke UTC)
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromISODate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s, n) => { const d = fromISODate(s); d.setDate(d.getDate() + n); return toISODate(d) }
export const longDate = (s) => fromISODate(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const hhmm = (t) => (t ? t.slice(0, 5) : '')

// '0812-3456-789' -> '628123456789' (untuk tautan WhatsApp)
export const waNumber = (phone) => {
  const d = (phone || '').replace(/\D/g, '')
  if (!d) return ''
  return d.startsWith('0') ? '62' + d.slice(1) : d.startsWith('62') ? d : '62' + d
}
