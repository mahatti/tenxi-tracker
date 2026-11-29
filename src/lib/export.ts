import { type BPRecord, average, classifyBloodPressure, todayString } from "./bp";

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
