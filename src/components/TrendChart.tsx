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
import { AreaChart, ImageDown } from "lucide-react";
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

const SYS = "#0f6e56";
const DIA = "#5dcaa5";
const PULSE = "#ba7517";

function dataset(label: string, color: string, data: number[], dashed = false) {
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: color,
    borderWidth: dashed ? 2 : 3,
    borderDash: dashed ? [5, 5] : undefined,
    pointBackgroundColor: color,
    pointBorderColor: "#ffffff",
    pointBorderWidth: 2,
    pointRadius: dashed ? 3 : 4.5,
    pointHoverRadius: dashed ? 5 : 7,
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
    labels: filtered.map((r) => `${formatDateShort(r.date)} ${r.session === "Pagi" ? "pagi" : "malam"}`),
    datasets: [
      dataset("Sistolik (mmHg)", SYS, filtered.map((r) => r.systolic)),
      dataset("Diastolik (mmHg)", DIA, filtered.map((r) => r.diastolic)),
      dataset("Nadi (bpm)", PULSE, filtered.map((r) => r.pulse), true),
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(43, 38, 34, 0.95)",
        titleFont: { family: "Inter", size: 14, weight: "bold" },
        bodyFont: { family: "Inter", size: 13 },
        padding: 12,
        cornerRadius: 12,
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
        ticks: { font: { family: "Inter", size: 12 }, color: "#6e645b", maxRotation: 0, autoSkipPadding: 12 },
      },
      y: {
        suggestedMin: 50,
        suggestedMax: 160,
        grid: { color: "#eee7de" },
        border: { display: false },
        ticks: { font: { family: "Inter", size: 12 }, color: "#6e645b" },
      },
    },
  };

  function handleDownload() {
    const canvas = chartRef.current?.canvas;
    if (!canvas || filtered.length === 0) {
      onToast("Belum ada grafik untuk disimpan.", "error");
      return;
    }
    downloadCanvasPng(canvas, `Grafik_Tekanan_Darah_${todayString()}.png`);
    onToast("Gambar grafik diunduh.", "success");
  }

  const seg = (active: boolean) =>
    `rounded-xl py-2 text-sm transition ${
      active ? "bg-white font-semibold text-ink shadow-sm" : "font-medium text-muted hover:text-ink"
    }`;

  return (
    <section aria-labelledby="grafik-title" className="flex flex-col rounded-3xl bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="grafik-title" className="text-xl font-semibold text-ink">
          Grafik
        </h2>
        <button
          onClick={handleDownload}
          aria-label="Simpan gambar grafik"
          title="Simpan gambar grafik"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-muted transition hover:text-ink"
        >
          <ImageDown className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-cream p-1" role="group" aria-label="Rentang waktu">
        {[
          ["7", "7 hari"],
          ["14", "14 hari"],
          ["30", "30 hari"],
          ["all", "Semua"],
        ].map(([v, label]) => (
          <button key={v} onClick={() => setRange(v)} aria-pressed={range === v} className={seg(range === v)}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-cream p-1" role="group" aria-label="Sesi">
        {[
          ["all", "Semua sesi"],
          ["Pagi", "Pagi"],
          ["Malam", "Malam"],
        ].map(([v, label]) => (
          <button
            key={v}
            onClick={() => setSessionFilter(v)}
            aria-pressed={sessionFilter === v}
            className={seg(sessionFilter === v)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <Legend color={SYS} label="Sistolik" />
        <Legend color={DIA} label="Diastolik" />
        <Legend color={PULSE} label="Nadi" dashed />
      </div>

      <div className="relative mt-3 min-h-[260px] w-full flex-grow sm:min-h-[320px]">
        {filtered.length > 0 ? (
          <Line ref={chartRef} data={data} options={options} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-cream-soft px-4 text-center text-muted">
            <AreaChart className="mb-2 h-8 w-8 text-faint" />
            <p className="text-[15px] font-medium">Belum ada data pada rentang ini</p>
          </div>
        )}
      </div>
    </section>
  );
}

function Legend({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="inline-block w-4"
        style={{ borderTop: `3px ${dashed ? "dashed" : "solid"} ${color}` }}
        aria-hidden
      />
      {label}
    </span>
  );
}
