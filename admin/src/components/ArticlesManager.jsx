import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, coverUrl } from '../lib/supabase'
import Icon from './Icon'
import PhotoPicker from './PhotoPicker'

const MAX_MB = 3
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

function ArticleForm({ article, onClose, onSaved }) {
  const isNew = !article
  const [f, setF] = useState({
    title: article?.title ?? '', slug: article?.slug ?? '', category: article?.category ?? '',
    summary: article?.summary ?? '', content: article?.content ?? '', read_minutes: article?.read_minutes ?? '',
    is_published: article?.is_published ?? false,
  })
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(article?.cover_path ? coverUrl(article.cover_path) : null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setTitle = (e) => setF({ ...f, title: e.target.value, slug: slugTouched ? f.slug : slugify(e.target.value) })

  const onPhoto = ({ file, url }) => { setError(''); setFile(file); setPreview(url) }

  async function submit(e) {
    e.preventDefault()
    const slug = slugify(f.slug)
    if (!slug) return setError('Alamat artikel (slug) tidak valid.')
    setBusy(true); setError('')
    try {
      const id = article?.id ?? crypto.randomUUID()
      let cover = article?.cover_path ?? null
      if (file) {
        const path = `articles/${id}-${Date.now()}.${EXT[file.type]}`
        const up = await supabase.storage.from('article-covers').upload(path, file, { contentType: file.type })
        if (up.error) throw up.error
        if (cover) await supabase.storage.from('article-covers').remove([cover])
        cover = path
      }
      const words = f.content.trim().split(/\s+/).filter(Boolean).length
      const { error } = await supabase.from('disease_articles').upsert({
        id, slug, title: f.title.trim(), category: f.category.trim() || null, summary: f.summary.trim() || null,
        content: f.content, cover_path: cover, is_published: f.is_published,
        read_minutes: Number(f.read_minutes) || Math.max(1, Math.ceil(words / 200)),
      })
      if (error) throw error
      onSaved(isNew ? 'Artikel ditambahkan' : 'Artikel disimpan')
    } catch (err) {
      setError(err.code === '23505' ? 'Alamat artikel (slug) sudah dipakai artikel lain.' : err.message || 'Terjadi kesalahan')
    } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-inverse-surface/50 p-4">
      <form onSubmit={submit} className="card my-8 w-full max-w-3xl p-6 shadow-pop">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-headline-md text-primary-container">{isNew ? 'Tambah Artikel' : 'Edit Artikel'}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-surface-container" aria-label="Tutup"><Icon name="close" /></button>
        </div>
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div>
            <span className="label">Foto sampul</span>
            <PhotoPicker preview={preview} shape="wide" emptyText="Unggah" onChange={onPhoto} onError={setError} />
          </div>
          <div className="grid content-start gap-4">
            <div><label className="label">Judul *</label><input className="input" required value={f.title} onChange={setTitle} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Kategori</label>
                <input className="input" list="article-cats" value={f.category} onChange={set('category')} />
                <datalist id="article-cats"><option value="Bahan Herbal" /><option value="Penyakit" /><option value="Gaya Hidup" /></datalist></div>
              <div><label className="label">Alamat artikel (slug) *</label>
                <input className="input font-mono" required value={f.slug} onChange={(e) => { setSlugTouched(true); setF({ ...f, slug: e.target.value }) }} /></div>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-4">
          <div><label className="label">Ringkasan (tampil di daftar)</label><input className="input" value={f.summary} onChange={set('summary')} /></div>
          <div>
            <label className="label">Isi artikel *</label>
            <textarea className="input" rows="12" required value={f.content} onChange={set('content')} />
            <p className="mt-1 text-body-sm text-on-surface-variant">Pisahkan paragraf dengan satu baris kosong. Awali paragraf dengan <code>## </code> untuk membuat judul bagian.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-[160px_1fr] sm:items-end">
            <div><label className="label">Lama baca (menit)</label><input className="input" type="number" min="1" placeholder="otomatis" value={f.read_minutes} onChange={set('read_minutes')} /></div>
            <label className="flex items-center gap-2 pb-2.5 text-label-lg"><input type="checkbox" checked={f.is_published} onChange={set('is_published')} className="h-4 w-4 accent-secondary" /> Terbitkan (tampil di aplikasi pasien)</label>
          </div>
        </div>
        {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-label-md text-on-error-container">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    </div>
  )
}

export default function ArticlesManager() {
  const [items, setItems] = useState(null)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('disease_articles').select('*').order('created_at', { ascending: false })
    if (error) setError(error.message); else { setItems(data); setError('') }
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) } }, [toast])

  const shown = useMemo(() => (items ?? []).filter((a) => !q || `${a.title} ${a.category ?? ''}`.toLowerCase().includes(q.toLowerCase())), [items, q])

  async function togglePublish(a) {
    setItems((l) => l.map((x) => (x.id === a.id ? { ...x, is_published: !a.is_published } : x)))
    const { error } = await supabase.from('disease_articles').update({ is_published: !a.is_published }).eq('id', a.id)
    if (error) { setToast('Gagal: ' + error.message); load() }
  }
  async function remove(a) {
    if (!window.confirm(`Hapus artikel "${a.title}"?`)) return
    const { error } = await supabase.from('disease_articles').delete().eq('id', a.id)
    if (error) return setToast('Gagal menghapus: ' + error.message)
    if (a.cover_path) await supabase.storage.from('article-covers').remove([a.cover_path])
    setToast('Artikel dihapus'); load()
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
          <input className="input !pl-10" placeholder="Cari artikel" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={() => setEditing('new')}><Icon name="add" /> Tambah Artikel</button>
      </div>
      {error && <p className="mt-4 rounded-xl bg-error-container p-3 text-on-error-container">{error}</p>}
      <div className="mt-4 grid gap-3">
        {items === null && <p className="card p-10 text-center text-on-surface-variant">Memuat…</p>}
        {items && shown.length === 0 && <p className="card p-10 text-center text-on-surface-variant">{items.length ? 'Tidak ada artikel yang cocok.' : 'Belum ada artikel. Klik "Tambah Artikel" untuk memulai.'}</p>}
        {shown.map((a) => (
          <div key={a.id} className="card flex flex-wrap items-center gap-4 p-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary-container/50">
              {a.cover_path ? <img src={coverUrl(a.cover_path)} alt="" className="h-full w-full object-cover" /> : <Icon name="eco" className="!text-3xl text-secondary" />}
            </div>
            <div className="min-w-0 flex-1">
              {a.category && <p className="text-label-sm uppercase text-secondary">{a.category}</p>}
              <p className="truncate text-label-lg">{a.title}</p>
              <p className="truncate text-body-sm text-on-surface-variant">{a.summary || '—'}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-2 py-0.5 text-label-sm ${a.is_published ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container text-on-surface-variant'}`}>{a.is_published ? 'Terbit' : 'Draf'}</span>
              <button role="switch" aria-checked={a.is_published} aria-label="Terbitkan" onClick={() => togglePublish(a)}
                className={`relative h-6 w-11 rounded-full transition ${a.is_published ? 'bg-secondary' : 'bg-outline-variant'}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${a.is_published ? 'left-5' : 'left-0.5'}`} />
              </button>
              <button className="rounded-lg p-2 hover:bg-surface-container" onClick={() => setEditing(a)} aria-label="Edit"><Icon name="edit" /></button>
              <button className="rounded-lg p-2 text-error hover:bg-error-container" onClick={() => remove(a)} aria-label="Hapus"><Icon name="delete" /></button>
            </div>
          </div>
        ))}
      </div>
      {editing && <ArticleForm article={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setToast(m); load() }} />}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{toast}</div>}
    </div>
  )
}
