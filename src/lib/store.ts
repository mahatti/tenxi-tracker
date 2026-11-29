"use client";

import { useSyncExternalStore } from "react";
import { type BPRecord, sanitizeRecords, sortRecords } from "./bp";

/**
 * Penyimpanan catatan di localStorage browser.
 * Memakai useSyncExternalStore agar aman untuk server rendering dan sinkron antar tab.
 */
const STORAGE_KEY = "tensitrack_records_v1"; // sama dengan versi HTML lama, data lama tetap terbaca
const EMPTY: BPRecord[] = [];

let cache: BPRecord[] | null = null;
const listeners = new Set<() => void>();

function read(): BPRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? sortRecords(sanitizeRecords(JSON.parse(raw))) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): BPRecord[] {
  if (cache === null) cache = read();
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = read();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Simpan seluruh catatan. Mengembalikan false bila penyimpanan browser gagal. */
export function setRecords(next: BPRecord[]): boolean {
  cache = sortRecords(next);
  listeners.forEach((l) => l());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    return true;
  } catch {
    return false;
  }
}

export function useRecords(): BPRecord[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}
