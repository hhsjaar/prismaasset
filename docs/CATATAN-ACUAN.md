# Catatan data acuan pelengkap (perlu validasi pakar)

Sesuai catatan klien: metode penanganan, AHSP, dan perhitungan RAB yang **tidak dijelaskan** dalam proposal maupun regulasi dilengkapi sebagai referensi pelengkap. Seluruh data berikut tersimpan di basis data dengan status `usulan` / `analogi_usulan` dan dapat diubah statusnya oleh Admin setelah divalidasi pakar (menu **Data Acuan**).

## 1. Batas tingkat kerusakan (usulan)

Proposal (Tabel 4.5) mengosongkan batas persentase. Usulan awal yang dipakai untuk *saran otomatis* (penilai tetap dapat memilih tingkat lain):

| Tingkat | Persentase kerusakan fisik | Batas biaya (Permen PU 24/2008) |
|---|---|---|
| Tidak rusak | 0% | — |
| Ringan | > 0 – 30% | ≤ 35% HSBGN |
| Sedang | > 30 – 45% | ≤ 45% HSBGN |
| Berat | > 45% | ≤ 65% HSBGN |

## 2. Item AHSP analogi (tidak tersedia di SE 47/SE/Dk/2026)

| Kode | Uraian | Satuan | Dasar analogi |
|---|---|---|---|
| AI-01 | Pembongkaran 1 m² keramik lantai/dinding termasuk spesi (manual) | m2 | Analogi koefisien SE 3.8.1 (pengerokan 1 m² permukaan, Pekerja 0,15 OH; Mandor 0,0075 OH). Item tidak tersedia di SE 47/2026. |
| AI-02 | Pembongkaran 1 m² plesteran dinding (manual) | m2 | Analogi kebutuhan pekerja pada plesteran SE 3.7.4 (Pekerja 0,2 OH; Mandor 0,01 OH). Item tidak tersedia di SE 47/2026. |
| AI-03 | Perbaikan 1 m' retak dinding non-struktural (alur-V + mortar polimer) | m | Tenaga dianalogikan dengan plesteran skoning SE 3.7.10 (per m'); bahan mortar polimer 0,5 kg/m' (usulan, alur ±1×1 cm). |
| AI-04 | Penggantian 1 m² kaca polos 5 mm pada rangka eksisting | m2 | Analogi SE 3.11.1.6 tanpa rangka aluminium (tenaga & sealant sama). |
| AI-06 | Penyetelan & perbaikan ringan 1 buah daun pintu/jendela kayu | bh | Analogi tenaga SE 1.6.27 (lepas/pasang daun pintu) + lem kayu 0,1 kg. |
| AI-07 | Perbaikan nat keramik 1 m² (kerok & isi ulang) | m2 | Usulan: tenaga ±1/3 pemasangan keramik SE 3.9.8.4; semen warna 0,5 kg/m². |

## 3. Item AHSP dengan bahan tanpa harga Perwal (perlu survei harga)

| Kode | Uraian | Catatan |
|---|---|---|
| SE-3.3.5 | Pemasangan 1 m' lisplang GRC/serat semen lebar 30 cm | Harga lisplang GRC belum tersedia di Perwal → perlu survei pasar. |
| SE-3.6.6 | Pemasangan 1 m² dinding partisi gypsum board 12 mm + rockwool | Rockwool & compound belum tersedia di Perwal → perlu survei pasar. |
| SE-3.8.11.2 | Pengecatan 1 m² tembok lama eksterior (1 cat dasar, 2 cat penutup) | Cat tembok eksterior belum tersedia di Perwal → perlu survei pasar. |

Item tersebut ditandai **belum lengkap** pada RAB (tanpa harga fiktif) sampai harga dasar dilengkapi melalui menu *Data Acuan → Survei harga* (minimal 3 vendor, normalisasi tanpa PPN, median).

## 4. Metode perbaikan (seluruhnya `usulan`)

