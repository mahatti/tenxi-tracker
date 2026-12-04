"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";

// ---------- Tombol ----------
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-base font-semibold text-white transition hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-[#a32d2d] px-5 py-3.5 text-base font-semibold text-white transition hover:bg-[#791f1f] active:scale-[0.99] disabled:opacity-60";
export const btnSoft =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-cream-deep px-5 py-3.5 text-base font-semibold text-ink transition hover:bg-[#e3d9cc] active:scale-[0.99] disabled:opacity-60";

// ---------- Modal / bottom sheet ----------
/** Di ponsel muncul dari bawah (sheet); di layar besar di tengah. */
export function Modal({
  open,
  onClose,
  children,
  className = "sm:max-w-md",
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-cream p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl sm:p-6 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

export function SheetHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <CloseButton onClick={onClose} />
    </div>
  );
}

// ---------- Konfirmasi ----------
export interface ConfirmRequest {
  title: string;
  message: string;
  okLabel?: string;
  /** "danger" untuk aksi yang menghapus data. */
  tone?: "danger" | "default";
  onConfirm: () => void;
}

export function ConfirmModal({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  const danger = request?.tone !== "default";
  return (
    <Modal open={!!request} onClose={onClose} label={request?.title}>
      <h2 className="text-lg font-semibold text-ink">{request?.title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{request?.message}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button onClick={onClose} className={btnSoft}>
          Batal
        </button>
        <button
          autoFocus
          onClick={() => {
            onClose();
            request?.onConfirm();
          }}
          className={danger ? btnDanger : btnPrimary}
        >
          {request?.okLabel ?? "Lanjutkan"}
        </button>
      </div>
    </Modal>
  );
}

// ---------- Notifikasi ----------
export type ToastType = "success" | "error" | "info";
interface Toast {
  id: number;
  message: string;
  type: ToastType;
  leaving?: boolean;
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const showToast = useCallback((message: string, type: ToastType = "success") => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 3200);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  return { toasts, showToast };
}

const TOAST_ICON: Record<ToastType, ReactNode> = {
  success: <CircleCheck className="h-5 w-5 text-brand-300" />,
  error: <CircleAlert className="h-5 w-5 text-[#f09595]" />,
  info: <Info className="h-5 w-5 text-[#85b7eb]" />,
};

export function Toaster({ toasts }: { toasts: Toast[] }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-lg transition-all duration-300 ${
            t.leaving ? "-translate-y-2 opacity-0" : "opacity-100"
          }`}
        >
          <span className="shrink-0">{TOAST_ICON[t.type]}</span>
          <p className="text-sm font-medium">{t.message}</p>
        </div>
      ))}
    </div>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Tutup"
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-muted transition hover:text-ink"
    >
      <X className="h-5 w-5" />
    </button>
  );
}

export function CategoryPill({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[13px] font-medium ${className}`}>
      {children}
    </span>
  );
}

/** Foto profil bulat; huruf awal nama jika belum ada foto atau foto gagal dimuat. */
export function Avatar({ url, name, className = "h-11 w-11 text-lg" }: { url?: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = !!url && failed !== url;
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 font-semibold text-brand-600 ${className}`}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto kecil dari Supabase Storage, tanpa optimasi Next
        <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(url)} />
      ) : (
        (name || "?").charAt(0).toUpperCase()
      )}
    </span>
  );
}
