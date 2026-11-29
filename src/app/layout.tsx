import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TensiTrack — Pencatat Tekanan Darah & Pulse",
  description: "Catat dan pantau tekanan darah (sistolik, diastolik) serta detak jantung harian, pagi dan malam.",
  applicationName: "TensiTrack",
  appleWebApp: { capable: true, title: "TensiTrack", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0284c7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-800 font-sans">{children}</body>
    </html>
  );
}