| Kode | Metode | Item pekerjaan (QTO) |
|---|---|---|
| M-UMM-01 | Pembersihan permukaan & pengendalian lumut/jamur | SE-3.8.2 |
| M-ATP-01 | Penggantian genteng tanah liat rusak (parsial) | SE-1.6.34, SE-3.1.1.1 |
| M-ATP-02 | Penggantian genteng beton rusak (parsial) | SE-1.6.35, SE-3.1.1.4 |
| M-ATP-03 | Penggantian penutup atap seng/metal korosi atau bocor | SE-1.6.37, SE-3.1.3.8 |
| M-ATP-04 | Perbaikan nok/bubungan | SE-3.1.1.8 |
| M-ATP-05 | Pelapisan waterproofing pada area rembes/bocor | SE-3.4.4 |
| M-TLG-01 | Penggantian talang seng | SE-3.3.1 |
| M-LSP-01 | Pengecatan ulang lisplang kayu | SE-3.8.4 |
| M-LSP-02 | Penggantian lisplang kayu | SE-3.3.3, SE-3.8.4 |
| M-LSP-03 | Penggantian lisplang GRC | SE-3.3.5, SE-3.8.11.2 |
| M-DIN-01 | Pencucian & pengecatan ulang dinding interior | SE-3.8.2, SE-3.8.11.1 |
| M-DIN-02 | Pencucian & pengecatan ulang dinding eksterior | SE-3.8.2, SE-3.8.11.2 |
| M-DIN-03 | Perbaikan retak rambut/retak non-struktural | AI-03, SE-3.8.11.1 |
| M-DIN-04 | Perbaikan plesteran/acian lepas atau menggelembung | AI-02, SE-3.7.4, SE-3.7.8, SE-3.8.10.1 |
| M-DIN-05 | Penanganan dinding lembap/rembes dengan waterproofing | AI-02, SE-3.4.3, SE-3.7.4, SE-3.7.8, SE-3.8.10.1 |
| M-DIN-06 | Pembongkaran & pemasangan ulang dinding bata non-struktural | SE-1.6.7, SE-3.6.1.8, SE-3.7.4, SE-3.7.8, SE-3.8.10.1 |
| M-DKR-01 | Penggantian keramik dinding | AI-01, SE-3.10.1.4 |
| M-PRT-01 | Penggantian panel partisi gypsum | SE-1.6.24, SE-3.6.6, SE-3.8.10.1 |
| M-PLF-01 | Pengecatan ulang plafon | SE-3.8.20.1 |
| M-PLF-02 | Penggantian panel plafon parsial | SE-1.6.42, SE-3.5.2.2.1, SE-3.8.20.1 |
| M-PLF-03 | Penggantian plafon beserta rangka | SE-1.6.12, SE-3.5.3.1, SE-3.5.2.2.1, SE-3.8.20.1 |
| M-PLF-04 | Penggantian panel plafon kayu lapis | SE-1.6.42, SE-3.5.2.3.2, SE-3.8.20.1 |
| M-PLF-05 | Penggantian list plafon | SE-3.5.2.6 |
| M-PLF-06 | Penggantian plafon eksterior/teritis | SE-1.6.42, SE-3.5.2.2.1, SE-3.8.20.2 |
| M-LNT-01 | Perbaikan nat & sambungan keramik | AI-07 |
| M-LNT-02 | Penggantian keramik lantai (parsial) | AI-01, SE-3.9.8.4 |
| M-LNT-03 | Penggantian homogeneous tile (parsial) | AI-01, SE-3.9.4.3 |
| M-LNT-04 | Penggantian lantai vinyl | SE-1.6.15, SE-3.9.9.7 |
| M-LNT-05 | Penggantian plint lantai | SE-3.9.8.18 |
| M-PJD-01 | Penyetelan & perbaikan ringan daun pintu/jendela | AI-06 |
| M-PJD-02 | Penggantian aksesoris pintu/jendela | SE-3.11.4.2, SE-3.11.4.5 |
| M-PJD-03 | Pengecatan ulang kusen & daun pintu/jendela kayu | SE-3.8.4 |
| M-PJD-04 | Penggantian daun pintu panel kayu | SE-1.6.27, SE-3.11.1.11, SE-3.11.4.5, SE-3.11.4.2, SE-3.8.4 |
| M-PJD-05 | Penggantian daun pintu plywood rangkap | SE-1.6.27, SE-3.11.1.12, SE-3.11.4.5, SE-3.8.4 |
| M-PJD-06 | Penggantian kaca pintu/jendela | AI-04 |
| M-PJD-07 | Penggantian jendela/pintu kaca rangka aluminium | SE-1.6.31, SE-3.11.1.6 |
| M-PJD-08 | Penggantian kusen kayu | SE-1.6.25, SE-3.11.3.4, SE-3.8.4 |
| M-PJD-09 | Penggantian jendela nako | SE-3.11.2.1 |
| M-RLG-01 | Pengerokan karat & pengecatan ulang railing | SE-3.8.16 |
| M-RLG-02 | Penggantian railing besi | SE-3.13.4 |
| M-KAJ-01 | Kajian teknis lanjutan oleh ahli | — (kajian teknis) |

