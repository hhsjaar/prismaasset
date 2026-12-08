"use server";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { median } from "@/lib/rab";
import { num, str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const P = ["/app/referensi"];
const KUNCI: Record<string, { kolom: string; pk: string }> = {
  tingkat_kerusakan: { kolom: "status_validasi", pk: "id" },
  jenis_kerusakan: { kolom: "status_validasi", pk: "id" },
  metode: { kolom: "status_validasi", pk: "kode_metode" },
  matriks_metode: { kolom: "status_validasi", pk: "id" },
  item_pekerjaan: { kolom: "status_koefisien", pk: "id" },
  ahsp: { kolom: "status_validasi", pk: "id" },
  hsbgn: { kolom: "status_validasi", pk: "id" },
};

export async function ubahValidasi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const t = String(fd.get("tabel"));
  const k = KUNCI[t];
  if (!k) return { error: "Tabel tidak dikenal." };
  const patch: Record<string, unknown> = { [k.kolom]: String(fd.get("status")) };
  if (t === "metode" && fd.has("catatan")) patch.catatan_validasi = str(fd.get("catatan"));
  return jalankan(() => s.from(t).update(patch).eq(k.pk, String(fd.get("id"))), P, "Status validasi diperbarui.");
}

export async function ubahTingkat(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () => s.from("tingkat_kerusakan").update({ batas_bawah: num(fd.get("batas_bawah")), batas_atas: num(fd.get("batas_atas")), definisi_operasional: str(fd.get("definisi_operasional")), status_validasi: str(fd.get("status_validasi")) ?? "usulan" }).eq("id", Number(fd.get("id"))),
    P,
  );
}

export async function ubahBatasBiaya(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("batas_biaya").update({ persen_maksimum: num(fd.get("persen_maksimum")) }).eq("id", Number(fd.get("id"))), P);
}

export async function ubahHargaDasar(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const harga = num(fd.get("harga"));
  if (harga === null || harga < 0) return { error: "Harga tidak valid." };
  return jalankan(
    () => s.from("harga_dasar").upsert({ id_periode: Number(fd.get("id_periode")), kode_sd: String(fd.get("kode_sd")), harga, sumber: str(fd.get("sumber")) ?? "lainnya", keterangan: str(fd.get("keterangan")) }, { onConflict: "id_periode,kode_sd" }),
    P,
    "Harga dasar disimpan.",
  );
}

export async function ubahPeriode(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () => s.from("periode_harga").update({ tarif_ppn: num(fd.get("tarif_ppn")), dpp_faktor: num(fd.get("dpp_faktor")), biaya_umum_keuntungan: num(fd.get("biaya_umum_keuntungan")), status: str(fd.get("status")) }).eq("id", Number(fd.get("id"))),
    P,
    "Periode harga diperbarui.",
  );
}

export async function ubahHsbgn(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(() => s.from("hsbgn").update({ harga_per_m2: num(fd.get("harga_per_m2")) }).eq("id", Number(fd.get("id"))), P);
}

// ---------------- survei harga pasar ----------------
export async function buatSurvei(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data: u } = await s.auth.getUser();
  const kode_sd = String(fd.get("kode_sd"));
  const id_periode = Number(fd.get("id_periode"));
  const { data: ada } = await s.from("survei_harga").select("versi").eq("kode_sd", kode_sd).eq("id_periode", id_periode).order("versi", { ascending: false }).limit(1);
  return jalankan(
    () =>
      s.from("survei_harga").insert({
        kode_sd, id_periode, versi: (ada?.[0]?.versi ?? 0) + 1, spesifikasi: str(fd.get("spesifikasi")), lokasi: str(fd.get("lokasi")),
        tanggal: str(fd.get("tanggal")) ?? new Date().toISOString().slice(0, 10), id_petugas: u.user?.id, catatan: str(fd.get("catatan")),
      }),
    P,
    "Survei dibuat. Tambahkan minimal tiga penawaran vendor.",
  );
}

export async function tambahVendor(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const harga = num(fd.get("harga_penawaran"));
  if (harga === null) return { error: "Harga penawaran wajib diisi." };
  const ppn = fd.get("termasuk_ppn") === "on";
  const { data: sv } = await s.from("survei_harga").select("id_periode").eq("id", Number(fd.get("id_survei"))).single();
  const { data: per } = await s.from("periode_harga").select("tarif_ppn,dpp_faktor").eq("id", sv!.id_periode).single();
  const efektif = (Number(per?.tarif_ppn ?? 12) * Number(per?.dpp_faktor ?? 1)) / 100;
  const faktor = num(fd.get("faktor_konversi")) ?? 1;
  const normal = (ppn ? harga / (1 + efektif) : harga) / faktor;
  return jalankan(
    () =>
      s.from("survei_vendor").insert({
        id_survei: Number(fd.get("id_survei")), nama_vendor: str(fd.get("nama_vendor")), kontak: str(fd.get("kontak")), harga_penawaran: harga,
        satuan: str(fd.get("satuan")), termasuk_ppn: ppn, harga_normalisasi: Math.round(normal * 100) / 100, tanggal: str(fd.get("tanggal")),
      }),
    P,
    "Penawaran vendor dicatat (dinormalisasi tanpa PPN & ke satuan acuan).",
  );
}

export async function terapkanSurvei(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id_survei"));
  const { data: sv } = await s.from("survei_harga").select("*, survei_vendor(harga_normalisasi)").eq("id", id).single();
  if (!sv) return { error: "Survei tidak ditemukan." };
  const hs = (sv.survei_vendor as { harga_normalisasi: number }[]).map((v) => Number(v.harga_normalisasi));
  if (hs.length < 3 && !str(sv.alasan_vendor_kurang ?? fd.get("alasan_vendor_kurang"))) return { error: "Minimal 3 vendor, atau isi alasan bila vendor kurang dari 3." };
  if (fd.get("alasan_vendor_kurang")) await s.from("survei_harga").update({ alasan_vendor_kurang: str(fd.get("alasan_vendor_kurang")) }).eq("id", id);
  const m = median(hs);
  if (m === null) return { error: "Belum ada penawaran vendor." };
  const up = await s.from("harga_dasar").upsert(
    { id_periode: sv.id_periode, kode_sd: sv.kode_sd, harga: Math.round(m * 100) / 100, sumber: "survei", termasuk_pajak: false, keterangan: `Median ${hs.length} vendor · survei #${sv.id} v${sv.versi}` },
    { onConflict: "id_periode,kode_sd" },
  );
  if (up.error) return { error: pesanDb(up.error) };
  return jalankan(() => s.from("survei_harga").update({ status: "diterapkan" }).eq("id", id), P, `Harga median ${m.toLocaleString("id-ID")} diterapkan ke harga dasar periode.`);
}
