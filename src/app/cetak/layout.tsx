import { CetakTombol } from "./tombol";

export default function CetakLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-beton-100 py-6 print:bg-white print:py-0">
      <CetakTombol />
      <div className="mx-auto max-w-[210mm] bg-white p-[12mm] shadow-sm print:max-w-none print:p-0 print:shadow-none">{children}</div>
    </div>
  );
}
