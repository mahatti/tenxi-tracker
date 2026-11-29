import { BookOpen, Info } from "lucide-react";
import { CloseButton, Modal } from "./ui";

const ROWS = [
  ["Hipotensi (Rendah)", "bg-sky-100 text-sky-800", "< 90", "atau", "< 60"],
  ["Normal", "bg-emerald-100 text-emerald-800", "90 – 119", "dan", "60 – 79"],
  ["Pra-hipertensi / Elevated", "bg-amber-100 text-amber-800", "120 – 129", "dan", "< 80"],
  ["Hipertensi Tahap 1", "bg-orange-100 text-orange-800", "130 – 139", "atau", "80 – 89"],
  ["Hipertensi Tahap 2", "bg-rose-100 text-rose-800", "140 – 180", "atau", "90 – 120"],
  ["Krisis Hipertensi", "bg-red-900 text-white", "> 180", "dan/atau", "> 120"],
];

export default function InfoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-medical-100 text-medical-700 flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Standar Kategori Tekanan Darah</h3>
            <p className="text-xs text-slate-500">Referensi Medis American Heart Association (AHA) & Kemenkes RI</p>
          </div>
        </div>
        <CloseButton onClick={onClose} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <th className="py-2.5 px-3 font-semibold">Kategori</th>
              <th className="py-2.5 px-3 font-semibold">Sistolik (mmHg)</th>
              <th className="py-2.5 px-3 font-semibold">Logika</th>
              <th className="py-2.5 px-3 font-semibold">Diastolik (mmHg)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ROWS.map(([label, cls, sys, logic, dia]) => (
              <tr key={label}>
                <td className="py-2.5 px-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>{label}</span>
                </td>
                <td className="py-2.5 px-3 font-medium">{sys}</td>
                <td className="py-2.5 px-3 text-slate-400">{logic}</td>
                <td className="py-2.5 px-3 font-medium">{dia}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 p-3 bg-blue-50 rounded-xl text-xs text-blue-800 flex items-start gap-2.5">
        <Info className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
        <p>
          <strong>Catatan Detak Jantung (Pulse):</strong> Detak jantung istirahat normal untuk orang dewasa berkisar
          antara <strong>60 – 100 bpm</strong>. Konsultasikan hasil pengukuran secara berkala dengan dokter.
        </p>
      </div>
    </Modal>
  );
}
