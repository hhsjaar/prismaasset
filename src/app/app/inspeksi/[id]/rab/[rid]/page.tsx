import { Modal } from "@/components/modal";
import { notFound } from "next/navigation";
import { Lock, Printer, RefreshCw, Send, Trash2 } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ambilRAB } from "@/lib/rab-data";
import { ActionForm, Submit } from "@/components/form";
import { RabRingkasan, RabTabel } from "@/components/rab-tabel";
import { Alert, Badge, Card, CardHeader, Dl, Field, Input, LinkButton, toneStatus } from "@/components/ui";
import { label, tanggal, waktu } from "@/lib/format";
import { hapusRAB, susunRAB, ubahStatusRAB } from "../actions";

export default async function DetailRAB({ params }: { params: Promise<{ id: string; rid: string }> }) {
  const { id, rid } = await params;
  const { supabase, profil } = await wajib();
  const lihatSaja = profil.peran === "teknisi";
  const d = await ambilRAB(supabase, Number(rid));
  if (!d || String(d.rab.id_inspeksi) !== id) notFound();
  const { rab, items } = d;
  const boleh = profil.peran === "admin" || profil.boleh_sahkan_rab;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold text-zaitun-900">{rab.nomor_rab}</h2>
          <Badge tone={toneStatus(rab.status)}>{label(rab.status)}</Badge>
          {rab.item_belum_lengkap > 0 && <Badge tone="merah">{rab.item_belum_lengkap} item belum lengkap</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/cetak/rab/${rab.id}`} target="_blank" variant="outline"><Printer className="size-4" /> Cetak</LinkButton>
          <LinkButton href={`/api/ekspor/rab/${rab.id}`} variant="outline">CSV</LinkButton>
          {rab.status === "draft" && !lihatSaja && (
            <ActionForm action={ubahStatusRAB} hideMessage>
              <input type="hidden" name="id" value={rab.id} /><input type="hidden" name="id_inspeksi" value={id} /><input type="hidden" name="status" value="perlu_validasi" />
              <Submit variant="outline"><Send className="size-4" /> Ajukan validasi</Submit>
            </ActionForm>
          )}
          {rab.status !== "final" && boleh && !lihatSaja && (
            <ActionForm action={ubahStatusRAB}>
              <input type="hidden" name="id" value={rab.id} /><input type="hidden" name="id_inspeksi" value={id} /><input type="hidden" name="status" value="final" />
              <Submit variant="aksen" confirm="Finalkan RAB? Snapshot tidak dapat diubah lagi."><Lock className="size-4" /> Finalkan</Submit>
            </ActionForm>
          )}
          {rab.status === "final" && !lihatSaja && (
            <Modal size="sm" trigger={<><RefreshCw className="size-4" /> Buat revisi</>} title="Revisi RAB" desc="Membuat versi baru dari data QTO & harga terkini.">
              <ActionForm action={susunRAB} className="space-y-3">
                <input type="hidden" name="id_inspeksi" value={id} /><input type="hidden" name="revisi_dari_id" value={rab.id} />
                <Field label="Alasan revisi" required><Input name="catatan_revisi" required /></Field>
                <Submit className="w-full">Buat revisi</Submit>
              </ActionForm>
            </Modal>
          )}
          {rab.status !== "final" && !lihatSaja && (
            <ActionForm action={hapusRAB} hideMessage>
              <input type="hidden" name="id" value={rab.id} /><input type="hidden" name="id_inspeksi" value={id} />
              <Submit variant="ghost" className="text-red-600" confirm="Hapus versi RAB ini?"><Trash2 className="size-4" /></Submit>
            </ActionForm>
          )}
        </div>
      </div>
      {rab.status !== "final" && !boleh && !lihatSaja && <Alert tone="biru">Finalisasi RAB hanya dapat dilakukan oleh User yang diberi kewenangan pengesahan oleh pengelola.</Alert>}
      {rab.item_belum_lengkap > 0 && <Alert tone="merah" title="RAB belum dapat difinalkan">Lengkapi volume atau harga dasar (melalui survei harga) untuk item bertanda “belum lengkap”, lalu susun ulang RAB.</Alert>}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card className="min-w-0 overflow-hidden"><RabTabel items={items} /></Card>
        <div className="space-y-6">
          <Card><CardHeader title="Rekapitulasi" /><div className="p-4"><RabRingkasan rab={rab} batas={d.batas} /></div></Card>
          <Card>
            <CardHeader title="Keterangan" />
            <div className="p-5">
              <Dl cols={1} items={[
                ["Gedung", rab.nama_gedung], ["Inspeksi", `${rab.kode_inspeksi} · ${tanggal(rab.tanggal_inspeksi)}`], ["Periode harga", rab.nama_periode],
                ["Urutan prioritas", rab.id_sesi ? "Mengikuti sintesis AHP" : "Tanpa sesi AHP"], ["Dibuat", waktu(rab.dibuat)],
                ["Disahkan", rab.tanggal_final ? `${d.pengesah?.nama ?? "—"} · ${waktu(rab.tanggal_final)}` : "—"], ["Catatan", rab.catatan_revisi],
              ]} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
