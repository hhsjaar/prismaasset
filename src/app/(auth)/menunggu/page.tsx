import { Clock } from "lucide-react";
import { getSesi } from "@/lib/auth";
import { redirect } from "next/navigation";
import { keluar } from "../actions";
import { Button } from "@/components/ui";

export const metadata = { title: "Menunggu aktivasi" };

export default async function Menunggu() {
  const { user, profil } = await getSesi();
  if (!user) redirect("/masuk");
  if (profil?.aktif) redirect("/app");
  return (
    <div className="text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-aksen-50 text-aksen-600"><Clock className="size-7" /></div>
      <h1 className="mt-4 text-2xl font-bold text-biru-900">Akun menunggu aktivasi</h1>
      <p className="mt-2 text-sm text-beton-600">
        Halo <b>{profil?.nama ?? user.email}</b>. Email Anda telah terverifikasi. Admin PRISMA perlu mengaktifkan akun,
        menetapkan peran, dan memberikan penugasan gedung sebelum Anda dapat mengakses data.
      </p>
      <form action={keluar} className="mt-6"><Button variant="outline">Keluar</Button></form>
    </div>
  );
}
