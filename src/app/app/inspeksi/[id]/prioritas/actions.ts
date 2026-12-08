"use server";
import { PENILAI_SISTEM, pasanganOtomatis, skorTemuan, type DataTemuan } from "@/lib/ahp-aturan";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { hitungSesi } from "@/lib/ahp-server";
import type { ActionState } from "@/lib/types";

const P = (id: FormDataEntryValue | null) => [`/app/inspeksi/${id}`];

export async function buatSesi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_inspeksi = Number(fd.get("id_inspeksi"));
  const id_model = Number(fd.get("id_model"));
  const { data: t } = await s.from("v_temuan").select("id").eq("id_inspeksi", id_inspeksi).eq("status_cakupan", "dalam_cakupan").order("id");
  if (!t?.length) return { error: "Tidak ada temuan dalam cakupan; sesi AHP tidak dibuat." };
  const { data: ada } = await s.from("ahp_sesi").select("versi_sesi").eq("id_inspeksi", id_inspeksi).order("versi_sesi", { ascending: false }).limit(1);
  const { data: sesi, error } = await s.from("ahp_sesi").insert({ id_inspeksi, id_model, versi_sesi: (ada?.[0]?.versi_sesi ?? 0) + 1 }).select("id").single();
  if (error) return { error: pesanDb(error) };
  const { error: e2 } = await s.from("ahp_sesi_alternatif").insert(t.map((x, k) => ({ id_sesi: sesi.id, id_temuan: x.id, urutan_alternatif: k + 1 })));
  if (e2) return { error: pesanDb(e2) };
  const fd2 = new FormData();
  fd2.set("id_sesi", String(sesi.id));
  fd2.set("id_inspeksi", String(id_inspeksi));
  const otomatis = await isiOtomatis({}, fd2);
  return jalankan(
    async () => ({ error: null }),
    P(String(id_inspeksi)),
    otomatis?.ok ? `Sesi dibuat dan ${t.length} temuan langsung diperingkat otomatis.` : `Sesi dibuat dengan ${t.length} temuan. ${otomatis?.error ?? ""}`,
  );
}

/** Isi perbandingan temuan dari data kerusakan (aturan di lib/ahp-aturan), lalu hitung peringkat. */
export async function isiOtomatis(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_sesi = Number(fd.get("id_sesi"));
  const { data: penilai } = await s.from("pakar_validasi").select("id").eq("nama", PENILAI_SISTEM).limit(1).maybeSingle();
  if (!penilai) return { error: "Penilai otomatis belum ada. Admin perlu membuka menu Model AHP sekali." };
  const r = await hitungSesi(s, id_sesi);
  if (r.sesi.status === "final") return { error: "Sesi sudah final." };
  if (r.altIds.length > 1) {
    const { data: temuan, error } = await s.from("v_temuan").select("id,id_area,kode_tingkat,kelompok_komponen,nama_jenis,persentase_kerusakan,indikasi_struktural").in("id", r.altIds);
    if (error) return { error: pesanDb(error) };
    const { data: area } = await s.from("area_bangunan").select("id,kategori_objek").in("id", temuan.map((x) => x.id_area));
    const data = r.altIds.map((a): DataTemuan => {
      const x = temuan.find((y) => y.id === a)!;
      return { ...x, kategori_objek: area?.find((y) => y.id === x.id_area)?.kategori_objek ?? null };
    });
    const baris = r.kriteria.flatMap((k) => {
      const skor = data.map((d) => skorTemuan(k.kode, d));
      if (skor.some((v) => v === null)) return [];
      return pasanganOtomatis(r.altIds, skor as number[]).map((p) => ({ id_sesi, id_pakar: penilai.id, id_kriteria: k.id, temuan_i: p.i, temuan_j: p.j, nilai_pembilang: p.pembilang, nilai_penyebut: p.penyebut }));
    });
    const del = await s.from("ahp_perbandingan_temuan").delete().eq("id_sesi", id_sesi).eq("id_pakar", penilai.id);
    if (del.error) return { error: pesanDb(del.error) };
    const ins = await s.from("ahp_perbandingan_temuan").insert(baris);
    if (ins.error) return { error: pesanDb(ins.error) };
  }
  return hitungSimpanSesi({}, fd);
}

export async function aturAlternatif(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const ikut = fd.get("ikut") === "1";
  return jalankan(
    () =>
      s.from("ahp_sesi_alternatif")
        .update({ status_ikut_penilaian: ikut, alasan_dikecualikan: ikut ? null : String(fd.get("alasan") || "Dikecualikan penilai") })
        .eq("id_sesi", Number(fd.get("id_sesi")))
        .eq("id_temuan", Number(fd.get("id_temuan"))),
    P(fd.get("id_inspeksi")),
  );
}

