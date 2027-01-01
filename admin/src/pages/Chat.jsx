import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import ChatRoom from '../components/ChatRoom'
import PrescriptionForm from '../components/PrescriptionForm'

const STATUS = {
  pending_payment: ['Menunggu pembayaran', 'bg-tertiary-fixed text-on-tertiary-fixed-variant'],
  waiting: ['Menunggu dokter', 'bg-secondary-container text-on-secondary-container'],
  active: ['Berlangsung', 'bg-primary-fixed text-on-primary-fixed-variant'],
  done: ['Selesai', 'bg-surface-container text-on-surface-variant'],
  cancelled: ['Dibatalkan', 'bg-error-container text-on-error-container'],
}
const FILTERS = [['all', 'Semua'], ['todo', 'Perlu tindakan'], ['active', 'Berlangsung'], ['closed', 'Selesai']]
const inFilter = (s, f) => f === 'all' || (f === 'todo' && ['pending_payment', 'waiting'].includes(s)) || (f === 'active' && s === 'active') || (f === 'closed' && ['done', 'cancelled'].includes(s))
const t = (s) => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const preview = (m) => (!m ? 'Belum ada pesan' : m.kind === 'image' ? '📷 Foto' : m.kind === 'prescription' ? '💊 Resep' : m.body)

