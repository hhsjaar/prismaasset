import Link from "next/link";
import { ActionForm, Submit } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { daftar } from "../actions";

export const metadata = { title: "Daftar" };

const PERAN = [
  ["user", "Operator", "Membuat inspeksi, menyusun prioritas dan RAB."],
  ["teknisi", "Teknisi", "Melihat seluruh data dan memperbarui data temuan."],
] as const;

export default function Daftar() {
  return (
    <div>
      <h1 className="font-judul text-2xl font-semibold text-zaitun-900">Buat akun</h1>
      <p className="mt-1 text-sm text-beton-500">
        Pilih peran Anda, akun langsung aktif tanpa persetujuan Admin. Operator memerlukan penugasan gedung dari Admin.
      </p>
      <ActionForm action={daftar} className="mt-6 space-y-4">
        <fieldset>
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-beton-600">Daftar sebagai <span className="text-aksen-600">*</span></legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {PERAN.map(([nilai, nama, tugas]) => (
              <label key={nilai} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-beton-300 p-3 transition hover:bg-beton-50 has-[:checked]:border-zaitun-600 has-[:checked]:bg-zaitun-50">
                <input type="radio" name="peran" value={nilai} required className="mt-0.5 size-4 accent-zaitun-700" />
                <span>
                  <span className="block text-sm font-semibold text-zaitun-900">{nama}</span>
                  <span className="block text-xs text-beton-500">{tugas}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Nama lengkap" required><Input name="nama" autoComplete="name" required minLength={3} /></Field>
        <Field label="Email" required><Input name="email" type="email" autoComplete="email" required /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kata sandi" required><Input name="password" type="password" autoComplete="new-password" required minLength={8} /></Field>
          <Field label="Ulangi" required><Input name="password2" type="password" autoComplete="new-password" required minLength={8} /></Field>
        </div>
        <Submit className="w-full" size="lg">Daftar</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-beton-500">
        Sudah punya akun? <Link href="/masuk" className="font-semibold text-zaitun-700 hover:underline">Masuk</Link>
      </p>
    </div>
  );
}
