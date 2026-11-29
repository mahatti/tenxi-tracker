"use client";

import { useState } from "react";
import { type BPRecord, formatDateID, generateSampleData, newId, sanitizeRecords } from "@/lib/bp";
import { setRecords, useRecords } from "@/lib/store";
import { exportBackup, exportToExcel } from "@/lib/export";
import { ConfirmModal, Toaster, useToasts, type ConfirmRequest } from "./ui";
import Header from "./Header";
import InfoModal from "./InfoModal";
import SummaryCards from "./SummaryCards";
import RecordForm, { type FormValues } from "./RecordForm";
import TrendChart from "./TrendChart";
import HistoryTable from "./HistoryTable";

export default function Tracker() {
  const records = useRecords();
  const { toasts, showToast } = useToasts();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [editing, setEditing] = useState<BPRecord | null>(null);
  const [formKey, setFormKey] = useState(0); // ganti key = reset form

  function commit(next: BPRecord[], message: string, type: "success" | "info" = "success") {
    if (setRecords(next)) showToast(message, type);
    else showToast("Gagal menyimpan ke penyimpanan browser.", "error");
  }

  function resetForm() {
    setEditing(null);
    setFormKey((k) => k + 1);
  }

  function handleSubmit(v: FormValues) {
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
        onConfirm: () => {
          const next = records
            .filter((r) => r.id !== editId)
            .map((r) => (r.id === existing.id ? { ...r, ...v, updatedAt: Date.now() } : r));
          commit(next, "Data sesi berhasil diperbarui!");
          resetForm();
        },
      });
      return;
    }

    if (editId) {
      commit(
        records.map((r) => (r.id === editId ? { ...r, ...v, updatedAt: Date.now() } : r)),
        "Perubahan data berhasil disimpan!",
      );
    } else {
      commit([...records, { id: newId(), ...v, createdAt: Date.now() }], `Data tekanan darah sesi ${v.session} berhasil dicatat!`);
    }
    resetForm();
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
      onConfirm: () => {
        commit(
          records.filter((x) => x.id !== r.id),
          "Catatan berhasil dihapus.",
          "info",
        );
        if (editing?.id === r.id) resetForm();
      },
    });
  }

  function handleSample() {
    const load = () => {
      commit(generateSampleData(), "Data contoh berhasil dimuat.");
      resetForm();
    };
    if (records.length === 0) return load();
    setConfirm({
      title: "Muat Data Contoh",
      message:
        "Tindakan ini akan mengganti data saat ini dengan data contoh 7 hari (Pagi & Malam) untuk keperluan uji coba. Lanjutkan?",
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
      message:
        "Semua riwayat tekanan darah dan pulse akan dihapus permanen dari penyimpanan browser ini. Pastikan Anda sudah membuat Backup atau Export Excel jika perlu.",
      okLabel: "Ya, Hapus Semua",
      onConfirm: () => {
        commit([], "Seluruh data berhasil dihapus.", "info");
        resetForm();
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
      message: `Ditemukan ${restored.length} catatan. Data saat ini (${records.length} catatan) akan diganti. Lanjutkan?`,
      onConfirm: () => {
        commit(restored, `${restored.length} catatan berhasil dipulihkan.`);
        resetForm();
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

      <Header onInfo={() => setInfoOpen(true)} onExport={handleExport} />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <SummaryCards records={records} />

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <RecordForm
            key={formKey}
            records={records}
            editing={editing}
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
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} <strong>TensiTrack</strong> — Data tersimpan di browser perangkat ini.
          </p>
          <p className="text-slate-400">Disclaimer: Alat bantu pencatatan, bukan pengganti diagnosis medis profesional.</p>
        </div>
      </footer>
    </>
  );
}
