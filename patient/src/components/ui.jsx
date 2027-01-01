import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from './Icon'

export function TopBar({ title, right }) {
  const nav = useNavigate()
  return (
    <div className="sticky top-0 z-20 flex items-center gap-2 bg-surface-container-lowest/90 px-3 py-3 shadow-[0_2px_12px_-4px_rgba(27,67,50,0.12)] backdrop-blur">
      <button onClick={() => nav(-1)} className="rounded-full p-1.5 hover:bg-surface-container" aria-label="Kembali"><Icon name="arrow_back" /></button>
      <h1 className="flex-1 truncate text-headline-sm text-primary-container">{title}</h1>
      {right}
    </div>
  )
}

export function Toast({ text, clear }) {
  useEffect(() => { if (text) { const t = setTimeout(clear, 3000); return () => clearTimeout(t) } }, [text, clear])
  if (!text) return null
  return <div className="fixed bottom-24 left-1/2 z-50 w-max max-w-[90%] -translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-2.5 text-label-lg text-inverse-on-surface shadow-lg">{text}</div>
}

export const Empty = ({ icon = 'eco', children }) => (
  <div className="grid place-items-center gap-3 px-6 py-16 text-center text-on-surface-variant">
    <div className="grid h-20 w-20 animate-float place-items-center rounded-full bg-secondary-container/60"><Icon name={icon} className="!text-4xl text-secondary" /></div>
    <p>{children}</p>
  </div>
)

export const Loading = () => (
  <div className="grid gap-3 p-4" role="status" aria-label="Memuat">
    {[0, 1, 2].map((i) => <div key={i} className="skeleton h-24" />)}
  </div>
)