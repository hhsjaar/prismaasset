import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden bg-coklat-900 p-12 text-beton-100 lg:flex lg:flex-col">
        <Image src="/landing/hero.jpg" alt="Gedung rumah susun bertingkat" fill priority sizes="(min-width: 1024px) 52vw, 1px" className="-z-20 object-cover object-center opacity-25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-coklat-900 via-coklat-900/75 via-45% to-coklat-900/30" />
        <Link href="/" className="self-start"><Logo terang /></Link>
        <div className="mt-auto max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-aksen-300">Platform Rekam Inspeksi & Manajemen Aset</p>
          <h2 className="mt-4 font-judul text-3xl font-semibold leading-snug">
            Dari temuan lapangan menjadi prioritas dan RAB perawatan <span className="text-zaitun-300">yang dapat ditelusuri.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-beton-200/85">
            Inspeksi komponen arsitektural · prioritas penanganan AHP · QTO & AHSP · RAB dengan pembanding batas biaya HSBGN.
          </p>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="lg:hidden"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-sm py-10">{children}</div>
        <p className="text-center text-xs text-beton-400">© {new Date().getFullYear()} PRISMA · Politeknik Negeri Semarang</p>
      </main>
    </div>
  );
}
