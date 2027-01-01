# SehatHerbal Admin (web)

Dashboard dokter & operasional klinik berbasis React 18 + Vite + Tailwind CSS + Supabase.

## Menjalankan
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`
   (Supabase Dashboard > Project Settings > API; pakai anon/publishable key, JANGAN `service_role`).
3. `npm run dev`, lalu login dengan akun dokter (role `admin`).

## Fitur Utama
- **Login Admin:** Autentikasi Supabase dengan validasi role `admin`.
- **Overview & Laporan:** Ringkasan omzet produk & konsultasi, laba kotor, tren harian, produk terlaris, antrean hari ini, stok menipis, serta ekspor CSV.
- **Chat & Konsultasi:** Obrolan realtime dengan pasien, kirim foto, dan form pembuatan resep herbal terstruktur (`create_prescription`).
- **Booking Offline:** Antrean harian bernomor otomatis, konfirmasi/catatan status, dan pengaturan jam praktik & hari libur.
- **Produk, Stok & Pesanan:** CRUD katalog herbal dengan crop foto `<canvas>`, HPP & estimasi margin, pantau stok, serta pengelolaan pesanan masuk realtime.
- **Pengaturan Klinik:** Profil dokter & biaya konsultasi/ongkir, manajemen artikel edukasi, dan pengelolaan chatbot (info herbal ditinjau, FAQ, batas harian, riwayat percakapan).
