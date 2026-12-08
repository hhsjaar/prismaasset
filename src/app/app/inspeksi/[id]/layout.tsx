import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { wajib } from "@/lib/auth";
import { Badge, LinkButton, PageHeader, toneStatus } from "@/components/ui";
import { label, tanggal } from "@/lib/format";
import { InspeksiTabs } from "./tabs";

export default async function LayoutInspeksi({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profil } = await wajib();
  const { data: i } = await supabase
    .from("inspeksi")
    .select("id,kode,tanggal,status,jenis_inspeksi,gedung(id,kode_gedung,nama_gedung),teknisi:pengguna!inspeksi_id_teknisi_fkey(nama),periode_harga(nama_periode)")
    .eq("id", id)
    .maybeSingle();
  if (!i) notFound();
  const g = i.gedung as unknown as { id: number; kode_gedung: string; nama_gedung: string };
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/app/inspeksi", label: "Inspeksi" }, { href: `/app/gedung/${g.id}`, label: g.nama_gedung }, { label: i.kode ?? "" }]}
        title={<span className="flex flex-wrap items-center gap-3">{i.kode} <Badge tone={toneStatus(i.status)}>{label(i.status)}</Badge></span>}
        desc={`${g.nama_gedung} · ${tanggal(i.tanggal)} · ${label(i.jenis_inspeksi)} · Teknisi: ${(i.teknisi as unknown as { nama: string } | null)?.nama ?? "—"} · Harga: ${(i.periode_harga as unknown as { nama_periode: string } | null)?.nama_periode ?? "—"}`}
        action={<LinkButton href={`/cetak/inspeksi/${i.id}`} target="_blank" variant="outline"><Printer className="size-4" /> Laporan inspeksi</LinkButton>}
      />
      <InspeksiTabs id={i.id} teknisi={profil.peran === "teknisi"} />
      {children}
    </>
  );
}
