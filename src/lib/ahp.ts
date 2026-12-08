/**
 * Analytic Hierarchy Process (Saaty) — pola kerja mengikuti lembar CRIT/AHP pada TUGAS1 (sebagai acuan pola, bukan isi):
 *  1) matriks perbandingan berpasangan resiprokal (skala 1–9),
 *  2) normalisasi kolom → rata-rata baris = bobot prioritas (eigenvector aproksimasi),
 *  3) λmaks = rata-rata((A·w)_i / w_i), CI = (λmaks − n)/(n − 1), CR = CI/RI, konsisten bila CR ≤ 0,10,
 *  4) banyak pakar → agregasi rata-rata geometrik elemen matriks,
 *  5) sintesis: skor global S_i = Σ_j W_j · w_ij, diurutkan menjadi peringkat prioritas.
 */
export const RANDOM_INDEX = [0, 0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49, 1.51, 1.48, 1.56, 1.57, 1.59];
export const BATAS_CR = 0.1;

export type Pasangan = { i: number; j: number; pembilang: number; penyebut: number };

export const SKALA_SAATY: { nilai: number; arti: string }[] = [
  { nilai: 1, arti: "Sama penting" },
  { nilai: 2, arti: "Antara sama dan sedikit lebih penting" },
  { nilai: 3, arti: "Sedikit lebih penting" },
  { nilai: 4, arti: "Antara sedikit dan jelas lebih penting" },
  { nilai: 5, arti: "Jelas lebih penting" },
  { nilai: 6, arti: "Antara jelas dan sangat jelas" },
  { nilai: 7, arti: "Sangat jelas lebih penting" },
  { nilai: 8, arti: "Antara sangat jelas dan mutlak" },
  { nilai: 9, arti: "Mutlak lebih penting" },
];

/** Bentuk matriks n×n dari daftar pasangan (indeks 0..n-1). Pasangan yang hilang → null. */
export function bentukMatriks(n: number, pasangan: Pasangan[]): (number | null)[][] {
  const A: (number | null)[][] = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? 1 : null)));
  for (const p of pasangan) {
    const v = p.pembilang / p.penyebut;
    A[p.i][p.j] = v;
    A[p.j][p.i] = 1 / v;
  }
  return A;
}

export const matriksLengkap = (A: (number | null)[][]): A is number[][] => A.every((r) => r.every((v) => v !== null));

export function agregasiGeometrik(matriks: number[][][]): number[][] {
  const n = matriks[0].length;
  const k = matriks.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => Math.pow(matriks.reduce((p, A) => p * A[r][c], 1), 1 / k)),
  );
}

export type HasilAHP = {
  n: number;
  jumlahKolom: number[];
  normal: number[][];
  bobot: number[];
  lambdaMaks: number;
  ci: number;
  ri: number;
  cr: number;
  konsisten: boolean;
  status: "konsisten" | "tidak_konsisten" | "tidak_perlu";
};

export function hitungAHP(A: number[][]): HasilAHP {
  const n = A.length;
  if (n === 1) {
    return { n, jumlahKolom: [1], normal: [[1]], bobot: [1], lambdaMaks: 1, ci: 0, ri: 0, cr: 0, konsisten: true, status: "tidak_perlu" };
  }
  const jumlahKolom = Array.from({ length: n }, (_, c) => A.reduce((s, r) => s + r[c], 0));
  const normal = A.map((r) => r.map((v, c) => v / jumlahKolom[c]));
  const bobot = normal.map((r) => r.reduce((s, v) => s + v, 0) / n);
  const Aw = A.map((r) => r.reduce((s, v, c) => s + v * bobot[c], 0));
  const lambdaMaks = Aw.reduce((s, v, i) => s + v / bobot[i], 0) / n;
  const ci = (lambdaMaks - n) / (n - 1);
  const ri = RANDOM_INDEX[n] ?? 1.59;
  const cr = ri === 0 ? 0 : ci / ri;
  const perluUji = n > 2;
  const konsisten = !perluUji || cr <= BATAS_CR + 1e-12;
  return {
    n, jumlahKolom, normal, bobot, lambdaMaks, ci: perluUji ? ci : 0, ri, cr: perluUji ? cr : 0, konsisten,
    status: perluUji ? (konsisten ? "konsisten" : "tidak_konsisten") : "tidak_perlu",
  };
}

/** Sintesis global: bobotKriteria[j], bobotLokal[j][alt] → skor & peringkat. */
export function sintesis(bobotKriteria: number[], bobotLokal: number[][]) {
  const m = bobotLokal[0]?.length ?? 0;
  const skor = Array.from({ length: m }, (_, a) => bobotKriteria.reduce((s, W, j) => s + W * bobotLokal[j][a], 0));
  const urut = skor.map((s, a) => ({ s, a })).sort((x, y) => y.s - x.s);
  const peringkat = Array(m).fill(0);
  urut.forEach((u, idx) => (peringkat[u.a] = idx + 1));
  return { skor, peringkat };
}

/** Semua pasangan (i<j) untuk n elemen. */
export const daftarPasangan = (n: number) => {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([i, j]);
  return out;
};
