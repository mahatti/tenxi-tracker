"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Circle, CircleCheck, LoaderCircle, Moon, PenLine, Plus, Save, Sun } from "lucide-react";
import { type BPRecord, type Session, classifyBloodPressure, todayString } from "@/lib/bp";

export interface FormValues {
  date: string;
  session: Session;
  systolic: number;
  diastolic: number;
  pulse: number;
  notes: string;
}

/** Pilih sesi yang belum diisi; jika keduanya kosong, ikuti jam (sebelum 15:00 = Pagi). */
function detectSession(records: BPRecord[], date: string): Session {
  const hasPagi = records.some((r) => r.date === date && r.session === "Pagi");
  const hasMalam = records.some((r) => r.date === date && r.session === "Malam");
  if (hasPagi && !hasMalam) return "Malam";
  if (hasMalam && !hasPagi) return "Pagi";
  return new Date().getHours() < 15 ? "Pagi" : "Malam";
}

const inputBase =
  "w-full bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition";

function NumberField({
  id,
  label,
  hint,
  unit,
  placeholder,
  min,
  max,
  ring,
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
  ring: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700 mb-1">
        {label} <span className="text-[10px] font-normal text-slate-400">({hint})</span>
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          required
          min={min}
          max={max}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputBase} px-3 py-2.5 pr-10 text-base font-bold text-slate-900 ${ring}`}
        />
        <span className="absolute right-2.5 bottom-3 text-[10px] font-medium text-slate-400 pointer-events-none">
          {unit}
        </span>
      </div>
    </div>
  );
}

export default function RecordForm({
  records,
  editing,
  busy = false,
  onSubmit,
  onCancelEdit,
}: {
  records: BPRecord[];
  editing: BPRecord | null;
  busy?: boolean;
  onSubmit: (values: FormValues) => void;
  onCancelEdit: () => void;
}) {
  const [date, setDate] = useState(() => editing?.date ?? todayString());
  const [session, setSession] = useState<Session>(() => editing?.session ?? detectSession(records, todayString()));
  const [systolic, setSystolic] = useState(editing ? String(editing.systolic) : "");
  const [diastolic, setDiastolic] = useState(editing ? String(editing.diastolic) : "");
  const [pulse, setPulse] = useState(editing ? String(editing.pulse) : "");
  const [notes, setNotes] = useState(editing?.notes ?? "");

  const formRef = useRef<HTMLFormElement>(null);
  // Saat masuk mode edit, gulir ke form (penting di layar ponsel)
  useEffect(() => {
    if (editing) formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [editing]);

  const live = classifyBloodPressure(systolic, diastolic);
  const hasPagi = records.some((r) => r.date === date && r.session === "Pagi");
  const hasMalam = records.some((r) => r.date === date && r.session === "Malam");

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
    `py-2 px-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition ${
      session === s
        ? "font-bold bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
        : "font-medium text-slate-500 hover:text-slate-800"
    }`;

  const statusBadge = (label: string, done: boolean) => (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
        done ? "bg-emerald-100 text-emerald-700" : "bg-slate-200/70 text-slate-500"
      }`}
    >
      {done ? <CircleCheck className="w-3 h-3" /> : <Circle className="w-3 h-3" />} {label}: {done ? "Sudah" : "Belum"}
    </span>
  );

  return (
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-medical-600 text-white flex items-center justify-center">
            {editing ? <PenLine className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {editing ? "Edit Data Pengukuran" : "Catat Pengukuran Baru"}
            </h2>
            <p className="text-xs text-slate-500">Input rutin Pagi & Malam setiap hari</p>
          </div>
        </div>
        {editing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-medium text-rose-600 hover:text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg"
          >
            Batal Edit
          </button>
        )}
      </div>

      <form id="bp-form" ref={formRef} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="input-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Pengukuran
            </label>
            <input
              id="input-date"
              type="date"
              required
              max={todayString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputBase} px-3.5 py-2.5 text-sm font-medium focus:ring-medical-500`}
            />
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Sesi Pengukuran</span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl" role="radiogroup">
              <button
                type="button"
                role="radio"
                aria-checked={session === "Pagi"}
                onClick={() => setSession("Pagi")}
                className={sessionBtn("Pagi")}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" /> Pagi
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={session === "Malam"}
                onClick={() => setSession("Malam")}
                className={sessionBtn("Malam")}
              >
                <Moon className="w-3.5 h-3.5 text-indigo-500" /> Malam
              </button>
            </div>
          </div>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs flex flex-wrap gap-2 items-center justify-between">
          <span className="text-slate-600">Status tanggal ini:</span>
          <div className="flex items-center gap-2">
            {statusBadge("Pagi", hasPagi)}
            {statusBadge("Malam", hasMalam)}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <NumberField
            id="input-systolic"
            label="Sistolik"
            hint="Atas"
            unit="mmHg"
            placeholder="120"
            min={50}
            max={260}
            ring="focus:ring-rose-500"
            value={systolic}
            onChange={setSystolic}
          />
          <NumberField
            id="input-diastolic"
            label="Diastolik"
            hint="Bawah"
            unit="mmHg"
            placeholder="80"
            min={30}
            max={180}
            ring="focus:ring-blue-500"
            value={diastolic}
            onChange={setDiastolic}
          />
          <NumberField
            id="input-pulse"
            label="Pulse"
            hint="Nadi"
            unit="bpm"
            placeholder="75"
            min={30}
            max={220}
            ring="focus:ring-emerald-500"
            value={pulse}
            onChange={setPulse}
          />
        </div>

        <div className={`p-3.5 rounded-xl border transition-all duration-200 ${live.boxClass}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Analisis Kategori Otomatis:</span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${live.badgeClass}`}>{live.label}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{live.desc}</p>
        </div>

        <div>
          <label htmlFor="input-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Catatan Tambahan <span className="font-normal text-slate-400">(Opsional)</span>
          </label>
          <input
            id="input-notes"
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Bangun tidur, setelah minum obat, agak pusing..."
            className={`${inputBase} px-3.5 py-2.5 text-sm focus:ring-medical-500`}
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-medical-600 hover:bg-medical-700 active:scale-[0.99] disabled:opacity-60 shadow-md shadow-medical-600/20 transition flex items-center justify-center gap-2"
        >
          {busy ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {editing ? "Simpan Perubahan" : "Simpan Pengukuran"}
        </button>
      </form>
    </div>
  );
}
