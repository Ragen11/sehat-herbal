// Perhitungan murni untuk pemotong foto (mudah diuji).
// Koordinat: view.x / view.y = pergeseran titik tengah foto terhadap titik tengah bingkai (px layar).
export const PAD = 20
export const MAX_ZOOM = 4
export const FRAME = { circle: { w: 240, h: 240 }, square: { w: 240, h: 240 }, wide: { w: 280, h: 140 } }
export const OUT_MAX = { circle: 800, square: 800, wide: 1200 }

// Skala minimum agar foto menutupi seluruh bingkai
export const coverScale = (iw, ih, fw, fh) => Math.max(fw / iw, fh / ih)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// Batasi pergeseran supaya bingkai selalu terisi foto (tidak ada area kosong)
export function clampOffset({ x, y }, iw, ih, fw, fh, scale) {
  const mx = Math.max(0, (iw * scale - fw) / 2)
  const my = Math.max(0, (ih * scale - fh) / 2)
  // '+ 0' mengubah -0 menjadi 0
  return { x: clamp(x, -mx, mx) + 0, y: clamp(y, -my, my) + 0 }
}

// Bagian foto asli (dalam piksel foto) yang berada di dalam bingkai
export function sourceRect({ x, y }, iw, ih, fw, fh, scale) {
  const sw = fw / scale
  const sh = fh / scale
  const sx = clamp((iw * scale / 2 - fw / 2 - x) / scale, 0, Math.max(0, iw - sw))
  const sy = clamp((ih * scale / 2 - fh / 2 - y) / scale, 0, Math.max(0, ih - sh))
  return { sx, sy, sw, sh }
}

// Ukuran hasil: tidak diperbesar melebihi resolusi asli, dan dibatasi sisi terpanjangnya
export function outputSize(shape, sw) {
  const f = FRAME[shape] ?? FRAME.square
  const w = Math.max(1, Math.min(OUT_MAX[shape] ?? 800, Math.round(sw)))
  return { w, h: Math.max(1, Math.round((w * f.h) / f.w)) }
}
