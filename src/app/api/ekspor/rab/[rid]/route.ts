import { NextResponse } from "next/server";
import { getSesi } from "@/lib/auth";
import { ambilRAB } from "@/lib/rab-data";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(_: Request, { params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, profil } = await getSesi();
  if (!profil?.aktif) return new NextResponse("Tidak diizinkan", { status: 401 });
  const d = await ambilRAB(supabase, Number(rid));
  if (!d) return new NextResponse("Tidak ditemukan", { status: 404 });
  const rows: unknown[][] = [
    ["Nomor RAB", d.rab.nomor_rab], ["Gedung", d.rab.nama_gedung], ["Periode", d.rab.nama_periode], ["Status", d.rab.status], [],
    ["No", "Kelompok", "Uraian", "Volume", "Satuan", "Harga satuan", "Jumlah", "Lengkap"],
    ...d.items.map((i, k) => [k + 1, i.kelompok_snapshot, i.uraian_snapshot, i.volume_snapshot, i.satuan_snapshot, i.harga_satuan_snapshot, i.jumlah_biaya, i.lengkap ? "ya" : "tidak"]),
    [], ["", "", "Subtotal", "", "", "", d.rab.subtotal], ["", "", "PPN", "", "", "", d.rab.nilai_pajak], ["", "", "Total", "", "", "", d.rab.total_rab],
  ];
  const csv = "﻿" + rows.map((r) => r.map(esc).join(";")).join("\r\n");
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${String(d.rab.nomor_rab).replace(/[^\w.-]+/g, "_")}.csv"` },
  });
}
