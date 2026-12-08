// Uji unit perhitungan AHP & RAB. Jalankan: node scripts/test/ahp.test.ts  (Node ≥ 22.6 / strip-types)
import assert from "node:assert/strict";
import { agregasiGeometrik, bentukMatriks, hitungAHP, sintesis } from "../../src/lib/ahp.ts";
import { PERBANDINGAN_AWAL, pasanganOtomatis, skorTemuan } from "../../src/lib/ahp-aturan.ts";
import { hitungHSP, hitungPajak, rasioBiaya, saranTingkat, median } from "../../src/lib/rab.ts";

// 1) Matriks konsisten sempurna (w = 4:2:1) → CR = 0
const A = bentukMatriks(3, [
  { i: 0, j: 1, pembilang: 2, penyebut: 1 },
  { i: 0, j: 2, pembilang: 4, penyebut: 1 },
  { i: 1, j: 2, pembilang: 2, penyebut: 1 },
]) as number[][];
const r = hitungAHP(A);
assert.ok(Math.abs(r.bobot[0] - 4 / 7) < 1e-9 && Math.abs(r.bobot[2] - 1 / 7) < 1e-9, "bobot 4:2:1");
assert.ok(Math.abs(r.cr) < 1e-9 && r.konsisten, "CR 0");

// 2) Contoh klasik Saaty (n=3): [[1,1/3,5],[3,1,7],[1/5,1/7,1]] → CR ≈ 0.056
const B = bentukMatriks(3, [
  { i: 0, j: 1, pembilang: 1, penyebut: 3 },
  { i: 0, j: 2, pembilang: 5, penyebut: 1 },
  { i: 1, j: 2, pembilang: 7, penyebut: 1 },
]) as number[][];
const rb = hitungAHP(B);
assert.ok(rb.cr > 0.04 && rb.cr < 0.08 && rb.konsisten, `CR klasik ${rb.cr}`);
assert.ok(rb.bobot[1] > rb.bobot[0] && rb.bobot[0] > rb.bobot[2], "urutan bobot");

// 3) Inkonsisten: A>B (9), B>C (9), C>A (9)
const C = bentukMatriks(3, [
  { i: 0, j: 1, pembilang: 9, penyebut: 1 },
  { i: 1, j: 2, pembilang: 9, penyebut: 1 },
  { i: 0, j: 2, pembilang: 1, penyebut: 9 },
]) as number[][];
assert.equal(hitungAHP(C).konsisten, false, "matriks siklik tidak konsisten");

// 4) n=2 → tidak perlu uji, n=1 → bobot 1
assert.equal(hitungAHP([[1, 3], [1 / 3, 1]]).status, "tidak_perlu");
assert.deepEqual(hitungAHP([[1]]).bobot, [1]);

// 5) Agregasi geometrik tetap resiprokal
const G = agregasiGeometrik([A, B]);
assert.ok(Math.abs(G[0][1] * G[1][0] - 1) < 1e-12, "resiprokal");

// 6) Sintesis
const s = sintesis([0.6, 0.4], [[0.7, 0.3], [0.2, 0.8]]);
assert.deepEqual(s.peringkat, [1, 2]);
assert.ok(Math.abs(s.skor[0] - 0.5) < 1e-12 && Math.abs(s.skor[1] - 0.5) < 1e-12, "skor global Σ W·w");

// 7) HSP, PPN, rasio
const h = hitungHSP([
  { kode_sd: "L.01.01", nama: "Pekerja", satuan: "OH", jenis: "tenaga", koefisien: 0.2, harga: 145000 },
  { kode_sd: "M.53", nama: "PC", satuan: "kg", jenis: "bahan", koefisien: 6.24, harga: 1500 },
], 10);
assert.equal(h.bl, 29000 + 9360);
assert.equal(h.hsp, Math.round((29000 + 9360) * 1.1 * 100) / 100);
assert.equal(hitungHSP([{ kode_sd: "X", nama: "x", satuan: "", jenis: "bahan", koefisien: 1, harga: null }], 10).hsp, null, "harga kosong → belum lengkap");
assert.equal(hitungPajak(1_000_000, 12, 11 / 12).nilai, 110000, "PPN efektif 11%");
assert.ok(Math.abs(rasioBiaya(6_730_000, 6_730_000, 100)! - 1) < 1e-12);
assert.equal(saranTingkat(25, [{ kode: "R", batas_bawah: 0.001, batas_atas: 30 }, { kode: "S", batas_bawah: 30.001, batas_atas: 45 }, { kode: "B", batas_bawah: 45.001, batas_atas: 100 }]), "R");
assert.equal(saranTingkat(37.5, [{ kode: "R", batas_bawah: 0.001, batas_atas: 30 }, { kode: "S", batas_bawah: 30.001, batas_atas: 45 }, { kode: "B", batas_bawah: 45.001, batas_atas: 100 }]), "S");
assert.equal(saranTingkat(10, [{ kode: "R", batas_bawah: 0.001, batas_atas: 30 }], true), "S"); // struktural minimal sedang
assert.equal(saranTingkat(30.0005, [{ kode: "R", batas_bawah: 0.001, batas_atas: 30 }, { kode: "S", batas_bawah: 30.001, batas_atas: 45 }]), "S");
assert.equal(median([3, 1, 2]), 2);
assert.equal(median([4, 1, 2, 3]), 2.5);
console.log("✓ Semua uji AHP & RAB lulus", { crKlasik: rb.cr.toFixed(4), bobotKlasik: rb.bobot.map((x) => x.toFixed(4)) });

// Aturan otomatis: bobot awal konsisten, dan semua kombinasi skor 1–5 (s.d. 6 temuan) tetap CR ≤ 0,10
const idx = (k: string) => Number(k.slice(1)) - 1;
const awal = hitungAHP(bentukMatriks(5, PERBANDINGAN_AWAL.map(([i, j, a, b]) => ({ i: idx(i), j: idx(j), pembilang: a, penyebut: b }))) as number[][]);
assert.ok(awal.konsisten && awal.bobot[0] > awal.bobot[3] && awal.bobot[3] > awal.bobot[2], "model awal konsisten");
let crMaks = 0;
for (let n = 2; n <= 6; n++)
  for (let x = 0; x < 5 ** n; x++) {
    const skor = Array.from({ length: n }, (_, k) => (Math.floor(x / 5 ** k) % 5) + 1);
    const h = hitungAHP(bentukMatriks(n, pasanganOtomatis(skor.map((_, k) => k), skor)) as number[][]);
    crMaks = Math.max(crMaks, h.cr);
  }
assert.ok(crMaks <= 0.1, `CR otomatis maks ${crMaks}`);
const dasar = { kelompok_komponen: "Lantai", nama_jenis: "Noda", persentase_kerusakan: 5, indikasi_struktural: false, kategori_objek: null };
assert.ok(skorTemuan("K1", { ...dasar, kode_tingkat: "B" })! > skorTemuan("K1", { ...dasar, kode_tingkat: "R" })!, "berat lebih berisiko");
console.log(`✓ Aturan AHP otomatis konsisten (CR maks ${crMaks.toFixed(4)})`);