export async function simpanPerbandinganTemuan(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_sesi = Number(fd.get("id_sesi"));
  const id_pakar = Number(fd.get("id_pakar"));
  const id_kriteria = Number(fd.get("id_kriteria"));
  if (!id_pakar) return { error: "Pilih pakar/penilai." };
  const data = JSON.parse(String(fd.get("data") ?? "[]")) as { i: number; j: number; pembilang: number; penyebut: number }[];
  const del = await s.from("ahp_perbandingan_temuan").delete().eq("id_sesi", id_sesi).eq("id_pakar", id_pakar).eq("id_kriteria", id_kriteria);
  if (del.error) return { error: pesanDb(del.error) };
  await s.from("ahp_sesi").update({ status: "draft" }).eq("id", id_sesi).neq("status", "final");
  if (!data.length) return { ok: true, message: "Penilaian dikosongkan." };
  return jalankan(
    () => s.from("ahp_perbandingan_temuan").insert(data.map((d) => ({ id_sesi, id_pakar, id_kriteria, temuan_i: d.i, temuan_j: d.j, nilai_pembilang: d.pembilang, nilai_penyebut: d.penyebut }))),
    P(fd.get("id_inspeksi")),
    "Penilaian disimpan.",
  );
}

export async function hitungSimpanSesi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_sesi = Number(fd.get("id_sesi"));
  const r = await hitungSesi(s, id_sesi);
  if (!r.altIds.length) return { error: "Tidak ada alternatif yang ikut penilaian." };
  if (!r.siap) return { error: "Matriks perbandingan temuan belum lengkap untuk seluruh kriteria." };
  if (!r.konsisten) return { error: "Masih ada matriks perbandingan temuan yang tidak konsisten (CR > 0,10)." };
  await Promise.all([
    s.from("ahp_bobot_temuan").delete().eq("id_sesi", id_sesi),
    s.from("ahp_sintesis").delete().eq("id_sesi", id_sesi),
    s.from("ahp_uji_konsistensi").delete().eq("id_sesi", id_sesi),
  ]);
  const bobot = r.kriteria.flatMap((k, j) => r.altIds.map((t, a) => ({ id_sesi, id_kriteria: k.id, id_temuan: t, bobot_lokal: r.lokal[j][a] })));
  const e1 = await s.from("ahp_bobot_temuan").insert(bobot);
  if (e1.error) return { error: pesanDb(e1.error) };
  const uji = r.perKriteria.flatMap((p): Record<string, unknown>[] =>
    p.agregat
      ? [
          ...p.pakar.filter((x) => x.hasil).map((x) => ({ id_sesi, id_kriteria: p.kriteria.id, id_pakar: x.id_pakar, jenis_matriks: "alternatif", n: r.altIds.length, lambda_maks: x.hasil!.lambdaMaks, ci: x.hasil!.ci, ri: x.hasil!.ri, cr: x.hasil!.cr, status: x.hasil!.status })),
          { id_sesi, id_kriteria: p.kriteria.id, id_pakar: null, jenis_matriks: "alternatif", n: r.altIds.length, lambda_maks: p.agregat.hasil.lambdaMaks, ci: p.agregat.hasil.ci, ri: p.agregat.hasil.ri, cr: p.agregat.hasil.cr, status: p.agregat.hasil.status },
        ]
      : [{ id_sesi, id_kriteria: p.kriteria.id, id_pakar: null, jenis_matriks: "alternatif", n: r.altIds.length, lambda_maks: 1, ci: 0, ri: 0, cr: 0, status: "tidak_perlu" }],
  );
  const e2 = await s.from("ahp_uji_konsistensi").insert(uji);
  if (e2.error) return { error: pesanDb(e2.error) };
  const e3 = await s.from("ahp_sintesis").insert(r.altIds.map((t, a) => ({ id_sesi, id_temuan: t, skor_global: r.sintesis!.skor[a], peringkat: r.sintesis!.peringkat[a] })));
  if (e3.error) return { error: pesanDb(e3.error) };
  return jalankan(() => s.from("ahp_sesi").update({ status: "dihitung" }).eq("id", id_sesi), P(fd.get("id_inspeksi")), "Sintesis prioritas dihitung dan disimpan.");
}

export async function finalkanSesi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("ahp_sesi").update({ status: "final" }).eq("id", Number(fd.get("id_sesi"))).eq("status", "dihitung"), P(fd.get("id_inspeksi")), "Sesi difinalkan.");
}

export async function hapusSesi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("ahp_sesi").delete().eq("id", Number(fd.get("id_sesi"))).neq("status", "final"), P(fd.get("id_inspeksi")), "Sesi dihapus.");
}
