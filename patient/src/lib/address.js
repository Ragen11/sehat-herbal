export const formatAddress = (a) =>
  [a.street, a.district, a.city, [a.province, a.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', ') +
  (a.notes ? ` (Patokan: ${a.notes})` : '')
