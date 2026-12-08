import { notFound } from "next/navigation";
import { wajib } from "@/lib/auth";
import { label, persen, tanggal } from "@/lib/format";
import { Kop } from "../../kop";

export const metadata = { title: "Laporan inspeksi" };

export default async function CetakInspeksi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await wajib();
  const { data: i } = await supabase.from("inspeksi").select("*, gedung(*), teknisi:pengguna!inspeksi_id_teknisi_fkey(nama)").eq("id", id).maybeSingle();
  if (!i) notFound();
  const [{ data: hasil }, { data: temuan }, { data: rencana }, { data: sesi }] = await Promise.all([
    supabase.from("v_hasil_pemeriksaan").select("*").eq("id_inspeksi", id).order("kode_area"),
    supabase.from("v_temuan").select("*").eq("id_inspeksi", id).order("id"),
    supabase.from("rencana_penanganan").select("id_temuan,versi,kode_metode,status_validasi,metode(nama_metode)").order("versi", { ascending: false }),
    supabase.from("ahp_sesi").select("id").eq("id_inspeksi", id).in("status", ["final", "dihitung"]).order("versi_sesi", { ascending: false }).limit(1),
  ]);
  const { data: prior } = sesi?.[0] ? await supabase.from("ahp_sintesis").select("id_temuan,peringkat,skor_global").eq("id_sesi", sesi[0].id) : { data: [] as { id_temuan: number; peringkat: number; skor_global: number }[] };
  const rp = new Map<number, { kode_metode: string; nama: string; status: string }>();
  (rencana ?? []).forEach((r) => { if (!rp.has(r.id_temuan)) rp.set(r.id_temuan, { kode_metode: r.kode_metode, nama: (r.metode as unknown as { nama_metode: string })?.nama_metode, status: r.status_validasi }); });
  const g = i.gedung as unknown as { nama_gedung: string; kode_gedung: string; alamat: string };
  const stat = (s: string) => (hasil ?? []).filter((h) => h.status_pemeriksaan === s).length;
  return (
    <article className="text-[11px] text-beton-900">
      <Kop judul="Laporan Hasil Pemeriksaan Kondisi Bangunan" sub={`${i.kode} · ${g.nama_gedung} · ${tanggal(i.tanggal)}`} />
      <p className="mb-3">Jenis: {label(i.jenis_inspeksi)} · Teknisi: {(i.teknisi as unknown as { nama: string } | null)?.nama ?? "—"} · Status: {label(i.status)}</p>
      <h2 className="mb-1 mt-4 text-sm font-bold text-zaitun-900">A. Ringkasan pemeriksaan</h2>
      <p>Komponen diperiksa: {hasil?.length ?? 0} — tidak rusak {stat("tidak_rusak")}, rusak {stat("rusak")}, tidak berlaku {stat("tidak_berlaku")}, tidak dapat diperiksa {stat("tidak_dapat_diperiksa")}, belum diperiksa {stat("belum_diperiksa")}.</p>
      <h2 className="mb-1 mt-4 text-sm font-bold text-zaitun-900">B. Daftar temuan kerusakan</h2>
      <table className="w-full border-collapse">
        <thead><tr className="bg-beton-200 text-left">{["Kode", "Lokasi", "Komponen", "Jenis", "Tingkat", "%", "Cakupan", "Metode", "Prioritas"].map((h) => <th key={h} className="border border-beton-300 px-1.5 py-1">{h}</th>)}</tr></thead>
        <tbody>
          {(temuan ?? []).map((t) => {
            const p = prior?.find((x) => x.id_temuan === t.id);
            const r = rp.get(t.id);
            return (
              <tr key={t.id} className="align-top">
                <td className="border border-beton-300 px-1.5 py-1 font-semibold">{t.kode}</td>
                <td className="border border-beton-300 px-1.5 py-1">{t.nama_area}{t.nama_ruang ? ` / ${t.nama_ruang}` : ""}</td>
                <td className="border border-beton-300 px-1.5 py-1">{t.nama_komponen}</td>
                <td className="border border-beton-300 px-1.5 py-1">{t.nama_jenis}</td>
                <td className="border border-beton-300 px-1.5 py-1">{t.nama_tingkat}</td>
                <td className="border border-beton-300 px-1.5 py-1 text-right">{persen(t.persentase_kerusakan)}</td>
                <td className="border border-beton-300 px-1.5 py-1">{label(t.status_cakupan)}</td>
                <td className="border border-beton-300 px-1.5 py-1">{r ? `${r.kode_metode} ${r.nama}` : "—"}</td>
                <td className="border border-beton-300 px-1.5 py-1 text-center">{p ? `${p.peringkat} (${Number(p.skor_global).toFixed(3)})` : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h2 className="mb-1 mt-4 text-sm font-bold text-zaitun-900">C. Hasil pemeriksaan per komponen</h2>
      <table className="w-full border-collapse">
        <thead><tr className="bg-beton-200 text-left">{["Area / ruang", "Kelompok", "Komponen", "Status", "Alasan / catatan"].map((h) => <th key={h} className="border border-beton-300 px-1.5 py-1">{h}</th>)}</tr></thead>
        <tbody>
          {(hasil ?? []).map((h) => (
            <tr key={h.id}>
              <td className="border border-beton-300 px-1.5 py-1">{h.kode_area}{h.kode_ruang ? ` / ${h.kode_ruang}` : ""}</td>
              <td className="border border-beton-300 px-1.5 py-1">{h.kelompok_komponen}</td>
              <td className="border border-beton-300 px-1.5 py-1">{h.nama_komponen}</td>
              <td className="border border-beton-300 px-1.5 py-1">{label(h.status_pemeriksaan)}</td>
              <td className="border border-beton-300 px-1.5 py-1">{[h.alasan, h.catatan].filter(Boolean).join(" · ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-[10px] text-beton-500">Katalog jenis kerusakan mengacu Permen PU No. 16/PRT/M/2010; kelompok komponen mengacu PP No. 16/2021 Pasal 208 ayat (3). Batas tingkat kerusakan dan metode bertanda usulan memerlukan validasi pakar.</p>
    </article>
  );
}
