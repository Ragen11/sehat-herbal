import { NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon'
import { useAuth } from '../lib/auth'
import { useUnread } from '../lib/unread'

const nav = [
  { to: '/', label: 'Overview & Laporan', icon: 'monitoring', end: true },
  { to: '/chat', label: 'Chat & Konsultasi', icon: 'forum' },
  { to: '/booking', label: 'Booking Offline', icon: 'event_available' },
  { to: '/produk', label: 'Produk & Stok', icon: 'inventory_2' },
  { to: '/pengaturan', label: 'Pengaturan Klinik', icon: 'settings' },
]

export default function Layout() {
  const { profile, signOut } = useAuth()
  const unread = useUnread(profile?.id)
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-surface-container-lowest p-4 shadow-[4px_0_24px_-12px_rgba(27,67,50,0.15)] md:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-container text-on-primary">
            <Icon name="eco" fill />
          </div>
          <div>
            <p className="text-headline-sm leading-5 text-primary-container">SehatHerbal</p>
            <p className="text-label-sm uppercase text-on-surface-variant">Klinik Botanical</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-label-lg transition ${
                  isActive ? 'bg-primary-container text-on-primary shadow-sm' : 'text-on-surface-variant hover:bg-surface-container-low'}`}>
              <Icon name={n.icon} /> {n.label}
              {n.to === '/chat' && unread > 0 && <span className="ml-auto rounded-full bg-error px-1.5 text-label-sm text-on-error">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="rounded-xl bg-surface-container-low p-3">
          <p className="truncate text-label-lg">{profile?.full_name || 'Admin'}</p>
          <button onClick={signOut} className="mt-1 flex items-center gap-1 text-label-md text-error">
            <Icon name="logout" className="!text-base" /> Keluar
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Navigasi ringkas untuk layar kecil */}
        <header className="flex items-center gap-2 bg-surface-container-lowest p-2 shadow-card md:hidden">
          <nav className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-label-md ${isActive ? 'bg-primary-container text-on-primary' : 'text-on-surface-variant'}`}>
                <Icon name={n.icon} className="!text-base" /> {n.label}
                {n.to === '/chat' && unread > 0 && (
                  <span className="ml-0.5 rounded-full bg-error px-1.5 text-label-sm text-on-error">{unread}</span>
                )}
              </NavLink>
            ))}
          </nav>
          <button onClick={signOut} className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-label-md text-error hover:bg-error-container/50" aria-label="Keluar">
            <Icon name="logout" className="!text-base" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </header>
        <main className="mx-auto max-w-7xl p-5 md:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
