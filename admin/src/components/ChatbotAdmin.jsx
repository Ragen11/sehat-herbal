import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon'

const csv = (s) => s.split(',').map((x) => x.trim()).filter(Boolean)
const when = (s) => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function useToast() {
  const [toast, setToast] = useState('')
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) } }, [toast])
  const node = toast ? <div className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div> : null
  return [setToast, node]
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-inverse-surface/50 p-4">
      <div className="card my-8 w-full max-w-2xl p-6 shadow-pop">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-headline-md text-primary-container">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-surface-container" aria-label="Tutup"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const Switch = ({ on, onClick, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
    className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-secondary' : 'bg-outline-variant'}`}>
    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-5' : 'left-0.5'}`} />
  </button>
)

/* ---------------------------------- FAQ ---------------------------------- */
function FaqManager() {
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null)
  const [f, setF] = useState({ question: '', answer: '', keywords: '', is_active: true })
  const [error, setError] = useState('')
  const [setToast, toastNode] = useToast()

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('bot_faqs').select('*').order('sort_order')
    if (error) setError(error.message); else { setItems(data); setError('') }
  }, [])
  useEffect(() => { load() }, [load])

  const open = (x) => {
    setEditing(x ?? 'new'); setError('')
    setF(x ? { question: x.question, answer: x.answer, keywords: x.keywords.join(', '), is_active: x.is_active } : { question: '', answer: '', keywords: '', is_active: true })
  }
  async function save(e) {
    e.preventDefault()
    const row = { question: f.question.trim(), answer: f.answer.trim(), keywords: csv(f.keywords), is_active: f.is_active }
    const q = editing === 'new'
      ? supabase.from('bot_faqs').insert({ ...row, sort_order: Math.max(0, ...(items ?? []).map((i) => i.sort_order)) + 10 })
      : supabase.from('bot_faqs').update(row).eq('id', editing.id)
    const { error } = await q
    if (error) return setError(error.message)
    setEditing(null); setToast('FAQ disimpan'); load()
  }
  async function toggle(x) {
    setItems((l) => l.map((i) => (i.id === x.id ? { ...i, is_active: !x.is_active } : i)))
    const { error } = await supabase.from('bot_faqs').update({ is_active: !x.is_active }).eq('id', x.id)
    if (error) { setToast('Gagal: ' + error.message); load() }
  }
  async function remove(x) {
    if (!window.confirm('Hapus FAQ ini?')) return
    const { error } = await supabase.from('bot_faqs').delete().eq('id', x.id)
    if (error) return setToast('Gagal: ' + error.message)
    load()
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-body-md text-on-surface-variant">Pertanyaan umum tentang klinik dan aplikasi. Pasien melihat sebagian sebagai pertanyaan cepat, dan jawabannya diberikan apa adanya tanpa melewati model.</p>
        <button className="btn-primary" onClick={() => open(null)}><Icon name="add" /> Tambah FAQ</button>
      </div>
      {error && !editing && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}
      <div className="mt-4 grid gap-3">
        {items === null && <p className="card p-8 text-center text-on-surface-variant">Memuat…</p>}
        {items?.length === 0 && <p className="card p-8 text-center text-on-surface-variant">Belum ada FAQ.</p>}
        {items?.map((x) => (
          <div key={x.id} className={`card flex flex-wrap items-start gap-3 p-4 ${x.is_active ? '' : 'opacity-60'}`}>
            <div className="min-w-0 flex-1">
              <p className="text-label-lg">{x.question}</p>
              <p className="mt-1 line-clamp-2 text-body-md text-on-surface-variant">{x.answer}</p>
              {x.keywords.length > 0 && <p className="mt-1 text-body-sm text-secondary">Kata kunci: {x.keywords.join(', ')}</p>}
            </div>
            <Switch on={x.is_active} onClick={() => toggle(x)} label="Aktif" />
            <button className="rounded-lg p-2 hover:bg-surface-container" onClick={() => open(x)} aria-label="Edit"><Icon name="edit" /></button>
            <button className="rounded-lg p-2 text-error hover:bg-error-container" onClick={() => remove(x)} aria-label="Hapus"><Icon name="delete" /></button>
          </div>
        ))}
      </div>
      {editing && (
        <Modal title={editing === 'new' ? 'Tambah FAQ' : 'Edit FAQ'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="grid gap-4">
            <div><label className="label">Pertanyaan *</label><input className="input" required value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} /></div>
            <div><label className="label">Jawaban *</label><textarea className="input" rows="4" required value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} /></div>
            <div><label className="label">Kata kunci (pisahkan dengan koma)</label><input className="input" value={f.keywords} onChange={(e) => setF({ ...f, keywords: e.target.value })} placeholder="booking, jadwal, tatap muka" /></div>
            <label className="flex items-center gap-2 text-label-lg"><input type="checkbox" className="h-4 w-4 accent-secondary" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Aktif</label>
            {error && <p className="rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Batal</button><button className="btn-primary">Simpan</button></div>
          </form>
        </Modal>
      )}
      {toastNode}
    </div>
  )
}

