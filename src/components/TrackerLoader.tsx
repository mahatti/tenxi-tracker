"use client";

import dynamic from "next/dynamic";

/**
 * Semua data ada di localStorage dan bergantung pada tanggal hari ini di perangkat pengguna,
 * jadi aplikasi dirender di browser saja (tanpa server rendering) untuk menghindari hydration mismatch.
 */
const AuthGate = dynamic(() => import("./AuthGate"), {
  ssr: false,
  loading: () => (
    <div className="flex-grow flex items-center justify-center text-sm text-slate-400">Memuat TensiTrack…</div>
  ),
});

export default function TrackerLoader() {
  return <AuthGate />;
}
