import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, Calculator, ClipboardCheck, FileSpreadsheet, History, Landmark, Ruler, Scale, ScrollText, ShieldCheck, Wrench, BookOpenCheck, HardHat, Banknote } from "lucide-react";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";

const alur = [
  { icon: Building2, t: "Data gedung & area", d: "Daftarkan gedung, area, dan ruang." },
  { icon: ClipboardCheck, t: "Inspeksi & temuan", d: "Catat kondisi, ukuran, dan foto." },
  { icon: Wrench, t: "Rencana penanganan", d: "Pilih metode perbaikan yang sesuai." },
  { icon: Scale, t: "Prioritas AHP", d: "Urutkan temuan yang paling mendesak." },
  { icon: Calculator, t: "QTO & AHSP", d: "Hitung volume dan harga satuan." },
  { icon: FileSpreadsheet, t: "RAB & laporan", d: "Susun anggaran dan cetak laporan." },
];

const acuan = [
  { icon: Landmark, t: "PP 16/2021", d: "Bangunan Gedung" },
  { icon: Wrench, t: "Permen PU 24/2008", d: "Pemeliharaan & perawatan" },
  { icon: HardHat, t: "Permen PU 16/2010", d: "Pemeriksaan berkala" },
  { icon: BookOpenCheck, t: "Permen PUPR 8/2023", d: "Perkiraan biaya konstruksi" },
  { icon: ScrollText, t: "SE DJBK 47/2026", d: "SE Dirjen Bina Konstruksi" },
  { icon: Banknote, t: "HSD & HSBGN", d: "Perwal Kota Semarang" },
];

const fitur = [
  { icon: ClipboardCheck, img: "inspeksi", t: "Inspeksi terstruktur", d: "Pemeriksaan per area, ruang, dan komponen arsitektural (PP 16/2021 Ps. 208) dengan status pemeriksaan, temuan, pengukuran, dan foto kondisi." },
  { icon: Ruler, img: "kerusakan", t: "Klasifikasi kerusakan", d: "Katalog jenis kerusakan Permen PU 16/2010, persentase kerusakan fisik otomatis, dan tingkat ringan–sedang–berat." },
  { icon: Scale, img: "prioritas", t: "Prioritas AHP", d: "Lima kriteria (keamanan, biaya, waktu, pengaruh konstruksi, estetika), agregasi pakar, uji konsistensi CR ≤ 0,10, dan peringkat temuan." },
  { icon: Calculator, img: "rab", t: "QTO, AHSP & RAB", d: "Volume Q = D × f, harga satuan pekerjaan dari AHSP SE 47/2026 dan HSD Perwal, PPN, serta rasio terhadap HSBGN." },
  { icon: ShieldCheck, img: "akses", t: "Hak akses berbasis peran", d: "Admin, User/Operator, dan Teknisi dengan hak masing-masing; seluruh aturan diperiksa di basis data (RLS)." },
  { icon: History, img: "audit", t: "Jejak audit & versi", d: "RAB final tersimpan sebagai snapshot, revisi sebagai versi baru, dan setiap perubahan data penting tercatat." },
];

const prioritas = [
  ["T-0012", "Plesteran lepas · Dinding luar", 0.412, "Berat"],
  ["T-0007", "Bocor · Penutup atap", 0.287, "Sedang"],
  ["T-0015", "Retak · Lantai keramik", 0.183, "Ringan"],
  ["T-0003", "Cat pudar · Plafon", 0.118, "Ringan"],
] as const;

const menu = [["#alur", "Alur"], ["#acuan", "Acuan"], ["#tentang", "Tentang"], ["#fitur", "Fitur"]];

const pil = "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition";
const pilUtama = cx(pil, "bg-coklat-800 text-beton-100 shadow-lg shadow-coklat-950/20 hover:bg-coklat-900");
const pilGaris = cx(pil, "border border-coklat-800/40 bg-beton-50/60 text-coklat-900 hover:bg-beton-50");
const alis = "text-xs font-bold uppercase tracking-[0.18em] text-aksen-600";
const judul = "font-judul text-3xl font-semibold leading-tight text-coklat-900 sm:text-4xl";

/** Pemisah bergelombang; warnanya mengikuti `text-*` bagian di bawahnya. */
function Gelombang({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden className={cx("pointer-events-none absolute inset-x-0 bottom-full -mb-px h-8 w-full sm:h-14", className)}>
      <path fill="currentColor" d="M0 36C180 4 360 4 600 28s480 36 840-18v50H0Z" />
    </svg>
  );
}

const Coretan = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 220 14" aria-hidden className={cx("h-3 text-aksen-500", className)}>
    <path d="M3 10C60 3 140 2 217 6" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

