import type { SupabaseClient } from "@supabase/supabase-js";
import { Plus } from "lucide-react";
import { ActionForm, Submit } from "@/components/form";
import { Modal } from "@/components/modal";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui";
import { buatInspeksi } from "./actions";

export async function FormInspeksi({ s, gedungAwal }: { s: SupabaseClient; gedungAwal?: string }) {
  const [{ data: gedung }, { data: teknisi }, { data: periode }] = await Promise.all([
    s.from("gedung").select("id,kode_gedung,nama_gedung").eq("aktif", true).order("nama_gedung"),
    s.from("pengguna").select("id,nama").eq("peran", "teknisi").eq("aktif", true).order("nama"),
    s.from("periode_harga").select("id,nama_periode,status").order("berlaku_mulai", { ascending: false }),
  ]);
  return (
    <ActionForm action={buatInspeksi} className="grid gap-4 sm:grid-cols-2">
      {!gedung?.length && <div className="sm:col-span-2"><Alert tone="aksen">Anda belum memiliki penugasan gedung aktif.</Alert></div>}
      <Field label="Gedung" required className="sm:col-span-2">
        <Select name="id_gedung" required defaultValue={gedungAwal}>
          {gedung?.map((g) => <option key={g.id} value={g.id}>{g.kode_gedung} · {g.nama_gedung}</option>)}
        </Select>
      </Field>
      <Field label="Tanggal" required><Input type="date" name="tanggal" required defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
      <Field label="Jenis inspeksi">
        <Select name="jenis_inspeksi" defaultValue="berkala">
          <option value="berkala">Berkala</option><option value="insidental">Insidental</option><option value="khusus">Khusus</option><option value="pasca_bencana">Pasca bencana</option>
        </Select>
      </Field>
      <Field label="Teknisi lapangan">
        <Select name="id_teknisi" defaultValue=""><option value="">— belum ditetapkan —</option>{teknisi?.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}</Select>
      </Field>
      <Field label="Periode harga (untuk RAB)">
        <Select name="id_periode" defaultValue={periode?.find((p) => p.status === "aktif")?.id}>
          {periode?.map((p) => <option key={p.id} value={p.id}>{p.nama_periode}</option>)}
        </Select>
      </Field>
      <Field label="Catatan" className="sm:col-span-2"><Textarea name="catatan" /></Field>
      <div className="sm:col-span-2"><Submit variant="aksen" className="w-full">Buat inspeksi</Submit></div>
    </ActionForm>
  );
}

export function ModalInspeksiBaru({ s, className }: { s: SupabaseClient; className?: string }) {
  return (
    <Modal variant="aksen" size="lg" className={className} trigger={<><Plus className="size-4" /> Inspeksi baru</>} title="Inspeksi baru" desc="Kode dibuat otomatis. Teknisi harus memiliki penugasan aktif pada gedung yang sama.">
      <FormInspeksi s={s} />
    </Modal>
  );
}
