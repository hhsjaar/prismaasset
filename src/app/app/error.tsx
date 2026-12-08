"use client";
import { btn } from "@/components/ui";

export default function Galat({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h2 className="font-semibold text-red-800">Terjadi kesalahan saat memuat halaman</h2>
      <p className="mt-1 text-sm text-red-700">{error.message}</p>
      <button onClick={reset} className={btn("outline", "md", "mt-4")}>Coba lagi</button>
    </div>
  );
}
