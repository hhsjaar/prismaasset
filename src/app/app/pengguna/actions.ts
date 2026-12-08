"use server";
import { createClient as klienBaru } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { wajib } from "@/lib/auth";
import { str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

export async function ubahPengguna(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  return jalankan(
    () =>
      s.from("pengguna").update({
        peran: String(fd.get("peran")),
        aktif: fd.get("aktif") === "on",
        boleh_sahkan_rab: fd.get("boleh_sahkan_rab") === "on",
        jabatan: str(fd.get("jabatan")),
      }).eq("id", String(fd.get("id"))),
    ["/app/pengguna"],
    "Akun diperbarui.",
  );
}

export async function ubahProfil(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { data } = await s.auth.getUser();
  return jalankan(
    () => s.from("pengguna").update({ nama: str(fd.get("nama")) ?? "", jabatan: str(fd.get("jabatan")), telepon: str(fd.get("telepon")) }).eq("id", data.user!.id),
    ["/app"],
    "Profil diperbarui.",
  );
}

export async function gantiSandi(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = String(fd.get("password") ?? "");
  if (p.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (p !== String(fd.get("password2") ?? "")) return { error: "Konfirmasi tidak sama." };
  const s = await createClient();
  const { error } = await s.auth.updateUser({ password: p });
  return error ? { error: error.message } : { ok: true, message: "Kata sandi diperbarui." };
}

export async function tambahPengguna(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await wajib(["admin"]);
  const nama = str(fd.get("nama"));
  const email = str(fd.get("email"));
  const password = String(fd.get("password") ?? "");
  if (!nama || !email) return { error: "Nama dan email wajib diisi." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  // klien terpisah tanpa cookie agar sesi Admin tidak tergantikan oleh akun baru
  const baru = klienBaru(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await baru.auth.signUp({ email, password, options: { data: { nama } } });
  if (error) return { error: /already registered/i.test(error.message) ? "Email sudah terdaftar." : error.message };
  if (!data.user || data.user.identities?.length === 0) return { error: "Email sudah terdaftar." };
  const { error: e2 } = await supabase.from("pengguna").update({ peran: String(fd.get("peran") ?? "user"), aktif: true }).eq("id", data.user.id);
  if (e2) return { error: `Akun dibuat, tetapi peran gagal diatur: ${pesanDb(e2)}` };
  revalidatePath("/app/pengguna");
  return { ok: true, message: data.session ? "Akun dibuat." : "Akun dibuat, tetapi harus konfirmasi email dulu (Confirm email masih aktif di Supabase)." };
}

export async function hapusPengguna(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await wajib(["admin"]);
  const { error } = await supabase.rpc("hapus_pengguna", { p_id: String(fd.get("id")) });
  if (error) {
    if (/foreign key/i.test(error.message)) return { error: "Akun ini pernah membuat inspeksi sehingga tidak dapat dihapus. Nonaktifkan saja akunnya." };
    return { error: pesanDb(error) };
  }
  revalidatePath("/app/pengguna");
  return { ok: true, message: "Akun dihapus." };
}
