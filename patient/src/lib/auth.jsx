import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (id) => {
    const { data } = await supabase.from('profiles').select('id, full_name, phone').eq('id', id).maybeSingle()
    setProfile(data)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session) await loadProfile(data.session.user.id)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      if (!s) setProfile(null)
      else setTimeout(() => loadProfile(s.user.id), 0) // jangan panggil Supabase langsung di callback ini
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }
  // Mengembalikan true bila langsung login, false bila perlu konfirmasi email.
  const signUp = async ({ email, password, full_name, phone }) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name, phone } } })
    if (error) throw error
    return Boolean(data.session)
  }
  const signOut = () => supabase.auth.signOut()

  return (
    <Ctx.Provider value={{ session, profile, loading, signIn, signUp, signOut, refreshProfile: () => session && loadProfile(session.user.id) }}>
      {children}
    </Ctx.Provider>
  )
}
