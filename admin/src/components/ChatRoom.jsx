// Komponen chat yang dipakai bersama oleh aplikasi pasien dan admin (isi file sama).
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon'

const MAX_MB = 5
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const hm = (s) => new Date(s).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

function ChatImage({ path }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    supabase.storage.from('chat-attachments').createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl ?? null))
  }, [path])
  if (!url) return <div className="grid h-40 w-52 place-items-center rounded-lg bg-surface-container-high text-on-surface-variant"><Icon name="image" /></div>
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt="Lampiran" className="max-h-64 max-w-full rounded-lg object-cover" /></a>
}

function RxCard({ id, onAddRx }) {
  const [rx, setRx] = useState(undefined)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    supabase.from('prescriptions').select('id, diagnosis_note, general_notes, prescription_items(*)').eq('id', id).maybeSingle()
      .then(({ data }) => setRx(data))
  }, [id])
  if (rx === undefined) return <p className="text-body-sm">Memuat resep…</p>
  if (!rx) return <p className="text-body-sm">Resep tidak tersedia.</p>
  const linked = rx.prescription_items.filter((i) => i.product_id)
  return (
    <div className="w-72 max-w-full text-on-surface">
      <p className="flex items-center gap-1 text-label-lg text-primary-container"><Icon name="medication" className="!text-lg" /> Resep dokter</p>
      {rx.diagnosis_note && <p className="mt-1 text-body-sm"><b>Catatan diagnosis:</b> {rx.diagnosis_note}</p>}
      <ul className="mt-2 grid gap-2">
        {rx.prescription_items.map((i) => (
          <li key={i.id} className="rounded-lg bg-surface-container-lowest p-2 text-body-sm">
            <p className="text-label-lg">{i.item_name}{i.qty ? ` ×${i.qty}` : ''}</p>
            <p className="text-on-surface-variant">{[i.dosage, i.frequency, i.duration_days && `${i.duration_days} hari`].filter(Boolean).join(' • ')}</p>
            {i.instructions && <p>{i.instructions}</p>}
          </li>
        ))}
      </ul>
      {rx.general_notes && <p className="mt-2 text-body-sm"><b>Anjuran:</b> {rx.general_notes}</p>}
      {onAddRx && linked.length > 0 && (
        <button className="btn-primary mt-3 w-full !py-2" disabled={busy}
          onClick={async () => { setBusy(true); await onAddRx(linked); setBusy(false) }}>
          <Icon name="add_shopping_cart" /> Masukkan produk ke keranjang
        </button>
      )}
    </div>
  )
}

export default function ChatRoom({ consultation, me, readOnly = false, onAddRx }) {
  const cid = consultation.id
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)
  const fileRef = useRef(null)

  const merge = useCallback((rows) => setMsgs((cur) => {
    const map = new Map(cur.map((m) => [m.id, m]))
    for (const r of rows) map.set(r.id, { ...map.get(r.id), ...r })
    return [...map.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
  }), [])

  useEffect(() => {
    setMsgs([])
    supabase.from('messages').select('*').eq('consultation_id', cid).order('created_at').then(({ data }) => data && merge(data))
    const ch = supabase.channel('chat-' + cid + '-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `consultation_id=eq.${cid}` }, (p) => merge([p.new]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `consultation_id=eq.${cid}` }, (p) => merge([p.new]))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [cid, merge])

  // Tandai pesan lawan bicara sebagai sudah dibaca
  useEffect(() => {
    const ids = msgs.filter((m) => m.sender_id !== me && !m.read_at).map((m) => m.id)
    if (ids.length) supabase.from('messages').update({ read_at: new Date().toISOString() }).in('id', ids).then(() => {})
  }, [msgs, me])

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])

  async function send(e) {
    e?.preventDefault()
    const body = text.trim()
    if (!body || busy) return
    setBusy(true); setError('')
    const { data, error } = await supabase.from('messages').insert({ consultation_id: cid, sender_id: me, kind: 'text', body }).select().single()
    setBusy(false)
    if (error) return setError('Pesan gagal dikirim: ' + error.message)
    merge([data]); setText('')
  }

  async function sendImage(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!EXT[file.type]) return setError('Format foto harus JPG, PNG, atau WebP.')
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Ukuran foto maksimal ${MAX_MB} MB.`)
    setBusy(true); setError('')
    const path = `${cid}/${crypto.randomUUID()}.${EXT[file.type]}`
    const up = await supabase.storage.from('chat-attachments').upload(path, file, { contentType: file.type })
    if (up.error) { setBusy(false); return setError('Foto gagal diunggah: ' + up.error.message) }
    const { data, error } = await supabase.from('messages').insert({ consultation_id: cid, sender_id: me, kind: 'image', attachment_path: path }).select().single()
    setBusy(false)
    if (error) return setError('Pesan gagal dikirim: ' + error.message)
    merge([data])
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto bg-surface-container-low/60 p-3">
        {msgs.length === 0 && <p className="py-10 text-center text-body-md text-on-surface-variant">Belum ada pesan. Mulai percakapan di bawah.</p>}
        <div className="grid gap-2">
          {msgs.map((m) => {
            const mine = m.sender_id === me
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 ${mine ? 'rounded-br-md bg-secondary-container text-on-secondary-container' : 'rounded-bl-md bg-surface-container-lowest'} ${m.kind === 'prescription' ? '!bg-surface-container-lowest border border-secondary/40' : ''}`}>
                  {m.kind === 'image' && m.attachment_path && <ChatImage path={m.attachment_path} />}
                  {m.kind === 'prescription' && m.prescription_id && <RxCard id={m.prescription_id} onAddRx={mine ? undefined : onAddRx} />}
                  {m.kind === 'text' && <p className="whitespace-pre-wrap break-words text-body-md">{m.body}</p>}
                  <p className="mt-0.5 text-right text-[11px] opacity-60">{hm(m.created_at)}{mine && m.read_at ? ' • Dibaca' : ''}</p>
                </div>
              </div>
            )
          })}
        </div>
        <div ref={endRef} />
      </div>

      {error && <p className="bg-error-container px-3 py-2 text-label-md text-on-error-container">{error}</p>}
      {readOnly ? (
        <p className="border-t border-outline-variant/60 bg-surface-container-lowest p-3 text-center text-body-md text-on-surface-variant">Konsultasi ini sudah berakhir.</p>
      ) : (
        <form onSubmit={send} className="flex items-end gap-2 border-t border-outline-variant/60 bg-surface-container-lowest p-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={sendImage} />
          <button type="button" className="rounded-full p-2.5 text-on-surface-variant hover:bg-surface-container" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Kirim foto"><Icon name="image" /></button>
          <textarea rows={1} className="input max-h-28 flex-1 resize-none !rounded-2xl" placeholder="Tulis pesan…" value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }} />
          <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-container text-on-primary disabled:opacity-50" disabled={busy || !text.trim()} aria-label="Kirim"><Icon name="send" fill /></button>
        </form>
      )}
    </div>
  )
}
