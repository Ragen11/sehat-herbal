import { coverUrl } from '../lib/supabase'
import Icon from './Icon'

// Kartu dokter: dipakai di beranda (size "md") dan halaman konsultasi (size "lg").
export default function DoctorCard({ clinic, size = 'md', children }) {
  const lg = size === 'lg'
  const open = clinic.is_accepting_consultation
  return (
    <section className={`card relative overflow-hidden ${lg ? 'bg-gradient-to-br from-primary-fixed/70 via-surface-container-lowest to-surface-container-lowest p-5' : 'p-4'}`}>
      {lg && <Icon name="eco" fill className="pointer-events-none absolute -right-3 -top-3 animate-float !text-[96px] text-secondary/10" />}
      <p className="text-label-sm uppercase tracking-wide text-secondary">Dokter praktik</p>
      <div className={`flex items-center gap-4 ${lg ? 'mt-3' : 'mt-2'}`}>
        <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary-container text-on-secondary-container ring-4 ring-white shadow-card ${lg ? 'h-24 w-24' : 'h-16 w-16'}`}>
          {clinic.doctor_photo_path
            ? <img src={coverUrl(clinic.doctor_photo_path)} alt={clinic.doctor_name} className="h-full w-full object-cover" />
            : <Icon name="person" fill className={lg ? '!text-5xl' : '!text-3xl'} />}
        </span>
        <div className="min-w-0">
          <p className={`${lg ? 'text-headline-md' : 'text-headline-sm'} leading-tight`}>{clinic.doctor_name}</p>
          {clinic.specialization && <p className="text-body-sm text-secondary">{clinic.specialization}</p>}
          {clinic.sip_number && <p className="text-body-sm text-on-surface-variant">SIP {clinic.sip_number}</p>}
          <p className={`mt-1.5 inline-flex items-center gap-1.5 text-label-sm ${open ? 'text-secondary' : 'text-on-surface-variant'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-[#2E7D5B]' : 'bg-outline/60'}`} />
            {open ? 'Menerima konsultasi' : 'Konsultasi ditutup'}
          </p>
        </div>
      </div>
      {lg && clinic.bio && <p className="mt-4 line-clamp-3 text-body-md text-on-surface-variant">{clinic.bio}</p>}
      {children}
    </section>
  )
}