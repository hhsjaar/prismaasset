import Link from "next/link";
import { Building2, ClipboardList, AlertTriangle, Wallet, ArrowRight, Info } from "lucide-react";
import { wajib } from "@/lib/auth";
import { Alert, Badge, Card, CardHeader, Empty, LinkButton, Stat, Table, Td, Th, toneStatus } from "@/components/ui";
import { BarKomponen, BarTingkat } from "@/components/charts/bar-tingkat";
import { label, rupiah, tanggal } from "@/lib/format";
import { ModalInspeksiBaru } from "./inspeksi/form-inspeksi";

export const metadata = { title: "Dasbor" };

const WARNA: Record<string, string> = { R: "#df9d78", S: "#b85e2e", B: "#8f2d1c" };

export default async function Dasbor({ searchParams }: { searchParams: Promise<{ akses?: string }> }) {
  const { supabase, profil } = await wajib();
  const sp = await searchParams;
  const [gedung, inspeksi, temuan, rab, pending] = await Promise.all([
    supabase.from("gedung").select("id", { count: "exact", head: true }),
    supabase.from("inspeksi").select("id,kode,tanggal,status,gedung(nama_gedung)").order("tanggal", { ascending: false }).limit(6),
    supabase.from("v_temuan").select("kode_tingkat,nama_tingkat,kelompok_komponen,status_cakupan"),
    supabase.from("rab").select("total_rab,status"),
    profil.peran === "admin" ? supabase.from("pengguna").select("id", { count: "exact", head: true }).eq("aktif", false) : Promise.resolve({ count: 0 }),
  ]);
  const { count: jumlahInspeksi } = await supabase.from("inspeksi").select("id", { count: "exact", head: true });
  const t = temuan.data ?? [];
  const perTingkat = ["R", "S", "B"].map((k) => ({
    nama: k === "R" ? "Ringan" : k === "S" ? "Sedang" : "Berat",
    jumlah: t.filter((x) => x.kode_tingkat === k).length,
    warna: WARNA[k],
  }));
  const kel = new Map<string, number>();
  t.forEach((x) => kel.set(x.kelompok_komponen, (kel.get(x.kelompok_komponen) ?? 0) + 1));
  const perKomponen = [...kel.entries()].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah);
  const rabFinal = (rab.data ?? []).filter((r) => r.status === "final");
  const totalRab = rabFinal.reduce((s, r) => s + Number(r.total_rab), 0);
  const kajian = t.filter((x) => x.status_cakupan === "kajian_lanjutan").length;

  return (
    <>
      <section className="sidebar relative mb-6 overflow-hidden rounded-3xl px-6 py-7 text-white shadow-xl shadow-zaitun-950/20 sm:px-8 sm:py-9">
        <div aria-hidden className="absolute -right-10 -top-16 size-64 rounded-full border border-white/10" />
        <div aria-hidden className="absolute -right-2 -top-8 size-44 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-aksen-300">{tanggal(new Date().toISOString())}</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Selamat datang, {profil.nama.split(" ")[0] || "Pengguna"}</h1>
            <p className="mt-2 max-w-xl text-sm text-zaitun-200">Ringkasan kondisi gedung, temuan kerusakan, dan rencana biaya perawatan pada lingkup akses Anda.</p>
          </div>
          {profil.peran === "user" && <ModalInspeksiBaru s={supabase} />}
        </div>
      </section>
      {sp.akses === "ditolak" && <div className="mb-5"><Alert tone="merah" title="Akses ditolak">Halaman tersebut tidak tersedia untuk peran Anda.</Alert></div>}
      {!!pending.count && (
        <div className="mb-5">
          <Alert tone="aksen" title={`${pending.count} akun belum aktif`}>
            <Link href="/app/pengguna" className="font-semibold underline">Tinjau di menu Pengguna</Link> untuk mengaktifkan, menetapkan peran, dan penugasan gedung.
          </Alert>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Gedung" value={gedung.count ?? 0} sub={profil.peran === "user" ? "dalam lingkup penugasan" : "terdaftar"} icon={<Building2 className="size-5" />} />
        <Stat label="Inspeksi" value={jumlahInspeksi ?? 0} sub="seluruh periode" icon={<ClipboardList className="size-5" />} />
        <Stat label="Temuan kerusakan" value={t.length} sub={kajian ? `${kajian} perlu kajian lanjutan` : "tercatat"} icon={<AlertTriangle className="size-5" />} tone="aksen" />
        <Stat label="RAB final" value={rupiah(totalRab)} sub={`${rabFinal.length} dokumen`} icon={<Wallet className="size-5" />} tone="hijau" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Temuan per tingkat kerusakan" desc="Berdasarkan persentase kerusakan fisik (Pers. 4.1)" />
          <div className="p-4">{t.length ? <BarTingkat data={perTingkat} /> : <Empty title="Belum ada temuan" />}</div>
        </Card>
        <Card>
          <CardHeader title="Temuan per kelompok komponen" desc="PP 16/2021 Pasal 208 ayat (3)" />
          <div className="p-4">{perKomponen.length ? <BarKomponen data={perKomponen} /> : <Empty title="Belum ada temuan" />}</div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Inspeksi terbaru" action={<LinkButton href="/app/inspeksi" variant="ghost" size="sm">Semua <ArrowRight className="size-4" /></LinkButton>} />
        {inspeksi.data?.length ? (
          <Table>
            <thead><tr><Th>Kode</Th><Th>Gedung</Th><Th>Tanggal</Th><Th>Status</Th></tr></thead>
            <tbody>
              {inspeksi.data.map((i) => (
                <tr key={i.id} className="hover:bg-beton-50">
                  <Td><Link href={`/app/inspeksi/${i.id}`} className="font-semibold text-zaitun-700 hover:underline">{i.kode}</Link></Td>
                  <Td>{(i.gedung as unknown as { nama_gedung: string } | null)?.nama_gedung}</Td>
                  <Td>{tanggal(i.tanggal)}</Td>
                  <Td><Badge tone={toneStatus(i.status)}>{label(i.status)}</Badge></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Empty icon={<ClipboardList />} title="Belum ada inspeksi" desc={profil.peran === "teknisi" ? "Inspeksi yang dibuat Operator akan tampil di sini." : profil.peran === "admin" ? "Inspeksi dibuat oleh Operator pada gedung yang ditugaskan." : "Mulai inspeksi pertama pada gedung yang ditugaskan."} />
        )}
      </Card>
      <p className="mt-6 flex items-start gap-2 text-xs text-beton-500">
        <Info className="mt-0.5 size-3.5 shrink-0" /> Data acuan bertanda &quot;usulan&quot; disusun sebagai referensi pelengkap dan perlu divalidasi pakar sebelum menjadi rekomendasi final.
      </p>
    </>
  );
}
