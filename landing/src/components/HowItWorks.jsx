import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Reveal } from './Motion'

const STEPS = [
  {
    num: 'I',
    title: 'Sampaikan Keluhan',
    desc: 'Mulai sesi chat daring atau pilih jam tatap muka di aplikasi pasien dalam hitungan detik.',
  },
  {
    num: 'II',
    title: 'Analisis & Resep Herbal',
    desc: 'Dokter mengevaluasi keluhan dan meresepkan formulasi herbal sesuai kebutuhan tubuh Anda.',
  },
  {
    num: 'III',
    title: 'Diantar atau Ambil di Klinik',
    desc: 'Pantau penyiapan hingga pengiriman secara transparan, atau ambil langsung tanpa biaya ongkir.',
  },
]

/**
 * Jembatan kamera sinematik:
 * Bingkai fotografi apotek mengembang mulus dari lebar editorial ke full-bleed saat warna latar
 * bermorfosis dari pasir hangat menuju hutan gelap — menghilangkan hard cut sepenuhnya.
 */
export default function HowItWorks() {
  const bridgeRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: bridgeRef,
    offset: ['start end', 'end start'],
  })

  const width = useTransform(scrollYProgress, [0.05, 0.48], ['88%', '100%'])
  const borderRadius = useTransform(scrollYProgress, [0.05, 0.48], [24, 0])
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.18, 1.0])

  return (
    <section ref={bridgeRef} className="relative py-16 sm:py-24">
      <div className="flex justify-center">
        <motion.div
          style={{ width, borderRadius }}
          className="relative min-h-[540px] overflow-hidden bg-forest text-parchment shadow-editorial will-change-transform sm:min-h-[640px]"
        >
          <motion.img
            src="/images/apothecary-craft.jpg"
            alt="Botol kaca amber tincture herbal, irisan temulawak kering, kayu manis, dan kapulaga di atas batu travertine"
            style={{ scale: imgScale }}
            className="absolute inset-0 h-full w-full object-cover will-change-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/80 to-forest/50" />

          <div className="container-editorial relative flex min-h-[540px] flex-col justify-between py-14 sm:min-h-[640px] sm:py-20">
            <Reveal className="max-w-2xl">
              <p className="editorial-kicker text-gold">03 — Alur Perawatan</p>
              <h2 className="display-title mt-4 text-[34px] text-parchment sm:text-[50px]">
                Dari keluhan pertama hingga{' '}
                <em className="font-normal italic text-gold">racikan tiba di rumah</em>.
              </h2>
            </Reveal>

            <div className="mt-12 grid gap-8 border-t border-parchment/20 pt-8 md:grid-cols-3 md:gap-10">
              {STEPS.map((s, idx) => (
                <Reveal key={s.num} delay={idx * 0.1}>
                  <span className="font-serif text-[28px] italic text-gold">{s.num}.</span>
                  <h3 className="mt-2 font-serif text-[23px] text-parchment">{s.title}</h3>
                  <p className="mt-2 text-[14px] leading-[1.7] text-parchment/85">{s.desc}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
