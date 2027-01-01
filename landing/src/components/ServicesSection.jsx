import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { patientUrl } from '../lib/supabase'
import { rupiah } from '../lib/format'
import { EASE_CINEMA, ParallaxImage, Reveal } from './Motion'
import Icon from './Icon'

export default function ServicesSection({ clinic }) {
  const [activeIdx, setActiveIdx] = useState(0)

  const services = [
    {
      num: '01',
      title: 'Konsultasi Klinis & Resep',
      meta: clinic?.fee_chat > 0 ? `Mulai ${rupiah(clinic.fee_chat)} / sesi` : 'Ruang obrolan privat',
      desc: 'Sampaikan keluhan beserta foto pendukung secara privat. Dokter menelaah kondisi Anda secara menyeluruh lalu menyusun arahan gaya hidup dan resep herbal yang terukur.',
      cta: 'Buka Ruang Konsultasi',
      href: patientUrl('/konsultasi'),
    },
    {
      num: '02',
      title: 'Kunjungan Tatap Muka Terjadwal',
      meta: 'Nomor antrean otomatis',
      desc: 'Pilih tanggal dan jam praktik klinik langsung dari rumah. Setiap slot terhubung real-time dengan kalender dokter sehingga kunjungan berlangsung tenang tanpa antre panjang.',
      cta: 'Pilih Jadwal Kunjungan',
      href: patientUrl('/booking'),
    },
    {
      num: '03',
      title: 'Apotek Herbal Terkurasi',
      meta:
        clinic?.flat_shipping_fee != null
          ? `Ongkir ${rupiah(clinic.flat_shipping_fee)} · Ambil di klinik gratis`
          : 'Pengiriman & ambil di klinik',
      desc: 'Seluruh produk herbal dikurasi langsung oleh dokter praktik dengan keterangan dosis, ukuran kemasan, dan pemantauan stok nyata. Dapat dikirim ke alamat Anda atau diambil di klinik.',
      cta: 'Masuk ke Apotek',
      href: patientUrl('/apotek'),
    },
    {
      num: '04',
      title: 'Monograf & Asisten Herbal',
      meta: clinic?.bot_enabled === false ? 'Ditinjau secara klinis' : 'Ensiklopedia & panduan cepat',
      desc: 'Akses informasi khasiat tradisional, cara pengolahan, hingga perhatian keamanan bahan herbal yang telah ditinjau dokter—dilengkapi asisten tanya jawab cepat di aplikasi pasien.',
      cta: 'Jelajahi Ensiklopedia',
      href: patientUrl('/ensiklopedia'),
    },
  ]

  return (
    <section id="layanan" className="relative py-24 text-ink sm:py-36">
      <div className="container-editorial">
        {/* Manifesto pembuka babak terang */}
        <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <Reveal>
            <p className="editorial-kicker text-clay">01 — Filosofi & Layanan</p>
            <h2 className="display-title mt-5 text-[36px] text-obsidian sm:text-[52px] lg:text-[60px]">
              Alam menyediakan bahan baku.{' '}
              <em className="font-normal italic text-moss">Ilmu medis</em> menentukan takarannya.
            </h2>
          </Reveal>

          <Reveal delay={0.14}>
            <p className="text-[16px] leading-[1.75] text-muted sm:text-[17px]">
              Setiap layanan di {clinic?.clinic_name || 'SehatHerbal'} dirancang saling terhubung:
              riwayat keluhan, resep dokter, persediaan apotek, hingga edukasi bahan herbal berada
              dalam satu alur perawatan yang jelas dan bertanggung jawab.
            </p>
          </Reveal>
        </div>

        {/* Fotografi arsitektur ruang klinik + Ledger Layanan interaktif */}
        <div className="mt-16 grid gap-12 lg:mt-24 lg:grid-cols-[0.82fr_1.18fr] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <ParallaxImage
              src="/images/clinic-sanctuary.jpg"
              alt="Ruang konsultasi klinik herbal SehatHerbal dengan rak kayu jati, botol kaca amber, dan cahaya pagi"
              className="aspect-[3/4] w-full rounded-[4px] shadow-editorial"
              speed={32}
              zoom={[1.14, 1.02]}
            />
            <div className="mt-4 flex items-center justify-between text-[12px] tracking-[0.06em] text-muted">
              <span>RUANG KLINIK & PERACIKAN</span>
              <span>KONSULTASI DARING & LURING</span>
            </div>
          </div>

          <div className="border-t border-ink/15">
            {services.map((s, idx) => {
              const active = activeIdx === idx
              return (
                <div
                  key={s.num}
                  className="border-b border-ink/15 transition-colors duration-300"
                  onMouseEnter={() => setActiveIdx(idx)}
                >
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-expanded={active}
                    className="flex w-full items-baseline justify-between gap-4 py-7 text-left sm:py-8"
                  >
                    <div className="flex items-baseline gap-5 sm:gap-7">
                      <span
                        className={`font-sans text-[12px] font-semibold tracking-[0.18em] transition-colors ${
                          active ? 'text-clay' : 'text-muted'
                        }`}
                      >
                        {s.num}
                      </span>
                      <h3
                        className={`font-serif text-[26px] leading-tight transition-colors sm:text-[34px] ${
                          active ? 'text-obsidian' : 'text-ink/85 hover:text-obsidian'
                        }`}
                      >
                        {s.title}
                      </h3>
                    </div>
                    <Icon
                      name={active ? 'remove' : 'add'}
                      className={`shrink-0 !text-[22px] transition-colors ${
                        active ? 'text-clay' : 'text-ink/65'
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {active && (
                      <motion.div
                        key="body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: EASE_CINEMA }}
                        className="overflow-hidden"
                      >
                        <div className="pb-8 pl-9 sm:pl-12">
                          <p className="editorial-kicker text-moss">{s.meta}</p>
                          <p className="mt-3 max-w-xl text-[15px] leading-[1.75] text-muted sm:text-[16px]">
                            {s.desc}
                          </p>
                          <a
                            href={s.href}
                            className="group mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-clay transition hover:text-obsidian"
                          >
                            {s.cta}
                            <Icon
                              name="arrow_forward"
                              className="!text-[18px] transition-transform duration-300 group-hover:translate-x-1"
                            />
                          </a>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
