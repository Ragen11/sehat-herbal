import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { patientUrl } from '../lib/supabase'
import { waNumber } from '../lib/format'
import { EASE_CINEMA, Reveal } from './Motion'
import Icon from './Icon'

export default function FaqSection({ faqs, clinic }) {
  const [openId, setOpenId] = useState(faqs[0]?.id ?? null)
  const wa = waNumber(clinic?.whatsapp)

  return (
    <section id="faq" className="relative pb-16 pt-28 text-parchment sm:pb-24 sm:pt-36">
      <div className="container-editorial grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-20">
        <Reveal>
          <p className="editorial-kicker text-gold">06 — Pertanyaan Umum</p>
          <h2 className="display-title mt-4 text-[34px] text-parchment sm:text-[48px]">
            Hal yang sering ditanyakan pasien.
          </h2>
          <p className="mt-4 text-[15px] leading-[1.75] text-parchment/85">
            Butuh penjelasan lebih lanjut mengenai keluhan atau layanan? Anda dapat langsung
            memulai konsultasi atau menghubungi klinik kami.
          </p>
          <div className="mt-7 flex flex-wrap gap-5">
            <a
              href={patientUrl('/konsultasi')}
              className="inline-flex items-center gap-2 border-b border-gold pb-1 text-[14px] font-semibold text-gold transition hover:text-parchment"
            >
              Mulai Konsultasi
              <Icon name="north_east" className="!text-[16px]" />
            </a>
            {wa && (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border-b border-parchment/30 pb-1 text-[14px] font-medium text-parchment/80 transition hover:border-parchment hover:text-parchment"
              >
                WhatsApp Klinik
              </a>
            )}
          </div>
        </Reveal>

        <div className="border-t border-parchment/20">
          {faqs.map((item, idx) => {
            const id = item.id ?? idx
            const expanded = openId === id
            return (
              <div key={id} className="border-b border-parchment/15">
                <button
                  type="button"
                  onClick={() => setOpenId(expanded ? null : id)}
                  aria-expanded={expanded}
                  className="flex w-full items-baseline justify-between gap-6 py-6 text-left"
                >
                  <span
                    className={`font-serif text-[21px] leading-snug transition-colors sm:text-[24px] ${
                      expanded ? 'text-gold' : 'text-parchment hover:text-gold'
                    }`}
                  >
                    {item.question}
                  </span>
                  <motion.span
                    animate={{ rotate: expanded ? 45 : 0 }}
                    transition={{ duration: 0.3, ease: EASE_CINEMA }}
                    className="shrink-0 text-gold"
                  >
                    <Icon name="add" className="!text-[22px]" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE_CINEMA }}
                      className="overflow-hidden"
                    >
                      <p className="whitespace-pre-line pb-6 pr-8 text-[15px] leading-[1.8] text-parchment/85">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
