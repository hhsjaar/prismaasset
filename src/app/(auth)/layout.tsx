import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden p-12 lg:flex lg:flex-col">
        <Image src="/landing/hero.jpg" alt="Gedung rumah susun bertingkat" fill priority sizes="(min-width: 1024px) 52vw, 1px" className="-z-20 object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-beton-50 via-beton-50/85 via-45% to-beton-50/20" />
        <Link href="/" className="self-start rounded-xl bg-beton-50/90 px-3 py-2"><Logo /></Link>
        <div className="mt-auto max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-aksen-600">Platform Rekam Inspeksi & Manajemen Aset</p>
          <h2 className="mt-4 font-judul text-3xl font-semibold leading-snug text-coklat-900">
            Dari temuan lapangan menjadi prioritas dan RAB perawatan <span className="text-zaitun-700">yang dapat ditelusuri.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-beton-800">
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
