import { wajib } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { FormInspeksi } from "../form-inspeksi";

export const metadata = { title: "Inspeksi baru" };

export default async function Baru({ searchParams }: { searchParams: Promise<{ gedung?: string }> }) {
  const { supabase } = await wajib(["admin", "user"]);
  const sp = await searchParams;
  return (
    <>
      <PageHeader crumbs={[{ href: "/app/inspeksi", label: "Inspeksi" }, { label: "Baru" }]} title="Inspeksi baru" desc="Kode inspeksi dibuat otomatis. Teknisi yang dipilih harus memiliki penugasan aktif pada gedung yang sama." />
      <Card className="max-w-3xl p-5">
        <FormInspeksi s={supabase} gedungAwal={sp.gedung} />
      </Card>
    </>
  );
}
