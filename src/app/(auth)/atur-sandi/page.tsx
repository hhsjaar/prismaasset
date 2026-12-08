import { ActionForm, Submit } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { aturSandi } from "../actions";

export const metadata = { title: "Kata sandi baru" };

export default function AturSandi() {
  return (
    <div>
      <h1 className="font-judul text-2xl font-semibold text-zaitun-900">Kata sandi baru</h1>
      <ActionForm action={aturSandi} className="mt-6 space-y-4">
        <Field label="Kata sandi baru"><Input name="password" type="password" minLength={8} required /></Field>
        <Field label="Ulangi"><Input name="password2" type="password" minLength={8} required /></Field>
        <Submit className="w-full" size="lg">Simpan</Submit>
      </ActionForm>
    </div>
  );
}
