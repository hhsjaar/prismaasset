import Link from "next/link";
import { ActionForm, Submit } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { daftar } from "../actions";

export const metadata = { title: "Daftar" };

export default function Daftar() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-biru-900">Buat akun</h1>
      <p className="mt-1 text-sm text-beton-500">
        Setelah verifikasi email, Admin akan mengaktifkan akun dan menetapkan peran (User/Operator atau Teknisi) serta penugasan gedung.
      </p>
      <ActionForm action={daftar} className="mt-6 space-y-4">
        <Field label="Nama lengkap" required><Input name="nama" autoComplete="name" required minLength={3} /></Field>
        <Field label="Email" required><Input name="email" type="email" autoComplete="email" required /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kata sandi" required><Input name="password" type="password" autoComplete="new-password" required minLength={8} /></Field>
          <Field label="Ulangi" required><Input name="password2" type="password" autoComplete="new-password" required minLength={8} /></Field>
        </div>
        <Submit className="w-full" size="lg">Daftar</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-beton-500">
        Sudah punya akun? <Link href="/masuk" className="font-semibold text-biru-700 hover:underline">Masuk</Link>
      </p>
    </div>
  );
}
