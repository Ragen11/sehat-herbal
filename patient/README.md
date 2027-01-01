# SehatHerbal (aplikasi pasien)

Aplikasi pasien mobile-first (maks. lebar 448px di desktop) berbasis React 18 + Vite + Tailwind CSS + Supabase.

## Menjalankan
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (project Supabase yang sama dengan `admin/` dan `landing/`).
3. `npm run dev`

## Fitur Utama
- **Beranda:** Status praktik dokter, pesanan berjalan realtime, akses cepat layanan, pencarian keluhan, dan artikel edukasi terbaru.
- **Konsultasi Online:** Mulai sesi chat dengan dokter, ruang chat realtime, kirim foto, dan masukkan resep dokter ke keranjang dalam satu klik.
- **Booking Offline:** Cek slot jadwal kosong otomatis (`available_slots`) dan pesan kunjungan tatap muka.
- **Apotek, Keranjang & Checkout:** Katalog herbal dengan filter kategori, keranjang tersimpan per akun (otomatis gabung dari guest), pilihan antar atau ambil di klinik (`create_order`).
- **Pesanan, Alamat & Profil:** Pelacakan progres pesanan realtime, manajemen alamat pengiriman, dan pengaturan akun.
- **Ensiklopedia & Asisten Chatbot:** Artikel herbal, serta asisten otomatis berbasis FAQ & info herbal yang ditinjau dokter.
