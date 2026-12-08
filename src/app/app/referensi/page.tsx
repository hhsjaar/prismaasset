import { wajib } from "@/lib/auth";
import { PageHeader, Tabs } from "@/components/ui";
import { TabKomponen, TabMetode, TabTingkat } from "./tab-teknis";
import { TabAHSP, TabHarga, TabPeriode, TabSumber, TabSurvei } from "./tab-biaya";

export const metadata = { title: "Data acuan" };

const TABS = [
  ["komponen", "Komponen & kerusakan"], ["tingkat", "Tingkat & batas biaya"], ["metode", "Metode perbaikan"], ["ahsp", "AHSP & HSP"],
  ["harga", "Harga dasar"], ["periode", "Periode & HSBGN"], ["survei", "Survei harga"], ["sumber", "Sumber acuan"],
] as const;

export default async function Referensi({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab = sp.tab ?? "komponen";
  const { supabase: s, profil } = await wajib();
  const admin = profil.peran === "admin";
  return (
    <>
      <PageHeader title="Data acuan" desc={admin ? "Admin mengelola data induk teknis & biaya beserta status validasinya." : "Data acuan teknis dan biaya (hanya-baca)."} />
      <Tabs active={tab} items={TABS.map(([k, l]) => ({ key: k, label: l, href: `?tab=${k}` }))} />
      {tab === "komponen" && <TabKomponen s={s} admin={admin} />}
      {tab === "tingkat" && <TabTingkat s={s} admin={admin} />}
      {tab === "metode" && <TabMetode s={s} admin={admin} pilih={sp.m} />}
      {tab === "ahsp" && <TabAHSP s={s} admin={admin} item={sp.item} />}
      {tab === "harga" && <TabHarga s={s} admin={admin} q={sp.q} jenis={sp.jenis} hal={sp.hal} />}
      {tab === "periode" && <TabPeriode s={s} admin={admin} />}
      {tab === "survei" && <TabSurvei s={s} admin={admin} peran={profil.peran} />}
      {tab === "sumber" && <TabSumber s={s} admin={admin} />}
    </>
  );
}
