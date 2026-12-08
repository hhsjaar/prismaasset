import { Modal } from "@/components/modal";
import { KeyRound, Pencil } from "lucide-react";
import { wajib, namaPeran } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Dl, Field, Input, PageHeader } from "@/components/ui";
import { gantiSandi, ubahProfil } from "../pengguna/actions";

export const metadata = { title: "Profil" };

export default async function Profil() {
  const { profil } = await wajib();
  return (
    <>
      <PageHeader title="Profil" desc={<span className="flex flex-wrap items-center gap-2">{profil.email} <Badge tone="biru">{namaPeran[profil.peran]}</Badge>{profil.boleh_sahkan_rab && <Badge tone="aksen">Berwenang mengesahkan RAB</Badge>}</span>} />
      <Card className="max-w-3xl">
        <CardHeader
          title="Data diri"
          action={
            <div className="flex flex-wrap gap-2">
              <Modal size="sm" btnSize="sm" trigger={<><Pencil className="size-3.5" /> Ubah data</>} title="Ubah data diri">
                <ActionForm action={ubahProfil} className="space-y-3">
                  <Field label="Nama"><Input name="nama" defaultValue={profil.nama} required /></Field>
                  <Field label="Jabatan"><Input name="jabatan" defaultValue={profil.jabatan ?? ""} /></Field>
                  <Field label="Telepon"><Input name="telepon" defaultValue={profil.telepon ?? ""} /></Field>
                  <Submit className="w-full">Simpan</Submit>
                </ActionForm>
              </Modal>
              <Modal size="sm" btnSize="sm" variant="outline" trigger={<><KeyRound className="size-3.5" /> Ganti kata sandi</>} title="Ganti kata sandi">
                <ActionForm action={gantiSandi} className="space-y-3">
                  <Field label="Kata sandi baru"><Input name="password" type="password" minLength={8} required /></Field>
                  <Field label="Ulangi"><Input name="password2" type="password" minLength={8} required /></Field>
                  <Submit className="w-full">Ganti kata sandi</Submit>
                </ActionForm>
              </Modal>
            </div>
          }
        />
        <div className="p-5">
          <Dl cols={3} items={[["Nama", profil.nama || "—"], ["Jabatan", profil.jabatan || "—"], ["Telepon", profil.telepon || "—"]]} />
        </div>
      </Card>
    </>
  );
}
