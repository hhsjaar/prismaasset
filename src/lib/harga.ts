import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hitungHSP, type Koef } from "@/lib/rab";

export type RincianHarga = {
  id_item: number;
  hsp: number | null;
  lengkap: boolean;
  sumber: "harga_satuan" | "ahsp" | "tidak_ada";
  bu: number;
  bl: number;
  tenaga: number;
  bahan: number;
  alat: number;
  koef: Koef[];
  kurang: string[];
};

/** Harga satuan pekerjaan (HSP) per item untuk satu periode harga. */
export async function hargaItems(s: SupabaseClient, idPeriode: number, idItems: number[]): Promise<Map<number, RincianHarga>> {
  const out = new Map<number, RincianHarga>();
  if (!idItems.length) return out;
  const ids = [...new Set(idItems)];
  const [{ data: per }, { data: hs }, { data: ahsp }] = await Promise.all([
    s.from("periode_harga").select("biaya_umum_keuntungan").eq("id", idPeriode).single(),
    s.from("harga_satuan").select("id_item,harga").eq("id_periode", idPeriode).in("id_item", ids),
    s.from("ahsp").select("id,id_item,biaya_umum_keuntungan_persen,ahsp_koefisien(kode_sd,koefisien,kelompok_sumber_daya,sumber_daya(nama,satuan))").in("id_item", ids),
  ]);
  const kodeSd = [...new Set((ahsp ?? []).flatMap((a) => (a.ahsp_koefisien as { kode_sd: string }[]).map((k) => k.kode_sd)))];
  const hd = new Map<string, number>();
  for (let i = 0; i < kodeSd.length; i += 200) {
    const { data } = await s.from("harga_dasar").select("kode_sd,harga").eq("id_periode", idPeriode).in("kode_sd", kodeSd.slice(i, i + 200));
    (data ?? []).forEach((r) => hd.set(r.kode_sd, Number(r.harga)));
  }
  const buDefault = Number(per?.biaya_umum_keuntungan ?? 10);
  for (const id of ids) {
    const h = hs?.find((x) => x.id_item === id);
    const a = ahsp?.find((x) => x.id_item === id);
    const bu = a?.biaya_umum_keuntungan_persen != null ? Number(a.biaya_umum_keuntungan_persen) : buDefault;
    if (h) {
      out.set(id, { id_item: id, hsp: Number(h.harga), lengkap: true, sumber: "harga_satuan", bu, bl: 0, tenaga: 0, bahan: 0, alat: 0, koef: [], kurang: [] });
      continue;
    }
    if (!a) {
      out.set(id, { id_item: id, hsp: null, lengkap: false, sumber: "tidak_ada", bu, bl: 0, tenaga: 0, bahan: 0, alat: 0, koef: [], kurang: ["AHSP belum tersedia"] });
      continue;
    }
    const koef: Koef[] = (a.ahsp_koefisien as unknown as { kode_sd: string; koefisien: number; kelompok_sumber_daya: string; sumber_daya: { nama: string; satuan: string } }[]).map((k) => ({
      kode_sd: k.kode_sd,
      nama: k.sumber_daya?.nama ?? k.kode_sd,
      satuan: k.sumber_daya?.satuan ?? "",
      jenis: k.kelompok_sumber_daya,
      koefisien: Number(k.koefisien),
      harga: hd.has(k.kode_sd) ? hd.get(k.kode_sd)! : null,
    }));
    const r = hitungHSP(koef, bu);
    out.set(id, { id_item: id, hsp: r.hsp, lengkap: r.lengkap, sumber: "ahsp", bu, bl: r.bl, tenaga: r.tenaga, bahan: r.bahan, alat: r.alat, koef, kurang: koef.filter((k) => k.harga === null).map((k) => k.nama) });
  }
  return out;
}
