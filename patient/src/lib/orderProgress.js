// Tahapan pesanan yang ditampilkan di kartu "pesanan sedang berjalan".
export const ACTIVE_STATUSES = ['pending_payment', 'paid', 'processing', 'shipped']

export const stepsFor = (fulfillment) =>
  fulfillment === 'pickup' ? ['Bayar', 'Diproses', 'Selesai'] : ['Bayar', 'Diproses', 'Dikirim', 'Selesai']

// Indeks tahap yang sedang berlangsung; tahap sebelumnya dianggap selesai.
export function currentStep(status, fulfillment) {
  const idx = { pending_payment: 0, paid: 1, processing: 1, shipped: 2 }[status] ?? 0
  return Math.min(idx, stepsFor(fulfillment).length - 1)
}

export function statusHint(o) {
  switch (o.status) {
    case 'pending_payment': return 'Menunggu pembayaran'
    case 'paid': return 'Pembayaran diterima, menunggu diproses'
    case 'processing': return o.fulfillment === 'pickup' ? 'Pesanan disiapkan untuk diambil' : 'Pesanan sedang disiapkan'
    case 'shipped': return o.tracking_number ? `Dikirim • ${[o.courier, o.tracking_number].filter(Boolean).join(' ')}` : 'Dalam pengiriman'
    default: return ''
  }
}
