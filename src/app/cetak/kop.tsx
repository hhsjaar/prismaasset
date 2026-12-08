import { LogoMark } from "@/components/logo";

export function Kop({ judul, sub }: { judul: string; sub?: string }) {
  return (
    <header className="mb-5 flex items-center gap-4 border-b-2 border-zaitun-900 pb-3">
      <LogoMark className="size-11" />
      <div className="flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-beton-500">PRISMA · Sistem Informasi Manajemen Bangunan</p>
        <h1 className="text-lg font-bold text-zaitun-900">{judul}</h1>
        {sub && <p className="text-xs text-beton-600">{sub}</p>}
      </div>
    </header>
  );
}
