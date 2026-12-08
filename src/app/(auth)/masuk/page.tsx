import Link from "next/link";
import { ActionForm, Submit } from "@/components/form";
import { Alert, Field, Input } from "@/components/ui";
import { masuk } from "../actions";

export const metadata = { title: "Masuk" };

export default async function Masuk({ searchParams }: { searchParams: Promise<{ next?: string; galat?: string }> }) {
  const sp = await searchParams;
  return (
    <div>
      <h1 className="font-judul text-2xl font-semibold text-zaitun-900">Masuk ke PRISMA</h1>
      <p className="mt-1 text-sm text-beton-500">Masuk dengan email dan kata sandi akun Anda.</p>
      {sp.galat && <div className="mt-4"><Alert tone="merah">{sp.galat}</Alert></div>}
      <ActionForm action={masuk} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={sp.next ?? "/app"} />
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Kata sandi"><Input name="password" type="password" autoComplete="current-password" required /></Field>
        <div className="flex justify-end text-sm"><Link href="/lupa-sandi" className="text-zaitun-700 hover:underline">Lupa kata sandi?</Link></div>
        <Submit className="w-full" size="lg">Masuk</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-beton-500">
        Belum punya akun? <Link href="/daftar" className="font-semibold text-zaitun-700 hover:underline">Daftar</Link>
      </p>
    </div>
  );
}
