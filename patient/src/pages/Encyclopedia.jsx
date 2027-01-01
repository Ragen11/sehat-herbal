import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { supabase, coverUrl } from '../lib/supabase'
import Icon from '../components/Icon'
import { Empty, Loading, TopBar } from '../components/ui'

export function ArticleList() {
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState(null)
  const q = params.get('q') || ''

  useEffect(() => {
    supabase.from('disease_articles').select('id, slug, title, category, summary, read_minutes, cover_path')
      .eq('is_published', true).order('created_at', { ascending: false }).then(({ data }) => setItems(data ?? []))
  }, [])

  const shown = useMemo(() => (items ?? []).filter((a) =>
    !q || `${a.title} ${a.category ?? ''} ${a.summary ?? ''}`.toLowerCase().includes(q.toLowerCase())), [items, q])

  return (
    <div className="px-4 pt-2">
      <h1 className="text-headline-md text-primary-container">Ensiklopedia herbal</h1>
      <p className="text-on-surface-variant">Informasi penyakit dan bahan herbal.</p>
      <div className="relative mt-3">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
        <input className="input !pl-10" placeholder="Cari keluhan atau bahan herbal" value={q}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
      </div>
      {items === null ? <Loading /> : shown.length === 0 ? <Empty icon="menu_book">Artikel tidak ditemukan.</Empty> : (
        <div className="mt-4 grid gap-3">
          {shown.map((a) => (
            <Link key={a.id} to={`/ensiklopedia/${a.slug}`} className="card flex gap-3 overflow-hidden p-3">
              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary-container/50">
                {a.cover_path ? <img src={coverUrl(a.cover_path)} alt="" className="h-full w-full object-cover" /> : <Icon name="eco" className="!text-3xl text-secondary" />}
              </div>
              <div className="min-w-0">
                {a.category && <p className="text-label-sm text-secondary">{a.category}</p>}
                <p className="line-clamp-2 text-label-lg">{a.title}</p>
                {a.summary && <p className="line-clamp-2 text-body-sm text-on-surface-variant">{a.summary}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function ArticleDetail() {
  const { slug } = useParams()
  const [a, setA] = useState(undefined)
  useEffect(() => {
    supabase.from('disease_articles').select('*').eq('slug', slug).eq('is_published', true).maybeSingle().then(({ data }) => setA(data))
  }, [slug])

  if (a === undefined) return <><TopBar title="Artikel" /><Loading /></>
  if (!a) return <><TopBar title="Artikel" /><Empty>Artikel tidak ditemukan.</Empty></>
  return (
    <div>
      <TopBar title="Artikel" />
      {a.cover_path && <img src={coverUrl(a.cover_path)} alt="" className="h-48 w-full object-cover" />}
      <article className="px-4 pb-8 pt-4">
        {a.category && <p className="text-label-sm uppercase text-secondary">{a.category}</p>}
        <h2 className="text-headline-lg">{a.title}</h2>
        {a.read_minutes && <p className="text-body-sm text-on-surface-variant">Baca {a.read_minutes} menit</p>}
        <div className="mt-4 grid gap-3 text-body-lg text-on-surface">
          {a.content.split(/\n{2,}/).map((p, i) => p.startsWith('## ')
            ? <h3 key={i} className="mt-2 text-headline-sm text-primary-container">{p.slice(3)}</h3>
            : <p key={i} className="whitespace-pre-line">{p}</p>)}
        </div>
        <Link to="/konsultasi" className="btn-primary mt-6 w-full">Konsultasikan dengan dokter</Link>
      </article>
    </div>
  )
}