export default function Chat() {
  const { profile } = useAuth()
  const me = profile.id
  const [list, setList] = useState([])
  const [msgs, setMsgs] = useState([])
  const [filter, setFilter] = useState('todo')
  const [query, setQuery] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [sel, setSel] = useState(null)
  const [rx, setRx] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [c, m] = await Promise.all([
      supabase.from('consultations').select('id, status, type, complaint, fee, created_at, paid_at, last_message_at, profiles(full_name, phone)')
        .order('created_at', { ascending: false }).limit(100),
      supabase.from('messages').select('consultation_id, kind, body, sender_id, read_at, created_at').order('created_at', { ascending: false }).limit(400),
    ])
    const err = c.error || m.error
    if (err) return setError(err.message)
    setError(''); setList(c.data); setMsgs(m.data)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const ch = supabase.channel('admin-chat-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consultations' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, load)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load])
  useEffect(() => { if (toast) { const x = setTimeout(() => setToast(''), 3000); return () => clearTimeout(x) } }, [toast])

  const meta = useMemo(() => {
    const o = {}
    for (const m of msgs) {
      const x = (o[m.consultation_id] ??= { last: m, unread: 0 })
      if (m.sender_id !== me && !m.read_at) x.unread++
    }
    return o
  }, [msgs, me])

  const needle = query.trim().toLowerCase()
  const rows = list.filter((c) => inFilter(c.status, filter))
    .filter((c) => !unreadOnly || (meta[c.id]?.unread ?? 0) > 0)
    .filter((c) => !needle || `${c.profiles?.full_name ?? ''} ${c.profiles?.phone ?? ''} ${c.complaint ?? ''}`.toLowerCase().includes(needle))
    .sort((a, b) => (meta[b.id]?.last.created_at || b.created_at).localeCompare(meta[a.id]?.last.created_at || a.created_at))
  const cur = list.find((c) => c.id === sel)

  async function act(c, patch, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return
    const { error } = await supabase.from('consultations').update(patch).eq('id', c.id)
    if (error) return setToast('Gagal: ' + error.message)
    setToast('Status diperbarui'); load()
  }

  return (
    <div className="flex h-[calc(100dvh-6rem)] min-h-[480px] flex-col">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-label-sm uppercase text-secondary">Telemedicine</p>
          <h1 className="text-headline-lg text-primary-container">Chat & Konsultasi</h1>
        </div>
      </div>
      {error && <p className="mb-3 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}

      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[380px_minmax(0,1fr)]">
        {/* Daftar konsultasi */}
        <div className={`card flex min-h-0 flex-col overflow-hidden ${cur ? 'hidden md:flex' : ''}`}>
          <div className="grid gap-3 p-3">
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
              <input className="input !rounded-full !py-2.5 !pl-10 !pr-9" placeholder="Cari nama, nomor HP, atau keluhan" value={query} onChange={(e) => setQuery(e.target.value)} />
              {query && <button className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-outline hover:bg-surface-container" onClick={() => setQuery('')} aria-label="Hapus pencarian"><Icon name="close" className="!text-lg" /></button>}
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-surface-container p-1">
              {FILTERS.map(([k, l]) => {
                const n = list.filter((c) => inFilter(c.status, k)).length
                const on = filter === k
                return (
                  <button key={k} onClick={() => setFilter(k)} aria-pressed={on}
                    className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 transition ${on ? 'bg-surface-container-lowest text-primary-container shadow-card' : 'text-on-surface-variant hover:bg-surface-container-high'}`}>
                    <span className={`text-headline-sm font-bold leading-none ${k === 'todo' && n > 0 ? 'text-error' : ''}`}>{n}</span>
                    <span className="text-[11px] font-medium leading-tight">{l}</span>
                  </button>
                )
              })}
            </div>
            <button type="button" role="switch" aria-checked={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-left transition ${unreadOnly ? 'bg-secondary-container/60' : 'bg-surface-container-low'}`}>
              <span className="flex items-center gap-2 text-label-md"><Icon name="mark_chat_unread" className="!text-lg text-secondary" /> Hanya yang belum dibaca</span>
              <span className={`relative h-5 w-9 rounded-full transition ${unreadOnly ? 'bg-secondary' : 'bg-outline-variant'}`}>
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${unreadOnly ? 'left-[18px]' : 'left-0.5'}`} />
              </span>
            </button>
          </div>
          <div className="h-px bg-outline-variant/40" />
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {rows.length === 0 && <li className="p-8 text-center text-body-md text-on-surface-variant">Tidak ada konsultasi.</li>}
            {rows.map((c) => {
              const mt = meta[c.id]
              return (
                <li key={c.id}>
                  <button onClick={() => setSel(c.id)} className={`flex w-full items-start gap-3 border-b border-outline-variant/40 p-3 text-left hover:bg-surface-container-low ${sel === c.id ? 'bg-secondary-container/40' : ''}`}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary-container text-label-lg text-on-secondary-container">{(c.profiles?.full_name || '?')[0].toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-label-lg">{c.profiles?.full_name || 'Pasien'}</p>
                        <span className="shrink-0 text-label-sm text-on-surface-variant">{t(mt?.last.created_at || c.created_at)}</span>
                      </div>
                      <p className="truncate text-body-sm text-on-surface-variant">{mt ? preview(mt.last) : c.complaint}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-label-sm ${STATUS[c.status][1]}`}>{STATUS[c.status][0]}</span>
                        {mt?.unread > 0 && <span className="rounded-full bg-error px-1.5 text-label-sm text-on-error">{mt.unread}</span>}
                      </div>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Ruang chat */}
        <div className={`card flex min-h-0 flex-col overflow-hidden ${cur ? '' : 'hidden md:flex'}`}>
          {!cur ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-on-surface-variant"><div><Icon name="forum" className="!text-5xl text-outline" /><p className="mt-2">Pilih konsultasi untuk mulai membalas.</p></div></div>
          ) : (<>
            <div className="border-b border-outline-variant/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button className="rounded-full p-1.5 hover:bg-surface-container md:hidden" onClick={() => setSel(null)} aria-label="Kembali"><Icon name="arrow_back" /></button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-headline-sm">{cur.profiles?.full_name || 'Pasien'}</p>
                  <p className="text-body-sm text-on-surface-variant">{cur.profiles?.phone || 'Nomor HP belum diisi'} • {rupiah(cur.fee)}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-label-sm ${STATUS[cur.status][1]}`}>{STATUS[cur.status][0]}</span>
              </div>
              {cur.complaint && <p className="mt-2 rounded-lg bg-surface-container-low px-3 py-2 text-body-sm"><b>Keluhan:</b> {cur.complaint}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {cur.status === 'pending_payment' && <button className="btn-primary !py-1.5" onClick={() => act(cur, { status: 'waiting', paid_at: new Date().toISOString() }, 'Tandai pembayaran konsultasi ini sudah diterima?')}><Icon name="payments" /> Tandai lunas</button>}
                {cur.status === 'waiting' && <button className="btn-primary !py-1.5" onClick={() => act(cur, { status: 'active', started_at: new Date().toISOString() })}><Icon name="play_arrow" /> Mulai konsultasi</button>}
                {['waiting', 'active'].includes(cur.status) && <button className="btn-ghost !py-1.5" onClick={() => setRx(true)}><Icon name="medication" /> Buat resep</button>}
                {cur.status === 'active' && <button className="btn-ghost !py-1.5" onClick={() => act(cur, { status: 'done', ended_at: new Date().toISOString() }, 'Akhiri konsultasi ini? Chat menjadi hanya-baca.')}><Icon name="task_alt" /> Selesaikan</button>}
                {['pending_payment', 'waiting'].includes(cur.status) && <button className="btn-ghost !py-1.5 text-error" onClick={() => act(cur, { status: 'cancelled' }, 'Batalkan konsultasi ini?')}>Batalkan</button>}
              </div>
            </div>
            {cur.status === 'pending_payment' ? (
              <p className="grid flex-1 place-items-center p-8 text-center text-on-surface-variant">Chat terbuka setelah pembayaran ditandai lunas.</p>
            ) : (
              <div className="min-h-0 flex-1"><ChatRoom key={cur.id} consultation={cur} me={me} readOnly={!['waiting', 'active'].includes(cur.status)} /></div>
            )}
          </>)}
        </div>
      </div>

      {rx && cur && <PrescriptionForm consultationId={cur.id} onClose={() => setRx(false)} onSent={() => { setRx(false); setToast('Resep terkirim ke pasien') }} />}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div>}
    </div>
  )
}
