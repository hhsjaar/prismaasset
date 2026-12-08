"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { hitungModel } from "@/lib/ahp-server";
import { str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const PATH = ["/app/ahp"];

export async function simpanPakar(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const row = {
    nama: str(fd.get("nama")),
    jabatan: str(fd.get("jabatan")),
    kompetensi: str(fd.get("kompetensi")),
    instansi: str(fd.get("instansi")),
    pengalaman_relevan: str(fd.get("pengalaman_relevan")),
    tanggal_validasi: str(fd.get("tanggal_validasi")),
  };
  const id = fd.get("id");
  return jalankan(() => (id ? s.from("pakar_validasi").update(row).eq("id", Number(id)) : s.from("pakar_validasi").insert(row)), PATH, "Data pakar disimpan.");
}

export async function ubahKriteria(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () =>
      s.from("ahp_kriteria").update({
        nama: str(fd.get("nama")),
        definisi_operasional: str(fd.get("definisi_operasional")),
        indikator: str(fd.get("indikator")),
        arah_preferensi: str(fd.get("arah_preferensi")),
      }).eq("id", Number(fd.get("id"))),
    PATH,
    "Kriteria diperbarui.",
  );
}

export async function validasiKriteria(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data: k } = await s.from("ahp_kriteria").select("*").eq("id", Number(fd.get("id_kriteria"))).single();
  if (!k) return { error: "Kriteria tidak ditemukan." };
  return jalankan(
    () =>
      s.from("ahp_validasi_kriteria").insert({
        id_kriteria: k.id,
        id_pakar: Number(fd.get("id_pakar")),
        tanggal: str(fd.get("tanggal")) ?? new Date().toISOString().slice(0, 10),
        definisi_snapshot: k.definisi_operasional,
        indikator_snapshot: k.indikator,
        arah_preferensi_snapshot: k.arah_preferensi,
        status: str(fd.get("status")) ?? "disetujui",
        catatan: str(fd.get("catatan")),
      }),
    PATH,
    "Hasil validasi pakar dicatat.",
  );
}

export async function buatModel(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const nama = str(fd.get("nama_model")) ?? "Model Prioritas Penanganan";
  const { data: ada } = await s.from("ahp_model").select("versi").eq("nama_model", nama).order("versi", { ascending: false }).limit(1);
  const versi = (ada?.[0]?.versi ?? 0) + 1;
  const { data, error } = await s.from("ahp_model").insert({ nama_model: nama, versi, tujuan: str(fd.get("tujuan")) }).select("id").single();
  if (error) return { error: pesanDb(error) };
  const salin = fd.get("salin_dari");
  if (salin) {
    const { data: pk } = await s.from("ahp_perbandingan_kriteria").select("id_pakar,kriteria_i,kriteria_j,nilai_pembilang,nilai_penyebut").eq("id_model", Number(salin));
    if (pk?.length) await s.from("ahp_perbandingan_kriteria").insert(pk.map((p) => ({ ...p, id_model: data.id })));
  }
  redirect(`/app/ahp/${data.id}`);
}

export async function simpanPerbandinganKriteria(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_model = Number(fd.get("id_model"));
  const id_pakar = Number(fd.get("id_pakar"));
  if (!id_pakar) return { error: "Pilih pakar terlebih dahulu." };
  const data = JSON.parse(String(fd.get("data") ?? "[]")) as { i: number; j: number; pembilang: number; penyebut: number }[];
  const del = await s.from("ahp_perbandingan_kriteria").delete().eq("id_model", id_model).eq("id_pakar", id_pakar);
  if (del.error) return { error: pesanDb(del.error) };
  if (!data.length) return { ok: true, message: "Penilaian dikosongkan." };
  return jalankan(
    () => s.from("ahp_perbandingan_kriteria").insert(data.map((d) => ({ id_model, id_pakar, kriteria_i: d.i, kriteria_j: d.j, nilai_pembilang: d.pembilang, nilai_penyebut: d.penyebut }))),
    [`/app/ahp/${id_model}`],
    "Penilaian pakar disimpan.",
  );
}

export async function validasiModel(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id_model"));
  const r = await hitungModel(s, id);
  if (!r.agregat) return { error: "Belum ada matriks penilaian pakar yang lengkap." };
  if (!r.agregat.hasil.konsisten) return { error: `Matriks agregat tidak konsisten (CR = ${r.agregat.hasil.cr.toFixed(4)} > 0,10). Perbaiki penilaian pakar.` };
  const tidak = r.pakar.filter((p) => p.hasil && !p.hasil.konsisten);
  if (tidak.length) return { error: `Terdapat ${tidak.length} matriks pakar yang tidak konsisten (CR > 0,10). Perbaiki terlebih dahulu.` };
  await s.from("ahp_bobot_kriteria").delete().eq("id_model", id);
  const b = await s.from("ahp_bobot_kriteria").insert(r.ids.map((k, i) => ({ id_model: id, id_kriteria: k, bobot: r.agregat!.hasil.bobot[i] })));
  if (b.error) return { error: pesanDb(b.error) };
  await s.from("ahp_uji_konsistensi").delete().eq("id_model", id);
  const uji = [
    ...r.pakar.filter((p) => p.hasil).map((p) => ({ id_model: id, id_pakar: p.id_pakar, jenis_matriks: "kriteria", n: r.ids.length, lambda_maks: p.hasil!.lambdaMaks, ci: p.hasil!.ci, ri: p.hasil!.ri, cr: p.hasil!.cr, status: p.hasil!.status })),
    { id_model: id, id_pakar: null, jenis_matriks: "kriteria", n: r.ids.length, lambda_maks: r.agregat.hasil.lambdaMaks, ci: r.agregat.hasil.ci, ri: r.agregat.hasil.ri, cr: r.agregat.hasil.cr, status: r.agregat.hasil.status },
  ];
  const u = await s.from("ahp_uji_konsistensi").insert(uji);
  if (u.error) return { error: pesanDb(u.error) };
  const hasil = await jalankan(
    () => s.from("ahp_model").update({ status: "tervalidasi", tanggal_berlaku: new Date().toISOString().slice(0, 10) }).eq("id", id),
    [`/app/ahp/${id}`, "/app/ahp"],
  );
  if (!hasil?.ok) return hasil;
  redirect(`/app/ahp?divalidasi=${id}`);
}

export async function ubahStatusModel(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id_model"));
  return jalankan(() => s.from("ahp_model").update({ status: String(fd.get("status")) }).eq("id", id), [`/app/ahp/${id}`, "/app/ahp"]);
}

export async function hapusModel(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id_model"));
  // sesi yang memakai model ikut dihapus (sudah disebutkan pada konfirmasi); satu perintah, jadi gagal berarti tidak ada yang terhapus
  const sesi = await s.from("ahp_sesi").delete().eq("id_model", id);
  if (sesi.error) return { error: `Model belum terhapus karena sesi penilaiannya masih dipakai: ${pesanDb(sesi.error)}` };
  const { data, error } = await s.from("ahp_model").delete().eq("id", id).select("id");
  if (error) return { error: pesanDb(error) };
  if (!data.length) return { error: "Model tidak terhapus. Hanya Admin yang dapat menghapus model." };
  revalidatePath("/app/ahp", "layout");
  redirect("/app/ahp");
}
