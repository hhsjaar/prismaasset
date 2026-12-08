export const rupiah = (n: number | string | null | undefined, digits = 0) =>
  n === null || n === undefined || n === ""
    ? "—"
    : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(n));

export const angka = (n: number | string | null | undefined, digits = 2) =>
  n === null || n === undefined || n === "" ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(Number(n));

export const persen = (n: number | string | null | undefined, digits = 2) =>
  n === null || n === undefined || n === "" ? "—" : `${angka(n, digits)}%`;

export const tanggal = (d: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Intl.DateTimeFormat("id-ID", opts).format(new Date(d)) : "—";

export const waktu = (d: string | Date | null | undefined) =>
  tanggal(d, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const label = (s: string | null | undefined) =>
  s ? s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "—";

export const num = (v: FormDataEntryValue | null) => {
  if (v === null || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
export const str = (v: FormDataEntryValue | null) => {
  const s = (v ?? "").toString().trim();
  return s === "" ? null : s;
};
