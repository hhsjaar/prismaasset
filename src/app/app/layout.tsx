import { wajib, namaPeran } from "@/lib/auth";
import { Shell } from "@/components/shell";
import { keluar } from "@/app/(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profil } = await wajib();
  return (
    <Shell nama={profil.nama || profil.email} peran={profil.peran} namaPeran={namaPeran[profil.peran]} keluar={keluar}>
      {children}
    </Shell>
  );
}
