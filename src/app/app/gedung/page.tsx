import { Modal } from "@/components/modal";
import Link from "next/link";
import { Building2, Layers, Plus } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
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
        desc={admin ? "Data induk gedung, area, ruang, dan penugasan pengguna." : profil.peran === "teknisi" ? "Seluruh gedung beserta area dan ruangnya." : "Gedung yang ditugaskan kepada Anda."}
        action={admin && (
          <Modal size="lg" variant="aksen" trigger={<><Plus className="size-4" /> Tambah gedung</>} title="Gedung baru">
            <ActionForm action={tambahGedung}>
              <FieldsGedung />
              <div className="mt-5"><Submit variant="aksen" className="w-full">Simpan gedung</Submit></div>
            </ActionForm>
          </Modal>
        )}
      />
      {data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((g) => (
            <Link key={g.id} href={`/app/gedung/${g.id}`} className="group">
              <Card className="h-full p-5 transition duration-200 group-hover:-translate-y-1 group-hover:border-zaitun-300 group-hover:shadow-xl">
                <div className="flex items-start justify-between gap-3">
                  <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-zaitun-500 to-zaitun-800 text-white shadow-md"><Building2 className="size-5" /></div>
                  <div className="flex gap-1.5">
                    {!g.aktif && <Badge tone="merah">Nonaktif</Badge>}
                    <Badge tone="biru">{g.kode_gedung}</Badge>
                  </div>
                </div>
                <h3 className="mt-4 font-semibold text-beton-900 group-hover:text-zaitun-800">{g.nama_gedung}</h3>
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
        <Card><Empty icon={<Building2 />} title="Belum ada gedung" desc={admin ? "Tambahkan gedung pertama." : profil.peran === "teknisi" ? "Gedung yang didaftarkan Admin akan tampil di sini." : "Anda belum memiliki penugasan gedung aktif. Hubungi Admin."} /></Card>
      )}
    </>
  );
}
