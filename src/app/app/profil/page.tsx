import { wajib, namaPeran } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Card, CardHeader, Field, Input, PageHeader } from "@/components/ui";
import { gantiSandi, ubahProfil } from "../pengguna/actions";

export const metadata = { title: "Profil" };

export default async function Profil() {
  const { profil } = await wajib();
  return (
    <>
      <PageHeader title="Profil" desc={<span className="flex flex-wrap items-center gap-2">{profil.email} <Badge tone="biru">{namaPeran[profil.peran]}</Badge>{profil.boleh_sahkan_rab && <Badge tone="aksen">Berwenang mengesahkan RAB</Badge>}</span>} />
      <div className="grid max-w-4xl gap-6 md:grid-cols-2">
        <Card>
          <CardHeader title="Data diri" />
          <ActionForm action={ubahProfil} className="space-y-3 p-5">
            <Field label="Nama"><Input name="nama" defaultValue={profil.nama} required /></Field>
            <Field label="Jabatan"><Input name="jabatan" defaultValue={profil.jabatan ?? ""} /></Field>
            <Field label="Telepon"><Input name="telepon" defaultValue={profil.telepon ?? ""} /></Field>
            <Submit>Simpan</Submit>
          </ActionForm>
        </Card>
        <Card>
          <CardHeader title="Kata sandi" />
          <ActionForm action={gantiSandi} resetOnSuccess className="space-y-3 p-5">
            <Field label="Kata sandi baru"><Input name="password" type="password" minLength={8} required /></Field>
            <Field label="Ulangi"><Input name="password2" type="password" minLength={8} required /></Field>
            <Submit variant="outline">Ganti kata sandi</Submit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
