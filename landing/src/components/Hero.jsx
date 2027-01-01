import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { patientUrl } from '../lib/supabase'
import { rupiah } from '../lib/format'
import { EASE_CINEMA } from './Motion'
import Icon from './Icon'

export default function Hero({ clinic, productCount, loading }) {
  const trackRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end start'],
  })

  // Gerak lensa dolly push-in saat pengguna menggulir meninggalkan babak pembuka
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.15])
  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '6%'])
  const imgOpacity = useTransform(scrollYProgress, [0, 0.78, 1], [1, 0.9, 0.35])
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-14%'])
  const textOpacity = useTransform(scrollYProgress, [0, 0.75, 0.98], [1, 0.95, 0.15])

  const open = clinic?.is_accepting_consultation

  return (
    <section
      id="top"
      ref={trackRef}
      className="relative h-[135vh] min-h-[780px] text-parchment"
    >
      <div className="sticky top-0 flex h-screen min-h-[640px] w-full flex-col justify-between overflow-hidden">
        {/* Fotografi editorial penuh & seimbang kiri-kanan dengan dolly zoom */}
        <motion.div
          style={{ scale: imgScale, y: imgY, opacity: imgOpacity }}
          className="pointer-events-none absolute inset-0 z-0 will-change-transform"
        >
          <img
            src="/images/hero-botanical.jpg"
            alt="Mangkuk daun herbal, kunyit, kayu manis, botol tincture kaca amber, jahe merah, dan lumpang batu di atas meja klinik SehatHerbal"
            className="h-full w-full object-cover object-center"
          />
          {/* Scrim merata & seimbang agar visual kiri-kanan tetap hidup sementara teks tajam terbaca */}
          <div className="absolute inset-0 bg-obsidian/50" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 58% at 50% 48%, rgba(11, 31, 23, 0.56) 0%, rgba(11, 31, 23, 0.14) 100%)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/60" />
        </motion.div>

        {/* Ruang kosong header */}
        <div className="relative z-10 h-[74px]" />

        {/* Narasi Utama — terpusat & seimbang di atas komposisi foto penuh */}
        <motion.div
          style={{ y: textY, opacity: textOpacity }}
          className="container-editorial relative z-10 my-auto py-8 text-center will-change-transform"
        >
          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0, delay: 0.12, ease: EASE_CINEMA }}
            className="display-title mx-auto max-w-4xl text-[44px] text-parchment drop-shadow-[0_4px_24px_rgba(11,31,23,0.55)] sm:text-[64px] lg:text-[80px]"
          >
            Terapi Herbal Modern,{' '}
            <em className="font-normal italic text-gold">Diramu</em> Langsung oleh Dokter.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.28, ease: EASE_CINEMA }}
            className="mx-auto mt-6 max-w-xl text-[16px] leading-[1.7] text-parchment/90 drop-shadow-[0_2px_12px_rgba(11,31,23,0.6)] sm:text-[17px]"
          >
            Konsultasi klinis dari rumah, kunjungan tatap muka terjadwal, hingga peracikan produk
            herbal terkurasi—seluruhnya terhubung dalam satu rekam perawatan yang tenang dan
            terukur.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.4, ease: EASE_CINEMA }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <a
              href={patientUrl('/konsultasi')}
              className="cta-magnetic bg-parchment text-obsidian shadow-editorial hover:bg-gold"
            >
              Mulai Konsultasi
              <Icon name="north_east" className="!text-[18px]" />
            </a>
            <a
              href={patientUrl('/booking')}
              className="cta-magnetic border border-parchment/45 bg-obsidian/35 text-parchment backdrop-blur-sm hover:border-gold hover:bg-obsidian/55 hover:text-gold"
            >
              Jadwalkan Tatap Muka
            </a>
          </motion.div>
        </motion.div>

        {/* Footer metadata editorial di bawah bingkai Hero */}
        <motion.div
          style={{ opacity: textOpacity }}
          className="relative z-10 bg-gradient-to-t from-obsidian via-obsidian/85 to-transparent pb-8 pt-10"
        >
          <div className="container-editorial grid grid-cols-2 gap-6 border-t border-parchment/25 pt-5 sm:grid-cols-4">
            <div>
              <p className="editorial-kicker text-parchment/75">Status Praktik</p>
              <p className="mt-1.5 text-[14px] font-medium text-parchment">
                {loading
                  ? 'Menyelaraskan…'
                  : open
                    ? 'Konsultasi Online Terbuka'
                    : 'Booking Tatap Muka Tersedia'}
              </p>
            </div>
            <div>
              <p className="editorial-kicker text-parchment/75">Biaya Sesi Chat</p>
              <p className="mt-1.5 font-serif text-[17px] text-gold">
                {clinic?.fee_chat > 0 ? `${rupiah(clinic.fee_chat)} / sesi` : 'Transparan di Aplikasi'}
              </p>
            </div>
            <div className="hidden sm:block">
              <p className="editorial-kicker text-parchment/75">Apotek Klinik</p>
              <p className="mt-1.5 text-[14px] font-medium text-parchment">
                {productCount > 0 ? `${productCount} Formula Terkurasi` : 'Herbal Pilihan Dokter'}
              </p>
            </div>
            <div className="hidden items-end justify-end sm:flex">
              <a
                href="#layanan"
                className="group inline-flex items-center gap-2 editorial-kicker text-parchment/85 transition hover:text-gold"
              >
                Gulir Menjelajah
                <Icon
                  name="south"
                  className="!text-[16px] transition-transform duration-300 group-hover:translate-y-1"
                />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
