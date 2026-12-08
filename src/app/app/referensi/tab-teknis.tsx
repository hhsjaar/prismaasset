import { Aksi, Hapus, Tambah, Ubah } from "@/components/crud";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/modal";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AlertTriangle } from "lucide-react";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Field, Input, Select, Table, Td, Textarea, Th, toneStatus } from "@/components/ui";
import { label } from "@/lib/format";
import { ubahBatasBiaya, ubahTingkat } from "./actions";
import { StatusValidasi } from "./validasi-form";

export async function TabKomponen({ s, admin }: { s: SupabaseClient; admin: boolean }) {
  const [{ data: komp }, { data: jenis }] = await Promise.all([
    s.from("komponen").select("*, sumber_acuan(kode)").order("kelompok").order("kode"),
    s.from("jenis_kerusakan").select("*").order("kode"),
  ]);
  const grup = new Map<string, typeof komp>();
  (komp ?? []).forEach((k) => grup.set(k.kelompok, [...(grup.get(k.kelompok) ?? []), k]));
  return (
    <div className="space-y-4">
      {admin && <div className="flex justify-end"><Tambah e="komponen" size="md" /></div>}
      <p className="text-sm text-beton-600">Kelompok komponen minimum PP 16/2021 Pasal 208 ayat (3); jenis kerusakan Permen PU 16/2010 Lampiran §3.2. Tanda ⚠ = berpotensi struktural (diarahkan ke kajian lanjutan).</p>
      {[...grup.entries()].map(([g, ks]) => (
        <Card key={g}>
          <CardHeader title={g} desc={`${ks!.length} komponen`} />
          <div className="divide-y divide-beton-100">
            {ks!.map((k) => {
              const js = (jenis ?? []).filter((j) => j.id_komponen === k.id);
              return (
                <details key={k.id} className="px-5 py-3">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2">
                    <Badge tone="biru">{k.kode}</Badge><span className="font-medium">{k.nama_komponen}</span>
                    <span className="text-xs text-beton-500">{k.material} · {label(k.lokasi)} · ukur {k.dasar_ukur} ({k.satuan_ukur})</span>
                    <Badge className="ml-auto">{js.length} jenis kerusakan</Badge>
                  </summary>
                  {admin && (
                    <div className="mt-3 flex flex-wrap items-center justify-end gap-1">
                      <Tambah e="jenis" variant="outline" tetap={{ id_komponen: k.id }} />
                      <Ubah e="komponen" row={k} />
                      <Hapus e="komponen" row={k} tanya={`Hapus komponen ${k.nama_komponen} beserta jenis kerusakannya? Komponen yang sudah dipakai inspeksi tidak dapat dihapus.`} />
                    </div>
                  )}
                  <Table className="mt-3">
                    <thead><tr><Th>Kode</Th><Th>Jenis</Th><Th>Deskripsi / indikator</Th><Th>Dasar ukur</Th><Th>Validasi</Th>{admin && <Th />}</tr></thead>
                    <tbody>
                      {js.map((j) => (
                        <tr key={j.id}>
                          <Td className="text-xs">{j.kode}</Td>
                          <Td className="font-medium">{j.nama_jenis} {j.potensi_struktural && <AlertTriangle className="inline size-3.5 text-aksen-600" />}</Td>
                          <Td className="max-w-md whitespace-normal text-xs text-beton-600">{j.deskripsi}<br /><i>Indikator:</i> {j.indikator_visual}</Td>
                          <Td>{j.dasar_ukur}</Td>
                          <Td><StatusValidasi tabel="jenis_kerusakan" id={j.id} status={j.status_validasi} admin={admin} /></Td>
                          {admin && <Td><Aksi><Ubah e="jenis" row={j} /><Hapus e="jenis" row={j} tanya={`Hapus jenis kerusakan ${j.nama_jenis}?`} /></Aksi></Td>}
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </details>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

export async function TabTingkat({ s, admin }: { s: SupabaseClient; admin: boolean }) {
  const [{ data: tingkat }, { data: batas }] = await Promise.all([
    s.from("tingkat_kerusakan").select("*").order("urutan"),
    s.from("batas_biaya").select("*, tingkat_kerusakan(nama)"),
  ]);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader title="Tingkat kerusakan" desc="Klasifikasi berdasarkan persentase kerusakan fisik = luas rusak / luas total × 100%. Batas persentase merupakan usulan dan wajib divalidasi pakar." />
        <div className="divide-y divide-beton-100">
          {(tingkat ?? []).map((t) => (
            <div key={t.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="biru">{t.kode}</Badge><span className="font-semibold">{t.nama}</span>
                <span className="tabular text-sm text-beton-600">{t.batas_bawah ?? 0}% – {t.batas_atas ?? 0}%</span>
                <Badge tone={toneStatus(t.status_validasi)} className="ml-auto">{label(t.status_validasi)}</Badge>
              </div>
              <p className="mt-2 text-sm text-beton-600">{t.definisi_operasional}</p>
              {admin && t.kode !== "TR" && (
                <Modal btnSize="sm" variant="outline" className="mt-3" trigger={<><Pencil className="size-3.5" /> Ubah</>} title={`Ubah tingkat ${t.nama}`}>
                  <ActionForm action={ubahTingkat} className="grid gap-3 sm:grid-cols-3">
                    <input type="hidden" name="id" value={t.id} />
                    <Field label="Batas bawah %"><Input name="batas_bawah" type="number" step="0.001" defaultValue={t.batas_bawah ?? ""} /></Field>
                    <Field label="Batas atas %"><Input name="batas_atas" type="number" step="0.001" defaultValue={t.batas_atas ?? ""} /></Field>
                    <Field label="Status"><Select name="status_validasi" defaultValue={t.status_validasi}>{["usulan", "perlu_revisi", "disetujui", "tidak_disetujui"].map((o) => <option key={o} value={o}>{label(o)}</option>)}</Select></Field>
                    <Field label="Definisi operasional" className="sm:col-span-3"><Textarea name="definisi_operasional" defaultValue={t.definisi_operasional ?? ""} /></Field>
                    <div className="sm:col-span-3"><Submit className="w-full">Simpan</Submit></div>
                  </ActionForm>
                </Modal>
              )}
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Batas biaya perawatan" desc="Permen PU No. 24/PRT/M/2008 — % maksimum terhadap HSBGN" />
        <div className="divide-y divide-beton-100">
          {(batas ?? []).map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="font-medium">{(b.tingkat_kerusakan as unknown as { nama: string })?.nama}</span>
              <span className="flex items-center gap-2">
                <b className="tabular">{b.persen_maksimum}%</b>
                {admin && (
                  <Modal size="sm" btnSize="sm" variant="ghost" label="Ubah batas biaya" trigger={<Pencil className="size-3.5" />} title="Ubah batas biaya" desc={(b.tingkat_kerusakan as unknown as { nama: string })?.nama}>
                    <ActionForm action={ubahBatasBiaya} className="space-y-3">
                      <input type="hidden" name="id" value={b.id} />
                      <Field label="Persen maksimum terhadap HSBGN" required><Input name="persen_maksimum" type="number" step="0.01" defaultValue={b.persen_maksimum} required /></Field>
                      <Submit className="w-full">Simpan</Submit>
                    </ActionForm>
                  </Modal>
                )}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export async function TabMetode({ s, admin, pilih }: { s: SupabaseClient; admin: boolean; pilih?: string }) {
  const [{ data: metode }, { data: mi }, { data: mm }, { data: semuaItem }, { data: jenis }, { data: tingkat }] = await Promise.all([
    s.from("metode").select("*").order("kode_metode"),
    s.from("metode_item").select("*,item_pekerjaan(kode,uraian,satuan,status_koefisien)").order("urutan"),
    s.from("matriks_metode").select("*,jenis_kerusakan(kode,nama_jenis),tingkat_kerusakan(nama)").order("prioritas"),
    s.from("item_pekerjaan").select("id,kode,uraian").order("kode"),
    s.from("jenis_kerusakan").select("id,kode,nama_jenis").order("kode"),
    s.from("tingkat_kerusakan").select("id,kode,nama").order("urutan"),
  ]);
  const opsiItem: [number, string][] = (semuaItem ?? []).map((i) => [i.id, `${i.kode} · ${i.uraian}`]);
  const opsiMatriks = {
    id_jenis: (jenis ?? []).map((j) => [j.id, `${j.kode} · ${j.nama_jenis}`] as [number, string]),
    id_tingkat: (tingkat ?? []).filter((t) => t.kode !== "TR").map((t) => [t.id, t.nama] as [number, string]),
  };
  return (
    <div className="space-y-3">
      {admin && <div className="flex justify-end"><Tambah e="metode" size="md" /></div>}
      <p className="text-sm text-beton-600">
        Metode perbaikan tidak dijelaskan rinci dalam proposal/regulasi sehingga dilengkapi sebagai referensi pelengkap (status <b>usulan</b>/<b>analogi usulan</b>). Setiap metode dihubungkan ke item pekerjaan AHSP untuk QTO.
      </p>
      {(metode ?? []).map((m) => {
        const items = (mi ?? []).filter((x) => x.kode_metode === m.kode_metode);
        const dipakai = (mm ?? []).filter((x) => x.kode_metode === m.kode_metode).length;
        return (
          <Card key={m.kode_metode}>
            <details open={pilih === m.kode_metode}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-5 py-3">
                <Badge tone="biru">{m.kode_metode}</Badge><span className="font-medium">{m.nama_metode}</span>
                <span className="text-xs text-beton-500">{items.length} item · dipakai {dipakai}× di matriks</span>
                <span className="ml-auto"><Badge tone={toneStatus(m.status_validasi)}>{label(m.status_validasi)}</Badge></span>
              </summary>
              <div className="grid gap-5 border-t border-beton-100 p-5 lg:grid-cols-2">
                <div className="space-y-2 text-sm">
                  <p>{m.ringkasan}</p>
                  <p className="whitespace-pre-line rounded-lg bg-beton-50 p-3 text-beton-700">{m.langkah_kerja}</p>
                  <p className="text-xs text-beton-600"><b>Material:</b> {m.material ?? "—"} · <b>Peralatan:</b> {m.peralatan ?? "—"}</p>
                  <p className="text-xs text-beton-600"><b>Kompetensi:</b> {m.kompetensi} · <b>Estimasi:</b> {m.estimasi_waktu}</p>
                  {m.pembatasan && <p className="text-xs text-aksen-700"><b>Batasan:</b> {m.pembatasan}</p>}
                  <div className="flex flex-wrap items-center gap-1 pt-2">
                    <StatusValidasi tabel="metode" id={m.kode_metode} status={m.status_validasi} admin={admin} />
                    {admin && <><Ubah e="metode" row={m} /><Hapus e="metode" row={m} tanya={`Hapus metode ${m.kode_metode} beserta item dan rekomendasinya?`} /></>}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-beton-500">Item pekerjaan (QTO)</p>
                  {items.length ? (
                    <ol className="space-y-1.5 text-sm">
                      {items.map((x, i) => {
                        const it = x.item_pekerjaan as unknown as { kode: string; uraian: string; satuan: string; status_koefisien: string };
                        return (
                          <li key={i} className="rounded-md border border-beton-100 px-3 py-2">
                            {admin && <span className="float-right"><Aksi><Ubah e="metodeItem" row={x} /><Hapus e="metodeItem" row={x} tanya="Hapus item dari metode ini?" /></Aksi></span>}
                            <span className="text-xs text-beton-500">{it.kode}</span> {it.uraian} <span className="text-xs">({it.satuan})</span>
                            <span className="block text-xs text-beton-500">Q = {x.dasar_volume} × {x.faktor}{x.catatan ? ` · ${x.catatan}` : ""}</span>
                            {it.status_koefisien !== "disetujui" && <Badge tone="aksen" className="mt-1">{label(it.status_koefisien)}</Badge>}
                          </li>
                        );
                      })}
                    </ol>
                  ) : <p className="text-sm text-beton-500">Tanpa item (kajian teknis — tidak dihitung otomatis).</p>}
                  {admin && <div className="mt-2"><Tambah e="metodeItem" variant="outline" tetap={{ kode_metode: m.kode_metode }} opsi={{ id_item: opsiItem }} /></div>}
                  <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-beton-500">Direkomendasikan untuk</p>
                  <ul className="space-y-1 text-sm">
                    {(mm ?? []).filter((x) => x.kode_metode === m.kode_metode).map((x) => (
                      <li key={x.id} className="flex items-center justify-between gap-2 rounded-md border border-beton-100 px-3 py-1">
                        <span>{(x.jenis_kerusakan as { nama_jenis: string } | null)?.nama_jenis} · {(x.tingkat_kerusakan as { nama: string } | null)?.nama} <span className="text-xs text-beton-500">(prioritas {x.prioritas})</span></span>
                        {admin && <Hapus e="matriks" row={x} tanya="Hapus rekomendasi ini?" />}
                      </li>
                    ))}
                  </ul>
                  {admin && <div className="mt-2"><Tambah e="matriks" variant="outline" tetap={{ kode_metode: m.kode_metode }} opsi={opsiMatriks} /></div>}
                </div>
              </div>
            </details>
          </Card>
        );
      })}
    </div>
  );
}
