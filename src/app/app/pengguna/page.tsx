import { Trash2, UserPlus } from "lucide-react";
import { Modal } from "@/components/modal";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { wajib, namaPeran } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Field, Input, PageHeader, Select } from "@/components/ui";
import { tanggal } from "@/lib/format";
import type { Peran } from "@/lib/types";
import { hapusPengguna, tambahPengguna, ubahPengguna } from "./actions";

export const metadata = { title: "Pengguna" };

export default async function Pengguna() {
  const { supabase, profil } = await wajib(["admin"]);
  const [{ data }, { data: tugas }] = await Promise.all([
    supabase.from("pengguna").select("*").order("aktif").order("dibuat", { ascending: false }),
    supabase.from("penugasan_pengguna").select("id_pengguna,status,gedung(id,nama_gedung)").eq("status", "aktif"),
  ]);
  return (
    <>
      <PageHeader
        title="Pengguna"
        desc="Akun, peran (Admin · User/Operator · Teknisi), dan kewenangan pengesahan RAB. Penugasan gedung diatur dari halaman detail gedung."
        action={
          <Modal size="sm" variant="aksen" trigger={<><UserPlus className="size-4" /> Tambah pengguna</>} title="Tambah pengguna">
            <ActionForm action={tambahPengguna} className="space-y-3">
              <Field label="Nama lengkap" required><Input name="nama" required minLength={3} /></Field>
              <Field label="Email" required><Input name="email" type="email" required autoComplete="off" /></Field>
              <Field label="Kata sandi awal" required hint="Minimal 8 karakter"><Input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
              <Field label="Peran"><Select name="peran" defaultValue="user">{(Object.keys(namaPeran) as Peran[]).map((p) => <option key={p} value={p}>{namaPeran[p]}</option>)}</Select></Field>
              <Submit variant="aksen" className="w-full">Buat akun</Submit>
            </ActionForm>
          </Modal>
        }
      />
      <div className="space-y-3">
        {(data ?? []).map((u) => {
          const g = (tugas ?? []).filter((t) => t.id_pengguna === u.id).map((t) => t.gedung as unknown as { id: number; nama_gedung: string });
          return (
            <Card key={u.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {u.nama || "—"} {u.id === profil.id && <Badge tone="biru">Anda</Badge>}
                    <Badge tone="netral">{namaPeran[u.peran as Peran]}</Badge>
                    {!u.aktif && <Badge tone="aksen">Belum aktif</Badge>}
                    {u.boleh_sahkan_rab && <Badge tone="hijau">Pengesah RAB</Badge>}
                  </p>
                  <p className="truncate text-sm text-beton-500">{u.email} · terdaftar {tanggal(u.dibuat)}{u.jabatan ? ` · ${u.jabatan}` : ""}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1 text-xs">
                    {g.length ? g.map((x) => <Link key={x.id} href={`/app/gedung/${x.id}?tab=penugasan`}><Badge>{x.nama_gedung}</Badge></Link>) : u.peran !== "admin" && <span className="text-beton-400">Belum ada penugasan gedung</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                {u.id !== profil.id && (
                  <ActionForm action={hapusPengguna} hideMessage>
                    <input type="hidden" name="id" value={u.id} />
                    <Submit size="sm" variant="ghost" className="text-red-600" confirm={`Hapus akun ${u.nama || u.email} secara permanen? Penugasannya ikut terhapus.`}><Trash2 className="size-3.5" /><span className="sr-only">Hapus akun</span></Submit>
                  </ActionForm>
                )}
                <Modal size="sm" btnSize="sm" variant="outline" trigger={<><Pencil className="size-3.5" /> Ubah</>} title={u.nama || u.email} desc={u.email}>
                  <ActionForm action={ubahPengguna} className="space-y-4">
                    <input type="hidden" name="id" value={u.id} />
                    <Field label="Peran"><Select name="peran" defaultValue={u.peran}>{(Object.keys(namaPeran) as Peran[]).map((p) => <option key={p} value={p}>{namaPeran[p]}</option>)}</Select></Field>
                    <Field label="Jabatan"><Input name="jabatan" defaultValue={u.jabatan ?? ""} /></Field>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="aktif" defaultChecked={u.aktif} className="size-4 accent-zaitun-700" /> Akun aktif</label>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="boleh_sahkan_rab" defaultChecked={u.boleh_sahkan_rab} className="size-4 accent-aksen-600" /> Berwenang mengesahkan RAB</label>
                    <Submit className="w-full">Simpan</Submit>
                  </ActionForm>
                </Modal>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      <Card className="mt-6">
        <CardHeader title="Ringkasan hak akses" />
        <div className="grid gap-4 p-5 text-sm md:grid-cols-3">
          <div><p className="font-semibold text-zaitun-900">Admin</p><p className="mt-1 text-beton-600">Kelola data gedung, area, ruang, akun, penugasan, data acuan teknis & biaya, kriteria & model AHP, input validasi pakar, audit log.</p></div>
          <div><p className="font-semibold text-zaitun-900">User / Operator</p><p className="mt-1 text-beton-600">Gedung yang ditugaskan: buat inspeksi, catat temuan, susun rencana, sesi AHP, QTO & RAB, laporan. Pengesahan RAB bila diberi kewenangan.</p></div>
          <div><p className="font-semibold text-zaitun-900">Teknisi</p><p className="mt-1 text-beton-600">Inspeksi yang ditugaskan: hasil pemeriksaan, temuan, pengukuran, foto, dan masukan teknis. Tidak mengubah data induk, AHP, atau RAB.</p></div>
        </div>
      </Card>
    </>
  );
}
