import Link from "next/link";
import { wajib } from "@/lib/auth";
import { Badge, Card, Empty, PageHeader, Select, Table, Td, Th, btn } from "@/components/ui";
import { waktu } from "@/lib/format";

export const metadata = { title: "Jejak audit" };

export default async function Audit({ searchParams }: { searchParams: Promise<{ entitas?: string; hal?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await wajib(["admin"]);
  const page = Math.max(1, Number(sp.hal ?? 1));
  let q = supabase.from("audit_log").select("*", { count: "exact" }).order("waktu", { ascending: false });
  if (sp.entitas) q = q.eq("nama_entitas", sp.entitas);
  const [{ data, count }, { data: user }] = await Promise.all([q.range((page - 1) * 50, page * 50 - 1), supabase.from("pengguna").select("id,nama")]);
  const nama = (id: string | null) => (id ? user?.find((u) => u.id === id)?.nama ?? id.slice(0, 8) : "sistem");
  const ENT = ["gedung", "inspeksi", "hasil_pemeriksaan", "temuan", "pengukuran_temuan", "rencana_penanganan", "qto_item", "rab", "ahp_model", "ahp_perbandingan_kriteria", "ahp_sesi", "harga_dasar", "metode", "pengguna", "penugasan_pengguna"];
  const maks = Math.ceil((count ?? 0) / 50);
  const diff = (a: Record<string, unknown> | null, b: Record<string, unknown> | null) =>
    Object.keys({ ...(a ?? {}), ...(b ?? {}) }).filter((k) => JSON.stringify(a?.[k]) !== JSON.stringify(b?.[k]));
  return (
    <>
      <PageHeader title="Jejak audit" desc="Setiap perubahan data penting mencatat pengguna, waktu, jenis aksi, nilai sebelum, dan nilai sesudah." />
      <form className="mb-4 flex gap-2">
        <Select name="entitas" defaultValue={sp.entitas ?? ""} className="w-auto"><option value="">Semua entitas</option>{ENT.map((e) => <option key={e} value={e}>{e}</option>)}</Select>
        <button className={btn("outline")}>Saring</button>
      </form>
      <Card>
        {data?.length ? (
          <Table>
            <thead><tr><Th>Waktu</Th><Th>Pengguna</Th><Th>Aksi</Th><Th>Entitas</Th><Th>Perubahan</Th></tr></thead>
            <tbody>
              {data.map((a) => {
                const kol = diff(a.nilai_sebelum, a.nilai_sesudah);
                return (
                  <tr key={a.id} className="align-top">
                    <Td className="text-xs">{waktu(a.waktu)}</Td>
                    <Td className="text-xs">{nama(a.id_pengguna)}</Td>
                    <Td><Badge tone={a.jenis_aksi === "delete" ? "merah" : a.jenis_aksi === "insert" ? "hijau" : "biru"}>{a.jenis_aksi}</Badge></Td>
                    <Td className="text-xs">{a.nama_entitas} #{a.id_objek}</Td>
                    <Td className="max-w-xl whitespace-normal text-xs">
                      <details>
                        <summary className="cursor-pointer text-beton-600">{a.jenis_aksi === "update" ? kol.join(", ") || "—" : `${kol.length} kolom`}</summary>
                        <div className="mt-2 grid gap-2 md:grid-cols-2">
                          <pre className="overflow-x-auto rounded bg-red-50 p-2 text-[10px]">{a.nilai_sebelum ? JSON.stringify(Object.fromEntries(kol.map((k) => [k, a.nilai_sebelum?.[k]])), null, 1) : "—"}</pre>
                          <pre className="overflow-x-auto rounded bg-emerald-50 p-2 text-[10px]">{a.nilai_sesudah ? JSON.stringify(Object.fromEntries(kol.map((k) => [k, a.nilai_sesudah?.[k]])), null, 1) : "—"}</pre>
                        </div>
                      </details>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : <Empty title="Belum ada catatan audit" />}
        <div className="flex items-center justify-between p-4 text-sm">
          <span>{count ?? 0} catatan · halaman {page}/{maks || 1}</span>
          <div className="flex gap-2">
            {page > 1 && <Link className={btn("outline", "sm")} href={`?${new URLSearchParams({ ...(sp.entitas ? { entitas: sp.entitas } : {}), hal: String(page - 1) })}`}>Sebelumnya</Link>}
            {page < maks && <Link className={btn("outline", "sm")} href={`?${new URLSearchParams({ ...(sp.entitas ? { entitas: sp.entitas } : {}), hal: String(page + 1) })}`}>Berikutnya</Link>}
          </div>
        </div>
      </Card>
    </>
  );
}
