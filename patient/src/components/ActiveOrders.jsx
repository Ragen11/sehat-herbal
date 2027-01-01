import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { rupiah } from '../lib/format'
import { ACTIVE_STATUSES, currentStep, statusHint, stepsFor } from '../lib/orderProgress'
import { ORDER_STATUS } from '../pages/Orders'
import Icon from './Icon'

function Stepper({ order }) {
  const steps = stepsFor(order.fulfillment)
  const cur = currentStep(order.status, order.fulfillment)
  return (
    <ol className="mt-3 flex items-start">
      {steps.map((label, i) => {
        const done = i < cur
        const now = i === cur
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center">
            {i > 0 && <span className={`absolute left-[-50%] right-[50%] top-3 h-0.5 ${i <= cur ? 'bg-secondary' : 'bg-outline-variant/70'}`} />}
            <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full text-[11px] ${done ? 'bg-secondary text-white' : now ? 'bg-primary-container text-on-primary ring-2 ring-secondary-container' : 'bg-surface-container-high text-on-surface-variant'}`}>
              {done ? <Icon name="check" className="!text-sm" /> : i + 1}
            </span>
            <span className={`mt-1 text-[11px] ${now ? 'font-semibold text-primary-container' : 'text-on-surface-variant'}`}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

// Daftar pesanan produk yang masih berjalan; tidak menampilkan apa pun bila kosong atau belum login.
export default function ActiveOrders() {
  const { session } = useAuth()
  const uid = session?.user.id
  const [orders, setOrders] = useState([])

  const load = useCallback(async () => {
    const { data } = await supabase.from('orders')
      .select('id, status, total, fulfillment, courier, tracking_number, created_at, order_items(product_name, qty)')
      .eq('user_id', uid).in('status', ACTIVE_STATUSES).order('created_at', { ascending: false }).limit(10)
    setOrders(data ?? [])
  }, [uid])

  useEffect(() => {
    if (!uid) { setOrders([]); return }
    load()
    const ch = supabase.channel('active-orders-' + uid + '-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [uid, load])

  if (orders.length === 0) return null
  return (
    <section className="mt-3 animate-fade-up">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-headline-sm text-primary-container">
          <Icon name="local_shipping" className="text-secondary" />
          Pesanan sedang berjalan
        </h2>
        <Link to="/pesanan" className="text-label-md text-secondary">Semua →</Link>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-3 overflow-x-auto px-4 pb-2">
        {orders.map((o) => {
          const [label, tone] = ORDER_STATUS[o.status]
          return (
            <Link key={o.id} to={`/pesanan/${o.id}`}
              className={`card block shrink-0 snap-center p-4 transition active:scale-[0.99] ${orders.length > 1 ? 'w-[88%]' : 'w-full'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-md text-on-surface-variant">ORD-{o.id.slice(0, 8).toUpperCase()}</span>
                <span className={`rounded-full px-2 py-0.5 text-label-sm ${tone}`}>{label}</span>
              </div>
              <p className="mt-1 line-clamp-1 text-label-lg">{o.order_items.map((i) => `${i.qty}× ${i.product_name}`).join(', ')}</p>
              <Stepper order={o} />
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-outline-variant/40 pt-2 text-body-sm">
                <span className="line-clamp-1 text-on-surface-variant">{statusHint(o)}</span>
                <b className="shrink-0 text-primary-container">{rupiah(o.total)}</b>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
