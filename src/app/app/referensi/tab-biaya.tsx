import { Aksi, Hapus, Tambah, Ubah } from "@/components/crud";
import { Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hargaItems } from "@/lib/harga";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Card, CardHeader, Empty, Field, Input, Select, Table, Td, Th, btn, toneStatus } from "@/components/ui";
import { angka, label, rupiah, tanggal } from "@/lib/format";
import { median } from "@/lib/rab";
import { buatSurvei, tambahVendor, terapkanSurvei, ubahHargaDasar, ubahHsbgn } from "./actions";
import { StatusValidasi } from "./validasi-form";

async function periodeAktif(s: SupabaseClient) {
  const { data } = await s.from("periode_harga").select("*").order("status").order("berlaku_mulai", { ascending: false });
  return { semua: data ?? [], aktif: (data ?? []).find((p) => p.status === "aktif") ?? data?.[0] };
}

export async function TabAHSP({ s, admin, item }: { s: SupabaseClient; admin: boolean; item?: string }) {
  const { aktif } = await periodeAktif(s);
  const { data: items } = await s.from("item_pekerjaan").select("*, ahsp(id,kode_ahsp,status_validasi,catatan)").order("kelompok").order("kode");
  const harga = aktif ? await hargaItems(s, aktif.id, (items ?? []).map((i) => i.id)) : new Map();
  const dipilih = item ? (items ?? []).find((i) => String(i.id) === item) : null;
  const h = dipilih ? harga.get(dipilih.id) : null;
  const ahsp = dipilih?.ahsp as { id: number; kode_ahsp: string | null; status_validasi: string; catatan: string | null } | null | undefined;
  const [{ data: koefisien }, { data: sd }] = admin && ahsp
    ? await Promise.all([s.from("ahsp_koefisien").select("*").eq("id_ahsp", ahsp.id), s.from("sumber_daya").select("kode_sd,nama,satuan").order("kode_sd").limit(2000)])
    : [{ data: null }, { data: null }];
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_460px]">
      <Card className="min-w-0">
        <CardHeader title="Item pekerjaan & harga satuan pekerjaan" desc={`Periode: ${aktif?.nama_periode ?? "—"} · BU ${aktif?.biaya_umum_keuntungan ?? "—"}% · harga belum termasuk PPN`} action={admin && <Tambah e="item" />} />
        <Table>
          <thead><tr><Th>Kode</Th><Th>Uraian</Th><Th>Sat</Th><Th className="text-right">HSP</Th><Th>Koefisien</Th></tr></thead>
          <tbody>
            {(items ?? []).map((i) => {
              const x = harga.get(i.id);
              return (
                <tr key={i.id} className={String(i.id) === item ? "bg-zaitun-50" : "hover:bg-beton-50"}>
                  <Td className="text-xs"><Link href={`?tab=ahsp&item=${i.id}`} className="font-semibold text-zaitun-700 hover:underline">{i.kode}</Link></Td>
                  <Td className="max-w-md whitespace-normal">{i.uraian}<span className="block text-xs text-beton-500">{i.kelompok}</span></Td>
                  <Td>{i.satuan}</Td>
                  <Td className="tabular text-right">{x?.hsp != null ? rupiah(x.hsp) : <Badge tone="merah">belum lengkap</Badge>}</Td>
                  <Td><Badge tone={toneStatus(i.status_koefisien)}>{label(i.status_koefisien)}</Badge></Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
      <div>
        {dipilih && h ? (
          <Card className="sticky top-20">
            <CardHeader title={`${dipilih.kode} · ${dipilih.uraian}`} desc={dipilih.dasar_koefisien} action={admin && <Aksi><Ubah e="item" row={dipilih} /><Hapus e="item" row={dipilih} ke="/app/referensi?tab=ahsp" tanya={`Hapus item ${dipilih.kode} beserta AHSP-nya? Item yang sudah dipakai QTO tidak dapat dihapus.`} /></Aksi>} />
            {admin && (
              <div className="flex flex-wrap items-center gap-1 border-b border-beton-100 px-4 py-2">
                {ahsp ? (
                  <>
                    <Tambah e="koefisien" variant="outline" tetap={{ id_ahsp: ahsp.id }} opsi={{ kode_sd: (sd ?? []).map((x) => [x.kode_sd, `${x.kode_sd} · ${x.nama} (${x.satuan})`]) }} />
                    <span className="ml-auto text-xs text-beton-500">AHSP {ahsp.kode_ahsp ?? ""}</span>
                    <Ubah e="ahsp" row={ahsp} />
                    <Hapus e="ahsp" row={ahsp} tanya="Hapus AHSP beserta seluruh koefisiennya?" />
                  </>
                ) : <Tambah e="ahsp" variant="outline" tetap={{ id_item: dipilih.id }} />}
              </div>
            )}
            <Table>
              <thead><tr><Th>Sumber daya</Th><Th className="text-right">Koef</Th><Th className="text-right">Harga</Th><Th className="text-right">Jumlah</Th></tr></thead>
              <tbody>
                {h.koef.map((k: { kode_sd: string; nama: string; satuan: string; jenis: string; koefisien: number; harga: number | null }) => (
                  <tr key={k.kode_sd}>
                    <Td className="max-w-[180px] whitespace-normal text-xs"><span className="text-beton-500">{k.kode_sd}</span> {k.nama}<span className="block text-beton-400">{k.jenis}</span></Td>
                    <Td className="tabular text-right text-xs">{angka(k.koefisien, 4)} {k.satuan}</Td>
                    <Td className="tabular text-right text-xs">{k.harga === null ? <Badge tone="merah">survei</Badge> : rupiah(k.harga)}</Td>
                    <Td className="tabular text-right text-xs">
                      {k.harga === null ? "—" : rupiah(k.koefisien * k.harga, 2)}
                      {koefisien?.filter((x) => x.kode_sd === k.kode_sd).map((x) => <span key={x.id} className="mt-1 block"><Aksi><Ubah e="koefisien" row={x} /><Hapus e="koefisien" row={x} tanya={`Hapus koefisien ${k.nama}?`} /></Aksi></span>)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="space-y-1 p-5 text-sm">
              <div className="flex justify-between"><span>Tenaga / Bahan / Alat</span><span className="tabular">{rupiah(h.tenaga)} / {rupiah(h.bahan)} / {rupiah(h.alat)}</span></div>
              <div className="flex justify-between"><span>Biaya langsung (BL)</span><span className="tabular">{rupiah(h.bl, 2)}</span></div>
              <div className="flex justify-between"><span>BTL = BL × {h.bu}%</span><span className="tabular">{rupiah((h.bl * h.bu) / 100, 2)}</span></div>
              <div className="flex justify-between border-t border-beton-200 pt-1 font-bold"><span>HSP</span><span className="tabular">{h.hsp != null ? rupiah(h.hsp, 2) : "belum lengkap"}</span></div>
              {(dipilih.ahsp as { catatan: string | null } | null)?.catatan && <p className="pt-2 text-xs text-beton-500">{(dipilih.ahsp as { catatan: string }).catatan}</p>}
              <div className="pt-3"><StatusValidasi tabel="item_pekerjaan" id={dipilih.id} status={dipilih.status_koefisien} admin={admin} /></div>
            </div>
          </Card>
        ) : <Card><Empty title="Pilih item" desc="Klik kode item untuk melihat analisa harga satuan (koefisien × harga dasar)." /></Card>}
      </div>
    </div>
  );
}

export async function TabHarga({ s, admin, q, jenis, hal }: { s: SupabaseClient; admin: boolean; q?: string; jenis?: string; hal?: string }) {
  const { aktif } = await periodeAktif(s);
  const page = Math.max(1, Number(hal ?? 1));
  let query = s.from("sumber_daya").select("kode_sd,nama,jenis,satuan,spesifikasi,harga_dasar(harga,sumber,keterangan,id_periode)", { count: "exact" }).order("kode_sd");
  if (q) query = query.or(`nama.ilike.%${q.replace(/[%,()]/g, " ")}%,kode_sd.ilike.%${q.replace(/[%,()]/g, " ")}%`);
  if (jenis) query = query.eq("jenis", jenis);
  const { data, count } = await query.range((page - 1) * 50, page * 50 - 1);
  const maks = Math.ceil((count ?? 0) / 50);
  const link = (p: number) => `?${new URLSearchParams({ tab: "harga", ...(q ? { q } : {}), ...(jenis ? { jenis } : {}), hal: String(p) })}`;
  return (
    <Card>
      <CardHeader title="Harga satuan dasar (HSD)" desc={`${aktif?.nama_periode ?? ""} — ${aktif?.dasar_hukum ?? ""}. Harga belum termasuk PPN.`} action={admin && <Tambah e="sumberDaya" />} />
      <form className="flex flex-wrap gap-2 border-b border-beton-100 p-4">
        <input type="hidden" name="tab" value="harga" />
        <Input name="q" defaultValue={q} placeholder="Cari nama / kode (mis. semen, L.01)" className="max-w-xs" />
        <Select name="jenis" defaultValue={jenis ?? ""} className="w-auto"><option value="">Semua</option><option value="tenaga">Tenaga</option><option value="bahan">Bahan</option><option value="alat">Alat</option></Select>
        <button className={btn("outline")}>Cari</button>
        <span className="ml-auto self-center text-sm text-beton-500">{count ?? 0} sumber daya</span>
      </form>
      <Table>
        <thead><tr><Th>Kode</Th><Th>Nama</Th><Th>Jenis</Th><Th>Satuan</Th><Th className="text-right">Harga</Th><Th>Sumber</Th>{admin && <Th />}</tr></thead>
        <tbody>
          {(data ?? []).map((r) => {
            const h = (r.harga_dasar as { harga: number; sumber: string; keterangan: string | null; id_periode: number }[]).find((x) => x.id_periode === aktif?.id);
            return (
              <tr key={r.kode_sd}>
                <Td className="text-xs">{r.kode_sd}</Td>
                <Td className="max-w-md whitespace-normal">{r.nama}{r.spesifikasi && <span className="block text-xs text-aksen-700">{r.spesifikasi}</span>}</Td>
                <Td>{r.jenis}</Td><Td>{r.satuan}</Td>
                <Td className="tabular text-right">
                  <span className="inline-flex items-center justify-end gap-2">
                    {h ? rupiah(h.harga, 2) : <Badge tone="merah">belum ada</Badge>}
                    {admin && aktif && (
                      <Modal size="sm" btnSize="sm" variant="ghost" label={`Ubah harga ${r.nama}`} trigger={<Pencil className="size-3.5" />} title="Ubah harga dasar" desc={`${r.kode_sd} · ${r.nama} (${r.satuan})`}>
                        <ActionForm action={ubahHargaDasar} className="space-y-3">
                          <input type="hidden" name="id_periode" value={aktif.id} /><input type="hidden" name="kode_sd" value={r.kode_sd} /><input type="hidden" name="sumber" value={h?.sumber ?? "lainnya"} />
                          <Field label="Harga (tanpa PPN)" required><Input name="harga" type="number" step="0.01" min={0} defaultValue={h?.harga ?? ""} required /></Field>
                          <Submit className="w-full">Simpan</Submit>
                        </ActionForm>
                      </Modal>
                    )}
                  </span>
                </Td>
                <Td className="text-xs">{h ? label(h.sumber) : "—"}{h?.keterangan && <span className="block text-beton-500">{h.keterangan}</span>}</Td>
                {admin && <Td><Aksi><Ubah e="sumberDaya" row={r} /><Hapus e="sumberDaya" row={r} tanya={`Hapus ${r.nama} beserta harga dasar dan surveinya? Yang dipakai AHSP tidak dapat dihapus.`} /></Aksi></Td>}
              </tr>
            );
          })}
        </tbody>
      </Table>
      <div className="flex items-center justify-between p-4 text-sm">
        <span>Halaman {page} dari {maks || 1}</span>
        <div className="flex gap-2">
          {page > 1 && <Link className={btn("outline", "sm")} href={link(page - 1)}>Sebelumnya</Link>}
          {page < maks && <Link className={btn("outline", "sm")} href={link(page + 1)}>Berikutnya</Link>}
        </div>
      </div>
    </Card>
  );
}

export async function TabPeriode({ s, admin }: { s: SupabaseClient; admin: boolean }) {
  const { semua } = await periodeAktif(s);
  const { data: hsbgn } = await s.from("hsbgn").select("*, sumber_acuan(kode)").order("harga_per_m2", { ascending: false });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title="Periode harga" desc="PPN 12% dengan DPP nilai lain 11/12 (PMK 131/2024) → tarif efektif 11%." action={admin && <Tambah e="periode" />} />
        <div className="divide-y divide-beton-100">
          {semua.map((p) => (
            <div key={p.id} className="space-y-2 p-5 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-semibold">{p.nama_periode} <Badge tone={toneStatus(p.status)}>{label(p.status)}</Badge></p>
              <p className="text-xs text-beton-600">{p.dasar_hukum} · {tanggal(p.berlaku_mulai)} – {tanggal(p.berlaku_sampai)} · {p.lokasi}</p>
              <p>PPN {p.tarif_ppn}% × DPP {p.dpp_faktor} · BU {p.biaya_umum_keuntungan}%</p>
              {admin && <Aksi><Ubah e="periode" row={p} /><Hapus e="periode" row={p} tanya={`Hapus periode ${p.nama_periode}? Harga dasar, HSBGN, dan survei periode ini IKUT TERHAPUS.`} /></Aksi>}
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="HSBGN per m² (termasuk PPN)" desc="Perwal Kota Semarang No. 30/2025 Lampiran I — pembanding rasio biaya." action={admin && <Tambah e="hsbgn" opsi={{ id_periode: semua.map((p) => [p.id, p.nama_periode]) }} />} />
        <Table>
          <thead><tr><Th>Klasifikasi</Th><Th className="text-right">Harga / m²</Th><Th>Validasi</Th>{admin && <Th />}</tr></thead>
          <tbody>
            {(hsbgn ?? []).map((h) => (
              <tr key={h.id}>
                <Td>{label(h.klasifikasi_gedung)}</Td>
                <Td className="tabular text-right">
                  <span className="inline-flex items-center justify-end gap-2">
                    {rupiah(h.harga_per_m2)}
                    {admin && (
                      <Modal size="sm" btnSize="sm" variant="ghost" label={`Ubah HSBGN ${label(h.klasifikasi_gedung)}`} trigger={<Pencil className="size-3.5" />} title="Ubah HSBGN per m²" desc={label(h.klasifikasi_gedung)}>
                        <ActionForm action={ubahHsbgn} className="space-y-3">
                          <input type="hidden" name="id" value={h.id} />
                          <Field label="Harga per m²" required><Input name="harga_per_m2" type="number" defaultValue={h.harga_per_m2} required /></Field>
                          <Submit className="w-full">Simpan</Submit>
                        </ActionForm>
                      </Modal>
                    )}
                  </span>
                </Td>
                <Td><StatusValidasi tabel="hsbgn" id={h.id} status={h.status_validasi} admin={admin} /></Td>
                {admin && <Td><Hapus e="hsbgn" row={h} /></Td>}
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}

export async function TabSurvei({ s, admin, peran }: { s: SupabaseClient; admin: boolean; peran: string }) {
  const { aktif } = await periodeAktif(s);
  const [{ data: survei }, { data: kosong }] = await Promise.all([
    s.from("survei_harga").select("*, sumber_daya(nama,satuan), survei_vendor(*), petugas:pengguna!survei_harga_id_petugas_fkey(nama)").order("tanggal", { ascending: false }),
    s.from("sumber_daya").select("kode_sd,nama,satuan,harga_dasar(id_periode)").like("kode_sd", "SRV.%"),
  ]);
  const { data: semuaSd } = await s.from("sumber_daya").select("kode_sd,nama,satuan").order("kode_sd").limit(2000);
  const perlu = (kosong ?? []).filter((k) => !(k.harga_dasar as { id_periode: number }[]).some((h) => h.id_periode === aktif?.id));
  const bisa = peran === "admin" || peran === "user";
  return (
      <div className="space-y-4">
        {bisa && aktif && (
          <div className="flex justify-end">
            <Modal variant="aksen" trigger={<><Plus className="size-4" /> Survei baru</>} title="Survei baru">
              <ActionForm action={buatSurvei} className="space-y-3">
                <input type="hidden" name="id_periode" value={aktif.id} />
                <Field label="Sumber daya" required>
                  <Select name="kode_sd" required defaultValue={perlu[0]?.kode_sd}>
                    {perlu.length > 0 && <optgroup label="Perlu survei">{perlu.map((p) => <option key={p.kode_sd} value={p.kode_sd}>{p.nama} ({p.satuan})</option>)}</optgroup>}
                    <optgroup label="Semua">{(semuaSd ?? []).map((p) => <option key={p.kode_sd} value={p.kode_sd}>{p.kode_sd} · {p.nama} ({p.satuan})</option>)}</optgroup>
                  </Select>
                </Field>
                <Field label="Spesifikasi"><Input name="spesifikasi" /></Field>
                <Field label="Lokasi survei"><Input name="lokasi" defaultValue="Kota Semarang" /></Field>
                <Field label="Tanggal"><Input name="tanggal" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
                <Submit className="w-full">Buat survei</Submit>
              </ActionForm>
            </Modal>
          </div>
        )}
        {perlu.length > 0 && (
          <Alert tone="aksen" title="Sumber daya tanpa harga dasar (perlu survei pasar)">
            {perlu.map((p) => `${p.nama} (${p.satuan})`).join(" · ")}
          </Alert>
        )}
        {(survei ?? []).length === 0 && <Card><Empty title="Belum ada survei harga" desc="Survei dipakai bila HSD belum tersedia: minimal 3 vendor, dinormalisasi tanpa PPN, diambil median." /></Card>}
        {(survei ?? []).map((sv) => {
          const vendor = sv.survei_vendor as { id: number; nama_vendor: string; harga_penawaran: number; satuan: string; termasuk_ppn: boolean; harga_normalisasi: number; kontak: string | null }[];
          const m = median(vendor.map((v) => Number(v.harga_normalisasi)));
          const sd = sv.sumber_daya as unknown as { nama: string; satuan: string };
          return (
            <Card key={sv.id}>
              <CardHeader
                title={<span className="flex flex-wrap items-center gap-2">{sd?.nama} <Badge>{sv.kode_sd}</Badge><Badge tone={toneStatus(sv.status)}>{label(sv.status)}</Badge></span>}
                desc={`v${sv.versi} · ${tanggal(sv.tanggal)} · ${sv.lokasi ?? "—"} · petugas ${(sv.petugas as unknown as { nama: string } | null)?.nama ?? "—"}`}
                action={<div className="text-right"><p className="text-xs text-beton-500">Median</p><p className="tabular font-bold">{m === null ? "—" : `${rupiah(m, 2)}/${sd?.satuan}`}</p></div>}
              />
              {(admin || sv.status === "draft") && bisa && (
                <div className="flex justify-end gap-1 px-4 py-1">
                  <Ubah e="survei" row={sv} />
                  <Hapus e="survei" row={sv} tanya="Hapus survei beserta penawaran vendornya? Harga yang sudah diterapkan tetap ada." />
                </div>
              )}
              {vendor.length > 0 && (
                <Table>
                  <thead><tr><Th>Vendor</Th><Th className="text-right">Penawaran</Th><Th>PPN</Th><Th className="text-right">Normalisasi</Th><Th /></tr></thead>
                  <tbody>{vendor.map((v) => <tr key={v.id}><Td>{v.nama_vendor}<span className="block text-xs text-beton-500">{v.kontak}</span></Td><Td className="tabular text-right">{rupiah(v.harga_penawaran)} / {v.satuan}</Td><Td>{v.termasuk_ppn ? "termasuk" : "belum"}</Td><Td className="tabular text-right">{rupiah(v.harga_normalisasi, 2)}</Td><Td className="text-right">{sv.status === "draft" && bisa && <Hapus e="vendor" row={v} />}</Td></tr>)}</tbody>
                </Table>
              )}
              {sv.status === "draft" && bisa && (
                <div className="flex flex-wrap items-start gap-3 border-t border-beton-100 p-5">
                  <Modal btnSize="sm" variant="outline" trigger={<><Plus className="size-3.5" /> Tambah vendor</>} title="Tambah penawaran vendor" desc={sd?.nama}>
                  <ActionForm action={tambahVendor} className="grid grid-cols-2 gap-3">
                    <input type="hidden" name="id_survei" value={sv.id} />
                    <Field label="Vendor" className="col-span-2"><Input name="nama_vendor" required /></Field>
                    <Field label="Harga"><Input name="harga_penawaran" type="number" step="0.01" required /></Field>
                    <Field label="Satuan"><Input name="satuan" defaultValue={sd?.satuan} required /></Field>
                    <Field label="Faktor konversi" hint="satuan vendor → satuan acuan"><Input name="faktor_konversi" type="number" step="0.0001" defaultValue={1} /></Field>
                    <Field label="Kontak"><Input name="kontak" /></Field>
                    <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="termasuk_ppn" className="size-4" /> Harga termasuk PPN</label>
                    <div className="col-span-2"><Submit className="w-full">Tambah vendor</Submit></div>
                  </ActionForm>
                  </Modal>
                  {admin && (
                    <ActionForm action={terapkanSurvei} className="space-y-2">
                      <input type="hidden" name="id_survei" value={sv.id} />
                      {vendor.length < 3 && <Field label="Alasan vendor < 3"><Input name="alasan_vendor_kurang" /></Field>}
                      <Submit size="sm" variant="aksen" confirm="Terapkan median sebagai harga dasar periode?">Terapkan median ke HSD</Submit>
                      <p className="text-xs text-beton-500">Harga diterapkan ke periode {aktif?.nama_periode} dengan sumber “survei”.</p>
                    </ActionForm>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
  );
}

export async function TabSumber({ s, admin }: { s: SupabaseClient; admin: boolean }) {
  const { data } = await s.from("sumber_acuan").select("*").order("tahun", { ascending: false });
  return (
    <Card>
      <CardHeader title="Sumber acuan" desc="Setiap data acuan menyimpan sumber agar dapat ditelusuri." action={admin && <Tambah e="sumberAcuan" />} />
      <Table>
        <thead><tr><Th>Kode</Th><Th>Dokumen</Th><Th>Judul</Th><Th>Pasal / lampiran</Th>{admin && <Th />}</tr></thead>
        <tbody>
          {(data ?? []).map((r) => (
            <tr key={r.id}>
              <Td className="text-xs font-semibold">{r.kode}</Td>
              <Td className="text-xs">{r.jenis_dokumen}{r.nomor ? ` No. ${r.nomor}` : ""}{r.tahun ? ` (${r.tahun})` : ""}</Td>
              <Td className="max-w-lg whitespace-normal">{r.judul}</Td>
              <Td className="max-w-xs whitespace-normal text-xs">{r.pasal_lampiran ?? "—"}</Td>
              {admin && <Td><Aksi><Ubah e="sumberAcuan" row={r} /><Hapus e="sumberAcuan" row={r} tanya={`Hapus sumber ${r.kode}? Data acuan yang merujuknya kehilangan rujukan.`} /></Aksi></Td>}
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
