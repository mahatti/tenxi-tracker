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
  /** Nama lengkap, untuk Excel & tooltip. */
  label: string;
  /** Nama singkat untuk label berwarna. */
  shortLabel: string;
  /** Warna label (latar + teks). */
  badgeClass: string;
  /** Warna kotak penjelasan (latar + teks). */
  boxClass: string;
  /** Saran singkat untuk pengguna. */
  desc: string;
}

export const EMPTY_CATEGORY: Category = {
  label: "Belum diisi",
  shortLabel: "Belum diisi",
  badgeClass: "bg-cream-deep text-muted",
  boxClass: "bg-cream-soft text-muted",
  desc: "Isi angka sistolik dan diastolik untuk melihat kategorinya.",
};

/** Klasifikasi tekanan darah (AHA & Kemenkes RI). */
export function classifyBloodPressure(sysIn: number | string, diaIn: number | string): Category {
  const sys = Number(sysIn);
  const dia = Number(diaIn);

  if (!sys || !dia || sys <= 0 || dia <= 0) return EMPTY_CATEGORY;

  if (sys > 180 || dia > 120) {
    return {
      label: "Krisis Hipertensi",
      shortLabel: "Krisis",
      badgeClass: "bg-[#a32d2d] text-white",
      boxClass: "bg-[#fcebeb] text-[#791f1f]",
      desc: "Sangat tinggi. Istirahat, ukur ulang 5 menit lagi, dan segera hubungi dokter atau layanan darurat.",
    };
  }
  if (sys >= 140 || dia >= 90) {
    return {
      label: "Hipertensi Tahap 2",
      shortLabel: "Hipertensi 2",
      badgeClass: "bg-[#fcebeb] text-[#791f1f]",
      boxClass: "bg-[#fcebeb] text-[#791f1f]",
      desc: "Tinggi. Sebaiknya konsultasikan ke dokter untuk evaluasi pengobatan.",
    };
  }
  if (sys >= 130 || dia >= 80) {
    return {
      label: "Hipertensi Tahap 1",
      shortLabel: "Hipertensi 1",
      badgeClass: "bg-[#faece7] text-[#712b13]",
      boxClass: "bg-[#faece7] text-[#712b13]",
      desc: "Sedikit tinggi. Kurangi garam, kelola stres, dan pantau rutin pagi dan malam.",
    };
  }
  if (sys >= 120) {
    return {
      label: "Pra-hipertensi (Meningkat)",
      shortLabel: "Meningkat",
      badgeClass: "bg-[#faeeda] text-[#633806]",
      boxClass: "bg-[#faeeda] text-[#633806]",
      desc: "Sedikit di atas normal. Kurangi garam dan istirahat cukup.",
    };
  }
  if (sys < 90 || dia < 60) {
    return {
      label: "Hipotensi (Rendah)",
      shortLabel: "Hipotensi",
      badgeClass: "bg-[#e6f1fb] text-[#0c447c]",
      boxClass: "bg-[#e6f1fb] text-[#0c447c]",
      desc: "Di bawah normal. Minum cukup air dan waspadai rasa pusing.",
    };
  }
  return {
    label: "Normal",
    shortLabel: "Normal",
    badgeClass: "bg-[#eaf3de] text-[#27500a]",
    boxClass: "bg-[#eaf3de] text-[#27500a]",
    desc: "Dalam batas sehat. Pertahankan pola hidup sehat.",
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

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS_LONG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** "Selasa, 2 Desember" (tahun ditambahkan jika bukan tahun ini). */
export function formatDayLong(dateStr: string): string {
  const p = dateStr?.split("-").map(Number);
  if (!p || p.length !== 3) return dateStr || "-";
  const d = new Date(p[0], p[1] - 1, p[2]);
  const year = p[0] !== new Date().getFullYear() ? ` ${p[0]}` : "";
  return `${DAYS[d.getDay()]}, ${p[2]} ${MONTHS_LONG[p[1] - 1]}${year}`;
}

/** "Hari ini", "Kemarin", atau tanggal lengkap ("29 Nov" jika short). */
export function formatRelativeDay(dateStr: string, short = false): string {
  const today = todayString();
  if (dateStr === today) return "Hari ini";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (dateStr === toDateString(y)) return "Kemarin";
  return short ? formatDateShort(dateStr) : formatDayLong(dateStr);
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
