"use client";

import { useState, type ChangeEvent } from "react";
import { Download, FolderOpen, HeartPulse, Moon, Pencil, Search, Sun, TableProperties, Trash2, Upload, WandSparkles } from "lucide-react";
import { type BPRecord, classifyBloodPressure, formatDateID } from "@/lib/bp";

const smallBtn = "px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border";

export default function HistoryTable({
  records,
  onEdit,
  onDelete,
  onSample,
  onReset,
  onBackup,
  onRestore,
}: {
  records: BPRecord[];
  onEdit: (r: BPRecord) => void;
  onDelete: (r: BPRecord) => void;
  onSample: () => void;
  onReset: () => void;
  onBackup: () => void;
  onRestore: (file: File) => void;
}) {
  const [query, setQuery] = useState("");
  const [sessionFilter, setSessionFilter] = useState("all");

  const q = query.toLowerCase().trim();
  const rows = [...records].reverse().filter((r) => {
    if (sessionFilter !== "all" && r.session !== sessionFilter) return false;
    if (!q) return true;
    return (
      formatDateID(r.date).toLowerCase().includes(q) ||
      r.date.includes(q) ||
      classifyBloodPressure(r.systolic, r.diastolic).label.toLowerCase().includes(q) ||
      r.notes.toLowerCase().includes(q) ||
      `${r.systolic}/${r.diastolic}`.includes(q)
    );
  });

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onRestore(file);
  }

  return (
    <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TableProperties className="w-4 h-4 text-medical-600" />
            Riwayat Pengukuran Tekanan Darah
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Daftar lengkap pencatatan harian yang siap diekspor ke Excel</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-grow sm:flex-grow-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari tanggal, kategori, catatan..."
              className="w-full sm:w-56 pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-medical-500 focus:bg-white"
            />
          </div>
          <select
            aria-label="Filter sesi tabel"
            value={sessionFilter}
            onChange={(e) => setSessionFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-medical-500"
          >
            <option value="all">Semua Sesi</option>
            <option value="Pagi">Pagi</option>
            <option value="Malam">Malam</option>
          </select>
          <button
            onClick={onSample}
            title="Muat data contoh 7 hari untuk uji coba"
            className={`${smallBtn} text-medical-700 bg-medical-50 hover:bg-medical-100 border-medical-200/60`}
          >
            <WandSparkles className="w-3.5 h-3.5" /> Data Contoh
          </button>
          <button
            onClick={onBackup}
            title="Unduh cadangan data (JSON) untuk dipindahkan ke perangkat lain"
            className={`${smallBtn} text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200/60`}
          >
            <Download className="w-3.5 h-3.5" /> Backup
          </button>
          <label
            role="button"
            title="Pulihkan data dari file cadangan (JSON)"
            className={`${smallBtn} text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200/60`}
          >
            <Upload className="w-3.5 h-3.5" /> Restore
            <input type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
          </label>
          <button
            onClick={onReset}
            title="Hapus semua data dan mulai dari nol"
            className={`${smallBtn} text-rose-600 bg-rose-50 hover:bg-rose-100 border-rose-200/60`}
          >
            <Trash2 className="w-3.5 h-3.5" /> Reset Data
          </button>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="py-3.5 px-4">Tanggal</th>
                <th className="py-3.5 px-4">Sesi</th>
                <th className="py-3.5 px-4 text-center">
                  Sistolik <span className="font-normal lowercase">(mmHg)</span>
                </th>
                <th className="py-3.5 px-4 text-center">
                  Diastolik <span className="font-normal lowercase">(mmHg)</span>
                </th>
                <th className="py-3.5 px-4 text-center">
                  Pulse <span className="font-normal lowercase">(bpm)</span>
                </th>
                <th className="py-3.5 px-4">Kategori Tekanan Darah</th>
                <th className="py-3.5 px-4">Catatan</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((r) => {
                const cat = classifyBloodPressure(r.systolic, r.diastolic);
                const pagi = r.session === "Pagi";
                return (
                  <tr key={r.id} className="hover:bg-slate-50/90 transition">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">{formatDateID(r.date)}</div>
                      <div className="text-[11px] text-slate-400">{r.date}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                          pagi
                            ? "bg-amber-50 text-amber-700 border-amber-200/70"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200/70"
                        }`}
                      >
                        {pagi ? <Sun className="w-3 h-3 text-amber-500" /> : <Moon className="w-3 h-3 text-indigo-500" />}
                        {r.session}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-base font-bold text-rose-600">{r.systolic}</td>
                    <td className="py-3.5 px-4 text-center text-base font-bold text-blue-600">{r.diastolic}</td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                        <HeartPulse className="w-3 h-3 text-emerald-500" /> {r.pulse}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${cat.badgeClass}`}>{cat.label}</span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-xs text-slate-600 truncate" title={r.notes || "-"}>
                        {r.notes || <span className="text-slate-300 italic">Tidak ada catatan</span>}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onEdit(r)}
                          title="Edit Data"
                          aria-label={`Edit data ${formatDateID(r.date)} ${r.session}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-medical-600 hover:bg-medical-50 transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(r)}
                          title="Hapus Data"
                          aria-label={`Hapus data ${formatDateID(r.date)} ${r.session}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-12 px-4 text-center">
          <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-700">
            {records.length === 0 ? "Belum Ada Riwayat Data" : "Tidak ada data yang cocok"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {records.length === 0
              ? "Data pengukuran yang Anda simpan akan muncul di sini, di grafik kurva, dan dapat diunduh sebagai file Excel."
              : "Coba ubah kata kunci pencarian atau filter sesi."}
          </p>
          {records.length === 0 && (
            <button
              onClick={onSample}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold text-medical-700 bg-medical-50 hover:bg-medical-100 transition inline-flex items-center gap-1.5"
            >
              <WandSparkles className="w-3.5 h-3.5" /> Coba dengan Data Contoh
            </button>
          )}
        </div>
      )}
    </section>
  );
}
