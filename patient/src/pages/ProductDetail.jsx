import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useCart } from '../lib/cart'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import { Empty, Loading, TopBar, Toast } from '../components/ui'
import { ProductThumb } from './Pharmacy'

const Section = ({ title, text }) => text ? (
  <div className="mt-4"><h3 className="text-label-lg text-primary-container">{title}</h3><p className="mt-1 whitespace-pre-line text-body-md text-on-surface-variant">{text}</p></div>
) : null

export default function ProductDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { add } = useCart()
  const [p, setP] = useState(undefined)
  const [qty, setQty] = useState(1)
  const [toast, setToast] = useState('')

  useEffect(() => {
    supabase.from('products').select('*').eq('id', id).eq('is_active', true).maybeSingle().then(({ data }) => setP(data))
  }, [id])

  if (p === undefined) return <><TopBar title="Produk" /><Loading /></>
  if (!p) return <><TopBar title="Produk" /><Empty>Produk tidak ditemukan.</Empty></>

  return (
    <div>
      <TopBar title="Detail produk" />
      <ProductThumb p={p} className="aspect-square w-full" />
      <div className="px-4 pb-6 pt-4">
        <h2 className="text-headline-md">{p.name}</h2>
        <p className="text-headline-sm text-primary-container">{rupiah(p.price)}</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">{[p.package_size, p.stock > 0 ? `Stok ${p.stock}` : 'Stok habis'].filter(Boolean).join(' • ')}</p>
        {(p.bpom_number || p.halal_certificate) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {p.bpom_number && <span className="rounded-full bg-secondary-container px-2.5 py-1 text-label-sm text-on-secondary-container">BPOM {p.bpom_number}</span>}
            {p.halal_certificate && <span className="rounded-full bg-secondary-container px-2.5 py-1 text-label-sm text-on-secondary-container">Halal {p.halal_certificate}</span>}
          </div>
        )}
        <Section title="Deskripsi" text={p.description || p.short_description} />
        <Section title="Komposisi" text={p.ingredients} />
        <Section title="Aturan pakai" text={p.usage_instructions} />
        <p className="mt-4 rounded-xl bg-surface-container-low p-3 text-body-sm text-on-surface-variant">
          Produk herbal bukan pengganti obat. Hamil, menyusui, atau sedang minum obat rutin? Konsultasikan dulu dengan dokter.
        </p>
        {p.stock > 0 && (
          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-outline-variant">
              <button className="px-3 py-2" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Kurangi"><Icon name="remove" /></button>
              <span className="w-8 text-center text-label-lg">{qty}</span>
              <button className="px-3 py-2" onClick={() => setQty(Math.min(p.stock, qty + 1))} aria-label="Tambah"><Icon name="add" /></button>
            </div>
            <button className="btn-primary flex-1" onClick={() => { add(p, qty); setToast('Ditambahkan ke keranjang') }}>Tambah ke keranjang</button>
          </div>
        )}
        <button className="mt-3 w-full text-label-lg text-secondary" onClick={() => nav('/keranjang')}>Lihat keranjang →</button>
      </div>
      <Toast text={toast} clear={() => setToast('')} />
    </div>
  )
}
