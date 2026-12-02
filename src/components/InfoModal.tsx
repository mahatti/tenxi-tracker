import { classifyBloodPressure } from "@/lib/bp";
import { CategoryPill, Modal, SheetHeader } from "./ui";

// [contoh sistolik, contoh diastolik, rentang sistolik, logika, rentang diastolik]
const ROWS: [number, number, string, string, string][] = [
  [85, 55, "< 90", "atau", "< 60"],
  [110, 70, "90 – 119", "dan", "60 – 79"],
  [125, 75, "120 – 129", "dan", "< 80"],
  [135, 85, "130 – 139", "atau", "80 – 89"],
  [150, 95, "140 – 180", "atau", "90 – 120"],
  [190, 125, "> 180", "atau", "> 120"],
];

export default function InfoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} className="sm:max-w-lg" label="Panduan kategori">
      <SheetHeader title="Panduan kategori" onClose={onClose} />
      <p className="-mt-2 mb-4 text-[15px] text-muted">Berdasarkan AHA dan Kemenkes RI. Satuan mmHg.</p>
      <ul className="space-y-2">
        {ROWS.map(([s, d, sys, logic, dia]) => {
          const cat = classifyBloodPressure(s, d);
          return (
            <li key={cat.label} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
              <CategoryPill className={cat.badgeClass}>{cat.shortLabel}</CategoryPill>
              <p className="text-right text-[15px] text-ink">
                {sys} <span className="text-muted">{logic}</span> {dia}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-[15px] leading-relaxed text-ink">
        <span className="font-semibold">Nadi:</span> normal saat istirahat 60–100 bpm. Bicarakan hasil pengukuran secara
        berkala dengan dokter.
      </p>
    </Modal>
  );
}
