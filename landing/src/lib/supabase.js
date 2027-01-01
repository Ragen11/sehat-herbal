import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'missing-key')

const pub = (bucket, path) =>
  path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : null

export const productImageUrl = (p) => pub('product-images', p)
export const coverUrl = (p) => pub('article-covers', p)

const rawPatientUrl = (import.meta.env.VITE_PATIENT_APP_URL || 'http://localhost:5173').replace(/\/+$/, '')
export const patientUrl = (path = '/') => `${rawPatientUrl}${path.startsWith('/') ? path : `/${path}`}`
