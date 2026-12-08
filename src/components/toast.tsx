"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cx } from "@/components/ui";

type Item = { id: number; teks: string; galat: boolean };
const EVENT = "prisma:toast";
let urut = 0;

export function toast(teks: string, galat = false) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { teks, galat } }));
}

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    const tambah = (e: Event) => {
      const item = { id: ++urut, ...(e as CustomEvent<{ teks: string; galat: boolean }>).detail };
      setItems((p) => [...p, item]);
      setTimeout(() => setItems((p) => p.filter((x) => x.id !== item.id)), item.galat ? 7000 : 3500);
    };
    window.addEventListener(EVENT, tambah);
    return () => window.removeEventListener(EVENT, tambah);
  }, []);
  return (
    <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2">
      {items.map((t) => (
        <p key={t.id} className="muncul flex max-w-sm items-start gap-2.5 rounded-2xl border border-white/10 bg-zaitun-950/95 px-4 py-3 text-sm text-white shadow-2xl shadow-zaitun-950/30">
          {t.galat ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-400" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />}
          <span className={cx(t.galat && "text-red-100")}>{t.teks}</span>
        </p>
      ))}
    </div>
  );
}
