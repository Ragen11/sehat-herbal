import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { longDate, toISODate } from '../lib/format'
import Icon from './Icon'

const DAYS = [[1, 'Senin'], [2, 'Selasa'], [3, 'Rabu'], [4, 'Kamis'], [5, 'Jumat'], [6, 'Sabtu'], [0, 'Minggu']]
const DURATIONS = [20, 30, 45, 60]

export default function ScheduleSettings() {
  const [rows, setRows] = useState([])
  const [closures, setClosures] = useState([])
  const [cDate, setCDate] = useState('')
  const [cReason, setCReason] = useState('')
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [s, c] = await Promise.all([
      supabase.from('practice_schedules').select('*').order('start_time'),
      supabase.from('schedule_closures').select('*').gte('closed_date', toISODate(new Date())).order('closed_date'),
    ])
    if (s.data) setRows(s.data)
    if (c.data) setClosures(c.data)
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) } }, [toast])

  const local = (id, patch) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  async function save(id, patch) {
    local(id, patch)
    const { error } = await supabase.from('practice_schedules').update(patch).eq('id', id)
    if (error) { setToast(error.message.includes('check') ? 'Jam selesai harus setelah jam mulai' : error.message); load() }
    else setToast('Jadwal disimpan')
  }
  async function addRow(day) {
    const { error } = await supabase.from('practice_schedules').insert({ day_of_week: day, start_time: '09:00', end_time: '12:00', slot_minutes: 30 })
    if (error) setToast(error.message); else load()
  }
  async function delRow(id) {
    if (!window.confirm('Hapus sesi ini? Booking yang sudah ada tidak ikut terhapus.')) return
    const { error } = await supabase.from('practice_schedules').delete().eq('id', id)
    if (error) setToast(error.message); else load()
  }
  async function addClosure(e) {
    e.preventDefault()
    const { error } = await supabase.from('schedule_closures').upsert({ closed_date: cDate, reason: cReason || null })
    if (error) return setToast(error.message)
    setCDate(''); setCReason(''); load()
  }
  async function delClosure(d) {
    const { error } = await supabase.from('schedule_closures').delete().eq('closed_date', d)
    if (error) setToast(error.message); else load()
  }

  if (loading) return <p className="card mt-6 p-10 text-center text-on-surface-variant">Memuat…</p>

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="card divide-y divide-outline-variant/40">
        <p className="p-4 text-body-sm text-on-surface-variant">
          Slot untuk pasien dibuat otomatis dari jam praktik dan durasi di bawah. Mengubah jadwal tidak membatalkan booking yang sudah ada.
        </p>
        {DAYS.map(([d, name]) => {
          const list = rows.filter((r) => r.day_of_week === d)
          return (
            <div key={d} className="flex flex-wrap items-start gap-4 p-4">
              <p className="w-20 pt-2 text-label-lg">{name}</p>
              <div className="grid flex-1 gap-2">
                {list.length === 0 && <p className="pt-2 text-body-md text-on-surface-variant">Libur</p>}
                {list.map((r) => (
                  <div key={r.id} className={`flex flex-wrap items-center gap-2 ${r.is_open ? '' : 'opacity-60'}`}>
                    <input type="time" className="input !w-auto" value={r.start_time.slice(0, 5)}
                      onChange={(e) => local(r.id, { start_time: e.target.value })}
                      onBlur={(e) => e.target.value && save(r.id, { start_time: e.target.value })} />
                    <span>–</span>
                    <input type="time" className="input !w-auto" value={r.end_time.slice(0, 5)}
                      onChange={(e) => local(r.id, { end_time: e.target.value })}
                      onBlur={(e) => e.target.value && save(r.id, { end_time: e.target.value })} />
                    <select className="input !w-auto" value={r.slot_minutes} onChange={(e) => save(r.id, { slot_minutes: Number(e.target.value) })}>
                      {DURATIONS.map((m) => <option key={m} value={m}>{m} menit</option>)}
                    </select>
                    <button role="switch" aria-checked={r.is_open} aria-label="Buka" onClick={() => save(r.id, { is_open: !r.is_open })}
                      className={`relative h-6 w-11 rounded-full transition ${r.is_open ? 'bg-secondary' : 'bg-outline-variant'}`}>
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${r.is_open ? 'left-5' : 'left-0.5'}`} />
                    </button>
                    <button className="rounded-lg p-2 text-error hover:bg-error-container" onClick={() => delRow(r.id)} aria-label="Hapus sesi"><Icon name="delete" /></button>
                  </div>
                ))}
              </div>
              <button className="btn-ghost !py-1.5" onClick={() => addRow(d)}><Icon name="add" /> Sesi</button>
            </div>
          )
        })}
      </div>

      <div className="card h-fit p-4">
        <h2 className="text-headline-sm text-primary-container">Libur / tutup khusus</h2>
        <p className="mb-3 text-body-sm text-on-surface-variant">Tanggal di sini tidak menerima booking.</p>
        <form onSubmit={addClosure} className="grid gap-2">
          <input type="date" required className="input" min={toISODate(new Date())} value={cDate} onChange={(e) => setCDate(e.target.value)} />
          <input className="input" placeholder="Alasan (opsional)" value={cReason} onChange={(e) => setCReason(e.target.value)} />
          <button className="btn-primary">Tambah libur</button>
        </form>
        <ul className="mt-4 grid gap-2">
          {closures.length === 0 && <li className="text-body-sm text-on-surface-variant">Belum ada tanggal libur.</li>}
          {closures.map((c) => (
            <li key={c.closed_date} className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2">
              <div><p className="text-label-lg">{longDate(c.closed_date)}</p>{c.reason && <p className="text-body-sm text-on-surface-variant">{c.reason}</p>}</div>
              <button className="rounded-lg p-1 text-error hover:bg-error-container" onClick={() => delClosure(c.closed_date)} aria-label="Hapus libur"><Icon name="close" /></button>
            </li>
          ))}
        </ul>
      </div>
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div>}
    </div>
  )
}
