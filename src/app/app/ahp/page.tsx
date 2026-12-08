import { isiAwalAhp } from "@/lib/ahp-awal";
import { Aksi, Hapus, Tambah, Ubah } from "@/components/crud";
import { Pencil, Plus, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/modal";
import Link from "next/link";
import { Scale } from "lucide-react";
import { wajib } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Card, CardHeader, Empty, Field, Input, Select, Table, Tabs, Td, Textarea, Th, PageHeader, toneStatus } from "@/components/ui";
import { label, tanggal } from "@/lib/format";
import { buatModel, simpanPakar, ubahKriteria, validasiKriteria } from "./actions";
import { HapusModel } from "./hapus-model";

export const metadata = { title: "Model AHP" };

export default async function AHP({ searchParams }: { searchParams: Promise<{ tab?: string; divalidasi?: string }> }) {
  const { tab = "model", divalidasi } = await searchParams;
  const { supabase, profil } = await wajib(["admin", "user"]);
  const admin = profil.peran === "admin";
  if (admin) await isiAwalAhp(supabase);
  const [model, kriteria, pakar, validasi, bobot, sesi] = await Promise.all([
    supabase.from("ahp_model").select("*").order("dibuat", { ascending: false }),
    supabase.from("ahp_kriteria").select("*").order("urutan"),
    supabase.from("pakar_validasi").select("*").order("nama"),
    supabase.from("ahp_validasi_kriteria").select("*, pakar_validasi(nama)").order("waktu", { ascending: false }),
    supabase.from("ahp_bobot_kriteria").select("id_model,id_kriteria,bobot"),
    supabase.from("ahp_sesi").select("id_model"),
  ]);
  return (
    <>
      <PageHeader
        title="Analytic Hierarchy Process"
        desc="Tujuan: menentukan prioritas penanganan temuan kerusakan. Kriteria dinilai berpasangan oleh pakar (skala Saaty 1–9), diuji konsistensinya (CR ≤ 0,10), lalu dikunci sebagai model tervalidasi."
      />
      <Tabs active={tab} items={[
        { key: "model", label: "Model & bobot", href: "?tab=model", count: model.data?.length },
        { key: "kriteria", label: "Kriteria", href: "?tab=kriteria", count: kriteria.data?.length },
        { key: "pakar", label: "Pakar validasi", href: "?tab=pakar", count: pakar.data?.length },
      ]} />

      {tab === "model" && (
        <div className="space-y-4">
          {model.data?.some((m) => String(m.id) === divalidasi && m.status === "tervalidasi") && (
            <Alert tone="biru" title="Model berhasil divalidasi">Bobot kriteria terkunci dan siap dipakai pada sesi penilaian. Hasilnya ada pada model yang ditandai di bawah.</Alert>
          )}
          {admin && (
            <div className="flex justify-end">
              <Modal variant="aksen" trigger={<><Plus className="size-4" /> Model baru</>} title="Model baru" desc="Model tervalidasi tidak dapat diubah; perubahan dibuat sebagai versi baru.">
                <ActionForm action={buatModel} className="space-y-3">
                  <Field label="Nama model"><Input name="nama_model" defaultValue="Model Prioritas Penanganan Kerusakan" /></Field>
                  <Field label="Tujuan"><Textarea name="tujuan" defaultValue="Menentukan prioritas penanganan temuan kerusakan komponen arsitektural bangunan gedung." /></Field>
                  <Field label="Salin penilaian dari"><Select name="salin_dari" defaultValue=""><option value="">— kosong —</option>{model.data?.map((m) => <option key={m.id} value={m.id}>{m.nama_model} v{m.versi}</option>)}</Select></Field>
                  <Submit className="w-full">Buat model</Submit>
                </ActionForm>
              </Modal>
            </div>
          )}
          <div className="space-y-4">
            {(model.data ?? []).length === 0 && <Card><Empty icon={<Scale />} title="Belum ada model AHP" desc="Admin membuat model, mencatat penilaian pakar, lalu memvalidasinya." /></Card>}
            {(model.data ?? []).map((m) => {
              const b = (bobot.data ?? []).filter((x) => x.id_model === m.id);
              return (
                <Card key={m.id} className={`transition hover:border-zaitun-300 ${String(m.id) === divalidasi ? "ring-2 ring-zaitun-500" : ""}`}>
                  <Link href={`/app/ahp/${m.id}`} className="block p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{m.nama_model}</span>
                      <Badge tone="biru">v{m.versi}</Badge>
                      <Badge tone={toneStatus(m.status)}>{label(m.status)}</Badge>
                      {m.tanggal_berlaku && <span className="text-xs text-beton-500">berlaku {tanggal(m.tanggal_berlaku)}</span>}
                    </div>
                    {m.tujuan && <p className="mt-1 text-sm text-beton-600">{m.tujuan}</p>}
                    {b.length > 0 && (
                      <div className="mt-3 flex h-3 overflow-hidden rounded-full">
                        {(kriteria.data ?? []).map((k, i) => {
                          const w = Number(b.find((x) => x.id_kriteria === k.id)?.bobot ?? 0);
                          return <div key={k.id} title={`${k.nama}: ${(w * 100).toFixed(2)}%`} style={{ width: `${w * 100}%`, background: ["#5b3a2e", "#b85e2e", "#6b8e5a", "#833f1f", "#abc09d"][i % 5] }} />;
                        })}
                      </div>
                    )}
                    {b.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-beton-600">
                        {(kriteria.data ?? []).map((k) => <span key={k.id}>{k.nama}: <b className="tabular">{(Number(b.find((x) => x.id_kriteria === k.id)?.bobot ?? 0) * 100).toFixed(2)}%</b></span>)}
                      </div>
                    )}
                  </Link>
                  {admin && (
                    <div className="flex justify-end gap-1 border-t border-beton-100 px-3 py-2">
                      <Ubah e="model" row={m} />
                      <HapusModel id={m.id} nama={`${m.nama_model} v${m.versi}`} sesi={sesi.data?.filter((x) => x.id_model === m.id).length} />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === "kriteria" && (
        <div className="space-y-4">
          {admin && <div className="flex justify-end"><Tambah e="kriteria" size="md" tetap={{ urutan: (kriteria.data?.length ?? 0) + 1 }} /></div>}
          <Alert tone="biru">Definisi kriteria mengikuti Tabel 4.15 proposal. Arah preferensi <b>Biaya</b> masih berupa usulan dan perlu ditetapkan pakar. Kriteria terkunci setelah dipakai pada penilaian.</Alert>
          {(kriteria.data ?? []).map((k) => {
            const v = (validasi.data ?? []).filter((x) => x.id_kriteria === k.id);
            return (
              <Card key={k.id}>
                <CardHeader
                  title={<span className="flex items-center gap-2"><Badge tone="biru">{k.kode}</Badge> {k.nama} {k.terkunci && <Badge tone="aksen">Terkunci</Badge>}</span>}
                  action={v[0] ? <Badge tone={toneStatus(v[0].status)}>Validasi: {label(v[0].status)} · {(v[0].pakar_validasi as unknown as { nama: string })?.nama}</Badge> : <Badge tone="aksen">Belum divalidasi pakar</Badge>}
                />
                <div className="space-y-3 p-5 text-sm">
                  <p><b>Definisi:</b> {k.definisi_operasional}</p>
                  <p><b>Indikator:</b> {k.indikator}</p>
                  <p><b>Arah preferensi:</b> {k.arah_preferensi}</p>
                  {v.length > 0 && (
                    <ul className="space-y-1 text-xs text-beton-600">
                      {v.map((x) => <li key={x.id} className="flex items-center gap-1">{tanggal(x.tanggal)} · {(x.pakar_validasi as unknown as { nama: string })?.nama} · <b>{label(x.status)}</b>{x.catatan ? ` — ${x.catatan}` : ""}{admin && <Hapus e="validasiKriteria" row={x} />}</li>)}
                    </ul>
                  )}
                  {admin && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Hapus e="kriteria" row={k} tanya={`Hapus kriteria ${k.nama}? Riwayat validasinya ikut terhapus.`} />
                      {!k.terkunci && (
                        <Modal btnSize="sm" variant="outline" trigger={<><Pencil className="size-3.5" /> Ubah kriteria</>} title={`Ubah kriteria ${k.kode}`}>
                          <ActionForm action={ubahKriteria} className="space-y-3">
                            <input type="hidden" name="id" value={k.id} />
                            <Field label="Nama"><Input name="nama" defaultValue={k.nama} /></Field>
                            <Field label="Definisi operasional"><Textarea name="definisi_operasional" defaultValue={k.definisi_operasional ?? ""} /></Field>
                            <Field label="Indikator"><Textarea name="indikator" rows={2} defaultValue={k.indikator ?? ""} /></Field>
                            <Field label="Arah preferensi"><Textarea name="arah_preferensi" rows={2} defaultValue={k.arah_preferensi ?? ""} /></Field>
                            <Submit className="w-full">Simpan</Submit>
                          </ActionForm>
                        </Modal>
                      )}
                      <Modal btnSize="sm" variant="outline" trigger={<><ShieldCheck className="size-3.5" /> Validasi pakar</>} title={`Validasi pakar · ${k.nama}`}>
                        <ActionForm action={validasiKriteria} className="grid gap-3 sm:grid-cols-2">
                          <input type="hidden" name="id_kriteria" value={k.id} />
                          <Field label="Pakar"><Select name="id_pakar" required>{pakar.data?.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</Select></Field>
                          <Field label="Hasil"><Select name="status"><option value="disetujui">Disetujui</option><option value="perlu_revisi">Perlu revisi</option><option value="tidak_disetujui">Tidak disetujui</option></Select></Field>
                          <Field label="Tanggal"><Input type="date" name="tanggal" defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
                          <Field label="Catatan"><Input name="catatan" /></Field>
                          <div className="sm:col-span-2"><Submit className="w-full">Catat validasi pakar</Submit></div>
                        </ActionForm>
                      </Modal>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "pakar" && (
          <Card>
            <CardHeader
              title="Pakar validasi"
              desc="Pakar tidak memiliki akun; hasil validasi dicatat oleh Admin (proposal Tabel 4.1)."
              action={admin && (
                <Modal btnSize="sm" variant="aksen" trigger={<><Plus className="size-3.5" /> Tambah pakar</>} title="Tambah pakar">
                  <ActionForm action={simpanPakar} className="space-y-3">
                    <Field label="Nama" required><Input name="nama" required /></Field>
                    <Field label="Jabatan"><Input name="jabatan" /></Field>
                    <Field label="Instansi"><Input name="instansi" /></Field>
                    <Field label="Kompetensi"><Input name="kompetensi" placeholder="Ahli bangunan gedung / perawatan" /></Field>
                    <Field label="Pengalaman relevan"><Textarea name="pengalaman_relevan" rows={2} /></Field>
                    <Submit className="w-full">Simpan</Submit>
                  </ActionForm>
                </Modal>
              )}
            />
            {pakar.data?.length ? (
              <Table>
                <thead><tr><Th>Nama</Th><Th>Jabatan / instansi</Th><Th>Kompetensi</Th><Th>Pengalaman</Th>{admin && <Th />}</tr></thead>
                <tbody>
                  {pakar.data.map((p) => (
                    <tr key={p.id}><Td className="font-medium">{p.nama}</Td><Td>{p.jabatan}{p.instansi ? ` · ${p.instansi}` : ""}</Td><Td>{p.kompetensi}</Td><Td className="max-w-xs whitespace-normal text-xs">{p.pengalaman_relevan}</Td>{admin && <Td className="text-right"><Aksi><Ubah e="pakar" row={p} /><Hapus e="pakar" row={p} tanya={`Hapus pakar ${p.nama}?`} /></Aksi></Td>}</tr>
                  ))}
                </tbody>
              </Table>
            ) : <Empty title="Belum ada pakar" />}
          </Card>
      )}
    </>
  );
}
