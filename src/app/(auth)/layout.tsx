import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="bg-blueprint relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col">
        <Link href="/" className="relative z-10"><Logo terang /></Link>
        <div className="relative z-10 mt-auto max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-aksen-300">Platform Rekam Inspeksi & Manajemen Aset</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight">Dari temuan lapangan menjadi prioritas dan RAB perawatan yang dapat ditelusuri.</h2>
          <p className="mt-4 text-sm leading-relaxed text-beton-200/85">
            Inspeksi komponen arsitektural · prioritas penanganan AHP · QTO & AHSP · RAB dengan pembanding batas biaya HSBGN.
          </p>
        </div>
        <svg className="absolute -right-24 bottom-24 w-[540px] opacity-[.18]" viewBox="0 0 400 300" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M40 270V110l80-60 80 60v160M200 270V80l70-50 90 60v180M20 270h370" />
          <path d="M70 150h30v30H70zM140 150h30v30h-30zM70 210h30v30H70zM140 210h30v30h-30zM230 110h30v25h-30zM300 120h30v25h-30zM230 165h30v25h-30zM300 175h30v25h-30zM230 220h30v25h-30zM300 225h30v25h-30z" />
          <path d="M10 285h380M10 280v10M390 280v10" strokeDasharray="4 4" />
        </svg>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="lg:hidden"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-sm py-10">{children}</div>
        <p className="text-center text-xs text-beton-400">© {new Date().getFullYear()} PRISMA · Politeknik Negeri Semarang</p>
      </main>
    </div>
  );
}
