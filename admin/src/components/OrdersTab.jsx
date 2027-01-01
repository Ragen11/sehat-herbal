import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { rupiah, waNumber } from '../lib/format'
import Icon from './Icon'

const STATUS = {
  pending_payment: ['Menunggu pembayaran', 'bg-tertiary-fixed text-on-tertiary-fixed-variant'],
  paid: ['Dibayar – perlu diproses', 'bg-secondary-container text-on-secondary-container'],
  processing: ['Diproses', 'bg-primary-fixed text-on-primary-fixed-variant'],
  shipped: ['Dikirim', 'bg-surface-container-high text-on-surface'],
  completed: ['Selesai', 'bg-surface-container text-on-surface-variant'],
  cancelled: ['Dibatalkan', 'bg-error-container text-on-error-container'],
  expired: ['Kedaluwarsa', 'bg-error-container text-on-error-container'],
}
const FILTERS = [
  ['paid', 'Perlu diproses'], ['all', 'Semua'], ['pending_payment', 'Menunggu bayar'],
  ['processing', 'Diproses'], ['shipped', 'Dikirim'], ['completed', 'Selesai'], ['closed', 'Batal'],
]
const code = (o) => 'ORD-' + o.id.slice(0, 8).toUpperCase()
const when = (s) => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function OrdersTab() {
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('paid')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [shipOpen, setShipOpen] = useState(null)
  const [ship, setShip] = useState({ courier: '', tracking_number: '' })

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('orders')
      .select('*, profiles(full_name, phone), order_items(id, product_name, unit_price, qty)')
      .order('created_at', { ascending: false }).limit(200)
    if (error) setError(error.message); else { setOrders(data); setError('') }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const ch = supabase.channel('admin-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) } }, [toast])

  async function update(o, patch, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return
    const { error } = await supabase.from('orders').update(patch).eq('id', o.id)
    if (error) return setToast('Gagal: ' + error.message)
    setShipOpen(null); setToast('Pesanan diperbarui'); load()
  }

  const cancelText = (o) => o.status === 'pending_payment'
    ? 'Batalkan pesanan ini? Stok akan dikembalikan.'
    : 'Batalkan pesanan yang SUDAH DIBAYAR? Stok dikembalikan, tetapi pengembalian dana harus Anda proses sendiri.'

  const shown = orders.filter((o) =>
    filter === 'all' ? true : filter === 'closed' ? ['cancelled', 'expired'].includes(o.status) : o.status === filter)
  const countOf = (k) => orders.filter((o) => (k === 'all' ? true : k === 'closed' ? ['cancelled', 'expired'].includes(o.status) : o.status === k)).length

  const wa = (o) => {
    const n = waNumber(o.recipient_phone || o.profiles?.phone)
    if (!n) return null
    const extra = o.status === 'shipped' && o.tracking_number ? ` Resi ${o.courier || ''} ${o.tracking_number}.` : ''
    const msg = `Halo ${o.recipient_name || o.profiles?.full_name || ''}, pesanan ${code(o)} berstatus: ${STATUS[o.status][0]}.${extra} Terima kasih.`
    return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div>
      <div>
        <p className="text-label-sm uppercase text-secondary">Apotek botani</p>
        <h1 className="text-headline-lg text-primary-container">Pesanan Masuk</h1>
        <p className="text-on-surface-variant">Proses pesanan produk dari pasien, dari pembayaran sampai selesai.</p>
      </div>

      <div className="mt-5 flex flex-wrap gap-1">
        {FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`rounded-full px-3 py-1.5 text-label-md ${filter === k ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
            {l} <span className="opacity-70">({countOf(k)})</span>
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}

      <div className="mt-4 grid gap-3">
        {loading && <p className="card p-10 text-center text-on-surface-variant">Memuat…</p>}
        {!loading && shown.length === 0 && <p className="card p-10 text-center text-on-surface-variant">Tidak ada pesanan di kategori ini.</p>}
        {shown.map((o) => {
          const [label, tone] = STATUS[o.status]
          const link = wa(o)
          const delivery = o.fulfillment === 'delivery'
          return (
            <div key={o.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-label-lg">{code(o)}</p>
                    <span className={`rounded-full px-2 py-0.5 text-label-sm ${tone}`}>{label}</span>
                    <span className="rounded-full bg-surface-container px-2 py-0.5 text-label-sm text-on-surface-variant">{delivery ? 'Dikirim' : 'Ambil di klinik'}</span>
                  </div>
                  <p className="mt-1 text-headline-sm">{o.recipient_name || o.profiles?.full_name || 'Pasien'}</p>
                  <p className="text-body-sm text-on-surface-variant">{o.recipient_phone || o.profiles?.phone || 'Nomor HP belum diisi'} • {when(o.created_at)}</p>
                  {delivery && <p className="mt-1 max-w-xl text-body-sm">{o.shipping_address}</p>}
                  {o.notes && <p className="mt-1 text-body-sm text-on-surface-variant">Catatan: {o.notes}</p>}
                  {o.tracking_number && <p className="mt-1 text-body-sm"><b>Resi:</b> {o.courier} {o.tracking_number}</p>}
                </div>
                <div className="text-right">
                  <p className="text-headline-sm">{rupiah(o.total)}</p>
                  <p className="text-body-sm text-on-surface-variant">Ongkir {rupiah(o.shipping_fee)}</p>
                </div>
              </div>

              <ul className="mt-3 divide-y divide-outline-variant/40 rounded-xl bg-surface-container-low px-3">
                {o.order_items.map((i) => (
                  <li key={i.id} className="flex justify-between py-2 text-body-md">
                    <span>{i.qty}× {i.product_name}</span><span>{rupiah(i.unit_price * i.qty)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                {link && <a className="btn-ghost !py-2" href={link} target="_blank" rel="noreferrer"><Icon name="chat" /> WhatsApp</a>}
                {o.status === 'pending_payment' && (
                  <button className="btn-ghost !py-2" onClick={() => update(o, { status: 'paid', paid_at: new Date().toISOString(), payment_method: 'manual' }, 'Tandai pesanan ini sudah dibayar (mis. transfer manual)?')}>
                    <Icon name="payments" /> Tandai lunas
                  </button>
                )}
                {o.status === 'paid' && (
                  <button className="btn-primary !py-2" onClick={() => update(o, { status: 'processing' })}><Icon name="inventory" /> Proses pesanan</button>
                )}
                {o.status === 'processing' && delivery && (
                  <button className="btn-primary !py-2" onClick={() => { setShipOpen(shipOpen === o.id ? null : o.id); setShip({ courier: '', tracking_number: '' }) }}>
                    <Icon name="local_shipping" /> Kirim pesanan
                  </button>
                )}
                {o.status === 'processing' && !delivery && (
                  <button className="btn-primary !py-2" onClick={() => update(o, { status: 'completed' })}><Icon name="task_alt" /> Sudah diambil</button>
                )}
                {o.status === 'shipped' && (
                  <button className="btn-primary !py-2" onClick={() => update(o, { status: 'completed' })}><Icon name="task_alt" /> Tandai selesai</button>
                )}
                {['pending_payment', 'paid', 'processing'].includes(o.status) && (
                  <button className="btn-ghost !py-2 text-error" onClick={() => update(o, { status: 'cancelled' }, cancelText(o))}>Batalkan</button>
                )}
              </div>

              {shipOpen === o.id && (
                <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input className="input" placeholder="Kurir (mis. JNE, J&T)" value={ship.courier} onChange={(e) => setShip({ ...ship, courier: e.target.value })} />
                  <input className="input" placeholder="Nomor resi" value={ship.tracking_number} onChange={(e) => setShip({ ...ship, tracking_number: e.target.value })} />
                  <button className="btn-primary" disabled={!ship.courier.trim() || !ship.tracking_number.trim()}
                    onClick={() => update(o, { status: 'shipped', courier: ship.courier.trim(), tracking_number: ship.tracking_number.trim() })}>Simpan & kirim</button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div>}
    </div>
  )
}
