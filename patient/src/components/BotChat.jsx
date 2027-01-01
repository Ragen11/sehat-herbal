import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Icon from './Icon'

const MAX_LEN = 500
const consentKey = (uid) => `sehatherbal_bot_consent:${uid}`
const readConsent = (uid) => { try { return localStorage.getItem(consentKey(uid)) === '1' } catch { return false } }
const ERROR_TEXT = 'Maaf, asisten sedang tidak bisa dihubungi. Coba lagi sebentar lagi atau tanyakan langsung ke dokter.'

// Tombol melayang + jendela obrolan asisten otomatis.
export default function BotChat() {
  const { session } = useAuth()
  const nav = useNavigate()
  const uid = session?.user.id
  const [enabled, setEnabled] = useState(true)
  const [open, setOpen] = useState(false)
  const [consent, setConsent] = useState(false)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [chips, setChips] = useState([])
  const endRef = useRef(null)

  useEffect(() => {
    supabase.from('clinic_settings').select('bot_enabled').eq('id', 1).maybeSingle().then(({ data }) => setEnabled(data?.bot_enabled !== false))
  }, [])

  // Ganti akun / logout: kosongkan percakapan dan tutup jendela agar tidak terbawa ke akun lain
  useEffect(() => { setMsgs([]); setText(''); setOpen(false); setConsent(uid ? readConsent(uid) : false) }, [uid])

  useEffect(() => {
    if (!open || chips.length) return
    Promise.all([
      supabase.from('bot_faqs').select('question').eq('is_active', true).order('sort_order').limit(3),
      supabase.from('herb_info').select('name').eq('is_reviewed', true).order('name').limit(2),
    ]).then(([f, h]) => setChips([...(h.data ?? []).map((x) => `Apa kegunaan ${x.name}?`), ...(f.data ?? []).map((x) => x.question)]))
  }, [open, chips.length])

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [msgs.length, busy])

  if (!enabled) return null

  function accept() {
    try { localStorage.setItem(consentKey(uid), '1') } catch { /* abaikan */ }
    setConsent(true)
  }

  async function send(raw) {
    const q = (raw ?? text).trim().slice(0, MAX_LEN)
    if (!q || busy) return
    const history = msgs.slice(-6).map((m) => ({ role: m.role, text: m.text }))
    setMsgs((m) => [...m, { role: 'user', text: q }]); setText(''); setBusy(true)
    const { data, error } = await supabase.functions.invoke('Chatbot', { body: { message: q, history } })
    setBusy(false)
    if (error || !data?.answer) {
      return setMsgs((m) => [...m, { role: 'bot', text: ERROR_TEXT, actions: [{ label: 'Tanya dokter', to: '/konsultasi' }], failed: true }])
    }
    setMsgs((m) => [...m, { role: 'bot', text: data.answer, actions: data.actions ?? [], disclaimer: data.disclaimer, id: data.id }])
  }

  async function rate(index, value) {
    const m = msgs[index]
    if (!m?.id) return
    setMsgs((l) => l.map((x, i) => (i === index ? { ...x, feedback: value } : x)))
    await supabase.from('bot_messages').update({ feedback: value }).eq('id', m.id)
  }

  const go = (to) => { setOpen(false); nav(to) }

  return (
    <>
      {!open && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 mx-auto flex max-w-md px-4">
          <div className="pointer-events-auto relative ml-auto animate-float">
            <span aria-hidden className="pointer-events-none absolute -bottom-2.5 left-1/2 h-3 w-10 -translate-x-1/2 rounded-full bg-primary/35 blur-md" />
            <button onClick={() => setOpen(true)} aria-label="Buka asisten SehatHerbal"
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-secondary to-primary-container text-white shadow-[0_14px_26px_-6px_rgba(1,45,29,0.48)] transition duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-90">
              <Icon name="smart_toy" fill className="!text-2xl" />
            </button>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-inverse-surface/50" onClick={() => setOpen(false)}>
          <div role="dialog" aria-label="Asisten SehatHerbal" onClick={(e) => e.stopPropagation()}
            className="flex h-[88dvh] w-full max-w-md animate-fade-up flex-col overflow-hidden rounded-t-3xl bg-background shadow-pop">
            <div className="flex items-center gap-3 bg-gradient-to-r from-primary-container to-secondary px-4 py-3 text-white">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><Icon name="smart_toy" fill /></span>
              <div className="min-w-0 flex-1">
                <p className="text-label-lg">Asisten SehatHerbal</p>
                <p className="text-body-sm text-white/80">Asisten otomatis, bukan dokter</p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/15" aria-label="Tutup"><Icon name="close" /></button>
            </div>

            {!session ? (
              <div className="grid flex-1 place-content-center gap-3 p-6 text-center">
                <p className="text-body-lg">Masuk dulu untuk bertanya ke asisten.</p>
                <Link to="/masuk" onClick={() => setOpen(false)} className="btn-primary">Masuk</Link>
              </div>
            ) : !consent ? (
              <div className="grid flex-1 content-center gap-4 p-6">
                <div className="grid h-16 w-16 place-items-center justify-self-center rounded-full bg-secondary-container"><Icon name="shield_person" className="!text-3xl text-secondary" /></div>
                <h2 className="text-center text-headline-sm text-primary-container">Sebelum mulai</h2>
                <ul className="grid gap-2 text-body-md text-on-surface-variant">
                  <li>• Pertanyaan Anda diproses oleh layanan AI pihak ketiga. Jangan menulis data pribadi seperti nama lengkap, nomor HP, atau alamat.</li>
                  <li>• Asisten ini bukan dokter. Ia tidak memberi diagnosis, dosis, atau rekomendasi pengobatan.</li>
                  <li>• Untuk keluhan kesehatan, gunakan menu Konsultasi. Dalam keadaan darurat, hubungi 112 atau ke IGD.</li>
                </ul>
                <button className="btn-primary" onClick={accept}>Mengerti, lanjut</button>
              </div>
            ) : (<>
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {msgs.length === 0 && (
                  <div className="animate-fade-up p-2">
                    <p className="text-body-lg">Halo! Saya bisa membantu soal jam praktik, booking, pesanan, produk, dan informasi herbal dari data klinik.</p>
                    {chips.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {chips.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full bg-secondary-container/60 px-3 py-1.5 text-left text-label-md text-on-secondary-container transition active:scale-95">{c}</button>)}
                      </div>
                    )}
                  </div>
                )}
                <div className="grid gap-3">
                  {msgs.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${m.role === 'user' ? 'rounded-br-md bg-primary-container text-on-primary' : 'rounded-bl-md bg-surface-container-lowest shadow-card'}`}>
                        <p className="whitespace-pre-wrap break-words text-body-md">{m.text}</p>
                        {m.disclaimer && <p className="mt-2 border-t border-outline-variant/40 pt-1.5 text-body-sm text-on-surface-variant">{m.disclaimer}</p>}
                        {m.actions?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {m.actions.map((a) => <button key={a.to} onClick={() => go(a.to)} className="rounded-full bg-secondary-container px-3 py-1.5 text-label-md text-on-secondary-container transition active:scale-95">{a.label} →</button>)}
                          </div>
                        )}
                        {m.role === 'bot' && m.id && (
                          <div className="mt-1.5 flex justify-end gap-1 text-on-surface-variant">
                            <button onClick={() => rate(i, 1)} aria-label="Jawaban membantu" className={`rounded-full p-1 hover:bg-surface-container ${m.feedback === 1 ? 'text-secondary' : ''}`}><Icon name="thumb_up" fill={m.feedback === 1} className="!text-base" /></button>
                            <button onClick={() => rate(i, -1)} aria-label="Jawaban tidak membantu" className={`rounded-full p-1 hover:bg-surface-container ${m.feedback === -1 ? 'text-error' : ''}`}><Icon name="thumb_down" fill={m.feedback === -1} className="!text-base" /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {busy && (
                    <div className="flex justify-start" role="status" aria-label="Asisten sedang mengetik">
                      <div className="flex gap-1 rounded-2xl rounded-bl-md bg-surface-container-lowest px-4 py-3 shadow-card">
                        {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-secondary" style={{ animationDelay: `${d * 150}ms` }} />)}
                      </div>
                    </div>
                  )}
                </div>
                <div ref={endRef} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex items-end gap-2 bg-surface-container-lowest p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_-8px_rgba(27,67,50,0.15)]">
                <textarea rows={1} maxLength={MAX_LEN} className="input max-h-28 flex-1 resize-none !rounded-2xl" placeholder="Tulis pertanyaan…" value={text}
                  onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
                <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-container text-on-primary disabled:opacity-50" disabled={busy || !text.trim()} aria-label="Kirim"><Icon name="send" fill /></button>
              </form>
            </>)}
          </div>
        </div>
      )}
    </>
  )
}