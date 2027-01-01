import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { addDays, fromISODate, hhmm, longDate, toISODate } from '../lib/format'
import Icon from '../components/Icon'
import { Loading, Toast } from '../components/ui'

const STATUS = {
  pending: ['Menunggu konfirmasi', 'bg-tertiary-fixed text-on-tertiary-fixed-variant'],
  confirmed: ['Terkonfirmasi', 'bg-secondary-container text-on-secondary-container'],
  done: ['Selesai', 'bg-surface-container text-on-surface-variant'],
  cancelled: ['Dibatalkan', 'bg-error-container text-on-error-container'],
  no_show: ['Tidak hadir', 'bg-error-container text-on-error-container'],
}

export default function Booking() {
  const { session } = useAuth()
  const nav = useNavigate()
  const today = toISODate(new Date())
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today, i)), [today])
  const [date, setDate] = useState(today)
  const [slots, setSlots] = useState(null)
  const [slot, setSlot] = useState('')
  const [complaint, setComplaint] = useState('')
  const [busy, setBusy] = useState(false)
  const [mine, setMine] = useState([])
  const [toast, setToast] = useState('')

  const loadSlots = useCallback(async () => {
    setSlots(null); setSlot('')
    const { data } = await supabase.rpc('available_slots', { p_date: date })
    setSlots(data ?? [])
  }, [date])
  const loadMine = useCallback(async () => {
    if (!session) return setMine([])
    const { data } = await supabase.from('appointments').select('id, scheduled_date, slot_time, status, complaint')
      .order('scheduled_date', { ascending: false }).order('slot_time', { ascending: false }).limit(20)
    setMine(data ?? [])
  }, [session])

  useEffect(() => { loadSlots() }, [loadSlots])
  useEffect(() => { loadMine() }, [loadMine])

  async function submit() {
    if (!session) return nav('/masuk?next=/booking')
    setBusy(true)
    const { error } = await supabase.from('appointments').insert({ patient_id: session.user.id, scheduled_date: date, slot_time: slot, complaint: complaint || null })
    setBusy(false)
    if (error) {
      setToast(error.code === '23505' || error.message.includes('Slot') ? 'Slot baru saja diambil, pilih jam lain.' : 'Gagal: ' + error.message)
      return loadSlots()
    }
    setToast('Booking terkirim, menunggu konfirmasi klinik'); setComplaint(''); loadSlots(); loadMine()
  }

  async function cancel(a) {
    if (!window.confirm('Batalkan booking ini?')) return
    const { error } = await supabase.from('appointments').update({ status: 'cancelled' }).eq('id', a.id)
    if (error) return setToast('Gagal: ' + error.message)
    setToast('Booking dibatalkan'); loadMine(); loadSlots()
  }

  const free = (slots ?? []).filter((s) => s.is_available)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-4 pt-2">
      <div>
        <h1 className="text-headline-md text-primary-container">Booking konsultasi offline</h1>
        <p className="text-on-surface-variant">Pilih tanggal dan jam kunjungan ke klinik.</p>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {days.map((d) => {
          const dt = fromISODate(d)
          return (
            <button key={d} onClick={() => setDate(d)}
              className={`flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 ${date === d ? 'border-primary-container bg-primary-container text-on-primary' : 'border-outline-variant bg-surface-container-lowest'}`}>
              <span className="text-label-sm">{dt.toLocaleDateString('id-ID', { weekday: 'short' })}</span>
              <span className="text-headline-sm">{dt.getDate()}</span>
              <span className="text-label-sm">{dt.toLocaleDateString('id-ID', { month: 'short' })}</span>
            </button>
          )
        })}
      </div>

      <section className="card p-4">
        <h2 className="text-label-lg text-primary-container">{longDate(date)}</h2>
        {slots === null ? <Loading /> : slots.length === 0 ? (
          <p className="py-6 text-center text-on-surface-variant">Tidak ada jadwal praktik pada tanggal ini (libur, atau jam praktik sudah lewat).</p>
        ) : (
          <>
            <p className="mb-2 text-body-sm text-on-surface-variant">{free.length} slot tersedia</p>
            <div className="grid grid-cols-4 gap-2">
              {slots.map((s) => (
                <button key={s.slot_time} disabled={!s.is_available} onClick={() => setSlot(s.slot_time)}
                  className={`rounded-lg border py-2 text-label-lg ${slot === s.slot_time ? 'border-secondary bg-secondary-container text-on-secondary-container' : s.is_available ? 'border-outline-variant' : 'border-transparent bg-surface-container text-outline line-through'}`}>
                  {hhmm(s.slot_time)}
                </button>
              ))}
            </div>
          </>
        )}
        {slot && (
          <div className="mt-4 grid gap-3">
            <div><label className="label">Keluhan (opsional)</label><textarea className="input" rows="3" value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="Ceritakan singkat keluhan Anda" /></div>
            <button className="btn-primary" onClick={submit} disabled={busy}>{busy ? 'Mengirim…' : session ? `Booking jam ${hhmm(slot)}` : 'Masuk untuk booking'}</button>
          </div>
        )}
      </section>

      {session && mine.length > 0 && (
        <section>
          <h2 className="mb-2 text-headline-sm text-primary-container">Booking saya</h2>
          <div className="grid gap-2">
            {mine.map((a) => (
              <div key={a.id} className="card flex items-center gap-3 p-3">
                <div className="grid w-14 shrink-0 place-items-center rounded-lg bg-secondary-container/60 py-1.5 text-on-secondary-container">
                  <span className="text-label-sm">{fromISODate(a.scheduled_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                  <span className="text-label-lg">{hhmm(a.slot_time)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <span className={`rounded-full px-2 py-0.5 text-label-sm ${STATUS[a.status][1]}`}>{STATUS[a.status][0]}</span>
                  <p className="mt-1 truncate text-body-sm text-on-surface-variant">{a.complaint || 'Tanpa keterangan keluhan'}</p>
                </div>
                {['pending', 'confirmed'].includes(a.status) && a.scheduled_date >= today && (
                  <button className="rounded-lg p-2 text-error hover:bg-error-container" onClick={() => cancel(a)} aria-label="Batalkan"><Icon name="event_busy" /></button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      <Toast text={toast} clear={() => setToast('')} />
    </div>
  )
}
