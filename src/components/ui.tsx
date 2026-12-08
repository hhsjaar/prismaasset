import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export const cx = clsx;

const btnBase =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold transition duration-200 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen-500 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
const btnVar = {
  primary: "bg-gradient-to-b from-zaitun-700 to-zaitun-900 text-white shadow-md shadow-zaitun-900/20 hover:from-zaitun-600 hover:to-zaitun-800",
  aksen: "bg-gradient-to-b from-aksen-400 to-aksen-600 text-white shadow-md shadow-aksen-600/25 hover:brightness-110",
  outline: "border border-beton-200 bg-white text-beton-800 shadow-sm hover:border-zaitun-300 hover:text-zaitun-800",
  ghost: "text-beton-600 hover:bg-beton-100 hover:text-beton-900",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const btnSize = { sm: "h-8 px-3 text-xs", md: "h-10 px-4", lg: "h-12 px-6 text-base" };
export type BtnVar = keyof typeof btnVar;
export const btn = (v: BtnVar = "primary", s: keyof typeof btnSize = "md", extra?: string) => cx(btnBase, btnVar[v], btnSize[s], extra);

export function Button({ variant = "primary", size = "md", className, ...p }: ComponentProps<"button"> & { variant?: BtnVar; size?: keyof typeof btnSize }) {
  return <button className={btn(variant, size, className)} {...p} />;
}
export function LinkButton({ variant = "primary", size = "md", className, ...p }: ComponentProps<typeof Link> & { variant?: BtnVar; size?: keyof typeof btnSize }) {
  return <Link className={btn(variant, size, className)} {...p} />;
}

export function Card({ className, children, ...p }: ComponentProps<"div">) {
  return (
    <div className={cx("rounded-2xl border border-beton-200/80 bg-white shadow-[0_1px_2px_rgba(69,43,34,.04),0_8px_24px_-16px_rgba(69,43,34,.18)]", className)} {...p}>
      {children}
    </div>
  );
}
export function CardHeader({ title, desc, action, className }: { title: ReactNode; desc?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-3 border-b border-beton-100 px-5 py-4", className)}>
      <div className="min-w-0">
        <h3 className="font-semibold tracking-tight text-zaitun-950">{title}</h3>
        {desc && <p className="mt-0.5 text-sm text-beton-500">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, desc, action, crumbs }: { title: ReactNode; desc?: ReactNode; action?: ReactNode; crumbs?: { href?: string; label: string }[] }) {
  return (
    <div className="mb-6">
      {crumbs && (
        <nav className="mb-2 flex flex-wrap items-center gap-1 text-xs text-beton-500">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <span className="text-beton-300">/</span>}
              {c.href ? <Link href={c.href} className="hover:text-zaitun-700">{c.label}</Link> : <span className="text-beton-700">{c.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-zaitun-950 sm:text-[1.75rem]">{title}</h1>
          {desc && <p className="mt-1 max-w-3xl text-sm text-beton-600">{desc}</p>}
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

const badgeTone = {
  netral: "bg-beton-100 text-beton-700 ring-beton-200",
  biru: "bg-zaitun-50 text-zaitun-700 ring-zaitun-200",
  aksen: "bg-aksen-50 text-aksen-700 ring-aksen-200",
  hijau: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  kuning: "bg-amber-50 text-amber-800 ring-amber-200",
  merah: "bg-red-50 text-red-700 ring-red-200",
};
export type Tone = keyof typeof badgeTone;
export function Badge({ tone = "netral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap", badgeTone[tone], className)}>{children}</span>;
}

export const toneTingkat = (kode?: string | null): Tone => (kode === "B" ? "merah" : kode === "S" ? "aksen" : kode === "R" ? "kuning" : kode === "TR" ? "hijau" : "netral");
export const toneStatus = (s?: string | null): Tone => {
  switch (s) {
    case "final": case "disetujui": case "tervalidasi": case "diverifikasi": case "selesai": case "konsisten": case "aktif": case "diterapkan": case "terverifikasi": case "tidak_rusak":
      return "hijau";
    case "rusak": case "tidak_konsisten": case "tidak_disetujui": case "perlu_revisi":
      return "merah";
    case "usulan": case "analogi_usulan": case "perlu_survei": case "perlu_validasi": case "ditinjau": case "dihitung": case "berjalan": case "kajian_lanjutan":
      return "aksen";
    case "draft": case "belum": case "belum_diperiksa":
      return "biru";
    default:
      return "netral";
  }
};

export const inputCls =
  "block w-full rounded-xl border border-beton-200 bg-beton-50/60 px-3 py-2 text-sm text-beton-900 placeholder:text-beton-400 transition focus:border-zaitun-400 focus:bg-white focus:ring-4 focus:ring-zaitun-100 focus:outline-none disabled:bg-beton-100";

export function Field({ label, hint, children, className, required }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string; required?: boolean }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-beton-600">
        {label} {required && <span className="text-aksen-600">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-beton-500">{hint}</span>}
    </label>
  );
}
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cx(inputCls, className)} {...p} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea rows={3} className={cx(inputCls, className)} {...p} />;
export const Select = ({ className, ...p }: ComponentProps<"select">) => <select className={cx(inputCls, "pr-8", className)} {...p} />;

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("overflow-x-auto", className)}>
      <table className="w-full min-w-max text-left text-sm">{children}</table>
    </div>
  );
}
export const Th = ({ className, ...p }: ComponentProps<"th">) => (
  <th className={cx("border-b border-beton-200/80 bg-beton-50/70 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-beton-500", className)} {...p} />
);
export const Td = ({ className, ...p }: ComponentProps<"td">) => <td className={cx("border-b border-beton-100 px-4 py-3 align-top", className)} {...p} />;

export function Empty({ icon, title, desc, action }: { icon?: ReactNode; title: string; desc?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-zaitun-50 to-zaitun-100 text-zaitun-600 ring-1 ring-zaitun-200/60">{icon}</div>}
      <p className="font-semibold text-beton-800">{title}</p>
      {desc && <p className="mt-1 max-w-md text-sm text-beton-500">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, icon, tone = "biru" }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: "biru" | "aksen" | "hijau" | "merah" }) {
  const t = { biru: "from-zaitun-500 to-zaitun-800", aksen: "from-aksen-400 to-aksen-600", hijau: "from-emerald-400 to-emerald-600", merah: "from-red-400 to-red-600" }[tone];
  return (
    <Card className="relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div aria-hidden className={cx("absolute -right-8 -top-8 size-28 rounded-full bg-gradient-to-br opacity-10 blur-xl", t)} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-beton-500">{label}</p>
          <p className="tabular mt-2 truncate text-3xl font-extrabold tracking-tight text-zaitun-950">{value}</p>
          {sub && <p className="mt-1 text-xs text-beton-500">{sub}</p>}
        </div>
        {icon && <div className={cx("grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md", t)}>{icon}</div>}
      </div>
    </Card>
  );
}

export const tabBar = "inline-flex min-w-max gap-1 rounded-2xl border border-beton-200/80 bg-white p-1 shadow-sm";
export const tabItem = (aktif: boolean) =>
  cx("flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition", aktif ? "bg-gradient-to-b from-zaitun-700 to-zaitun-900 text-white shadow-md shadow-zaitun-900/20" : "text-beton-500 hover:bg-beton-100 hover:text-beton-900");

export function Tabs({ items, active }: { items: { href: string; label: string; key: string; count?: number }[]; active: string }) {
  return (
    <div className="-mx-4 mb-6 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <nav className={tabBar}>
        {items.map((t) => (
          <Link key={t.key} href={t.href} className={tabItem(active === t.key)}>
            {t.label}
            {t.count !== undefined && <span className={cx("rounded-md px-1.5 text-xs", active === t.key ? "bg-white/20" : "bg-beton-100 text-beton-600")}>{t.count}</span>}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Alert({ tone = "biru", title, children }: { tone?: "biru" | "aksen" | "merah" | "hijau"; title?: ReactNode; children?: ReactNode }) {
  const t = {
    biru: "border-zaitun-200 bg-zaitun-50 text-zaitun-900",
    aksen: "border-aksen-200 bg-aksen-50 text-aksen-900",
    merah: "border-red-200 bg-red-50 text-red-800",
    hijau: "border-emerald-200 bg-emerald-50 text-emerald-800",
  }[tone];
  return (
    <div className={cx("rounded-2xl border px-4 py-3 text-sm", t)}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={cx(title && "mt-1", "opacity-90")}>{children}</div>}
    </div>
  );
}

export function Dl({ items, cols = 2 }: { items: [ReactNode, ReactNode][]; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={cx("grid gap-x-6 gap-y-3 text-sm", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-2 lg:grid-cols-3")}>
      {items.map(([k, v], i) => (
        <div key={i} className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-beton-500">{k}</dt>
          <dd className="mt-0.5 break-words text-beton-900">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
