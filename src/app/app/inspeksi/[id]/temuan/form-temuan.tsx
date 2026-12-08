"use client";
import { Dasar } from "@/components/dasar";
import { useMemo, useState } from "react";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Field, Input, Select, Textarea, toneTingkat } from "@/components/ui";
import { saranTingkat } from "@/lib/rab";
import { tambahTemuan } from "../../actions";

type Hasil = { id: number; id_komponen: number; label: string };
type Jenis = { id: number; id_komponen: number; kode: string; nama_jenis: string; dasar_ukur: string; potensi_struktural: boolean; indikator_visual: string | null; dugaan_penyebab: string | null };
type Tingkat = { id: number; kode: string; nama: string; batas_bawah: number | null; batas_atas: number | null };
type Komp = { id: number; satuan_ukur: string; dasar_ukur: string };

const SATUAN: Record<string, string> = { luas: "m2", panjang: "m", jumlah: "bh", volume: "m3" };
const METODE_UKUR = ["Meteran", "Laser distance meter", "Hitung unit", "Gambar as-built"];
const PENYEBAB = ["Umur bangunan / penyusutan", "Pengaruh cuaca dan air", "Intensitas pemakaian", "Kelalaian manusia", "Mutu pelaksanaan konstruksi", "Bencana alam", "Belum diketahui"];

export function FormTemuan({ idInspeksi, hasil, jenis, tingkat, komponen, hasilAwal }: { idInspeksi: number; hasil: Hasil[]; jenis: Jenis[]; tingkat: Tingkat[]; komponen: Komp[]; hasilAwal?: number }) {
  const [idHasil, setIdHasil] = useState<number>(hasilAwal ?? hasil[0]?.id ?? 0);
  const h = hasil.find((x) => x.id === idHasil);
  const daftarJenis = useMemo(() => jenis.filter((j) => j.id_komponen === h?.id_komponen), [jenis, h]);
  const [idJenis, setIdJenis] = useState<number>(0);
  const j = daftarJenis.find((x) => x.id === idJenis) ?? daftarJenis[0];
  const k = komponen.find((x) => x.id === h?.id_komponen);
  const dasar = j?.dasar_ukur ?? k?.dasar_ukur ?? "luas";
  const [asli, setAsli] = useState("");
  const [rusak, setRusak] = useState("");
  const persen = asli && rusak && Number(asli) > 0 ? (Number(rusak) / Number(asli)) * 100 : null;
  const [centang, setCentang] = useState<boolean | null>(null);
  const struktural = centang ?? !!j?.potensi_struktural;
  const saran = saranTingkat(persen, tingkat, struktural);
  const [idTingkat, setIdTingkat] = useState<string>("");
  const tingkatTerpilih = idTingkat || String(tingkat.find((t) => t.kode === saran)?.id ?? "");

  if (!hasil.length) return <div><Alert tone="biru">Belum ada komponen berstatus <b>rusak</b>. Ubah status pada tab Pemeriksaan terlebih dahulu.</Alert></div>;
  return (
    <ActionForm action={tambahTemuan} className="space-y-4">
      <input type="hidden" name="id_inspeksi" value={idInspeksi} />
      <Field label="Lokasi & komponen (hasil pemeriksaan rusak)" required>
        <Select name="id_hasil" value={idHasil} onChange={(e) => { setIdHasil(Number(e.target.value)); setIdJenis(0); setCentang(null); }}>
          {hasil.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </Select>
      </Field>
      <Field label="Jenis kerusakan" required hint={j?.indikator_visual ? `Indikator: ${j.indikator_visual}` : undefined}>
        <Select name="id_jenis" value={j?.id ?? ""} onChange={(e) => { setIdJenis(Number(e.target.value)); setCentang(null); }} required>
          {daftarJenis.map((x) => <option key={x.id} value={x.id}>{x.nama_jenis}{x.potensi_struktural ? " ⚠" : ""}</option>)}
        </Select>
      </Field>
      {j?.potensi_struktural && <Alert tone="aksen" title="Berpotensi struktural">Temuan ini akan diarahkan ke kajian teknis lanjutan dan tidak dihitung otomatis dalam RAB.</Alert>}
      <fieldset className="rounded-lg border border-beton-200 p-3">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-beton-600">Pengukuran ({dasar})</legend>
        <input type="hidden" name="nama_dimensi" value={dasar} />
        <input type="hidden" name="satuan" value={SATUAN[dasar] ?? "m2"} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Total komponen (${SATUAN[dasar] ?? "m2"})`}><Input name="nilai_asli" type="number" inputMode="decimal" step="0.0001" min={0} value={asli} onChange={(e) => setAsli(e.target.value)} /></Field>
          <Field label={`Rusak (${SATUAN[dasar] ?? "m2"})`}><Input name="nilai_rusak" type="number" inputMode="decimal" step="0.0001" min={0} value={rusak} onChange={(e) => setRusak(e.target.value)} /></Field>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-beton-600">Pilih cepat bagian rusak:</span>
          {[10, 25, 50, 75, 100].map((p) => (
            <button key={p} type="button" disabled={!(Number(asli) > 0)} onClick={() => setRusak(String(Math.round(Number(asli) * p * 100) / 10000))} className="rounded-full border border-beton-300 px-2.5 py-1 font-semibold hover:bg-beton-100 disabled:opacity-40">{p}%</button>
          ))}
        </div>
        <Field label="Metode ukur" className="mt-3"><Select name="metode_ukur">{METODE_UKUR.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <p className="mt-2 text-sm">
          Persentase kerusakan: <b className="tabular">{persen === null ? "—" : `${persen.toFixed(2)}%`}</b>
          {saran && <> · saran tingkat <Badge tone={toneTingkat(saran)}>{tingkat.find((t) => t.kode === saran)?.nama}</Badge></>}
        </p>
      </fieldset>
      <Field label="Tingkat kerusakan" required hint="Saran otomatis dari persentase dan indikasi struktural, dapat disesuaikan oleh penilai.">
        <Select name="id_tingkat" value={tingkatTerpilih} onChange={(e) => setIdTingkat(e.target.value)} required>
          <option value="" disabled>Pilih tingkat</option>
          {tingkat.filter((t) => t.kode !== "TR").map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
        </Select>
      </Field>
      <Field label="Dugaan penyebab">
        <Select name="dugaan_penyebab" key={j?.id} defaultValue={j?.dugaan_penyebab ?? "Belum diketahui"}>
          {[...new Set([...(j?.dugaan_penyebab ? [j.dugaan_penyebab] : []), ...PENYEBAB])].map((p) => <option key={p}>{p}</option>)}
        </Select>
      </Field>
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-beton-600">Catatan tambahan (opsional)</summary>
        <div className="mt-2 space-y-3">
          <Field label="Keterangan kondisi"><Textarea name="keterangan" rows={2} /></Field>
          <Field label="Catatan teknisi"><Textarea name="catatan_teknisi" rows={2} /></Field>
        </div>
      </details>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="indikasi_struktural" checked={struktural} onChange={(e) => setCentang(e.target.checked)} className="size-4 accent-aksen-600" /> Indikasi struktural</label>
        <Select name="status_cakupan" key={`c${j?.id}`} defaultValue={j?.potensi_struktural ? "kajian_lanjutan" : "dalam_cakupan"}>
          <option value="dalam_cakupan">Dalam cakupan</option><option value="luar_cakupan">Luar cakupan</option><option value="kajian_lanjutan">Kajian lanjutan</option>
        </Select>
      </div>
      <Dasar k="tingkat" />
      <Submit className="w-full" variant="aksen">Simpan temuan</Submit>
    </ActionForm>
  );
}
