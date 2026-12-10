import { Dasar } from "@/components/dasar";
import { Modal } from "@/components/modal";
import Link from "next/link";
import { Check, Lock, Plus, Scale, Trophy } from "lucide-react";
import { wajib } from "@/lib/auth";
import { hitungSesi } from "@/lib/ahp-server";
import { PairwiseForm } from "@/components/pairwise";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Card, CardHeader, Empty, Field, Select, Table, Td, Th, btn, cx, toneStatus, toneTingkat } from "@/components/ui";
import { label, persen, tanggal } from "@/lib/format";
import { aturAlternatif, buatSesi, finalkanSesi, hapusSesi, hitungSimpanSesi, isiOtomatis, simpanPerbandinganTemuan } from "./actions";

export default async function Prioritas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sesi?: string; k?: string; pakar?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profil } = await wajib();
  const lihatSaja = profil.peran === "teknisi";
  const [{ data: sesiList }, { data: model }, { data: pakar }, { data: temuan }] = await Promise.all([
    supabase.from("ahp_sesi").select("*, ahp_model(nama_model,versi)").eq("id_inspeksi", id).order("versi_sesi", { ascending: false }),
    supabase.from("ahp_model").select("id,nama_model,versi").eq("status", "tervalidasi").order("dibuat", { ascending: false }),
    supabase.from("pakar_validasi").select("id,nama").order("nama"),
    supabase.from("v_temuan").select("id,kode,nama_jenis,nama_komponen,nama_area,nama_ruang,kode_tingkat,nama_tingkat,persentase_kerusakan,status_cakupan").eq("id_inspeksi", id).order("id"),
  ]);
  // alamat bisa masih menunjuk sesi yang sudah dihapus, jadi hanya pakai sesi yang memang ada
  const sesiId: number = (sesiList?.find((s) => s.id === Number(sp.sesi)) ?? sesiList?.[0])?.id ?? 0;
  const r = sesiId ? await hitungSesi(supabase, sesiId) : null;
  const { data: altRows } = sesiId ? await supabase.from("ahp_sesi_alternatif").select("*").eq("id_sesi", sesiId).order("urutan_alternatif") : { data: [] as never[] };
  const t = (tid: number) => temuan?.find((x) => x.id === tid);
  const kId = Number(sp.k ?? r?.kriteria[0]?.id ?? 0);
  const pId = Number(sp.pakar ?? pakar?.[0]?.id ?? 0);
  const pk = r?.perKriteria.find((p) => p.kriteria.id === kId);
  const milik = pk?.pakar.find((p) => p.id_pakar === pId);
  const final = r?.sesi.status === "final";
  const dalam = (temuan ?? []).filter((x) => x.status_cakupan === "dalam_cakupan").length;
  const q = (o: Record<string, string | number>) => `?${new URLSearchParams({ sesi: String(sesiId), k: String(kId), pakar: String(pId), ...Object.fromEntries(Object.entries(o).map(([a, b]) => [a, String(b)])) })}`;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Sesi penilaian prioritas"
          desc="Alternatif = temuan dalam cakupan pada inspeksi ini. 0 temuan → tidak ada sesi; 1 temuan → langsung prioritas 1; ≥ 2 temuan → perbandingan berpasangan per kriteria."
        />
        <div className="px-5 pt-4"><Dasar k="ahp" /></div>
        <div className="flex flex-wrap items-end gap-3 p-5">
          {(sesiList ?? []).map((s) => (
            <Link key={s.id} href={`?sesi=${s.id}`} className={cx("rounded-lg border px-3 py-2 text-sm", s.id === sesiId ? "border-zaitun-500 bg-zaitun-50" : "border-beton-200 hover:bg-beton-50")}>
              <span className="font-semibold">Sesi v{s.versi_sesi}</span> <Badge tone={toneStatus(s.status)} className="ml-1">{label(s.status)}</Badge>
              <span className="block text-xs text-beton-500">{(s.ahp_model as unknown as { nama_model: string; versi: number })?.nama_model} v{(s.ahp_model as unknown as { versi: number })?.versi} · {tanggal(s.tanggal)}</span>
            </Link>
          ))}
          {lihatSaja ? null : model?.length ? (
            dalam > 0 ? (
              <Modal size="sm" variant="aksen" trigger={<><Plus className="size-4" /> Buat sesi baru</>} title="Sesi penilaian baru">
                <ActionForm action={buatSesi} className="space-y-3">
                  <input type="hidden" name="id_inspeksi" value={id} />
                  <Field label="Model tervalidasi"><Select name="id_model">{model.map((m) => <option key={m.id} value={m.id}>{m.nama_model} v{m.versi}</option>)}</Select></Field>
                  <Submit variant="aksen" className="w-full">Buat sesi</Submit>
                </ActionForm>
              </Modal>
            ) : <Alert tone="biru">Belum ada temuan dalam cakupan — sesi AHP tidak diperlukan.</Alert>
          ) : <Alert tone="aksen">Belum ada model AHP tervalidasi. Admin perlu memvalidasi model pada menu Model AHP.</Alert>}
        </div>
      </Card>

      {!r ? (
        <Card><Empty icon={<Scale />} title="Belum ada sesi" /></Card>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
            <Card className="min-w-0">
              <CardHeader title="Alternatif temuan" desc={`${r.altIds.length} ikut penilaian`} />
              <Table>
                <thead><tr><Th>#</Th><Th>Temuan</Th><Th>Tingkat</Th><Th className="text-right">%</Th><Th>Ikut</Th></tr></thead>
                <tbody>
                  {(altRows ?? []).map((a) => {
                    const x = t(a.id_temuan);
                    return (
                      <tr key={a.id_temuan} className={cx(!a.status_ikut_penilaian && "opacity-50")}>
                        <Td>A{a.urutan_alternatif}</Td>
                        <Td><Link href={`/app/inspeksi/${id}/temuan/${a.id_temuan}`} className="font-semibold text-zaitun-700 hover:underline">{x?.kode}</Link> <span className="text-sm">{x?.nama_jenis} · {x?.nama_komponen}</span><p className="text-xs text-beton-500">{x?.nama_area}{x?.nama_ruang ? ` / ${x.nama_ruang}` : ""}{a.alasan_dikecualikan ? ` · dikecualikan: ${a.alasan_dikecualikan}` : ""}</p></Td>
                        <Td><Badge tone={toneTingkat(x?.kode_tingkat)}>{x?.nama_tingkat}</Badge></Td>
                        <Td className="tabular text-right">{persen(x?.persentase_kerusakan)}</Td>
                        <Td>
                          {!final && !lihatSaja && (
                            <ActionForm action={aturAlternatif} hideMessage>
                              <input type="hidden" name="id_sesi" value={sesiId} /><input type="hidden" name="id_temuan" value={a.id_temuan} /><input type="hidden" name="id_inspeksi" value={id} />
                              <input type="hidden" name="ikut" value={a.status_ikut_penilaian ? "0" : "1"} />
                              <Submit size="sm" variant="ghost">{a.status_ikut_penilaian ? "Kecualikan" : "Ikutkan"}</Submit>
                            </ActionForm>
                          )}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </Card>
            <Card>
              <CardHeader title="Bobot kriteria (model)" />
              <div className="space-y-2 p-5">
                {r.kriteria.map((k, j) => {
                  const p = r.perKriteria[j];
                  return (
                    <Link key={k.id} href={q({ k: k.id })} className={cx("flex items-center gap-2 rounded-md px-2 py-1.5 text-sm", k.id === kId ? "bg-zaitun-50" : "hover:bg-beton-50")}>
                      <span className="w-32 shrink-0 truncate font-medium">{k.nama}</span>
                      <span className="tabular w-14 text-right">{(r.W[j] * 100).toFixed(1)}%</span>
                      <span className="ml-auto">
                        {r.altIds.length < 2 ? <Badge>n=1</Badge> : p.agregat ? <Badge tone={p.agregat.hasil.konsisten ? "hijau" : "merah"}>CR {p.agregat.hasil.cr.toFixed(3)}</Badge> : <Badge tone="kuning">belum</Badge>}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>

          {r.altIds.length >= 2 && pk && (
            <Card>
              <CardHeader
                title={`Perbandingan temuan terhadap kriteria: ${pk.kriteria.nama}`}
                desc="Pilih temuan yang lebih prioritas ditangani menurut kriteria ini."
                action={
                  <form className="flex gap-2">
                    <input type="hidden" name="sesi" value={sesiId} /><input type="hidden" name="k" value={kId} />
                    <Select name="pakar" defaultValue={pId} className="w-auto">{pakar?.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</Select>
                    <button className={btn("outline")}>Penilai</button>
                  </form>
                }
              />
              <nav aria-label="Pilih kriteria" className="flex flex-wrap items-center gap-2 px-5 pt-4">
                {r.kriteria.map((k, j) => {
                  const lengkap = !!r.perKriteria[j].agregat;
                  return (
                    <Link
                      key={k.id}
                      href={q({ k: k.id })}
                      scroll={false}
                      aria-current={k.id === kId ? "page" : undefined}
                      className={cx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition", k.id === kId ? "border-coklat-800 bg-coklat-800 text-beton-100" : "border-beton-300 text-beton-700 hover:bg-beton-100")}
                    >
                      {lengkap && <Check aria-label="sudah terisi" className="size-3.5" />}
                      {j + 1}. {k.nama}
                    </Link>
                  );
                })}
                <span className="text-xs text-beton-500">{r.perKriteria.filter((p) => p.agregat).length} dari {r.kriteria.length} kriteria terisi</span>
              </nav>
              <div className="p-5">
                {!pakar?.length ? <Alert tone="aksen">Tambahkan data pakar/penilai terlebih dahulu.</Alert> : (
                  <PairwiseForm
                    key={`${sesiId}-${kId}-${pId}`}
                    labels={r.altIds.map((a) => `${t(a)?.kode} · ${t(a)?.nama_jenis} (${t(a)?.nama_komponen})`)}
                    ids={r.altIds}
                    awal={milik?.pasangan ?? []}
                    action={simpanPerbandinganTemuan}
                    hidden={{ id_sesi: sesiId, id_kriteria: kId, id_pakar: pId, id_inspeksi: id }}
                    terkunci={final || lihatSaja}
                    judulKiri="Lebih prioritas"
                  />
                )}
              </div>
            </Card>
          )}

          {r.altIds.length < 2 && !lihatSaja && (
            <Card>
              <CardHeader
                title="Perbandingan temuan belum bisa diisi"
                desc={`Perbandingan butuh minimal 2 temuan, sesi ini hanya memuat ${r.altIds.length}.`}
              />
              <p className="p-5 text-sm text-beton-700">
                Tambahkan temuan di tab <Link href={`/app/inspeksi/${id}/temuan`} className="font-semibold text-zaitun-700 hover:underline">Temuan &amp; rencana</Link>, lalu klik <b>Buat sesi baru</b>. Temuan yang ditambahkan setelah sesi dibuat tidak masuk ke sesi lama. Jika ada temuan yang dikecualikan, klik <b>Ikutkan</b> pada daftar di atas.
              </p>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Sintesis & peringkat prioritas"
              desc="Skor global Sᵢ = Σ Wⱼ · wᵢⱼ"
              action={!final && !lihatSaja && (
                <div className="flex flex-wrap gap-2">
                  <ActionForm action={isiOtomatis}>
                    <input type="hidden" name="id_sesi" value={sesiId} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Submit size="sm" variant="outline">Isi otomatis</Submit>
                  </ActionForm>
                  <ActionForm action={hitungSimpanSesi}>
                    <input type="hidden" name="id_sesi" value={sesiId} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Submit size="sm" variant="aksen" >Hitung & simpan</Submit>
                  </ActionForm>
                  {r.sesi.status === "dihitung" && (
                    <ActionForm action={finalkanSesi}>
                      <input type="hidden" name="id_sesi" value={sesiId} /><input type="hidden" name="id_inspeksi" value={id} />
                      <Submit size="sm" confirm="Finalkan sesi? Penilaian tidak dapat diubah lagi."><Lock className="size-4" /> Finalkan</Submit>
                    </ActionForm>
                  )}
                  <ActionForm action={hapusSesi} hideMessage>
                    <input type="hidden" name="id_sesi" value={sesiId} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Submit size="sm" variant="ghost" className="text-red-600" confirm="Hapus sesi ini?">Hapus sesi</Submit>
                  </ActionForm>
                </div>
              )}
            />
            {r.sintesis ? (
              <Table>
                <thead>
                  <tr><Th>Peringkat</Th><Th>Temuan</Th>{r.kriteria.map((k) => <Th key={k.id} className="text-right">{k.kode}</Th>)}<Th className="text-right">Skor global</Th></tr>
                </thead>
                <tbody>
                  {r.altIds.map((a, idx) => ({ a, idx })).sort((x, y) => r.sintesis!.peringkat[x.idx] - r.sintesis!.peringkat[y.idx]).map(({ a, idx }) => (
                    <tr key={a}>
                      <Td>
                        <span className={cx("inline-grid size-7 place-items-center rounded-md text-sm font-bold", r.sintesis!.peringkat[idx] === 1 ? "bg-aksen-500 text-white" : "bg-beton-100 text-beton-700")}>
                          {r.sintesis!.peringkat[idx]}
                        </span>
                      </Td>
                      <Td><span className="font-semibold">{t(a)?.kode}</span> <span className="text-sm">{t(a)?.nama_jenis} · {t(a)?.nama_komponen}</span></Td>
                      {r.kriteria.map((k, j) => <Td key={k.id} className="tabular text-right text-xs">{r.lokal[j][idx].toFixed(4)}</Td>)}
                      <Td className="tabular text-right font-bold">{r.sintesis!.skor[idx].toFixed(4)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <Empty icon={<Trophy />} title="Sintesis belum dapat dihitung" desc="Lengkapi perbandingan temuan untuk setiap kriteria (minimal satu penilai) hingga CR ≤ 0,10." />
            )}
            {r.sintesis && r.sesi.status === "draft" && <p className="border-t border-beton-100 px-5 py-3 text-xs text-beton-500">Pratinjau — klik “Hitung & simpan” untuk menyimpan hasil.</p>}
          </Card>
        </>
      )}
    </div>
  );
}
