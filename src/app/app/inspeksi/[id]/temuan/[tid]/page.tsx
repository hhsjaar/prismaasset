import { Dasar } from "@/components/dasar";
import { Aksi, Ubah } from "@/components/crud";
import { Modal } from "@/components/modal";
import { notFound } from "next/navigation";
import { AlertTriangle, Calculator, Camera, ClipboardPen, Pencil, Plus, Trash2, Wand2 } from "lucide-react";
import { wajib } from "@/lib/auth";
import { hargaItems } from "@/lib/harga";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Card, CardHeader, Dl, Empty, Field, Input, Select, Table, Td, Textarea, Th, toneStatus, toneTingkat } from "@/components/ui";
import { angka, label, persen, rupiah, tanggal } from "@/lib/format";
import {
  buatRencana, hapusFoto, hapusPengukuran, hapusQTO, hapusRencana, hapusTemuan, simpanQTO, susunQTO, tambahPengukuran, tambahQTO, ubahRencana, ubahTemuan,
} from "../../../actions";
import { UnggahFoto } from "./unggah-foto";

export default async function DetailTemuan({ params }: { params: Promise<{ id: string; tid: string }> }) {
  const { id, tid } = await params;
  const { supabase, profil } = await wajib();
  const { data: t } = await supabase.from("v_temuan").select("*").eq("id", tid).maybeSingle();
  if (!t || String(t.id_inspeksi) !== id) notFound();
  const teknisi = profil.peran === "teknisi";
  const bolehSahkan = profil.peran === "admin" || profil.boleh_sahkan_rab;
  const [ukur, foto, jenis, tingkat, matriks, rencana, insp, items, metode] = await Promise.all([
    supabase.from("pengukuran_temuan").select("*").eq("id_temuan", tid).order("id"),
    supabase.from("foto_temuan").select("*").eq("id_temuan", tid).order("id"),
    supabase.from("jenis_kerusakan").select("id,nama_jenis").eq("id_komponen", t.id_komponen).order("kode"),
    supabase.from("tingkat_kerusakan").select("id,kode,nama").order("urutan"),
    supabase.from("matriks_metode").select("prioritas,kondisi_penerapan,status_validasi,metode(*)").eq("id_jenis", t.id_jenis).eq("id_tingkat", t.id_tingkat).order("prioritas"),
    supabase.from("rencana_penanganan").select("*, metode(nama_metode,status_validasi), pengesah:pengguna!rencana_penanganan_id_pengesah_fkey(nama)").eq("id_temuan", tid).order("versi", { ascending: false }),
    supabase.from("inspeksi").select("id_periode").eq("id", id).single(),
    supabase.from("item_pekerjaan").select("id,kode,uraian,satuan").order("kode"),
    supabase.from("metode").select("kode_metode,nama_metode").order("kode_metode"),
  ]);
  const urls = foto.data?.length
    ? (await supabase.storage.from("prisma").createSignedUrls(foto.data.map((f) => f.path_file), 3600)).data ?? []
    : [];
  const rencanaAktif = rencana.data?.[0];
  const { data: qto } = rencanaAktif
    ? await supabase.from("v_qto_item").select("*").eq("id_rencana", rencanaAktif.id).order("id")
    : { data: [] as never[] };
  const harga = insp.data?.id_periode && qto?.length ? await hargaItems(supabase, insp.data.id_periode, qto.map((q) => q.id_item)) : new Map();
  const totalEstimasi = (qto ?? []).reduce((s, q) => s + Number(q.volume) * (harga.get(q.id_item)?.hsp ?? 0), 0);
  const rekom = (matriks.data ?? []).map((m) => ({ ...m, metode: m.metode as unknown as { kode_metode: string; nama_metode: string; ringkasan: string; langkah_kerja: string; estimasi_waktu: string; kompetensi: string; pembatasan: string | null; status_validasi: string } }));
  const satuanDasar: Record<string, string> = { luas: "m2", panjang: "m", jumlah: "bh", volume: "m3", tebal: "m", lebar: "m", tinggi: "m" };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-bold text-zaitun-900">{t.kode}</h2>
        <Badge tone={toneTingkat(t.kode_tingkat)}>{t.nama_tingkat}</Badge>
        <Badge tone={toneStatus(t.status_cakupan)}>{label(t.status_cakupan)}</Badge>
        <Badge tone={toneStatus(t.status_validasi)}>Validasi: {label(t.status_validasi)}</Badge>
        {t.indikasi_struktural && <Badge tone="aksen"><AlertTriangle className="size-3" /> Indikasi struktural</Badge>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader
              title="Data temuan"
              desc={`${t.nama_area}${t.nama_ruang ? ` / ${t.nama_ruang}` : ""} · ${t.kelompok_komponen} — ${t.nama_komponen}`}
              action={
                <Modal size="lg" btnSize="sm" variant="outline" trigger={<><Pencil className="size-3.5" /> Ubah</>} title={`Ubah temuan ${t.kode}`}>
                  <ActionForm action={ubahTemuan} className="grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id" value={t.id} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Field label="Jenis"><Select name="id_jenis" defaultValue={t.id_jenis}>{jenis.data?.map((j) => <option key={j.id} value={j.id}>{j.nama_jenis}</option>)}</Select></Field>
                    <Field label="Tingkat"><Select name="id_tingkat" defaultValue={t.id_tingkat}>{tingkat.data?.filter((x) => x.kode !== "TR").map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</Select></Field>
                    <Field label="Keterangan" className="sm:col-span-2"><Textarea name="keterangan" defaultValue={t.keterangan ?? ""} rows={2} /></Field>
                    <Field label="Dugaan penyebab"><Input name="dugaan_penyebab" defaultValue={t.dugaan_penyebab ?? ""} /></Field>
                    <Field label="Catatan teknisi"><Input name="catatan_teknisi" defaultValue={t.catatan_teknisi ?? ""} /></Field>
                    <Field label="Status cakupan">
                      <Select name="status_cakupan" defaultValue={t.status_cakupan}><option value="dalam_cakupan">Dalam cakupan</option><option value="luar_cakupan">Luar cakupan</option><option value="kajian_lanjutan">Kajian lanjutan</option></Select>
                    </Field>
                    {!teknisi && (
                      <Field label="Status validasi">
                        <Select name="status_validasi" defaultValue={t.status_validasi}><option value="belum">Belum</option><option value="terverifikasi">Terverifikasi</option><option value="perlu_revisi">Perlu revisi</option></Select>
                      </Field>
                    )}
                    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="indikasi_struktural" defaultChecked={t.indikasi_struktural} className="size-4 accent-aksen-600" /> Indikasi struktural (otomatis diarahkan ke kajian lanjutan)</label>
                    <div className="sm:col-span-2"><Submit className="w-full">Simpan perubahan</Submit></div>
                  </ActionForm>
                  <ActionForm action={hapusTemuan} className="mt-4 border-t border-beton-100 pt-3">
                    <input type="hidden" name="id" value={t.id} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Submit size="sm" variant="ghost" className="text-red-600" confirm="Hapus temuan beserta pengukuran, foto, dan rencananya?"><Trash2 className="size-4" /> Hapus temuan</Submit>
                  </ActionForm>
                </Modal>
              }
            />
            <div className="p-5">
              <Dl cols={3} items={[
                ["Jenis kerusakan", t.nama_jenis], ["Persentase kerusakan", persen(t.persentase_kerusakan)], ["Dicatat", tanggal(t.dibuat)],
                ["Keterangan", t.keterangan], ["Dugaan penyebab", t.dugaan_penyebab], ["Catatan teknisi", t.catatan_teknisi],
              ]} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Pengukuran"
              desc="Persentase kerusakan = Σ nilai rusak / Σ nilai total × 100% (dimensi luas diutamakan)."
              action={
                <Modal btnSize="sm" variant="outline" trigger={<><Plus className="size-3.5" /> Tambah</>} title="Tambah pengukuran">
                  <ActionForm action={tambahPengukuran} className="grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id_temuan" value={t.id} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Field label="Dimensi"><Select name="nama_dimensi">{Object.keys(satuanDasar).map((d) => <option key={d} value={d}>{label(d)}</option>)}</Select></Field>
                    <Field label="Metode ukur"><Select name="metode_ukur"><option>Meteran</option><option>Laser distance meter</option><option>Hitung unit</option><option>Gambar as-built</option></Select></Field>
                    <Field label="Total"><Input name="nilai_asli" type="number" step="0.0001" min={0} /></Field>
                    <Field label="Rusak" required><Input name="nilai_rusak" type="number" step="0.0001" min={0} required /></Field>
                    <div className="sm:col-span-2"><Submit className="w-full">Tambah</Submit></div>
                  </ActionForm>
                </Modal>
              }
            />
            {ukur.data?.length ? (
              <Table>
                <thead><tr><Th>Dimensi</Th><Th className="text-right">Total</Th><Th className="text-right">Rusak</Th><Th>Satuan</Th><Th>Metode</Th><Th /></tr></thead>
                <tbody>
                  {ukur.data.map((u) => (
                    <tr key={u.id}>
                      <Td>{label(u.nama_dimensi)}</Td><Td className="tabular text-right">{angka(u.nilai_asli, 4)}</Td><Td className="tabular text-right font-semibold">{angka(u.nilai_rusak, 4)}</Td>
                      <Td>{u.satuan}</Td><Td className="text-xs">{u.metode_ukur ?? "—"}</Td>
                      <Td>
                        <Aksi><Ubah e="pengukuran" row={u} />
                        <ActionForm action={hapusPengukuran} hideMessage>
                          <input type="hidden" name="id" value={u.id} /><input type="hidden" name="id_inspeksi" value={id} />
                          <Submit size="sm" variant="ghost" confirm="Hapus pengukuran?"><Trash2 className="size-3.5" /></Submit>
                        </ActionForm>
                        </Aksi>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : <p className="px-5 py-4 text-sm text-beton-500">Belum ada pengukuran.</p>}
          </Card>

          {/* ------------------- Rencana penanganan ------------------- */}
          <Card>
            <CardHeader
              title="Rencana penanganan"
              desc="Metode direkomendasikan dari matriks jenis kerusakan × tingkat kerusakan; status validasi metode ditampilkan."
            />
            {t.status_cakupan !== "dalam_cakupan" && (
              <div className="px-5 pt-4"><Alert tone="aksen" title="Temuan di luar cakupan otomatis">Temuan berstatus {label(t.status_cakupan)} memerlukan kajian teknis lanjutan dan tidak dimasukkan dalam RAB otomatis.</Alert></div>
            )}
            {rencanaAktif ? (
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="biru">Versi {rencanaAktif.versi}</Badge>
                  <Badge tone={toneStatus(rencanaAktif.status_validasi)}>{label(rencanaAktif.status_validasi)}</Badge>
                  <span className="font-semibold">{rencanaAktif.kode_metode} · {(rencanaAktif.metode as unknown as { nama_metode: string } | null)?.nama_metode}</span>
                  {(rencanaAktif.metode as unknown as { status_validasi: string } | null)?.status_validasi !== "disetujui" && <Badge tone="aksen">Metode: usulan</Badge>}
                  {rencanaAktif.tanggal_pengesahan && <span className="text-xs text-beton-500">Disahkan {(rencanaAktif.pengesah as unknown as { nama: string } | null)?.nama} · {tanggal(rencanaAktif.tanggal_pengesahan)}</span>}
                </div>
                {teknisi ? (
                  <>
                    <Dl items={[["Analisis kerusakan", rencanaAktif.analisis_kerusakan], ["Estimasi waktu", rencanaAktif.estimasi_waktu], ["Langkah perbaikan", <span key="l" className="whitespace-pre-line">{rencanaAktif.langkah_perbaikan}</span>], ["Kompetensi", rencanaAktif.kompetensi], ["Masukan teknis", rencanaAktif.masukan_teknisi]]} />
                    <Modal btnSize="sm" trigger={<><ClipboardPen className="size-3.5" /> Beri masukan</>} title="Masukan teknis">
                      <ActionForm action={ubahRencana} className="space-y-3">
                        <input type="hidden" name="id" value={rencanaAktif.id} /><input type="hidden" name="id_inspeksi" value={id} />
                        <Field label="Masukan teknis"><Textarea name="masukan_teknisi" rows={5} defaultValue={rencanaAktif.masukan_teknisi ?? ""} /></Field>
                        <Submit className="w-full">Kirim masukan</Submit>
                      </ActionForm>
                    </Modal>
                  </>
                ) : (
                  <>
                  <Dl items={[["Analisis kerusakan", rencanaAktif.analisis_kerusakan], ["Estimasi waktu", rencanaAktif.estimasi_waktu], ["Langkah perbaikan", <span key="l" className="whitespace-pre-line">{rencanaAktif.langkah_perbaikan}</span>], ["Kompetensi", rencanaAktif.kompetensi], ["Jumlah tenaga", rencanaAktif.jumlah_teknisi], ["Masukan teknisi", rencanaAktif.masukan_teknisi]]} />
                  <Modal size="lg" btnSize="sm" trigger={<><Pencil className="size-3.5" /> Ubah rencana</>} title="Ubah rencana penanganan" desc={`Versi ${rencanaAktif.versi} · ${rencanaAktif.kode_metode}`}>
                  <ActionForm action={ubahRencana} className="grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id" value={rencanaAktif.id} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Field label="Analisis kerusakan" className="sm:col-span-2"><Textarea name="analisis_kerusakan" defaultValue={rencanaAktif.analisis_kerusakan ?? ""} rows={2} /></Field>
                    <Field label="Langkah perbaikan" className="sm:col-span-2"><Textarea name="langkah_perbaikan" defaultValue={rencanaAktif.langkah_perbaikan ?? ""} rows={5} /></Field>
                    <Field label="Estimasi waktu"><Input name="estimasi_waktu" defaultValue={rencanaAktif.estimasi_waktu ?? ""} /></Field>
                    <Field label="Jumlah tenaga"><Input name="jumlah_teknisi" type="number" min={0} defaultValue={rencanaAktif.jumlah_teknisi ?? ""} /></Field>
                    <Field label="Kompetensi" className="sm:col-span-2"><Input name="kompetensi" defaultValue={rencanaAktif.kompetensi ?? ""} /></Field>
                    {rencanaAktif.masukan_teknisi && <div className="sm:col-span-2"><Alert tone="biru" title="Masukan teknisi">{rencanaAktif.masukan_teknisi}</Alert></div>}
                    <Field label="Status" hint={bolehSahkan ? undefined : "Pengesahan hanya oleh User yang ditunjuk pengelola."}>
                      <Select name="status_validasi" defaultValue={rencanaAktif.status_validasi}>
                        <option value="draft">Draft</option><option value="ditinjau">Ditinjau</option><option value="perlu_revisi">Perlu revisi</option>
                        <option value="disetujui" disabled={!bolehSahkan}>Disetujui</option>
                      </Select>
                    </Field>
                    <div className="flex items-end"><Submit className="w-full">Simpan rencana</Submit></div>
                  </ActionForm>
                  </Modal>
                  </>
                )}
              </div>
            ) : <p className="px-5 py-4 text-sm text-beton-500">Belum ada rencana penanganan.</p>}

            {!teknisi && (
              <div className="border-t border-beton-100 px-5 py-3">
                <Modal size="lg" btnSize="sm" variant="aksen" trigger={<><Wand2 className="size-3.5" /> {rencanaAktif ? "Buat versi rencana baru" : "Susun rencana penanganan"}</>} title="Pilih metode penanganan">
                <div className="space-y-3">
                  {rekom.length === 0 && (
                    <ActionForm action={buatRencana} className="space-y-3">
                      <Alert tone="aksen">Matriks belum punya rekomendasi untuk jenis × tingkat ini. Pilih metode dari daftar.</Alert>
                      <input type="hidden" name="id_temuan" value={t.id} /><input type="hidden" name="id_inspeksi" value={id} />
                      <Field label="Metode"><Select name="kode_metode" required>{metode.data?.map((m) => <option key={m.kode_metode} value={m.kode_metode}>{m.kode_metode} · {m.nama_metode}</option>)}</Select></Field>
                      <Submit variant="aksen" className="w-full">Gunakan metode</Submit>
                    </ActionForm>
                  )}
                  {rekom.map((m) => (
                    <ActionForm key={m.metode.kode_metode} action={buatRencana} className="rounded-2xl border border-beton-200 p-4 transition hover:border-zaitun-300">
                      <input type="hidden" name="id_temuan" value={t.id} /><input type="hidden" name="id_inspeksi" value={id} />
                      <input type="hidden" name="kode_metode" value={m.metode.kode_metode} />
                      <input type="hidden" name="langkah_perbaikan" value={m.metode.langkah_kerja ?? ""} />
                      <input type="hidden" name="estimasi_waktu" value={m.metode.estimasi_waktu ?? ""} />
                      <input type="hidden" name="kompetensi" value={m.metode.kompetensi ?? ""} />
                      <input type="hidden" name="analisis_kerusakan" value={`${t.nama_jenis} pada ${t.nama_komponen}, tingkat ${t.nama_tingkat} (${persen(t.persentase_kerusakan)}).`} />
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2 font-semibold">
                            <Badge tone="biru">Prioritas {m.prioritas}</Badge> {m.metode.kode_metode} · {m.metode.nama_metode}
                            <Badge tone={toneStatus(m.metode.status_validasi)}>{label(m.metode.status_validasi)}</Badge>
                          </p>
                          <p className="mt-1 text-sm text-beton-600">{m.metode.ringkasan}</p>
                          {m.metode.pembatasan && <p className="mt-1 text-xs text-aksen-700">Batasan: {m.metode.pembatasan}</p>}
                          {m.kondisi_penerapan && <p className="mt-1 text-xs text-beton-500">{m.kondisi_penerapan}</p>}
                        </div>
                        <Submit size="sm" variant="aksen"><Wand2 className="size-4" /> Gunakan metode</Submit>
                      </div>
                    </ActionForm>
                  ))}
                </div>
                </Modal>
              </div>
            )}
            {!teknisi && rencana.data && rencana.data.length > 1 && (
              <div className="border-t border-beton-100 px-5 py-3 text-xs text-beton-500">
                Riwayat versi: {rencana.data.slice(1).map((r) => `v${r.versi} ${r.kode_metode} (${label(r.status_validasi)})`).join(" · ")}
              </div>
            )}
            {!teknisi && rencanaAktif && rencanaAktif.status_validasi !== "disetujui" && (
              <ActionForm action={hapusRencana} className="border-t border-beton-100 px-5 py-2" hideMessage>
                <input type="hidden" name="id" value={rencanaAktif.id} /><input type="hidden" name="id_inspeksi" value={id} />
                <Submit size="sm" variant="ghost" className="text-red-600" confirm="Hapus versi rencana ini beserta QTO-nya?"><Trash2 className="size-3.5" /> Hapus versi ini</Submit>
              </ActionForm>
            )}
          </Card>

          {/* ------------------- QTO ------------------- */}
          {rencanaAktif && (
            <Card>
              <CardHeader
                title="Quantity take-off (QTO)"
                desc="Q = D × f. Dimensi dasar diambil dari pengukuran temuan sesuai dasar volume item metode; perubahan manual wajib disertai keterangan."
                action={!teknisi && (
                  <ActionForm action={susunQTO} hideMessage={false}>
                    <input type="hidden" name="id_rencana" value={rencanaAktif.id} /><input type="hidden" name="id_inspeksi" value={id} />
                    <Submit size="sm" variant="aksen"><Calculator className="size-4" /> Susun dari metode</Submit>
                  </ActionForm>
                )}
              />
              <div className="px-5 pt-3"><Dasar k="qto" /></div>
              {qto?.length ? (
                <div className="divide-y divide-beton-100">
                  {qto.map((q) => {
                    const h = harga.get(q.id_item);
                    return (
                      <div key={q.id} className="px-5 py-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-medium"><span className="text-xs text-beton-500">{q.kode_item}</span> {q.uraian}</p>
                          <p className="tabular text-sm">
                            {angka(q.volume, 4)} {q.satuan} × {h?.hsp != null ? rupiah(h.hsp) : <Badge tone="merah">harga belum lengkap</Badge>}
                            {h?.hsp != null && <b className="ml-2">= {rupiah(Number(q.volume) * h.hsp)}</b>}
                          </p>
                        </div>
                        {q.formula_volume && <p className="mt-0.5 text-xs text-beton-500">Rumus: {q.formula_volume}</p>}
                        {q.keterangan && <p className="mt-0.5 text-xs text-beton-500">{q.keterangan}</p>}
                        {!teknisi && (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Modal btnSize="sm" variant="outline" trigger={<><Pencil className="size-3.5" /> Ubah volume</>} title={q.uraian} desc={`${q.kode_item} · Q = D × f`}>
                              <ActionForm action={simpanQTO} className="grid gap-3 sm:grid-cols-3">
                                <input type="hidden" name="id" value={q.id} /><input type="hidden" name="id_inspeksi" value={id} />
                                <Field label="Ambil dimensi dari pengukuran" className="sm:col-span-full">
                                  <Select name="id_pengukuran" defaultValue={q.id_pengukuran ?? ""}>
                                    <option value="">Isi sendiri</option>
                                    {ukur.data?.map((u) => <option key={u.id} value={u.id}>{label(u.nama_dimensi)} rusak: {angka(u.nilai_rusak, 4)} {u.satuan}</option>)}
                                  </Select>
                                </Field>
                                <Field label="Dimensi (bila isi sendiri)"><Input name="dimensi_dasar" type="number" inputMode="decimal" step="0.0001" min={0} defaultValue={q.dimensi_dasar} /></Field>
                                <Field label="Dasar angka"><Select name="keterangan"><option>Hasil ukur lapangan</option><option>Gambar as-built</option><option>Hitung unit</option><option>Perkiraan teknisi</option></Select></Field>
                                <Field label="Faktor f"><Input name="faktor" type="number" step="0.0001" min={0.0001} defaultValue={q.faktor} /></Field>
                                <div className="sm:col-span-3"><Submit className="w-full">Simpan</Submit></div>
                              </ActionForm>
                            </Modal>
                            <ActionForm action={hapusQTO} hideMessage>
                              <input type="hidden" name="id" value={q.id} /><input type="hidden" name="id_inspeksi" value={id} />
                              <Submit size="sm" variant="ghost" confirm="Hapus baris QTO ini?"><Trash2 className="size-3.5" /> Hapus</Submit>
                            </ActionForm>
                          </div>
                        )}
                        {h && !h.lengkap && h.kurang.length > 0 && <p className="mt-1 text-xs text-red-600">Harga dasar belum tersedia: {h.kurang.join(", ")} — lengkapi melalui survei harga.</p>}
                      </div>
                    );
                  })}
                  <div className="flex justify-between bg-beton-50 px-5 py-3 text-sm">
                    <span className="font-semibold">Estimasi biaya langsung + BU (sebelum PPN)</span>
                    <b className="tabular">{rupiah(totalEstimasi)}</b>
                  </div>
                </div>
              ) : <Empty title="QTO belum disusun" desc="Klik “Susun dari metode” untuk membentuk daftar volume pekerjaan." />}
              {!teknisi && (
                <div className="border-t border-beton-100 px-5 py-3">
                  <Modal btnSize="sm" variant="outline" trigger={<><Plus className="size-3.5" /> Tambah item manual</>} title="Tambah item pekerjaan manual">
                    <ActionForm action={tambahQTO} className="grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id_rencana" value={rencanaAktif.id} /><input type="hidden" name="id_inspeksi" value={id} />
                      <Field label="Item pekerjaan" className="sm:col-span-2"><Select name="id_item">{items.data?.map((it) => <option key={it.id} value={it.id}>{it.kode} · {it.uraian} ({it.satuan})</option>)}</Select></Field>
                      <Field label="Ambil dimensi dari pengukuran" className="sm:col-span-full">
                                  <Select name="id_pengukuran" defaultValue={ukur.data?.[0]?.id ?? ""}>
                                    <option value="">Isi sendiri</option>
                                    {ukur.data?.map((u) => <option key={u.id} value={u.id}>{label(u.nama_dimensi)} rusak: {angka(u.nilai_rusak, 4)} {u.satuan}</option>)}
                                  </Select>
                                </Field>
                                <Field label="Dimensi (bila isi sendiri)"><Input name="dimensi_dasar" type="number" inputMode="decimal" step="0.0001" min={0} defaultValue="" /></Field>
                                <Field label="Dasar angka"><Select name="keterangan"><option>Hasil ukur lapangan</option><option>Gambar as-built</option><option>Hitung unit</option><option>Perkiraan teknisi</option></Select></Field>
                      <Field label="Faktor f"><Input name="faktor" type="number" step="0.0001" min={0.0001} defaultValue={1} /></Field>
                      <div className="sm:col-span-2"><Submit className="w-full">Tambah</Submit></div>
                    </ActionForm>
                  </Modal>
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Foto kondisi"
              desc={`${foto.data?.length ?? 0} foto`}
              action={
                <Modal size="sm" btnSize="sm" variant="outline" trigger={<><Camera className="size-3.5" /> Unggah</>} title="Unggah foto">
                  <UnggahFoto idInspeksi={Number(id)} idTemuan={t.id} />
                </Modal>
              }
            />
            <div className="space-y-4 p-5">
              {foto.data?.length ? (
                <div className="grid grid-cols-2 gap-3">
                  {foto.data.map((f, i) => (
                    <figure key={f.id} className="group relative overflow-hidden rounded-lg border border-beton-200">
                      {urls[i]?.signedUrl && (
                        <a href={urls[i].signedUrl} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={urls[i].signedUrl} alt={f.keterangan ?? "Foto temuan"} className="aspect-square w-full object-cover" />
                        </a>
                      )}
                      <figcaption className="flex items-center justify-between gap-1 p-1.5 text-[11px] leading-tight text-beton-600"><span>{label(f.jenis_foto)}{f.keterangan ? ` · ${f.keterangan}` : ""}</span><Ubah e="foto" row={f} /></figcaption>
                      <ActionForm action={hapusFoto} hideMessage className="absolute right-1 top-1 opacity-0 transition group-hover:opacity-100">
                        <input type="hidden" name="id" value={f.id} /><input type="hidden" name="id_inspeksi" value={id} />
                        <Submit size="sm" variant="danger" confirm="Hapus foto?"><Trash2 className="size-3" /></Submit>
                      </ActionForm>
                    </figure>
                  ))}
                </div>
              ) : <p className="text-sm text-beton-500">Belum ada foto.</p>}
            </div>
          </Card>
          {rekom[0] && (
            <Card>
              <CardHeader title="Acuan metode utama" desc={`${rekom[0].metode.kode_metode} · ${label(rekom[0].metode.status_validasi)}`} />
              <div className="space-y-2 p-5 text-sm">
                <p className="font-semibold">{rekom[0].metode.nama_metode}</p>
                <p className="whitespace-pre-line text-beton-700">{rekom[0].metode.langkah_kerja}</p>
                <p className="text-xs text-beton-500">Estimasi: {rekom[0].metode.estimasi_waktu} · {rekom[0].metode.kompetensi}</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
