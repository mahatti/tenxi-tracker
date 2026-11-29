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

## Penyimpanan data

Semua data disimpan di `localStorage` browser (kunci `tensitrack_records_v1`), tidak dikirim ke server.
Data hanya ada di browser & perangkat tempat dicatat — gunakan **Backup** untuk menyimpan atau memindahkan data.
Kunci yang sama dengan versi HTML lama (`legacy/index.html`), jadi data lama di origin yang sama tetap terbaca.

## Struktur

- `src/lib/bp.ts` — tipe data, klasifikasi, format tanggal, data contoh
- `src/lib/store.ts` — penyimpanan localStorage (`useRecords`, `setRecords`)
- `src/lib/export.ts` — export Excel, backup JSON, unduh grafik
- `src/components/` — komponen UI (`Tracker` adalah halaman utama)
