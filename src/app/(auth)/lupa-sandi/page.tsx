import Link from "next/link";
import { ActionForm, Submit } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { lupaSandi } from "../actions";

export const metadata = { title: "Lupa kata sandi" };

export default function Lupa() {
  return (
    <div>
      <h1 className="font-judul text-2xl font-semibold text-zaitun-900">Atur ulang kata sandi</h1>
      <p className="mt-1 text-sm text-beton-500">Masukkan email akun Anda. Kami akan mengirim tautan pengaturan ulang.</p>
      <ActionForm action={lupaSandi} className="mt-6 space-y-4">
        <Field label="Email"><Input name="email" type="email" required /></Field>
        <Submit className="w-full" size="lg">Kirim tautan</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm"><Link href="/masuk" className="text-zaitun-700 hover:underline">Kembali ke halaman masuk</Link></p>
    </div>
  );
}
