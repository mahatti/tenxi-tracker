"use client";

import { useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";
import { type BPRecord, classifyBloodPressure, formatDateID, formatRelativeDay } from "@/lib/bp";
import { CategoryPill } from "./ui";
import { SessionIcon } from "./HomePanel";

const PAGE_DAYS = 14;

export default function HistoryList({
  records,
  onOpen,
  onSample,
}: {
  records: BPRecord[];
  onOpen: (r: BPRecord) => void;
  onSample: () => void;
}) {
  const [filter, setFilter] = useState<"all" | "Pagi" | "Malam">("all");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [days, setDays] = useState(PAGE_DAYS);

  const q = query.toLowerCase().trim();
  const rows = [...records].reverse().filter((r) => {
    if (filter !== "all" && r.session !== filter) return false;
    if (!q) return true;
    return (
      formatDateID(r.date).toLowerCase().includes(q) ||
      formatRelativeDay(r.date).toLowerCase().includes(q) ||
      classifyBloodPressure(r.systolic, r.diastolic).label.toLowerCase().includes(q) ||
      r.notes.toLowerCase().includes(q) ||
      `${r.systolic}/${r.diastolic}`.includes(q)
    );
  });

  // Kelompokkan per tanggal (terbaru dulu); di dalam satu hari, malam di atas pagi
  const groups: { date: string; items: BPRecord[] }[] = [];
  for (const r of rows) {
    const g = groups.at(-1);
    if (g?.date === r.date) g.items.push(r);
    else groups.push({ date: r.date, items: [r] });
  }
  const shown = groups.slice(0, days);

  const chip = (value: typeof filter, label: string) => (
    <button
      onClick={() => setFilter(value)}
      aria-pressed={filter === value}
      className={`rounded-full px-4 py-2 text-[15px] font-medium transition ${
        filter === value ? "bg-ink text-white" : "bg-white text-ink hover:bg-cream-deep"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section aria-labelledby="riwayat-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="riwayat-title" className="text-xl font-semibold text-ink">
          Riwayat
        </h2>
        {records.length > 0 && <span className="text-sm text-muted">{records.length} catatan</span>}
      </div>

      {records.length === 0 ? (
        <div className="rounded-3xl bg-white p-6 text-center">
          <p className="text-base font-semibold text-ink">Belum ada catatan</p>
          <p className="mt-1 text-[15px] text-muted">Catatan tensi akan muncul di sini, dikelompokkan per hari.</p>
          <button onClick={onSample} className="mt-3 text-[15px] font-medium text-brand-600 hover:underline">
            Coba dengan data contoh
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center gap-2">
            {searching ? (
              <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-4 py-2 focus-within:ring-2 focus-within:ring-brand-600">
                <Search className="h-5 w-5 shrink-0 text-muted" />
                <input
                  autoFocus
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari tanggal, angka, catatan"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-faint focus:outline-none focus-visible:outline-none"
                />
                <button
                  onClick={() => {
                    setQuery("");
                    setSearching(false);
                  }}
                  aria-label="Tutup pencarian"
                  className="text-muted hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <>
                {chip("all", "Semua")}
                {chip("Pagi", "Pagi")}
                {chip("Malam", "Malam")}
                <button
                  onClick={() => setSearching(true)}
                  aria-label="Cari"
                  className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-muted hover:text-ink"
                >
                  <Search className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-3xl bg-white p-6 text-center text-[15px] text-muted">Tidak ada catatan yang cocok.</p>
          ) : (
            <div className="space-y-4">
              {shown.map((g) => (
                <div key={g.date}>
                  <p className="mb-2 px-1 text-sm font-medium text-muted">{formatRelativeDay(g.date)}</p>
                  <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white">
                    {g.items.map((r) => (
                      <HistoryRow key={r.id} record={r} onOpen={onOpen} />
                    ))}
                  </ul>
                </div>
              ))}
              {groups.length > days && (
                <button
                  onClick={() => setDays((d) => d + PAGE_DAYS)}
                  className="w-full rounded-2xl bg-white py-3 text-[15px] font-medium text-brand-600 hover:bg-cream-soft"
                >
                  Tampilkan lebih banyak
                </button>
              )}
              <p className="text-center text-sm text-muted">Ketuk catatan untuk mengubah atau menghapus.</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function HistoryRow({ record: r, onOpen }: { record: BPRecord; onOpen: (r: BPRecord) => void }) {
  const cat = classifyBloodPressure(r.systolic, r.diastolic);
  return (
    <li>
      <button
        onClick={() => onOpen(r)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-cream-soft"
      >
        <SessionIcon session={r.session} className="h-6 w-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xl leading-tight font-semibold text-ink">
            {r.systolic}/{r.diastolic}
          </p>
          <p className="truncate text-sm text-muted">
            {r.session} · nadi {r.pulse}
            {r.notes ? ` · ${r.notes}` : ""}
          </p>
        </div>
        <CategoryPill className={cat.badgeClass}>{cat.shortLabel}</CategoryPill>
        <ChevronRight className="hidden h-5 w-5 shrink-0 text-faint sm:block" />
      </button>
    </li>
  );
}
