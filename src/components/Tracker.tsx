"use client";

import { useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { ChartLine, ChevronRight, CloudUpload, House, List, LoaderCircle, RefreshCw, UserRound } from "lucide-react";
import { type BPRecord, type Session, formatDateID, generateSampleData, sanitizeRecords } from "@/lib/bp";
import { clearLocalRecords, errorMessage, readLocalRecords, useReadings } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { exportBackup, exportToExcel, importFromExcel } from "@/lib/export";
import { btnPrimary, btnSoft, ConfirmModal, Modal, Toaster, useToasts, type ConfirmRequest } from "./ui";
import Header from "./Header";
import ProfileSheet from "./ProfileSheet";
import { displayName } from "@/lib/authErrors";
import InfoModal from "./InfoModal";
import HomePanel from "./HomePanel";
import RecordForm, { type FormValues } from "./RecordForm";
import ReadingDetail from "./ReadingDetail";
import TrendChart from "./TrendChart";
import HistoryList from "./HistoryList";

type Tab = "home" | "chart" | "history";

export default function Tracker({ user }: { user: User }) {
  const { records, status, loadError, reload, add, update, remove, replaceAll, merge } = useReadings(user.id);
  const { toasts, showToast } = useToasts();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [form, setForm] = useState<{ editing: BPRecord | null; session?: Session; key: number } | null>(null);
  const [detail, setDetail] = useState<BPRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [localRecords, setLocalRecords] = useState(readLocalRecords); // catatan dari versi lama (hanya browser)

  const [profileOpen, setProfileOpen] = useState(false);
  const hasName = typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim() !== "";
  const name = displayName(user.email, user.user_metadata?.name);

  /** Jalankan aksi database dengan status sibuk dan notifikasi. Mengembalikan true jika berhasil. */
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

  function openForm(editing: BPRecord | null, session?: Session) {
    setDetail(null);
    setForm({ editing, session, key: Date.now() });
  }

  function switchTab(t: Tab) {
    setTab(t);
    window.scrollTo({ top: 0 });
  }

  async function handleSubmit(v: FormValues) {
    if (!v.date || [v.systolic, v.diastolic, v.pulse].some(Number.isNaN)) {
      showToast("Isi angka sistolik, diastolik, dan nadi.", "error");
      return;
    }
    if (v.systolic <= v.diastolic) {
      showToast("Sistolik (angka atas) harus lebih besar dari diastolik (angka bawah).", "error");
      return;
    }

    const editId = form?.editing?.id;
    const existing = records.find((r) => r.date === v.date && r.session === v.session && r.id !== editId);

    if (existing) {
      setConfirm({
        title: "Ganti catatan lama?",
        message: `Sesi ${v.session.toLowerCase()} tanggal ${formatDateID(v.date)} sudah tercatat ${existing.systolic}/${existing.diastolic} mmHg. Ganti dengan ${v.systolic}/${v.diastolic}?`,
        okLabel: "Ganti",
        tone: "default",
        onConfirm: async () => {
          const ok = await run(async () => {
            if (editId) await remove(editId); // catatan yang diubah dipindah ke sesi yang sudah terisi
            await update(existing.id, v);
          }, "Catatan diperbarui.");
          if (ok) setForm(null);
        },
      });
      return;
    }

    const ok = editId
      ? await run(() => update(editId, v), "Perubahan disimpan.")
      : await run(() => add(v), `Tensi ${v.session.toLowerCase()} tersimpan.`);
    if (ok) setForm(null);
  }

  function handleDelete(r: BPRecord) {
    setConfirm({
      title: "Hapus catatan ini?",
      message: `${r.systolic}/${r.diastolic} mmHg, ${r.session.toLowerCase()} ${formatDateID(r.date)}. Catatan yang dihapus tidak bisa dikembalikan.`,
      okLabel: "Hapus",
      onConfirm: async () => {
        if (await run(() => remove(r.id), "Catatan dihapus.", "info")) setDetail(null);
      },
    });
  }

  function handleSample() {
    const load = () => run(() => replaceAll(generateSampleData()), "Data contoh dimuat.");
    if (records.length === 0) return void load();
    setConfirm({
      title: "Ganti dengan data contoh?",
      message: `Semua ${records.length} catatan Anda akan dihapus dan diganti data contoh 7 hari.`,
      okLabel: "Ganti",
      onConfirm: load,
    });
  }

  function handleReset() {
    if (records.length === 0) {
      showToast("Belum ada catatan untuk dihapus.", "info");
      return;
    }
    setConfirm({
      title: "Hapus semua data?",
      message: `Semua ${records.length} catatan akan dihapus permanen. Simpan cadangan atau unduh Excel dulu jika masih perlu.`,
      okLabel: "Hapus semua",
      onConfirm: () => run(() => replaceAll([]), "Semua catatan dihapus.", "info"),
    });
  }

  function handleBackup() {
    if (records.length === 0) {
      showToast("Belum ada catatan untuk dicadangkan.", "error");
      return;
    }
    exportBackup(records);
    showToast("File cadangan diunduh.", "success");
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
      title: "Pulihkan cadangan?",
      message: `Ditemukan ${restored.length} catatan. Catatan Anda sekarang (${records.length}) akan diganti.`,
      okLabel: "Pulihkan",
      onConfirm: () => run(() => replaceAll(restored), `${restored.length} catatan dipulihkan.`),
    });
  }

  async function handleImportLocal() {
    const ok = await run(() => merge(localRecords), `${localRecords.length} catatan dari browser ini diimpor.`);
    if (ok) {
      clearLocalRecords();
      setLocalRecords([]);
    }
  }

  function handleDismissLocal() {
    setConfirm({
      title: "Abaikan catatan lama?",
      message: `${localRecords.length} catatan lama di browser ini akan dihapus tanpa diimpor.`,
      okLabel: "Hapus",
      onConfirm: () => {
        clearLocalRecords();
        setLocalRecords([]);
      },
    });
  }

  async function handleImportExcel(file: File) {
    let parsed: Awaited<ReturnType<typeof importFromExcel>>;
    try {
      parsed = await importFromExcel(file);
    } catch (err) {
      const reason = err instanceof Error && err.message.startsWith("Kolom") ? ` ${err.message}` : "";
      showToast(`File Excel tidak bisa dibaca.${reason}`, "error");
      return;
    }
    const taken = new Set(records.map((r) => `${r.date}|${r.session}`));
    const fresh = parsed.records.filter((r) => !taken.has(`${r.date}|${r.session}`));
    const already = parsed.records.length - fresh.length;
    const skippedNote = parsed.skipped ? ` ${parsed.skipped} baris dilewati karena tidak lengkap atau angkanya tidak wajar.` : "";

    if (fresh.length === 0) {
      showToast(
        parsed.records.length ? "Semua catatan di file ini sudah ada." : `Tidak ada catatan yang bisa diimpor.${skippedNote}`,
        "info",
      );
      return;
    }
    setConfirm({
      title: `Impor ${fresh.length} catatan?`,
      message:
        `${fresh.length} catatan baru dari "${file.name}" akan ditambahkan.` +
        (already ? ` ${already} catatan dengan tanggal dan sesi yang sudah ada tidak diubah.` : "") +
        skippedNote,
      okLabel: "Impor",
      tone: "default",
      onConfirm: () => run(() => merge(fresh), `${fresh.length} catatan diimpor.`),
    });
  }

  async function handleExport() {
    if (records.length === 0) {
      showToast("Belum ada catatan untuk diunduh.", "error");
      return;
    }
    try {
      const filename = await exportToExcel(records);
      showToast(`"${filename}" diunduh.`, "success");
    } catch (err) {
      console.error(err);
      showToast("Gagal membuat file Excel.", "error");
    }
  }

  const show = (t: Tab) => (tab === t ? "" : "hidden lg:block");

  return (
    <>
      <Toaster toasts={toasts} />
      <ConfirmModal request={confirm} onClose={() => setConfirm(null)} />
      <InfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
      <ProfileSheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
        onSaved={(msg) => {
          setProfileOpen(false);
          showToast(msg, "success");
        }}
      />
      <ReadingDetail
        record={detail}
        onClose={() => setDetail(null)}
        onEdit={(r) => openForm(r)}
        onDelete={handleDelete}
      />
      <Modal open={!!form} onClose={() => setForm(null)} label="Catat tensi">
        {form && (
          <RecordForm
            key={form.key}
            records={records}
            editing={form.editing}
            initialSession={form.session}
            busy={busy}
            onSubmit={handleSubmit}
            onClose={() => setForm(null)}
          />
        )}
      </Modal>

      <Header
        name={name}
        email={user.email}
        avatarUrl={typeof user.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : null}
        actions={{
          onInfo: () => setInfoOpen(true),
          onExport: handleExport,
          onImportExcel: handleImportExcel,
          onBackup: handleBackup,
          onRestore: handleRestore,
          onSample: handleSample,
          onReset: handleReset,
          onSignOut: () => supabase?.auth.signOut(),
          onProfile: () => setProfileOpen(true),
        }}
      />

      <main className="mx-auto w-full max-w-6xl flex-grow px-4 pt-3 pb-28 sm:px-6 lg:pb-12">
        {status === "loading" && (
          <div className="flex items-center justify-center gap-2 py-24 text-base text-muted">
            <LoaderCircle className="h-5 w-5 animate-spin" /> Memuat catatan…
          </div>
        )}

        {status === "error" && (
          <div className="mx-auto my-16 max-w-md rounded-3xl bg-white p-6 text-center">
            <p className="text-lg font-semibold text-ink">Catatan belum bisa dimuat</p>
            <p className="mt-1 text-[15px] text-muted">{loadError}</p>
            <button onClick={() => reload()} className={`${btnPrimary} mt-4`}>
              <RefreshCw className="h-5 w-5" /> Coba lagi
            </button>
          </div>
        )}

        {status === "ready" && (
          <>
            {!hasName && (
              <button
                onClick={() => setProfileOpen(true)}
                className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-brand-50 px-5 py-4 text-left transition hover:bg-brand-100"
              >
                <UserRound className="h-6 w-6 shrink-0 text-brand-600" />
                <span className="flex-1">
                  <span className="block text-base font-semibold text-brand-700">Tambahkan nama Anda</span>
                  <span className="block text-sm text-brand-700/80">Agar sapaan di atas memakai nama panggilan Anda.</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-brand-600" />
              </button>
            )}

            {localRecords.length > 0 && (
              <div className="mb-4 rounded-3xl bg-brand-50 p-5">
                <p className="flex items-start gap-3 text-[15px] leading-relaxed text-brand-700">
                  <CloudUpload className="mt-0.5 h-5 w-5 shrink-0" />
                  Ada {localRecords.length} catatan dari versi lama di browser ini. Impor ke akun Anda?
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
                  <button onClick={handleDismissLocal} disabled={busy} className={btnSoft}>
                    Abaikan
                  </button>
                  <button onClick={handleImportLocal} disabled={busy} className={btnPrimary}>
                    Impor
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
              <div className={`lg:col-span-5 ${show("home")}`}>
                <div className="lg:sticky lg:top-4">
                  <HomePanel
                    records={records}
                    onAdd={(s) => openForm(null, s)}
                    onOpen={setDetail}
                    onShowChart={() => switchTab("chart")}
                  />
                </div>
              </div>
              <div className="space-y-6 lg:col-span-7">
                <div className={show("chart")}>
                  <TrendChart records={records} onToast={showToast} />
                </div>
                <div className={show("history")}>
                  <HistoryList records={records} onOpen={setDetail} onSample={handleSample} />
                </div>
              </div>
            </div>
          </>
        )}

        <p className="mt-10 text-center text-sm text-muted">
          TensiTrack membantu mencatat, bukan pengganti pemeriksaan dokter.
        </p>
      </main>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-3 rounded-3xl bg-white p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-lg ring-1 ring-line lg:hidden"
      >
        <NavButton active={tab === "home"} onClick={() => switchTab("home")} icon={<House />} label="Beranda" />
        <NavButton active={tab === "chart"} onClick={() => switchTab("chart")} icon={<ChartLine />} label="Grafik" />
        <NavButton active={tab === "history"} onClick={() => switchTab("history")} icon={<List />} label="Riwayat" />
      </nav>
    </>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[13px] transition [&_svg]:h-6 [&_svg]:w-6 ${
        active ? "bg-brand-50 font-semibold text-brand-600" : "font-medium text-muted hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
