import { cx } from "@/components/ui";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cx("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#5b3a2e" />
      <path d="M16 6 26 24H6z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 6v18M11 15h10" stroke="#b85e2e" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ terang, className }: { terang?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="whitespace-nowrap leading-none">
        <span className={cx("block text-lg font-extrabold tracking-[0.18em]", terang ? "text-white" : "text-coklat-900")}>PRISMA</span>
        <span className={cx("mt-0.5 block text-[10px] font-medium tracking-wide", terang ? "text-beton-300" : "text-beton-500")}>Manajemen Bangunan</span>
      </span>
    </span>
  );
}
