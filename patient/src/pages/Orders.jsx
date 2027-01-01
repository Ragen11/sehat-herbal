import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { rupiah, waNumber } from '../lib/format'
import Icon from '../components/Icon'
import { Empty, Loading, TopBar } from '../components/ui'

export const ORDER_STATUS = {
  pending_payment: ['Menunggu pembayaran', 'bg-tertiary-fixed text-on-tertiary-fixed-variant'],
  paid: ['Sudah dibayar', 'bg-secondary-container text-on-secondary-container'],
  processing: ['Sedang diproses', 'bg-primary-fixed text-on-primary-fixed-variant'],
  shipped: ['Dalam pengiriman', 'bg-surface-container-high text-on-surface'],
  completed: ['Selesai', 'bg-surface-container text-on-surface-variant'],
  cancelled: ['Dibatalkan', 'bg-error-container text-on-error-container'],
  expired: ['Kedaluwarsa', 'bg-error-container text-on-error-container'],
}
const code = (o) => 'ORD-' + o.id.slice(0, 8).toUpperCase()
const when = (s) => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const Pill = ({ s }) => <span className={`rounded-full px-2 py-0.5 text-label-sm ${ORDER_STATUS[s][1]}`}>{ORDER_STATUS[s][0]}</span>

export function OrderList() {
  const [orders, setOrders] = useState(null)
  useEffect(() => {
    supabase.from('orders').select('id, status, total, created_at, order_items(product_name, qty)').order('created_at', { ascending: false })
      .then(({ data }) => setOrders(data ?? []))
  }, [])
  return (
    <div>
      <TopBar title="Pesanan saya" />
      {!orders ? <Loading /> : orders.length === 0 ? <Empty icon="receipt_long">Belum ada pesanan.</Empty> : (
        <div className="grid gap-3 p-4">
          {orders.map((o) => (
            <Link key={o.id} to={`/pesanan/${o.id}`} className="card p-4">
              <div className="flex items-center justify-between"><p className="font-mono text-label-lg">{code(o)}</p><Pill s={o.status} /></div>
              <p className="mt-1 line-clamp-1 text-body-sm text-on-surface-variant">{o.order_items.map((i) => `${i.qty}× ${i.product_name}`).join(', ')}</p>
              <div className="mt-2 flex justify-between text-body-sm"><span className="text-on-surface-variant">{when(o.created_at)}</span><b>{rupiah(o.total)}</b></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function OrderDetail() {
  const { id } = useParams()
  const [o, setO] = useState(undefined)
  const [wa, setWa] = useState('')
  useEffect(() => { supabase.from('clinic_settings').select('whatsapp').eq('id', 1).maybeSingle().then(({ data }) => setWa(data?.whatsapp || '')) }, [])
  useEffect(() => {
    const load = () => supabase.from('orders').select('*, order_items(id, product_name, unit_price, qty)').eq('id', id).maybeSingle().then(({ data }) => setO(data))
    load()
    const ch = supabase.channel('order-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [id])

  if (o === undefined) return <><TopBar title="Pesanan" /><Loading /></>
  if (!o) return <><TopBar title="Pesanan" /><Empty>Pesanan tidak ditemukan.</Empty></>
  return (
    <div>
      <TopBar title={code(o)} right={<Pill s={o.status} />} />
      <div className="grid gap-3 p-4">
        {o.status === 'pending_payment' && (
          <div className="rounded-xl bg-tertiary-fixed p-4 text-body-md text-on-tertiary-fixed-variant">
            <b>Menunggu pembayaran.</b> Pembayaran online akan segera tersedia. Sementara itu, hubungi klinik untuk konfirmasi pembayaran pesanan ini.
            {waNumber(wa) && (
              <a className="btn-primary mt-3" target="_blank" rel="noreferrer"
                href={`https://wa.me/${waNumber(wa)}?text=${encodeURIComponent(`Halo, saya ingin konfirmasi pembayaran pesanan ${code(o)} sebesar ${rupiah(o.total)}.`)}`}>
                <Icon name="chat" /> Hubungi klinik via WhatsApp
              </a>
            )}
          </div>
        )}
        {o.tracking_number && <div className="card p-4"><p className="text-label-md text-on-surface-variant">Nomor resi</p><p className="text-label-lg">{o.courier} {o.tracking_number}</p></div>}
        <div className="card p-4">
          <h2 className="mb-2 text-label-lg text-primary-container">Produk</h2>
          <ul className="divide-y divide-outline-variant/40">
            {o.order_items.map((i) => <li key={i.id} className="flex justify-between py-2 text-body-md"><span>{i.qty}× {i.product_name}</span><span>{rupiah(i.qty * i.unit_price)}</span></li>)}
          </ul>
          <div className="mt-2 grid gap-1 border-t border-outline-variant/60 pt-2 text-body-md">
            <div className="flex justify-between"><span>Subtotal</span><span>{rupiah(o.subtotal)}</span></div>
            <div className="flex justify-between"><span>Ongkir</span><span>{rupiah(o.shipping_fee)}</span></div>
            <div className="flex justify-between text-label-lg"><span>Total</span><span>{rupiah(o.total)}</span></div>
          </div>
        </div>
        <div className="card p-4 text-body-md">
          <h2 className="mb-1 text-label-lg text-primary-container">{o.fulfillment === 'delivery' ? 'Dikirim ke' : 'Ambil di klinik'}</h2>
          <p>{o.recipient_name} • {o.recipient_phone}</p>
          {o.shipping_address && <p className="text-on-surface-variant">{o.shipping_address}</p>}
          {o.notes && <p className="mt-1 text-on-surface-variant">Catatan: {o.notes}</p>}
          <p className="mt-2 text-body-sm text-on-surface-variant">Dipesan {when(o.created_at)}</p>
        </div>
      </div>
    </div>
  )
}
