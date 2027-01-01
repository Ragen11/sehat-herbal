import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './auth'

const Ctx = createContext(null)
export const useCart = () => useContext(Ctx)

// Keranjang disimpan per akun: 'sehatherbal_cart:<id pengguna>'. Pengunjung belum login memakai 'guest'.
const PREFIX = 'sehatherbal_cart:'
const GUEST = PREFIX + 'guest'

function readCart(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return { items: Array.isArray(v?.items) ? v.items : [], sel: Array.isArray(v?.sel) ? v.sel : [] }
  } catch { return { items: [], sel: [] } }
}
function writeCart(key, { items, sel }) {
  try { localStorage.setItem(key, JSON.stringify({ items, sel })) } catch { /* abaikan */ }
}
// Gabungkan keranjang pengunjung ke keranjang akun saat login
function mergeItems(mine, guest) {
  const map = new Map(mine.map((i) => [i.id, i]))
  for (const g of guest) {
    const cur = map.get(g.id)
    map.set(g.id, cur ? { ...cur, qty: Math.min(cur.stock, cur.qty + g.qty) } : g)
  }
  return [...map.values()]
}

export function CartProvider({ children }) {
  const { session, loading } = useAuth()
  const uid = session?.user.id ?? null
  const key = PREFIX + (uid ?? 'guest')
  const [state, setState] = useState({ key: null, items: [], sel: [] })

  // Muat keranjang milik akun yang sedang aktif setiap akun berganti (login, logout, pindah akun)
  useEffect(() => {
    if (loading) return
    try { localStorage.removeItem('sehatherbal_cart'); localStorage.removeItem('sehatherbal_cart_sel') } catch { /* keranjang lama yang dipakai bersama */ }
    let { items, sel } = readCart(key)
    if (uid) {
      const guest = readCart(GUEST)
      if (guest.items.length) {
        items = mergeItems(items, guest.items)
        sel = [...new Set([...sel, ...guest.sel])]
        writeCart(key, { items, sel })
        try { localStorage.removeItem(GUEST) } catch { /* abaikan */ }
      }
    }
    setState({ key, items, sel })
  }, [loading, key, uid])

  // Simpan hanya ke kunci milik state yang sedang dimuat, tidak pernah ke akun lain
  useEffect(() => { if (state.key) writeCart(state.key, state) }, [state])

  const ready = !loading && state.key === key
  const items = ready ? state.items : []
  const sel = ready ? state.sel : []

  const selected = useMemo(() => sel.filter((id) => items.some((i) => i.id === id)), [sel, items])
  const selectedItems = useMemo(() => items.filter((i) => selected.includes(i.id)), [items, selected])
  const allSelected = items.length > 0 && selected.length === items.length

  const update = (fn) => setState((s) => ({ ...s, ...fn(s) }))

  // Produk yang baru ditambahkan otomatis tercentang
  const add = (p, qty = 1) => update((s) => {
    const cur = s.items.find((i) => i.id === p.id)
    const next = Math.min(p.stock, (cur?.qty ?? 0) + qty)
    const row = { id: p.id, name: p.name, price: p.price, image_path: p.image_path, package_size: p.package_size, stock: p.stock, qty: next }
    return {
      items: cur ? s.items.map((i) => (i.id === p.id ? row : i)) : [...s.items, row],
      sel: s.sel.includes(p.id) ? s.sel : [...s.sel, p.id],
    }
  })
  const setQty = (id, qty) => update((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(i.stock, qty)) } : i)) }))
  const removeMany = (ids) => update((s) => ({ items: s.items.filter((i) => !ids.includes(i.id)), sel: s.sel.filter((id) => !ids.includes(id)) }))
  const remove = (id) => removeMany([id])
  const clear = () => update(() => ({ items: [], sel: [] }))
  const toggle = (id) => update((s) => ({ sel: s.sel.includes(id) ? s.sel.filter((x) => x !== id) : [...s.sel, id] }))
  const toggleAll = () => update((s) => ({ sel: s.sel.length === s.items.length && s.items.length > 0 ? [] : s.items.map((i) => i.id) }))

  return (
    <Ctx.Provider value={{
      ready, items, add, setQty, remove, removeMany, clear, toggle, toggleAll,
      selected, selectedItems, allSelected,
      count: items.reduce((n, i) => n + i.qty, 0),
      selectedSubtotal: selectedItems.reduce((s, i) => s + i.qty * i.price, 0),
    }}>{children}</Ctx.Provider>
  )
}
