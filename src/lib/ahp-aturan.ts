/**
 * Aturan AHP otomatis PRISMA. BUKAN penilaian pakar: regulasi tidak menetapkan angka bobot,
 * sehingga urutan dan skor di bawah adalah tafsiran yang menunggu validasi pakar.
 */
import type { Pasangan } from "./ahp";

export const PENILAI_SISTEM = "Sistem PRISMA (otomatis, bukan pakar)";
export const MODEL_AWAL = "Model awal acuan regulasi (belum divalidasi pakar)";
export const TUJUAN_MODEL_AWAL =
  "Disusun otomatis dari definisi kriteria proposal dengan keselamatan sebagai pertimbangan utama (PP 16/2021, Permen PU 24/2008). Regulasi tidak menetapkan angka bobot; nilai ini menunggu validasi pakar.";

export const KRITERIA_AWAL = [
  { kode: "K1", nama: "Keamanan", urutan: 1, definisi_operasional: "Dampak temuan terhadap keselamatan pengguna dan risiko apabila penanganan ditunda.", indikator: "Konsekuensi (cedera/kerugian), tingkat paparan pengguna, kemungkinan memburuk.", arah_preferensi: "Risiko keselamatan lebih tinggi → prioritas lebih tinggi." },
  { kode: "K2", nama: "Biaya", urutan: 2, definisi_operasional: "Aspek efisiensi dan keterjangkauan biaya penanganan.", indikator: "Perkiraan biaya penanganan relatif, kebutuhan pendanaan.", arah_preferensi: "USULAN: biaya penanganan yang lebih efisien/terjangkau dinilai lebih prioritas — arah final ditetapkan pakar." },
  { kode: "K3", nama: "Waktu", urutan: 3, definisi_operasional: "Urgensi waktu penanganan dan konsekuensi apabila perbaikan tertunda (bukan durasi pekerjaan).", indikator: "Laju perburukan, dampak penundaan terhadap fungsi.", arah_preferensi: "Konsekuensi penundaan lebih besar → prioritas lebih tinggi." },
  { kode: "K4", nama: "Pengaruh Konstruksi", urutan: 4, definisi_operasional: "Dampak kerusakan terhadap elemen lain, fungsi komponen, atau keterkaitan konstruksi.", indikator: "Potensi rambatan kerusakan, keterkaitan dengan elemen lain.", arah_preferensi: "Potensi rambatan lebih besar → prioritas lebih tinggi." },
  { kode: "K5", nama: "Estetika", urutan: 5, definisi_operasional: "Dampak kerusakan terhadap penampilan visual dan kualitas ruang.", indikator: "Keterlihatan, luas pengaruh visual, kesesuaian tampilan.", arah_preferensi: "Dampak visual lebih besar (area publik) → prioritas lebih tinggi." },
];

/** [kriteria i, kriteria j, pembilang, penyebut] — urutan K1 > K4 > K3 > K2 > K5. */
export const PERBANDINGAN_AWAL: [string, string, number, number][] = [
  ["K1", "K2", 5, 1], ["K1", "K3", 3, 1], ["K1", "K4", 2, 1], ["K1", "K5", 7, 1],
  ["K2", "K3", 1, 2], ["K2", "K4", 1, 3], ["K2", "K5", 2, 1],
  ["K3", "K4", 1, 2], ["K3", "K5", 3, 1],
  ["K4", "K5", 5, 1],
];

export type DataTemuan = {
  kode_tingkat: string;
  kelompok_komponen: string;
  nama_jenis: string;
  persentase_kerusakan: number | null;
  indikasi_struktural: boolean;
  kategori_objek: string | null;
};

const BISA_JATUH = /atap|langit|dinding luar|lisplang|talang|railing/i;
const RAMBAT_AIR = /atap|talang|dinding luar/i;
const CEPAT_MEMBURUK = /bocor|rembes|lembab|lembap|jamur|retak|lapuk|korosi|karat|lepas|rayap/i;

/** Skor 1–5 sebuah temuan terhadap satu kriteria; null bila kriteria tidak punya aturan. */
export function skorTemuan(kode: string, t: DataTemuan): number | null {
  const tingkat = t.kode_tingkat === "B" ? 4 : t.kode_tingkat === "S" ? 2 : 1;
  const p = Number(t.persentase_kerusakan ?? 0);
  const luas = p >= 65 ? 4 : p >= 30 ? 3 : p >= 10 ? 2 : 1;
  const batas = (n: number) => Math.min(5, Math.max(1, n));
  switch (kode) {
    case "K1": return batas(tingkat + (BISA_JATUH.test(t.kelompok_komponen) ? 1 : 0) + (t.indikasi_struktural ? 1 : 0));
    case "K2": return batas(5 - tingkat); // makin ringan makin terjangkau
    case "K3": return batas(tingkat + (CEPAT_MEMBURUK.test(t.nama_jenis) ? 1 : 0));
    case "K4": return batas(tingkat + (RAMBAT_AIR.test(t.kelompok_komponen) ? 1 : 0));
    case "K5": return batas(luas + (t.kategori_objek === "publik" || t.kategori_objek === "semi_privat" ? 1 : 0));
    default: return null;
  }
}

/** Perbandingan berpasangan skala Saaty dari selisih skor: sama = 1, selisih d = d + 1. */
export function pasanganOtomatis(ids: number[], skor: number[]): Pasangan[] {
  const hasil: Pasangan[] = [];
  for (let a = 0; a < ids.length; a++)
    for (let b = a + 1; b < ids.length; b++) {
      const d = skor[a] - skor[b];
      hasil.push({ i: ids[a], j: ids[b], pembilang: d > 0 ? d + 1 : 1, penyebut: d < 0 ? 1 - d : 1 });
    }
  return hasil;
}
