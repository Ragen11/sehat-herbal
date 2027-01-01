import { patientUrl } from '../lib/supabase'
import { waNumber } from '../lib/format'
import { Reveal } from './Motion'
import Icon from './Icon'

export default function Footer({ clinic }) {
  const brand = clinic?.clinic_name || 'SehatHerbal'
  const wa = waNumber(clinic?.whatsapp)
  const year = new Date().getFullYear()

  return (
    <footer className="relative pb-12 pt-12 text-parchment sm:pt-20">
      <div className="container-editorial">
        {/* Undangan Penutup Monumental — menyatu di kanvas obsidian tanpa box terpisah */}
        <div className="border-t border-parchment/20 pb-20 pt-16 sm:pb-24 sm:pt-24">
          <Reveal className="max-w-3xl">
            <p className="editorial-kicker text-gold">Mulai Perawatan Anda</p>
            <h2 className="display-title mt-5 text-[42px] text-parchment sm:text-[64px] lg:text-[74px]">
              Kembali ke alam,{' '}
              <em className="font-normal italic text-gold">dengan dasar klinis</em>.
            </h2>
            <p className="mt-5 max-w-xl text-[16px] leading-[1.75] text-parchment/85">
              Buka aplikasi pasien {brand} untuk memulai konsultasi daring, mengatur jadwal tatap
              muka, atau memesan racikan herbal pilihan dokter.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href={patientUrl('/konsultasi')}
                className="cta-magnetic bg-parchment text-obsidian hover:bg-gold"
              >
                Mulai Konsultasi Online
                <Icon name="north_east" className="!text-[18px]" />
              </a>
              <a
                href={patientUrl('/booking')}
                className="cta-magnetic border border-parchment/25 text-parchment hover:border-gold hover:text-gold"
              >
                Booking Tatap Muka
              </a>
            </div>
          </Reveal>
        </div>

        {/* Navigasi Footer Arsitektural */}
        <div className="grid gap-10 border-t border-parchment/15 pt-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-serif text-[26px] text-parchment">{brand}</p>
            <p className="mt-3 max-w-sm text-[14px] leading-[1.75] text-parchment/80">
              {clinic?.clinic_address ||
                'Klinik & apotek herbal modern yang memadukan praktik medis terukur dengan kekayaan botani Nusantara.'}
            </p>
            {wa && (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-gold hover:underline"
              >
                WhatsApp Klinik: {clinic.whatsapp}
              </a>
            )}
          </div>

          <div>
            <p className="editorial-kicker text-gold/85">Aplikasi Pasien</p>
            <ul className="mt-4 grid gap-2.5 text-[14px] text-parchment/85">
              <li>
                <a href={patientUrl('/konsultasi')} className="transition hover:text-gold">
                  Konsultasi Online
                </a>
              </li>
              <li>
                <a href={patientUrl('/booking')} className="transition hover:text-gold">
                  Booking Tatap Muka
                </a>
              </li>
              <li>
                <a href={patientUrl('/apotek')} className="transition hover:text-gold">
                  Apotek Herbal
                </a>
              </li>
              <li>
                <a href={patientUrl('/ensiklopedia')} className="transition hover:text-gold">
                  Ensiklopedia Herbal
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="editorial-kicker text-gold/85">Navigasi Halaman</p>
            <ul className="mt-4 grid gap-2.5 text-[14px] text-parchment/85">
              <li>
                <a href="#layanan" className="transition hover:text-gold">
                  Filosofi & Layanan
                </a>
              </li>
              <li>
                <a href="#dokter" className="transition hover:text-gold">
                  Dokter & Jadwal
                </a>
              </li>
              <li>
                <a href="#apotek" className="transition hover:text-gold">
                  Katalog Apotek
                </a>
              </li>
              <li>
                <a href="#edukasi" className="transition hover:text-gold">
                  Monograf & Jurnal
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-parchment/20 pt-6 text-[12px] text-parchment/75 sm:flex-row sm:items-center">
          <p>© {year} {brand}. Seluruh hak cipta dilindungi.</p>
          <p className="max-w-xl sm:text-right">
            Informasi herbal pada laman ini bersifat edukatif dan tidak menggantikan penanganan
            medis darurat. Segera hubungi layanan gawat darurat untuk kondisi kritis.
          </p>
        </div>
      </div>
    </footer>
  )
}
