import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useCart } from '../lib/cart'
import { formatAddress } from '../lib/address'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import AddressForm from '../components/AddressForm'
import { Loading, TopBar } from '../components/ui'
import { ProductThumb } from './Pharmacy'

export default function Checkout() {
  const nav = useNavigate()
  const { profile } = useAuth()
  const { ready, selected, selectedItems, selectedSubtotal, removeMany } = useCart()
  const done = useRef(false)
  const [shippingFee, setShippingFee] = useState(0)
  const [mode, setMode] = useState('delivery')
  const [addresses, setAddresses] = useState(null)
  const [addrId, setAddrId] = useState('')
  const [sheet, setSheet] = useState(false)
  const [form, setForm] = useState(false)
  const [pickup, setPickup] = useState({ name: '', phone: '' })
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadAddresses = useCallback(async (selectId) => {
    const { data } = await supabase.from('addresses').select('*').order('is_default', { ascending: false }).order('created_at', { ascending: false })
    setAddresses(data ?? [])
    setAddrId((cur) => selectId || (data?.some((a) => a.id === cur) ? cur : data?.[0]?.id ?? ''))
  }, [])

  useEffect(() => {
    loadAddresses()
    supabase.from('clinic_settings').select('flat_shipping_fee').eq('id', 1).maybeSingle().then(({ data }) => data && setShippingFee(data.flat_shipping_fee))
  }, [loadAddresses])
  useEffect(() => { if (profile) setPickup((p) => ({ name: p.name || profile.full_name || '', phone: p.phone || profile.phone || '' })) }, [profile])

  if (done.current) return null
  if (!ready) return <div className="mx-auto flex h-dvh max-w-md flex-col bg-background shadow-xl"><TopBar title="Checkout" /><Loading /></div>
  if (selected.length === 0) return <Navigate to="/keranjang" replace />

  const addr = addresses?.find((a) => a.id === addrId)
  const fee = mode === 'pickup' ? 0 : shippingFee
  const canOrder = mode === 'pickup' ? pickup.name.trim() && pickup.phone.trim() : Boolean(addr)

  async function order() {
    setBusy(true); setError('')
    const { data, error } = await supabase.rpc('create_order', {
      p_items: selectedItems.map((i) => ({ product_id: i.id, qty: i.qty })),
      p_fulfillment: mode,
      p_recipient_name: mode === 'delivery' ? addr.recipient_name : pickup.name.trim(),
      p_recipient_phone: mode === 'delivery' ? addr.phone : pickup.phone.trim(),
      p_shipping_address: mode === 'delivery' ? formatAddress(addr) : null,
      p_notes: notes.trim() || null,
    })
    setBusy(false)
    if (error) return setError(error.message)
    done.current = true
    nav(`/pesanan/${data}`, { replace: true })
    removeMany(selected)
  }

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-background shadow-xl">
      <TopBar title="Checkout" />
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-4">
        <section className="card p-4">
          <h2 className="mb-2 text-label-lg text-primary-container">Pengambilan</h2>
          <div className="grid grid-cols-2 gap-2">
            {[['delivery', 'local_shipping', 'Dikirim'], ['pickup', 'storefront', 'Ambil di klinik']].map(([k, ic, l]) => (
              <button type="button" key={k} onClick={() => setMode(k)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-label-lg transition ${mode === k ? 'bg-secondary-container text-on-secondary-container ring-2 ring-secondary/40' : 'bg-surface-container-low text-on-surface-variant'}`}>
                <Icon name={ic} /> {l}
              </button>
            ))}
          </div>
        </section>

        {mode === 'delivery' ? (
          <section className="card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-label-lg text-primary-container"><Icon name="location_on" className="!text-lg" /> Alamat pengiriman</h2>
              {addresses?.length > 0 && <button className="text-label-md text-secondary" onClick={() => setSheet(true)}>Ganti</button>}
            </div>
            {addresses === null ? <p className="text-on-surface-variant">Memuat…</p> : addr ? (
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-label-sm text-on-secondary-container">{addr.label}</span>
                  <p className="text-label-lg">{addr.recipient_name} <span className="font-normal text-on-surface-variant">• {addr.phone}</span></p>
                </div>
                <p className="mt-1 text-body-md text-on-surface-variant">{formatAddress(addr)}</p>
              </div>
            ) : (
              <div className="grid justify-items-start gap-2">
                <p className="text-body-md text-on-surface-variant">Belum ada alamat tersimpan.</p>
                <button className="btn-primary !py-2" onClick={() => setForm(true)}><Icon name="add_location_alt" /> Tambah alamat</button>
              </div>
            )}
          </section>
        ) : (
          <section className="card grid gap-3 p-4">
            <h2 className="text-label-lg text-primary-container">Data pengambil</h2>
            <div><label className="label">Nama</label><input className="input" value={pickup.name} onChange={(e) => setPickup({ ...pickup, name: e.target.value })} /></div>
            <div><label className="label">Nomor HP</label><input className="input" type="tel" value={pickup.phone} onChange={(e) => setPickup({ ...pickup, phone: e.target.value })} /></div>
            <p className="text-body-sm text-on-surface-variant">Pesanan diambil langsung di klinik setelah dikonfirmasi.</p>
          </section>
        )}

        <section className="card p-4">
          <h2 className="mb-2 text-label-lg text-primary-container">Produk dipesan ({selectedItems.length})</h2>
          <ul className="grid gap-3">
            {selectedItems.map((i) => (
              <li key={i.id} className="flex gap-3">
                <ProductThumb p={i} className="h-14 w-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1"><p className="line-clamp-1 text-label-lg">{i.name}</p><p className="text-body-sm text-on-surface-variant">{i.qty} × {rupiah(i.price)}</p></div>
                <p className="text-label-lg">{rupiah(i.qty * i.price)}</p>
              </li>
            ))}
          </ul>
          <Link to="/keranjang" className="mt-3 block text-label-md text-secondary">← Ubah isi keranjang</Link>
        </section>

        <section className="card p-4">
          <label className="label">Catatan untuk klinik (opsional)</label>
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </section>

        <section className="card grid gap-1 p-4 text-body-md">
          <div className="flex justify-between"><span className="text-on-surface-variant">Subtotal produk</span><span>{rupiah(selectedSubtotal)}</span></div>
          <div className="flex justify-between"><span className="text-on-surface-variant">Ongkir</span><span>{fee ? rupiah(fee) : 'Gratis'}</span></div>
        </section>
        {error && <p className="rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
      </div>

      <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_-8px_rgba(27,67,50,0.18)]">
        <div className="min-w-0"><p className="text-body-sm text-on-surface-variant">Total pembayaran</p><p className="text-headline-sm leading-tight text-primary-container">{rupiah(selectedSubtotal + fee)}</p></div>
        <button className="btn-primary ml-auto shrink-0" disabled={busy || !canOrder} onClick={order}>{busy ? 'Memproses…' : 'Buat pesanan'}</button>
      </div>

      {sheet && addresses && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-inverse-surface/50" onClick={() => setSheet(false)}>
          <div className="max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface-container-lowest p-5 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-3 text-headline-sm text-primary-container">Pilih alamat</h2>
            <div className="grid gap-2">
              {addresses.map((a) => (
                <button key={a.id} onClick={() => { setAddrId(a.id); setSheet(false) }}
                  className={`rounded-xl p-3 text-left ${a.id === addrId ? 'bg-secondary-container/50 ring-2 ring-secondary/40' : 'bg-surface-container-low'}`}>
                  <p className="text-label-lg">{a.label} {a.is_default && <span className="text-label-sm text-secondary">• Utama</span>}</p>
                  <p className="text-body-sm">{a.recipient_name} • {a.phone}</p>
                  <p className="text-body-sm text-on-surface-variant">{formatAddress(a)}</p>
                </button>
              ))}
            </div>
            <button className="btn-ghost mt-3 w-full" onClick={() => { setSheet(false); setForm(true) }}><Icon name="add_location_alt" /> Tambah alamat baru</button>
            <Link to="/alamat" className="mt-3 block text-center text-label-md text-secondary">Kelola alamat</Link>
          </div>
        </div>
      )}
      {form && (
        <AddressForm defaults={{ name: profile?.full_name, phone: profile?.phone }} onClose={() => setForm(false)}
          onSaved={(a) => { setForm(false); loadAddresses(a.id) }} />
      )}
    </div>
  )
}
