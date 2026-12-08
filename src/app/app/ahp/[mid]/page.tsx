import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { wajib } from "@/lib/auth";
import { hitungModel } from "@/lib/ahp-server";
import { PairwiseForm } from "@/components/pairwise";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Badge, Card, CardHeader, PageHeader, Select, Table, Td, Th, btn, toneStatus } from "@/components/ui";
import { label } from "@/lib/format";
import { simpanPerbandinganKriteria, ubahStatusModel, validasiModel } from "../actions";
import { HapusModel } from "../hapus-model";
import { MatriksTabel } from "@/components/matriks";

export default async function Model({ params, searchParams }: { params: Promise<{ mid: string }>; searchParams: Promise<{ pakar?: string }> }) {
  const { mid } = await params;
  const sp = await searchParams;
  const { supabase, profil } = await wajib(["admin", "user"]);
  const admin = profil.peran === "admin";
  const { data: m } = await supabase.from("ahp_model").select("*").eq("id", mid).maybeSingle();
  if (!m) notFound();
  const [{ data: pakar }, r, { count: jumlahSesi }] = await Promise.all([
    supabase.from("pakar_validasi").select("id,nama").order("nama"),
    hitungModel(supabase, m.id),
    supabase.from("ahp_sesi").select("id", { count: "exact", head: true }).eq("id_model", m.id),
  ]);
  const idPakar = Number(sp.pakar ?? pakar?.[0]?.id ?? 0);
  const milik = r.pakar.find((p) => p.id_pakar === idPakar);
  const terkunci = m.status !== "draft" || !admin;
  const labels = r.kriteria.map((k) => k.nama as string);
  const namaPakar = (id: number) => pakar?.find((p) => p.id === id)?.nama ?? `Pakar #${id}`;

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/app/ahp", label: "Model AHP" }, { label: `${m.nama_model} v${m.versi}` }]}
        title={<span className="flex flex-wrap items-center gap-3">{m.nama_model} <Badge tone="biru">v{m.versi}</Badge><Badge tone={toneStatus(m.status)}>{label(m.status)}</Badge></span>}
        desc={m.tujuan}
        action={admin && (
          <>
            {m.status === "tervalidasi" && (
              <ActionForm action={ubahStatusModel} hideMessage>
                <input type="hidden" name="id_model" value={m.id} /><input type="hidden" name="status" value="nonaktif" />
                <Submit variant="outline" confirm="Nonaktifkan model? Sesi baru tidak dapat memakai model ini.">Nonaktifkan</Submit>
              </ActionForm>
            )}
            <HapusModel id={m.id} nama={`${m.nama_model} v${m.versi}`} sesi={jumlahSesi ?? 0} />
          </>
        )}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <Card>
          <CardHeader
            title="Penilaian berpasangan antar-kriteria"
            desc="Pilih angka di sisi kriteria yang dinilai lebih penting. Matriks resiprokal dibentuk otomatis."
            action={
              <form className="flex gap-2">
                <Select name="pakar" defaultValue={idPakar} className="w-auto">{pakar?.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</Select>
                <button className={btn("outline", "md")}>Pilih</button>
              </form>
            }
          />
          <div className="p-5">
            {!pakar?.length ? (
              <Alert tone="aksen">Tambahkan data pakar terlebih dahulu pada menu Model AHP → Pakar validasi.</Alert>
            ) : (
              <PairwiseForm
                key={idPakar}
                labels={labels}
                ids={r.ids}
                awal={milik?.pasangan ?? []}
                action={simpanPerbandinganKriteria}
                hidden={{ id_model: m.id, id_pakar: idPakar }}
                terkunci={terkunci}
                catatan={terkunci ? "Model sudah tervalidasi / hanya-baca. Buat versi baru untuk mengubah penilaian." : `Penilai: ${namaPakar(idPakar)}`}
              />
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Uji konsistensi per pakar" />
            {r.pakar.length ? (
              <Table>
                <thead><tr><Th>Pakar</Th><Th className="text-right">λmaks</Th><Th className="text-right">CR</Th><Th>Status</Th></tr></thead>
                <tbody>
                  {r.pakar.map((p) => (
                    <tr key={p.id_pakar}>
                      <Td>{namaPakar(p.id_pakar)}</Td>
                      <Td className="tabular text-right">{p.hasil ? p.hasil.lambdaMaks.toFixed(4) : "—"}</Td>
                      <Td className="tabular text-right">{p.hasil ? p.hasil.cr.toFixed(4) : "—"}</Td>
                      <Td>{p.hasil ? <Badge tone={toneStatus(p.hasil.status)}>{label(p.hasil.status)}</Badge> : <Badge tone="kuning">Belum lengkap</Badge>}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : <p className="p-5 text-sm text-beton-500">Belum ada penilaian.</p>}
          </Card>
          {r.agregat && (
            <Card>
              <CardHeader title="Bobot kriteria (agregat)" desc={`Rata-rata geometrik ${r.pakar.filter((p) => p.lengkap).length} pakar`} />
              <div className="space-y-2 p-5">
                {r.kriteria.map((k, i) => (
                  <div key={k.id} className="flex items-center gap-2 text-sm">
                    <span className="w-36 shrink-0 truncate">{k.nama}</span>
                    <div className="h-2 flex-1 rounded-full bg-beton-200"><div className="h-full rounded-full bg-zaitun-700" style={{ width: `${r.agregat!.hasil.bobot[i] * 100}%` }} /></div>
                    <span className="tabular w-16 text-right font-semibold">{(r.agregat!.hasil.bobot[i] * 100).toFixed(2)}%</span>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2 pt-2">
                  <Badge>λmaks {r.agregat.hasil.lambdaMaks.toFixed(4)}</Badge>
                  <Badge>CI {r.agregat.hasil.ci.toFixed(4)}</Badge>
                  <Badge>RI {r.agregat.hasil.ri}</Badge>
                  <Badge tone={r.agregat.hasil.konsisten ? "hijau" : "merah"}>CR {r.agregat.hasil.cr.toFixed(4)}</Badge>
                </div>
              </div>
              <div className="border-t border-beton-100 p-5">
                <MatriksTabel labels={r.kriteria.map((k) => k.kode as string)} A={r.agregat.A} />
              </div>
              {admin && m.status === "draft" && (
                <ActionForm action={validasiModel} className="border-t border-beton-100 p-5">
                  <input type="hidden" name="id_model" value={m.id} />
                  <Submit variant="aksen" className="w-full" confirm="Validasi model? Bobot dan penilaian akan dikunci."><CheckCircle2 className="size-4" /> Validasi & kunci model</Submit>
                </ActionForm>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
