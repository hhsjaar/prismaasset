import { Pencil, Settings2 } from "lucide-react";
import { ActionForm, Submit } from "@/components/form";
import { Modal } from "@/components/modal";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { label } from "@/lib/format";
import { ubahInspeksi } from "./actions";

export type DataInspeksi = {
  id: number; kode: string | null; tanggal: string; jenis_inspeksi: string; status: string;
  id_teknisi: string | null; id_periode: number | null; catatan: string | null;
};
type Props = {
  i: DataInspeksi;
  teknisi: { id: string; nama: string; aktif: boolean }[];
  periode: { id: number; nama_periode: string }[];
};

/** Modal ubah inspeksi. `ikon` untuk baris tabel; tanpa itu tampil sebagai tombol berlabel. */
export function UbahInspeksi({ i, teknisi, periode, ikon, children }: Props & { ikon?: boolean; children?: React.ReactNode }) {
  return (
    <Modal
      size="lg"
      variant={ikon ? "ghost" : "outline"}
      btnSize={ikon ? "sm" : undefined}
      label={ikon ? `Ubah inspeksi ${i.kode}` : undefined}
      trigger={ikon ? <Pencil className="size-3.5" /> : <><Settings2 className="size-4" /> Ubah inspeksi</>}
      title={`Ubah inspeksi ${i.kode ?? ""}`}
    >
      <ActionForm action={ubahInspeksi} className="grid gap-4 text-left sm:grid-cols-2">
        <input type="hidden" name="id" value={i.id} />
        <Field label="Tanggal" required><Input type="date" name="tanggal" required defaultValue={i.tanggal} /></Field>
        <Field label="Jenis inspeksi">
          <Select name="jenis_inspeksi" defaultValue={i.jenis_inspeksi}>
            {["berkala", "insidental", "khusus", "pasca_bencana"].map((x) => <option key={x} value={x}>{label(x)}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={i.status}>
            {["draft", "berjalan", "selesai", "diverifikasi"].map((x) => <option key={x} value={x}>{label(x)}</option>)}
          </Select>
        </Field>
        <Field label="Teknisi lapangan">
          <Select name="id_teknisi" defaultValue={i.id_teknisi ?? ""}>
            <option value="">— belum ditetapkan —</option>
            {teknisi.filter((t) => t.aktif || t.id === i.id_teknisi).map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
          </Select>
        </Field>
        <Field label="Periode harga (untuk RAB)" className="sm:col-span-2">
          <Select name="id_periode" defaultValue={i.id_periode ?? ""}>
            <option value="">— belum ditetapkan —</option>
            {periode.map((p) => <option key={p.id} value={p.id}>{p.nama_periode}</option>)}
          </Select>
        </Field>
        <Field label="Catatan" className="sm:col-span-2"><Textarea name="catatan" defaultValue={i.catatan ?? ""} /></Field>
        <div className="sm:col-span-2"><Submit className="w-full">Simpan</Submit></div>
      </ActionForm>
      {children}
    </Modal>
  );
}
