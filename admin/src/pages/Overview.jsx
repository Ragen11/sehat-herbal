import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { addDays, fromISODate, hhmm, longDate, num, rupiah, toISODate } from '../lib/format'
import Icon from '../components/Icon'
import StatCard from '../components/StatCard'

const RANGES = [['today', 'Hari ini'], ['week', '7 hari'], ['month', 'Bulan ini'], ['all', 'Semua']]
const PAID = ['paid', 'processing', 'shipped', 'completed']
const ORDER_STATUS = {
  pending_payment: 'Menunggu bayar', paid: 'Perlu diproses', processing: 'Diproses', shipped: 'Dikirim',
  completed: 'Selesai', cancelled: 'Dibatalkan', expired: 'Kedaluwarsa',
}
const APPT = { pending: 'Menunggu konfirmasi', confirmed: 'Terkonfirmasi', done: 'Selesai' }

function rangeOf(key) {
  const end = toISODate(new Date())
  if (key === 'all') return [null, end]
  if (key === 'today') return [end, end]
  if (key === 'week') return [addDays(end, -6), end]
  return [end.slice(0, 8) + '01', end]
}
function daysBetween(a, b) {
  const out = []
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(d)
  return out
}
const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam' }

function Chart({ days, sales, consults }) {
  const monthly = days.length > 60
  const rows = monthly
    ? Object.values(
      days.reduce((acc, d) => {
        const m = d.slice(0, 7)
        const cur = (acc[m] ??= { d: m, p: 0, c: 0, total: 0 })
        const p = Number(sales[d]?.product_revenue ?? 0)
        const c = Number(consults[d]?.revenue ?? 0)
        cur.p += p; cur.c += c; cur.total += p + c
        return acc
      }, {})
    )
    : days.map((d) => {
      const p = Number(sales[d]?.product_revenue ?? 0)
      const c = Number(consults[d]?.revenue ?? 0)
      return { d, p, c, total: p + c }
    })
  const max = Math.max(1, ...rows.map((r) => r.total))
  const dense = !monthly && rows.length > 15
  const veryDense = !monthly && rows.length > 31
  const step = veryDense ? Math.ceil(rows.length / 8) : dense ? 2 : 1
  const fmtMonth = (ym) => fromISODate(ym + '-01').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
  const fmtTooltip = (r) => `${monthly ? fmtMonth(r.d) : longDate(r.d)}\nProduk ${rupiah(r.p)}\nKonsultasi ${rupiah(r.c)}`
  const fmtAxis = (r, i) => {
    if (monthly) return fmtMonth(r.d)
    if (veryDense) return i % step === 0 ? fromISODate(r.d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : ''
    if (dense) return i % 2 ? '' : r.d.slice(8)
    return fromISODate(r.d).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })
  }
  return (
    <div>
      <div className={`flex h-44 items-end border-b border-outline-variant/60 pb-px ${veryDense ? 'gap-px' : 'gap-1'}`}>
        {rows.map((r) => (
          <div key={r.d} className="group relative flex h-full flex-1 flex-col justify-end"
            title={fmtTooltip(r)}>
            <div className="w-full rounded-t bg-secondary" style={{ height: `${(r.c / max) * 100}%` }} />
            <div className={`w-full bg-primary-container ${r.c ? '' : 'rounded-t'}`} style={{ height: `${(r.p / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className={`mt-1 flex ${veryDense ? 'gap-px' : 'gap-1'}`}>
        {rows.map((r, i) => (
          <span key={r.d} className="flex-1 truncate text-center text-label-sm text-on-surface-variant">
            {fmtAxis(r, i)}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-label-md text-on-surface-variant">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-primary-container" /> Penjualan produk</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-secondary" /> Konsultasi online</span>
        <span className="ml-auto">Tertinggi {rupiah(max)}/{monthly ? 'bulan' : 'hari'}</span>
      </div>
    </div>
  )
}

export default function Overview() {
  const { profile } = useAuth()
  const [range, setRange] = useState('week')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [start, end] = rangeOf(range)
    const today = toISODate(new Date())
    let qSales = supabase.from('v_sales_daily').select('*')
    let qCons = supabase.from('v_consultation_daily').select('*')
    let qItems = supabase.from('order_items').select('product_name, qty, unit_price, orders!inner(status, paid_at)').in('orders.status', PAID)
    let qAppt = supabase.from('appointments').select('id', { count: 'exact', head: true }).in('status', ['pending', 'confirmed', 'done'])
    if (start) {
      const startTs = new Date(start + 'T00:00:00').toISOString()
      qSales = qSales.gte('day', start).lte('day', end)
      qCons = qCons.gte('day', start).lte('day', end)
      qItems = qItems.gte('orders.paid_at', startTs)
      qAppt = qAppt.gte('scheduled_date', start).lte('scheduled_date', end)
    }
    const [sales, cons, items, apptCount, queue, stock, recent] = await Promise.all([
      qSales, qCons, qItems, qAppt,
      supabase.from('appointments').select('id, slot_time, status, complaint, profiles(full_name)')
        .eq('scheduled_date', today).in('status', ['pending', 'confirmed', 'done']).order('slot_time'),
      supabase.from('v_stock_alerts').select('*').order('stock'),
      supabase.from('orders').select('id, status, total, recipient_name, created_at, profiles(full_name), order_items(product_name, qty)')
        .order('created_at', { ascending: false }).limit(5),
    ])
    const err = [sales, cons, items, apptCount, queue, stock, recent].find((r) => r.error)
    if (err) return setError(err.error.message)
    setError('')

    const top = {}
    for (const i of items.data) {
      const t = (top[i.product_name] ??= { name: i.product_name, qty: 0, revenue: 0 })
      t.qty += i.qty; t.revenue += i.qty * i.unit_price
    }
    const allDays = [...sales.data.map((r) => r.day), ...cons.data.map((r) => r.day)].filter(Boolean).sort()
    const effectiveStart = start ?? allDays[0] ?? today
    const effectiveEnd = start ? end : (allDays.at(-1) > today ? allDays.at(-1) : today)
    setData({
      start: effectiveStart, end: effectiveEnd,
      sales: Object.fromEntries(sales.data.map((r) => [r.day, r])),
      consults: Object.values(cons.data.reduce((m, r) => {
        const x = (m[r.day] ??= { day: r.day, consultations: 0, revenue: 0 })
        x.consultations += Number(r.consultations); x.revenue += Number(r.revenue); return m
      }, {})).reduce((o, r) => ({ ...o, [r.day]: r }), {}),
      top: Object.values(top).sort((a, b) => b.qty - a.qty).slice(0, 5),
      appts: apptCount.count ?? 0,
      queue: queue.data, stock: stock.data, recent: recent.data,
    })
  }, [range])

  useEffect(() => { setData(null); load() }, [load])

  const sum = useMemo(() => {
    if (!data) return null
    const s = Object.values(data.sales), c = Object.values(data.consults)
    const add = (arr, k) => arr.reduce((t, r) => t + Number(r[k] || 0), 0)
    const productRevenue = add(s, 'product_revenue'), consultRevenue = add(c, 'revenue')
    return {
      productRevenue, consultRevenue, total: productRevenue + consultRevenue,
      profit: add(s, 'gross_profit'), items: add(s, 'items_sold'), orders: add(s, 'orders'),
      consultations: add(c, 'consultations'),
    }
  }, [data])

  function downloadCsv() {
    const days = daysBetween(data.start, data.end)
    const head = ['Tanggal', 'Pesanan', 'Item terjual', 'Omzet produk', 'Laba kotor produk', 'Konsultasi', 'Pendapatan konsultasi']
    const lines = days.map((d) => {
      const s = data.sales[d], c = data.consults[d]
      return [d, s?.orders ?? 0, s?.items_sold ?? 0, s?.product_revenue ?? 0, s?.gross_profit ?? 0, c?.consultations ?? 0, c?.revenue ?? 0]
    })
    const csv = '\uFEFF' + [head, ...lines].map((r) => r.join(';')).join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = range === 'all' ? `laporan-semua_${data.start}_sd_${data.end}.csv` : `laporan-${data.start}_sd_${data.end}.csv`
    a.click(); URL.revokeObjectURL(a.href)
  }

  const days = data ? daysBetween(data.start, data.end) : []
  const label = { today: 'hari ini', week: '7 hari terakhir', month: 'bulan ini', all: 'semua waktu' }[range]

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-label-md text-secondary">{longDate(toISODate(new Date()))}</p>
          <h1 className="text-headline-lg text-primary-container">{greet()}, {profile?.full_name || 'Dokter'}</h1>
          <p className="text-on-surface-variant">Ringkasan performa klinik, konsultasi, dan penjualan produk.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl bg-surface-container p-1">
            {RANGES.map(([k, l]) => (
              <button key={k} onClick={() => setRange(k)}
                className={`rounded-lg px-3 py-1.5 text-label-lg ${range === k ? 'bg-surface-container-lowest text-primary-container shadow-sm' : 'text-on-surface-variant'}`}>{l}</button>
            ))}
          </div>
          <button className="btn-primary" onClick={downloadCsv} disabled={!data}><Icon name="download" /> Unduh laporan (CSV)</button>
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}
      {!data && !error && <p className="card mt-6 p-10 text-center text-on-surface-variant">Memuat…</p>}

      {data && sum && (<>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Pendapatan" icon="account_balance_wallet" value={rupiah(sum.total)} hint={`Produk ${rupiah(sum.productRevenue)} • Konsultasi ${rupiah(sum.consultRevenue)}`} hintIcon="trending_up" />
          <StatCard label="Laba Kotor Produk" icon="trending_up" tone="blue" value={rupiah(sum.profit)} hint={`${num(sum.items)} item terjual dari ${num(sum.orders)} pesanan`} hintIcon="inventory_2" />
          <StatCard label="Konsultasi Online" icon="forum" value={num(sum.consultations)} unit="Sesi" hint={`Sesi berbayar ${label}`} hintIcon="verified" />
          <StatCard label="Booking Tatap Muka" icon="event_available" tone="amber" value={num(data.appts)} unit="Booking" hint={`Booking aktif ${label}`} hintIcon="event_available" />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
          <div className="grid gap-6">
            <section className="card p-5">
              <h2 className="text-headline-sm text-primary-container">Tren pendapatan</h2>
              <p className="mb-4 text-body-sm text-on-surface-variant">{days.length > 60 ? 'Per bulan' : 'Per hari'}, {label}</p>
              <Chart days={days} sales={data.sales} consults={data.consults} />
            </section>

            <section className="card p-5">
              <h2 className="text-headline-sm text-primary-container">Produk terlaris</h2>
              <p className="mb-3 text-body-sm text-on-surface-variant">Berdasarkan jumlah terjual, {label}</p>
              {data.top.length === 0 ? <p className="py-6 text-center text-on-surface-variant">Belum ada penjualan pada periode ini.</p> : (
                <ul className="grid gap-3">
                  {data.top.map((t, i) => (
                    <li key={t.name}>
                      <div className="flex justify-between text-label-lg"><span>{i + 1}. {t.name}</span><span>{num(t.qty)} terjual</span></div>
                      <div className="mt-1 h-2 rounded-full bg-surface-container"><div className="h-2 rounded-full bg-secondary" style={{ width: `${(t.qty / data.top[0].qty) * 100}%` }} /></div>
                      <p className="mt-0.5 text-body-sm text-on-surface-variant">{rupiah(t.revenue)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="grid h-fit gap-6">
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-headline-sm text-primary-container">Antrean hari ini</h2>
                <Link to="/booking" className="text-label-md text-secondary">Buka booking →</Link>
              </div>
              {data.queue.length === 0 ? <p className="py-6 text-center text-on-surface-variant">Tidak ada booking hari ini.</p> : (
                <ul className="mt-3 grid gap-2">
                  {data.queue.slice(0, 6).map((q) => (
                    <li key={q.id} className="flex items-center gap-3 rounded-xl bg-surface-container-low p-3">
                      <span className="rounded-lg bg-secondary-container px-2 py-1 text-label-lg text-on-secondary-container">{hhmm(q.slot_time)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label-lg">{q.profiles?.full_name || 'Pasien'}</p>
                        <p className="truncate text-body-sm text-on-surface-variant">{q.complaint || 'Keluhan tidak diisi'}</p>
                      </div>
                      <span className="text-label-sm text-on-surface-variant">{APPT[q.status]}</span>
                    </li>
                  ))}
                  {data.queue.length > 6 && <li className="text-center text-body-sm text-on-surface-variant">+{data.queue.length - 6} lainnya</li>}
                </ul>
              )}
            </section>

            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-headline-sm text-primary-container">Stok perlu perhatian</h2>
                <Link to="/produk" className="text-label-md text-secondary">Kelola stok →</Link>
              </div>
              {data.stock.length === 0 ? <p className="py-6 text-center text-on-surface-variant">Semua stok aman.</p> : (
                <ul className="mt-3 grid gap-2">
                  {data.stock.slice(0, 6).map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface-container-low p-3">
                      <div className="min-w-0">
                        <p className="truncate text-label-lg">{s.name}</p>
                        <p className={`text-body-sm ${s.level === 'habis' ? 'text-error' : 'text-on-tertiary-container'}`}>
                          {s.level === 'habis' ? 'Habis' : `Tersisa ${s.stock}`} (min. {s.low_stock_threshold})
                        </p>
                      </div>
                      <Icon name={s.level === 'habis' ? 'block' : 'warning'} className={s.level === 'habis' ? 'text-error' : 'text-on-tertiary-container'} />
                    </li>
                  ))}
                  {data.stock.length > 6 && <li className="text-center text-body-sm text-on-surface-variant">+{data.stock.length - 6} lainnya</li>}
                </ul>
              )}
            </section>
          </div>
        </div>

        <section className="card mt-6 overflow-x-auto p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-headline-sm text-primary-container">Pesanan produk terbaru</h2>
            <Link to="/produk" className="text-label-md text-secondary">Semua pesanan →</Link>
          </div>
          {data.recent.length === 0 ? <p className="py-6 text-center text-on-surface-variant">Belum ada pesanan.</p> : (
            <table className="w-full min-w-[640px] text-left">
              <thead className="text-label-md uppercase text-on-surface-variant">
                <tr><th className="py-2">ID</th><th>Pembeli</th><th>Produk</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.recent.map((o) => (
                  <tr key={o.id} className="border-t border-outline-variant/40">
                    <td className="py-3 font-mono text-label-md">ORD-{o.id.slice(0, 8).toUpperCase()}</td>
                    <td>{o.recipient_name || o.profiles?.full_name || 'Pasien'}</td>
                    <td className="max-w-xs truncate text-on-surface-variant">{o.order_items.map((i) => `${i.qty}× ${i.product_name}`).join(', ')}</td>
                    <td className="text-label-lg">{rupiah(o.total)}</td>
                    <td><span className="rounded-full bg-surface-container px-2 py-0.5 text-label-sm">{ORDER_STATUS[o.status]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </>)}
    </div>
  )
}
