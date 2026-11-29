"use client";

import { useCallback, useEffect, useState } from "react";
import { type BPRecord, type Session, sanitizeRecords, sortRecords } from "./bp";
import { supabase } from "./supabase";

export type ReadingValues = Pick<BPRecord, "date" | "session" | "systolic" | "diastolic" | "pulse" | "notes">;

interface Row {
  id: string;
  date: string;
  session: Session;
  systolic: number;
  diastolic: number;
  pulse: number;
  notes: string;
  created_at: string;
  updated_at: string | null;
}

const COLS = "id,date,session,systolic,diastolic,pulse,notes,created_at,updated_at";
const PAGE = 1000; // Supabase returns at most 1000 rows per request by default

function toRecord(r: Row): BPRecord {
  return {
    id: r.id,
    date: r.date,
    session: r.session,
    systolic: r.systolic,
    diastolic: r.diastolic,
    pulse: r.pulse,
    notes: r.notes ?? "",
    createdAt: Date.parse(r.created_at),
    ...(r.updated_at ? { updatedAt: Date.parse(r.updated_at) } : {}),
  };
}

function toValues(r: ReadingValues): ReadingValues {
  return {
    date: r.date,
    session: r.session,
    systolic: r.systolic,
    diastolic: r.diastolic,
    pulse: r.pulse,
    notes: r.notes ?? "",
  };
}

function db() {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  return supabase;
}

/** Turn Supabase/Postgres errors into a short Indonesian message. */
export function errorMessage(err: unknown): string {
  const e = err as { code?: string; message?: string };
  if (e?.code === "23505") return "Data untuk tanggal & sesi ini sudah ada (mungkin diisi dari perangkat lain). Muat ulang halaman.";
  if (e?.code === "23514") return "Nilai di luar batas yang diizinkan.";
  if (e?.message?.includes("Failed to fetch")) return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
  return e?.message || "Terjadi kesalahan pada server.";
}

async function fetchAll(): Promise<BPRecord[]> {
  const out: BPRecord[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db()
      .from("readings")
      .select(COLS)
      .order("date")
      .order("session", { ascending: false }) // 'Pagi' > 'Malam' alphabetically → Pagi first
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data as Row[]).map(toRecord));
    if (!data || data.length < PAGE) return sortRecords(out);
  }
}

/** Readings of the signed-in user, kept in sync with the `readings` table. */
export function useReadings(userId: string) {
  const [records, setRecords] = useState<BPRecord[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");

  const reload = useCallback(async () => {
    try {
      const all = await fetchAll();
      setRecords(all);
      setStatus("ready");
    } catch (err) {
      setLoadError(errorMessage(err));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let cancelled = false; // ignore a late response after sign-out / user change
    fetchAll().then(
      (all) => {
        if (cancelled) return;
        setRecords(all);
        setStatus("ready");
      },
      (err) => {
        if (cancelled) return;
        setLoadError(errorMessage(err));
        setStatus("error");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const add = useCallback(async (v: ReadingValues) => {
    const { data, error } = await db().from("readings").insert(toValues(v)).select(COLS).single();
    if (error) throw error;
    setRecords((rs) => sortRecords([...rs, toRecord(data as Row)]));
  }, []);

  const update = useCallback(async (id: string, v: ReadingValues) => {
    const { data, error } = await db().from("readings").update(toValues(v)).eq("id", id).select(COLS).single();
    if (error) throw error;
    const rec = toRecord(data as Row);
    setRecords((rs) => sortRecords(rs.map((r) => (r.id === id ? rec : r))));
  }, []);

  const remove = useCallback(async (id: string) => {
    const { error } = await db().from("readings").delete().eq("id", id);
    if (error) throw error;
    setRecords((rs) => rs.filter((r) => r.id !== id));
  }, []);

  /** Replace every reading of this user (used by sample data, restore and reset). */
  const replaceAll = useCallback(
    async (list: ReadingValues[]) => {
      const { error } = await db().from("readings").delete().eq("user_id", userId);
      if (error) throw error;
      await insertMany(list);
      await reload();
    },
    [userId, reload],
  );

  /** Add readings without touching existing ones; same date+session is skipped. */
  const merge = useCallback(
    async (list: ReadingValues[]) => {
      await insertMany(list, true);
      await reload();
    },
    [reload],
  );

  return { records, status, loadError, reload, add, update, remove, replaceAll, merge };
}

async function insertMany(list: ReadingValues[], skipExisting = false) {
  for (let i = 0; i < list.length; i += 500) {
    const chunk = list.slice(i, i + 500).map(toValues);
    const q = skipExisting
      ? db().from("readings").upsert(chunk, { onConflict: "user_id,date,session", ignoreDuplicates: true })
      : db().from("readings").insert(chunk);
    const { error } = await q;
    if (error) throw error;
  }
}

// ---------- Readings left in this browser by the previous (localStorage) version ----------
const LEGACY_KEY = "tensitrack_records_v1";

export function readLocalRecords(): BPRecord[] {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    return raw ? sanitizeRecords(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function clearLocalRecords() {
  try {
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* ignore */
  }
}
