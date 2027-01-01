import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../lib/cart'
import { rupiah } from '../lib/format'
import Icon from '../components/Icon'
import { Empty, Loading, TopBar } from '../components/ui'
import { ProductThumb } from './Pharmacy'

export function Check({ checked, onChange, label }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onChange}
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition ${checked ? 'border-secondary bg-secondary text-white' : 'border-outline bg-white'}`}>
      {checked && <Icon name="check" className="!text-base" />}
    </button>
  )
}

export default function Cart() {
  const nav = useNavigate()
  const { ready, items, selected, selectedItems, selectedSubtotal, allSelected, toggle, toggleAll, setQty, remove, removeMany } = useCart()

  if (!ready) return <div className="mx-auto flex h-dvh max-w-md flex-col bg-background shadow-xl"><TopBar title="Keranjang" /><Loading /></div>

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-background shadow-xl">
      <TopBar title={`Keranjang${items.length ? ` (${items.length})` : ''}`}
        right={selected.length > 0 && (
          <button className="px-2 text-label-lg text-error" onClick={() => window.confirm(`Hapus ${selected.length} produk dari keranjang?`) && removeMany(selected)}>Hapus</button>
        )} />

      {items.length === 0 ? (
        <div className="flex-1"><Empty icon="shopping_bag">Keranjang masih kosong.<br /><Link to="/apotek" className="text-secondary">Belanja di apotek →</Link></Empty></div>
      ) : (<>
        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-4">
          {items.map((i) => (
            <div key={i.id} className={`card flex items-center gap-3 p-3 ${selected.includes(i.id) ? 'ring-2 ring-secondary/30' : ''}`}>
              <Check checked={selected.includes(i.id)} onChange={() => toggle(i.id)} label={`Pilih ${i.name}`} />
              <ProductThumb p={i} className="h-20 w-20 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-label-lg">{i.name}</p>
                {i.package_size && <p className="text-body-sm text-on-surface-variant">{i.package_size}</p>}
                <p className="text-label-lg text-primary-container">{rupiah(i.price)}</p>
                <div className="mt-1 flex items-center justify-between">
                  <div className="flex items-center rounded-lg border border-outline-variant">
                    <button className="px-2 py-1" onClick={() => setQty(i.id, i.qty - 1)} aria-label="Kurangi"><Icon name="remove" /></button>
                    <span className="w-7 text-center text-label-lg">{i.qty}</span>
                    <button className="px-2 py-1" onClick={() => setQty(i.id, i.qty + 1)} aria-label="Tambah"><Icon name="add" /></button>
                  </div>
                  <button className="p-1 text-error" onClick={() => remove(i.id)} aria-label="Hapus"><Icon name="delete" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_-8px_rgba(27,67,50,0.18)]">
          <div className="flex items-center gap-2">
            <Check checked={allSelected} onChange={toggleAll} label="Pilih semua" />
            <button type="button" onClick={toggleAll} className="text-label-md">Semua</button>
          </div>
          <div className="ml-auto min-w-0 text-right">
            <p className="text-body-sm text-on-surface-variant">{selectedItems.length} produk • belum termasuk ongkir</p>
            <p className="text-headline-sm leading-tight text-primary-container">{rupiah(selectedSubtotal)}</p>
          </div>
          <button className="btn-primary shrink-0" disabled={selected.length === 0} onClick={() => nav('/checkout')}>Checkout ({selected.length})</button>
        </div>
      </>)}
    </div>
  )
}
