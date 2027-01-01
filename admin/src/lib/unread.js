import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Jumlah pesan lawan bicara yang belum dibaca (RLS membatasi ke konsultasi milik pengguna).
export function useUnread(userId) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!userId) { setN(0); return }
    const load = async () => {
      const { count } = await supabase.from('messages').select('id', { count: 'exact', head: true })
        .is('read_at', null).neq('sender_id', userId)
      setN(count ?? 0)
    }
    load()
    const ch = supabase.channel('unread-' + userId + '-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [userId])
  return n
}
