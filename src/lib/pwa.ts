"use client";

import { useSyncExternalStore } from "react";

/** Event Chrome/Edge/Android untuk menampilkan dialog "Instal aplikasi". */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

let started = false;
/** Daftarkan service worker dan tangkap event instal. Dipanggil sekali saat aplikasi dimuat. */
export function startPwa() {
  if (started || typeof window === "undefined") return;
  started = true;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // tampilkan lewat menu kita sendiri
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });

  // Hanya di produksi: di mode dev, cache bisa membingungkan saat kode berubah
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }
}

export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** "prompt" = bisa dipasang dengan satu ketukan, "manual" = tampilkan petunjuk, "installed" = sudah terpasang. */
export type InstallState = "prompt" | "manual" | "installed";

function getState(): InstallState {
  if (installed || isStandalone()) return "installed";
  return deferred ? "prompt" : "manual";
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, getState, () => "installed");
}

/** Tampilkan dialog instal bawaan browser. Mengembalikan false jika tidak tersedia. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "accepted") installed = true;
  notify();
  return true;
}
