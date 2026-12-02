import { type BPRecord, average, classifyBloodPressure, newId, sortRecords, todayString } from "./bp";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ekspor ke Excel (2 sheet: riwayat & ringkasan). Pustaka dimuat saat dibutuhkan saja. */
export async function exportToExcel(records: BPRecord[]): Promise<string> {
  const XLSX = await import("xlsx");

  const sheet1 = records.map((r, i) => ({
    No: i + 1,
    Tanggal: r.date,
    "Sesi (Pagi/Malam)": r.session,
    "Sistolik (mmHg)": r.systolic,
    "Diastolik (mmHg)": r.diastolic,
    "Pulse (bpm)": r.pulse,
    "Kategori Tekanan Darah": classifyBloodPressure(r.systolic, r.diastolic).label,
    Catatan: r.notes || "-",
  }));

  const sys = records.map((r) => r.systolic);
  const dia = records.map((r) => r.diastolic);
  const pul = records.map((r) => r.pulse);
  const avgSys = average(sys);
  const avgDia = average(dia);

  const sessionRow = (session: "Pagi" | "Malam") => {
    const recs = records.filter((r) => r.session === session);
    const has = recs.length > 0;
    return {
      "Metrik Statistik": `Rata-rata Sesi ${session}`,
      "Sistolik (mmHg)": has ? average(recs.map((r) => r.systolic)) : "-",
      "Diastolik (mmHg)": has ? average(recs.map((r) => r.diastolic)) : "-",
      "Pulse (bpm)": has ? average(recs.map((r) => r.pulse)) : "-",
      Keterangan: `${recs.length} kali pengukuran ${session.toLowerCase()}`,
    };
  };

  const sheet2 = [
    {
      "Metrik Statistik": "Periode Pencatatan",
      "Sistolik (mmHg)": records[0].date,
      "Diastolik (mmHg)": "s/d",
      "Pulse (bpm)": records[records.length - 1].date,
      Keterangan: `Total ${records.length} kali pengukuran`,
    },
    {
      "Metrik Statistik": "Rata-rata Keseluruhan",
      "Sistolik (mmHg)": avgSys,
      "Diastolik (mmHg)": avgDia,
      "Pulse (bpm)": average(pul),
      Keterangan: classifyBloodPressure(avgSys, avgDia).label,
    },
    {
      "Metrik Statistik": "Nilai Tertinggi (Maksimum)",
      "Sistolik (mmHg)": Math.max(...sys),
      "Diastolik (mmHg)": Math.max(...dia),
      "Pulse (bpm)": Math.max(...pul),
      Keterangan: "Rekor tertinggi tercatat",
    },
    {
      "Metrik Statistik": "Nilai Terendah (Minimum)",
      "Sistolik (mmHg)": Math.min(...sys),
      "Diastolik (mmHg)": Math.min(...dia),
      "Pulse (bpm)": Math.min(...pul),
      Keterangan: "Rekor terendah tercatat",
    },
    sessionRow("Pagi"),
    sessionRow("Malam"),
  ];

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.json_to_sheet(sheet1);
  const ws2 = XLSX.utils.json_to_sheet(sheet2);
  ws1["!cols"] = [5, 14, 18, 16, 16, 14, 25, 35].map((wch) => ({ wch }));
  ws2["!cols"] = [28, 18, 18, 16, 28].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws1, "Riwayat Tekanan Darah");
  XLSX.utils.book_append_sheet(wb, ws2, "Ringkasan Statistik");

  const filename = `Laporan_Tekanan_Darah_${todayString()}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

export function exportBackup(records: BPRecord[]) {
  const json = JSON.stringify({ app: "TensiTrack", version: 1, records }, null, 2);
  download(new Blob([json], { type: "application/json" }), `TensiTrack_Backup_${todayString()}.json`);
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  // Latar putih solid agar rapi saat dicetak
  const tmp = document.createElement("canvas");
  tmp.width = canvas.width;
  tmp.height = canvas.height;
  const ctx = tmp.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, tmp.width, tmp.height);
  ctx.drawImage(canvas, 0, 0);
  tmp.toBlob((blob) => blob && download(blob, filename), "image/png");
}

// ---------- Impor Excel ----------
export interface ExcelImport {
  records: BPRecord[];
  /** Baris yang dilewati karena tidak lengkap atau di luar batas wajar. */
  skipped: number;
}

/** Huruf kecil tanpa spasi/simbol, untuk mencocokkan judul kolom. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

const COLUMN_HINTS: Record<"date" | "session" | "systolic" | "diastolic" | "pulse" | "notes", string[]> = {
  date: ["tanggal", "tgl", "date"],
  session: ["sesi", "session", "waktu"],
  systolic: ["sistol", "systol", "sys", "atas"],
  diastolic: ["diastol", "dia", "bawah"],
  pulse: ["pulse", "nadi", "bpm", "detak", "heart"],
  notes: ["catatan", "notes", "note", "keterangan"],
};

function findColumn(headers: string[], hints: string[]) {
  return headers.find((h) => hints.some((hint) => norm(h).startsWith(hint)));
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Terima nomor seri tanggal Excel, "2026-11-29", "29/11/2026", "29-11-2026" atau "29.11.2026". */
function parseDate(value: unknown, parseSerial: (n: number) => { y: number; m: number; d: number } | null): string | null {
  let y: number, m: number, d: number;
  if (typeof value === "number") {
    const p = parseSerial(value);
    if (!p) return null;
    ({ y, m, d } = p);
  } else {
    const s = String(value ?? "").trim();
    let match = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (match) [y, m, d] = [+match[1], +match[2], +match[3]];
    else if ((match = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) [d, m, y] = [+match[1], +match[2], +match[3]];
    else return null;
  }
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

function parseSession(value: unknown): "Pagi" | "Malam" | null {
  const s = norm(String(value ?? ""));
  if (["pagi", "p", "morning", "am", "siang"].includes(s)) return "Pagi";
  if (["malam", "m", "evening", "night", "pm", "sore"].includes(s)) return "Malam";
  return null;
}

function toInt(value: unknown): number {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n) : NaN;
}

/**
 * Baca catatan dari file Excel/CSV. Format hasil "Unduh Excel" langsung dikenali;
 * file buatan sendiri cukup punya kolom Tanggal, Sesi, Sistolik, Diastolik, Nadi (Catatan opsional).
 */
export async function importFromExcel(file: File): Promise<ExcelImport> {
  const XLSX = await import("xlsx");
  // raw: nilai CSV tetap teks agar "01/12/2026" dibaca sebagai 1 Desember, bukan ditebak sebagai format AS
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array", raw: true });
  const sheetName = wb.SheetNames.find((n) => /riwayat/i.test(n)) ?? wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], { defval: "" });
  if (rows.length === 0) throw new Error("Sheet kosong.");

  const headers = Object.keys(rows[0]);
  const col = Object.fromEntries(
    Object.entries(COLUMN_HINTS).map(([key, hints]) => [key, findColumn(headers, hints)]),
  ) as Record<keyof typeof COLUMN_HINTS, string | undefined>;
  const missing = (["date", "session", "systolic", "diastolic", "pulse"] as const).filter((k) => !col[k]);
  if (missing.length) {
    const names = { date: "Tanggal", session: "Sesi", systolic: "Sistolik", diastolic: "Diastolik", pulse: "Nadi" };
    throw new Error(`Kolom tidak ditemukan: ${missing.map((k) => names[k]).join(", ")}.`);
  }

  const parseSerial = (n: number) => XLSX.SSF.parse_date_code(n) ?? null;
  const byKey = new Map<string, BPRecord>(); // satu catatan per tanggal+sesi; baris terakhir menang
  let skipped = 0;

  for (const row of rows) {
    const date = parseDate(row[col.date!], parseSerial);
    const session = parseSession(row[col.session!]);
    const systolic = toInt(row[col.systolic!]);
    const diastolic = toInt(row[col.diastolic!]);
    const pulse = toInt(row[col.pulse!]);
    let notes = col.notes ? String(row[col.notes] ?? "").trim() : "";
    if (notes === "-") notes = "";

    // Batas sama dengan aturan di database (supabase/schema.sql)
    const valid =
      date &&
      session &&
      systolic >= 40 && systolic <= 300 &&
      diastolic >= 20 && diastolic <= 200 &&
      pulse >= 20 && pulse <= 250 &&
      systolic > diastolic;
    if (!valid) {
      // Baris kosong di akhir sheet tidak dihitung sebagai dilewati
      if (Object.values(row).some((v) => String(v).trim() !== "")) skipped++;
      continue;
    }
    byKey.set(`${date}|${session}`, {
      id: newId(),
      date: date!,
      session: session!,
      systolic,
      diastolic,
      pulse,
      notes: notes.slice(0, 500),
      createdAt: Date.now(),
    });
  }

  return { records: sortRecords([...byKey.values()]), skipped };
}
