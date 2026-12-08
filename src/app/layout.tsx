import type { Metadata, Viewport } from "next";
import { Kalam, Plus_Jakarta_Sans, Poppins } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const kalam = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-kalam", display: "swap", preload: false });
const poppins = Poppins({ subsets: ["latin"], weight: "600", variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: { default: "PRISMA — Sistem Informasi Manajemen Bangunan", template: "%s · PRISMA" },
  description:
    "Platform Rekam Inspeksi dan Manajemen Aset: inspeksi kerusakan komponen arsitektural, prioritas penanganan AHP, QTO, dan RAB perawatan bangunan gedung.",
  applicationName: "PRISMA",
};

export const viewport: Viewport = { themeColor: "#5b3a2e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${kalam.variable} ${poppins.variable}`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
