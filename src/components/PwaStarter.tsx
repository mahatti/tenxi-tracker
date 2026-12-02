"use client";

import { useEffect } from "react";
import { startPwa } from "@/lib/pwa";

/** Dipasang di layout agar event instal tertangkap sejak halaman pertama kali dimuat. */
export default function PwaStarter() {
  useEffect(() => startPwa(), []);
  return null;
}
