import "server-only";
import { revalidatePath } from "next/cache";
import type { PostgrestError } from "@supabase/supabase-js";
import type { ActionState } from "@/lib/types";

export function pesanDb(e: PostgrestError | { message: string } | null | undefined): string {
  if (!e) return "Terjadi kesalahan.";
  const m = e.message ?? "";
  if (/row-level security/i.test(m)) return "Anda tidak memiliki hak akses untuk tindakan ini.";
  if (/duplicate key/i.test(m)) return "Data dengan kode/nilai tersebut sudah ada.";
  if (/violates foreign key/i.test(m)) return "Data masih dipakai oleh data lain sehingga tidak dapat diubah/dihapus.";
  if (/violates check constraint/i.test(m)) return "Isian tidak memenuhi aturan validasi. Periksa kembali nilai yang dimasukkan.";
  if (/null value in column "(\w+)"/i.test(m)) return `Kolom ${m.match(/column "(\w+)"/)?.[1]} wajib diisi.`;
  return m;
}

/** Jalankan aksi tulis; bila error kembalikan pesan, bila sukses revalidate path. */
export async function jalankan(
  fn: () => PromiseLike<{ error: PostgrestError | null } | void | ActionState>,
  paths: string[] = [],
  sukses = "Tersimpan.",
): Promise<ActionState> {
  try {
    const r = await fn();
    if (r && "error" in r && r.error) return { error: typeof r.error === "string" ? r.error : pesanDb(r.error as PostgrestError) };
    paths.forEach((p) => revalidatePath(p, "layout"));
    if (r && "message" in r && r.message) return { ok: true, message: r.message as string };
    return { ok: true, message: sukses };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
