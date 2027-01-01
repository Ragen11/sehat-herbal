import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { patientUrl, productImageUrl } from '../lib/supabase'
import { rupiah } from '../lib/format'
import { DepthDrift, EASE_CINEMA, Reveal } from './Motion'
import Icon from './Icon'

export default function ProductsSection({ products, categories, loading }) {
  const [cat, setCat] = useState('')

  const shown = useMemo(() => {
    const filtered = cat ? products.filter((p) => p.category_id === cat) : products
    return filtered.slice(0, 6)
  }, [products, cat])

  return (
    <section id="apotek" className="relative py-20 text-parchment sm:py-32">
      <div className="container-editorial">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal className="max-w-2xl">
            <p className="editorial-kicker text-gold">04 — Apotek Klinik</p>
            <h2 className="display-title mt-4 text-[36px] text-parchment sm:text-[54px]">
              Formulasi herbal pilihan,{' '}
              <em className="font-normal italic text-gold">dikurasi dokter</em>.
            </h2>
          </Reveal>

          <Reveal delay={0.12}>
            <a
              href={patientUrl('/apotek')}
              className="group inline-flex items-center gap-2 border-b border-gold/50 pb-1.5 text-[14px] font-semibold text-gold transition hover:border-parchment hover:text-parchment"
            >
              Lihat seluruh katalog apotek
              <Icon
                name="north_east"
                className="!text-[17px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </a>
          </Reveal>
        </div>

        {/* Tab kategori bergaris bawah (tanpa pill bubble AI slop) */}
        {categories.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-b border-parchment/15 pb-3">
            {[{ id: '', name: 'Semua Formula' }, ...categories].map((c) => {
              const active = cat === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`relative pb-2 text-[14px] font-medium transition-colors ${
                    active ? 'text-gold' : 'text-parchment/80 hover:text-parchment'
                  }`}
                >
                  {c.name}
                  {active && (
                    <motion.span
                      layoutId="apotek-cat-underline"
                      transition={{ duration: 0.35, ease: EASE_CINEMA }}
                      className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-gold"
                    />
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* Galeri Produk dengan paralaks kolom bertingkat */}
        {loading ? (
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <div className="skeleton-warm aspect-[4/5] w-full rounded-[4px]" />
                <div className="skeleton-warm mt-4 h-6 w-2/3 rounded" />
                <div className="skeleton-warm mt-2 h-4 w-1/3 rounded" />
              </div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="mt-12 border-y border-parchment/15 py-16 text-center">
            <p className="font-serif text-2xl text-parchment">Persediaan katalog sedang diperbarui</p>
            <p className="mt-2 text-[15px] text-parchment/80">
              Buka aplikasi pasien untuk melihat daftar herbal terbaru yang tersedia di klinik.
            </p>
            <a
              href={patientUrl('/apotek')}
              className="cta-magnetic mt-6 bg-parchment text-obsidian hover:bg-gold"
            >
              Kunjungi Apotek Pasien
            </a>
          </div>
        ) : (
          <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, idx) => {
              const img = productImageUrl(p.image_path)
              const out = p.stock === 0
              const low = p.stock > 0 && p.stock <= 5
              // Terapkan paralaks bertingkat hanya bila ada >= 3 produk agar 2 produk tetap sejajar rapi
              const drift = shown.length >= 3 && idx % 3 === 1 ? 26 : 0
              return (
                <DepthDrift key={p.id} offset={drift}>
                  <motion.a
                    href={patientUrl(`/apotek/${p.id}`)}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: 0.75, delay: (idx % 3) * 0.08, ease: EASE_CINEMA }}
                    className="group block"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-obsidian/50 ring-1 ring-parchment/10">
                      {img ? (
                        <>
                          <img
                            src={img}
                            alt={p.name}
                            loading="lazy"
                            className={`h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105 ${
                              out ? 'opacity-45 grayscale' : ''
                            }`}
                          />
                          {/* Veil tepi halus agar foto berlatar terang menyatu elegan di babak gelap */}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/45 via-transparent to-obsidian/10" />
                        </>
                      ) : (
                        <div className="relative h-full w-full overflow-hidden">
                          <img
                            src="/images/apothecary-craft.jpg"
                            alt={p.name}
                            className="h-full w-full object-cover opacity-55 transition duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent" />
                        </div>
                      )}

                      {/* Metadata sudut tipis tanpa pill */}
                      {(out || low) && (
                        <span
                          className={`absolute left-4 top-4 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${
                            out
                              ? 'bg-obsidian/85 text-parchment/70'
                              : 'bg-clay text-parchment'
                          }`}
                        >
                          {out ? 'Stok Habis' : `Tersisa ${p.stock}`}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-parchment/15 pb-4">
                      <div className="min-w-0">
                        <h3 className="truncate font-serif text-[22px] text-parchment transition-colors group-hover:text-gold">
                          {p.name}
                        </h3>
                        {p.package_size && (
                          <p className="mt-0.5 text-[13px] text-parchment/75">{p.package_size}</p>
                        )}
                      </div>
                      <span className="shrink-0 font-serif text-[20px] text-gold">
                        {rupiah(p.price)}
                      </span>
                    </div>

                    {p.short_description && (
                      <p className="mt-3 line-clamp-2 text-[14px] leading-relaxed text-parchment/85">
                        {p.short_description}
                      </p>
                    )}
                  </motion.a>
                </DepthDrift>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
