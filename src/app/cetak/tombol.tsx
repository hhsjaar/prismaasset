"use client";
import { Printer } from "lucide-react";
import { btn } from "@/components/ui";

export function CetakTombol() {
  return (
    <div className="no-print mx-auto mb-4 flex max-w-[210mm] justify-end">
      <button onClick={() => window.print()} className={btn("primary")}><Printer className="size-4" /> Cetak / simpan PDF</button>
    </div>
  );
}
