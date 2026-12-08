import Link from "next/link";
import { btn } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <p className="text-6xl font-extrabold text-zaitun-200">404</p>
        <h1 className="mt-2 text-xl font-bold text-zaitun-900">Halaman tidak ditemukan</h1>
        <p className="mt-1 text-sm text-beton-500">Data mungkin telah dihapus atau Anda tidak memiliki akses.</p>
        <Link href="/app" className={btn("primary", "md", "mt-6")}>Kembali ke dasbor</Link>
      </div>
    </div>
  );
}
