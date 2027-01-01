import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'missing-key')

export const productImageUrl = (path) =>
  path ? supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl : null

export const coverUrl = (path) =>
  path ? supabase.storage.from('article-covers').getPublicUrl(path).data.publicUrl : null
