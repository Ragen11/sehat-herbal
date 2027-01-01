import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, coverUrl } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import DoctorCard from '../components/DoctorCard'
import ActiveOrders from '../components/ActiveOrders'

const HERBS = ['Kunyit Putih', 'Temulawak', 'Jahe Merah', 'Sambiloto']
const ACTIONS = [
  ['/konsultasi', 'forum', 'Konsul Chat', 'from-secondary-container to-secondary-fixed text-on-secondary-fixed'],
  ['/booking', 'event_available', 'Tatap Muka', 'from-tertiary-fixed to-tertiary-fixed-dim text-on-tertiary-fixed'],
  ['/apotek', 'local_pharmacy', 'Beli Herbal', 'from-secondary-fixed to-secondary-container text-on-secondary-fixed'],
  ['/ensiklopedia', 'menu_book', 'Ensiklopedia', 'from-primary-fixed to-primary-fixed-dim text-on-primary-fixed'],
]
const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam' }
const delay = (i) => ({ animationDelay: `${i * 70}ms` })

export default function Home() {
  const { profile } = useAuth()
  const nav = useNavigate()
  const [clinic, setClinic] = useState(null)
  const [articles, setArticles] = useState([])
  const [q, setQ] = useState('')

  useEffect(() => {
    supabase.from('clinic_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setClinic(data))
    supabase.from('disease_articles').select('id, slug, title, category, read_minutes, cover_path')
      .eq('is_published', true).order('created_at', { ascending: false }).limit(4).then(({ data }) => setArticles(data ?? []))
  }, [])

  const search = (e) => { e.preventDefault(); nav(`/ensiklopedia?q=${encodeURIComponent(q)}`) }
  const first = profile?.full_name?.split(' ')[0]
  const open = clinic?.is_accepting_consultation

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-4 pt-2">
      <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-container via-primary to-secondary p-5 text-white shadow-pop">
        <span className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -bottom-10 right-10 h-24 w-24 rounded-full bg-white/10" />
        <Icon name="eco" fill className="pointer-events-none absolute right-4 top-3 animate-float !text-[72px] text-white/20" />
        <p className="relative text-label-md text-white/80">{greet()}</p>
        <h2 className="relative mt-0.5 text-headline-lg">Halo{first ? `, ${first}` : ''}</h2>
        <p className="relative mt-1 max-w-[17rem] text-white/85">Konsultasikan keluhanmu dengan dokter herbal terpercaya.</p>
        <div className="relative mt-4">
          <Link to="/konsultasi" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-label-lg text-primary-container shadow-md transition active:scale-95">
            <Icon name="forum" fill /> Mulai konsultasi
          </Link>
        </div>
        {clinic && (
          <div className="relative mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-3">
            <span className="inline-flex items-center gap-2 text-label-md font-semibold text-white">
              <Icon name={open ? 'stethoscope' : 'event_busy'} className={`!text-[18px] ${open ? 'text-[#8FE3B6]' : 'text-white/60'}`} />
              {open ? 'Dokter tersedia untuk konsultasi' : 'Konsultasi online sedang tutup'}
            </span>
            {open && clinic.fee_chat > 0 && (
              <span className="shrink-0 text-label-sm font-medium text-[#E5C375]">
                {rupiah(clinic.fee_chat)}/sesi
              </span>
            )}
          </div>
        )}
      </section>

      <ActiveOrders />

      <section className="grid grid-cols-4 gap-2">
        {ACTIONS.map(([to, icon, label, tone], i) => (
          <Link key={label} to={to} style={delay(i)} className="animate-fade-up group flex flex-col items-center gap-1.5 text-center text-label-md">
            <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br shadow-card transition duration-200 group-hover:-translate-y-0.5 group-active:scale-90 ${tone}`}><Icon name={icon} fill className="!text-2xl" /></span>{label}
          </Link>
        ))}
      </section>

      <section className="card animate-fade-up p-4" style={delay(2)}>
        <h3 className="flex items-center gap-2 text-headline-sm text-primary-container"><Icon name="search" className="text-secondary" /> Cari solusi penyakit herbal</h3>
        <form onSubmit={search} className="relative mt-3">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
          <input className="input !rounded-full !pl-10" placeholder="Cari keluhan (mis. maag, insomnia)" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {HERBS.map((h) => <Link key={h} to={`/ensiklopedia?q=${encodeURIComponent(h)}`} className="rounded-full bg-secondary-container/50 px-3 py-1.5 text-label-md text-on-secondary-container transition active:scale-95">🌿 {h}</Link>)}
        </div>
      </section>

      {clinic && (
        <div className="animate-fade-up" style={delay(3)}>
          <DoctorCard clinic={clinic}>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-container-low p-3">
              <div><p className="text-body-sm text-on-surface-variant">Biaya konsultasi chat</p><p className="text-label-lg">{rupiah(clinic.fee_chat)} / sesi</p></div>
              <Link to="/konsultasi" className="btn-primary !py-2">Konsultasi</Link>
            </div>
          </DoctorCard>
        </div>
      )}

      {articles.length > 0 && (
        <section className="animate-fade-up" style={delay(4)}>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-headline-sm text-primary-container"><Icon name="spa" fill className="text-secondary" /> Inspirasi sehat alami</h3>
            <Link to="/ensiklopedia" className="text-label-md text-secondary">Lihat semua →</Link>
          </div>
          <div className="no-scrollbar -mx-4 flex snap-x scroll-pl-4 gap-3 overflow-x-auto px-4 pb-2 pt-0.5">
            {articles.map((a) => (
              <Link key={a.id} to={`/ensiklopedia/${a.slug}`} className="card flex w-60 shrink-0 snap-start flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-pop active:scale-[0.98]">
                <div className="grid h-28 shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-secondary-container to-primary-fixed">
                  {a.cover_path ? <img src={coverUrl(a.cover_path)} alt="" className="h-full w-full object-cover" /> : <Icon name="eco" fill className="!text-4xl text-secondary" />}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  {a.category && <p className="mb-0.5 text-label-sm text-secondary">{a.category}</p>}
                  <p className="line-clamp-2 text-label-lg">{a.title}</p>
                  {a.read_minutes && <p className="mt-auto pt-1.5 text-body-sm text-on-surface-variant">Baca {a.read_minutes} menit</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}