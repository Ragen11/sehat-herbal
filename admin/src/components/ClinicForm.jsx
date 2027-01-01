import { useEffect, useState } from 'react'
import { supabase, coverUrl } from '../lib/supabase'
import { rupiah } from '../lib/format'
import Icon from './Icon'
import PhotoPicker from './PhotoPicker'

const MAX_MB = 3
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const EMPTY = {
  doctor_name: '', sip_number: '', specialization: '', bio: '', doctor_photo_path: null,
  clinic_name: 'SehatHerbal', clinic_address: '', whatsapp: '',
  fee_chat: 45000, fee_call: 65000, fee_video: 85000, flat_shipping_fee: 15000, is_accepting_consultation: true,
}

function Section({ title, hint, children }) {
  return (
    <section className="card p-5">
      <h2 className="text-headline-sm text-primary-container">{title}</h2>
      {hint && <p className="mb-4 text-body-sm text-on-surface-variant">{hint}</p>}
      <div className={`grid gap-4 ${hint ? '' : 'mt-4'}`}>{children}</div>
    </section>
  )
}

export default function ClinicForm() {
  const [f, setF] = useState(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  useEffect(() => {
    supabase.from('clinic_settings').select('*').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (error) return setMsg({ type: 'error', text: error.message })
      const row = { ...EMPTY, ...(data ?? {}) }
      setF(row); setPreview(row.doctor_photo_path ? coverUrl(row.doctor_photo_path) : null)
    })
  }, [])

  useEffect(() => { if (msg.type === 'ok') { const t = setTimeout(() => setMsg({ type: '', text: '' }), 3000); return () => clearTimeout(t) } }, [msg])

  if (!f) return <p className="card mt-6 p-10 text-center text-on-surface-variant">{msg.text || 'Memuat…'}</p>

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const num = (k) => (e) => setF({ ...f, [k]: e.target.value === '' ? '' : Number(e.target.value) })

  const onPhoto = ({ file, url }) => { setMsg({ type: '', text: '' }); setFile(file); setPreview(url) }
  const onPhotoError = (text) => setMsg(text ? { type: 'error', text } : { type: '', text: '' })

  async function toggleAccepting() {
    const next = !f.is_accepting_consultation
    setF({ ...f, is_accepting_consultation: next })
    const { error } = await supabase.from('clinic_settings').upsert({ id: 1, is_accepting_consultation: next })
    if (error) { setF({ ...f, is_accepting_consultation: !next }); setMsg({ type: 'error', text: error.message }) }
    else setMsg({ type: 'ok', text: next ? 'Konsultasi online dibuka' : 'Konsultasi online ditutup' })
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true); setMsg({ type: '', text: '' })
    try {
      let photo = f.doctor_photo_path
      if (file) {
        const path = `doctor/photo-${Date.now()}.${EXT[file.type]}`
        const up = await supabase.storage.from('article-covers').upload(path, file, { contentType: file.type })
        if (up.error) throw up.error
        if (photo) await supabase.storage.from('article-covers').remove([photo])
        photo = path
      }
      const row = {
        id: 1,
        doctor_name: f.doctor_name.trim() || 'Dokter Herbal',
        sip_number: f.sip_number || null, specialization: f.specialization || null, bio: f.bio || null,
        doctor_photo_path: photo,
        clinic_name: f.clinic_name.trim() || 'SehatHerbal',
        clinic_address: f.clinic_address || null, whatsapp: f.whatsapp.replace(/[^\d+]/g, '') || null,
        fee_chat: Number(f.fee_chat) || 0, fee_call: Number(f.fee_call) || 0, fee_video: Number(f.fee_video) || 0,
        flat_shipping_fee: Number(f.flat_shipping_fee) || 0,
      }
      const { error } = await supabase.from('clinic_settings').upsert(row)
      if (error) throw error
      setF({ ...f, ...row }); setFile(null)
      setMsg({ type: 'ok', text: 'Pengaturan disimpan' })
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Terjadi kesalahan' })
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={save} className="mt-6 grid gap-6">
      <div className="card flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-headline-sm text-primary-container">Status penerimaan konsultasi online</p>
          <p className="text-body-sm text-on-surface-variant">{f.is_accepting_consultation ? 'Pasien dapat memulai konsultasi baru.' : 'Ditutup: pasien tidak bisa memulai konsultasi baru.'}</p>
        </div>
        <button type="button" role="switch" aria-checked={f.is_accepting_consultation} onClick={toggleAccepting}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${f.is_accepting_consultation ? 'bg-secondary' : 'bg-outline-variant'}`}>
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${f.is_accepting_consultation ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>

      <Section title="Profil dokter" hint="Tampil di beranda aplikasi pasien.">
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <div>
            <span className="label">Foto</span>
            <PhotoPicker preview={preview} shape="circle" icon="add_a_photo" emptyText="Unggah" onChange={onPhoto} onError={onPhotoError} />
          </div>
          <div className="grid content-start gap-4">
            <div><label className="label">Nama dokter (beserta gelar)</label><input className="input" required value={f.doctor_name} onChange={set('doctor_name')} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Spesialisasi</label><input className="input" value={f.specialization} onChange={set('specialization')} placeholder="mis. Herbal Medik & Akupunktur" /></div>
              <div><label className="label">Nomor SIP</label><input className="input" value={f.sip_number} onChange={set('sip_number')} /></div>
            </div>
          </div>
        </div>
        <div><label className="label">Tentang dokter</label><textarea className="input" rows="3" value={f.bio} onChange={set('bio')} /></div>
      </Section>

      <Section title="Klinik & kontak">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Nama klinik</label><input className="input" value={f.clinic_name} onChange={set('clinic_name')} /></div>
          <div><label className="label">WhatsApp klinik</label><input className="input" type="tel" value={f.whatsapp} onChange={set('whatsapp')} placeholder="08xxxxxxxxxx" /></div>
        </div>
        <div><label className="label">Alamat klinik</label><textarea className="input" rows="2" value={f.clinic_address} onChange={set('clinic_address')} /></div>
        <p className="text-body-sm text-on-surface-variant">Nomor WhatsApp dipakai pasien untuk konfirmasi pembayaran sementara pembayaran online belum aktif.</p>
      </Section>

      <Section title="Biaya konsultasi & pengiriman" hint="Biaya diambil dari sini setiap kali pasien memulai konsultasi baru. Konsultasi yang sudah dibuat tidak berubah.">
        <div className="grid gap-4 sm:grid-cols-3">
          {[['fee_chat', 'Chat'], ['fee_call', 'Panggilan suara'], ['fee_video', 'Video call']].map(([k, l]) => (
            <div key={k}><label className="label">{l} (Rp / sesi)</label><input className="input" type="number" min="0" step="1000" value={f[k]} onChange={num(k)} />
              <p className="mt-1 text-body-sm text-on-surface-variant">{rupiah(f[k])}</p></div>
          ))}
        </div>
        <div className="sm:max-w-xs"><label className="label">Ongkir tetap (Rp)</label><input className="input" type="number" min="0" step="1000" value={f.flat_shipping_fee} onChange={num('flat_shipping_fee')} />
          <p className="mt-1 text-body-sm text-on-surface-variant">{rupiah(f.flat_shipping_fee)} per pesanan. Ambil di klinik gratis.</p></div>
      </Section>

      <div className="sticky bottom-4 flex items-center justify-end gap-3">
        {msg.text && <p className={`rounded-xl px-3 py-2 text-label-md shadow-card ${msg.type === 'ok' ? 'bg-secondary-container text-on-secondary-container' : 'bg-error-container text-on-error-container'}`}>{msg.text}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan perubahan'}</button>
      </div>
    </form>
  )
}
