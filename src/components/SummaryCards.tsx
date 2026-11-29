import type { ReactNode } from "react";
import { Activity, CalendarCheck, Check, ChartColumn, Clock, Stethoscope } from "lucide-react";
import { type BPRecord, average, classifyBloodPressure, formatDateShort, todayString } from "@/lib/bp";

function Card({
  title,
  value,
  unit,
  icon,
  iconClass,
  footer,
}: {
  title: string;
  value: string;
  unit: string;
  icon: ReactNode;
  iconClass: string;
  footer: ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <h2 className="text-2xl font-bold text-slate-900">{value}</h2>
            <span className="text-xs font-medium text-slate-400">{unit}</span>
          </div>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconClass}`}>{icon}</div>
      </div>
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
        {footer}
      </div>
    </div>
  );
}

function SessionBadge({ label, done }: { label: string; done: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
        done ? "bg-emerald-100 text-emerald-800 font-semibold" : "bg-slate-100 text-slate-500 font-medium"
      }`}
    >
      {done ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />} {label}: {done ? "Selesai" : "Belum"}
    </span>
  );
}

export default function SummaryCards({ records }: { records: BPRecord[] }) {
  const today = todayString();
  const hasPagi = records.some((r) => r.date === today && r.session === "Pagi");
  const hasMalam = records.some((r) => r.date === today && r.session === "Malam");

  const latest = records[records.length - 1];
  const latestCat = latest ? classifyBloodPressure(latest.systolic, latest.diastolic) : null;

  const avgSys = average(records.map((r) => r.systolic));
  const avgDia = average(records.map((r) => r.diastolic));
  const pulses = records.map((r) => r.pulse);
  const has = records.length > 0;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card
        title="Progress Hari Ini"
        value={`${Number(hasPagi) + Number(hasMalam)} / 2`}
        unit="Sesi"
        icon={<CalendarCheck className="w-5 h-5" />}
        iconClass="bg-medical-50 text-medical-600"
        footer={
          <>
            <SessionBadge label="Pagi" done={hasPagi} />
            <SessionBadge label="Malam" done={hasMalam} />
          </>
        }
      />
      <Card
        title="Pengukuran Terakhir"
        value={latest ? `${latest.systolic} / ${latest.diastolic}` : "- / -"}
        unit="mmHg"
        icon={<Stethoscope className="w-5 h-5" />}
        iconClass="bg-rose-50 text-rose-600"
        footer={
          <>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold truncate ${
                latestCat ? latestCat.badgeClass : "bg-slate-100 text-slate-600"
              }`}
            >
              {latestCat ? latestCat.shortLabel : "Belum ada data"}
            </span>
            <span className="text-[11px] text-slate-400 whitespace-nowrap">
              {latest ? `${formatDateShort(latest.date)} (${latest.session})` : "-"}
            </span>
          </>
        }
      />
      <Card
        title="Rata-rata Tensi"
        value={has ? `${avgSys} / ${avgDia}` : "- / -"}
        unit="mmHg"
        icon={<ChartColumn className="w-5 h-5" />}
        iconClass="bg-indigo-50 text-indigo-600"
        footer={
          <>
            <span>{has ? `Rata-rata: ${classifyBloodPressure(avgSys, avgDia).shortLabel}` : "Kategori: -"}</span>
            <span className="font-medium text-slate-700">{records.length} catatan</span>
          </>
        }
      />
      <Card
        title="Rata-rata Pulse"
        value={has ? String(average(pulses)) : "-"}
        unit="bpm"
        icon={<Activity className="w-5 h-5" />}
        iconClass="bg-teal-50 text-teal-600"
        footer={
          <>
            <span>{has ? `Min ${Math.min(...pulses)} / Max ${Math.max(...pulses)}` : "Min/Max: -"}</span>
            <span className="text-teal-600 font-medium">Normal: 60-100</span>
          </>
        }
      />
    </section>
  );
}
