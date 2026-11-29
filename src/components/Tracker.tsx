"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CloudUpload, LoaderCircle, RefreshCw, TriangleAlert } from "lucide-react";
import { type BPRecord, formatDateID, generateSampleData, sanitizeRecords } from "@/lib/bp";
import { clearLocalRecords, errorMessage, readLocalRecords, useReadings } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { exportBackup, exportToExcel } from "@/lib/export";
import { ConfirmModal, Toaster, useToasts, type ConfirmRequest } from "./ui";
import Header from "./Header";
import InfoModal from "./InfoModal";
import SummaryCards from "./SummaryCards";
import RecordForm, { type FormValues } from "./RecordForm";
import TrendChart from "./TrendChart";
import HistoryTable from "./HistoryTable";

export default function Tracker({ user }: { user: User }) {
  const { records, status, loadError, reload, add, update, remove, replaceAll, merge } = useReadings(user.id);
  const { toasts, showToast } = useToasts();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [editing, setEditing] = useState<BPRecord | null>(null);
  const [formKey, setFormKey] = useState(0); // changing the key resets the form
  const [busy, setBusy] = useState(false);
  const [localRecords, setLocalRecords] = useState(readLocalRecords); // readings from the old browser-only version

  /** Run a database action with a busy flag and a toast for success or failure. Returns true on success. */
  async function run(action: () => Promise<void>, success: string, type: "success" | "info" = "success") {
    setBusy(true);
    try {
      await action();
      showToast(success, type);
      return true;
    } catch (err) {
      showToast(errorMessage(err), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setEditing(null);
    setFormKey((k) => k + 1);
  }

  async function handleSubmit(v: FormValues) {
    if (!v.date || [v.systolic, v.diastolic, v.pulse].some(Number.isNaN)) {
      showToast("Mohon lengkapi angka Sistolik, Diastolik, dan Pulse.", "error");
      return;
    }
    if (v.systolic <= v.diastolic) {
      showToast("Nilai Sistolik (atas) harus lebih besar dari Diastolik (bawah).", "error");
      return;
    }

    const editId = editing?.id;
    const existing = records.find((r) => r.date === v.date && r.session === v.session && r.id !== editId);

    if (existing) {
      setConfirm({
        title: "Data Sesi Sudah Ada",
        message: `Catatan untuk tanggal ${formatDateID(v.date)} sesi ${v.session} sudah tersimpan sebelumnya (${existing.systolic}/${existing.diastolic} mmHg). Apakah Anda ingin menimpanya dengan data baru ini?`,
        okLabel: "Ya, Timpa",
        onConfirm: async () => {
          const ok = await run(async () => {
            if (editId) await remove(editId); // the edited reading moved onto an occupied slot
            await update(existing.id, v);
          }, "Data sesi berhasil diperbarui!");
          if (ok) resetForm();
        },
      });
      return;
    }

    const ok = editId
      ? await run(() => update(editId, v), "Perubahan data berhasil disimpan!")
      : await run(() => add(v), `Data tekanan darah sesi ${v.session} berhasil dicatat!`);
    if (ok) resetForm();
  }

  function handleEdit(r: BPRecord) {
    setEditing(r);
    setFormKey((k) => k + 1);
  }

  function handleDelete(r: BPRecord) {
    setConfirm({
      title: "Hapus Catatan",
      message: `Hapus data tanggal ${formatDateID(r.date)} (${r.session}) dengan hasil ${r.systolic}/${r.diastolic} mmHg?`,
      okLabel: "Ya, Hapus",
      onConfirm: async () => {
        const ok = await run(() => remove(r.id), "Catatan berhasil dihapus.", "info");
        if (ok && editing?.id === r.id) resetForm();
      },
    });
  }

  function handleSample() {
    const load = async () => {
      if (await run(() => replaceAll(generateSampleData()), "Data contoh berhasil dimuat.")) resetForm();
    };
    if (records.length === 0) return void load();
    setConfirm({
      title: "Muat Data Contoh",
      message: `Seluruh ${records.length} catatan di akun Anda akan DIHAPUS dan diganti dengan data contoh 7 hari. Lanjutkan?`,
      okLabel: "Ya, Ganti",
      onConfirm: load,
    });
  }

  function handleReset() {
    if (records.length === 0) {
      showToast("Tidak ada data untuk dihapus.", "info");
      return;
    }
    setConfirm({
      title: "Reset Semua Data",
      message: `Semua ${records.length} catatan tekanan darah di akun Anda akan dihapus permanen dari server dan tidak dapat dikembalikan. Pastikan Anda sudah membuat Backup atau Export Excel jika perlu.`,
      okLabel: "Ya, Hapus Semua",
      onConfirm: async () => {
        if (await run(() => replaceAll([]), "Seluruh data berhasil dihapus.", "info")) resetForm();
      },
    });
  }

  function handleBackup() {
    if (records.length === 0) {
      showToast("Belum ada data untuk dicadangkan.", "error");
      return;
    }
    exportBackup(records);
    showToast("File cadangan berhasil diunduh.", "success");
  }

  async function handleRestore(file: File) {
    let restored: BPRecord[];
    try {
      const data = JSON.parse(await file.text());
      restored = sanitizeRecords(Array.isArray(data) ? data : data?.records);
      if (restored.length === 0) throw new Error("empty");
    } catch {
      showToast("File cadangan tidak valid atau kosong.", "error");
      return;
    }
    setConfirm({
      title: "Pulihkan Data Cadangan",
      message: `Ditemukan ${restored.length} catatan. Data di akun Anda saat ini (${records.length} catatan) akan diganti. Lanjutkan?`,
      onConfirm: async () => {
        if (await run(() => replaceAll(restored), `${restored.length} catatan berhasil dipulihkan.`)) resetForm();
      },
    });
  }

  async function handleImportLocal() {
    const ok = await run(() => merge(localRecords), `${localRecords.length} catatan dari browser ini berhasil diimpor.`);
    if (ok) {
      clearLocalRecords();
      setLocalRecords([]);
    }
  }

  function handleDismissLocal() {
    setConfirm({
      title: "Abaikan Data Lama",
      message: `${localRecords.length} catatan lama di browser ini akan dihapus tanpa diimpor. Lanjutkan?`,
      okLabel: "Ya, Hapus",
      onConfirm: () => {
        clearLocalRecords();
        setLocalRecords([]);
      },
    });
  }

  async function handleExport() {
    if (records.length === 0) {
      showToast("Belum ada data pengukuran untuk diekspor ke Excel.", "error");
      return;
    }
    try {
      const filename = await exportToExcel(records);
      showToast(`File Excel "${filename}" berhasil diunduh!`, "success");
    } catch (err) {
      console.error(err);
      showToast("Terjadi kesalahan saat membuat file Excel.", "error");
    }
  }

  return (
    <>
      <Toaster toasts={toasts} />
      <ConfirmModal request={confirm} onClose={() => setConfirm(null)} />
      <InfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />

      <Header
        onInfo={() => setInfoOpen(true)}
        onExport={handleExport}
        email={user.email}
        onSignOut={() => supabase?.auth.signOut()}
      />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {status === "loading" && (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400">
            <LoaderCircle className="w-4 h-4 animate-spin" /> Memuat data…
          </div>
        )}

        {status === "error" && (
          <div className="max-w-lg mx-auto my-16 bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-3">
            <TriangleAlert className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">Gagal memuat data dari server</p>
            <p className="text-xs text-slate-500">{loadError}</p>
            <button
              onClick={() => reload()}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-medical-600 hover:bg-medical-700 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Coba Lagi
            </button>
          </div>
        )}

        {status === "ready" && (
          <>
            {localRecords.length > 0 && (
              <div className="bg-medical-50 border border-medical-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CloudUpload className="w-5 h-5 text-medical-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-medical-900">
                    Ditemukan <strong>{localRecords.length} catatan</strong> yang tersimpan di browser ini dari versi
                    sebelumnya. Impor ke akun Anda agar tersimpan di server?
                  </p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={handleDismissLocal}
                    disabled={busy}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 transition"
                  >
                    Abaikan
                  </button>
                  <button
                    onClick={handleImportLocal}
                    disabled={busy}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-white bg-medical-600 hover:bg-medical-700 disabled:opacity-60 transition"
                  >
                    Impor Sekarang
                  </button>
                </div>
              </div>
            )}

            <SummaryCards records={records} />

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <RecordForm
                key={formKey}
                records={records}
                editing={editing}
                busy={busy}
                onSubmit={handleSubmit}
                onCancelEdit={resetForm}
              />
              <TrendChart records={records} onToast={showToast} />
            </section>

            <HistoryTable
              records={records}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSample={handleSample}
              onReset={handleReset}
              onBackup={handleBackup}
              onRestore={handleRestore}
            />
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} <strong>TensiTrack</strong> — Data tersimpan aman di akun Anda.
          </p>
          <p className="text-slate-400">Disclaimer: Alat bantu pencatatan, bukan pengganti diagnosis medis profesional.</p>
        </div>
      </footer>
    </>
  );
}
