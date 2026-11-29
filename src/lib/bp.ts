export type Session = "Pagi" | "Malam";

export interface BPRecord {
  id: string;
  date: string; // YYYY-MM-DD
  session: Session;
  systolic: number;
  diastolic: number;
  pulse: number;
  notes: string;
  createdAt: number;
  updatedAt?: number;
}

export interface Category {
  label: string;
  shortLabel: string;
  badgeClass: string;
  boxClass: string;
  desc: string;
}

export const EMPTY_CATEGORY: Category = {
  label: "Menunggu Input...",
  shortLabel: "-",
  badgeClass: "bg-slate-200 text-slate-600",
  boxClass: "border-slate-200 bg-slate-50/80",
  desc: "Masukkan nilai Sistolik dan Diastolik untuk melihat klasifikasi medis secara langsung.",
};

/** Klasifikasi tekanan darah (AHA & Kemenkes RI). */
export function classifyBloodPressure(sysIn: number | string, diaIn: number | string): Category {
  const sys = Number(sysIn);
  const dia = Number(diaIn);

  if (!sys || !dia || sys <= 0 || dia <= 0) return EMPTY_CATEGORY;

  if (sys > 180 || dia > 120) {
    return {
      label: "Krisis Hipertensi",
      shortLabel: "Krisis Hipertensi",
      badgeClass: "bg-red-900 text-white",
      boxClass: "border-red-300 bg-red-50",
      desc: "PERINGATAN MEDIS: Tekanan darah sangat tinggi! Segera istirahat dan hubungi dokter atau layanan darurat.",
    };
  }
  if (sys >= 140 || dia >= 90) {
    return {
      label: "Hipertensi Tahap 2",
      shortLabel: "Hipertensi Tahap 2",
      badgeClass: "bg-rose-100 text-rose-800 border border-rose-200",
      boxClass: "border-rose-200 bg-rose-50/60",
      desc: "Tekanan darah tinggi tahap 2. Disarankan berkonsultasi dengan dokter untuk evaluasi pengobatan dan pola hidup.",
    };
  }
  if (sys >= 130 || dia >= 80) {
    return {
      label: "Hipertensi Tahap 1",
      shortLabel: "Hipertensi Tahap 1",
      badgeClass: "bg-orange-100 text-orange-800 border border-orange-200",
      boxClass: "border-orange-200 bg-orange-50/60",
      desc: "Tekanan darah sedikit tinggi (Tahap 1). Perhatikan asupan garam, kelola stres, dan pantau rutin pagi & malam.",
    };
  }
  if (sys >= 120) {
    return {
      label: "Pra-hipertensi (Elevated)",
      shortLabel: "Pra-hipertensi",
      badgeClass: "bg-amber-100 text-amber-800 border border-amber-200",
      boxClass: "border-amber-200 bg-amber-50/60",
      desc: "Tekanan sistolik mulai meningkat. Pertahankan pola makan sehat dan olahraga teratur agar kembali normal.",
    };
  }
  if (sys < 90 || dia < 60) {
    return {
      label: "Hipotensi (Rendah)",
      shortLabel: "Hipotensi",
      badgeClass: "bg-sky-100 text-sky-800 border border-sky-200",
      boxClass: "border-sky-200 bg-sky-50/60",
      desc: "Tekanan darah di bawah batas normal. Pastikan tubuh terhidrasi dengan baik dan waspadai gejala pusing.",
    };
  }
  return {
    label: "Normal",
    shortLabel: "Normal",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    boxClass: "border-emerald-200 bg-emerald-50/60",
    desc: "Tekanan darah berada pada rentang optimal. Pertahankan gaya hidup sehat Anda!",
  };
}

// ---------- Tanggal ----------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

export function formatDateID(dateStr: string): string {
  const p = dateStr?.split("-");
  if (!p || p.length !== 3) return dateStr || "-";
  return `${parseInt(p[2], 10)} ${MONTHS[parseInt(p[1], 10) - 1]} ${p[0]}`;
}

export function formatDateShort(dateStr: string): string {
  const p = dateStr?.split("-");
  if (!p || p.length !== 3) return dateStr || "-";
  return `${parseInt(p[2], 10)} ${MONTHS[parseInt(p[1], 10) - 1]}`;
}

// ---------- Urutan & statistik ----------
export function sortRecords(records: BPRecord[]): BPRecord[] {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.session === "Pagi" ? 1 : 2) - (b.session === "Pagi" ? 1 : 2);
  });
}

export function average(nums: number[]): number {
  return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;
}

export function newId(): string {
  return "rec_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

// ---------- Data contoh ----------
export function generateSampleData(): BPRecord[] {
  const pattern: [number, Session, number, number, number, string][] = [
    [6, "Pagi", 128, 82, 74, "Bangun tidur, sebelum sarapan"],
    [6, "Malam", 132, 85, 78, "Setelah aktivitas kerja"],
    [5, "Pagi", 124, 80, 72, "Kondisi tubuh segar"],
    [5, "Malam", 126, 81, 76, "Istirahat malam"],
    [4, "Pagi", 121, 78, 70, "Setelah jalan pagi ringan"],
    [4, "Malam", 125, 79, 75, "Makan malam rendah garam"],
    [3, "Pagi", 118, 76, 68, "Tidur nyenyak 7 jam"],
    [3, "Malam", 122, 78, 73, "Relaksasi sebelum tidur"],
    [2, "Pagi", 119, 77, 71, "Pagi hari rutin"],
    [2, "Malam", 129, 83, 80, "Agak lembur hari ini"],
    [1, "Pagi", 117, 75, 69, "Bangun pagi normal"],
    [1, "Malam", 120, 77, 72, "Kondisi stabil"],
    [0, "Pagi", 116, 74, 68, "Pengukuran pagi hari ini"],
  ];
  const now = Date.now();
  return pattern.map(([daysAgo, session, systolic, diastolic, pulse, notes], i) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return {
      id: `sample_${i + 1}_${now}`,
      date: toDateString(d),
      session,
      systolic,
      diastolic,
      pulse,
      notes,
      createdAt: d.getTime(),
    };
  });
}

/** Validasi & normalisasi data dari penyimpanan atau file cadangan. */
export function sanitizeRecords(input: unknown): BPRecord[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(
      (r) =>
        r &&
        typeof r === "object" &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
        (r.session === "Pagi" || r.session === "Malam") &&
        Number.isFinite(+r.systolic) &&
        Number.isFinite(+r.diastolic) &&
        Number.isFinite(+r.pulse),
    )
    .map((r) => ({
      id: String(r.id || newId()),
      date: r.date,
      session: r.session as Session,
      systolic: +r.systolic,
      diastolic: +r.diastolic,
      pulse: +r.pulse,
      notes: String(r.notes || ""),
      createdAt: Number(r.createdAt) || Date.now(),
      ...(r.updatedAt ? { updatedAt: Number(r.updatedAt) } : {}),
    }));
}
