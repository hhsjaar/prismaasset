import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export const cx = clsx;

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen-500 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
const btnVar = {
  primary: "bg-biru-800 text-white hover:bg-biru-700 shadow-sm",
  aksen: "bg-aksen-500 text-white hover:bg-aksen-600 shadow-sm",
  outline: "border border-beton-300 bg-white text-beton-800 hover:bg-beton-100",
  ghost: "text-beton-700 hover:bg-beton-100",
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
    <div className={cx("rounded-xl border border-beton-200 bg-white shadow-[0_1px_2px_rgba(30,58,95,.04)]", className)} {...p}>
      {children}
    </div>
  );
}
export function CardHeader({ title, desc, action, className }: { title: ReactNode; desc?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-3 border-b border-beton-100 px-5 py-4", className)}>
      <div className="min-w-0">
        <h3 className="font-semibold text-beton-900">{title}</h3>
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
              {c.href ? <Link href={c.href} className="hover:text-biru-700">{c.label}</Link> : <span className="text-beton-700">{c.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-biru-900 sm:text-[1.65rem]">{title}</h1>
          {desc && <p className="mt-1 max-w-3xl text-sm text-beton-600">{desc}</p>}
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

const badgeTone = {
  netral: "bg-beton-100 text-beton-700 ring-beton-200",
  biru: "bg-biru-50 text-biru-700 ring-biru-200",
  aksen: "bg-aksen-50 text-aksen-700 ring-aksen-200",
  hijau: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  kuning: "bg-amber-50 text-amber-800 ring-amber-200",
  merah: "bg-red-50 text-red-700 ring-red-200",
};
export type Tone = keyof typeof badgeTone;
export function Badge({ tone = "netral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap", badgeTone[tone], className)}>{children}</span>;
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
  "block w-full rounded-lg border border-beton-300 bg-white px-3 py-2 text-sm text-beton-900 placeholder:text-beton-400 shadow-sm focus:border-biru-500 focus:ring-2 focus:ring-biru-200 focus:outline-none disabled:bg-beton-100";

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
  <th className={cx("border-b border-beton-200 bg-beton-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-beton-500", className)} {...p} />
);
export const Td = ({ className, ...p }: ComponentProps<"td">) => <td className={cx("border-b border-beton-100 px-4 py-2.5 align-top", className)} {...p} />;

export function Empty({ icon, title, desc, action }: { icon?: ReactNode; title: string; desc?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-full bg-biru-50 text-biru-600">{icon}</div>}
      <p className="font-semibold text-beton-800">{title}</p>
      {desc && <p className="mt-1 max-w-md text-sm text-beton-500">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, icon, tone = "biru" }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: "biru" | "aksen" | "hijau" | "merah" }) {
  const t = { biru: "bg-biru-50 text-biru-700", aksen: "bg-aksen-50 text-aksen-600", hijau: "bg-emerald-50 text-emerald-700", merah: "bg-red-50 text-red-600" }[tone];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-beton-500">{label}</p>
          <p className="tabular mt-2 truncate text-2xl font-bold text-biru-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-beton-500">{sub}</p>}
        </div>
        {icon && <div className={cx("grid size-10 shrink-0 place-items-center rounded-lg", t)}>{icon}</div>}
      </div>
    </Card>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; key: string; count?: number }[]; active: string }) {
  return (
    <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <nav className="flex min-w-max gap-1 border-b border-beton-200">
        {items.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={cx(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition",
              active === t.key ? "border-aksen-500 text-biru-900" : "border-transparent text-beton-500 hover:text-beton-800",
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="rounded bg-beton-100 px-1.5 text-xs text-beton-600">{t.count}</span>}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Alert({ tone = "biru", title, children }: { tone?: "biru" | "aksen" | "merah" | "hijau"; title?: ReactNode; children?: ReactNode }) {
  const t = {
    biru: "border-biru-200 bg-biru-50 text-biru-900",
    aksen: "border-aksen-200 bg-aksen-50 text-aksen-900",
    merah: "border-red-200 bg-red-50 text-red-800",
    hijau: "border-emerald-200 bg-emerald-50 text-emerald-800",
  }[tone];
  return (
    <div className={cx("rounded-lg border px-4 py-3 text-sm", t)}>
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
