export default function Icon({ name, fill = false, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined select-none ${fill ? 'icon-fill' : ''} ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}
