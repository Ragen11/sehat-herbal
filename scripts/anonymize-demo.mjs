/**
 * Mengganti data sensitif klinik & foto dokter di Supabase dengan data dummy aman untuk portfolio/demo.
 * Pemakaian: node scripts/anonymize-demo.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

function parseEnv(p) {
  if (!fs.existsSync(p)) return {}
  return Object.fromEntries(
    fs
      .readFileSync(p, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
      })
  )
}

const env = {
  ...parseEnv(path.join(ROOT, 'landing', '.env')),
  ...parseEnv(path.join(__dirname, '.env')),
  ...process.env,
}

const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const ANON_KEY = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || ''
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || ''
const ADMIN_EMAIL = env.SUPABASE_ADMIN_EMAIL || ''
const ADMIN_PASSWORD = env.SUPABASE_ADMIN_PASSWORD || ''

if (!SUPABASE_URL) {
  console.error('Error: SUPABASE_URL tidak ditemukan.')
  process.exit(1)
}

let headers
if (ANON_KEY && ADMIN_EMAIL && ADMIN_PASSWORD) {
  const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  if (!loginRes.ok) throw new Error(`Gagal login admin (${loginRes.status}): ${await loginRes.text()}`)
  const auth = await loginRes.json()
  headers = {
    apikey: ANON_KEY,
    Authorization: `Bearer ${auth.access_token}`,
    'Content-Type': 'application/json',
  }
} else if (SERVICE_KEY) {
  headers = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    'Content-Type': 'application/json',
  }
} else {
  console.error('Error: Isi SUPABASE_ADMIN_EMAIL + SUPABASE_ADMIN_PASSWORD (atau SUPABASE_SERVICE_ROLE_KEY) di scripts/.env')
  process.exit(1)
}

// 1. Cek foto dokter lama agar bisa dibersihkan dari Storage
const curRes = await fetch(`${SUPABASE_URL}/rest/v1/clinic_settings?id=eq.1&select=doctor_photo_path`, { headers })
if (!curRes.ok) throw new Error(`Gagal membaca clinic_settings (${curRes.status}): ${await curRes.text()}`)
const [current] = await curRes.json()

// 2. Ubah clinic_settings menjadi data dummy & kosongkan doctor_photo_path (tampil avatar polosan)
const dummyClinic = {
  doctor_name: 'dr. Ratna Sari, M.Si.',
  specialization: 'Herbal Medik & Pengobatan Integratif',
  sip_number: '440/0128/DINKES-DEMO/2026',
  bio: 'Praktisi kesehatan herbal berbasis evidensi yang memadukan konsultasi klinis, formulasi herbal terukur, dan pendampingan gaya hidup sehat.',
  doctor_photo_path: null,
  clinic_name: 'SehatHerbal',
  clinic_address: 'Jl. Melati Botanika No. 18, Bandung (Alamat Demo)',
  whatsapp: '081200000000',
}

const patchClinic = await fetch(`${SUPABASE_URL}/rest/v1/clinic_settings?id=eq.1`, {
  method: 'PATCH',
  headers: { ...headers, Prefer: 'return=representation' },
  body: JSON.stringify(dummyClinic),
})
if (!patchClinic.ok) throw new Error(`Gagal update clinic_settings (${patchClinic.status}): ${await patchClinic.text()}`)
console.log('✓ clinic_settings berhasil diubah ke data dummy & foto dokter dikosongkan.')

// 3. Hapus file foto dokter asli dari bucket article-covers jika ada
if (current?.doctor_photo_path) {
  const delRes = await fetch(`${SUPABASE_URL}/storage/v1/object/article-covers/${current.doctor_photo_path}`, {
    method: 'DELETE',
    headers,
  })
  if (delRes.ok) console.log(`✓ Foto dokter lama dihapus dari storage: ${current.doctor_photo_path}`)
  else console.log(`Catatan: tidak dapat menghapus objek storage lama (${delRes.status}).`)
}

// 4. Anonimkan data profil pribadi (nama & nomor HP) menjadi dummy
const profRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?select=id,role,full_name`, { headers })
if (profRes.ok) {
  const profiles = await profRes.json()
  let patientIdx = 1
  for (const p of profiles) {
    const isAdmin = p.role === 'admin'
    const patch = isAdmin
      ? { full_name: 'dr. Ratna Sari, M.Si.', phone: '081200000000' }
      : { full_name: `Pasien Demo ${patientIdx}`, phone: `0812000000${String(patientIdx).padStart(2, '0')}` }
    if (!isAdmin) patientIdx++
    await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${p.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(patch),
    })
  }
  console.log(`✓ ${profiles.length} profil berhasil diubah menjadi data dummy.`)
}

// 5. Anonimkan alamat pengiriman pasien & data penerima pada pesanan
const addrRes = await fetch(`${SUPABASE_URL}/rest/v1/addresses?select=id`, { headers })
if (addrRes.ok) {
  const addrs = await addrRes.json()
  for (let i = 0; i < addrs.length; i++) {
    await fetch(`${SUPABASE_URL}/rest/v1/addresses?id=eq.${addrs[i].id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        recipient_name: `Penerima Demo ${i + 1}`,
        phone: `0812000001${String(i + 1).padStart(2, '0')}`,
        street: `Jl. Contoh Herbal No. ${i + 10}`,
        district: 'Coblong',
        city: 'Kota Bandung',
        province: 'Jawa Barat',
        postal_code: '40132',
        notes: 'Alamat demo untuk keperluan portfolio',
      }),
    })
  }
  if (addrs.length) console.log(`✓ ${addrs.length} alamat pengiriman diubah menjadi dummy.`)
}

const ordRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=id,fulfillment`, { headers })
if (ordRes.ok) {
  const orders = await ordRes.json()
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i]
    await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${o.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        recipient_name: `Pasien Demo ${i + 1}`,
        recipient_phone: `0812000002${String(i + 1).padStart(2, '0')}`,
        shipping_address: o.fulfillment === 'delivery' ? `Jl. Contoh Herbal No. ${i + 10}, Coblong, Kota Bandung, Jawa Barat 40132` : null,
      }),
    })
  }
  if (orders.length) console.log(`✓ ${orders.length} data penerima pesanan diubah menjadi dummy.`)
}

console.log('Selesai! Semua data sensitif telah diganti menjadi data dummy.')
