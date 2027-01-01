import { coverUrl, patientUrl } from '../lib/supabase'
import { DAY_ORDER, hhmm, rupiah, waNumber } from '../lib/format'
import { DepthDrift, Reveal } from './Motion'
import Icon from './Icon'

export default function DoctorSection({ clinic, schedules }) {
  const photo = clinic?.doctor_photo_path ? coverUrl(clinic.doctor_photo_path) : null
  const open = clinic?.is_accepting_consultation
  const wa = waNumber(clinic?.whatsapp)

  const scheduleByDay = DAY_ORDER.map(([dayNum, name]) => ({
    dayNum,
    name,
    sessions: schedules.filter((s) => s.day_of_week === dayNum),
  }))
  const hasSchedule = schedules.length > 0

  const fees = [
    { key: 'chat', label: 'Konsultasi Chat', price: clinic?.fee_chat },
    { key: 'call', label: 'Panggilan Suara', price: clinic?.fee_call },
    { key: 'video', label: 'Konsultasi Video', price: clinic?.fee_video },
  ].filter((f) => Number(f.price) > 0)

  return (
    <section id="dokter" className="relative py-24 text-ink sm:py-36">
      <div className="container-editorial">
        <Reveal>
          <p className="editorial-kicker text-clay">02 — Dokter & Jadwal Praktik</p>
        </Reveal>

        <div className="mt-8 grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-20">
          {/* Kolom Kiri (Sticky): Potret Dokter & Identitas Klinis */}
          <div className="lg:sticky lg:top-28">
            <DepthDrift offset={22}>
              <div className="relative overflow-hidden rounded-[4px] bg-obsidian/5 shadow-editorial">
                {photo ? (
                  <img
                    src={photo}
                    alt={clinic.doctor_name}
                    className="aspect-[4/5] w-full object-cover"
                  />
                ) : (
                  <div className="relative grid aspect-[4/5] w-full place-items-center bg-gradient-to-b from-[#DFD5C5] to-[#CFC2AE]">
                    <div className="flex flex-col items-center gap-4 text-obsidian/45">
                      <span className="grid h-32 w-32 place-items-center rounded-full bg-obsidian/[0.08] text-obsidian/55 sm:h-36 sm:w-36">
                        <Icon name="person" fill className="!text-[72px]" />
                      </span>
                      <span className="editorial-kicker text-obsidian/55">
                        {clinic?.doctor_name || 'Dokter Praktik'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </DepthDrift>

            <div className="mt-6 border-t border-ink/15 pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="editorial-kicker text-muted">Status Saat Ini</p>
                <p className="font-serif text-[17px] italic text-moss">
                  {open ? 'Menerima konsultasi online' : 'Tersedia lewat booking jadwal'}
                </p>
              </div>
              {clinic?.sip_number && (
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-ink/10 pt-3">
                  <p className="editorial-kicker text-muted">Surat Izin Praktik</p>
                  <p className="text-[14px] font-medium text-ink">{clinic.sip_number}</p>
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Biografi, Transparansi Biaya & Jadwal Mingguan */}
          <div>
            <Reveal>
              <h2 className="display-title text-[38px] text-obsidian sm:text-[54px]">
                {clinic?.doctor_name || 'Dokter Herbal Medik'}
              </h2>
              {clinic?.specialization && (
                <p className="mt-3 font-serif text-[21px] italic text-moss sm:text-[24px]">
                  {clinic.specialization}
                </p>
              )}
              {clinic?.bio && (
                <p className="mt-7 whitespace-pre-line text-[16px] leading-[1.8] text-muted sm:text-[17px]">
                  {clinic.bio}
                </p>
              )}
            </Reveal>

            {/* Transparansi Biaya — format daftar editorial, bukan kotak-kotak */}
            {fees.length > 0 && (
              <Reveal delay={0.1} className="mt-12">
                <p className="editorial-kicker text-clay">Transparansi Biaya Konsultasi</p>
                <div className="mt-4 border-t border-ink/15">
                  {fees.map((f) => (
                    <div
                      key={f.key}
                      className="flex items-baseline justify-between border-b border-ink/15 py-4"
                    >
                      <span className="text-[15px] font-medium text-ink">{f.label}</span>
                      <span className="font-serif text-[22px] text-obsidian">
                        {rupiah(f.price)}
                        <span className="ml-1.5 font-sans text-[12px] text-muted">/ sesi</span>
                      </span>
                    </div>
                  ))}
                </div>
              </Reveal>
            )}

            {/* Jadwal Praktik Mingguan dari Supabase */}
            <Reveal delay={0.15} className="mt-12">
              <div className="flex items-baseline justify-between gap-4">
                <p className="editorial-kicker text-clay">Jam Praktik Tatap Muka</p>
                <a
                  href={patientUrl('/booking')}
                  className="text-[13px] font-semibold text-moss underline-offset-4 hover:underline"
                >
                  Cek slot kosong →
                </a>
              </div>

              {hasSchedule ? (
                <dl className="mt-4 border-t border-ink/15">
                  {scheduleByDay.map(({ dayNum, name, sessions }) => (
                    <div
                      key={dayNum}
                      className="flex items-baseline justify-between gap-4 border-b border-ink/10 py-3 text-[15px]"
                    >
                      <dt className="font-medium text-ink">{name}</dt>
                      <dd className="text-right text-muted">
                        {sessions.length === 0 ? (
                          <span className="italic text-muted/85">Libur</span>
                        ) : (
                          sessions
                            .map((s) => `${hhmm(s.start_time)} – ${hhmm(s.end_time)}`)
                            .join('  ·  ')
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-4 border-t border-ink/15 pt-4 text-[15px] leading-relaxed text-muted">
                  Slot kunjungan tatap muka diperbarui secara langsung di halaman Booking aplikasi
                  pasien.
                </p>
              )}
            </Reveal>

            {/* Alamat & Aksi */}
            <Reveal delay={0.2} className="mt-10">
              {clinic?.clinic_address && (
                <div className="border-l-2 border-clay pl-4">
                  <p className="editorial-kicker text-muted">Lokasi Klinik</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink">
                    {clinic.clinic_address}
                  </p>
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href={patientUrl('/konsultasi')}
                  className="cta-magnetic bg-obsidian text-parchment hover:bg-clay"
                >
                  Mulai Konsultasi
                  <Icon name="north_east" className="!text-[18px]" />
                </a>
                {wa && (
                  <a
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noreferrer"
                    className="cta-magnetic border border-ink/25 text-ink hover:border-clay hover:text-clay"
                  >
                    WhatsApp Klinik
                  </a>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
