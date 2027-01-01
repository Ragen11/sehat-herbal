import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { patientUrl } from '../lib/supabase'
import { useCamera } from './CameraStage'
import { EASE_CINEMA } from './Motion'
import Icon from './Icon'

const LINKS = [
  { href: '#layanan', label: 'Layanan' },
  { href: '#dokter', label: 'Dokter' },
  { href: '#apotek', label: 'Apotek' },
  { href: '#edukasi', label: 'Monograf' },
  { href: '#faq', label: 'FAQ' },
]

export default function Navbar({ clinic }) {
  const { isDarkHeader } = useCamera()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const brand = clinic?.clinic_name || 'SehatHerbal'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toneText = isDarkHeader ? 'text-parchment' : 'text-ink'
  const toneSub = isDarkHeader
    ? 'text-parchment/85 hover:text-gold'
    : 'text-ink/80 hover:text-clay'
  const barBg = scrolled
    ? isDarkHeader
      ? 'bg-obsidian/85 backdrop-blur-md border-parchment/15'
      : 'bg-limestone/90 backdrop-blur-md border-ink/15'
    : isDarkHeader
      ? 'bg-gradient-to-b from-obsidian/70 to-transparent border-transparent'
      : 'bg-gradient-to-b from-limestone/80 to-transparent border-transparent'

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${barBg} ${toneText}`}
      >
        <div className="container-editorial flex h-[74px] items-center justify-between gap-6">
          <a href="#top" className="group flex shrink-0 items-baseline gap-2.5 whitespace-nowrap">
            <span className="font-serif text-[23px] font-medium tracking-[-0.02em]">{brand}</span>
            <span
              className={`hidden text-[10px] font-semibold uppercase tracking-[0.22em] sm:inline ${
                isDarkHeader ? 'text-gold' : 'text-clay font-bold'
              }`}
            >
              Klinik Herbal
            </span>
          </a>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className={`text-[13px] font-medium tracking-[0.02em] transition-colors duration-200 ${toneSub}`}
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-5 lg:flex">
            <a
              href={patientUrl('/masuk')}
              className={`text-[13px] font-medium tracking-[0.02em] transition-colors ${toneSub}`}
            >
              Masuk
            </a>
            <a
              href={patientUrl('/konsultasi')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold transition-all duration-300 ${
                isDarkHeader
                  ? 'bg-parchment text-obsidian hover:bg-gold hover:text-obsidian'
                  : 'bg-obsidian text-parchment hover:bg-clay'
              }`}
            >
              Konsultasi
              <Icon name="north_east" className="!text-[16px]" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center lg:hidden"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
          >
            <Icon name={open ? 'close' : 'menu'} className="!text-[24px]" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.4, ease: EASE_CINEMA }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-obsidian px-6 pb-10 pt-24 text-parchment lg:hidden"
          >
            <nav className="grid gap-1 border-t border-parchment/20 pt-4" aria-label="Menu mobile">
              {LINKS.map((l, idx) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline justify-between border-b border-parchment/15 py-4 font-serif text-3xl text-parchment transition hover:text-gold"
                >
                  <span>{l.label}</span>
                  <span className="font-sans text-xs tracking-[0.2em] text-parchment/70">
                    0{idx + 1}
                  </span>
                </a>
              ))}
            </nav>

            <div className="grid gap-3">
              <a
                href={patientUrl('/konsultasi')}
                className="cta-magnetic w-full bg-parchment text-obsidian hover:bg-gold"
              >
                Mulai Konsultasi Online
                <Icon name="north_east" className="!text-[18px]" />
              </a>
              <a
                href={patientUrl('/masuk')}
                className="cta-magnetic w-full border border-parchment/35 text-parchment"
              >
                Masuk ke Akun Pasien
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
