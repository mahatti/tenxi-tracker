"use client";

import { useState, type FormEvent } from "react";
import { Check, HeartPulse, LoaderCircle, Moon, Sun } from "lucide-react";
import { type BPRecord, type Session, classifyBloodPressure, todayString } from "@/lib/bp";
import { btnPrimary, SheetHeader } from "./ui";

export interface FormValues {
  date: string;
  session: Session;
  systolic: number;
  diastolic: number;
  pulse: number;
  notes: string;
}

/** Pilih sesi yang belum diisi; jika keduanya kosong, ikuti jam (sebelum 15:00 = Pagi). */
export function detectSession(records: BPRecord[], date: string): Session {
  const hasPagi = records.some((r) => r.date === date && r.session === "Pagi");
  const hasMalam = records.some((r) => r.date === date && r.session === "Malam");
  if (hasPagi && !hasMalam) return "Malam";
  if (hasMalam && !hasPagi) return "Pagi";
  return new Date().getHours() < 15 ? "Pagi" : "Malam";
}

function BigNumber({
  id,
  label,
  hint,
  unit,
  placeholder,
  min,
  max,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  unit: string;
  placeholder: string;
  min: number;
  max: number;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <label htmlFor={id} className="min-w-0">
        <span className="block text-base font-semibold text-ink">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </label>
      <div className="flex items-baseline gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          required
          min={min}
          max={max}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, 3))}
          className="w-24 rounded-none border-b-2 border-line bg-transparent pb-0.5 text-right text-4xl font-semibold tracking-tight text-ink placeholder:text-[#d9d0c6] focus:border-brand-600 focus:outline-none focus-visible:outline-none"
        />
        <span className="w-11 text-sm text-muted">{unit}</span>
      </div>
    </div>
  );
}

export default function RecordForm({
  records,
  editing,
  initialSession,
  busy = false,
  onSubmit,
  onClose,
}: {
  records: BPRecord[];
  editing: BPRecord | null;
  initialSession?: Session;
  busy?: boolean;
  onSubmit: (values: FormValues) => void;
  onClose: () => void;
}) {
  const [date, setDate] = useState(() => editing?.date ?? todayString());
  const [session, setSession] = useState<Session>(() => editing?.session ?? initialSession ?? detectSession(records, todayString()));
  const [systolic, setSystolic] = useState(editing ? String(editing.systolic) : "");
  const [diastolic, setDiastolic] = useState(editing ? String(editing.diastolic) : "");
  const [pulse, setPulse] = useState(editing ? String(editing.pulse) : "");
  const [notes, setNotes] = useState(editing?.notes ?? "");

  const live = classifyBloodPressure(systolic, diastolic);
  const done = (s: Session) => records.some((r) => r.date === date && r.session === s && r.id !== editing?.id);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      date,
      session,
      systolic: parseInt(systolic, 10),
      diastolic: parseInt(diastolic, 10),
      pulse: parseInt(pulse, 10),
      notes: notes.trim(),
    });
  }

  const sessionBtn = (s: Session) =>
    `flex items-center justify-center gap-2 rounded-xl py-3 text-base transition ${
      session === s ? "bg-white font-semibold text-ink shadow-sm" : "font-medium text-muted hover:text-ink"
    }`;

  return (
    <form onSubmit={handleSubmit}>
      <SheetHeader title={editing ? "Ubah catatan" : "Catat tensi"} onClose={onClose} />

      <div className="space-y-3">
        <label className="block rounded-2xl bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-brand-600">
          <span className="block text-sm text-muted">Tanggal</span>
          <input
            type="date"
            required
            max={todayString()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-transparent text-base font-semibold text-ink focus:outline-none focus-visible:outline-none"
          />
        </label>

        <div role="radiogroup" aria-label="Sesi" className="grid grid-cols-2 gap-1 rounded-2xl bg-cream-deep p-1">
          {(["Pagi", "Malam"] as Session[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={session === s}
              onClick={() => setSession(s)}
              className={sessionBtn(s)}
            >
              {s === "Pagi" ? <Sun className="h-5 w-5 text-[#ba7517]" /> : <Moon className="h-5 w-5 text-[#534ab7]" />}
              {s}
              {done(s) && <Check aria-label="sudah diisi" className="h-4 w-4 text-brand-600" />}
            </button>
          ))}
        </div>
        {done(session) && (
          <p className="px-1 text-sm text-[#854f0b]">
            Sesi {session.toLowerCase()} untuk tanggal ini sudah diisi. Menyimpan akan menimpanya.
          </p>
        )}

        <div className="divide-y divide-line rounded-2xl bg-white px-4">
          <BigNumber
            id="input-systolic"
            label="Sistolik"
            hint="Angka atas"
            unit="mmHg"
            placeholder="120"
            min={50}
            max={260}
            value={systolic}
            onChange={setSystolic}
          />
          <BigNumber
            id="input-diastolic"
            label="Diastolik"
            hint="Angka bawah"
            unit="mmHg"
            placeholder="80"
            min={30}
            max={180}
            value={diastolic}
            onChange={setDiastolic}
          />
          <BigNumber
            id="input-pulse"
            label="Nadi"
            hint="Detak jantung"
            unit="bpm"
            placeholder="75"
            min={30}
            max={220}
            value={pulse}
            onChange={setPulse}
          />
        </div>

        <div aria-live="polite" className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${live.boxClass}`}>
          <HeartPulse className="h-6 w-6 shrink-0" />
          <div>
            <p className="text-base font-semibold">{live.shortLabel}</p>
            <p className="text-sm leading-snug opacity-90">{live.desc}</p>
          </div>
        </div>

        <label className="block rounded-2xl bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-brand-600">
          <span className="block text-sm text-muted">Catatan (opsional)</span>
          <input
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Setelah minum obat"
            className="w-full bg-transparent text-base text-ink placeholder:text-faint focus:outline-none focus-visible:outline-none"
          />
        </label>
      </div>

      <button type="submit" disabled={busy} className={`${btnPrimary} mt-5 w-full`}>
        {busy && <LoaderCircle className="h-5 w-5 animate-spin" />}
        {editing ? "Simpan perubahan" : "Simpan"}
      </button>
    </form>
  );
}
