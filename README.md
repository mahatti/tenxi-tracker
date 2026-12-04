# TensiTrack — Pencatat Tekanan Darah

Aplikasi web untuk mencatat dan memantau tekanan darah (sistolik/diastolik) dan detak jantung, sesi pagi & malam.
Dibuat dengan Next.js (App Router), React, Tailwind CSS, Chart.js, dan SheetJS.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000
```

Build produksi:

```bash
npm run build
npm start
```

## Fitur

- Input harian (tanggal, sesi Pagi/Malam, sistolik, diastolik, pulse, catatan) dengan klasifikasi otomatis (AHA & Kemenkes RI)
- Kartu ringkasan, grafik tren dengan filter rentang & sesi, simpan grafik sebagai PNG
- Tabel riwayat dengan pencarian, edit, dan hapus
- Export Excel (.xlsx), Backup/Restore JSON
- Impor dari Excel/CSV: kolom Tanggal, Sesi, Sistolik, Diastolik, Nadi (Catatan opsional). File hasil export
  bisa langsung diimpor kembali; catatan dengan tanggal & sesi yang sudah ada tidak diubah.

## Aplikasi di layar utama (PWA)

TensiTrack bisa dipasang seperti aplikasi: menu akun → **Pasang di layar utama**
(Android/Chrome langsung memasang; iPhone menampilkan petunjuk Safari → Bagikan → Tambahkan ke Layar Utama).

- `src/app/manifest.ts` — nama, warna, ikon aplikasi
- `public/sw.js` — service worker (aktif di produksi saja): halaman tetap bisa dibuka tanpa internet,
  data tetap diambil langsung dari Supabase
- Ikon dibuat dari logo dengan `node scripts/generate-icons.mjs`

## Database (Supabase)

Data disimpan di tabel `readings` pada Supabase (Postgres) dan hanya bisa dibaca pemiliknya (Row Level Security).

1. Supabase Dashboard → **SQL Editor** → jalankan isi `supabase/schema.sql`, lalu `supabase/avatars.sql`
   (penyimpanan foto profil).
2. Salin `.env.example` menjadi `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys). Jangan pakai secret/service_role key.
3. Authentication → URL Configuration: pastikan **Site URL** / Redirect URLs berisi alamat aplikasi
   (mis. `http://localhost:3000` dan domain produksi) agar link konfirmasi email berfungsi.
4. `npm run dev`, lalu daftar akun.

Catatan lama dari versi tanpa server (localStorage, kunci `tensitrack_records_v1`) akan ditawarkan untuk diimpor
ke akun saat pertama kali masuk dari browser yang sama.

## Struktur

- `src/lib/bp.ts` — tipe data, klasifikasi, format tanggal, data contoh
- `src/lib/supabase.ts` — klien Supabase
- `src/lib/store.ts` — baca/tulis tabel `readings` (`useReadings`), impor data lama
- `src/components/AuthGate.tsx`, `AuthScreen.tsx` — login/daftar
- `supabase/schema.sql` — skema tabel & kebijakan RLS
- `src/lib/export.ts` — export Excel, backup JSON, unduh grafik
- `src/components/` — komponen UI (`Tracker` adalah halaman utama)
