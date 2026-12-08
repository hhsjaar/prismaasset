import Link from "next/link";
import { Printer } from "lucide-react";
import { wajib } from "@/lib/auth";
import { Badge, Card, CardHeader, Empty, Table, Td, Th, PageHeader, toneStatus } from "@/components/ui";
import { label, persen, rupiah, tanggal } from "@/lib/format";

export const metadata = { title: "Laporan" };

export default async function Laporan() {
  const { supabase } = await wajib(["admin", "user"]);
  const [{ data: gedung }, { data: temuan }, { data: rab }, { data: insp }] = await Promise.all([
    supabase.from("gedung").select("id,kode_gedung,nama_gedung,luas_lantai_m2").order("nama_gedung"),
    supabase.from("v_temuan").select("id_gedung,kode_tingkat,status_cakupan"),
    supabase.from("v_rekap_rab_riwayat").select("*").order("dibuat", { ascending: false }),
    supabase.from("inspeksi").select("id,id_gedung,tanggal").order("tanggal", { ascending: false }),
  ]);
  return (
    <>
      <PageHeader title="Laporan" desc="Rekap kondisi & biaya per gedung serta riwayat RAB. Laporan inspeksi dan RAB dapat dicetak atau disimpan sebagai PDF." />
      <Card>
        <CardHeader title="Rekap per gedung" />
        {gedung?.length ? (
          <Table>
            <thead><tr><Th>Gedung</Th><Th className="text-right">Inspeksi</Th><Th>Terakhir</Th><Th className="text-right">Ringan</Th><Th className="text-right">Sedang</Th><Th className="text-right">Berat</Th><Th className="text-right">Kajian</Th><Th className="text-right">RAB final terakhir</Th></tr></thead>
            <tbody>
              {gedung.map((g) => {
                const t = (temuan ?? []).filter((x) => x.id_gedung === g.id);
                const i = (insp ?? []).filter((x) => x.id_gedung === g.id);
                const r = (rab ?? []).find((x) => x.id_gedung === g.id && x.status === "final");
                return (
                  <tr key={g.id}>
                    <Td><Link href={`/app/gedung/${g.id}`} className="font-semibold text-zaitun-700 hover:underline">{g.nama_gedung}</Link><span className="block text-xs text-beton-500">{g.kode_gedung}</span></Td>
                    <Td className="tabular text-right">{i.length}</Td>
                    <Td>{tanggal(i[0]?.tanggal)}</Td>
                    {["R", "S", "B"].map((k) => <Td key={k} className="tabular text-right">{t.filter((x) => x.kode_tingkat === k).length}</Td>)}
                    <Td className="tabular text-right">{t.filter((x) => x.status_cakupan === "kajian_lanjutan").length}</Td>
                    <Td className="tabular text-right">{r ? <>{rupiah(r.total_rab)}<span className="block text-xs text-beton-500">{persen(r.rasio_biaya, 3)} HSBGN</span></> : "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : <Empty title="Belum ada gedung" />}
      </Card>
      <Card className="mt-6">
        <CardHeader title="Riwayat RAB" />
        {rab?.length ? (
          <Table>
            <thead><tr><Th>Nomor</Th><Th>Gedung</Th><Th>Inspeksi</Th><Th>Status</Th><Th className="text-right">Total</Th><Th className="text-right">Item</Th><Th /></tr></thead>
            <tbody>
              {rab.map((r) => (
                <tr key={r.id}>
                  <Td><Link href={`/app/inspeksi/${r.id_inspeksi}/rab/${r.id}`} className="font-semibold text-zaitun-700 hover:underline">{r.nomor_rab}</Link></Td>
                  <Td>{r.nama_gedung}</Td>
                  <Td className="text-xs">{r.kode_inspeksi} · {tanggal(r.tanggal_inspeksi)}</Td>
                  <Td><Badge tone={toneStatus(r.status)}>{label(r.status)}</Badge></Td>
                  <Td className="tabular text-right font-semibold">{rupiah(r.total_rab)}</Td>
                  <Td className="tabular text-right">{r.jumlah_item}</Td>
                  <Td><Link href={`/cetak/rab/${r.id}`} target="_blank" className="inline-flex items-center gap-1 text-sm text-zaitun-700 hover:underline"><Printer className="size-4" /> Cetak</Link></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <Empty title="Belum ada RAB" />}
      </Card>
    </>
  );
}
