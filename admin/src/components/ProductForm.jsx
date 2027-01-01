import { useState } from 'react'
import { supabase, productImageUrl } from '../lib/supabase'
import Icon from './Icon'
import PhotoPicker from './PhotoPicker'

const MAX_MB = 3
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export default function ProductForm({ product, categories, onClose, onSaved }) {
  const isNew = !product
  const [f, setF] = useState({
    name: product?.name ?? '',
    category_id: product?.category_id ?? '',
    short_description: product?.short_description ?? '',
    ingredients: product?.ingredients ?? '',
    usage_instructions: product?.usage_instructions ?? '',
    package_size: product?.package_size ?? '',
    bpom_number: product?.bpom_number ?? '',
    halal_certificate: product?.halal_certificate ?? '',
    price: product?.price ?? '',
    cost_price: product?.product_costs?.cost_price ?? '',
    stock: product?.stock ?? 0,
    low_stock_threshold: product?.low_stock_threshold ?? 10,
    is_active: product?.is_active ?? true,
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(product?.image_path ? productImageUrl(product.image_path) : null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const onPhoto = ({ file, url }) => { setError(''); setFile(file); setPreview(url) }

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const id = product?.id ?? crypto.randomUUID()
      let image_path = product?.image_path ?? null
      if (file) {
        const path = `products/${id}-${Date.now()}.${EXT[file.type]}`
        const up = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type })
        if (up.error) throw up.error
        if (image_path) await supabase.storage.from('product-images').remove([image_path])
        image_path = path
      }
      const row = {
        id,
        name: f.name.trim(),
        category_id: f.category_id || null,
        short_description: f.short_description || null,
        ingredients: f.ingredients || null,
        usage_instructions: f.usage_instructions || null,
        package_size: f.package_size || null,
        bpom_number: f.bpom_number || null,
        halal_certificate: f.halal_certificate || null,
        price: Number(f.price),
        stock: Number(f.stock),
        low_stock_threshold: Number(f.low_stock_threshold),
        is_active: f.is_active,
        image_path,
      }
      const { error: pe } = await supabase.from('products').upsert(row)
      if (pe) throw pe
      const { error: ce } = await supabase.from('product_costs').upsert({ product_id: id, cost_price: Number(f.cost_price || 0) })
      if (ce) throw ce
      onSaved(isNew ? 'Produk ditambahkan' : 'Perubahan disimpan')
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan')
    } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-inverse-surface/50 p-4">
      <form onSubmit={submit} className="card my-8 w-full max-w-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-headline-md text-primary-container">{isNew ? 'Tambah Produk' : 'Edit Produk'}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-surface-container" aria-label="Tutup"><Icon name="close" /></button>
        </div>

        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div>
            <span className="label">Foto produk</span>
            <PhotoPicker preview={preview} shape="square" emptyText="Unggah foto" onChange={onPhoto} onError={setError} />
            <p className="mt-1 text-body-sm text-on-surface-variant">Geser dan perbesar foto sebelum disimpan</p>
          </div>
          <div className="grid gap-4">
            <div><label className="label">Nama produk *</label><input className="input" required value={f.name} onChange={set('name')} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Kategori</label>
                <select className="input" value={f.category_id} onChange={set('category_id')}>
                  <option value="">Tanpa kategori</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></div>
              <div><label className="label">Kemasan</label><input className="input" placeholder="mis. 60 kapsul" value={f.package_size} onChange={set('package_size')} /></div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label">No. registrasi BPOM</label><input className="input font-mono" value={f.bpom_number} onChange={set('bpom_number')} /></div>
          <div><label className="label">Sertifikat halal</label><input className="input" value={f.halal_certificate} onChange={set('halal_certificate')} /></div>
          <div><label className="label">Harga jual (Rp) *</label><input className="input" type="number" min="0" step="500" required value={f.price} onChange={set('price')} /></div>
          <div><label className="label">HPP / harga pokok (Rp)</label><input className="input" type="number" min="0" step="500" value={f.cost_price} onChange={set('cost_price')} /></div>
          <div><label className="label">Stok *</label><input className="input" type="number" min="0" required value={f.stock} onChange={set('stock')} /></div>
          <div><label className="label">Batas stok menipis</label><input className="input" type="number" min="0" value={f.low_stock_threshold} onChange={set('low_stock_threshold')} /></div>
        </div>

        <div className="mt-4 grid gap-4">
          <div><label className="label">Deskripsi singkat</label><input className="input" value={f.short_description} onChange={set('short_description')} /></div>
          <div><label className="label">Komposisi</label><textarea className="input" rows="2" value={f.ingredients} onChange={set('ingredients')} /></div>
          <div><label className="label">Aturan pakai</label><textarea className="input" rows="2" value={f.usage_instructions} onChange={set('usage_instructions')} /></div>
          <label className="flex items-center gap-2 text-label-lg"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} className="h-4 w-4 accent-secondary" /> Tampilkan di aplikasi pasien</label>
        </div>

        {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    </div>
  )
}