export default function Beranda() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-beton-50">
      <header className="sticky top-0 z-30 bg-beton-50/90 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-9 text-sm font-medium text-beton-700 md:flex">
            {menu.map(([h, t]) => <a key={h} href={h} className="border-b-2 border-transparent py-1 transition hover:border-aksen-500 hover:text-coklat-900">{t}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/masuk" className={cx(pil, "px-4 py-2 text-coklat-900 hover:bg-beton-200/60")}>Masuk</Link>
            <Link href="/daftar" className={cx(pilUtama, "px-5 py-2")}>Daftar</Link>
          </div>
        </div>
      </header>

      <section className="relative isolate">
        <Image src="/landing/hero.jpg" alt="Gedung rumah susun bertingkat" fill priority sizes="100vw" className="-z-20 object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-beton-50/95 via-beton-50/85 to-beton-50/60 md:bg-gradient-to-r md:from-beton-50 md:via-beton-50/85 md:via-45% md:to-transparent md:to-75%" />
        <div className="mx-auto max-w-6xl px-5 pb-28 pt-14 sm:pb-36 sm:pt-20">
          <div className="max-w-2xl">
            <p className={alis}>Sistem Informasi Manajemen Bangunan</p>
            <h1 className="mt-5 font-judul text-[2rem] font-semibold leading-[1.2] text-coklat-900 sm:text-[2.75rem] lg:text-5xl">
              Inspeksi, prioritas, dan RAB perawatan gedung <span className="whitespace-nowrap text-zaitun-700">dalam satu alur.</span>
            </h1>
            <Coretan className="mt-1 w-56" />
            <p className="mt-4 max-w-md text-base leading-relaxed text-beton-800">
              Dari temuan di lapangan sampai anggaran perbaikan, tercatat rapi dan dapat ditelusuri.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/masuk" className={pilUtama}>Mulai <ArrowRight className="size-4" /></Link>
              <a href="#fitur" className={pilGaris}>Lihat fitur</a>
            </div>
          </div>
        </div>
        <p aria-hidden className="absolute right-[7%] top-12 hidden -rotate-6 text-center font-tangan text-2xl font-bold leading-snug text-white [text-shadow:0_2px_14px_rgba(46,28,22,.8)] lg:block">
          Gedung terawat,<br />penghuni nyaman
        </p>
      </section>

      <section id="alur" className="relative scroll-mt-20 bg-beton-100">
        <Gelombang className="text-beton-100" />
        <ol className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-9 px-5 pb-20 pt-4 text-center sm:grid-cols-3 lg:grid-cols-6">
          {alur.map(({ icon: I, t, d }, i) => (
            <li key={t}>
              <span className={cx("relative mx-auto grid size-16 place-items-center rounded-full text-coklat-900", i % 2 ? "bg-aksen-200" : "bg-zaitun-200")}>
                <I className="size-7" />
                <span className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-coklat-800 text-xs font-bold text-beton-100">{i + 1}</span>
              </span>
              <h3 className="mt-4 font-judul text-sm font-semibold text-coklat-900">{t}</h3>
              <p className="mx-auto mt-1.5 max-w-40 text-xs leading-relaxed text-beton-700">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="acuan" className="relative isolate scroll-mt-20 bg-coklat-900 text-beton-100">
        {/* foto ikut mengisi lengkungan atas agar tidak terpotong garis lurus */}
        <div className="tepi-gelombang absolute inset-x-0 -top-8 bottom-0 -z-10 bg-coklat-900 sm:-top-14">
          <Image src="/landing/hero.jpg" alt="" fill sizes="100vw" className="object-cover opacity-10" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-16 pt-8 lg:grid-cols-[13rem_1fr]">
          <div className="text-center lg:text-left">
            <h2 className="font-judul text-4xl font-semibold">Dasar Acuan</h2>
            <Coretan className="mx-auto w-24 lg:mx-0" />
            <p className="mt-2 text-sm text-beton-300">Regulasi dan harga satuan yang dipakai PRISMA.</p>
          </div>
          <ul className="grid grid-cols-2 gap-y-8 sm:grid-cols-3">
            {acuan.map(({ icon: I, t, d }) => (
              <li key={t} className="border-l border-beton-200/20 px-4 text-center">
                <I className="mx-auto size-7 text-aksen-300" />
                <p className="mt-3 text-lg font-extrabold leading-tight">{t}</p>
                <p className="mt-1 text-xs text-beton-300">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="tentang" className="relative scroll-mt-20 bg-beton-50">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-5 py-20 lg:grid-cols-2">
          <div className="relative pb-4">
            <div aria-hidden className="absolute -left-6 -top-6 size-48 rounded-[58%_42%_55%_45%] bg-zaitun-200/70" />
            <div className="relative aspect-square w-[78%] overflow-hidden rounded-[46%_54%_42%_58%/55%_45%_55%_45%]">
              <Image src="/landing/lapangan.jpg" alt="Dua petugas memeriksa dinding bangunan" fill sizes="(min-width: 1024px) 28rem, 78vw" className="object-cover" />
            </div>
            <div className="relative -mt-24 ml-auto w-full max-w-md rounded-3xl bg-coklat-900 p-5 text-beton-100 shadow-2xl shadow-coklat-950/30">
              <p className="text-xs font-bold uppercase tracking-widest text-aksen-300">Contoh prioritas penanganan</p>
              {prioritas.map(([k, n, s, t], i) => (
                <div key={k} className="mt-3.5 flex items-center gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-aksen-500 text-xs font-bold text-white">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2 text-xs"><span className="truncate">{k} · {n}</span><span className="tabular text-beton-300">{s.toFixed(3)}</span></div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-zaitun-400" style={{ width: `${s * 220}%` }} /></div>
                  </div>
                  <span className="w-12 text-right text-xs text-beton-300">{t}</span>
                </div>
              ))}
              <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                {[["CR model", "0,046"], ["Total RAB", "Rp 48,7 jt"], ["Rasio HSBGN", "0,30%"]].map(([a, b]) => (
                  <div key={a}><dt className="text-[11px] text-beton-300">{a}</dt><dd className="tabular text-sm font-bold">{b}</dd></div>
                ))}
              </dl>
            </div>
          </div>
          <div>
            <p className={alis}>Tentang PRISMA</p>
            <h2 className={cx(judul, "mt-3")}>Rekam inspeksi dan kelola aset gedung dengan terarah.</h2>
            <p className="mt-5 leading-relaxed text-beton-700">
              <b className="text-coklat-900">PRISMA</b> — <i>Platform Rekam Inspeksi dan Manajemen Aset</i> — membantu pengelola rumah susun dan bangunan gedung
              mencatat kerusakan komponen arsitektural, menentukan prioritas penanganan dengan AHP, dan menyusun RAB berbasis AHSP yang dapat ditelusuri.
            </p>
            <a href="#fitur" className={cx(pilUtama, "mt-8")}>Pelajari fiturnya <ArrowRight className="size-4" /></a>
          </div>
        </div>
      </section>

      <section id="fitur" className="relative scroll-mt-20 bg-beton-100">
        <Gelombang className="text-beton-100" />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-5 py-14 lg:grid-cols-[15rem_1fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className={alis}>Fitur</p>
            <h2 className={cx(judul, "mt-3")}>Dirancang untuk alur kerja teknis perawatan</h2>
            <Coretan className="w-28" />
            <p className="mt-3 text-sm leading-relaxed text-beton-700">Setiap tahap saling terhubung, dari pemeriksaan pertama sampai RAB final.</p>
            <Link href="/daftar" className={cx(pilUtama, "mt-6")}>Coba sekarang <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fitur.map(({ icon: I, img, t, d }) => (
              <article key={t} className="group overflow-hidden rounded-2xl bg-beton-50 shadow-md shadow-coklat-950/8 transition hover:-translate-y-1 hover:shadow-xl">
                <div className="relative aspect-[3/2] overflow-hidden">
                  <Image src={`/landing/${img}.jpg`} alt="" fill sizes="(min-width: 1024px) 18rem, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <div className="relative p-5 pt-8">
                  <span className="absolute -top-6 left-4 grid size-12 place-items-center rounded-full bg-zaitun-200 text-coklat-900 ring-4 ring-beton-50"><I className="size-5" /></span>
                  <h3 className="font-judul font-semibold text-coklat-900">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-beton-700">{d}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-beton-50 px-5 py-16">
        <div className="relative isolate mx-auto grid max-w-6xl grid-cols-1 overflow-hidden rounded-3xl bg-zaitun-800 text-beton-100 md:grid-cols-[1fr_1.25fr]">
          <div className="relative min-h-52">
            <Image src="/landing/ajakan.jpg" alt="Petugas memeriksa atap gedung" fill sizes="(min-width: 768px) 32rem, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-zaitun-800 to-transparent md:bg-gradient-to-l md:to-50%" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-8 p-8 sm:p-10">
            <div className="max-w-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-aksen-200">Mulai hari ini</p>
              <h2 className="mt-2 font-judul text-3xl font-semibold sm:text-4xl">Siap memulai inspeksi?</h2>
              <p className="mt-2 text-sm leading-relaxed text-zaitun-100">Daftarkan akun dan langsung masuk. Admin akan menugaskan Anda ke gedung.</p>
              <Link href="/daftar" className={cx(pil, "mt-6 bg-beton-100 text-coklat-900 hover:bg-white")}>Buat akun <ArrowRight className="size-4" /></Link>
            </div>
            <p aria-hidden className="hidden -rotate-6 text-center font-tangan text-xl leading-snug text-beton-200 lg:block">Periksa dini,<br />rawat tepat,<br />hemat biaya</p>
          </div>
        </div>
      </section>

      <footer className="bg-coklat-950 text-beton-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-10 md:flex-row md:justify-between">
          <Logo terang />
          <nav className="flex flex-wrap justify-center gap-6 text-sm">
            {menu.map(([h, t]) => <a key={h} href={h} className="hover:text-white">{t}</a>)}
            <Link href="/masuk" className="hover:text-white">Masuk</Link>
          </nav>
          <p className="font-tangan text-lg text-beton-200">Bersama merawat gedung</p>
        </div>
        <p className="border-t border-white/10 px-5 py-5 text-center text-xs">PRISMA · Platform Rekam Inspeksi dan Manajemen Aset · Politeknik Negeri Semarang</p>
      </footer>
    </div>
  );
}
