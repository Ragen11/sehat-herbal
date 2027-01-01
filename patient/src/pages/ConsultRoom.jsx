import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useCart } from '../lib/cart'
import { rupiah, waNumber } from '../lib/format'
import Icon from '../components/Icon'
import ChatRoom from '../components/ChatRoom'
import { Toast } from '../components/ui'
import { CONSULT_STATUS } from './Consult'

export default function ConsultRoom() {
  const { id } = useParams()
  const nav = useNavigate()
  const { session } = useAuth()
  const { add } = useCart()
  const [c, setC] = useState(undefined)
  const [doctor, setDoctor] = useState('Dokter')
  const [wa, setWa] = useState('')
  const [toast, setToast] = useState('')

  const load = useCallback(() => supabase.from('consultations').select('*').eq('id', id).maybeSingle().then(({ data }) => setC(data)), [id])
  useEffect(() => {
    load()
    supabase.from('clinic_settings').select('doctor_name, whatsapp').eq('id', 1).maybeSingle().then(({ data }) => { if (data) { setDoctor(data.doctor_name); setWa(data.whatsapp || '') } })
    const ch = supabase.channel('consult-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'consultations', filter: `id=eq.${id}` }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [id, load])

  async function addRx(items) {
    const ids = items.map((i) => i.product_id)
    const { data } = await supabase.from('products').select('id, name, price, stock, image_path, package_size').in('id', ids).eq('is_active', true).gt('stock', 0)
    let n = 0
    for (const i of items) {
      const p = data?.find((x) => x.id === i.product_id)
      if (p) { add(p, i.qty || 1); n++ }
    }
    setToast(n ? `${n} produk dimasukkan ke keranjang` : 'Produk resep sedang tidak tersedia')
  }

  const Header = ({ right }) => (
    <div className="flex items-center gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-3 py-3">
      <button onClick={() => nav('/konsultasi')} className="rounded-full p-1.5 hover:bg-surface-container" aria-label="Kembali"><Icon name="arrow_back" /></button>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-secondary-container text-on-secondary-container"><Icon name="person" fill /></span>
      <div className="min-w-0 flex-1"><p className="truncate text-label-lg">{doctor}</p>{right}</div>
      <Link to="/keranjang" className="rounded-full p-2 hover:bg-surface-container" aria-label="Keranjang"><Icon name="shopping_bag" /></Link>
    </div>
  )

  if (c === undefined) return <div className="mx-auto max-w-md p-10 text-center text-on-surface-variant">Memuat…</div>
  if (!c) return <div className="mx-auto max-w-md p-10 text-center text-on-surface-variant">Konsultasi tidak ditemukan. <Link to="/konsultasi" className="text-secondary">Kembali</Link></div>

  const [label, tone] = CONSULT_STATUS[c.status]
  const live = ['waiting', 'active'].includes(c.status)

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-background shadow-xl">
      <Header right={<span className={`rounded-full px-2 py-0.5 text-label-sm ${tone}`}>{label}</span>} />
      {c.status === 'pending_payment' ? (
        <div className="grid gap-3 p-4">
          <div className="rounded-xl bg-tertiary-fixed p-4 text-on-tertiary-fixed-variant">
            <p className="text-label-lg">Menunggu pembayaran {rupiah(c.fee)}</p>
            <p className="mt-1 text-body-md">Pembayaran online akan segera tersedia. Sementara itu, hubungi klinik untuk konfirmasi pembayaran. Chat terbuka otomatis setelah pembayaran dikonfirmasi.</p>
          </div>
          <div className="card p-4"><p className="text-label-md text-on-surface-variant">Keluhan Anda</p><p>{c.complaint}</p></div>
          {waNumber(wa) && (
            <a className="btn-primary" target="_blank" rel="noreferrer"
              href={`https://wa.me/${waNumber(wa)}?text=${encodeURIComponent(`Halo, saya ingin konfirmasi pembayaran konsultasi (${c.id.slice(0, 8).toUpperCase()}) sebesar ${rupiah(c.fee)}.`)}`}>
              <Icon name="chat" /> Hubungi klinik via WhatsApp
            </a>
          )}
        </div>
      ) : c.status === 'cancelled' ? (
        <p className="p-6 text-center text-on-surface-variant">Konsultasi ini dibatalkan.</p>
      ) : (<>
        {c.status === 'waiting' && <p className="bg-secondary-container px-3 py-2 text-center text-label-md text-on-secondary-container">Pembayaran diterima. Tulis keluhan Anda, dokter akan segera membalas.</p>}
        <div className="min-h-0 flex-1">
          <ChatRoom key={c.id} consultation={c} me={session.user.id} readOnly={!live} onAddRx={addRx} />
        </div>
      </>)}
      <Toast text={toast} clear={() => setToast('')} />
    </div>
  )
}
