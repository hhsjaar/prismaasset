import { Modal } from "@/components/modal";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Dl, Empty, Field, Input, PageHeader, Select, Table, Tabs, Td, Th, toneStatus } from "@/components/ui";
import { angka, label, tanggal } from "@/lib/format";
import { FieldsGedung } from "../form-gedung";
import { hapusBaris, tambahArea, tambahPenugasan, tambahRuang, ubahGedung, ubahStatusPenugasan } from "../actions";

const KATEGORI: Record<string, string> = { sarusun: "Sarusun", privat: "Privat", semi_privat: "Semi Privat", publik: "Publik", lainnya: "Lainnya" };
const JENIS_AREA = ["tower", "lantai", "unit", "koridor", "tangga", "atap", "fasad", "lainnya"];

export default async function DetailGedung({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const tab = (await searchParams).tab ?? "area";
  const { supabase, profil } = await wajib();
  const admin = profil.peran === "admin";
  const { data: g } = await supabase.from("gedung").select("*").eq("id", id).maybeSingle();
  if (!g) notFound();
  const [area, ruang, tugas, insp, pengguna] = await Promise.all([
    supabase.from("area_bangunan").select("*").eq("id_gedung", id).order("kode_area"),
    supabase.from("ruang").select("*, area_bangunan!inner(id_gedung,kode_area)").eq("area_bangunan.id_gedung", id).order("kode_ruang"),
    admin ? supabase.from("penugasan_pengguna").select("*, pengguna(nama,email,peran)").eq("id_gedung", id).order("tanggal_mulai", { ascending: false }) : Promise.resolve({ data: [] as never[] }),
    supabase.from("inspeksi").select("id,kode,tanggal,status,jenis_inspeksi").eq("id_gedung", id).order("tanggal", { ascending: false }),
    admin ? supabase.from("pengguna").select("id,nama,email,peran").eq("aktif", true).neq("peran", "admin").order("nama") : Promise.resolve({ data: [] as never[] }),
  ]);
  const areas = area.data ?? [];
  const tabs = [
    { key: "area", label: "Area & ruang", href: `?tab=area`, count: areas.length },
    { key: "inspeksi", label: "Riwayat inspeksi", href: `?tab=inspeksi`, count: insp.data?.length ?? 0 },
    { key: "info", label: "Informasi", href: `?tab=info` },
    ...(admin ? [{ key: "penugasan", label: "Penugasan", href: `?tab=penugasan`, count: tugas.data?.length ?? 0 }] : []),
  ];

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/app/gedung", label: "Gedung" }, { label: g.kode_gedung }]}
        title={g.nama_gedung}
        desc={`${g.alamat ?? ""}${g.alamat ? " · " : ""}${g.jumlah_lantai} lantai · ${angka(g.luas_lantai_m2)} m² · ${label(g.klasifikasi)}`}
      />
      <Tabs items={tabs} active={tab} />

      {tab === "info" && (
        <Card>
          <CardHeader
            title="Informasi gedung"
            action={admin && (
              <Modal size="lg" btnSize="sm" trigger={<><Pencil className="size-3.5" /> Ubah</>} title="Ubah data gedung">
                <ActionForm action={ubahGedung}>
                  <input type="hidden" name="id" value={g.id} />
                  <FieldsGedung g={g} />
                  <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" name="aktif" defaultChecked={g.aktif} className="size-4 accent-biru-700" /> Gedung aktif</label>
                  <div className="mt-5"><Submit className="w-full">Simpan perubahan</Submit></div>
                </ActionForm>
              </Modal>
            )}
          />
          <div className="p-5">
            <Dl cols={3} items={[
              ["Kode", g.kode_gedung], ["Fungsi", g.fungsi], ["Jenis hunian", label(g.jenis_hunian)],
              ["Klasifikasi", label(g.klasifikasi)], ["Jumlah lantai", g.jumlah_lantai], ["Luas lantai", `${angka(g.luas_lantai_m2)} m²`],
              ["Tahun dibangun", g.tahun_dibangun], ["Pengelola", g.pengelola], ["Catatan", g.catatan],
            ]} />
          </div>
        </Card>
      )}

      {tab === "area" && (
        <div className="space-y-4">
          {admin && (
            <div className="flex flex-wrap justify-end gap-2">
              {areas.length > 0 && (
                <Modal variant="outline" trigger={<><Plus className="size-4" /> Tambah ruang</>} title="Tambah ruang">
                  <ActionForm action={tambahRuang} className="space-y-3">
                    <input type="hidden" name="id_gedung" value={g.id} />
                    <Field label="Area" required><Select name="id_area" required>{areas.map((a) => <option key={a.id} value={a.id}>{a.kode_area} · {a.nama_area}</option>)}</Select></Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Kode" required><Input name="kode_ruang" required placeholder="R-201" /></Field>
                      <Field label="Lantai"><Input name="lantai" /></Field>
                    </div>
                    <Field label="Nama ruang" required><Input name="nama_ruang" required /></Field>
                    <Field label="Fungsi" required><Input name="fungsi" required placeholder="Koridor / Kamar mandi / Ruang tamu" /></Field>
                    <Submit className="w-full">Tambah ruang</Submit>
                  </ActionForm>
                </Modal>
              )}
              <Modal variant="aksen" trigger={<><Plus className="size-4" /> Tambah area</>} title="Tambah area">
                <ActionForm action={tambahArea} className="space-y-3">
                  <input type="hidden" name="id_gedung" value={g.id} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Kode" required><Input name="kode_area" required placeholder="T1-L2" /></Field>
                    <Field label="Lantai"><Input name="lantai" placeholder="2" /></Field>
                  </div>
                  <Field label="Nama area" required><Input name="nama_area" required placeholder="Tower 1 Lantai 2" /></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Jenis"><Select name="jenis_area" defaultValue="lantai">{JENIS_AREA.map((j) => <option key={j} value={j}>{label(j)}</option>)}</Select></Field>
                    <Field label="Kategori objek"><Select name="kategori_objek" defaultValue="publik">{Object.entries(KATEGORI).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Tower"><Input name="tower" /></Field>
                    <Field label="No. unit"><Input name="nomor_unit" /></Field>
                  </div>
                  <Field label="Area induk"><Select name="id_area_induk" defaultValue=""><option value="">—</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.kode_area} · {a.nama_area}</option>)}</Select></Field>
                  <Submit className="w-full">Tambah area</Submit>
                </ActionForm>
              </Modal>
            </div>
          )}
            {areas.length === 0 && <Card><Empty title="Belum ada area" desc="Area dapat berupa tower, lantai, unit sarusun, koridor, tangga, atap, atau fasad." /></Card>}
            {areas.map((a) => {
              const rs = (ruang.data ?? []).filter((r) => r.id_area === a.id);
              return (
                <Card key={a.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-beton-100 px-5 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="biru">{a.kode_area}</Badge>
                      <span className="font-semibold">{a.nama_area}</span>
                      <Badge>{label(a.jenis_area)}</Badge>
                      <Badge tone="netral">{KATEGORI[a.kategori_objek] ?? label(a.kategori_objek)}</Badge>
                      {a.lantai && <span className="text-xs text-beton-500">Lantai {a.lantai}</span>}
                    </div>
                    {admin && (
                      <ActionForm action={hapusBaris} hideMessage>
                        <input type="hidden" name="tabel" value="area_bangunan" /><input type="hidden" name="id" value={a.id} /><input type="hidden" name="id_gedung" value={g.id} />
                        <Submit variant="ghost" size="sm" confirm={`Hapus area ${a.kode_area} beserta ruangnya?`}><Trash2 className="size-4" /></Submit>
                      </ActionForm>
                    )}
                  </div>
                  <div className="px-5 py-3">
                    {rs.length ? (
                      <div className="flex flex-wrap gap-2">
                        {rs.map((r) => (
                          <span key={r.id} className="inline-flex items-center gap-1.5 rounded-md bg-beton-100 px-2.5 py-1 text-xs">
                            <b>{r.kode_ruang}</b> {r.nama_ruang} <span className="text-beton-500">· {r.fungsi}</span>
                            {admin && (
                              <ActionForm action={hapusBaris} hideMessage className="inline">
                                <input type="hidden" name="tabel" value="ruang" /><input type="hidden" name="id" value={r.id} /><input type="hidden" name="id_gedung" value={g.id} />
                                <button className="text-beton-400 hover:text-red-600" aria-label="Hapus ruang">×</button>
                              </ActionForm>
                            )}
                          </span>
                        ))}
                      </div>
                    ) : <p className="text-xs text-beton-500">Belum ada ruang (opsional — pemeriksaan dapat dilakukan pada tingkat area).</p>}
                  </div>
                </Card>
              );
            })}
        </div>
      )}

      {tab === "inspeksi" && (
        <Card>
          {insp.data?.length ? (
            <Table>
              <thead><tr><Th>Kode</Th><Th>Tanggal</Th><Th>Jenis</Th><Th>Status</Th></tr></thead>
              <tbody>
                {insp.data.map((i) => (
                  <tr key={i.id} className="hover:bg-beton-50">
                    <Td><Link className="font-semibold text-biru-700 hover:underline" href={`/app/inspeksi/${i.id}`}>{i.kode}</Link></Td>
                    <Td>{tanggal(i.tanggal)}</Td><Td>{label(i.jenis_inspeksi)}</Td>
                    <Td><Badge tone={toneStatus(i.status)}>{label(i.status)}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <Empty title="Belum ada inspeksi untuk gedung ini" />}
        </Card>
      )}

      {tab === "penugasan" && admin && (
          <Card>
            <CardHeader
              title="Penugasan pengguna"
              desc="User dan Teknisi hanya dapat mengakses gedung dengan penugasan aktif."
              action={
                <Modal size="sm" btnSize="sm" variant="aksen" trigger={<><Plus className="size-3.5" /> Tugaskan</>} title="Tugaskan pengguna">
                  <ActionForm action={tambahPenugasan} className="space-y-3">
                    <input type="hidden" name="id_gedung" value={g.id} />
                    <Field label="Pengguna aktif" required>
                      <Select name="id_pengguna" required>
                        {(pengguna.data ?? []).map((u) => <option key={u.id} value={u.id}>{u.nama} ({label(u.peran)})</option>)}
                      </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Mulai"><Input type="date" name="tanggal_mulai" defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
                      <Field label="Selesai"><Input type="date" name="tanggal_selesai" /></Field>
                    </div>
                    <Submit className="w-full">Tugaskan</Submit>
                  </ActionForm>
                </Modal>
              }
            />
            {tugas.data?.length ? (
              <Table>
                <thead><tr><Th>Pengguna</Th><Th>Peran</Th><Th>Periode</Th><Th>Status</Th><Th /></tr></thead>
                <tbody>
                  {tugas.data.map((t) => {
                    const u = t.pengguna as unknown as { nama: string; email: string; peran: string };
                    return (
                      <tr key={`${t.id_pengguna}${t.tanggal_mulai}`}>
                        <Td><p className="font-medium">{u?.nama}</p><p className="text-xs text-beton-500">{u?.email}</p></Td>
                        <Td>{label(u?.peran)}</Td>
                        <Td className="text-xs">{tanggal(t.tanggal_mulai)} – {t.tanggal_selesai ? tanggal(t.tanggal_selesai) : "sekarang"}</Td>
                        <Td><Badge tone={toneStatus(t.status)}>{label(t.status)}</Badge></Td>
                        <Td>
                          <ActionForm action={ubahStatusPenugasan} hideMessage>
                            <input type="hidden" name="id_pengguna" value={t.id_pengguna} /><input type="hidden" name="id_gedung" value={g.id} /><input type="hidden" name="tanggal_mulai" value={t.tanggal_mulai} />
                            <input type="hidden" name="status" value={t.status === "aktif" ? "nonaktif" : "aktif"} />
                            <Submit variant="outline" size="sm">{t.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}</Submit>
                          </ActionForm>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            ) : <Empty title="Belum ada penugasan" />}
          </Card>
      )}
    </>
  );
}
