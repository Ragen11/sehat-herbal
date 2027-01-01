import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, productImageUrl } from '../lib/supabase'
import { rupiah, num } from '../lib/format'
import Icon from '../components/Icon'
import ProductForm from '../components/ProductForm'
import OrdersTab from '../components/OrdersTab'
import StatCard from '../components/StatCard'

const cost = (p) => p.product_costs?.cost_price ?? 0
const level = (p) => (p.stock === 0 ? 'out' : p.stock <= p.low_stock_threshold ? 'low' : 'ok')

function Badge({ p }) {
  const l = level(p)
  const map = {
    out: ['Habis', 'bg-error-container text-on-error-container', 'block'],
    low: ['Menipis', 'bg-tertiary-fixed text-on-tertiary-fixed-variant', 'warning'],
    ok: ['Aman', 'bg-secondary-container text-on-secondary-container', 'check_circle'],
  }[l]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-label-sm ${map[1]}`}>
      <Icon name={map[2]} className="!text-sm" /> {map[0]}
    </span>
  )
}

function Catalog() {
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('all')
  const [editing, setEditing] = useState(null) // null | 'new' | product
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from('products').select('*, product_costs(cost_price)').order('created_at', { ascending: false }),
      supabase.from('product_categories').select('id, name').order('sort_order'),
    ])
    if (p.error) setError(p.error.message)
    else { setItems(p.data); setError('') }
    if (c.data) setCategories(c.data)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) } }, [toast])

  const stats = useMemo(() => {
    const active = items.filter((p) => p.is_active)
    const value = active.reduce((s, p) => s + p.stock * cost(p), 0)
    const sell = active.reduce((s, p) => s + p.stock * p.price, 0)
    return {
      active: active.length,
      low: active.filter((p) => level(p) === 'low').length,
      out: active.filter((p) => level(p) === 'out').length,
      value,
      margin: sell ? Math.round(((sell - value) / sell) * 1000) / 10 : 0,
      halalPct: active.length ? Math.round((active.filter((p) => p.halal_certificate).length / active.length) * 100) : 0,
    }
  }, [items])

  const shown = useMemo(() => items.filter((p) => {
    if (q && !`${p.name} ${p.bpom_number ?? ''}`.toLowerCase().includes(q.toLowerCase())) return false
    if (cat && p.category_id !== cat) return false
    if (status === 'low') return level(p) === 'low'
    if (status === 'out') return level(p) === 'out'
    return true
  }), [items, q, cat, status])

  async function changeStock(p, delta) {
    const next = Math.max(0, p.stock + delta)
    if (next === p.stock) return
    setItems((list) => list.map((x) => (x.id === p.id ? { ...x, stock: next } : x)))
    const { error } = await supabase.from('products').update({ stock: next }).eq('id', p.id)
    if (error) { setToast('Gagal mengubah stok: ' + error.message); load() }
  }

  async function toggleActive(p) {
    setItems((list) => list.map((x) => (x.id === p.id ? { ...x, is_active: !p.is_active } : x)))
    const { error } = await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id)
    if (error) { setToast('Gagal: ' + error.message); load() }
  }

  async function remove(p) {
    if (!window.confirm(`Hapus "${p.name}"? Riwayat pesanan lama tetap tersimpan.`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) return setToast('Gagal menghapus: ' + error.message)
    if (p.image_path) await supabase.storage.from('product-images').remove([p.image_path])
    setToast('Produk dihapus'); load()
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-label-sm uppercase text-secondary">Apotek botani</p>
          <h1 className="text-headline-lg text-primary-container">Manajemen Produk & Stok</h1>
          <p className="text-on-surface-variant">Kelola katalog, harga, dan ketersediaan produk herbal.</p>
        </div>
        <button className="btn-primary" onClick={() => setEditing('new')}>
          <Icon name="add" /> Tambah Produk
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Produk Aktif" icon="check_circle" value={num(stats.active)} unit="Item" hint={`${stats.halalPct}% bersertifikat halal`} hintIcon="verified" />
        <StatCard label="Stok Menipis" icon="warning" tone="amber" value={num(stats.low)} unit="Produk" hint="Di bawah batas minimum" hintIcon="trending_down" hintTone="text-on-tertiary-container" />
        <StatCard label="Stok Habis" icon="block" tone="red" value={num(stats.out)} unit="Produk" hint={stats.out ? 'Perlu restock segera' : 'Semua tersedia'} hintIcon={stats.out ? 'shopping_cart' : 'check_circle'} hintTone={stats.out ? 'text-error' : 'text-secondary'} />
        <StatCard label="Nilai Persediaan (HPP)" icon="account_balance_wallet" tone="blue" value={rupiah(stats.value)} hint={`Estimasi margin ${stats.margin}%`} hintIcon="trending_up" />
      </div>

      <div className="card mt-6 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-52 flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
          <input className="input !pl-10" placeholder="Cari nama atau no. BPOM" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Semua kategori</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex gap-1">
          {[['all', 'Semua'], ['low', 'Menipis'], ['out', 'Habis']].map(([k, l]) => (
            <button key={k} onClick={() => setStatus(k)}
              className={`rounded-full px-3 py-1.5 text-label-md ${status === k ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>{l}</button>
          ))}
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] text-left">
          <thead className="border-b border-outline-variant/60 bg-surface-container-low text-label-md uppercase text-on-surface-variant">
            <tr>
              <th className="p-3">Produk</th><th className="p-3">BPOM / Halal</th>
              <th className="p-3">Harga</th><th className="p-3">Stok</th>
              <th className="p-3">Aktif</th><th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="6" className="p-10 text-center text-on-surface-variant">Memuat…</td></tr>}
            {!loading && shown.length === 0 && (
              <tr><td colSpan="6" className="p-10 text-center text-on-surface-variant">
                {items.length ? 'Tidak ada produk yang cocok.' : 'Belum ada produk. Klik "Tambah Produk" untuk memulai.'}
              </td></tr>
            )}
            {shown.map((p) => (
              <tr key={p.id} className={`border-b border-outline-variant/40 ${p.is_active ? '' : 'opacity-60'}`}>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-container">
                      {p.image_path ? <img src={productImageUrl(p.image_path)} alt="" className="h-full w-full object-cover" /> : <Icon name="eco" className="text-outline" />}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-label-lg">{p.name}</p>
                      <p className="truncate text-body-sm text-on-surface-variant">
                        {categories.find((c) => c.id === p.category_id)?.name ?? 'Tanpa kategori'}{p.package_size ? ` • ${p.package_size}` : ''}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-body-sm">
                  <p className="font-mono">{p.bpom_number || '-'}</p>
                  <p className="text-on-surface-variant">{p.halal_certificate || 'Belum ada halal'}</p>
                </td>
                <td className="p-3">
                  <p className="text-label-lg">{rupiah(p.price)}</p>
                  <p className="text-body-sm text-on-surface-variant">HPP {rupiah(cost(p))}</p>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-outline-variant">
                      <button className="px-2 py-1 hover:bg-surface-container" onClick={() => changeStock(p, -1)} aria-label="Kurangi stok"><Icon name="remove" /></button>
                      <span className="w-10 text-center text-label-lg">{p.stock}</span>
                      <button className="px-2 py-1 hover:bg-surface-container" onClick={() => changeStock(p, 1)} aria-label="Tambah stok"><Icon name="add" /></button>
                    </div>
                    <Badge p={p} />
                  </div>
                </td>
                <td className="p-3">
                  <button role="switch" aria-checked={p.is_active} onClick={() => toggleActive(p)}
                    className={`relative h-6 w-11 rounded-full transition ${p.is_active ? 'bg-secondary' : 'bg-outline-variant'}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${p.is_active ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-1">
                    <button className="rounded-lg p-2 hover:bg-surface-container" onClick={() => setEditing(p)} aria-label="Edit"><Icon name="edit" /></button>
                    <button className="rounded-lg p-2 text-error hover:bg-error-container" onClick={() => remove(p)} aria-label="Hapus"><Icon name="delete" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={(msg) => { setEditing(null); setToast(msg); load() }}
        />
      )}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div>}
    </div>
  )
}

export default function Products() {
  const [tab, setTab] = useState('catalog')
  const [pending, setPending] = useState(0)

  useEffect(() => {
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'paid')
      .then(({ count }) => setPending(count ?? 0))
  }, [tab])

  return (
    <div>
      <div className="mb-6 inline-flex gap-1 rounded-xl bg-surface-container p-1">
        {[['catalog', 'Katalog Produk & Stok', 'inventory_2'], ['orders', 'Pesanan Masuk', 'shopping_bag']].map(([k, l, i]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-label-lg ${tab === k ? 'bg-surface-container-lowest text-primary-container shadow-sm' : 'text-on-surface-variant'}`}>
            <Icon name={i} className="!text-lg" /> {l}
            {k === 'orders' && pending > 0 && <span className="rounded-full bg-error px-1.5 text-label-sm text-on-error">{pending}</span>}
          </button>
        ))}
      </div>
      {tab === 'catalog' ? <Catalog /> : <OrdersTab />}
    </div>
  )
}
