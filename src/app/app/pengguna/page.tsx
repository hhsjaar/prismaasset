import Link from "next/link";
import { wajib, namaPeran } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Input, PageHeader, Select } from "@/components/ui";
import { tanggal } from "@/lib/format";
import type { Peran } from "@/lib/types";
import { ubahPengguna } from "./actions";

export const metadata = { title: "Pengguna" };

export default async function Pengguna() {
  const { supabase, profil } = await wajib(["admin"]);
  const [{ data }, { data: tugas }] = await Promise.all([
    supabase.from("pengguna").select("*").order("aktif").order("dibuat", { ascending: false }),
    supabase.from("penugasan_pengguna").select("id_pengguna,status,gedung(id,nama_gedung)").eq("status", "aktif"),
  ]);
  return (
    <>
      <PageHeader title="Pengguna" desc="Aktivasi akun, peran (Admin · User/Operator · Teknisi), dan kewenangan pengesahan RAB. Penugasan gedung diatur dari halaman detail gedung." />
      <div className="space-y-3">
        {(data ?? []).map((u) => {
          const g = (tugas ?? []).filter((t) => t.id_pengguna === u.id).map((t) => t.gedung as unknown as { id: number; nama_gedung: string });
          return (
            <Card key={u.id} className="p-4 sm:p-5">
              <ActionForm action={ubahPengguna} className="grid items-center gap-4 lg:grid-cols-[1.4fr_160px_1fr_auto]">
                <input type="hidden" name="id" value={u.id} />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {u.nama || "—"} {u.id === profil.id && <Badge tone="biru">Anda</Badge>} {!u.aktif && <Badge tone="aksen">Menunggu aktivasi</Badge>}
                  </p>
                  <p className="truncate text-sm text-beton-500">{u.email} · terdaftar {tanggal(u.dibuat)}</p>
                  <p className="mt-1 flex flex-wrap gap-1 text-xs">
                    {g.length ? g.map((x) => <Link key={x.id} href={`/app/gedung/${x.id}?tab=penugasan`}><Badge>{x.nama_gedung}</Badge></Link>) : u.peran !== "admin" && <span className="text-beton-400">Belum ada penugasan gedung</span>}
                  </p>
                </div>
                <Select name="peran" defaultValue={u.peran}>{(Object.keys(namaPeran) as Peran[]).map((p) => <option key={p} value={p}>{namaPeran[p]}</option>)}</Select>
                <div className="grid gap-2">
                  <Input name="jabatan" defaultValue={u.jabatan ?? ""} placeholder="Jabatan" />
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox" name="aktif" defaultChecked={u.aktif} className="size-4 accent-biru-700" /> Aktif</label>
                    <label className="flex items-center gap-2"><input type="checkbox" name="boleh_sahkan_rab" defaultChecked={u.boleh_sahkan_rab} className="size-4 accent-aksen-600" /> Berwenang mengesahkan RAB</label>
                  </div>
                </div>
                <Submit size="sm">Simpan</Submit>
              </ActionForm>
            </Card>
          );
        })}
      </div>
      <Card className="mt-6">
        <CardHeader title="Ringkasan hak akses" />
        <div className="grid gap-4 p-5 text-sm md:grid-cols-3">
          <div><p className="font-semibold text-biru-900">Admin</p><p className="mt-1 text-beton-600">Kelola data gedung, area, ruang, akun, penugasan, data acuan teknis & biaya, kriteria & model AHP, input validasi pakar, audit log.</p></div>
          <div><p className="font-semibold text-biru-900">User / Operator</p><p className="mt-1 text-beton-600">Gedung yang ditugaskan: buat inspeksi, catat temuan, susun rencana, sesi AHP, QTO & RAB, laporan. Pengesahan RAB bila diberi kewenangan.</p></div>
          <div><p className="font-semibold text-biru-900">Teknisi</p><p className="mt-1 text-beton-600">Inspeksi yang ditugaskan: hasil pemeriksaan, temuan, pengukuran, foto, dan masukan teknis. Tidak mengubah data induk, AHP, atau RAB.</p></div>
        </div>
      </Card>
    </>
  );
}
