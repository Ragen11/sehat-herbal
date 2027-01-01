import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Icon from '../components/Icon'
import { Toast, TopBar } from '../components/ui'

export default function Profile() {
  const { session, profile, signOut, refreshProfile } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  useEffect(() => { if (profile) { setName(profile.full_name || ''); setPhone(profile.phone || '') } }, [profile])

  async function save(e) {
    e.preventDefault(); setBusy(true)
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone: phone.trim() || null }).eq('id', session.user.id)
    setBusy(false)
    if (error) return setToast('Gagal: ' + error.message)
    await refreshProfile(); setToast('Profil disimpan')
  }

  return (
    <div>
      <TopBar title="Akun saya" />
      <div className="grid gap-4 p-4">
        <form onSubmit={save} className="card grid gap-3 p-4">
          <div><label className="label">Email</label><input className="input" disabled value={session?.user.email || ''} /></div>
          <div><label className="label">Nama lengkap</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label">Nomor HP / WhatsApp</label><input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </form>
        <Link to="/alamat" className="card flex items-center gap-3 p-4"><Icon name="location_on" className="text-secondary" /><span className="flex-1 text-label-lg">Alamat saya</span><Icon name="chevron_right" /></Link>
        <Link to="/pesanan" className="card flex items-center gap-3 p-4"><Icon name="receipt_long" className="text-secondary" /><span className="flex-1 text-label-lg">Pesanan saya</span><Icon name="chevron_right" /></Link>
        <Link to="/booking" className="card flex items-center gap-3 p-4"><Icon name="event_available" className="text-secondary" /><span className="flex-1 text-label-lg">Booking saya</span><Icon name="chevron_right" /></Link>
        <button className="btn-ghost text-error" onClick={signOut}><Icon name="logout" /> Keluar</button>
      </div>
      <Toast text={toast} clear={() => setToast('')} />
    </div>
  )
}
