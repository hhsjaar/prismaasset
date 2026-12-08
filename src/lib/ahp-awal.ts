import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hitungModel } from "@/lib/ahp-server";
import { KRITERIA_AWAL, MODEL_AWAL, PENILAI_SISTEM, PERBANDINGAN_AWAL, TUJUAN_MODEL_AWAL } from "@/lib/ahp-aturan";

/** Isi kriteria, penilai sistem, dan model awal bila masih kosong. Hanya dipanggil untuk Admin (RLS). */
export async function isiAwalAhp(s: SupabaseClient) {
  const hitung = (t: string) => s.from(t).select("id", { count: "exact", head: true });
  const [k, m, p] = await Promise.all([hitung("ahp_kriteria"), hitung("ahp_model"), hitung("pakar_validasi").eq("nama", PENILAI_SISTEM)]);
  const kosong = k.count === 0 || m.count === 0;
  if (!kosong && p.count) return;

  if (kosong) await s.from("ahp_kriteria").upsert(KRITERIA_AWAL, { onConflict: "kode", ignoreDuplicates: true });
  let { data: penilai } = await s.from("pakar_validasi").select("id").eq("nama", PENILAI_SISTEM).limit(1).maybeSingle();
  if (!penilai) ({ data: penilai } = await s.from("pakar_validasi").insert({ nama: PENILAI_SISTEM, jabatan: "Perhitungan otomatis aplikasi" }).select("id").single());
  if (!penilai || !kosong) return;

  const { data: kriteria } = await s.from("ahp_kriteria").select("id,kode,terkunci");
  const id = new Map((kriteria ?? []).map((x) => [x.kode as string, x.id as number]));
  const { data: model } = await s.from("ahp_model").insert({ nama_model: MODEL_AWAL, tujuan: TUJUAN_MODEL_AWAL }).select("id").single();
  if (!model) return; // sudah ada (nama + versi unik)
  const batal = () => s.from("ahp_model").delete().eq("id", model.id);

  const pk = await s.from("ahp_perbandingan_kriteria").insert(
    PERBANDINGAN_AWAL.map(([i, j, a, b]) => ({ id_model: model.id, id_pakar: penilai!.id, kriteria_i: id.get(i), kriteria_j: id.get(j), nilai_pembilang: a, nilai_penyebut: b })),
  );
  // penilaian otomatis tidak boleh mengunci definisi kriteria sebelum divalidasi pakar
  const bebas = (kriteria ?? []).filter((x) => !x.terkunci).map((x) => x.id);
  if (bebas.length) await s.from("ahp_kriteria").update({ terkunci: false }).in("id", bebas);
  if (pk.error) return void (await batal());

  const r = await hitungModel(s, model.id);
  if (!r.agregat?.hasil.konsisten) return; // ada kriteria tambahan: biarkan draft
  const h = r.agregat.hasil;
  const bobot = await s.from("ahp_bobot_kriteria").insert(r.ids.map((x, i) => ({ id_model: model.id, id_kriteria: x, bobot: h.bobot[i] })));
  if (bobot.error) return void (await batal());
  await s.from("ahp_uji_konsistensi").insert({ id_model: model.id, id_pakar: null, jenis_matriks: "kriteria", n: r.ids.length, lambda_maks: h.lambdaMaks, ci: h.ci, ri: h.ri, cr: h.cr, status: h.status });
  await s.from("ahp_model").update({ status: "tervalidasi", tanggal_berlaku: new Date().toISOString().slice(0, 10) }).eq("id", model.id);
}
