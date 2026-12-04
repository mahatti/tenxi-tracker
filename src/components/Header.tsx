"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  BookOpen,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileUp,
  HeartPulse,
  LogOut,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { formatDayLong, todayString } from "@/lib/bp";
import { promptInstall, useInstallState } from "@/lib/pwa";
import InstallHelp from "./InstallHelp";

export interface MenuActions {
  onInfo: () => void;
  onExport: () => void;
  onImportExcel: (file: File) => void;
  onBackup: () => void;
  onRestore: (file: File) => void;
  onSample: () => void;
  onReset: () => void;
  onSignOut: () => void;
  onProfile: () => void;
}

export default function Header({
  name,
  email,
  actions,
}: {
  name: string;
  email?: string;
  actions: MenuActions;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const excelRef = useRef<HTMLInputElement>(null);
  const install = useInstallState();
  const [installHelp, setInstallHelp] = useState(false);

  async function handleInstall() {
    if (!(await promptInstall())) setInstallHelp(true);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(fn: () => void) {
    setOpen(false);
    fn();
  }

  const fileHandler =
    (fn: (file: File) => void) => (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = ""; // agar file yang sama bisa dipilih lagi
      if (file) fn(file);
    };

  return (
    <>
      <InstallHelp open={installHelp} onClose={() => setInstallHelp(false)} />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 pt-5 pb-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white sm:flex">
            <HeartPulse className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted">{formatDayLong(todayString())}</p>
            <h1 className="truncate text-xl font-semibold text-ink sm:text-2xl">
              {name ? `Halo, ${name}` : "Halo"}
            </h1>
          </div>
        </div>

        <div ref={menuRef} className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu akun"
            aria-expanded={open}
            aria-haspopup="menu"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-600 transition hover:bg-brand-100"
          >
            {(name || email || "?").charAt(0).toUpperCase()}
          </button>

          {open && (
            <div
              role="menu"
              className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-2xl bg-white p-2 shadow-xl ring-1 ring-line"
            >
              <button
                role="menuitem"
                onClick={() => pick(actions.onProfile)}
                className="mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-cream"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-600">
                  {(name || email || "?").charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink">
                    {name || "Profil"}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    {email ? `${email} · Ubah profil` : "Ubah profil"}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-faint" />
              </button>
              <div className="mb-1 h-px bg-line" />
              {install !== "installed" && (
                <MenuItem
                  icon={<Smartphone />}
                  onClick={() => pick(handleInstall)}
                >
                  Pasang di layar utama
                </MenuItem>
              )}
              <MenuItem
                icon={<BookOpen />}
                onClick={() => pick(actions.onInfo)}
              >
                Panduan kategori
              </MenuItem>
              <MenuItem
                icon={<FileSpreadsheet />}
                onClick={() => pick(actions.onExport)}
              >
                Ekspor ke Excel
              </MenuItem>
              <MenuItem
                icon={<FileUp />}
                onClick={() => pick(() => excelRef.current?.click())}
              >
                Impor dari Excel
              </MenuItem>
              <MenuItem
                icon={<Download />}
                onClick={() => pick(actions.onBackup)}
              >
                Simpan cadangan
              </MenuItem>
              <MenuItem
                icon={<Upload />}
                onClick={() => pick(() => fileRef.current?.click())}
              >
                Pulihkan cadangan
              </MenuItem>
              <MenuItem
                icon={<Sparkles />}
                onClick={() => pick(actions.onSample)}
              >
                Isi data contoh
              </MenuItem>
              <div className="my-1 h-px bg-line" />
              <MenuItem
                icon={<Trash2 />}
                danger
                onClick={() => pick(actions.onReset)}
              >
                Hapus semua data
              </MenuItem>
              <MenuItem
                icon={<LogOut />}
                onClick={() => pick(actions.onSignOut)}
              >
                Keluar
              </MenuItem>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={fileHandler(actions.onRestore)}
          />
          <input
            ref={excelRef}
            type="file"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
            className="hidden"
            onChange={fileHandler(actions.onImportExcel)}
          />
        </div>
      </header>
    </>
  );
}

function MenuItem({
  icon,
  children,
  onClick,
  danger = false,
}: {
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition hover:bg-cream [&_svg]:h-5 [&_svg]:w-5 ${
        danger ? "text-[#a32d2d]" : "text-ink [&_svg]:text-muted"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
