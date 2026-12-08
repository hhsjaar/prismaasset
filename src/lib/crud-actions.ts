"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pesanDb } from "@/lib/aksi";
import { ENTITAS, type Entitas } from "@/lib/crud";
import { num, str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const DITOLAK = "Tidak ada data yang berubah. Anda mungkin tidak memiliki hak akses.";

function baca(fd: FormData) {
  const k = String(fd.get("_e"));
  const e: Entitas | undefined = Object.hasOwn(ENTITAS, k) ? ENTITAS[k as keyof typeof ENTITAS] : undefined;
  const mentah = JSON.parse(String(fd.get("_pk") || "null")) as Record<string, string | number> | null;
  const pk = e && mentah ? Object.fromEntries(e.pk.map((c) => [c, mentah[c]])) : null;
  return { k, e, pk };
}

/** Kriteria tidak boleh bertambah/berkurang selama ada model yang bobotnya sudah dikunci. */
async function kriteriaTerkunci(s: Awaited<ReturnType<typeof createClient>>) {
  const { count } = await s.from("ahp_model").select("id", { count: "exact", head: true }).neq("status", "draft");
  return count ? "Kriteria tidak dapat ditambah atau dihapus selama masih ada model AHP tervalidasi/nonaktif." : null;
}

export async function simpanData(_: ActionState, fd: FormData): Promise<ActionState> {
  const { k, e, pk } = baca(fd);
  if (!e?.kolom.length) return { error: "Data tidak dikenal." };
  const row: Record<string, unknown> = {};
  for (const c of e.kolom) {
    if (pk && (c.baru || c.t === "hidden")) continue;
    const v = c.t === "check" ? fd.get(c.n) === "on" : c.t === "number" ? num(fd.get(c.n)) : str(fd.get(c.n));
    if (c.req && v === null) return { error: `${c.l} wajib diisi.` };
    // saat membuat, kolom kosong dibiarkan agar memakai nilai bawaan database
    if (v !== null || pk) row[c.n] = v;
  }
  const s = await createClient();
  if (k === "kriteria" && !pk) {
    const tolak = await kriteriaTerkunci(s);
    if (tolak) return { error: tolak };
  }
  const q = pk ? s.from(e.tabel).update(row).match(pk) : s.from(e.tabel).insert(row);
  const { data, error } = await q.select(e.pk.join(","));
  if (error) return { error: pesanDb(error) };
  if (!data?.length) return { error: DITOLAK };
  revalidatePath("/app", "layout");
  return { ok: true, message: pk ? "Perubahan disimpan." : "Data ditambahkan." };
}

export async function hapusData(_: ActionState, fd: FormData): Promise<ActionState> {
  const { k, e, pk } = baca(fd);
  if (!e || !pk) return { error: "Data tidak dikenal." };
  const s = await createClient();
  if (k === "kriteria") {
    const tolak = await kriteriaTerkunci(s);
    if (tolak) return { error: tolak };
  }
  // foto di penyimpanan tidak ikut terhapus otomatis
  const foto = k === "temuan" ? (await s.from("foto_temuan").select("path_file").eq("id_temuan", pk.id)).data : null;
  const { data, error } = await s.from(e.tabel).delete().match(pk).select(e.pk.join(","));
  if (error) return { error: pesanDb(error) };
  if (!data?.length) return { error: DITOLAK };
  if (foto?.length) await s.storage.from("prisma").remove(foto.map((f) => f.path_file));
  revalidatePath("/app", "layout");
  const ke = str(fd.get("_ke"));
  if (ke?.startsWith("/app")) redirect(ke);
  return { ok: true, message: "Data dihapus." };
}
