import Link from "next/link";
import { ArrowRight, ClipboardCheck, Scale, Calculator, ShieldCheck, Building2, FileSpreadsheet, Ruler, History } from "lucide-react";
import { Logo } from "@/components/logo";
import { btn } from "@/components/ui";

const fitur = [
  { icon: ClipboardCheck, t: "Inspeksi terstruktur", d: "Pemeriksaan per area, ruang, dan komponen arsitektural (PP 16/2021 Ps. 208) dengan status pemeriksaan, temuan, pengukuran, dan foto kondisi." },
  { icon: Ruler, t: "Klasifikasi kerusakan", d: "Katalog jenis kerusakan Permen PU 16/2010, persentase kerusakan fisik otomatis, dan tingkat ringan–sedang–berat." },
  { icon: Scale, t: "Prioritas AHP", d: "Lima kriteria (keamanan, biaya, waktu, pengaruh konstruksi, estetika), agregasi pakar, uji konsistensi CR ≤ 0,10, dan peringkat temuan." },
  { icon: Calculator, t: "QTO, AHSP & RAB", d: "Volume Q = D × f, harga satuan pekerjaan dari AHSP SE 47/2026 dan HSD Perwal, PPN, serta rasio terhadap HSBGN." },
  { icon: ShieldCheck, t: "Hak akses berbasis peran", d: "Admin, User/Operator, dan Teknisi dengan penugasan gedung; seluruh aturan diperiksa di basis data (RLS)." },
  { icon: History, t: "Jejak audit & versi", d: "RAB final tersimpan sebagai snapshot, revisi sebagai versi baru, dan setiap perubahan data penting tercatat." },
];

const alur = ["Data gedung & area", "Inspeksi & temuan", "Rencana penanganan", "Prioritas AHP", "QTO & AHSP", "RAB & laporan"];

export default function Beranda() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 border-b border-beton-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link href="/masuk" className={btn("ghost", "md")}>Masuk</Link>
            <Link href="/daftar" className={btn("primary", "md", "hidden sm:inline-flex")}>Daftar</Link>
          </nav>
        </div>
      </header>

      <section className="bg-blueprint relative overflow-hidden text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-[1.2fr_1fr] md:py-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-aksen-200">
              <Building2 className="size-3.5" /> Sistem Informasi Manajemen Bangunan
            </p>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Inspeksi, prioritas, dan RAB perawatan gedung dalam satu alur.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-biru-100/85">
              PRISMA — <i>Platform Rekam Inspeksi dan Manajemen Aset</i> — membantu pengelola rumah susun dan bangunan gedung
              mencatat kerusakan komponen arsitektural, menentukan prioritas penanganan dengan AHP, dan menyusun RAB berbasis AHSP yang dapat ditelusuri.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/masuk" className={btn("aksen", "lg")}>Mulai <ArrowRight className="size-4" /></Link>
              <a href="#fitur" className={btn("outline", "lg", "border-white/25 bg-white/5 text-white hover:bg-white/10")}>Lihat fitur</a>
            </div>
          </div>
          <div className="relative hidden md:block">
            <div className="absolute inset-0 rounded-2xl border border-white/10 bg-white/[.04] p-6 backdrop-blur-sm">
              <p className="text-xs font-semibold uppercase tracking-widest text-biru-200">Contoh prioritas penanganan</p>
              {[
                ["T-0012", "Plesteran lepas · Dinding luar", 0.412, "Berat"],
                ["T-0007", "Bocor · Penutup atap", 0.287, "Sedang"],
                ["T-0015", "Retak · Lantai keramik", 0.183, "Ringan"],
                ["T-0003", "Cat pudar · Plafon", 0.118, "Ringan"],
              ].map(([k, n, s, t], i) => (
                <div key={k as string} className="mt-4 flex items-center gap-3">
                  <span className="grid size-8 place-items-center rounded-md bg-aksen-500 text-sm font-bold">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm"><span className="truncate">{k} · {n}</span><span className="tabular text-biru-200">{(s as number).toFixed(3)}</span></div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-aksen-400" style={{ width: `${(s as number) * 220}%` }} /></div>
                  </div>
                  <span className="w-14 text-right text-xs text-biru-200">{t}</span>
                </div>
              ))}
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-center">
                <div><p className="text-xs text-biru-200">CR model</p><p className="tabular font-bold">0,046</p></div>
                <div><p className="text-xs text-biru-200">Total RAB</p><p className="tabular font-bold">Rp 48,7 jt</p></div>
                <div><p className="text-xs text-biru-200">Rasio HSBGN</p><p className="tabular font-bold">0,30%</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-beton-200 bg-beton-50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-3 px-5 py-6 text-sm">
          {alur.map((a, i) => (
            <span key={a} className="flex items-center gap-2">
              <span className="rounded-md bg-white px-3 py-1.5 font-medium text-biru-800 ring-1 ring-beton-200">{i + 1}. {a}</span>
              {i < alur.length - 1 && <ArrowRight className="size-4 text-beton-400" />}
            </span>
          ))}
        </div>
      </section>

      <section id="fitur" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight text-biru-900">Dirancang untuk alur kerja teknis perawatan</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-beton-600">
          Mengacu pada PP 16/2021, Permen PU 24/2008, Permen PU 16/2010, Permen PUPR 8/2023, SE Dirjen Bina Konstruksi 47/2026, serta HSD & HSBGN Perwal Kota Semarang.
        </p>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {fitur.map(({ icon: I, t, d }) => (
            <div key={t} className="rounded-xl border border-beton-200 p-6 transition hover:border-biru-300 hover:shadow-sm">
              <div className="grid size-11 place-items-center rounded-lg bg-biru-50 text-biru-700"><I className="size-5" /></div>
              <h3 className="mt-4 font-semibold text-beton-900">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-beton-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mb-20 max-w-6xl px-5">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-biru-900 p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <h3 className="text-2xl font-bold">Siap memulai inspeksi?</h3>
            <p className="mt-2 text-biru-200">Daftarkan akun, lalu Admin akan mengaktifkan dan menugaskan Anda ke gedung.</p>
          </div>
          <Link href="/daftar" className={btn("aksen", "lg")}><FileSpreadsheet className="size-4" /> Buat akun</Link>
        </div>
      </section>

      <footer className="border-t border-beton-200 py-8 text-center text-xs text-beton-500">
        PRISMA · Platform Rekam Inspeksi dan Manajemen Aset · Politeknik Negeri Semarang
      </footer>
    </div>
  );
}
