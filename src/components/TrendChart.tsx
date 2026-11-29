"use client";

import { useMemo, useRef, useState } from "react";
import {
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { AreaChart, ChartLine, ImageDown } from "lucide-react";
import {
  type BPRecord,
  classifyBloodPressure,
  formatDateID,
  formatDateShort,
  toDateString,
  todayString,
} from "@/lib/bp";
import { downloadCanvasPng } from "@/lib/export";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

const selectCls =
  "px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-medical-500";

function dataset(label: string, color: string, data: number[], dashed = false) {
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: color,
    borderWidth: dashed ? 2 : 2.5,
    borderDash: dashed ? [5, 5] : undefined,
    pointBackgroundColor: color,
    pointBorderColor: "#ffffff",
    pointBorderWidth: 1.5,
    pointRadius: dashed ? 3.5 : 4,
    pointHoverRadius: dashed ? 5.5 : 6,
    tension: 0.3,
  };
}

export default function TrendChart({
  records,
  onToast,
}: {
  records: BPRecord[];
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}) {
  const [range, setRange] = useState("30");
  const [sessionFilter, setSessionFilter] = useState("all");
  const chartRef = useRef<ChartJS<"line">>(null);

  const filtered = useMemo(() => {
    let list = records;
    if (sessionFilter !== "all") list = list.filter((r) => r.session === sessionFilter);
    if (range !== "all") {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - (parseInt(range, 10) - 1));
      const cutoffStr = toDateString(cutoff);
      list = list.filter((r) => r.date >= cutoffStr);
    }
    return list;
  }, [records, range, sessionFilter]);

  const data: ChartData<"line"> = {
    labels: filtered.map((r) => `${formatDateShort(r.date)} (${r.session === "Pagi" ? "P" : "M"})`),
    datasets: [
      dataset("Sistolik (mmHg)", "#f43f5e", filtered.map((r) => r.systolic)),
      dataset("Diastolik (mmHg)", "#3b82f6", filtered.map((r) => r.diastolic)),
      dataset("Pulse (bpm)", "#10b981", filtered.map((r) => r.pulse), true),
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(15, 23, 42, 0.92)",
        titleFont: { family: "Inter", size: 12, weight: "bold" },
        bodyFont: { family: "Inter", size: 12 },
        padding: 12,
        cornerRadius: 10,
        callbacks: {
          title: (ctx) => {
            const rec = filtered[ctx[0].dataIndex];
            return `${formatDateID(rec.date)} — Sesi ${rec.session}`;
          },
          afterBody: (ctx) => {
            const rec = filtered[ctx[0].dataIndex];
            const lines = [`Status: ${classifyBloodPressure(rec.systolic, rec.diastolic).label}`];
            if (rec.notes) lines.push(`Catatan: ${rec.notes}`);
            return lines;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { family: "Inter", size: 11 }, color: "#64748b", maxRotation: 45, minRotation: 0 },
      },
      y: {
        suggestedMin: 50,
        suggestedMax: 160,
        grid: { color: "#f1f5f9" },
        ticks: { font: { family: "Inter", size: 11 }, color: "#64748b" },
      },
    },
  };

  function handleDownload() {
    const canvas = chartRef.current?.canvas;
    if (!canvas || filtered.length === 0) {
      onToast("Belum ada grafik kurva untuk disimpan.", "error");
      return;
    }
    downloadCanvasPng(canvas, `Kurva_Tekanan_Darah_${todayString()}.png`);
    onToast("Gambar grafik kurva berhasil diunduh!", "success");
  }

  return (
    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ChartLine className="w-4 h-4 text-medical-600" />
            Kurva Tren Tekanan Darah & Pulse
          </h2>
          <p className="text-xs text-slate-500">Visualisasi fluktuasi Sistol, Diastol, dan Detak Jantung</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Rentang waktu" value={range} onChange={(e) => setRange(e.target.value)} className={selectCls}>
            <option value="7">7 Hari Terakhir</option>
            <option value="14">14 Hari Terakhir</option>
            <option value="30">30 Hari Terakhir</option>
            <option value="all">Semua Data</option>
          </select>
          <select
            aria-label="Filter sesi grafik"
            value={sessionFilter}
            onChange={(e) => setSessionFilter(e.target.value)}
            className={selectCls}
          >
            <option value="all">Semua Sesi (Pagi & Malam)</option>
            <option value="Pagi">Sesi Pagi Saja</option>
            <option value="Malam">Sesi Malam Saja</option>
          </select>
          <button
            onClick={handleDownload}
            title="Simpan Gambar Grafik Kurva"
            className="px-3 py-1.5 bg-medical-50 hover:bg-medical-100 text-medical-700 border border-medical-200/70 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
          >
            <ImageDown className="w-3.5 h-3.5" />
            Simpan Grafik
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 mb-3 text-xs">
        <Legend color="bg-rose-500" label="Sistolik (mmHg)" />
        <Legend color="bg-blue-500" label="Diastolik (mmHg)" />
        <div className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-emerald-500 inline-block" />
          <span className="font-medium text-slate-700">Pulse (bpm)</span>
        </div>
      </div>

      <div className="relative flex-grow min-h-[280px] sm:min-h-[320px] w-full">
        {filtered.length > 0 ? (
          <Line ref={chartRef} data={data} options={options} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 bg-slate-50/60 rounded-xl text-center px-4">
            <AreaChart className="w-8 h-8 mb-2 text-slate-300" />
            <p className="text-sm font-medium">Tidak ada data untuk ditampilkan pada grafik</p>
            <p className="text-xs">Silakan tambah data pengukuran baru</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-3 h-3 rounded-full inline-block ${color}`} />
      <span className="font-medium text-slate-700">{label}</span>
    </div>
  );
}
