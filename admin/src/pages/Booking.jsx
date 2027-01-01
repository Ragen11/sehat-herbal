import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { addDays, hhmm, longDate, toISODate, waNumber } from '../lib/format'
import Icon from '../components/Icon'
import ScheduleSettings from '../components/ScheduleSettings'
import StatCard from '../components/StatCard'

const STATUS = {
  pending: ['Menunggu konfirmasi', 'bg-tertiary-fixed text-on-tertiary-fixed-variant'],
  confirmed: ['Terkonfirmasi', 'bg-secondary-container text-on-secondary-container'],
  done: ['Selesai', 'bg-surface-container text-on-surface-variant'],
  cancelled: ['Dibatalkan', 'bg-error-container text-on-error-container'],
  no_show: ['Tidak hadir', 'bg-error-container text-on-error-container'],
}
const ACTIVE = ['pending', 'confirmed', 'done']
const FILTERS = [['all', 'Semua'], ['pending', 'Menunggu'], ['confirmed', 'Terkonfirmasi'], ['done', 'Selesai'], ['closed', 'Batal / tidak hadir']]

export default function Booking() {
  const [tab, setTab] = useState('queue')
  const [date, setDate] = useState(toISODate(new Date()))
  const [rows, setRows] = useState([])
  const [freeSlots, setFreeSlots] = useState(null)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [noteOpen, setNoteOpen] = useState(null)
  const [noteText, setNoteText] = useState('')

  const load = useCallback(async () => {
    const [a, s] = await Promise.all([
      supabase.from('appointments')
        .select('id, slot_time, status, complaint, admin_notes, profiles(full_name, phone)')
        .eq('scheduled_date', date).order('slot_time'),
      supabase.rpc('available_slots', { p_date: date }),
    ])
    if (a.error) setError(a.error.message)
    else { setRows(a.data); setError('') }
    setFreeSlots(s.error ? null : s.data.filter((x) => x.is_available).length)
    setLoading(false)
  }, [date])

  useEffect(() => { setLoading(true); load() }, [load])
  useEffect(() => {
    const ch = supabase.channel('admin-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) } }, [toast])

  // Nomor antrean hanya untuk booking aktif, urut jam
  const numbered = useMemo(() => {
    let n = 0
    return rows.map((r) => ({ ...r, queue: ACTIVE.includes(r.status) ? `A-${String(++n).padStart(2, '0')}` : null }))
  }, [rows])

  const shown = numbered.filter((r) =>
    filter === 'all' ? true : filter === 'closed' ? ['cancelled', 'no_show'].includes(r.status) : r.status === filter)

  const count = (s) => rows.filter((r) => r.status === s).length
  const total = rows.filter((r) => ACTIVE.includes(r.status)).length

  async function setStatus(r, status, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return
    const { error } = await supabase.from('appointments').update({ status }).eq('id', r.id)
    if (error) return setToast('Gagal: ' + error.message)
    setToast('Status diperbarui'); load()
  }

  async function saveNote(r) {
    const { error } = await supabase.from('appointments').update({ admin_notes: noteText || null }).eq('id', r.id)
    if (error) return setToast('Gagal menyimpan catatan: ' + error.message)
    setNoteOpen(null); setToast('Catatan disimpan'); load()
  }

  const wa = (r) => {
    const num = waNumber(r.profiles?.phone)
    if (!num) return null
    const msg = `Halo ${r.profiles?.full_name || ''}, pengingat janji temu konsultasi di klinik pada ${longDate(date)} pukul ${hhmm(r.slot_time)} WIB. Terima kasih.`
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-label-sm uppercase text-secondary">Konsultasi tatap muka</p>
          <h1 className="text-headline-lg text-primary-container">Booking Offline</h1>
        </div>
        <div className="flex gap-1 rounded-xl bg-surface-container p-1">
          {[['queue', 'Antrean Harian', 'list_alt'], ['schedule', 'Jadwal Praktik', 'schedule']].map(([k, l, i]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-label-lg ${tab === k ? 'bg-surface-container-lowest text-primary-container shadow-sm' : 'text-on-surface-variant'}`}>
              <Icon name={i} className="!text-lg" /> {l}
            </button>
          ))}
        </div>
      </div>

      {tab === 'schedule' ? <ScheduleSettings /> : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button className="btn-ghost !px-2" onClick={() => setDate(addDays(date, -1))} aria-label="Hari sebelumnya"><Icon name="chevron_left" /></button>
            <input type="date" className="input !w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            <button className="btn-ghost !px-2" onClick={() => setDate(addDays(date, 1))} aria-label="Hari berikutnya"><Icon name="chevron_right" /></button>
            <button className="btn-ghost" onClick={() => setDate(toISODate(new Date()))}>Hari ini</button>
            <p className="ml-2 text-label-lg text-on-surface-variant">{longDate(date)}</p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Pasien" icon="groups" value={total} unit="Pasien" hint="Booking aktif pada tanggal ini" hintIcon="event_available" />
            <StatCard label="Menunggu Konfirmasi" icon="hourglass_top" tone="amber" value={count('pending')} unit="Pasien" hint={count('pending') ? 'Perlu dikonfirmasi' : 'Tidak ada yang menunggu'} hintIcon="notifications" hintTone="text-on-tertiary-container" />
            <StatCard label="Selesai" icon="task_alt" value={count('done')} unit="Pasien" hint={`${total ? Math.round((count('done') / total) * 100) : 0}% progres praktik`} hintIcon="trending_up" />
            <StatCard label="Slot Kosong" icon="event_seat" tone="blue" value={freeSlots ?? '–'} unit="Slot" hint={freeSlots === 0 ? 'Penuh / sudah lewat / libur' : 'Masih bisa dibooking'} hintIcon="schedule" />
          </div>

          <div className="mt-6 flex flex-wrap gap-1">
            {FILTERS.map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k)}
                className={`rounded-full px-3 py-1.5 text-label-md ${filter === k ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>{l}</button>
            ))}
          </div>

          {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}

          <div className="mt-4 grid gap-3">
            {loading && <p className="card p-10 text-center text-on-surface-variant">Memuat…</p>}
            {!loading && shown.length === 0 && (
              <p className="card p-10 text-center text-on-surface-variant">Belum ada booking untuk tanggal dan filter ini.</p>
            )}
            {shown.map((r) => {
              const [label, tone] = STATUS[r.status]
              const link = wa(r)
              const inactive = !ACTIVE.includes(r.status)
              return (
                <div key={r.id} className={`card p-4 ${inactive ? 'opacity-70' : ''}`}>
                  <div className="flex flex-wrap items-start gap-4">
                    <div className={`grid w-20 shrink-0 place-items-center rounded-xl py-2 ${r.status === 'confirmed' ? 'bg-primary-container text-on-primary' : 'bg-secondary-container/60 text-on-secondary-container'}`}>
                      <span className="text-label-sm">{r.queue ?? '—'}</span>
                      <span className="text-headline-sm">{hhmm(r.slot_time)}</span>
                      <span className="text-label-sm">WIB</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-headline-sm">{r.profiles?.full_name || 'Pasien tanpa nama'}</p>
                        <span className={`rounded-full px-2 py-0.5 text-label-sm ${tone}`}>{label}</span>
                      </div>
                      <p className="mt-0.5 text-body-sm text-on-surface-variant">{r.profiles?.phone || 'Nomor HP belum diisi'}</p>
                      <p className="mt-1 text-body-md text-secondary">{r.complaint || 'Keluhan tidak diisi'}</p>
                      {r.admin_notes && noteOpen !== r.id && (
                        <p className="mt-2 rounded-lg bg-surface-container-low px-3 py-1.5 text-body-sm"><b>Catatan:</b> {r.admin_notes}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {r.status === 'pending' && (<>
                        <button className="btn-primary !py-2" onClick={() => setStatus(r, 'confirmed')}><Icon name="check" /> Konfirmasi</button>
                        <button className="btn-ghost !py-2 text-error" onClick={() => setStatus(r, 'cancelled', 'Tolak / batalkan booking ini?')}>Tolak</button>
                      </>)}
                      {r.status === 'confirmed' && (<>
                        <button className="btn-primary !py-2" onClick={() => setStatus(r, 'done')}><Icon name="task_alt" /> Selesai</button>
                        <button className="btn-ghost !py-2" onClick={() => setStatus(r, 'no_show', 'Tandai pasien tidak hadir? Slot tidak akan dibuka kembali.')}>Tidak hadir</button>
                        <button className="btn-ghost !py-2 text-error" onClick={() => setStatus(r, 'cancelled', 'Batalkan booking ini? Slot akan terbuka kembali.')}>Batalkan</button>
                      </>)}
                      {link && ACTIVE.includes(r.status) && r.status !== 'done' && (
                        <a className="btn-ghost !py-2" href={link} target="_blank" rel="noreferrer"><Icon name="chat" /> WhatsApp</a>
                      )}
                      <button className="btn-ghost !px-2 !py-2" aria-label="Catatan" onClick={() => { setNoteOpen(noteOpen === r.id ? null : r.id); setNoteText(r.admin_notes || '') }}>
                        <Icon name="sticky_note_2" />
                      </button>
                    </div>
                  </div>
                  {noteOpen === r.id && (
                    <div className="mt-3 flex gap-2">
                      <input className="input" placeholder="Catatan internal (tidak terlihat pasien)" value={noteText} onChange={(e) => setNoteText(e.target.value)} />
                      <button className="btn-primary" onClick={() => saveNote(r)}>Simpan</button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div>}
    </div>
  )
}