/* ------------------------------- Info Herbal ------------------------------- */
const BLANK_HERB = { name: '', latin_name: '', aliases: '', traditional_uses: '', parts_used: '', preparation: '', cautions: '', article_slug: '' }

function HerbManager() {
  const [items, setItems] = useState(null)
  const [articles, setArticles] = useState([])
  const [editing, setEditing] = useState(null)
  const [f, setF] = useState(BLANK_HERB)
  const [error, setError] = useState('')
  const [setToast, toastNode] = useToast()

  const load = useCallback(async () => {
    const [h, a] = await Promise.all([
      supabase.from('herb_info').select('*').order('name'),
      supabase.from('disease_articles').select('slug, title').order('title'),
    ])
    if (h.error) setError(h.error.message); else { setItems(h.data); setError('') }
    setArticles(a.data ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  const drafts = useMemo(() => (items ?? []).filter((i) => !i.is_reviewed).length, [items])
  const open = (x) => {
    setEditing(x ?? 'new'); setError('')
    setF(x ? { name: x.name, latin_name: x.latin_name ?? '', aliases: x.aliases.join(', '), traditional_uses: x.traditional_uses, parts_used: x.parts_used ?? '', preparation: x.preparation ?? '', cautions: x.cautions ?? '', article_slug: x.article_slug ?? '' } : BLANK_HERB)
  }
  async function save(e) {
    e.preventDefault()
    const row = {
      name: f.name.trim(), latin_name: f.latin_name.trim() || null, aliases: csv(f.aliases), traditional_uses: f.traditional_uses.trim(),
      parts_used: f.parts_used.trim() || null, preparation: f.preparation.trim() || null, cautions: f.cautions.trim() || null, article_slug: f.article_slug.trim() || null,
    }
    const { error } = await (editing === 'new' ? supabase.from('herb_info').insert(row) : supabase.from('herb_info').update(row).eq('id', editing.id))
    if (error) return setError(error.message)
    setEditing(null); setToast(editing === 'new' ? 'Disimpan sebagai draf. Tinjau agar bot memakainya.' : 'Disimpan. Status kembali ke draf sampai ditinjau ulang.'); load()
  }
  async function review(x) {
    const next = !x.is_reviewed
    if (next && !window.confirm(`Tandai informasi "${x.name}" sudah Anda tinjau?\n\nBot akan memakainya untuk menjawab pertanyaan pasien.`)) return
    const { error } = await supabase.from('herb_info').update({ is_reviewed: next }).eq('id', x.id)
    if (error) return setToast('Gagal: ' + error.message)
    setToast(next ? 'Ditandai ditinjau. Bot sekarang memakainya.' : 'Tinjauan dicabut. Bot tidak lagi memakainya.'); load()
  }
  async function remove(x) {
    if (!window.confirm(`Hapus info "${x.name}"?`)) return
    const { error } = await supabase.from('herb_info').delete().eq('id', x.id)
    if (error) return setToast('Gagal: ' + error.message)
    load()
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <div>
      <div className="rounded-xl bg-tertiary-fixed p-4 text-body-md text-on-tertiary-fixed-variant">
        <p className="flex items-center gap-2 text-label-lg"><Icon name="verified_user" /> Hanya info berstatus <b>Ditinjau</b> yang dipakai bot.</p>
        <p className="mt-1">Entri baru selalu berstatus draf, dan mengubah isi entri yang sudah ditinjau mengembalikannya ke draf. Tulis kegunaan dengan redaksi "secara tradisional digunakan untuk …" dan hindari klaim menyembuhkan.</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-md text-on-surface-variant">{items ? `${items.length} entri, ${drafts} masih draf` : ''}</p>
        <button className="btn-primary" onClick={() => open(null)}><Icon name="add" /> Tambah herbal</button>
      </div>
      {error && !editing && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}
      <div className="mt-4 grid gap-3">
        {items === null && <p className="card p-8 text-center text-on-surface-variant">Memuat…</p>}
        {items?.length === 0 && <p className="card p-8 text-center text-on-surface-variant">Belum ada info herbal.</p>}
        {items?.map((x) => (
          <div key={x.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-headline-sm">{x.name}</p>
              {x.latin_name && <p className="text-body-sm italic text-on-surface-variant">{x.latin_name}</p>}
              <span className={`rounded-full px-2 py-0.5 text-label-sm ${x.is_reviewed ? 'bg-secondary-container text-on-secondary-container' : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'}`}>{x.is_reviewed ? 'Ditinjau' : 'Draf'}</span>
              <div className="ml-auto flex items-center gap-1">
                <button className={x.is_reviewed ? 'btn-ghost !py-1.5' : 'btn-primary !py-1.5'} onClick={() => review(x)}>{x.is_reviewed ? 'Cabut tinjauan' : 'Tandai ditinjau'}</button>
                <button className="rounded-lg p-2 hover:bg-surface-container" onClick={() => open(x)} aria-label="Edit"><Icon name="edit" /></button>
                <button className="rounded-lg p-2 text-error hover:bg-error-container" onClick={() => remove(x)} aria-label="Hapus"><Icon name="delete" /></button>
              </div>
            </div>
            <p className="mt-2 text-body-md">{x.traditional_uses || <i className="text-on-surface-variant">Kegunaan belum diisi</i>}</p>
            {x.cautions && <p className="mt-1 text-body-sm text-on-surface-variant"><b>Perhatian:</b> {x.cautions}</p>}
            {x.aliases.length > 0 && <p className="mt-1 text-body-sm text-secondary">Nama lain: {x.aliases.join(', ')}</p>}
            {x.reviewed_at && <p className="mt-1 text-body-sm text-on-surface-variant">Ditinjau {when(x.reviewed_at)}</p>}
          </div>
        ))}
      </div>
      {editing && (
        <Modal title={editing === 'new' ? 'Tambah info herbal' : 'Edit info herbal'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Nama *</label><input className="input" required value={f.name} onChange={set('name')} /></div>
              <div><label className="label">Nama Latin</label><input className="input italic" value={f.latin_name} onChange={set('latin_name')} /></div>
            </div>
            <div><label className="label">Nama lain / ejaan yang sering dipakai pasien (pisahkan dengan koma)</label><input className="input" value={f.aliases} onChange={set('aliases')} placeholder="temulawak, temu lawak" /></div>
            <div><label className="label">Kegunaan tradisional *</label><textarea className="input" rows="3" required value={f.traditional_uses} onChange={set('traditional_uses')} placeholder="Secara tradisional digunakan untuk …" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Bagian yang dipakai</label><input className="input" value={f.parts_used} onChange={set('parts_used')} /></div>
              <div><label className="label">Artikel terkait</label>
                <input className="input" list="herb-articles" value={f.article_slug} onChange={set('article_slug')} placeholder="alamat artikel" />
                <datalist id="herb-articles">{articles.map((a) => <option key={a.slug} value={a.slug}>{a.title}</option>)}</datalist></div>
            </div>
            <div><label className="label">Pengolahan umum</label><textarea className="input" rows="2" value={f.preparation} onChange={set('preparation')} /></div>
            <div><label className="label">Perhatian / kontraindikasi</label><textarea className="input" rows="2" value={f.cautions} onChange={set('cautions')} placeholder="Siapa yang perlu berhati-hati" /></div>
            {error && <p className="rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Batal</button><button className="btn-primary">Simpan</button></div>
          </form>
        </Modal>
      )}
      {toastNode}
    </div>
  )
}

/* ------------------------------ Pengaturan bot ------------------------------ */
function BotSettings() {
  const [s, setS] = useState(null)
  const [limit, setLimit] = useState(20)
  const [setToast, toastNode] = useToast()
  useEffect(() => {
    supabase.from('clinic_settings').select('bot_enabled, bot_daily_limit').eq('id', 1).maybeSingle().then(({ data }) => {
      const d = data ?? { bot_enabled: true, bot_daily_limit: 20 }
      setS(d); setLimit(d.bot_daily_limit)
    })
  }, [])
  if (!s) return <p className="card p-8 text-center text-on-surface-variant">Memuat…</p>

  async function toggle() {
    const next = !s.bot_enabled
    setS({ ...s, bot_enabled: next })
    const { error } = await supabase.from('clinic_settings').upsert({ id: 1, bot_enabled: next })
    if (error) { setS({ ...s, bot_enabled: !next }); return setToast('Gagal: ' + error.message) }
    setToast(next ? 'Asisten diaktifkan' : 'Asisten dinonaktifkan')
  }
  async function saveLimit(e) {
    e.preventDefault()
    const n = Math.min(200, Math.max(1, Number(limit) || 20))
    const { error } = await supabase.from('clinic_settings').upsert({ id: 1, bot_daily_limit: n })
    if (error) return setToast('Gagal: ' + error.message)
    setLimit(n); setS({ ...s, bot_daily_limit: n }); setToast('Batas harian disimpan')
  }
  return (
    <div className="grid gap-4">
      <div className="card flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-headline-sm text-primary-container">Asisten otomatis untuk pasien</p>
          <p className="text-body-sm text-on-surface-variant">{s.bot_enabled ? 'Aktif: tombol asisten tampil di aplikasi pasien.' : 'Nonaktif: tombol asisten disembunyikan dari aplikasi pasien.'}</p>
        </div>
        <Switch on={s.bot_enabled} onClick={toggle} label="Aktifkan asisten" />
      </div>
      <form onSubmit={saveLimit} className="card grid gap-3 p-5">
        <h2 className="text-headline-sm text-primary-container">Batas pertanyaan per pengguna per hari</h2>
        <p className="text-body-sm text-on-surface-variant">Menjaga pemakaian layanan model tetap terkendali. Jawaban tetap (darurat, dialihkan ke dokter, dan FAQ yang cocok) tidak menghabiskan jatah ini.</p>
        <div className="flex items-end gap-3">
          <div className="w-40"><label className="label">Pertanyaan / hari</label><input className="input" type="number" min="1" max="200" value={limit} onChange={(e) => setLimit(e.target.value)} /></div>
          <button className="btn-primary">Simpan</button>
        </div>
      </form>
      {toastNode}
    </div>
  )
}

/* ---------------------------------- Riwayat ---------------------------------- */
const LOG_FILTERS = [['all', 'Semua'], ['down', '👎 Tidak membantu'], ['emergency', 'Darurat'], ['handoff', 'Dialihkan ke dokter'], ['fail', 'Gagal / ditahan']]
const matchLog = (m, f) => f === 'all' || (f === 'down' && m.feedback === -1) || (f === 'emergency' && m.flags.includes('emergency')) ||
  (f === 'handoff' && m.intent.startsWith('handoff')) || (f === 'fail' && m.flags.some((x) => ['model_error', 'model_blocked', 'guard_fallback', 'quota_error'].includes(x)))

function BotLog() {
  const [rows, setRows] = useState(null)
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')
  useEffect(() => {
    supabase.from('bot_messages').select('id, question, answer, intent, flags, feedback, created_at, profiles(full_name)')
      .order('created_at', { ascending: false }).limit(150).then(({ data, error }) => { if (error) setError(error.message); else setRows(data) })
  }, [])
  const shown = (rows ?? []).filter((m) => matchLog(m, filter))
  return (
    <div>
      <p className="text-body-md text-on-surface-variant">150 percakapan terakhir. Nomor telepon, email, dan angka panjang sudah disamarkan sebelum disimpan. Gunakan untuk memperbaiki FAQ dan info herbal.</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {LOG_FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1.5 text-label-md ${filter === k ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
            {l} <span className="opacity-70">({(rows ?? []).filter((m) => matchLog(m, k)).length})</span>
          </button>
        ))}
      </div>
      {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}
      <div className="mt-4 grid gap-3">
        {rows === null && !error && <p className="card p-8 text-center text-on-surface-variant">Memuat…</p>}
        {rows && shown.length === 0 && <p className="card p-8 text-center text-on-surface-variant">Tidak ada percakapan di kategori ini.</p>}
        {shown.map((m) => (
          <div key={m.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
              <span>{m.profiles?.full_name || 'Pasien'}</span><span>•</span><span>{when(m.created_at)}</span>
              <span className="rounded-full bg-surface-container px-2 py-0.5 text-label-sm">{m.intent}</span>
              {m.flags.filter((x) => x !== 'pii_redacted').map((x) => <span key={x} className="rounded-full bg-tertiary-fixed px-2 py-0.5 text-label-sm text-on-tertiary-fixed-variant">{x}</span>)}
              {m.feedback === 1 && <Icon name="thumb_up" className="ml-auto text-secondary" />}
              {m.feedback === -1 && <Icon name="thumb_down" className="ml-auto text-error" />}
            </div>
            <p className="mt-2 text-label-lg">{m.question}</p>
            <p className="mt-1 whitespace-pre-line rounded-lg bg-surface-container-low p-3 text-body-md">{m.answer}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ChatbotAdmin() {
  const [sub, setSub] = useState('herb')
  const tabs = [['herb', 'Info Herbal', 'spa'], ['faq', 'FAQ', 'help'], ['settings', 'Pengaturan', 'tune'], ['log', 'Riwayat', 'history']]
  return (
    <div className="mt-6">
      <div className="mb-5 flex flex-wrap gap-1 rounded-xl bg-surface-container p-1 sm:inline-flex">
        {tabs.map(([k, l, i]) => (
          <button key={k} onClick={() => setSub(k)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-label-lg ${sub === k ? 'bg-surface-container-lowest text-primary-container shadow-sm' : 'text-on-surface-variant'}`}>
            <Icon name={i} className="!text-lg" /> {l}
          </button>
        ))}
      </div>
      {sub === 'herb' && <HerbManager />}
      {sub === 'faq' && <FaqManager />}
      {sub === 'settings' && <BotSettings />}
      {sub === 'log' && <BotLog />}
    </div>
  )
}
