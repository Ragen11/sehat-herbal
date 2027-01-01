import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import Lenis from 'lenis'

const CameraContext = createContext({
  isDarkHeader: true,
})

export const useCamera = () => useContext(CameraContext)

/**
 * Jembatan transisi organik antar-babak:
 * Menghilangkan hard cut dengan gradasi multi-titik yang halus di zona bernapas antar section,
 * sehingga warna latar di belakang teks setiap babak tetap 100% solid & kontras tinggi.
 */
export function CameraDissolve({ from, to, via, height = 'h-32 sm:h-44' }) {
  const stops = via
    ? `${from} 0%, ${via} 52%, ${to} 100%`
    : `${from} 0%, ${to} 100%`

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full ${height}`}
      style={{ background: `linear-gradient(to bottom, ${stops})` }}
    />
  )
}

/**
 * Mesin kamera sinematik:
 * - Lenis untuk gerak scroll berinersia halus
 * - Deteksi otomatis tema babak di bawah Navbar (dark/light) dengan akurasi real-time
 * - Hairline progress bar di tepi kanan desktop
 */
export default function CameraStage({ children }) {
  const contentRef = useRef(null)
  const [isDarkHeader, setIsDarkHeader] = useState(true)

  const { scrollYProgress } = useScroll()
  const smooth = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 28,
    restDelta: 0.0005,
  })
  const scaleY = useTransform(smooth, [0, 1], [0, 1])

  useEffect(() => {
    const updateHeaderTone = () => {
      const root = contentRef.current
      if (!root) return
      const bands = root.querySelectorAll('[data-stage-tone]')
      const probeY = 44 // tepat di tengah tinggi navbar
      for (const el of bands) {
        const rect = el.getBoundingClientRect()
        if (rect.top <= probeY && rect.bottom > probeY) {
          setIsDarkHeader(el.getAttribute('data-stage-tone') !== 'light')
          return
        }
      }
    }

    updateHeaderTone()
    window.addEventListener('scroll', updateHeaderTone, { passive: true })
    window.addEventListener('resize', updateHeaderTone)
    const timer = setTimeout(updateHeaderTone, 500)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', updateHeaderTone)
      window.removeEventListener('resize', updateHeaderTone)
    }
  }, [])

  // Inisialisasi Lenis smooth scroll
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
    })

    let rafId = 0
    function raf(time) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    const onAnchorClick = (e) => {
      const link = e.target.closest('a[href^="#"]')
      if (!link) return
      const id = link.getAttribute('href')
      if (!id || id === '#') return
      const target = document.querySelector(id)
      if (target) {
        e.preventDefault()
        lenis.scrollTo(target, { offset: -20, duration: 1.3 })
      }
    }
    document.addEventListener('click', onAnchorClick)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('click', onAnchorClick)
      lenis.destroy()
    }
  }, [])

  return (
    <CameraContext.Provider value={{ isDarkHeader }}>
      {/* Grain film 35mm halus di seluruh kanvas */}
      <div className="film-grain" aria-hidden="true" />

      {/* Indikator kedalaman kamera arsitektural di tepi kanan */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed right-4 top-1/2 z-40 hidden h-28 w-[2px] -translate-y-1/2 overflow-hidden rounded-full transition-colors duration-500 lg:block ${
          isDarkHeader ? 'bg-parchment/20' : 'bg-ink/20'
        }`}
      >
        <motion.div
          style={{ scaleY, transformOrigin: 'top' }}
          className={`h-full w-full transition-colors duration-500 ${
            isDarkHeader ? 'bg-gold' : 'bg-clay'
          }`}
        />
      </div>

      <div ref={contentRef} className="relative z-10">
        {children}
      </div>
    </CameraContext.Provider>
  )
}
