import { Dasar } from "@/components/dasar";
import { Hapus } from "@/components/crud";
import { Modal } from "@/components/modal";
import Link from "next/link";
import { Calculator, FileSpreadsheet } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Card, CardHeader, Empty, Field, Select, Table, Td, Th, toneStatus } from "@/components/ui";
import { angka, label, persen, rupiah, waktu } from "@/lib/format";
import { susunQTO } from "../../actions";
import { susunRAB } from "./actions";

export default async function DaftarRAB({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profil } = await wajib();
  const lihatSaja = profil.peran === "teknisi";
  const [{ data: rab }, { data: qto }, { data: temuan }, { data: sesi }] = await Promise.all([
    supabase.from("rab").select("*, pembuat:pengguna!rab_id_pembuat_fkey(nama)").eq("id_inspeksi", id).order("versi", { ascending: false }),
    supabase.from("v_qto_item").select("id,id_temuan,id_rencana,kode_item,uraian,satuan,volume").eq("id_inspeksi", id).order("id"),
    supabase.from("v_temuan").select("id,kode,nama_jenis,nama_komponen,status_cakupan").eq("id_inspeksi", id).order("id"),
    supabase.from("ahp_sesi").select("id,status,versi_sesi").eq("id_inspeksi", id).in("status", ["final", "dihitung"]).order("versi_sesi", { ascending: false }).limit(1),
  ]);
  const dalam = (temuan ?? []).filter((t) => t.status_cakupan === "dalam_cakupan");
  const { data: rp } = dalam.length
    ? await supabase.from("rencana_penanganan").select("id,id_temuan,kode_metode,versi").in("id_temuan", dalam.map((t) => t.id)).order("versi", { ascending: false })
    : { data: [] as { id: number; id_temuan: number; kode_metode: string | null; versi: number }[] };
  // sama seperti penyusunan RAB: hanya QTO dari versi rencana terbaru tiap temuan
  const daftar = (temuan ?? []).map((t) => {
    const rencana = rp?.find((r) => r.id_temuan === t.id);
    return { t, rencana, baris: (qto ?? []).filter((q) => q.id_rencana === rencana?.id) };
  });
  const barisQto = daftar.reduce((n, d) => n + d.baris.length, 0);
  const tanpaQto = daftar.filter((d) => d.t.status_cakupan === "dalam_cakupan" && !d.baris.length).length;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Quantity take-off (QTO)" desc="Volume pekerjaan tiap temuan, dari versi rencana penanganan terbaru. Q = dimensi rusak × faktor." />
        {daftar.length ? (
          <div className="divide-y divide-beton-100">
            {daftar.map(({ t, rencana, baris }) => (
              <div key={t.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm">
                    <Link href={`/app/inspeksi/${id}/temuan/${t.id}`} className="font-semibold text-zaitun-700 hover:underline">{t.kode}</Link> {t.nama_jenis} · {t.nama_komponen}
                  </p>
                  {t.status_cakupan !== "dalam_cakupan" ? (
                    <Badge tone="aksen">{label(t.status_cakupan)} · tidak dihitung</Badge>
                  ) : !rencana ? (
                    <Link href={`/app/inspeksi/${id}/temuan/${t.id}`} className="text-sm font-semibold text-aksen-700 hover:underline">{lihatSaja ? "Belum ada rencana penanganan" : "Belum ada rencana penanganan · pilih metode →"}</Link>
                  ) : !baris.length ? (
                    lihatSaja ? <Badge>QTO belum disusun</Badge> : <ActionForm action={susunQTO}>
                      <input type="hidden" name="id_rencana" value={rencana.id} /><input type="hidden" name="id_inspeksi" value={id} />
                      <Submit size="sm" variant="aksen"><Calculator className="size-4" /> Susun QTO</Submit>
                    </ActionForm>
                  ) : (
                    <Badge tone="biru">{rencana.kode_metode}</Badge>
                  )}
                </div>
                {baris.length > 0 && (
                  <ul className="mt-2 space-y-1 text-sm text-beton-700">
                    {baris.map((q) => (
                      <li key={q.id} className="flex justify-between gap-4">
                        <span className="min-w-0"><span className="text-xs text-beton-500">{q.kode_item}</span> {q.uraian}</span>
                        <b className="tabular shrink-0">{angka(q.volume, 4)} {q.satuan}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ) : <Empty title="Belum ada temuan" desc="Catat temuan dahulu pada tab Temuan & rencana." />}
      </Card>

      <Card>
        <CardHeader
          title="Versi RAB"
          desc="RAB final bersifat snapshot dan tidak dapat diubah; revisi disimpan sebagai versi baru."
          action={!lihatSaja && (
            <Modal variant="aksen" trigger={<><Calculator className="size-4" /> Susun RAB</>} title="Susun RAB baru">
              <div className="space-y-3 text-sm">
                <ul className="space-y-1 text-beton-700">
                  <li>• Temuan dalam cakupan: <b>{dalam.length}</b></li>
                  <li>• Baris QTO: <b>{barisQto}</b>{tanpaQto > 0 && <span className="text-aksen-700"> ({tanpaQto} temuan belum ber-QTO)</span>}</li>
                  <li>• Urutan prioritas: {sesi?.[0] ? <b>Sesi AHP v{sesi[0].versi_sesi} ({label(sesi[0].status)})</b> : <span className="text-beton-500">belum ada sesi AHP — urut kode temuan</span>}</li>
                </ul>
                {tanpaQto > 0 && <Alert tone="aksen">Temuan tanpa QTO tidak akan masuk RAB.</Alert>}
                <ActionForm action={susunRAB} className="space-y-3">
                  <input type="hidden" name="id_inspeksi" value={id} />
                  <Field label="Catatan versi"><Select name="catatan_revisi"><option value="">— tanpa catatan —</option><option>Penyusunan awal</option><option>Revisi volume</option><option>Revisi metode</option><option>Pembaruan harga</option></Select></Field>
                  <Submit variant="aksen" className="w-full"><Calculator className="size-4" /> Susun RAB</Submit>
                </ActionForm>
                <Dasar k="rab" />
                <p className="text-xs text-beton-500">Item dengan harga dasar belum tersedia ditandai “belum lengkap” tanpa harga fiktif.</p>
              </div>
            </Modal>
          )}
        />
        {rab?.length ? (
          <Table>
            <thead><tr><Th>Nomor</Th><Th>Status</Th><Th className="text-right">Total</Th><Th className="text-right">Rasio HSBGN</Th><Th className="text-right">Belum lengkap</Th><Th>Dibuat</Th><Th /></tr></thead>
            <tbody>
              {rab.map((r) => (
                <tr key={r.id} className="hover:bg-beton-50">
                  <Td><Link href={`/app/inspeksi/${id}/rab/${r.id}`} className="font-semibold text-zaitun-700 hover:underline">{r.nomor_rab}</Link></Td>
                  <Td><Badge tone={toneStatus(r.status)}>{label(r.status)}</Badge></Td>
                  <Td className="tabular text-right font-semibold">{rupiah(r.total_rab)}</Td>
                  <Td className="tabular text-right">{persen(r.rasio_biaya, 3)}</Td>
                  <Td className="tabular text-right">{r.item_belum_lengkap > 0 ? <Badge tone="merah">{r.item_belum_lengkap}</Badge> : "0"}</Td>
                  <Td className="text-xs">{waktu(r.dibuat)}<br />{(r.pembuat as unknown as { nama: string } | null)?.nama}</Td>
                  <Td className="text-right">{r.status !== "final" && !lihatSaja && <Hapus e="rab" row={r} tanya={`Hapus ${r.nomor_rab}?`} />}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <Empty icon={<FileSpreadsheet />} title="Belum ada RAB" desc="Susun RAB dari QTO seluruh temuan dalam cakupan." />}
      </Card>
    </div>
  );
}
