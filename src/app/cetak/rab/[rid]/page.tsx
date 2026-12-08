import { notFound } from "next/navigation";
import { wajib } from "@/lib/auth";
import { ambilRAB } from "@/lib/rab-data";
import { RabRingkasan, RabTabel } from "@/components/rab-tabel";
import { label, tanggal, waktu } from "@/lib/format";
import { Kop } from "../../kop";

export const metadata = { title: "Cetak RAB" };

export default async function CetakRAB({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase } = await wajib(["admin", "user"]);
  const d = await ambilRAB(supabase, Number(rid));
  if (!d) notFound();
  const { rab, items, gedung } = d;
  return (
    <article className="text-beton-900">
      <Kop judul="Rencana Anggaran Biaya Perawatan" sub={`${rab.nomor_rab} · Status: ${label(rab.status)}`} />
      <table className="mb-4 w-full text-xs">
        <tbody>
          {[
            ["Gedung", `${gedung.nama_gedung} (${gedung.kode_gedung})`, "Inspeksi", `${rab.kode_inspeksi} · ${tanggal(rab.tanggal_inspeksi)}`],
            ["Alamat", gedung.alamat ?? "—", "Periode harga", rab.nama_periode],
            ["Luas lantai", `${gedung.luas_lantai_m2} m²`, "Dicetak", waktu(new Date())],
          ].map((r, i) => (
            <tr key={i}><td className="w-28 py-0.5 text-beton-500">{r[0]}</td><td className="py-0.5 font-medium">{r[1]}</td><td className="w-28 py-0.5 text-beton-500">{r[2]}</td><td className="py-0.5 font-medium">{r[3]}</td></tr>
          ))}
        </tbody>
      </table>
      <RabTabel items={items} cetak />
      <div className="mt-4 ml-auto max-w-md"><RabRingkasan rab={rab} batas={d.batas} /></div>
      <p className="mt-4 text-[10px] leading-relaxed text-beton-500">
        Harga satuan pekerjaan dihitung dari koefisien AHSP (SE Dirjen Bina Konstruksi No. 47/SE/Dk/2026 Lampiran VI; item bertanda analogi merupakan referensi pelengkap yang perlu validasi pakar)
        dan harga satuan dasar Perwal Kota Semarang No. 30/2025 jo. 55/2025 (belum termasuk PPN), ditambah biaya umum & keuntungan. Urutan pekerjaan mengikuti prioritas AHP bila tersedia.
      </p>
      <div className="mt-10 grid grid-cols-2 gap-10 text-center text-xs">
        <div><p>Disusun oleh,</p><div className="h-16" /><p className="border-t border-beton-400 pt-1">Penyusun</p></div>
        <div><p>Disahkan oleh,</p><div className="h-16" /><p className="border-t border-beton-400 pt-1 font-semibold">{d.pengesah?.nama ?? "………………………"}</p><p>{d.pengesah?.jabatan ?? ""}</p></div>
      </div>
    </article>
  );
}
