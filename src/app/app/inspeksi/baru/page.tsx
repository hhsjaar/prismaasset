import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { buatInspeksi } from "../actions";

export const metadata = { title: "Inspeksi baru" };

export default async function Baru({ searchParams }: { searchParams: Promise<{ gedung?: string }> }) {
  const { supabase } = await wajib(["admin", "user"]);
  const sp = await searchParams;
  const [{ data: gedung }, { data: teknisi }, { data: periode }] = await Promise.all([
    supabase.from("gedung").select("id,kode_gedung,nama_gedung").eq("aktif", true).order("nama_gedung"),
    supabase.from("pengguna").select("id,nama").eq("peran", "teknisi").eq("aktif", true).order("nama"),
    supabase.from("periode_harga").select("id,nama_periode,status").order("berlaku_mulai", { ascending: false }),
  ]);
  return (
    <>
      <PageHeader crumbs={[{ href: "/app/inspeksi", label: "Inspeksi" }, { label: "Baru" }]} title="Inspeksi baru" desc="Kode inspeksi dibuat otomatis. Teknisi yang dipilih harus memiliki penugasan aktif pada gedung yang sama." />
      {!gedung?.length && <div className="mb-4"><Alert tone="aksen">Anda belum memiliki penugasan gedung aktif.</Alert></div>}
      <Card className="max-w-3xl">
        <ActionForm action={buatInspeksi} className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Gedung" required className="sm:col-span-2">
            <Select name="id_gedung" required defaultValue={sp.gedung}>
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
          <div className="sm:col-span-2"><Submit variant="aksen">Buat inspeksi</Submit></div>
        </ActionForm>
      </Card>
    </>
  );
}
