"use client";

import type { ReactNode } from "react";
import { EllipsisVertical, Share, SquarePlus } from "lucide-react";
import { isIOS } from "@/lib/pwa";
import { Modal, SheetHeader } from "./ui";

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3 rounded-2xl bg-white px-4 py-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-600">
        {n}
      </span>
      <span className="text-[15px] leading-relaxed text-ink">{children}</span>
    </li>
  );
}

const Icon = ({ children }: { children: ReactNode }) => (
  <span className="mx-0.5 inline-flex translate-y-0.5 [&_svg]:h-[18px] [&_svg]:w-[18px]">{children}</span>
);

/** Petunjuk memasang aplikasi ketika browser tidak menyediakan tombol instal otomatis (mis. iPhone). */
export default function InstallHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ios = open && isIOS();
  return (
    <Modal open={open} onClose={onClose} label="Pasang di layar utama">
      <SheetHeader title="Pasang di layar utama" onClose={onClose} />
      <p className="-mt-2 mb-4 text-[15px] text-muted">
        TensiTrack akan muncul sebagai ikon di layar utama dan terbuka seperti aplikasi biasa.
      </p>
      {ios ? (
        <ol className="space-y-2">
          <Step n={1}>Buka halaman ini di <b>Safari</b>.</Step>
          <Step n={2}>
            Ketuk tombol <b>Bagikan</b>
            <Icon>
              <Share />
            </Icon>
            di bawah layar.
          </Step>
          <Step n={3}>
            Pilih <b>Tambahkan ke Layar Utama</b>
            <Icon>
              <SquarePlus />
            </Icon>
            , lalu ketuk <b>Tambah</b>.
          </Step>
        </ol>
      ) : (
        <ol className="space-y-2">
          <Step n={1}>Buka halaman ini di <b>Chrome</b>.</Step>
          <Step n={2}>
            Ketuk menu
            <Icon>
              <EllipsisVertical />
            </Icon>
            di pojok kanan atas.
          </Step>
          <Step n={3}>
            Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.
          </Step>
        </ol>
      )}
    </Modal>
  );
}
