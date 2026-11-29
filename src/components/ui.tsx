"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";

// ---------- Modal ----------
export function Modal({
  open,
  onClose,
  children,
  className = "max-w-md",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" className={`bg-white rounded-2xl shadow-xl w-full p-6 ${className}`}>
        {children}
      </div>
    </div>
  );
}

// ---------- Confirm ----------
export interface ConfirmRequest {
  title: string;
  message: string;
  okLabel?: string;
  onConfirm: () => void;
}

export function ConfirmModal({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  return (
    <Modal open={!!request} onClose={onClose}>
      <div className="flex items-center gap-3 text-rose-600 mb-3">
        <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
          <TriangleAlert className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">{request?.title}</h3>
      </div>
      <p className="text-sm text-slate-600 mb-6 leading-relaxed">{request?.message}</p>
      <div className="flex justify-end gap-3">
        <button
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
        >
          Batal
        </button>
        <button
          autoFocus
          onClick={() => {
            onClose();
            request?.onConfirm();
          }}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition"
        >
          {request?.okLabel ?? "Ya, Lanjutkan"}
        </button>
      </div>
    </Modal>
  );
}

// ---------- Toast ----------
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

const TOAST_STYLE: Record<ToastType, { icon: ReactNode; border: string }> = {
  success: { icon: <CircleCheck className="w-5 h-5 text-emerald-500" />, border: "border-emerald-200" },
  error: { icon: <CircleAlert className="w-5 h-5 text-rose-500" />, border: "border-rose-200" },
  info: { icon: <Info className="w-5 h-5 text-medical-500" />, border: "border-medical-200" },
};

export function Toaster({ toasts }: { toasts: Toast[] }) {
  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto bg-white border ${TOAST_STYLE[t.type].border} shadow-lg rounded-xl p-3.5 flex items-center gap-3 transition-all duration-300 ${
            t.leaving ? "opacity-0 -translate-y-2" : "opacity-100"
          }`}
        >
          <span className="flex-shrink-0">{TOAST_STYLE[t.type].icon}</span>
          <p className="text-xs sm:text-sm font-medium text-slate-800">{t.message}</p>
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
      className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center"
    >
      <X className="w-4 h-4" />
    </button>
  );
}
