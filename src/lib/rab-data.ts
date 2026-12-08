import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type RabItem = {
  id: number; urutan: number; kelompok_snapshot: string | null; uraian_snapshot: string; satuan_snapshot: string;
  volume_snapshot: number; harga_satuan_snapshot: number | null; sumber_harga_snapshot: string | null; lengkap: boolean; jumlah_biaya: number | null; id_temuan: number | null;
  rincian_ahsp: { bu: number; bl: number; tenaga: number; bahan: number; alat: number; koef: { kode_sd: string; nama: string; satuan: string; jenis: string; koefisien: number; harga: number | null }[]; kurang: string[]; formula?: string | null; keterangan?: string | null } | null;
};

export async function ambilRAB(s: SupabaseClient, idRab: number) {
  const { data: rab } = await s.from("v_rekap_rab_riwayat").select("*").eq("id", idRab).maybeSingle();
  if (!rab) return null;
  const [{ data: items }, { data: tk }, { data: batas }, { data: pengesah }, { data: gedung }] = await Promise.all([
    s.from("rab_item").select("*").eq("id_rab", idRab).order("urutan"),
    s.from("v_temuan").select("id,kode_tingkat,urutan_tingkat").eq("id_inspeksi", rab.id_inspeksi),
    s.from("batas_biaya").select("persen_maksimum,tingkat_kerusakan(kode,nama)"),
    rab.id_pengesah ? s.from("pengguna").select("nama,jabatan").eq("id", rab.id_pengesah).maybeSingle() : Promise.resolve({ data: null }),
    s.from("gedung").select("*").eq("id", rab.id_gedung).single(),
  ]);
  const ids = new Set((items ?? []).map((i) => i.id_temuan));
  const tingkatMaks = (tk ?? []).filter((t) => ids.has(t.id)).sort((a, b) => b.urutan_tingkat - a.urutan_tingkat)[0]?.kode_tingkat ?? null;
  const b = (batas ?? []).find((x) => (x.tingkat_kerusakan as unknown as { kode: string })?.kode === tingkatMaks);
  // PP 16/2021 membatasi perawatan ringan bangunan gedung negara 30%; gedung lain mengikuti Permen PU 24/2008
  const negara = gedung?.jenis_hunian === "rumah_negara" && tingkatMaks === "R";
  return {
    rab,
    items: (items ?? []) as RabItem[],
    gedung,
    pengesah: pengesah as { nama: string; jabatan: string | null } | null,
    batas: b
      ? {
          persen: negara ? Math.min(30, Number(b.persen_maksimum)) : Number(b.persen_maksimum),
          tingkat: (b.tingkat_kerusakan as unknown as { nama: string }).nama,
          dasar: negara ? "PP 16/2021, bangunan gedung negara" : "Permen PU 24/2008",
        }
      : null,
  };
}
