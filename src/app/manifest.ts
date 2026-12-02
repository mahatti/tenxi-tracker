import type { MetadataRoute } from "next";

/** Agar TensiTrack bisa dipasang di layar utama ponsel/komputer seperti aplikasi biasa. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "TensiTrack — Pencatat Tekanan Darah",
    short_name: "TensiTrack",
    description: "Catat dan pantau tekanan darah serta nadi, pagi dan malam.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f1ea",
    theme_color: "#f6f1ea",
    categories: ["health", "medical"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
