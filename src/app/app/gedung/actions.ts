"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { num, str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const dataGedung = (fd: FormData) => ({
  kode_gedung: str(fd.get("kode_gedung")),
  nama_gedung: str(fd.get("nama_gedung")),
  alamat: str(fd.get("alamat")),
  fungsi: str(fd.get("fungsi")) ?? "Hunian",
  jenis_hunian: str(fd.get("jenis_hunian")),
  klasifikasi: str(fd.get("klasifikasi")) ?? "tidak_sederhana",
  jumlah_lantai: num(fd.get("jumlah_lantai")) ?? 1,
  luas_lantai_m2: num(fd.get("luas_lantai_m2")),
  tahun_dibangun: num(fd.get("tahun_dibangun")),
  pengelola: str(fd.get("pengelola")),
  catatan: str(fd.get("catatan")),
});

export async function tambahGedung(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data, error } = await s.from("gedung").insert(dataGedung(fd)).select("id").single();
  if (error) return { error: pesanDb(error) };
  redirect(`/app/gedung/${data.id}`);
}

export async function ubahGedung(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id"));
  return jalankan(() => s.from("gedung").update({ ...dataGedung(fd), aktif: fd.get("aktif") === "on" }).eq("id", id), [`/app/gedung`]);
}

export async function tambahArea(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_gedung = Number(fd.get("id_gedung"));
  return jalankan(
    () =>
      s.from("area_bangunan").insert({
        id_gedung,
        id_area_induk: num(fd.get("id_area_induk")),
        kode_area: str(fd.get("kode_area")),
        nama_area: str(fd.get("nama_area")),
        kategori_objek: str(fd.get("kategori_objek")) ?? "bagian_bersama",
        jenis_area: str(fd.get("jenis_area")) ?? "lantai",
        tower: str(fd.get("tower")),
        lantai: str(fd.get("lantai")),
        nomor_unit: str(fd.get("nomor_unit")),
      }),
    [`/app/gedung/${id_gedung}`],
    "Area ditambahkan.",
  );
}

export async function tambahRuang(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () =>
      s.from("ruang").insert({
        id_area: num(fd.get("id_area")),
        kode_ruang: str(fd.get("kode_ruang")),
        nama_ruang: str(fd.get("nama_ruang")),
        lantai: str(fd.get("lantai")),
        fungsi: str(fd.get("fungsi")) ?? "Lainnya",
      }),
    [`/app/gedung/${fd.get("id_gedung")}`],
    "Ruang ditambahkan.",
  );
}

export async function hapusBaris(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const tabel = String(fd.get("tabel"));
  if (!["area_bangunan", "ruang"].includes(tabel)) return { error: "Tabel tidak valid." };
  return jalankan(() => s.from(tabel).delete().eq("id", Number(fd.get("id"))), [`/app/gedung/${fd.get("id_gedung")}`], "Dihapus.");
}

export async function tambahPenugasan(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () =>
      s.from("penugasan_pengguna").insert({
        id_pengguna: str(fd.get("id_pengguna")),
        id_gedung: num(fd.get("id_gedung")),
        tanggal_mulai: str(fd.get("tanggal_mulai")) ?? new Date().toISOString().slice(0, 10),
        tanggal_selesai: str(fd.get("tanggal_selesai")),
      }),
    [`/app/gedung/${fd.get("id_gedung")}`],
    "Penugasan ditambahkan.",
  );
}

export async function ubahStatusPenugasan(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const status = String(fd.get("status"));
  return jalankan(
    () =>
      s.from("penugasan_pengguna")
        .update({ status, tanggal_selesai: status === "nonaktif" ? new Date().toISOString().slice(0, 10) : null })
        .eq("id_pengguna", String(fd.get("id_pengguna")))
        .eq("id_gedung", Number(fd.get("id_gedung")))
        .eq("tanggal_mulai", String(fd.get("tanggal_mulai"))),
    [`/app/gedung/${fd.get("id_gedung")}`],
  );
}
