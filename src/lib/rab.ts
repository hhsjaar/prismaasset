/**
 * Perhitungan biaya (proposal §4.5 & Permen PUPR 8/2023):
 *  BL  = Σ(koefisien × harga satuan dasar)        (tenaga + bahan + alat)
 *  BTL = BL × biaya umum & keuntungan (%)          (maks. 15%)
 *  HSP = BL + BTL
 *  Biaya item = volume (Q = D × f) × HSP
 *  PPN = subtotal × DPP × tarif                    (PPN 12% × DPP 11/12 = 11% efektif)
 *  Rasio = total RAB / (HSBGN × luas) × 100%       (dibandingkan batas Permen PU 24/2008)
 */
export type Koef = { kode_sd: string; nama: string; satuan: string; jenis: string; koefisien: number; harga: number | null };

export function hitungHSP(koef: Koef[], buPersen: number) {
  const lengkap = koef.length > 0 && koef.every((k) => k.harga !== null && k.harga !== undefined);
  const sub = (j: string) => koef.filter((k) => k.jenis === j).reduce((s, k) => s + k.koefisien * (k.harga ?? 0), 0);
  const tenaga = sub("tenaga"), bahan = sub("bahan"), alat = sub("alat");
  const bl = tenaga + bahan + alat;
  const btl = bl * (buPersen / 100);
  return { lengkap, tenaga, bahan, alat, bl, btl, hsp: lengkap ? Math.round((bl + btl) * 100) / 100 : null };
}

export function hitungPajak(subtotal: number, tarif: number, dpp: number) {
  const nilai = Math.round(subtotal * dpp * (tarif / 100));
  return { nilai, total: subtotal + nilai, tarifEfektif: dpp * tarif };
}

export function rasioBiaya(total: number, hsbgn: number | null, luas: number | null) {
  if (!hsbgn || !luas) return null;
  return (total / (hsbgn * luas)) * 100;
}

/**
 * Saran tingkat kerusakan dari persentase & batas (usulan, harus divalidasi).
 * Kerusakan struktural tidak disarankan "ringan": Permen PU 24/2008 membatasi ringan pada komponen non-struktural.
 */
export function saranTingkat(persen: number | null, tingkat: { kode: string; batas_bawah: number | null; batas_atas: number | null }[], struktural = false) {
  if (persen === null || persen === undefined) return null;
  if (persen <= 0) return "TR";
  const t = tingkat.find((t) => t.kode !== "TR" && persen >= Number(t.batas_bawah ?? 0) - 0.0011 && persen <= Number(t.batas_atas ?? 100));
  return struktural && t?.kode === "R" ? "S" : (t?.kode ?? null);
}

export const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
