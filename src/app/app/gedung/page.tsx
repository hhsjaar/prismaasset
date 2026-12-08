import Link from "next/link";
import { Building2, Layers, Plus } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Empty, PageHeader } from "@/components/ui";
import { angka, label } from "@/lib/format";
import { tambahGedung } from "./actions";
import { FieldsGedung } from "./form-gedung";

export const metadata = { title: "Gedung" };

export default async function GedungPage() {
  const { supabase, profil } = await wajib();
  const { data } = await supabase.from("gedung").select("*, inspeksi(count), area_bangunan(count)").order("nama_gedung");
  const admin = profil.peran === "admin";
  return (
    <>
      <PageHeader
        title="Gedung"
        desc={admin ? "Data induk gedung, area, ruang, dan penugasan pengguna." : "Gedung yang ditugaskan kepada Anda."}
      />
      {admin && (
        <details className="group mb-6">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg bg-biru-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-biru-700">
            <Plus className="size-4" /> Tambah gedung
          </summary>
          <Card className="mt-3">
            <CardHeader title="Gedung baru" />
            <ActionForm action={tambahGedung} className="p-5">
              <FieldsGedung />
              <div className="mt-5"><Submit>Simpan gedung</Submit></div>
            </ActionForm>
          </Card>
        </details>
      )}
      {data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((g) => (
            <Link key={g.id} href={`/app/gedung/${g.id}`} className="group">
              <Card className="h-full p-5 transition group-hover:border-biru-300 group-hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="grid size-11 place-items-center rounded-lg bg-biru-50 text-biru-700"><Building2 className="size-5" /></div>
                  <div className="flex gap-1.5">
                    {!g.aktif && <Badge tone="merah">Nonaktif</Badge>}
                    <Badge tone="biru">{g.kode_gedung}</Badge>
                  </div>
                </div>
                <h3 className="mt-4 font-semibold text-beton-900 group-hover:text-biru-800">{g.nama_gedung}</h3>
                <p className="mt-1 line-clamp-1 text-sm text-beton-500">{g.alamat || "—"}</p>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-beton-600">
                  <span className="flex items-center gap-1"><Layers className="size-3.5" /> {g.jumlah_lantai} lantai</span>
                  <span>{angka(g.luas_lantai_m2)} m²</span>
                  <span>{label(g.jenis_hunian)}</span>
                  <span>{(g.inspeksi as { count: number }[])[0]?.count ?? 0} inspeksi</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card><Empty icon={<Building2 />} title="Belum ada gedung" desc={admin ? "Tambahkan gedung pertama." : "Anda belum memiliki penugasan gedung aktif. Hubungi Admin."} /></Card>
      )}
    </>
  );
}
