export default function Icon({ name, fill = false, className = '' }) {
  return <span className={`material-symbols-outlined ${fill ? 'icon-fill' : ''} ${className}`} aria-hidden>{name}</span>
}
