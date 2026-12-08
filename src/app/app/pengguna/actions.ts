"use server";
import { createClient } from "@/lib/supabase/server";
import { jalankan } from "@/lib/aksi";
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
