"use client";

import { Check, ChevronRight, Moon, Plus, Sun } from "lucide-react";
import {
  type BPRecord,
  type Session,
  average,
  classifyBloodPressure,
  formatRelativeDay,
  toDateString,
  todayString,
} from "@/lib/bp";
import { btnPrimary, CategoryPill } from "./ui";

export function SessionIcon({ session, className = "h-5 w-5" }: { session: Session; className?: string }) {
  return session === "Pagi" ? (
    <Sun aria-hidden className={`${className} text-[#ba7517]`} />
  ) : (
    <Moon aria-hidden className={`${className} text-[#534ab7]`} />
  );
}

function lastDays(records: BPRecord[], days: number) {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  const cutoff = toDateString(d);
  return records.filter((r) => r.date >= cutoff);
}

export default function HomePanel({
  records,
  onAdd,
  onOpen,
  onShowChart,
}: {
  records: BPRecord[];
  onAdd: (session?: Session) => void;
  onOpen: (r: BPRecord) => void;
  onShowChart: () => void;
}) {
  const today = todayString();
  const latest = records.at(-1);
  const todayPagi = records.find((r) => r.date === today && r.session === "Pagi");
  const todayMalam = records.find((r) => r.date === today && r.session === "Malam");
  // Sesi yang belum dicatat hari ini; jika keduanya kosong, ikuti jam (sebelum 15:00 = Pagi)
  const ctaSession: Session | undefined =
    todayPagi && todayMalam
      ? undefined
      : todayPagi
        ? "Malam"
        : todayMalam
          ? "Pagi"
          : new Date().getHours() < 15
            ? "Pagi"
            : "Malam";

  const week = lastDays(records, 7);
  const cat = latest ? classifyBloodPressure(latest.systolic, latest.diastolic) : null;

  return (
    <div className="space-y-3">
      {latest && cat ? (
        <button
          onClick={() => onOpen(latest)}
          className="block w-full rounded-3xl bg-white p-5 text-left transition hover:ring-2 hover:ring-line"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-[15px] text-muted">
              <SessionIcon session={latest.session} />
              {latest.session} · {formatRelativeDay(latest.date, true)}
            </p>
            <CategoryPill className={cat.badgeClass}>{cat.shortLabel}</CategoryPill>
          </div>
          <p className="mt-3 text-6xl leading-none font-semibold tracking-tight text-ink">
            {latest.systolic}
            <span className="text-[#c9bfb5]">/</span>
            {latest.diastolic}
          </p>
          <p className="mt-2 text-[15px] text-muted">mmHg · nadi {latest.pulse} bpm</p>
          <p className={`mt-4 rounded-2xl px-4 py-3 text-[15px] leading-snug ${cat.boxClass}`}>{cat.desc}</p>
        </button>
      ) : (
        <div className="rounded-3xl bg-white p-6">
          <p className="text-xl font-semibold text-ink">Mulai catat tensi</p>
          <p className="mt-1 text-[15px] leading-relaxed text-muted">
            Ukur tekanan darah pagi dan malam, lalu catat di sini. Hasilnya langsung diberi kategori dan bisa dipantau
            dari waktu ke waktu.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <TodayCard session="Pagi" record={todayPagi} onAdd={onAdd} onOpen={onOpen} />
        <TodayCard session="Malam" record={todayMalam} onAdd={onAdd} onOpen={onOpen} />
      </div>

      <button onClick={() => onAdd(ctaSession)} className={`${btnPrimary} w-full`}>
        {ctaSession ? <SessionIcon session={ctaSession} className="h-5 w-5 !text-white" /> : <Plus className="h-5 w-5" />}
        {ctaSession ? `Catat tensi ${ctaSession.toLowerCase()}` : "Catat tensi"}
      </button>

      {week.length > 0 && (
        <div className="rounded-3xl bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-base font-semibold text-ink">7 hari terakhir</p>
            <button
              onClick={onShowChart}
              className="flex items-center gap-0.5 text-sm font-medium text-brand-600 lg:hidden"
            >
              Lihat grafik <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Sparkline records={week} />
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Stat label="Rata-rata" value={`${average(week.map((r) => r.systolic))}/${average(week.map((r) => r.diastolic))}`} />
            <Stat label="Nadi" value={`${average(week.map((r) => r.pulse))}`} />
            <Stat label="Catatan" value={`${week.length}`} />
          </dl>
        </div>
      )}

    </div>
  );
}

function TodayCard({
  session,
  record,
  onAdd,
  onOpen,
}: {
  session: Session;
  record?: BPRecord;
  onAdd: (s: Session) => void;
  onOpen: (r: BPRecord) => void;
}) {
  return (
    <button
      onClick={() => (record ? onOpen(record) : onAdd(session))}
      className="rounded-2xl bg-white px-4 py-3 text-left transition hover:ring-2 hover:ring-line"
    >
      <p className="flex items-center gap-1.5 text-sm text-muted">
        <SessionIcon session={session} className="h-4 w-4" /> {session} ini
      </p>
      {record ? (
        <p className="mt-0.5 flex items-center gap-1.5 text-base font-semibold text-brand-600">
          <Check className="h-4 w-4" /> {record.systolic}/{record.diastolic}
        </p>
      ) : (
        <p className="mt-0.5 text-base font-semibold text-[#854f0b]">Belum dicatat</p>
      )}
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-cream-soft py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-base font-semibold text-ink">{value}</dd>
    </div>
  );
}

/** Garis kecil sistolik & diastolik, dengan pita merah muda di atas 130. */
function Sparkline({ records }: { records: BPRecord[] }) {
  const W = 300;
  const H = 90;
  const lo = Math.min(60, ...records.map((r) => r.diastolic)) - 5;
  const hi = Math.max(150, ...records.map((r) => r.systolic)) + 5;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const x = (i: number) => (records.length === 1 ? W / 2 : 6 + (i * (W - 12)) / (records.length - 1));
  const line = (key: "systolic" | "diastolic") => records.map((r, i) => `${x(i)},${y(r[key])}`).join(" ");
  const last = records.length - 1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-24 w-full" role="img" aria-label="Grafik 7 hari terakhir">
      <rect x="0" y="0" width={W} height={Math.max(0, y(130))} fill="#fcebeb" opacity="0.6" rx="6" />
      <polyline fill="none" stroke="#0f6e56" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={line("systolic")} />
      <polyline fill="none" stroke="#5dcaa5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={line("diastolic")} />
      <circle cx={x(last)} cy={y(records[last].systolic)} r="5" fill="#0f6e56" />
      <circle cx={x(last)} cy={y(records[last].diastolic)} r="5" fill="#5dcaa5" />
    </svg>
  );
}
