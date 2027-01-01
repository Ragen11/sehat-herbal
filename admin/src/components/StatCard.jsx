import Icon from './Icon'

const TONES = {
  green: 'bg-secondary-container text-on-secondary-fixed',
  amber: 'bg-tertiary-fixed text-on-tertiary-fixed',
  red: 'bg-error-container text-on-error-container',
  blue: 'bg-primary-fixed text-on-primary-fixed',
}

// Kartu ringkasan: label + ikon di atas, angka besar + satuan, lalu keterangan berikon.
export default function StatCard({ label, icon, tone = 'green', value, unit, hint, hintIcon, hintTone = 'text-secondary' }) {
  const long = String(value).length > 9
  return (
    <div className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-md shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-label-md font-medium text-on-surface-variant">{label}</span>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
          <Icon name={icon} className="!text-[20px]" />
        </div>
      </div>
      <div className="mt-space-md">
        <div className={`break-words font-bold text-primary ${long ? 'text-headline-lg' : 'text-headline-xl'}`}>
          {value} {unit && <span className="text-label-lg font-normal text-on-surface-variant">{unit}</span>}
        </div>
        {hint && (
          <p className={`mt-1 flex items-center gap-1 text-body-sm ${hintTone}`}>
            {hintIcon && <Icon name={hintIcon} className="!text-[15px]" />} {hint}
          </p>
        )}
      </div>
    </div>
  )
}
