import { cx } from "@/components/ui";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cx("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#1e3a5f" />
      <path d="M16 6 26 24H6z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 6v18M11 15h10" stroke="#e07a1f" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ terang, className }: { terang?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-none">
        <span className={cx("block text-lg font-extrabold tracking-[0.18em]", terang ? "text-white" : "text-biru-900")}>PRISMA</span>
        <span className={cx("mt-0.5 block text-[10px] font-medium tracking-wide", terang ? "text-biru-200" : "text-beton-500")}>Manajemen Bangunan</span>
      </span>
    </span>
  );
}
