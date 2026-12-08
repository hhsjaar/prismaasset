"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, ClipboardList, Scale, BookOpen, FileBarChart, Users, History, Menu, X, LogOut,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";
import { Toaster } from "@/components/toast";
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

  const menu = NAV.filter((n) => !n.peran || n.peran.includes(peran));
  const halaman = menu.find((n) => aktif(n.href))?.label ?? "Profil";
  const inisial = nama.split(/\s+/).slice(0, 2).map((k) => k[0]).join("").toUpperCase();
  const avatar = (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-aksen-400 to-aksen-600 text-xs font-bold text-white shadow-md shadow-aksen-600/30">{inisial}</span>
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-18 items-center justify-between px-5">
        <Link href="/app"><Logo terang /></Link>
        <button className="rounded-lg p-1.5 text-zaitun-200 hover:bg-white/10 lg:hidden" onClick={() => setBuka(false)} aria-label="Tutup menu">
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {menu.map(({ href, label, icon: I }) => (
          <Link
            key={href}
            href={href}
            aria-current={aktif(href) ? "page" : undefined}
            className={cx(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              aktif(href) ? "bg-gradient-to-r from-white/15 to-white/5 text-white ring-1 ring-inset ring-white/10" : "text-zaitun-200 hover:bg-white/5 hover:text-white",
            )}
          >
            {aktif(href) && <span className="absolute -left-3 h-6 w-1 rounded-r-full bg-aksen-400 shadow-[0_0_14px_2px_rgba(205,123,75,.7)]" />}
            <I className={cx("size-[18px] transition", aktif(href) ? "text-aksen-400" : "text-zaitun-300 group-hover:text-zaitun-100")} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="m-3 rounded-2xl border border-white/10 bg-white/5 p-2">
        <Link href="/app/profil" className="flex items-center gap-3 rounded-xl p-2 hover:bg-white/5">
          {avatar}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{nama}</p>
            <p className="text-xs text-zaitun-300">{namaPeran}</p>
          </div>
        </Link>
        <form action={keluar}>
          <button className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-zaitun-200 transition hover:bg-white/10 hover:text-white">
            <LogOut className="size-3.5" /> Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div id="panel" className="panel min-h-dvh lg:pl-68">
      <aside className="sidebar no-print fixed inset-y-3 left-3 z-40 hidden w-62 overflow-hidden rounded-3xl shadow-2xl shadow-zaitun-950/25 lg:block">{sidebar}</aside>
      {buka && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-zaitun-950/60 backdrop-blur-sm" onClick={() => setBuka(false)} />
          <aside className="sidebar absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <header className="no-print sticky top-0 z-30 border-b border-beton-200/70 bg-white/70 backdrop-blur-xl lg:border-transparent lg:bg-transparent lg:backdrop-blur-none">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:mt-3 lg:px-8">
          <button onClick={() => setBuka(true)} className="rounded-lg p-1.5 text-beton-700 hover:bg-beton-100 lg:hidden" aria-label="Buka menu">
            <Menu className="size-5" />
          </button>
          <div className="flex h-full flex-1 items-center gap-3 lg:h-14 lg:rounded-2xl lg:border lg:border-white lg:bg-white/70 lg:px-4 lg:shadow-sm lg:backdrop-blur-xl">
            <span className="size-2 rounded-full bg-aksen-500 shadow-[0_0_10px_2px_rgba(184,94,46,.55)]" />
            <p className="text-sm font-bold tracking-tight text-zaitun-950">{halaman}</p>
            <span className="ml-auto hidden rounded-full bg-zaitun-50 px-3 py-1 text-xs font-semibold text-zaitun-700 sm:block">{namaPeran}</span>
            <Link href="/app/profil" aria-label="Profil" className="ml-auto sm:ml-0">{avatar}</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      <Toaster />
    </div>
  );
}
