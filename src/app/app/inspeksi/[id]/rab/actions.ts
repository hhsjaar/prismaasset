"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { jalankan, pesanDb } from "@/lib/aksi";
import { hargaItems } from "@/lib/harga";
import { hitungPajak, rasioBiaya } from "@/lib/rab";
import { str } from "@/lib/format";
import type { ActionState } from "@/lib/types";

const KLAS_HSBGN: Record<string, string> = { sederhana: "sederhana", tidak_sederhana: "tidak_sederhana", khusus: "tidak_sederhana" };

export async function susunRAB(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id_inspeksi = Number(fd.get("id_inspeksi"));
  const { data: ins } = await s.from("inspeksi").select("id,id_periode,gedung(klasifikasi,luas_lantai_m2)").eq("id", id_inspeksi).single();
  if (!ins?.id_periode) return { error: "Tetapkan periode harga pada pengaturan inspeksi terlebih dahulu." };
  const g = ins.gedung as unknown as { klasifikasi: string; luas_lantai_m2: number };

  const { data: temuan } = await s.from("v_temuan").select("id,kode,nama_jenis,nama_komponen,nama_area,nama_ruang,kode_tingkat").eq("id_inspeksi", id_inspeksi).eq("status_cakupan", "dalam_cakupan");
  if (!temuan?.length) return { error: "Tidak ada temuan dalam cakupan." };
  const { data: rp } = await s.from("rencana_penanganan").select("id,id_temuan,versi").in("id_temuan", temuan.map((t) => t.id)).order("versi", { ascending: false });
  const rencana = new Map<number, number>();
  (rp ?? []).forEach((r) => { if (!rencana.has(r.id_temuan)) rencana.set(r.id_temuan, r.id); });
  if (!rencana.size) return { error: "Belum ada rencana penanganan & QTO untuk temuan dalam cakupan." };
  const { data: qto } = await s.from("v_qto_item").select("*").in("id_rencana", [...rencana.values()]).order("id");
  if (!qto?.length) return { error: "QTO masih kosong. Susun QTO pada setiap rencana penanganan terlebih dahulu." };

  const { data: sesi } = await s.from("ahp_sesi").select("id,status").eq("id_inspeksi", id_inspeksi).in("status", ["final", "dihitung"]).order("versi_sesi", { ascending: false }).limit(1);
  const idSesi = sesi?.[0]?.id ?? null;
  const { data: sint } = idSesi ? await s.from("ahp_sintesis").select("id_temuan,peringkat,skor_global").eq("id_sesi", idSesi) : { data: [] as { id_temuan: number; peringkat: number; skor_global: number }[] };
  const rank = new Map((sint ?? []).map((x) => [x.id_temuan, x.peringkat]));

  const [{ data: per }, { data: hsb }, { data: ada }, harga] = await Promise.all([
    s.from("periode_harga").select("*").eq("id", ins.id_periode).single(),
    s.from("hsbgn").select("harga_per_m2").eq("id_periode", ins.id_periode).eq("klasifikasi_gedung", KLAS_HSBGN[g.klasifikasi] ?? "tidak_sederhana").maybeSingle(),
    s.from("rab").select("versi").eq("id_inspeksi", id_inspeksi).order("versi", { ascending: false }).limit(1),
    hargaItems(s, ins.id_periode, qto.map((q) => q.id_item)),
  ]);

  const urutTemuan = [...temuan].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999) || a.id - b.id);
  let urutan = 0;
  const items = urutTemuan.flatMap((t) =>
    qto.filter((q) => q.id_temuan === t.id).map((q) => {
      const h = harga.get(q.id_item)!;
      const vol = Number(q.volume);
      const lengkap = h.lengkap && h.hsp !== null && vol > 0;
      return {
        id_qto_item: q.id,
        id_item: q.id_item,
        id_temuan: t.id,
        urutan: ++urutan,
        kelompok_snapshot: `${rank.has(t.id) ? `P${rank.get(t.id)} · ` : ""}${t.kode} — ${t.nama_jenis} ${t.nama_komponen} (${t.nama_area}${t.nama_ruang ? ` / ${t.nama_ruang}` : ""})`,
        uraian_snapshot: `${q.kode_item} ${q.uraian}`,
        satuan_snapshot: q.satuan,
        volume_snapshot: vol,
        harga_satuan_snapshot: h.hsp,
        sumber_harga_snapshot: h.sumber,
        rincian_ahsp: { bu: h.bu, bl: h.bl, tenaga: h.tenaga, bahan: h.bahan, alat: h.alat, koef: h.koef, kurang: h.kurang, formula: q.formula_volume, keterangan: q.keterangan },
        lengkap,
        jumlah_biaya: lengkap ? Math.round(vol * h.hsp! * 100) / 100 : null,
      };
    }),
  );
  const subtotal = Math.round(items.reduce((s2, i) => s2 + (i.jumlah_biaya ?? 0), 0));
  const pj = hitungPajak(subtotal, Number(per!.tarif_ppn), Number(per!.dpp_faktor));
  const hsbgn = hsb?.harga_per_m2 ? Number(hsb.harga_per_m2) : null;
  const { data: rab, error } = await s
    .from("rab")
    .insert({
      id_inspeksi,
      id_sesi: idSesi,
      id_periode: ins.id_periode,
      versi: (ada?.[0]?.versi ?? 0) + 1,
      subtotal,
      bu_persen_snapshot: per!.biaya_umum_keuntungan,
      tarif_pajak_snapshot: per!.tarif_ppn,
      dpp_faktor_snapshot: per!.dpp_faktor,
      nilai_pajak: pj.nilai,
      total_rab: pj.total,
      hsbgn_snapshot: hsbgn,
      luas_snapshot: g.luas_lantai_m2,
      rasio_biaya: rasioBiaya(pj.total, hsbgn, Number(g.luas_lantai_m2)),
      item_belum_lengkap: items.filter((i) => !i.lengkap).length,
      catatan_revisi: str(fd.get("catatan_revisi")),
      revisi_dari_id: fd.get("revisi_dari_id") ? Number(fd.get("revisi_dari_id")) : null,
    })
    .select("id")
    .single();
  if (error) return { error: pesanDb(error) };
  const e2 = await s.from("rab_item").insert(items.map((i) => ({ ...i, id_rab: rab.id })));
  if (e2.error) {
    await s.from("rab").delete().eq("id", rab.id);
    return { error: pesanDb(e2.error) };
  }
  redirect(`/app/inspeksi/${id_inspeksi}/rab/${rab.id}`);
}

export async function ubahStatusRAB(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const id = Number(fd.get("id"));
  return jalankan(
    () => s.from("rab").update({ status: String(fd.get("status")) }).eq("id", id),
    [`/app/inspeksi/${fd.get("id_inspeksi")}`],
    String(fd.get("status")) === "final" ? "RAB difinalkan dan disimpan sebagai snapshot." : "Status RAB diperbarui.",
  );
}

export async function hapusRAB(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await createClient();
  const { error } = await s.from("rab").delete().eq("id", Number(fd.get("id")));
  if (error) return { error: pesanDb(error) };
  redirect(`/app/inspeksi/${fd.get("id_inspeksi")}/rab`);
}
