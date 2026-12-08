"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx, tabBar, tabItem } from "@/components/ui";

export function InspeksiTabs({ id, teknisi }: { id: number; teknisi: boolean }) {
  const path = usePathname();
  const base = `/app/inspeksi/${id}`;
  const items = [
    { href: base, label: "Pemeriksaan", aktif: path === base },
    { href: `${base}/temuan`, label: "Temuan & rencana", aktif: path.startsWith(`${base}/temuan`) },
    ...(!teknisi
      ? [
          { href: `${base}/prioritas`, label: "Prioritas AHP", aktif: path.startsWith(`${base}/prioritas`) },
          { href: `${base}/rab`, label: "QTO & RAB", aktif: path.startsWith(`${base}/rab`) },
        ]
      : []),
  ];
  return (
    <div className="-mx-4 mb-6 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <nav className={tabBar}>
        {items.map((t, i) => (
          <Link key={t.href} href={t.href} className={tabItem(t.aktif)}>
            <span className={cx("grid size-5 place-items-center rounded-full text-[11px] font-bold", t.aktif ? "bg-aksen-500 text-white" : "bg-beton-200 text-beton-600")}>{i + 1}</span>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
