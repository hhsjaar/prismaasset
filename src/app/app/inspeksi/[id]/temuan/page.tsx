import { Hapus } from "@/components/crud";
import { Modal } from "@/components/modal";
import Link from "next/link";
import { AlertTriangle, Camera, Plus } from "lucide-react";
import { wajib } from "@/lib/auth";
import { Badge, Card, CardHeader, Empty, Table, Td, Th, toneStatus, toneTingkat } from "@/components/ui";
import { label, persen } from "@/lib/format";
import { FormTemuan } from "./form-temuan";

export default async function DaftarTemuan({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hasil?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profil } = await wajib();
  const kelola = profil.peran !== "teknisi";
  const [temuan, hasil, jenis, tingkat, komponen, rencana] = await Promise.all([
    supabase.from("v_temuan").select("*").eq("id_inspeksi", id).order("id"),
    supabase.from("v_hasil_pemeriksaan").select("id,id_komponen,kode_area,nama_area,kode_ruang,nama_ruang,nama_komponen").eq("id_inspeksi", id).eq("status_pemeriksaan", "rusak"),
    supabase.from("jenis_kerusakan").select("id,id_komponen,kode,nama_jenis,dasar_ukur,potensi_struktural,indikator_visual,dugaan_penyebab").order("kode"),
    supabase.from("tingkat_kerusakan").select("id,kode,nama,batas_bawah,batas_atas").order("urutan"),
    supabase.from("komponen").select("id,satuan_ukur,dasar_ukur"),
    supabase.from("rencana_penanganan").select("id_temuan,versi,status_validasi,kode_metode").order("versi", { ascending: false }),
  ]);
  const rp = new Map<number, { versi: number; status_validasi: string; kode_metode: string | null }>();
  (rencana.data ?? []).forEach((r) => { if (!rp.has(r.id_temuan)) rp.set(r.id_temuan, r); });
  const t = temuan.data ?? [];
  return (
      <Card>
        <CardHeader
          title="Daftar temuan kerusakan"
          desc="Satu hasil pemeriksaan rusak dapat memiliki lebih dari satu temuan."
          action={kelola && (
            <Modal key={sp.hasil ?? ""} defaultOpen={!!sp.hasil} variant="aksen" trigger={<><Plus className="size-4" /> Catat temuan</>} title="Catat temuan baru">
              <FormTemuan
                idInspeksi={Number(id)}
                hasilAwal={sp.hasil ? Number(sp.hasil) : undefined}
                hasil={(hasil.data ?? []).map((h) => ({ id: h.id, id_komponen: h.id_komponen, label: `${h.kode_area}${h.kode_ruang ? `/${h.kode_ruang}` : ""} · ${h.nama_komponen}` }))}
                jenis={jenis.data ?? []}
                tingkat={(tingkat.data ?? []) as never}
                komponen={komponen.data ?? []}
              />
            </Modal>
          )}
        />
        {t.length ? (
          <Table>
            <thead><tr><Th>Kode</Th><Th>Lokasi · komponen</Th><Th>Jenis</Th><Th>Tingkat</Th><Th className="text-right">% rusak</Th><Th>Cakupan</Th><Th>Rencana</Th><Th /></tr></thead>
            <tbody>
              {t.map((x) => {
                const r = rp.get(x.id);
                return (
                  <tr key={x.id} className="hover:bg-beton-50">
                    <Td><Link href={`/app/inspeksi/${id}/temuan/${x.id}`} className="font-semibold text-zaitun-700 hover:underline">{x.kode}</Link></Td>
                    <Td><p className="font-medium">{x.nama_komponen}</p><p className="text-xs text-beton-500">{x.kode_area}{x.nama_ruang ? ` / ${x.nama_ruang}` : ""}</p></Td>
                    <Td>
                      <span className="flex items-center gap-1">{x.nama_jenis}{x.indikasi_struktural && <AlertTriangle className="size-3.5 text-aksen-600" />}</span>
                      {x.jumlah_foto > 0 && <span className="mt-0.5 flex items-center gap-1 text-xs text-beton-500"><Camera className="size-3" /> {x.jumlah_foto}</span>}
                    </Td>
                    <Td><Badge tone={toneTingkat(x.kode_tingkat)}>{x.nama_tingkat}</Badge></Td>
                    <Td className="tabular text-right">{persen(x.persentase_kerusakan)}</Td>
                    <Td><Badge tone={toneStatus(x.status_cakupan)}>{label(x.status_cakupan)}</Badge></Td>
                    <Td>{r ? <Badge tone={toneStatus(r.status_validasi)}>{r.kode_metode} v{r.versi}</Badge> : <span className="text-xs text-beton-400">belum</span>}</Td>
                    <Td className="text-right">{kelola && <Hapus e="temuan" row={x} tanya={`Hapus temuan ${x.kode} beserta pengukuran, foto, dan rencananya?`} />}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : <Empty icon={<AlertTriangle />} title="Belum ada temuan" desc="Catat temuan untuk setiap komponen berstatus rusak." />}
      </Card>
  );
}