## 5. Matriks metode

Setiap jenis kerusakan (Permen PU 16/2010 §3.2) dipetakan ke metode untuk tingkat ringan, sedang, dan berat. Jenis kerusakan berpotensi struktural (mis. dinding melengkung/cembung, celah dinding–struktur, lantai amblas) diarahkan ke **M-KAJ-01 Kajian teknis lanjutan** dan tidak dihitung otomatis dalam RAB.

## 6. Asumsi biaya

- Biaya umum & keuntungan (BU) default **10%** (Perwal Semarang; Permen PUPR 8/2023 maks. 15%), dapat diubah per periode/AHSP.
- PPN **12% × DPP 11/12** (PMK 131/2024) → efektif 11%; harga Perwal belum termasuk PPN.
- Panel GRC 4 mm dikonversi dari HSD M.201 (per lembar 122×244 cm = 2,9768 m²).
- Talang seng dipadankan ke M.300 Seng Pelat; cat plafon eksterior dipadankan ke M.75 Cat Plafond — periksa kesetaraan spesifikasi.
- Kriteria AHP *Biaya*: arah preferensi masih usulan (biaya lebih efisien → lebih prioritas) dan harus ditetapkan pakar.

## Keputusan pemakaian acuan

- **Batas biaya perawatan.** Umum: Permen PU 24/2008 (35% / 45% / 65%). Gedung berjenis *rumah negara*: kerusakan ringan 30% mengikuti PP 16/2021 untuk bangunan gedung negara. Bila rusunawa atau gedung lain berstatus bangunan gedung negara, aturan ini perlu diperluas.
- **Ambang persentase kerusakan (30% / 45%)** dipertahankan. Angkanya sama dengan *Buku Panduan Tata Cara Identifikasi dan Verifikasi Kerusakan* untuk sekolah/madrasah (bagian 2, [salinan di situs Dindikbud Demak](https://dindikbud.demakkab.go.id/wp-content/uploads/2023/03/Penyesuaian-Panduan-Penilaian-Kerusakan-A5-rev-2020.10.21cover-1.pdf)). Itu panduan, bukan peraturan, dan persentase akhirnya gabungan berbobot seluruh komponen; PRISMA menerapkannya per komponen sebagai analogi. Rasio pada formulir Permen PU 16/2010 tidak dipakai karena menghitung elemen yang rusak.
- **Temuan berindikasi struktural** minimal disarankan *sedang*, mengikuti definisi kualitatif Permen PU 24/2008. Penilai tetap dapat memilih tingkat lain.
- **Bobot AHP awal** tidak diubah (K1 44%, K4 26%, K3 15%, K2 9%, K5 5%). Tidak ditemukan sumber yang menetapkan angkanya; statusnya tafsiran sampai pakar mengisi matriks, yang otomatis menggantikan penilaian sistem.
