import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isConfigured } from '../lib/supabase'
import Icon from '../components/Icon'

const MSG = {
  'Invalid login credentials': 'Email atau password salah.',
  'Email not confirmed': 'Email belum dikonfirmasi. Cek kotak masuk email Anda.',
  'User already registered': 'Email ini sudah terdaftar. Silakan masuk.',
}

export default function Auth() {
  const { session, signIn, signUp } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || '/'
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ full_name: '', phone: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  if (session) return <Navigate to={next} replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setInfo('')
    try {
      if (mode === 'login') { await signIn(f.email, f.password); nav(next, { replace: true }) }
      else {
        const loggedIn = await signUp(f)
        if (loggedIn) nav(next, { replace: true })
        else { setInfo('Pendaftaran berhasil. Kami mengirim email konfirmasi; buka tautannya lalu masuk.'); setMode('login') }
      }
    } catch (err) { setError(MSG[err.message] || err.message) }
    finally { setBusy(false) }
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-md content-center bg-gradient-to-b from-primary-fixed via-surface to-surface p-6">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 animate-float grid h-16 w-16 place-items-center rounded-2xl bg-primary-container text-on-primary"><Icon name="eco" fill className="!text-4xl" /></div>
        <h1 className="text-headline-lg text-primary-container">SehatHerbal</h1>
        <p className="text-on-surface-variant">{mode === 'login' ? 'Masuk untuk konsultasi, pesan produk, dan booking' : 'Buat akun pasien baru'}</p>
      </div>
      <form onSubmit={submit} className="card grid gap-3 p-5">
        {!isConfigured && <p className="rounded-xl bg-error-container p-3 text-label-md text-on-error-container">File .env belum diisi.</p>}
        {info && <p className="rounded-xl bg-secondary-container p-3 text-label-md text-on-secondary-container">{info}</p>}
        {mode === 'register' && (<>
          <div><label className="label">Nama lengkap</label><input className="input" required value={f.full_name} onChange={set('full_name')} autoComplete="name" /></div>
          <div><label className="label">Nomor HP / WhatsApp</label><input className="input" type="tel" required value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="08xxxxxxxxxx" /></div>
        </>)}
        <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={set('email')} autoComplete="username" /></div>
        <div><label className="label">Password</label><input className="input" type="password" required minLength={6} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></div>
        {error && <p className="text-label-md text-error">{error}</p>}
        <button className="btn-primary" disabled={busy || !isConfigured}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}</button>
        <button type="button" className="text-label-lg text-secondary" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
        </button>
      </form>
    </div>
  )
}