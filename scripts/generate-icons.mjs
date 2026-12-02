// Membuat ikon aplikasi (PWA, favicon, Apple) dari logo hati TensiTrack.
// Jalankan ulang setelah mengubah logo:  node scripts/generate-icons.mjs
import { writeFile } from "node:fs/promises";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";

const GREEN = "#0f6e56";

// Bentuk "heart-pulse" dari lucide (ikon yang sama dengan logo di aplikasi)
const HEART =
  "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5";
const PULSE = "M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27";

/**
 * @param size   ukuran gambar (px)
 * @param glyph  porsi lebar yang dipakai logo (0–1)
 * @param radius sudut membulat sebagai porsi ukuran; 0 = penuh kotak (iOS/maskable membulatkan sendiri)
 */
function icon(size, glyph, radius) {
  const g = Math.round(size * glyph);
  return new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: GREEN,
          borderRadius: Math.round(size * radius),
        },
      },
      h(
        "svg",
        {
          width: g,
          height: g,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "white",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: HEART }),
        h("path", { d: PULSE }),
      ),
    ),
    { width: size, height: size },
  );
}

const outputs = [
  // Manifest: "any" (sudut membulat, latar transparan di pojok)
  ["public/icon-192.png", icon(192, 0.6, 0.22)],
  ["public/icon-512.png", icon(512, 0.6, 0.22)],
  // Manifest: "maskable" (penuh, logo di zona aman tengah ~50%)
  ["public/icon-maskable-512.png", icon(512, 0.48, 0)],
  // Konvensi file Next.js: favicon & ikon layar utama iPhone
  ["src/app/icon.png", icon(64, 0.66, 0.22)],
  ["src/app/apple-icon.png", icon(180, 0.58, 0)],
];

for (const [path, res] of outputs) {
  await writeFile(path, Buffer.from(await res.arrayBuffer()));
  console.log("wrote", path);
}
