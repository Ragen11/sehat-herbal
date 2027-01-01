import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { coverUrl, patientUrl } from '../lib/supabase'
import { EASE_CINEMA, Reveal } from './Motion'
import Icon from './Icon'

export default function KnowledgeSection({ articles, herbs, loading }) {
  const [selectedHerbId, setSelectedHerbId] = useState(null)
  const activeHerb =
    herbs.find((h) => h.id === selectedHerbId) ?? (herbs.length > 0 ? herbs[0] : null)

  const leadArticle = articles[0] ?? null
  const secondaryArticles = articles.slice(1, 4)

  return (
    <section id="edukasi" className="relative py-24 text-ink sm:py-36">
      <div className="container-editorial">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal className="max-w-2xl">
            <p className="editorial-kicker text-clay">05 — Monograf & Jurnal Herbal</p>
            <h2 className="display-title mt-4 text-[36px] text-obsidian sm:text-[54px]">
              Pengetahuan botani yang{' '}
              <em className="font-normal italic text-moss">ditinjau dokter</em>.
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <a
              href={patientUrl('/ensiklopedia')}
              className="group inline-flex items-center gap-2 border-b border-ink/35 pb-1.5 text-[14px] font-semibold text-ink transition hover:border-clay hover:text-clay"
            >
              Buka seluruh ensiklopedia
              <Icon name="north_east" className="!text-[17px]" />
            </a>
          </Reveal>
        </div>

        {/* Bagian A: Monograf Interaktif dari herb_info (is_reviewed = true) */}
        {herbs.length > 0 && (
          <div className="mt-14 grid gap-10 border-t border-ink/15 pt-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <p className="editorial-kicker text-muted">Indeks Bahan Terkurasi</p>
              <ul className="mt-4 border-t border-ink/15">
                {herbs.map((h) => {
                  const active = activeHerb?.id === h.id
                  return (
                    <li key={h.id} className="border-b border-ink/10">
                      <button
                        type="button"
                        onClick={() => setSelectedHerbId(h.id)}
                        className="flex w-full items-baseline justify-between gap-4 py-3.5 text-left transition"
                      >
                        <span
                          className={`font-serif text-[22px] transition-colors sm:text-[26px] ${
                            active ? 'text-clay' : 'text-ink/75 hover:text-obsidian'
                          }`}
                        >
                          {h.name}
                        </span>
                        {h.latin_name && (
                          <span className="truncate text-[13px] italic text-muted">
                            {h.latin_name}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="lg:pt-6">
              <AnimatePresence mode="wait">
                {activeHerb && (
                  <motion.div
                    key={activeHerb.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4, ease: EASE_CINEMA }}
                    className="border-l-2 border-moss pl-6 sm:pl-9"
                  >
                    <p className="editorial-kicker text-moss">Catatan Monograf</p>
                    <h3 className="mt-2 font-serif text-[34px] leading-tight text-obsidian sm:text-[42px]">
                      {activeHerb.name}
                    </h3>
                    {activeHerb.latin_name && (
                      <p className="mt-1 font-serif text-[19px] italic text-muted">
                        {activeHerb.latin_name}
                      </p>
                    )}

                    <p className="mt-6 text-[16px] leading-[1.8] text-ink">
                      {activeHerb.traditional_uses}
                    </p>

                    <div className="mt-7 grid gap-5 border-t border-ink/15 pt-6 sm:grid-cols-2">
                      {activeHerb.parts_used && (
                        <div>
                          <p className="editorial-kicker text-muted">Bagian yang Digunakan</p>
                          <p className="mt-1.5 text-[15px] text-ink">{activeHerb.parts_used}</p>
                        </div>
                      )}
                      {activeHerb.preparation && (
                        <div>
                          <p className="editorial-kicker text-muted">Pengolahan Umum</p>
                          <p className="mt-1.5 text-[15px] text-ink">{activeHerb.preparation}</p>
                        </div>
                      )}
                    </div>

                    {activeHerb.cautions && (
                      <div className="mt-6 border-l-2 border-clay bg-clay/[0.06] px-4 py-3.5">
                        <p className="editorial-kicker text-clay">Perhatian Klinis</p>
                        <p className="mt-1 text-[14px] leading-relaxed text-ink/85">
                          {activeHerb.cautions}
                        </p>
                      </div>
                    )}

                    <a
                      href={
                        activeHerb.article_slug
                          ? patientUrl(`/ensiklopedia/${activeHerb.article_slug}`)
                          : patientUrl(`/ensiklopedia?q=${encodeURIComponent(activeHerb.name)}`)
                      }
                      className="group mt-7 inline-flex items-center gap-2 text-[14px] font-semibold text-clay hover:text-obsidian"
                    >
                      Baca kajian lengkap di Ensiklopedia
                      <Icon
                        name="arrow_forward"
                        className="!text-[18px] transition-transform group-hover:translate-x-1"
                      />
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Bagian B: Jurnal Artikel Edukasi dari disease_articles */}
        <div className="mt-20 border-t border-ink/15 pt-14">
          <div className="flex items-baseline justify-between">
            <p className="editorial-kicker text-clay">Artikel Terbaru</p>
            <span className="text-[12px] tracking-[0.12em] text-muted">EDISI KLINIK</span>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  <div className="skeleton-warm aspect-[16/10] w-full rounded-[4px]" />
                  <div className="skeleton-warm mt-4 h-6 w-4/5 rounded" />
                </div>
              ))}
            </div>
          ) : !leadArticle ? (
            <p className="mt-8 text-[15px] text-muted">
              Artikel edukasi terbaru dapat dibaca langsung melalui menu Ensiklopedia di aplikasi
              pasien.
            </p>
          ) : (
            <div className="mt-8 grid gap-12">
              {/* Artikel utama lebar */}
              <Reveal>
                <a
                  href={patientUrl(`/ensiklopedia/${leadArticle.slug}`)}
                  className="group grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center"
                >
                  <div className="aspect-[16/10] overflow-hidden rounded-[4px] bg-sand">
                    {leadArticle.cover_path ? (
                      <img
                        src={coverUrl(leadArticle.cover_path)}
                        alt={leadArticle.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <img
                        src="/images/hero-botanical.jpg"
                        alt={leadArticle.title}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-clay">
                      <span>{leadArticle.category || 'Edukasi'}</span>
                      {leadArticle.read_minutes && (
                        <>
                          <span className="opacity-35">/</span>
                          <span className="text-muted">Baca {leadArticle.read_minutes} menit</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-3 font-serif text-[30px] leading-[1.15] text-obsidian transition-colors group-hover:text-clay sm:text-[38px]">
                      {leadArticle.title}
                    </h3>
                    {leadArticle.summary && (
                      <p className="mt-4 line-clamp-3 text-[15px] leading-[1.75] text-muted">
                        {leadArticle.summary}
                      </p>
                    )}
                    <span className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold text-ink transition group-hover:text-clay">
                      Baca selengkapnya
                      <Icon name="arrow_forward" className="!text-[17px]" />
                    </span>
                  </div>
                </a>
              </Reveal>

              {/* Artikel pendukung */}
              {secondaryArticles.length > 0 && (
                <div className="grid gap-8 border-t border-ink/15 pt-10 md:grid-cols-3">
                  {secondaryArticles.map((a, idx) => (
                    <Reveal key={a.id} delay={idx * 0.08}>
                      <a
                        href={patientUrl(`/ensiklopedia/${a.slug}`)}
                        className="group block"
                      >
                        <div className="aspect-[16/10] overflow-hidden rounded-[4px] bg-sand">
                          {a.cover_path ? (
                            <img
                              src={coverUrl(a.cover_path)}
                              alt={a.title}
                              loading="lazy"
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <img
                              src="/images/apothecary-craft.jpg"
                              alt={a.title}
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          )}
                        </div>
                        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-moss">
                          {a.category || 'Panduan Herbal'}
                          {a.read_minutes ? ` · ${a.read_minutes} mnt` : ''}
                        </p>
                        <h4 className="mt-2 font-serif text-[22px] leading-snug text-obsidian transition-colors group-hover:text-clay">
                          {a.title}
                        </h4>
                        {a.summary && (
                          <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-muted">
                            {a.summary}
                          </p>
                        )}
                      </a>
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
