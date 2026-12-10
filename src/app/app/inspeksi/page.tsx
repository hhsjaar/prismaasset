import { UbahInspeksi } from "./ubah-inspeksi";
import { Hapus } from "@/components/crud";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { wajib } from "@/lib/auth";
import { Badge, Card, Empty, PageHeader, Select, Table, Td, Th, btn, toneStatus } from "@/components/ui";
import { label, tanggal } from "@/lib/format";
import { ModalInspeksiBaru } from "./form-inspeksi";

export const metadata = { title: "Inspeksi" };

export default async function InspeksiList({ searchParams }: { searchParams: Promise<{ gedung?: string; status?: string }> }) {
  const sp = await searchParams;
  const { supabase, profil } = await wajib();
  let q = supabase.from("inspeksi").select("id,kode,tanggal,status,jenis_inspeksi,id_gedung,id_teknisi,id_periode,catatan,gedung(kode_gedung,nama_gedung),teknisi:pengguna!inspeksi_id_teknisi_fkey(nama)").order("tanggal", { ascending: false }).order("id", { ascending: false });
  if (sp.gedung) q = q.eq("id_gedung", Number(sp.gedung));
  if (sp.status) q = q.eq("status", sp.status);
  const [{ data }, { data: gedung }, { data: temuan }, { data: teknisi }, { data: periode }] = await Promise.all([
    q,
    supabase.from("gedung").select("id,nama_gedung").order("nama_gedung"),
    supabase.from("v_temuan").select("id_inspeksi"),
    supabase.from("pengguna").select("id,nama,aktif").eq("peran", "teknisi").order("nama"),
    supabase.from("periode_harga").select("id,nama_periode").order("berlaku_mulai", { ascending: false }),
  ]);
  const jml = new Map<number, number>();
  (temuan ?? []).forEach((t) => jml.set(t.id_inspeksi, (jml.get(t.id_inspeksi) ?? 0) + 1));
  return (
    <>
      <PageHeader
        title="Inspeksi"
        desc={profil.peran === "teknisi" ? "Seluruh inspeksi. Anda dapat mengubah data temuan." : "Kegiatan pemeriksaan kondisi komponen arsitektural per gedung."}
        action={profil.peran === "user" && <ModalInspeksiBaru s={supabase} />}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <Select name="gedung" defaultValue={sp.gedung ?? ""} className="w-auto min-w-48">
          <option value="">Semua gedung</option>
          {gedung?.map((g) => <option key={g.id} value={g.id}>{g.nama_gedung}</option>)}
        </Select>
        <Select name="status" defaultValue={sp.status ?? ""} className="w-auto">
          <option value="">Semua status</option>
          {["draft", "berjalan", "selesai", "diverifikasi"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </Select>
        <button className={btn("outline")}>Saring</button>
      </form>
      <Card>
        {data?.length ? (
          <Table>
            <thead><tr><Th>Kode</Th><Th>Gedung</Th><Th>Tanggal</Th><Th>Jenis</Th><Th>Teknisi</Th><Th className="text-right">Temuan</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {data.map((i) => {
                const g = i.gedung as unknown as { kode_gedung: string; nama_gedung: string };
                return (
                  <tr key={i.id} className="hover:bg-beton-50">
                    <Td><Link href={`/app/inspeksi/${i.id}`} className="font-semibold text-zaitun-700 hover:underline">{i.kode}</Link></Td>
                    <Td><span className="font-medium">{g?.nama_gedung}</span> <span className="text-xs text-beton-500">{g?.kode_gedung}</span></Td>
                    <Td>{tanggal(i.tanggal)}</Td>
                    <Td>{label(i.jenis_inspeksi)}</Td>
                    <Td>{(i.teknisi as unknown as { nama: string } | null)?.nama ?? "—"}</Td>
                    <Td className="tabular text-right">{jml.get(i.id) ?? 0}</Td>
                    <Td><Badge tone={toneStatus(i.status)}>{label(i.status)}</Badge></Td>
                    <Td className="text-right">
                      {profil.peran !== "teknisi" && <UbahInspeksi ikon i={i} teknisi={teknisi ?? []} periode={periode ?? []} />}
                      {(profil.peran === "admin" || (profil.peran === "user" && i.status === "draft")) && <Hapus e="inspeksi" row={i} tanya={`Hapus inspeksi ${i.kode} beserta seluruh hasil dan temuannya?`} />}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : <Empty icon={<ClipboardList />} title="Belum ada inspeksi" />}
      </Card>
    </>
  );
}
