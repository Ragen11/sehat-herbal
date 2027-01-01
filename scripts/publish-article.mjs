/**
 * Skrip utilitas lokal untuk otomatisasi artikel mingguan SehatHerbal -> Supabase.
 * Menggunakan Node.js built-in fetch (tanpa dependensi tambahan).
 *
 * Pemakaian:
 *   node scripts/publish-article.mjs --list
 *   node scripts/publish-article.mjs --publish path/ke/artikel.json
 *   node scripts/publish-article.mjs --doctor-photo path/ke/foto-dokter.jpg
 *
 * Konfigurasi kredensial di scripts/.env (lihat scripts/.env.example).
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

function parseEnv(filePath) {
  if (!fs.existsSync(filePath)) return {}
  return Object.fromEntries(
    fs
      .readFileSync(filePath, 'utf8')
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
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || ''
const ADMIN_EMAIL = env.SUPABASE_ADMIN_EMAIL || ''
const ADMIN_PASSWORD = env.SUPABASE_ADMIN_PASSWORD || ''

if (!SUPABASE_URL) {
  console.error('Error: SUPABASE_URL / VITE_SUPABASE_URL tidak ditemukan.')
  process.exit(1)
}

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

async function getWriteHeaders() {
  if (SERVICE_ROLE_KEY) {
    return {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    }
  }
  if (ANON_KEY && ADMIN_EMAIL && ADMIN_PASSWORD) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    })
    if (!res.ok) {
      throw new Error(`Gagal login admin (${res.status}): ${await res.text()}`)
    }
    const data = await res.json()
    return {
      apikey: ANON_KEY,
      Authorization: `Bearer ${data.access_token}`,
    }
  }
  throw new Error(
    'Kredensial tulis Supabase belum diatur. Isi SUPABASE_SERVICE_ROLE_KEY (atau SUPABASE_ADMIN_EMAIL + SUPABASE_ADMIN_PASSWORD) di scripts/.env'
  )
}

async function listArticles() {
  const key = SERVICE_ROLE_KEY || ANON_KEY
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/disease_articles?select=id,slug,title,category,is_published,created_at&order=created_at.desc`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  )
  if (!res.ok) throw new Error(`Gagal mengambil daftar artikel (${res.status}): ${await res.text()}`)
  const rows = await res.json()
  console.log(JSON.stringify(rows, null, 2))
}

async function uploadToCovers(headers, localFilePath, storagePath) {
  const ext = path.extname(localFilePath).toLowerCase()
  const contentType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
  const buf = fs.readFileSync(localFilePath)
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/article-covers/${storagePath}`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: buf,
  })
  if (!res.ok) {
    throw new Error(`Gagal unggah gambar ke article-covers (${res.status}): ${await res.text()}`)
  }
  return storagePath
}

async function publishArticle(jsonPath) {
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  const title = String(raw.title || '').trim()
  const content = String(raw.content || '').trim()
  if (!title || !content) throw new Error('Field title dan content wajib diisi.')

  const slug = slugify(raw.slug || title)
  if (!slug) throw new Error('Slug tidak valid.')

  const headers = await getWriteHeaders()
  const id = raw.id || crypto.randomUUID()
  let cover_path = raw.cover_path || null

  if (raw.image_path) {
    const resolvedImg = path.isAbsolute(raw.image_path)
      ? raw.image_path
      : path.resolve(path.dirname(jsonPath), raw.image_path)
    if (!fs.existsSync(resolvedImg)) {
      throw new Error(`File thumbnail tidak ditemukan: ${resolvedImg}`)
    }
    const ext = path.extname(resolvedImg).toLowerCase().replace('.', '') || 'jpg'
    const normalizedExt = ext === 'jpeg' ? 'jpg' : ext
    const targetPath = `articles/${id}-${Date.now()}.${normalizedExt}`
    cover_path = await uploadToCovers(headers, resolvedImg, targetPath)
  }

  const words = content.split(/\s+/).filter(Boolean).length
  const payload = {
    id,
    slug,
    title,
    category: raw.category ? String(raw.category).trim() : 'Bahan Herbal',
    summary: raw.summary ? String(raw.summary).trim() : null,
    content,
    cover_path,
    is_published: raw.is_published !== false,
    read_minutes: Number(raw.read_minutes) || Math.max(1, Math.ceil(words / 200)),
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/disease_articles`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(`Gagal menyimpan artikel (${res.status}): ${await res.text()}`)
  }
  const saved = await res.json()
  console.log('Artikel berhasil diterbitkan:', JSON.stringify(saved[0] ?? payload, null, 2))
}

async function updateDoctorPhoto(localImgPath) {
  if (!fs.existsSync(localImgPath)) {
    throw new Error(`File foto dokter tidak ditemukan: ${localImgPath}`)
  }
  const headers = await getWriteHeaders()
  const ext = path.extname(localImgPath).toLowerCase().replace('.', '') || 'jpg'
  const normalizedExt = ext === 'jpeg' ? 'jpg' : ext
  const storagePath = `doctor/photo-${Date.now()}.${normalizedExt}`
  await uploadToCovers(headers, localImgPath, storagePath)

  const res = await fetch(`${SUPABASE_URL}/rest/v1/clinic_settings?id=eq.1`, {
    method: 'PATCH',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ doctor_photo_path: storagePath }),
  })
  if (!res.ok) {
    throw new Error(`Gagal memperbarui foto dokter (${res.status}): ${await res.text()}`)
  }
  const updated = await res.json()
  console.log('Foto dokter berhasil diperbarui:', updated[0]?.doctor_photo_path || storagePath)
}

const [, , flag, arg] = process.argv
try {
  if (flag === '--list') {
    await listArticles()
  } else if (flag === '--publish' && arg) {
    await publishArticle(path.resolve(arg))
  } else if (flag === '--doctor-photo' && arg) {
    await updateDoctorPhoto(path.resolve(arg))
  } else {
    console.log('Penggunaan:')
    console.log('  node scripts/publish-article.mjs --list')
    console.log('  node scripts/publish-article.mjs --publish artikel.json')
    console.log('  node scripts/publish-article.mjs --doctor-photo foto.jpg')
    process.exit(1)
  }
} catch (err) {
  console.error(err.message || err)
  process.exit(1)
}
