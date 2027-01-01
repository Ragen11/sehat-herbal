import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId) {
    const { data } = await supabase.from('profiles').select('id, full_name, role').eq('id', userId).maybeSingle()
    setProfile(data)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session) await loadProfile(data.session.user.id)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) setProfile(null)
      // Hindari panggilan Supabase langsung di dalam callback ini.
      else setTimeout(() => loadProfile(s.user.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    const { data: p, error: pe } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle()
    if (pe) { await supabase.auth.signOut(); throw new Error('Gagal membaca profil: ' + pe.message) }
    if (p?.role !== 'admin') {
      await supabase.auth.signOut()
      throw new Error('Akun ini bukan akun admin/dokter.')
    }
  }
  const signOut = () => supabase.auth.signOut()

  return (
    <AuthCtx.Provider value={{ session, profile, loading, signIn, signOut, isAdmin: profile?.role === 'admin' }}>
      {children}
    </AuthCtx.Provider>
  )
}
