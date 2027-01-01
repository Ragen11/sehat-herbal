import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

export const EASE_CINEMA = [0.22, 1, 0.36, 1]

/**
 * Ungkap teks editorial yang naik mulus saat kamera mendekat.
 * Menggunakan amount: 'some' agar elemen tinggi di mobile tidak pernah tertahan di opacity 0.
 */
export function Reveal({ children, delay = 0, className = '', y = 24 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.78, delay, ease: EASE_CINEMA }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Bingkai fotografi dengan gerak lensa paralaks (dolly zoom + geser kedalaman) saat di-scroll.
 */
export function ParallaxImage({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  speed = 36,
  zoom = [1.14, 1.02],
}) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [-speed, speed])
  const scale = useTransform(scrollYProgress, [0, 1], zoom)

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        style={{ y, scale }}
        className={`h-full w-full object-cover will-change-transform ${imgClassName}`}
      />
    </div>
  )
}

/**
 * Pergeseran kedalaman halus antar kolom untuk rasa ruang 3D saat menggulir.
 */
export function DepthDrift({ children, offset = 28, className = '' }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset])

  return (
    <motion.div ref={ref} style={{ y }} className={`will-change-transform ${className}`}>
      {children}
    </motion.div>
  )
}
