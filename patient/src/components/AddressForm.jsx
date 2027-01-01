import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Icon from './Icon'

const LABELS = ['Rumah', 'Kantor', 'Lainnya']

export default function AddressForm({ address, defaults = {}, onClose, onSaved }) {
  const { session } = useAuth()
  const [f, setF] = useState({
    label: address?.label ?? 'Rumah',
    recipient_name: address?.recipient_name ?? defaults.name ?? '',
    phone: address?.phone ?? defaults.phone ?? '',
    province: address?.province ?? '', city: address?.city ?? '', district: address?.district ?? '',
    postal_code: address?.postal_code ?? '', street: address?.street ?? '', notes: address?.notes ?? '',
    is_default: address?.is_default ?? false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const row = {
      label: f.label, recipient_name: f.recipient_name.trim(), phone: f.phone.trim(),
      province: f.province.trim(), city: f.city.trim(), district: f.district.trim() || null,
      postal_code: f.postal_code.trim() || null, street: f.street.trim(), notes: f.notes.trim() || null, is_default: f.is_default,
    }
    const q = address
      ? supabase.from('addresses').update(row).eq('id', address.id)
      : supabase.from('addresses').insert({ ...row, user_id: session.user.id })
    const { data, error } = await q.select().single()
    setBusy(false)
    if (error) return setError(error.message)
    onSaved(data)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-inverse-surface/50">
      <form onSubmit={submit} className="max-h-[92dvh] w-full max-w-md animate-fade-up overflow-y-auto rounded-t-3xl bg-surface-container-lowest p-5 shadow-pop">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-headline-sm text-primary-container">{address ? 'Ubah alamat' : 'Tambah alamat'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 hover:bg-surface-container" aria-label="Tutup"><Icon name="close" /></button>
        </div>
        <div className="grid gap-3">
          <div>
            <span className="label">Label alamat</span>
            <div className="flex gap-2">
              {LABELS.map((l) => (
                <button type="button" key={l} onClick={() => setF({ ...f, label: l })}
                  className={`rounded-full px-3.5 py-1.5 text-label-md ${f.label === l ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Nama penerima *</label><input className="input" required autoComplete="name" value={f.recipient_name} onChange={set('recipient_name')} /></div>
            <div><label className="label">Nomor HP *</label><input className="input" type="tel" required autoComplete="tel" pattern="[0-9+ \-]{9,16}" title="Nomor HP 9-16 digit" value={f.phone} onChange={set('phone')} /></div>
          </div>

          {/* Urutan alamat: dari wilayah terluas ke terkecil */}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Provinsi *</label><input className="input" required autoComplete="address-level1" value={f.province} onChange={set('province')} placeholder="mis. Jawa Barat" /></div>
            <div><label className="label">Kota / kabupaten *</label><input className="input" required autoComplete="address-level2" value={f.city} onChange={set('city')} placeholder="mis. Bekasi" /></div>
            <div><label className="label">Kecamatan / kelurahan</label><input className="input" value={f.district} onChange={set('district')} /></div>
            <div><label className="label">Kode pos</label><input className="input" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={f.postal_code} onChange={set('postal_code')} /></div>
          </div>
          <div><label className="label">Alamat lengkap *</label><textarea className="input" rows="2" required autoComplete="street-address" value={f.street} onChange={set('street')} placeholder="Nama jalan, nomor rumah, RT/RW" /></div>
          <div><label className="label">Patokan (opsional)</label><input className="input" value={f.notes} onChange={set('notes')} placeholder="mis. pagar hijau, dekat masjid" /></div>
          <label className="flex items-center gap-2 text-label-lg"><input type="checkbox" className="h-4 w-4 accent-secondary" checked={f.is_default} onChange={set('is_default')} /> Jadikan alamat utama</label>
        </div>
        {error && <p className="mt-3 rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
        <button className="btn-primary mt-4 w-full" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan alamat'}</button>
      </form>
    </div>
  )
}
