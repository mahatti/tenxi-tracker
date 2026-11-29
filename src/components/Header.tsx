import { FileSpreadsheet, HeartPulse, Info, LogOut } from "lucide-react";

export default function Header({
  onInfo,
  onExport,
  email,
  onSignOut,
}: {
  onInfo: () => void;
  onExport: () => void;
  email?: string;
  onSignOut: () => void;
}) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-medical-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-medical-500/20">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">TensiTrack</h1>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-medical-50 text-medical-700 border border-medical-200 rounded-full">
                Medis Harian
              </span>
            </div>
            <p className="text-xs text-slate-500">Pemantau Tekanan Darah & Pulse (Pagi & Malam)</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onInfo}
            title="Lihat Panduan Kategori Medis"
            className="px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition flex items-center gap-1.5"
          >
            <Info className="w-4 h-4 text-medical-600" />
            <span className="hidden md:inline">Panduan Kategori</span>
          </button>
          <button
            onClick={onExport}
            className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 transition flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            onClick={onSignOut}
            title={email ? `Keluar (${email})` : "Keluar"}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden lg:inline max-w-[160px] truncate">{email ?? "Keluar"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
