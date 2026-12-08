"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, ClipboardList, Scale, BookOpen, FileBarChart, Users, History, Menu, X, LogOut, UserCircle,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";
import type { Peran } from "@/lib/types";

const NAV: { href: string; label: string; icon: React.ElementType; peran?: Peran[] }[] = [
  { href: "/app", label: "Dasbor", icon: LayoutDashboard },
  { href: "/app/gedung", label: "Gedung", icon: Building2 },
  { href: "/app/inspeksi", label: "Inspeksi", icon: ClipboardList },
  { href: "/app/ahp", label: "Model AHP", icon: Scale, peran: ["admin", "user"] },
  { href: "/app/referensi", label: "Data Acuan", icon: BookOpen },
  { href: "/app/laporan", label: "Laporan", icon: FileBarChart, peran: ["admin", "user"] },
  { href: "/app/pengguna", label: "Pengguna", icon: Users, peran: ["admin"] },
  { href: "/app/audit", label: "Jejak Audit", icon: History, peran: ["admin"] },
];

export function Shell({
  children, nama, peran, namaPeran, keluar,
}: { children: React.ReactNode; nama: string; peran: Peran; namaPeran: string; keluar: () => Promise<void> }) {
  const [buka, setBuka] = useState(false);
  const path = usePathname();
  useEffect(() => setBuka(false), [path]);
  const aktif = (h: string) => (h === "/app" ? path === "/app" : path.startsWith(h));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/app"><Logo terang /></Link>
        <button className="rounded-md p-1.5 text-biru-200 hover:bg-white/10 lg:hidden" onClick={() => setBuka(false)} aria-label="Tutup menu">
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {NAV.filter((n) => !n.peran || n.peran.includes(peran)).map(({ href, label, icon: I }) => (
          <Link
            key={href}
            href={href}
            className={cx(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
              aktif(href) ? "bg-white/10 text-white" : "text-biru-200 hover:bg-white/5 hover:text-white",
            )}
          >
            <I className={cx("size-[18px]", aktif(href) ? "text-aksen-400" : "text-biru-300 group-hover:text-biru-100")} />
            {label}
            {aktif(href) && <span className="ml-auto h-5 w-1 rounded-full bg-aksen-500" />}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/app/profil" className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
          <UserCircle className="size-8 text-biru-300" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{nama}</p>
            <p className="text-xs text-biru-300">{namaPeran}</p>
          </div>
        </Link>
        <form action={keluar}>
          <button className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-biru-200 hover:bg-white/5 hover:text-white">
            <LogOut className="size-4" /> Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="bg-blueprint fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar}</aside>
      {buka && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-biru-950/60 backdrop-blur-sm" onClick={() => setBuka(false)} />
          <aside className="bg-blueprint absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-beton-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setBuka(true)} className="rounded-md p-1.5 text-beton-700 hover:bg-beton-100" aria-label="Buka menu">
          <Menu className="size-5" />
        </button>
        <Logo className="scale-90" />
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
