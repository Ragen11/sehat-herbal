import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isConfigured } from '../lib/supabase'
import Icon from '../components/Icon'

export default function Login() {
  const { signIn, isAdmin, session, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && session && isAdmin) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { await signIn(email, password) }
    catch (err) { setError(err.message === 'Invalid login credentials' ? 'Email atau password salah.' : err.message) }
    finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-primary-fixed via-surface to-secondary-container/40 p-5">
      <form onSubmit={submit} className="card w-full max-w-sm p-8 shadow-xl shadow-primary-container/10">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary-container text-on-primary"><Icon name="eco" fill className="!text-3xl" /></div>
          <h1 className="text-headline-md text-primary-container">SehatHerbal Admin</h1>
          <p className="text-on-surface-variant">Masuk untuk mengelola klinik</p>
        </div>
        {!isConfigured && (
          <p className="mb-4 rounded-xl bg-error-container p-3 text-label-md text-on-error-container">
            File .env belum diisi (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY).
          </p>
        )}
        <label className="label">Email</label>
        <input className="input mb-4" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        <label className="label">Password</label>
        <input className="input mb-4" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        {error && <p className="mb-4 text-label-md text-error">{error}</p>}
        <button className="btn-primary w-full" disabled={busy || !isConfigured}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
    </div>
  )
}
