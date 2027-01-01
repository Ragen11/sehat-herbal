import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon'

const blank = () => ({ product_id: '', item_name: '', dosage: '', frequency: '', duration_days: '', qty: '', instructions: '' })

export default function PrescriptionForm({ consultationId, onClose, onSent }) {
  const [products, setProducts] = useState([])
  const [items, setItems] = useState([blank()])
  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { supabase.from('products').select('id, name').eq('is_active', true).order('name').then(({ data }) => setProducts(data ?? [])) }, [])

  const upd = (i, patch) => setItems((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const pick = (i, id) => upd(i, { product_id: id, item_name: id ? products.find((p) => p.id === id)?.name ?? '' : items[i].item_name })

  async function submit(e) {
    e.preventDefault()
    const valid = items.filter((i) => i.item_name.trim())
    if (valid.length === 0) return setError('Isi minimal satu item resep.')
    setBusy(true); setError('')
    const { error } = await supabase.rpc('create_prescription', { p_consultation_id: consultationId, p_diagnosis: diagnosis, p_notes: notes, p_items: valid })
    setBusy(false)
    if (error) return setError(error.message)
    onSent()
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-inverse-surface/50 p-4">
      <form onSubmit={submit} className="card my-8 w-full max-w-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-headline-md text-primary-container">Buat Resep</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-surface-container" aria-label="Tutup"><Icon name="close" /></button>
        </div>
        <div className="grid gap-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-xl border border-outline-variant p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="label">Produk apotek (opsional)</label>
                  <select className="input" value={it.product_id} onChange={(e) => pick(i, e.target.value)}>
                    <option value="">— Ramuan / bukan produk toko —</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div><label className="label">Nama item *</label><input className="input" value={it.item_name} onChange={(e) => upd(i, { item_name: e.target.value })} placeholder="mis. Rebusan jahe merah" /></div>
                <div><label className="label">Dosis</label><input className="input" value={it.dosage} onChange={(e) => upd(i, { dosage: e.target.value })} placeholder="mis. 1 kapsul" /></div>
                <div><label className="label">Frekuensi</label><input className="input" value={it.frequency} onChange={(e) => upd(i, { frequency: e.target.value })} placeholder="mis. 2x sehari" /></div>
                <div><label className="label">Lama (hari)</label><input className="input" type="number" min="1" value={it.duration_days} onChange={(e) => upd(i, { duration_days: e.target.value })} /></div>
                <div><label className="label">Jumlah beli</label><input className="input" type="number" min="1" value={it.qty} onChange={(e) => upd(i, { qty: e.target.value })} /></div>
              </div>
              <div className="mt-2"><label className="label">Aturan / cara pakai</label><input className="input" value={it.instructions} onChange={(e) => upd(i, { instructions: e.target.value })} /></div>
              {items.length > 1 && <button type="button" className="mt-2 text-label-md text-error" onClick={() => setItems((l) => l.filter((_, k) => k !== i))}>Hapus item</button>}
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={() => setItems((l) => [...l, blank()])}><Icon name="add" /> Tambah item</button>
          <div><label className="label">Catatan diagnosis</label><input className="input" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} /></div>
          <div><label className="label">Anjuran umum</label><textarea className="input" rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Pola makan, istirahat, kapan kontrol ulang" /></div>
        </div>
        {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim resep ke pasien'}</button>
        </div>
      </form>
    </div>
  )
}
