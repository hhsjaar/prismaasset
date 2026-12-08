"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

async function origin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

const pesanAuth = (m: string) => {
  if (/invalid login/i.test(m)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(m)) return "Email belum diverifikasi. Silakan buka tautan verifikasi di kotak masuk Anda.";
  if (/already registered/i.test(m)) return "Email sudah terdaftar. Silakan masuk.";
  if (/password/i.test(m) && /6|characters/i.test(m)) return "Kata sandi minimal 8 karakter.";
  if (/rate limit/i.test(m)) return "Terlalu banyak percobaan. Coba beberapa saat lagi.";
  return m;
};

export async function masuk(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(fd.get("email") ?? "").trim(),
    password: String(fd.get("password") ?? ""),
  });
  if (error) return { error: pesanAuth(error.message) };
  const next = String(fd.get("next") ?? "");
  redirect(next.startsWith("/") ? next : "/app");
}

export async function daftar(_: ActionState, fd: FormData): Promise<ActionState> {
  const nama = String(fd.get("nama") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const peran = String(fd.get("peran") ?? "");
  if (peran !== "user" && peran !== "teknisi") return { error: "Pilih daftar sebagai Operator atau Teknisi." };
  if (nama.length < 3) return { error: "Nama lengkap minimal 3 karakter." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (password !== String(fd.get("password2") ?? "")) return { error: "Konfirmasi kata sandi tidak sama." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { nama, peran } } });
  if (error) return { error: pesanAuth(error.message) };
  if (data.session) redirect("/app");
  // Tanpa sesi berarti "Confirm email" masih aktif di Supabase, atau email sudah dipakai.
  return { error: "Akun belum bisa langsung masuk. Coba masuk dengan email ini, atau hubungi Admin." };
}

export async function lupaSandi(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(String(fd.get("email") ?? "").trim(), {
    redirectTo: `${await origin()}/auth/confirm?next=/atur-sandi`,
  });
  if (error) return { error: pesanAuth(error.message) };
  return { ok: true, message: "Jika email terdaftar, tautan pengaturan ulang kata sandi telah dikirim." };
}

export async function aturSandi(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = String(fd.get("password") ?? "");
  if (p.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (p !== String(fd.get("password2") ?? "")) return { error: "Konfirmasi kata sandi tidak sama." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: p });
  if (error) return { error: pesanAuth(error.message) };
  redirect("/app");
}

export async function keluar() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
