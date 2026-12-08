import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Peran, Profil } from "@/lib/types";

export const getSesi = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { supabase, user: null, profil: null as Profil | null };
  const { data: profil } = await supabase.from("pengguna").select("*").eq("id", auth.user.id).maybeSingle();
  return { supabase, user: auth.user, profil: (profil as Profil) ?? null };
});

/** Wajib login & akun aktif. Opsional batasi peran. */
export async function wajib(peran?: Peran[]) {
  const s = await getSesi();
  if (!s.user) redirect("/masuk");
  if (!s.profil || !s.profil.aktif) redirect("/menunggu");
  if (peran && !peran.includes(s.profil.peran)) redirect("/app?akses=ditolak");
  return s as typeof s & { profil: Profil };
}

export const namaPeran: Record<Peran, string> = { admin: "Admin", user: "User / Operator", teknisi: "Teknisi" };
