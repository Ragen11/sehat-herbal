import { Link, NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon'
import { useAuth } from '../lib/auth'
import { useCart } from '../lib/cart'
import { useUnread } from '../lib/unread'
import BotChat from './BotChat'

const nav = [
  { to: '/', label: 'Beranda', icon: 'spa', end: true },
  { to: '/konsultasi', label: 'Konsultasi', icon: 'forum' },
  { to: '/booking', label: 'Booking', icon: 'event_available' },
  { to: '/apotek', label: 'Apotek', icon: 'local_pharmacy' },
  { to: '/ensiklopedia', label: 'Info', icon: 'menu_book' },
]

export default function Shell() {
  const { session, profile } = useAuth()
  const { count } = useCart()
  const unread = useUnread(session?.user.id)
  const initial = (profile?.full_name || '?').trim()[0]?.toUpperCase()
  return (
    <div className="relative mx-auto min-h-screen w-full max-w-md overflow-x-hidden bg-background shadow-xl shadow-primary-container/5">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-secondary-container/60 via-primary-fixed/20 to-transparent" />
      <header className="relative flex items-center justify-between px-4 pb-1 pt-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-container text-on-primary"><Icon name="eco" fill /></span>
          <span className="text-headline-sm text-primary-container">SehatHerbal</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/keranjang" className="relative rounded-full p-2 hover:bg-surface-container" aria-label="Keranjang">
            <Icon name="shopping_bag" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] text-on-error">{count}</span>}
          </Link>
          <Link to={session ? '/profil' : '/masuk'} className="grid h-9 w-9 place-items-center rounded-full bg-secondary-container text-label-lg text-on-secondary-container" aria-label="Akun">
            {session ? initial : <Icon name="person" />}
          </Link>
        </div>
      </header>
      <main className="relative pb-44"><Outlet /></main>
      <BotChat />
      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto grid max-w-md grid-cols-5 rounded-t-2xl bg-surface-container-lowest pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-8px_rgba(27,67,50,0.18)]">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-label-sm ${isActive ? 'text-primary-container' : 'text-on-surface-variant'}`}>
            {({ isActive }) => (<><span className={`relative grid h-7 w-14 place-items-center rounded-full transition-all duration-300 ${isActive ? 'bg-secondary-container' : ''}`}><Icon name={n.icon} fill={isActive} />{n.to === '/konsultasi' && unread > 0 && <span className="absolute right-0 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] text-on-error">{unread}</span>}</span>{n.label}</>)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}