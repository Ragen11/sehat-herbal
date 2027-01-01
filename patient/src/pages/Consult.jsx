import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import DoctorCard from '../components/DoctorCard'

export const CONSULT_STATUS = {
  pending_payment: ['Menunggu pembayaran', 'bg-tertiary-fixed text-on-tertiary-fixed-variant'],
  waiting: ['Menunggu dokter', 'bg-secondary-container text-on-secondary-container'],
  active: ['Sedang berlangsung', 'bg-primary-fixed text-on-primary-fixed-variant'],
  done: ['Selesai', 'bg-surface-container text-on-surface-variant'],
  cancelled: ['Dibatalkan', 'bg-error-container text-on-error-container'],
}
const OPEN = ['pending_payment', 'waiting', 'active']

export default function Consult() {
  const { session } = useAuth()
  const nav = useNavigate()
  const [c, setC] = useState(null)
  const [mine, setMine] = useState([])
  const [complaint, setComplaint] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('clinic_settings').select('*').eq('id', 1).maybeSingle()
    setC(data)
    if (session) {
      const r = await supabase.from('consultations').select('id, status, complaint, created_at').order('created_at', { ascending: false }).limit(20)
      setMine(r.data ?? [])
    }
  }, [session])
  useEffect(() => { load() }, [load])

  const open = mine.find((x) => OPEN.includes(x.status))

  async function start(e) {
    e.preventDefault()
    if (!session) return nav('/masuk?next=/konsultasi')
    setBusy(true); setError('')
    const { data, error } = await supabase.from('consultations').insert({ patient_id: session.user.id, type: 'chat', complaint: complaint.trim() }).select('id').single()
    setBusy(false)
    if (error) {
      setError(error.code === '23505' ? 'Anda masih punya konsultasi yang belum selesai.' : error.message)
      return load()
    }
    nav(`/konsultasi/${data.id}`)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 px-4 pt-2">
      <div>
        <h1 className="text-headline-md text-primary-container">Konsultasi online</h1>
        <p className="text-on-surface-variant">Bicara langsung dengan {c?.doctor_name || 'dokter herbal'}.</p>
      </div>

      {c ? <div className="animate-fade-up"><DoctorCard clinic={c} size="lg" /></div> : <div className="skeleton h-48" />}

      {open && (
        <Link to={`/konsultasi/${open.id}`} className="card flex items-center gap-3 border-secondary bg-secondary-container/40 p-4">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-container text-on-primary"><Icon name="forum" fill /></span>
          <div className="min-w-0 flex-1">
            <p className="text-label-lg">Lanjutkan konsultasi</p>
            <span className={`rounded-full px-2 py-0.5 text-label-sm ${CONSULT_STATUS[open.status][1]}`}>{CONSULT_STATUS[open.status][0]}</span>
          </div>
          <Icon name="chevron_right" />
        </Link>
      )}

      {!open && (
        <form onSubmit={start} className="card grid gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary-container text-on-secondary-container"><Icon name="forum" /></span>
            <div className="flex-1"><p className="text-label-lg">Konsultasi chat</p><p className="text-body-sm text-on-surface-variant">{c ? `${rupiah(c.fee_chat)} / sesi` : '—'}</p></div>
          </div>
          {c && !c.is_accepting_consultation && <p className="rounded-xl bg-error-container p-3 text-label-md text-on-error-container">Dokter sedang tidak menerima konsultasi online.</p>}
          <div><label className="label">Keluhan utama</label><textarea className="input" rows="3" required minLength={5} value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="Ceritakan keluhan Anda secara singkat" /></div>
          {error && <p className="text-label-md text-error">{error}</p>}
          <button className="btn-primary" disabled={busy || (c && !c.is_accepting_consultation)}>{busy ? 'Memproses…' : session ? 'Mulai konsultasi' : 'Masuk untuk konsultasi'}</button>
        </form>
      )}

      {[['call', 'Panggilan suara', c?.fee_call], ['videocam', 'Video call', c?.fee_video]].map(([icon, label, fee]) => (
        <div key={label} className="card flex items-center gap-3 p-4 opacity-70">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-surface-container text-on-surface-variant"><Icon name={icon} /></span>
          <div className="flex-1"><p className="text-label-lg">{label}</p><p className="text-body-sm text-on-surface-variant">{fee != null ? `${rupiah(fee)} / sesi` : '—'}</p></div>
          <span className="rounded-full bg-surface-container px-2.5 py-1 text-label-sm text-on-surface-variant">Segera hadir</span>
        </div>
      ))}

      {session && mine.filter((x) => !OPEN.includes(x.status)).length > 0 && (
        <section>
          <h2 className="mb-2 text-headline-sm text-primary-container">Riwayat konsultasi</h2>
          <div className="grid gap-2">
            {mine.filter((x) => !OPEN.includes(x.status)).map((x) => (
              <Link key={x.id} to={`/konsultasi/${x.id}`} className="card p-3">
                <div className="flex items-center justify-between">
                  <span className="text-label-lg">{new Date(x.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <span className={`rounded-full px-2 py-0.5 text-label-sm ${CONSULT_STATUS[x.status][1]}`}>{CONSULT_STATUS[x.status][0]}</span>
                </div>
                <p className="mt-1 line-clamp-1 text-body-sm text-on-surface-variant">{x.complaint || 'Tanpa keterangan'}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
