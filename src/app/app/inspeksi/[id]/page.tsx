import { Modal } from "@/components/modal";
import Link from "next/link";
import { Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Empty, Field, Input, Select, Textarea, cx, toneStatus } from "@/components/ui";
import { label } from "@/lib/format";
import { hapusHasil, hapusInspeksi, ubahHasil, ubahInspeksi } from "../actions";
import { FormHasil } from "./form-hasil";

const STATUS = ["belum_diperiksa", "tidak_rusak", "rusak", "tidak_berlaku", "tidak_dapat_diperiksa"];

export default async function Pemeriksaan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profil } = await wajib();
  const { data: i } = await supabase.from("inspeksi").select("*").eq("id", id).single();
  const [area, ruang, komponen, hasil, teknisi, periode, temuan] = await Promise.all([
    supabase.from("area_bangunan").select("id,kode_area,nama_area").eq("id_gedung", i!.id_gedung).order("kode_area"),
    supabase.from("ruang").select("id,id_area,kode_ruang,nama_ruang,area_bangunan!inner(id_gedung)").eq("area_bangunan.id_gedung", i!.id_gedung).order("kode_ruang"),
    supabase.from("komponen").select("id,kode,kelompok,nama_komponen").eq("status_aktif", true).order("kelompok").order("kode"),
    supabase.from("v_hasil_pemeriksaan").select("*").eq("id_inspeksi", id).order("kode_area").order("kelompok_komponen"),
    supabase.from("pengguna").select("id,nama").eq("peran", "teknisi").eq("aktif", true),
    supabase.from("periode_harga").select("id,nama_periode").order("berlaku_mulai", { ascending: false }),
    supabase.from("temuan").select("id_hasil"),
  ]);
  const kelola = profil.peran !== "teknisi";
  const h = hasil.data ?? [];
  const jmlTemuan = new Map<number, number>();
  (temuan.data ?? []).forEach((t) => jmlTemuan.set(t.id_hasil, (jmlTemuan.get(t.id_hasil) ?? 0) + 1));
  const ringkas = STATUS.map((s) => [s, h.filter((x) => x.status_pemeriksaan === s).length] as const);
  const perArea = new Map<string, typeof h>();
  h.forEach((x) => perArea.set(`${x.kode_area} · ${x.nama_area}${x.nama_ruang ? ` / ${x.kode_ruang} ${x.nama_ruang}` : ""}`, [...(perArea.get(`${x.kode_area} · ${x.nama_area}${x.nama_ruang ? ` / ${x.kode_ruang} ${x.nama_ruang}` : ""}`) ?? []), x]));

  return (
    <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {ringkas.map(([s, n]) => <Badge key={s} tone={toneStatus(s)}>{label(s)}: {n}</Badge>)}
          <div className="ml-auto flex flex-wrap gap-2">
            {kelola && (
              <Modal variant="outline" trigger={<><Settings2 className="size-4" /> Pengaturan</>} title="Pengaturan inspeksi">
                <ActionForm action={ubahInspeksi} className="space-y-3">
                  <input type="hidden" name="id" value={id} />
                  <Field label="Status">
                    <Select name="status" defaultValue={i!.status}>{["draft", "berjalan", "selesai", "diverifikasi"].map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select>
                  </Field>
                  <Field label="Teknisi">
                    <Select name="id_teknisi" defaultValue={i!.id_teknisi ?? ""}><option value="">—</option>{teknisi.data?.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}</Select>
                  </Field>
                  <Field label="Periode harga">
                    <Select name="id_periode" defaultValue={i!.id_periode ?? ""}>{periode.data?.map((p) => <option key={p.id} value={p.id}>{p.nama_periode}</option>)}</Select>
                  </Field>
                  <Field label="Catatan"><Textarea name="catatan" defaultValue={i!.catatan ?? ""} /></Field>
                  <Submit className="w-full">Simpan</Submit>
                </ActionForm>
                <ActionForm action={hapusInspeksi} className="mt-4 border-t border-beton-100 pt-3">
                  <input type="hidden" name="id" value={id} />
                  <Submit variant="ghost" size="sm" className="text-red-600" confirm="Hapus inspeksi beserta seluruh hasil & temuannya?"><Trash2 className="size-4" /> Hapus inspeksi</Submit>
                </ActionForm>
              </Modal>
            )}
            <Modal variant="aksen" trigger={<><Plus className="size-4" /> Tambah komponen</>} title="Tambah komponen diperiksa">
              <FormHasil idInspeksi={Number(id)} area={area.data ?? []} ruang={(ruang.data ?? []) as never} komponen={komponen.data ?? []} />
            </Modal>
          </div>
        </div>
        {h.length === 0 && (
          <Card><Empty title="Daftar pemeriksaan masih kosong" desc="Tambahkan komponen yang diperiksa pada setiap area/ruang. Komponen minimum mengacu PP 16/2021 Pasal 208 ayat (3)." /></Card>
        )}
        {[...perArea.entries()].map(([lok, rows]) => (
          <Card key={lok}>
            <CardHeader title={lok} desc={`${rows.length} komponen`} />
            <ul className="divide-y divide-beton-100">
              {rows.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
                  <span className={cx("size-2 rounded-full", x.status_pemeriksaan === "rusak" ? "bg-red-500" : x.status_pemeriksaan === "tidak_rusak" ? "bg-emerald-500" : x.status_pemeriksaan === "belum_diperiksa" ? "bg-biru-300" : "bg-beton-400")} />
                  <span className="text-xs text-beton-500">{x.kelompok_komponen}</span>
                  <span className="font-medium">{x.nama_komponen}</span>
                  <Badge tone={toneStatus(x.status_pemeriksaan)} className="ml-auto">{label(x.status_pemeriksaan)}</Badge>
                  {x.status_pemeriksaan === "rusak" && (
                    <Link href={`/app/inspeksi/${id}/temuan?hasil=${x.id}`} className="inline-flex items-center gap-1 rounded-full bg-aksen-50 px-2.5 py-0.5 text-xs font-semibold text-aksen-700 ring-1 ring-aksen-200 hover:bg-aksen-100">
                      {jmlTemuan.get(x.id) ? `${jmlTemuan.get(x.id)} temuan` : <><Plus className="size-3" /> Catat temuan</>}
                    </Link>
                  )}
                  <Modal variant="ghost" btnSize="sm" label={`Isi hasil ${x.nama_komponen}`} trigger={<Pencil className="size-3.5" />} title={x.nama_komponen} desc={lok}>
                    <ActionForm action={ubahHasil} className="grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={x.id} /><input type="hidden" name="id_inspeksi" value={id} />
                      <Field label="Status">
                        <Select name="status_pemeriksaan" defaultValue={x.status_pemeriksaan}>{STATUS.map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select>
                      </Field>
                      <Field label="Kesesuaian dgn rencana">
                        <Select name="kesesuaian_rencana" defaultValue={x.kesesuaian_rencana}>
                          <option value="tidak_diketahui">Tidak diketahui</option><option value="sesuai">Sesuai</option><option value="tidak_sesuai">Tidak sesuai</option>
                        </Select>
                      </Field>
                      <Field label="Alasan" hint="Wajib untuk tidak berlaku / tidak dapat diperiksa" className="sm:col-span-2"><Input name="alasan" defaultValue={x.alasan ?? ""} /></Field>
                      <Field label="Catatan" className="sm:col-span-2"><Textarea name="catatan" rows={2} defaultValue={x.catatan ?? ""} /></Field>
                      <div className="sm:col-span-2"><Submit className="w-full">Simpan</Submit></div>
                    </ActionForm>
                    {kelola && !jmlTemuan.get(x.id) && (
                      <ActionForm action={hapusHasil} hideMessage className="mt-4 border-t border-beton-100 pt-3">
                        <input type="hidden" name="id" value={x.id} /><input type="hidden" name="id_inspeksi" value={id} />
                        <Submit size="sm" variant="ghost" className="text-red-600" confirm="Hapus baris pemeriksaan ini?"><Trash2 className="size-3.5" /> Hapus baris</Submit>
                      </ActionForm>
                    )}
                  </Modal>
                </li>
              ))}
            </ul>
          </Card>
        ))}
    </div>
  );
}
