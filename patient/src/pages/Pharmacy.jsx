import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, productImageUrl } from '../lib/supabase'
import { useCart } from '../lib/cart'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import ActiveOrders from '../components/ActiveOrders'
import { Empty, Loading, Toast } from '../components/ui'

export function ProductThumb({ p, className = '' }) {
  return (
    <div className={`grid place-items-center overflow-hidden bg-surface-container ${className}`}>
      {p.image_path ? <img src={productImageUrl(p.image_path)} alt={p.name} className="h-full w-full object-cover" /> : <Icon name="eco" className="!text-4xl text-outline" />}
    </div>
  )
}

export default function Pharmacy() {
  const { add } = useCart()
  const [products, setProducts] = useState([])
  const [cats, setCats] = useState([])
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('id, name, price, stock, image_path, package_size, category_id, short_description').eq('is_active', true).order('name'),
      supabase.from('product_categories').select('id, name').order('sort_order'),
    ]).then(([p, c]) => { setProducts(p.data ?? []); setCats(c.data ?? []); setLoading(false) })
  }, [])

  const shown = useMemo(() => products.filter((p) =>
    (!cat || p.category_id === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase()))), [products, cat, q])

  return (
    <div className="px-4 pt-2">
      <h1 className="text-headline-md text-primary-container">Apotek Herbal</h1>
      <p className="text-on-surface-variant">Produk herbal pilihan dokter.</p>
      <ActiveOrders />
      <div className="relative mt-3">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
        <input className="input !pl-10" placeholder="Cari produk" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ id: '', name: 'Semua' }, ...cats].map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-label-md ${cat === c.id ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>{c.name}</button>
        ))}
      </div>

      {loading ? <Loading /> : shown.length === 0 ? <Empty icon="local_pharmacy">Produk tidak ditemukan.</Empty> : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {shown.map((p, idx) => (
            <div key={p.id} style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }} className="card animate-fade-up flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-pop">
              <Link to={`/apotek/${p.id}`}>
                <div className="relative"><ProductThumb p={p} className={`aspect-square ${p.stock === 0 ? 'opacity-50 grayscale' : ''}`} />{p.stock > 0 && p.stock <= 5 && <span className="absolute left-2 top-2 rounded-full bg-tertiary-fixed px-2 py-0.5 text-label-sm text-on-tertiary-fixed-variant shadow-card">Sisa {p.stock}</span>}</div>
                <div className="p-3 pb-1">
                  <p className="line-clamp-2 text-label-lg">{p.name}</p>
                  {p.package_size && <p className="text-body-sm text-on-surface-variant">{p.package_size}</p>}
                  <p className="mt-1 text-label-lg text-primary-container">{rupiah(p.price)}</p>
                </div>
              </Link>
              <div className="mt-auto p-3 pt-1">
                {p.stock === 0 ? <p className="py-2 text-center text-label-md text-error">Stok habis</p> : (
                  <button className="btn-primary w-full !py-2" onClick={() => { add(p); setToast('Ditambahkan ke keranjang') }}><Icon name="add_shopping_cart" /> Tambah</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <Toast text={toast} clear={() => setToast('')} />
    </div>
  )
}
