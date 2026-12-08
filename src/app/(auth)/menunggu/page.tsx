import { Clock } from "lucide-react";
import { getSesi } from "@/lib/auth";
import { redirect } from "next/navigation";
import { keluar } from "../actions";
import { Button } from "@/components/ui";

export const metadata = { title: "Akun nonaktif" };

export default async function Menunggu() {
  const { user, profil } = await getSesi();
  if (!user) redirect("/masuk");
  if (profil?.aktif) redirect("/app");
  return (
    <div className="text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-aksen-50 text-aksen-600"><Clock className="size-7" /></div>
      <h1 className="mt-4 font-judul text-2xl font-semibold text-zaitun-900">Akun belum aktif</h1>
      <p className="mt-2 text-sm text-beton-600">
        Halo <b>{profil?.nama ?? user.email}</b>. Akun Anda sedang tidak aktif. Hubungi Admin PRISMA untuk mengaktifkannya.
      </p>
      <form action={keluar} className="mt-6"><Button variant="outline">Keluar</Button></form>
    </div>
  );
}
