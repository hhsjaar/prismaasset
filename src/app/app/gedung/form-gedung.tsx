import { Field, Input, Select, Textarea } from "@/components/ui";

export const JENIS_HUNIAN = ["rusunawa", "rusunami", "rusun_milik", "asrama", "rumah_negara", "apartemen", "lainnya"];
export const KLASIFIKASI = [
  ["tidak_sederhana", "Tidak sederhana"],
  ["sederhana", "Sederhana"],
  ["khusus", "Khusus"],
];

type G = Partial<Record<string, string | number | boolean | null>>;

export function FieldsGedung({ g = {} }: { g?: G }) {
  const v = (k: string) => (g[k] ?? "") as string;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Kode gedung" required><Input name="kode_gedung" defaultValue={v("kode_gedung")} required placeholder="RSN-A" /></Field>
      <Field label="Nama gedung" required className="lg:col-span-2"><Input name="nama_gedung" defaultValue={v("nama_gedung")} required /></Field>
      <Field label="Alamat" className="sm:col-span-2 lg:col-span-3"><Input name="alamat" defaultValue={v("alamat")} /></Field>
      <Field label="Fungsi"><Input name="fungsi" defaultValue={v("fungsi") || "Hunian"} /></Field>
      <Field label="Jenis hunian">
        <Select name="jenis_hunian" defaultValue={v("jenis_hunian") || "rusunawa"}>
          {JENIS_HUNIAN.map((j) => <option key={j} value={j}>{j.replace("_", " ")}</option>)}
        </Select>
      </Field>
      <Field label="Klasifikasi (HSBGN)" hint="Dipakai untuk pembanding rasio biaya">
        <Select name="klasifikasi" defaultValue={v("klasifikasi") || "tidak_sederhana"}>
          {KLASIFIKASI.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
      </Field>
      <Field label="Jumlah lantai" required><Input name="jumlah_lantai" type="number" min={1} defaultValue={v("jumlah_lantai") || 1} required /></Field>
      <Field label="Luas lantai total (m²)" required><Input name="luas_lantai_m2" type="number" step="0.01" min={0.01} defaultValue={v("luas_lantai_m2")} required /></Field>
      <Field label="Tahun dibangun"><Input name="tahun_dibangun" type="number" min={1800} max={2200} defaultValue={v("tahun_dibangun")} /></Field>
      <Field label="Pengelola" className="sm:col-span-2"><Input name="pengelola" defaultValue={v("pengelola")} /></Field>
      <Field label="Catatan" className="sm:col-span-2 lg:col-span-3"><Textarea name="catatan" defaultValue={v("catatan")} /></Field>
    </div>
  );
}
