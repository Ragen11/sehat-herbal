# SehatHerbal Landing Page (web publik)

React + Vite + Tailwind CSS + Supabase. Menggunakan token desain *Botanical Clinical Intelligence* yang konsisten dengan `patient/` dan `admin/`.

## Menjalankan
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, dan `VITE_PATIENT_APP_URL` (default `http://localhost:5173`).
3. `npm run dev` (berjalan di `http://localhost:5175`).

## Integrasi Supabase (read-only & realtime)
- `clinic_settings`: nama klinik, profil dokter, foto, SIP, alamat, WhatsApp, biaya konsultasi, ongkir, serta status *Dokter Online* (realtime).
- `practice_schedules`: jam praktik klinik mingguan.
- `products` & `product_categories`: etalase produk herbal aktif beserta filter kategori.
- `herb_info`: indeks bahan herbal yang sudah berstatus *Ditinjau*.
- `disease_articles`: artikel edukasi terbaru yang dipublikasikan.
- `bot_faqs`: daftar pertanyaan umum (FAQ).
