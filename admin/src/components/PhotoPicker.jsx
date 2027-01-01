import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import { FRAME, MAX_ZOOM, PAD, clampOffset, coverScale, outputSize, sourceRect } from '../lib/crop'

const EXT = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1 }
const SHAPE_CLASS = { circle: 'aspect-square rounded-full', square: 'aspect-square rounded-2xl', wide: 'aspect-[2/1] rounded-xl' }
const FRAME_CLASS = { circle: 'rounded-full', square: 'rounded-2xl', wide: 'rounded-xl' }

export function ImageCropModal({ file, shape = 'square', onCancel, onApply }) {
  const frame = FRAME[shape] ?? FRAME.square
  const stageW = frame.w + PAD * 2
  const stageH = frame.h + PAD * 2
  const [url, setUrl] = useState(null)
  const [dim, setDim] = useState(null)
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const [busy, setBusy] = useState(false)
  const srcImg = useRef(null)
  const stage = useRef(null)
  const pointers = useRef(new Map())
  const lastDist = useRef(null)

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    let cancelled = false
    setUrl(objectUrl)
    setDim(null)

    const im = new Image()
    im.onload = () => {
      if (cancelled) return
      srcImg.current = im
      setDim({ iw: im.naturalWidth, ih: im.naturalHeight })
    }
    im.onerror = () => {
      if (!cancelled) onCancel('Foto tidak bisa dibuka. Coba foto lain.')
    }
    im.src = objectUrl

    return () => {
      cancelled = true
      URL.revokeObjectURL(objectUrl)
    }
  }, [file]) // eslint-disable-line react-hooks/exhaustive-deps

  const base = dim ? coverScale(dim.iw, dim.ih, frame.w, frame.h) : 1
  const scale = base * view.zoom

  const fit = useCallback((v) => {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, v.zoom))
    if (!dim) return { zoom, x: 0, y: 0 }
    const o = clampOffset({ x: v.x, y: v.y }, dim.iw, dim.ih, frame.w, frame.h, base * zoom)
    return { zoom, ...o }
  }, [dim, frame, base])

  const pan = useCallback((dx, dy) => setView((v) => fit({ ...v, x: v.x + dx, y: v.y + dy })), [fit])
  // Zoom mengitari titik tengah bingkai: pergeseran ikut diskalakan
  const zoomTo = useCallback((z) => setView((v) => {
    const zz = Math.min(MAX_ZOOM, Math.max(1, z))
    const r = zz / v.zoom
    return fit({ zoom: zz, x: v.x * r, y: v.y * r })
  }), [fit])
  const zoomBy = useCallback((f) => setView((v) => {
    const zz = Math.min(MAX_ZOOM, Math.max(1, v.zoom * f))
    const r = zz / v.zoom
    return fit({ zoom: zz, x: v.x * r, y: v.y * r })
  }), [fit])

  // Zoom dengan roda mouse (listener non-pasif agar halaman tidak ikut bergulir)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const onWheel = (e) => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.08 : 1 / 1.08) }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomBy])

  const dist = () => { const [a, b] = [...pointers.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  function onDown(e) {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    lastDist.current = pointers.current.size === 2 ? dist() : null
  }
  function onMove(e) {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 1) pan(e.clientX - prev.x, e.clientY - prev.y)
    else if (pointers.current.size === 2) {
      const d = dist()
      if (lastDist.current) zoomBy(d / lastDist.current)
      lastDist.current = d
    }
  }
  function onUp(e) { pointers.current.delete(e.pointerId); lastDist.current = null }
  function onKey(e) {
    const step = e.shiftKey ? 2 : 10
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
    if (move) { e.preventDefault(); pan(...move) }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.1) }
    else if (e.key === '-') { e.preventDefault(); zoomBy(1 / 1.1) }
  }

  function confirm() {
    if (!dim || busy) return
    setBusy(true)
    const r = sourceRect(view, dim.iw, dim.ih, frame.w, frame.h, scale)
    const out = outputSize(shape, r.sw)
    const canvas = document.createElement('canvas')
    canvas.width = out.w; canvas.height = out.h
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out.w, out.h)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(srcImg.current, r.sx, r.sy, r.sw, r.sh, 0, 0, out.w, out.h)
    canvas.toBlob((blob) => {
      setBusy(false)
      if (!blob) return onCancel('Foto gagal diproses. Coba lagi.')
      onApply(new File([blob], `foto-${Date.now()}.jpg`, { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.9)
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-inverse-surface/60 p-4" role="dialog" aria-modal="true" aria-label="Atur foto">
      <div className="card w-full max-w-sm p-5 shadow-pop">
        <h2 className="text-headline-sm text-primary-container">Atur foto</h2>
        <p className="mb-3 text-body-sm text-on-surface-variant">Geser foto untuk memilih bagian yang tampil di dalam bingkai. Gunakan slider untuk memperbesar.</p>

        <div ref={stage} tabIndex={0} aria-label="Area pengaturan foto: geser dengan mouse atau jari, atau pakai tombol panah"
          className="relative mx-auto cursor-grab touch-none select-none overflow-hidden rounded-xl bg-neutral-900 outline-none focus-visible:ring-4 focus-visible:ring-secondary-container active:cursor-grabbing"
          style={{ width: stageW, height: stageH }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}>
          {dim ? (
            <img src={url} alt="" draggable={false} data-testid="crop-image" className="pointer-events-none absolute max-w-none"
              style={{ width: dim.iw * scale, height: dim.ih * scale, left: stageW / 2 + view.x - (dim.iw * scale) / 2, top: stageH / 2 + view.y - (dim.ih * scale) / 2 }} />
          ) : <p className="absolute inset-0 grid place-items-center text-label-md text-white/70">Memuat foto…</p>}
          <div className={`pointer-events-none absolute ring-2 ring-white/90 ${FRAME_CLASS[shape] ?? FRAME_CLASS.square}`}
            style={{ width: frame.w, height: frame.h, left: PAD, top: PAD, boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)' }} />
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button type="button" className="rounded-full p-1.5 hover:bg-surface-container" onClick={() => zoomBy(1 / 1.15)} aria-label="Perkecil"><Icon name="remove" /></button>
          <input type="range" min="1" max={MAX_ZOOM} step="0.01" value={view.zoom} onChange={(e) => zoomTo(Number(e.target.value))}
            className="h-2 flex-1 cursor-pointer accent-secondary" aria-label="Perbesar" />
          <button type="button" className="rounded-full p-1.5 hover:bg-surface-container" onClick={() => zoomBy(1.15)} aria-label="Perbesar"><Icon name="add" /></button>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => onCancel()}>Batal</button>
          <button type="button" className="btn-primary" onClick={confirm} disabled={!dim || busy}>{busy ? 'Memproses…' : 'Terapkan'}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

// Pengganti input file: pilih foto -> atur posisi dalam bingkai -> pratinjau.
export default function PhotoPicker({ preview, shape = 'square', icon = 'add_photo_alternate', emptyText = 'Unggah foto', maxMb = 15, onChange, onError }) {
  const input = useRef(null)
  const [pending, setPending] = useState(null)
  const [original, setOriginal] = useState(null)

  function choose(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!EXT[f.type]) return onError?.('Format foto harus JPG, PNG, atau WebP.')
    if (f.size > maxMb * 1024 * 1024) return onError?.(`Ukuran foto maksimal ${maxMb} MB.`)
    onError?.('')
    setOriginal(f); setPending(f)
  }

  return (
    <div>
      <button type="button" onClick={() => input.current?.click()}
        className={`group relative grid w-full place-items-center overflow-hidden border border-dashed border-outline bg-surface-container-low text-center text-on-surface-variant hover:bg-surface-container ${SHAPE_CLASS[shape] ?? SHAPE_CLASS.square}`}>
        {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span className="p-2 text-label-md"><Icon name={icon} className="!text-3xl" /><br />{emptyText}</span>}
        <span className="absolute inset-x-0 bottom-0 hidden bg-black/55 py-1 text-label-sm text-white group-hover:block">{preview ? 'Ganti foto' : 'Pilih foto'}</span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={choose} data-testid="photo-input" />
      {original && (
        <button type="button" className="mt-2 flex items-center gap-1 text-label-md text-secondary" onClick={() => setPending(original)}>
          <Icon name="crop" className="!text-base" /> Atur posisi
        </button>
      )}
      {pending && (
        <ImageCropModal file={pending} shape={shape}
          onCancel={(msg) => { setPending(null); if (msg) onError?.(msg) }}
          onApply={(file) => { setPending(null); onChange?.({ file, url: URL.createObjectURL(file) }) }} />
      )}
    </div>
  )
}
