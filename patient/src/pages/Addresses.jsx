import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formatAddress } from '../lib/address'
import Icon from '../components/Icon'
import AddressForm from '../components/AddressForm'
import { Empty, Loading, Toast, TopBar } from '../components/ui'

export default function Addresses() {
  const { profile } = useAuth()
  const [list, setList] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | address
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('addresses').select('*').order('is_default', { ascending: false }).order('created_at', { ascending: false })
    setList(data ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  async function makeDefault(a) {
    const { error } = await supabase.from('addresses').update({ is_default: true }).eq('id', a.id)
    if (error) return setToast('Gagal: ' + error.message)
    setToast('Alamat utama diubah'); load()
  }
  async function remove(a) {
    if (!window.confirm(`Hapus alamat "${a.label}"?`)) return
    const { error } = await supabase.from('addresses').delete().eq('id', a.id)
    if (error) return setToast('Gagal: ' + error.message)
    setToast('Alamat dihapus'); load()
  }

  return (
    <div>
      <TopBar title="Alamat saya" />
      {list === null ? <Loading /> : list.length === 0 ? (
        <Empty icon="location_on">Belum ada alamat tersimpan.</Empty>
      ) : (
        <div className="grid gap-3 p-4">
          {list.map((a) => (
            <div key={a.id} className={`card p-4 ${a.is_default ? 'ring-2 ring-secondary/40' : ''}`}>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-label-sm text-on-secondary-container">{a.label}</span>
                {a.is_default && <span className="rounded-full bg-primary-container px-2.5 py-0.5 text-label-sm text-on-primary">Utama</span>}
              </div>
              <p className="mt-2 text-label-lg">{a.recipient_name} <span className="font-normal text-on-surface-variant">• {a.phone}</span></p>
              <p className="mt-0.5 text-body-md text-on-surface-variant">{formatAddress(a)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-outline-variant/40 pt-3">
                <button className="btn-ghost !px-3 !py-1.5" onClick={() => setEditing(a)}><Icon name="edit" /> Ubah</button>
                {!a.is_default && <button className="btn-ghost !px-3 !py-1.5" onClick={() => makeDefault(a)}>Jadikan utama</button>}
                <button className="ml-auto rounded-lg p-2 text-error hover:bg-error-container" onClick={() => remove(a)} aria-label="Hapus"><Icon name="delete" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="px-4 pb-8">
        <button className="btn-primary w-full" onClick={() => setEditing('new')} disabled={list?.length >= 10}><Icon name="add_location_alt" /> Tambah alamat baru</button>
        {list?.length >= 10 && <p className="mt-2 text-center text-body-sm text-on-surface-variant">Maksimal 10 alamat.</p>}
      </div>
      {editing && (
        <AddressForm address={editing === 'new' ? null : editing} defaults={{ name: profile?.full_name, phone: profile?.phone }}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setToast('Alamat disimpan'); load() }} />
      )}
      <Toast text={toast} clear={() => setToast('')} />
    </div>
  )
}
