import { PENILAI_SISTEM } from "@/lib/ahp-aturan";
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { agregasiGeometrik, bentukMatriks, hitungAHP, matriksLengkap, sintesis, type HasilAHP, type Pasangan } from "@/lib/ahp";

type Baris = { id_pakar: number; i: number; j: number; pembilang: number; penyebut: number };

function perPakar(ids: number[], rows: Baris[]) {
  const idx = new Map(ids.map((id, k) => [id, k]));
  const g = new Map<number, Pasangan[]>();
  rows.forEach((r) => {
    if (!idx.has(r.i) || !idx.has(r.j)) return;
    g.set(r.id_pakar, [...(g.get(r.id_pakar) ?? []), { i: idx.get(r.i)!, j: idx.get(r.j)!, pembilang: r.pembilang, penyebut: r.penyebut }]);
  });
  const hasil = [...g.entries()].map(([id_pakar, ps]) => {
    const A = bentukMatriks(ids.length, ps);
    return { id_pakar, pasangan: ps, lengkap: matriksLengkap(A), A, hasil: matriksLengkap(A) ? hitungAHP(A as number[][]) : null };
  });
  const lengkap = hasil.filter((h) => h.lengkap);
  const agregat: { A: number[][]; hasil: HasilAHP } | null = lengkap.length
    ? (() => { const A = agregasiGeometrik(lengkap.map((h) => h.A as number[][])); return { A, hasil: hitungAHP(A) }; })()
    : null;
  return { pakar: hasil, agregat };
}

export async function hitungModel(s: SupabaseClient, idModel: number) {
  const [{ data: kriteria }, { data: pk }] = await Promise.all([
    s.from("ahp_kriteria").select("*").eq("aktif", true).order("urutan"),
    s.from("ahp_perbandingan_kriteria").select("id_pakar,kriteria_i,kriteria_j,nilai_pembilang,nilai_penyebut").eq("id_model", idModel),
  ]);
  const ids = (kriteria ?? []).map((k) => k.id as number);
  const r = perPakar(ids, (pk ?? []).map((p) => ({ id_pakar: p.id_pakar, i: p.kriteria_i, j: p.kriteria_j, pembilang: p.nilai_pembilang, penyebut: p.nilai_penyebut })));
  return { kriteria: kriteria ?? [], ids, ...r };
}

export async function hitungSesi(s: SupabaseClient, idSesi: number) {
  const { data: sesi } = await s.from("ahp_sesi").select("*").eq("id", idSesi).single();
  const [{ data: alt }, { data: bobotK }, { data: kriteria }, { data: pt }] = await Promise.all([
    s.from("ahp_sesi_alternatif").select("id_temuan,urutan_alternatif,status_ikut_penilaian").eq("id_sesi", idSesi).order("urutan_alternatif"),
    s.from("ahp_bobot_kriteria").select("id_kriteria,bobot").eq("id_model", sesi!.id_model),
    s.from("ahp_kriteria").select("id,kode,nama,urutan").order("urutan"),
    s.from("ahp_perbandingan_temuan").select("id_pakar,id_kriteria,temuan_i,temuan_j,nilai_pembilang,nilai_penyebut").eq("id_sesi", idSesi),
  ]);
  const { data: sistem } = await s.from("pakar_validasi").select("id").eq("nama", PENILAI_SISTEM).limit(1).maybeSingle();
  const altIds = (alt ?? []).filter((a) => a.status_ikut_penilaian).map((a) => a.id_temuan as number);
  const krit = (kriteria ?? []).filter((k) => (bobotK ?? []).some((b) => b.id_kriteria === k.id));
  const W = krit.map((k) => Number((bobotK ?? []).find((b) => b.id_kriteria === k.id)!.bobot));
  const perKriteria = krit.map((k) => {
    const rows = (pt ?? []).filter((p) => p.id_kriteria === k.id).map((p) => ({ id_pakar: p.id_pakar, i: p.temuan_i, j: p.temuan_j, pembilang: p.nilai_pembilang, penyebut: p.nilai_penyebut }));
    const semua = perPakar(altIds, rows);
    // penilaian pakar yang lengkap mengalahkan isian otomatis
    const manusia = perPakar(altIds, rows.filter((x) => x.id_pakar !== sistem?.id));
    return { kriteria: k, pakar: semua.pakar, agregat: manusia.agregat ?? semua.agregat };
  });
  const siap = altIds.length === 1 || (altIds.length > 1 && perKriteria.every((p) => p.agregat));
  const konsisten = perKriteria.every((p) => !p.agregat || p.agregat.hasil.konsisten);
  const lokal = altIds.length === 1 ? krit.map(() => [1]) : perKriteria.map((p) => p.agregat?.hasil.bobot ?? altIds.map(() => 0));
  const sint = siap ? sintesis(W, lokal) : null;
  return { sesi: sesi!, altIds, kriteria: krit, W, perKriteria, siap, konsisten, lokal, sintesis: sint };
}
