"use client";

import { Pencil, Trash2 } from "lucide-react";
import { type BPRecord, classifyBloodPressure, formatDayLong } from "@/lib/bp";
import { btnPrimary, btnSoft, CategoryPill, Modal, SheetHeader } from "./ui";
import { SessionIcon } from "./HomePanel";

export default function ReadingDetail({
  record,
  onClose,
  onEdit,
  onDelete,
}: {
  record: BPRecord | null;
  onClose: () => void;
  onEdit: (r: BPRecord) => void;
  onDelete: (r: BPRecord) => void;
}) {
  const r = record;
  const cat = r ? classifyBloodPressure(r.systolic, r.diastolic) : null;
  return (
    <Modal open={!!r} onClose={onClose} label="Detail catatan">
      {r && cat && (
        <>
          <SheetHeader title="Detail catatan" onClose={onClose} />
          <div className="rounded-3xl bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[15px] text-muted">
                <SessionIcon session={r.session} /> {r.session} · {formatDayLong(r.date)}
              </p>
            </div>
            <p className="mt-3 text-5xl leading-none font-semibold tracking-tight text-ink">
              {r.systolic}
              <span className="text-[#c9bfb5]">/</span>
              {r.diastolic}
            </p>
            <p className="mt-2 text-[15px] text-muted">mmHg · nadi {r.pulse} bpm</p>
            <div className="mt-4">
              <CategoryPill className={cat.badgeClass}>{cat.label}</CategoryPill>
            </div>
            <p className={`mt-3 rounded-2xl px-4 py-3 text-[15px] leading-snug ${cat.boxClass}`}>{cat.desc}</p>
            {r.notes && (
              <p className="mt-3 text-[15px] text-ink">
                <span className="text-muted">Catatan: </span>
                {r.notes}
              </p>
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => onDelete(r)} className={`${btnSoft} !text-[#a32d2d]`}>
              <Trash2 className="h-5 w-5" /> Hapus
            </button>
            <button onClick={() => onEdit(r)} className={btnPrimary}>
              <Pencil className="h-5 w-5" /> Ubah
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
