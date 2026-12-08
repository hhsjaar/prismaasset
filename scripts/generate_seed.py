#!/usr/bin/env python3
"""
Generator seed data acuan PRISMA -> supabase/migrations/0003_seed_acuan.sql

Sumber data:
  * Katalog jenis kerusakan  : Permen PU No. 16/PRT/M/2010 Lampiran §3.2 (komponen arsitektural)
  * Kelompok komponen minimum: PP No. 16/2021 Pasal 208 ayat (3)
  * Tingkat & batas biaya    : Permen PU No. 24/PRT/M/2008 Bab III.D
  * Koefisien AHSP           : SE Dirjen Bina Konstruksi No. 47/SE/Dk/2026 Lampiran VI (Cipta Karya)
  * Harga satuan dasar & HSBGN: Perwal Kota Semarang No. 30/2025 jo. No. 55/2025 (TA 2026)
  * Item/metode yang tidak tersedia di regulasi dilengkapi sebagai 'analogi_usulan' / 'usulan'
    dan WAJIB divalidasi pakar sebelum menjadi rekomendasi final (proposal §4.4, Tabel 4.21).

Jalankan:  python3 scripts/generate_seed.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HSD = json.load(open(os.path.join(ROOT, "scripts/data/hsd_perwal_semarang_2026.json"), encoding="utf-8"))
MIG = os.path.join(ROOT, "supabase/migrations")

def q(v):
    if v is None: return "null"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return repr(v)
    return "'" + str(v).replace("'", "''") + "'"

sql = ["-- AUTO-GENERATED oleh scripts/generate_seed.py — jangan diedit manual.",
       "-- Data acuan PRISMA (katalog teknis, metode, matriks, AHSP, harga dasar, HSBGN, kriteria AHP).", ""]

# ---------------------------------------------------------------- sumber acuan
SUMBER = [
  ("PP16-2021", "Peraturan Pemerintah", "16", 2021, "Peraturan Pelaksanaan UU No. 28/2002 tentang Bangunan Gedung", "Pasal 208 ayat (3); Pasal 218; Lampiran III Tabel III.27–III.42"),
  ("UU20-2011", "Undang-Undang", "20", 2011, "Rumah Susun", None),
  ("PP13-2021", "Peraturan Pemerintah", "13", 2021, "Penyelenggaraan Rumah Susun", None),
  ("PKP4-2025", "Peraturan Menteri PKP", "4", 2025, "Rumah Susun Milik (dokumen rencana teknis perawatan & pengesahan pengelola)", None),
  ("PU24-2008", "Peraturan Menteri PU", "24/PRT/M/2008", 2008, "Pedoman Pemeliharaan dan Perawatan Bangunan Gedung", "Bab III.D Tingkat Kerusakan"),
  ("PU16-2010", "Peraturan Menteri PU", "16/PRT/M/2010", 2010, "Pedoman Teknis Pemeriksaan Berkala Bangunan Gedung", "Lampiran §3.2 Kerusakan Komponen Arsitektural"),
  ("PUPR22-2018", "Peraturan Menteri PUPR", "22/PRT/M/2018", 2018, "Pembangunan Bangunan Gedung Negara", None),
  ("PUPR8-2023", "Peraturan Menteri PUPR", "8", 2023, "Pedoman Penyusunan Perkiraan Biaya Pekerjaan Konstruksi Bidang PUPR", "HSP = BL + BTL (biaya umum & keuntungan maks. 15%)"),
  ("SE47-2026-L6", "Surat Edaran Dirjen Bina Konstruksi", "47/SE/Dk/2026", 2026, "Lampiran VI — AHSP Bidang Cipta Karya", None),
  ("SE47-2026-L2", "Surat Edaran Dirjen Bina Konstruksi", "47/SE/Dk/2026", 2026, "Lampiran II — Acuan dalam Penyusunan AHSP", None),
  ("PERWAL30-2025", "Peraturan Wali Kota Semarang", "30", 2025, "Standarisasi Harga Satuan Bahan Bangunan, Upah dan Analisa Pekerjaan TA 2026", "Lampiran I (HSBGN), Lampiran III (HSD)"),
  ("PERWAL55-2025", "Peraturan Wali Kota Semarang", "55", 2025, "Perubahan atas Perwal No. 30/2025 (penyesuaian harga satuan bahan, upah, alat)", None),
  ("SAATY-2012", "Buku", None, 2012, "Saaty & Vargas — Models, Methods, Concepts & Applications of the AHP", "Skala 1–9, CI, CR, Random Index"),
  ("PMK131-2024", "Peraturan Menteri Keuangan", "131", 2024, "Tarif PPN 12% dengan DPP nilai lain 11/12 untuk barang/jasa non-mewah (tarif efektif 11%)", None),
  ("REF-PELENGKAP", "Referensi pelengkap (disusun AI)", None, 2026,
   "Referensi teknis pelengkap praktik perawatan korektif (SNI terkait, pedoman pabrikan, literatur pemeliharaan) — perlu validasi pakar", None),
]
for s in SUMBER:
    sql.append(f"insert into public.sumber_acuan (kode, jenis_dokumen, nomor, tahun, judul, pasal_lampiran) values ({q(s[0])},{q(s[1])},{q(s[2])},{q(s[3])},{q(s[4])},{q(s[5])});")
def sid(kode): return f"(select id from public.sumber_acuan where kode={q(kode)})"
sql.append("")

# ---------------------------------------------------------------- tingkat kerusakan
TINGKAT = [
  ("TR", "Tidak rusak", 0, "Hasil pemeriksaan menunjukkan tidak ditemukan kerusakan pada komponen yang diperiksa.", "Komponen utuh, berfungsi, tanpa cacat visual.", 0, 0),
  ("R", "Rusak ringan", 1, "Kerusakan terutama pada komponen non-struktural (penutup atap, langit-langit, penutup lantai, dinding pengisi); proporsi kerusakan fisik ≤ 30% dari kuantitas komponen.", "Retak rambut, cat pudar/kotor, elemen lepas setempat; fungsi komponen masih berjalan.", 0.001, 30),
  ("S", "Rusak sedang", 2, "Kerusakan pada sebagian komponen non-struktural dan/atau komponen struktural ringan; proporsi kerusakan fisik > 30% s.d. 45%.", "Plesteran lepas, panel plafon jatuh sebagian, keramik pecah berkelompok; fungsi terganggu sebagian.", 30.001, 45),
  ("B", "Rusak berat", 3, "Kerusakan pada sebagian besar komponen; proporsi kerusakan fisik > 45%. Perbaikan/penggantian memerlukan dokumen rencana teknis perawatan.", "Komponen tidak berfungsi, runtuh/hilang luas, membahayakan pengguna.", 45.001, 100),
]
for t in TINGKAT:
    sql.append(f"insert into public.tingkat_kerusakan (kode,nama,urutan,definisi_operasional,indikator,batas_bawah,batas_atas,id_sumber,status_validasi) values "
               f"({q(t[0])},{q(t[1])},{t[2]},{q(t[3])},{q(t[4])},{t[5]},{t[6]},{sid('PU24-2008')},'usulan');")
sql.append("-- Batas persentase (30%/45%) merupakan usulan berbasis praktik penilaian kerusakan & analogi Permen PU 24/2008; perlu validasi pakar.")
for kode, persen in (("R", 35), ("S", 45), ("B", 65)):
    sql.append(f"insert into public.batas_biaya (id_tingkat,id_sumber,persen_maksimum,dasar_perhitungan,periode_berlaku) values "
               f"((select id from public.tingkat_kerusakan where kode={q(kode)}),{sid('PU24-2008')},{persen},"
               f"'Persentase maksimum biaya perawatan terhadap harga satuan tertinggi pembangunan gedung baru (HSBGN) untuk tipe/kelas dan lokasi sama','2026');")
sql.append("")

# ---------------------------------------------------------------- komponen (PP 16/2021 Ps. 208(3))
# (kode, kelompok, nama, material, lokasi, satuan, dasar_ukur)
KOMPONEN = [
  ("ATP-GTL", "Penutup atap", "Penutup atap genteng tanah liat", "Genteng tanah liat (palentong)", "eksterior", "m2", "luas"),
  ("ATP-GTB", "Penutup atap", "Penutup atap genteng beton", "Genteng beton", "eksterior", "m2", "luas"),
  ("ATP-MTL", "Penutup atap", "Penutup atap metal/seng", "Metal lembaran/seng gelombang", "eksterior", "m2", "luas"),
  ("ATP-NOK", "Penutup atap", "Nok/bubungan", "Nok genteng + adukan", "eksterior", "m", "panjang"),
  ("TLG-SNG", "Talang", "Talang seng", "Seng pelat BJLS", "eksterior", "m", "panjang"),
  ("LSP-KYU", "Lisplang", "Lisplang kayu", "Papan kayu kelas I/II", "eksterior", "m", "panjang"),
  ("LSP-GRC", "Lisplang", "Lisplang GRC/serat semen", "GRC", "eksterior", "m", "panjang"),
  ("DLR-PLS", "Dinding luar", "Dinding luar plester-aci-cat", "Pasangan bata + plester + cat eksterior", "eksterior", "m2", "luas"),
  ("DDL-PLS", "Dinding dalam", "Dinding dalam plester-aci-cat", "Pasangan bata + plester + cat interior", "interior", "m2", "luas"),
  ("DDL-KRM", "Dinding dalam", "Dinding keramik", "Keramik dinding 20×20 cm", "interior", "m2", "luas"),
  ("DDL-PRT", "Dinding dalam", "Dinding partisi gypsum", "Gypsum board rangka hollow", "interior", "m2", "luas"),
  ("PLF-PNL", "Langit-langit", "Langit-langit panel GRC/gypsum", "Panel GRC/gypsum + rangka hollow", "interior", "m2", "luas"),
  ("PLF-TRP", "Langit-langit", "Langit-langit kayu lapis (tripleks)", "Kayu lapis + rangka kayu", "interior", "m2", "luas"),
  ("PLF-EKS", "Langit-langit", "Langit-langit teritis/eksterior", "Panel GRC", "eksterior", "m2", "luas"),
  ("PLF-LIS", "Langit-langit", "List plafon", "List gypsum/kayu profil", "interior", "m", "panjang"),
  ("LNT-KRM", "Lantai", "Penutup lantai keramik", "Keramik 30×30 / 40×40 cm", "interior", "m2", "luas"),
  ("LNT-HTL", "Lantai", "Penutup lantai homogeneous tile", "Homogeneous tile 60×60 cm", "interior", "m2", "luas"),
  ("LNT-VNL", "Lantai", "Penutup lantai vinyl", "Vinyl 30×30 cm", "interior", "m2", "luas"),
  ("LNT-PLN", "Lantai", "Plint lantai", "Plint keramik", "interior", "m", "panjang"),
  ("PJD-PKY", "Pintu dan jendela", "Daun pintu kayu/panel", "Kayu kelas I/II / plywood", "keduanya", "bh", "jumlah"),
  ("PJD-KSN", "Pintu dan jendela", "Kusen pintu/jendela kayu", "Kayu kelas II/III 6/12", "keduanya", "m", "panjang"),
  ("PJD-JKA", "Pintu dan jendela", "Jendela/pintu kaca rangka aluminium", "Aluminium + kaca 5–6 mm", "keduanya", "m2", "luas"),
  ("PJD-JKY", "Pintu dan jendela", "Jendela kaca rangka kayu", "Kayu + kaca 5 mm", "keduanya", "bh", "jumlah"),
  ("PJD-NKO", "Pintu dan jendela", "Jendela nako / bovenlicht", "Nako aluminium + kaca 5 mm", "keduanya", "m2", "luas"),
  ("PJD-AKS", "Pintu dan jendela", "Aksesoris pintu & jendela", "Kunci, engsel, door closer, kait angin", "keduanya", "bh", "jumlah"),
  ("RLG-BSI", "Railing & pagar pengaman", "Railing tangga/selasar besi", "Pipa besi + cat", "keduanya", "m", "panjang"),
]
for k in KOMPONEN:
    sql.append(f"insert into public.komponen (kode,kelompok,nama_komponen,material,lokasi,satuan_ukur,dasar_ukur,id_sumber) values "
               f"({q(k[0])},{q(k[1])},{q(k[2])},{q(k[3])},{q(k[4])},{q(k[5])},{q(k[6])},{sid('PP16-2021')});")
sql.append("")

# ---------------------------------------------------------------- metode perbaikan
# kode: (nama, ringkasan, langkah, material, peralatan, kompetensi, waktu, pembatasan, status, items[(kode_item, dasar_volume, faktor, catatan)])
METODE = {
 "M-UMM-01": ("Pembersihan permukaan & pengendalian lumut/jamur",
   "Pencucian bidang terkontaminasi lumut, jamur, noda, kemudian dibiarkan kering.",
   "1) Pasang pengaman area kerja.\n2) Sikat kering bagian lumut/jamur.\n3) Cuci dengan air sabun/larutan pembersih, bilas.\n4) Biarkan kering ≥ 24 jam; identifikasi sumber kelembapan.",
   "Sabun/larutan pembersih, air", "Sikat, ember, tangga", "Pekerja (pengawasan mandor)", "0,5 hari/20 m²",
   "Bila sumber kelembapan berasal dari kebocoran, tangani sumbernya lebih dahulu.", "usulan",
   [("SE-3.8.2", "luas", 1, "Luas bidang terdampak")]),
 "M-ATP-01": ("Penggantian genteng tanah liat rusak (parsial)",
   "Bongkar genteng retak/pecah/hilang lalu pasang genteng baru sejenis.",
   "1) Periksa reng & kaso di bawah genteng rusak.\n2) Bongkar genteng rusak secara hati-hati.\n3) Ganti reng/kaso bila lapuk (kajian terpisah).\n4) Pasang genteng baru, kunci susunan & kemiringan.\n5) Uji siram untuk memastikan tidak bocor.",
   "Genteng palentong sejenis", "Tangga, tali pengaman, perancah ringan", "Tukang kayu/atap bersertifikat kerja ketinggian", "1 hari/15 m²",
   "Kerusakan rangka atap (kuda-kuda/gording) di luar cakupan → kajian struktur.", "usulan",
   [("SE-1.6.34", "luas", 1, "Luas genteng dibongkar"), ("SE-3.1.1.1", "luas", 1, "Luas genteng dipasang")]),
 "M-ATP-02": ("Penggantian genteng beton rusak (parsial)",
   "Bongkar genteng beton retak/pecah/hilang lalu pasang genteng beton baru.",
   "1) Periksa reng & kaso.\n2) Bongkar genteng rusak.\n3) Pasang genteng beton baru dan paku pada reng sesuai ketentuan pabrikan.\n4) Uji siram.",
   "Genteng beton, paku 2\"–5\"", "Tangga, tali pengaman", "Tukang kayu/atap", "1 hari/12 m²",
   "Kerusakan rangka atap → kajian struktur.", "usulan",
   [("SE-1.6.35", "luas", 1, "Luas dibongkar"), ("SE-3.1.1.4", "luas", 1, "Luas dipasang")]),
 "M-ATP-03": ("Penggantian penutup atap seng/metal korosi atau bocor",
   "Bongkar lembaran berkarat/berlubang, pasang penutup atap metal baru.",
   "1) Bongkar lembaran korosi/bocor.\n2) Periksa gording/reng; ganti bagian lapuk.\n3) Pasang atap metal menerus/seng gelombang dengan overlap sesuai pabrikan.\n4) Pasang sekrup + seal karet, uji siram.",
   "Atap metal menerus 0,4 mm, sekrup", "Bor, gunting seng, tali pengaman", "Tukang atap", "1 hari/20 m²",
   None, "usulan",
   [("SE-1.6.37", "luas", 1, None), ("SE-3.1.3.8", "luas", 1, None)]),
 "M-ATP-04": ("Perbaikan nok/bubungan",
   "Bongkar adukan nok yang retak/lepas, pasang ulang nok dengan adukan baru.",
   "1) Bongkar nok & adukan rusak.\n2) Bersihkan dudukan.\n3) Pasang nok baru dengan adukan 1SP:3PP + semen warna.\n4) Rapikan & uji siram.",
   "Nok genteng beton, semen, pasir, semen warna", "Sendok spesi, tangga", "Tukang batu/atap", "1 hari/10 m'",
   None, "usulan",
   [("SE-3.1.1.8", "panjang", 1, "Panjang nok")]),
 "M-ATP-05": ("Pelapisan waterproofing pada area rembes/bocor",
   "Aplikasi waterproofing acrylic base pada bidang yang rembes (dak beton, talang beton, dinding eksterior).",
   "1) Bersihkan & keringkan permukaan.\n2) Tutup retak dengan mortar polimer.\n3) Aplikasikan waterproofing min. 2 lapis bersilang.\n4) Uji genang 24 jam.",
   "Waterproofing acrylic base", "Kuas/roller, sikat", "Tukang aplikator waterproofing", "1 hari/25 m²",
   None, "usulan",
   [("SE-3.4.4", "luas", 1, None)]),
 "M-TLG-01": ("Penggantian talang seng",
   "Bongkar talang korosi/bocor dan pasang talang seng BJLS baru beserta papan dudukan.",
   "1) Bongkar talang rusak.\n2) Ganti papan dudukan lapuk.\n3) Pasang talang seng dengan sambungan dipatri/sealant.\n4) Uji aliran air.",
   "Seng pelat BJLS 28, papan kayu, paku", "Gunting seng, alat patri, tangga", "Tukang", "1 hari/8 m'",
   None, "usulan",
   [("SE-3.3.1", "panjang", 1, None)]),
 "M-LSP-01": ("Pengecatan ulang lisplang kayu",
   "Amplas, dempul dan cat ulang lisplang kayu yang pudar/terkelupas.",
   "1) Kerok cat lama yang lepas, amplas.\n2) Dempul bagian cacat.\n3) Cat dasar 1 lapis + cat penutup 2 lapis.",
   "Plamur, cat dasar, cat kayu, ampelas", "Kuas, scrap, tangga", "Tukang cat", "1 hari/20 m²",
   None, "usulan",
   [("SE-3.8.4", "luas", 1, "Luas bidang = panjang × lebar lisplang × 2 sisi")]),
 "M-LSP-02": ("Penggantian lisplang kayu",
   "Ganti lisplang kayu lapuk/patah dengan papan baru dan cat.",
   "1) Bongkar lisplang lapuk.\n2) Pasang papan kayu kelas I/II 3×20 cm.\n3) Cat (3.8.4).",
   "Papan kayu kelas I/II, paku, cat", "Gergaji, palu, tangga", "Tukang kayu", "1 hari/10 m'",
   None, "usulan",
   [("SE-3.3.3", "panjang", 1, None), ("SE-3.8.4", "manual", 1, "Luas cat = panjang × 0,2 m × 2 sisi")]),
 "M-LSP-03": ("Penggantian lisplang GRC",
   "Ganti lisplang GRC retak/pecah dan cat eksterior.",
   "1) Bongkar lisplang rusak.\n2) Pasang lisplang GRC baru pada rangka.\n3) Tutup sambungan, cat eksterior.",
   "Lisplang GRC, sekrup, cat eksterior", "Bor, gerinda", "Tukang", "1 hari/12 m'",
   None, "usulan",
   [("SE-3.3.5", "panjang", 1, None), ("SE-3.8.11.2", "manual", 1, "Luas cat = panjang × lebar")]),
 "M-DIN-01": ("Pencucian & pengecatan ulang dinding interior",
   "Untuk cat kotor, pudar, berbercak, atau terkelupas tipis pada dinding dalam.",
   "1) Kerok cat yang mengelupas, cuci bidang.\n2) Tambal pori dengan plamur tembok bila perlu.\n3) Cat dasar 1 lapis + cat penutup interior 2 lapis.",
   "Sabun, cat dasar tembok, cat interior", "Roller, kuas, scrap, tangga", "Tukang cat", "1 hari/40 m²",
   None, "usulan",
   [("SE-3.8.2", "luas", 1, None), ("SE-3.8.11.1", "luas", 1, None)]),
 "M-DIN-02": ("Pencucian & pengecatan ulang dinding eksterior",
   "Untuk cat pudar/berbercak/terkelupas tipis dan pengapuran pada dinding luar.",
   "1) Cuci bidang, sikat jamur/lumut.\n2) Biarkan kering.\n3) Cat dasar alkali-resistant + 2 lapis cat eksterior.",
   "Sabun, cat dasar, cat eksterior", "Roller, perancah", "Tukang cat", "1 hari/35 m²",
   "Pekerjaan di ketinggian > 2 m memerlukan perancah & APD (biaya SMKK terpisah).", "usulan",
   [("SE-3.8.2", "luas", 1, None), ("SE-3.8.11.2", "luas", 1, None)]),
 "M-DIN-03": ("Perbaikan retak rambut/retak non-struktural",
   "Bobok alur-V sepanjang retak, isi mortar polimer, lalu cat ulang bidang.",
   "1) Pastikan retak non-struktural (lebar < 2 mm, tidak menerus ke balok/kolom).\n2) Bobok alur-V ±1 cm sepanjang retak.\n3) Basahi, isi mortar polimer, ratakan.\n4) Cat ulang bidang terdampak.",
   "Mortar polimer, cat", "Gerinda, pahat, kape", "Tukang tembok", "1 hari/15 m'",
   "Retak diagonal/menerus, lebar ≥ 2 mm, atau bertambah lebar → indikasi struktural, rujuk kajian teknis.", "analogi_usulan",
   [("AI-03", "panjang", 1, "Panjang retak"), ("SE-3.8.11.1", "manual", 1, "Luas bidang dicat ulang")]),
 "M-DIN-04": ("Perbaikan plesteran/acian lepas atau menggelembung",
   "Bongkar plesteran yang lepas/kopong, plester & aci ulang, cat.",
   "1) Ketuk bidang untuk menentukan batas kopong.\n2) Bongkar plesteran lepas sampai bidang padat.\n3) Basahi, plester 1SP:4PP tebal 15 mm.\n4) Aci setelah plester cukup umur, cat tembok baru.",
   "Semen, pasir pasang, cat", "Pahat, palu, jidar, roskam", "Tukang tembok", "1 hari/10 m²",
   None, "usulan",
   [("AI-02", "luas", 1, None), ("SE-3.7.4", "luas", 1, None), ("SE-3.7.8", "luas", 1, None), ("SE-3.8.10.1", "luas", 1, None)]),
 "M-DIN-05": ("Penanganan dinding lembap/rembes dengan waterproofing",
   "Bongkar plester lembap, lapisi waterproofing semen base, plester-aci-cat ulang.",
   "1) Identifikasi & hentikan sumber air (pipa bocor, talang, kapilaritas).\n2) Bongkar plesteran lembap.\n3) Aplikasikan waterproofing semen base.\n4) Plester, aci, cat.",
   "Waterproofing semen base, semen, pasir, cat", "Pahat, kuas", "Tukang tembok", "1 hari/8 m²",
   "Rembesan akibat kebocoran pipa ditangani pada lingkup utilitas.", "usulan",
   [("AI-02", "luas", 1, None), ("SE-3.4.3", "luas", 1, None), ("SE-3.7.4", "luas", 1, None), ("SE-3.7.8", "luas", 1, None), ("SE-3.8.10.1", "luas", 1, None)]),
 "M-DIN-06": ("Pembongkaran & pemasangan ulang dinding bata non-struktural",
   "Untuk dinding pengisi melengkung/cembung atau retak lebar setempat setelah dinyatakan aman oleh ahli struktur.",
   "1) Kajian ahli struktur (wajib).\n2) Pasang penopang sementara bila perlu.\n3) Bongkar pasangan bata rusak.\n4) Pasang bata ½ batu 1SP:4PP, plester-aci 2 sisi, cat.",
   "Bata merah, semen, pasir, cat", "Perancah, pahat, palu", "Tukang batu + pengawasan ahli", "1 hari/6 m²",
   "Hanya untuk dinding pengisi; dinding geser/struktural di luar cakupan PRISMA.", "usulan",
   [("SE-1.6.7", "volume", 1, "Volume = luas × tebal"), ("SE-3.6.1.8", "luas", 1, None),
    ("SE-3.7.4", "luas", 2, "Dua sisi"), ("SE-3.7.8", "luas", 2, "Dua sisi"), ("SE-3.8.10.1", "luas", 2, "Dua sisi")]),
 "M-DKR-01": ("Penggantian keramik dinding",
   "Bongkar keramik dinding retak/lepas, pasang keramik baru 20×20 cm.",
   "1) Bongkar keramik rusak beserta spesi.\n2) Bersihkan & ratakan bidang.\n3) Pasang keramik baru dengan adukan 1SP:2PP, isi nat.",
   "Keramik dinding, semen, pasir, semen warna", "Pemotong keramik, waterpass", "Tukang keramik", "1 hari/5 m²",
   None, "usulan",
   [("AI-01", "luas", 1, None), ("SE-3.10.1.4", "luas", 1, None)]),
 "M-PRT-01": ("Penggantian panel partisi gypsum",
   "Bongkar panel partisi rusak dan pasang gypsum board baru.",
   "1) Bongkar panel rusak.\n2) Periksa rangka hollow.\n3) Pasang gypsum 12 mm + rockwool, compound sambungan, cat.",
   "Gypsum board 12 mm, rockwool, compound, sekrup", "Bor, cutter", "Tukang", "1 hari/10 m²",
   None, "usulan",
   [("SE-1.6.24", "luas", 1, None), ("SE-3.6.6", "luas", 1, None), ("SE-3.8.10.1", "luas", 2, "Dua sisi")]),
 "M-PLF-01": ("Pengecatan ulang plafon",
   "Untuk plafon kotor/berbercak/pudar tanpa kerusakan panel.",
   "1) Bersihkan bidang plafon.\n2) Perbaiki sumber bercak (kebocoran atap) terlebih dahulu.\n3) Cat dasar + 2 lapis cat plafon.",
   "Cat dasar, cat plafon", "Roller bergagang, perancah", "Tukang cat", "1 hari/45 m²",
   None, "usulan",
   [("SE-3.8.20.1", "luas", 1, None)]),
 "M-PLF-02": ("Penggantian panel plafon parsial",
   "Ganti panel plafon retak/melengkung/lepas/hilang tanpa membongkar rangka.",
   "1) Bongkar panel rusak.\n2) Periksa rangka; kencangkan.\n3) Pasang panel GRC 4 mm baru, tutup nat.\n4) Cat plafon.",
   "Panel GRC 4 mm, paku/sekrup, cat", "Perancah, bor", "Tukang kayu/plafon", "1 hari/15 m²",
   None, "usulan",
   [("SE-1.6.42", "luas", 1, None), ("SE-3.5.2.2.1", "luas", 1, None), ("SE-3.8.20.1", "luas", 1, None)]),
 "M-PLF-03": ("Penggantian plafon beserta rangka",
   "Untuk plafon melendut/runtuh atau rangka rusak.",
   "1) Bongkar plafon & rangka.\n2) Pasang rangka hollow 40.40 modul 60×60.\n3) Pasang panel GRC, tutup nat.\n4) Cat plafon.",
   "Hollow galvanis 40.40, panel GRC, cat", "Perancah, gerinda, bor", "Tukang", "1 hari/10 m²",
   "Bila penyebab adalah kebocoran atap, perbaiki atap lebih dahulu.", "usulan",
   [("SE-1.6.12", "luas", 1, None), ("SE-3.5.3.1", "luas", 1, None), ("SE-3.5.2.2.1", "luas", 1, None), ("SE-3.8.20.1", "luas", 1, None)]),
 "M-PLF-04": ("Penggantian panel plafon kayu lapis",
   "Ganti panel tripleks lapuk/melengkung/berbercak permanen.",
   "1) Bongkar panel rusak.\n2) Periksa rangka kayu.\n3) Pasang kayu lapis 4 mm, cat.",
   "Kayu lapis 4 mm, paku tripleks, cat", "Perancah, palu", "Tukang kayu", "1 hari/15 m²",
   None, "usulan",
   [("SE-1.6.42", "luas", 1, None), ("SE-3.5.2.3.2", "luas", 1, None), ("SE-3.8.20.1", "luas", 1, None)]),
 "M-PLF-05": ("Penggantian list plafon",
   "Ganti list plafon gypsum yang retak/lepas/hilang.",
   "1) Lepas list rusak.\n2) Pasang list gypsum baru, rapikan sambungan.\n3) Cat.",
   "List gypsum, paku", "Gergaji, perancah", "Tukang kayu", "1 hari/25 m'",
   None, "usulan",
   [("SE-3.5.2.6", "panjang", 1, None)]),
 "M-PLF-06": ("Penggantian plafon eksterior/teritis",
   "Ganti panel plafon teritis rusak dan cat eksterior.",
   "1) Bongkar panel.\n2) Pasang panel GRC.\n3) Cat plafon eksterior.",
   "Panel GRC, cat plafon", "Perancah", "Tukang", "1 hari/12 m²",
   None, "usulan",
   [("SE-1.6.42", "luas", 1, None), ("SE-3.5.2.2.1", "luas", 1, None), ("SE-3.8.20.2", "luas", 1, None)]),
 "M-LNT-01": ("Perbaikan nat & sambungan keramik",
   "Untuk kerusakan sambungan/nat lantai tanpa keramik lepas.",
   "1) Kerok nat lama yang rusak.\n2) Bersihkan, isi nat baru semen warna.\n3) Bersihkan sisa nat.",
   "Semen warna/grout", "Kape, spons", "Tukang keramik", "1 hari/30 m²",
   None, "analogi_usulan",
   [("AI-07", "luas", 1, None)]),
 "M-LNT-02": ("Penggantian keramik lantai (parsial)",
   "Bongkar keramik retak/pecah/lepas/kopong, pasang keramik baru sejenis.",
   "1) Ketuk lantai untuk menentukan keramik kopong.\n2) Bongkar keramik & spesi.\n3) Pasang keramik baru 1SP:2PP, isi nat.\n4) Pastikan kerataan dengan waterpass.",
   "Keramik 30×30/40×40, semen, pasir, semen warna", "Pemotong keramik, waterpass", "Tukang keramik", "1 hari/8 m²",
   "Bila lantai amblas/turun → kajian struktur.", "usulan",
   [("AI-01", "luas", 1, None), ("SE-3.9.8.4", "luas", 1, "Ganti ke 3.9.8.6 bila keramik 40×40")]),
 "M-LNT-03": ("Penggantian homogeneous tile (parsial)",
   "Bongkar HT rusak, pasang HT baru 60×60 cm.",
   "1) Bongkar ubin & spesi.\n2) Pasang HT baru 1SP:2PP.\n3) Isi nat.",
   "Homogeneous tile, semen, pasir, semen warna", "Pemotong, waterpass", "Tukang keramik", "1 hari/8 m²",
   None, "usulan",
   [("AI-01", "luas", 1, None), ("SE-3.9.4.3", "luas", 1, None)]),
 "M-LNT-04": ("Penggantian lantai vinyl",
   "Bongkar vinyl lepas/sobek, pasang vinyl baru dengan lem karet.",
   "1) Bongkar vinyl.\n2) Ratakan permukaan.\n3) Pasang vinyl baru dengan lem karet.",
   "Vinyl 30×30, lem karet", "Cutter, roller", "Tukang", "1 hari/20 m²",
   None, "usulan",
   [("SE-1.6.15", "luas", 1, None), ("SE-3.9.9.7", "luas", 1, None)]),
 "M-LNT-05": ("Penggantian plint lantai",
   "Ganti plint pecah/lepas.",
   "1) Bongkar plint rusak.\n2) Pasang plint baru 1SP:2PP, isi nat.",
   "Plint keramik, semen, pasir", "Pemotong keramik", "Tukang keramik", "1 hari/20 m'",
   None, "usulan",
   [("SE-3.9.8.18", "panjang", 1, None)]),
 "M-PJD-01": ("Penyetelan & perbaikan ringan daun pintu/jendela",
   "Stel engsel, ketam sisi seret, lem sambungan lepas.",
   "1) Lepas daun.\n2) Ketam/ampelas sisi seret, lem & klem sambungan lepas.\n3) Pasang kembali, stel engsel & kunci.",
   "Lem kayu", "Ketam, obeng, klem", "Tukang kayu", "0,25 hari/bh",
   None, "analogi_usulan",
   [("AI-06", "jumlah", 1, None)]),
 "M-PJD-02": ("Penggantian aksesoris pintu/jendela",
   "Ganti kunci tanam/engsel/kait angin yang rusak.",
   "1) Lepas aksesoris rusak.\n2) Pasang aksesoris baru sejenis.\n3) Uji fungsi buka-tutup.",
   "Kunci tanam, engsel, kait angin", "Bor, pahat, obeng", "Tukang kayu", "0,5 hari/bh",
   None, "usulan",
   [("SE-3.11.4.2", "jumlah", 1, "Kunci tanam"), ("SE-3.11.4.5", "manual", 1, "Jumlah engsel diganti")]),
 "M-PJD-03": ("Pengecatan ulang kusen & daun pintu/jendela kayu",
   "Untuk cat kayu pudar/terkelupas.",
   "1) Kerok & amplas.\n2) Dempul.\n3) Cat dasar + 2 lapis penutup.",
   "Meni kayu, plamur, cat kayu", "Kuas, ampelas", "Tukang cat", "1 hari/15 m²",
   None, "usulan",
   [("SE-3.8.4", "luas", 1, "Luas bidang cat (kedua sisi)")]),
 "M-PJD-04": ("Penggantian daun pintu panel kayu",
   "Untuk daun pintu lapuk/keropos/patah/berlubang.",
   "1) Bongkar daun pintu.\n2) Buat & pasang daun pintu panel kayu kelas I/II.\n3) Pasang engsel (3 bh) & kunci.\n4) Cat kedua sisi.",
   "Papan kayu kelas I/II, lem, engsel, kunci, cat", "Ketam, pahat, bor", "Tukang kayu", "1 hari/bh",
   None, "usulan",
   [("SE-1.6.27", "jumlah", 1, None), ("SE-3.11.1.11", "manual", 1, "Luas daun (≈ 0,9 × 2,1 m)"),
    ("SE-3.11.4.5", "jumlah", 3, "3 engsel/daun"), ("SE-3.11.4.2", "jumlah", 1, None), ("SE-3.8.4", "manual", 1, "Luas cat 2 sisi")]),
 "M-PJD-05": ("Penggantian daun pintu plywood rangkap",
   "Untuk daun pintu plywood berlubang/terkelupas/melengkung.",
   "1) Bongkar daun.\n2) Buat daun plywood rangkap rangka kayu.\n3) Pasang engsel & kunci.\n4) Cat.",
   "Plywood 4 mm, kayu kelas II, lem, cat", "Gergaji, ketam", "Tukang kayu", "1 hari/bh",
   None, "usulan",
   [("SE-1.6.27", "jumlah", 1, None), ("SE-3.11.1.12", "manual", 1, "Luas daun"), ("SE-3.11.4.5", "jumlah", 3, None), ("SE-3.8.4", "manual", 1, "Luas cat 2 sisi")]),
 "M-PJD-06": ("Penggantian kaca pintu/jendela",
   "Ganti kaca retak/pecah tanpa mengganti rangka.",
   "1) Lepas kaca pecah dengan APD.\n2) Bersihkan alur rangka.\n3) Pasang kaca 5 mm, seal sealant.",
   "Kaca polos 5 mm, sealant", "Pemotong kaca, sarung tangan", "Tukang kaca", "0,5 hari/m²",
   None, "analogi_usulan",
   [("AI-04", "luas", 1, None)]),
 "M-PJD-07": ("Penggantian jendela/pintu kaca rangka aluminium",
   "Untuk rangka aluminium bengkok/patah/korosi.",
   "1) Bongkar unit lama.\n2) Pasang rangka aluminium + kaca 6 mm.\n3) Sealant keliling.",
   "Rangka aluminium, kaca 6 mm, sealant", "Bor, rivet", "Tukang aluminium", "1 hari/4 m²",
   None, "usulan",
   [("SE-1.6.31", "manual", 1, "Jumlah unit dibongkar"), ("SE-3.11.1.6", "luas", 1, None)]),
 "M-PJD-08": ("Penggantian kusen kayu",
   "Untuk kusen lapuk/keropos/dimakan rayap.",
   "1) Bongkar daun & kusen.\n2) Pasang kusen kayu 6/12 baru + angkur.\n3) Pasang kembali daun, cat.\n4) Tindakan anti rayap.",
   "Balok kayu 6/12, paku, lem, cat", "Gergaji, pahat, bor", "Tukang kayu", "1 hari/unit",
   None, "usulan",
   [("SE-1.6.25", "manual", 1, "Jumlah unit"), ("SE-3.11.3.4", "panjang", 1, "Panjang kusen"), ("SE-3.8.4", "manual", 1, "Luas cat")]),
 "M-PJD-09": ("Penggantian jendela nako",
   "Ganti unit nako patah/macet/kaca pecah.",
   "1) Lepas unit lama.\n2) Pasang nako aluminium + kaca 5 mm.\n3) Uji buka-tutup.",
   "Jendela nako aluminium", "Obeng, bor", "Tukang", "0,5 hari/m²",
   None, "usulan",
   [("SE-3.11.2.1", "luas", 1, None)]),
 "M-RLG-01": ("Pengerokan karat & pengecatan ulang railing",
   "Bersihkan karat dan cat menie + penutup.",
   "1) Kerok karat dengan sikat kawat.\n2) Lap pelarut.\n3) Menie besi 1 lapis + cat penutup.",
   "Menie besi, kuas, ampelas", "Sikat kawat, kuas", "Tukang cat", "1 hari/15 m²",
   None, "usulan",
   [("SE-3.8.16", "manual", 1, "Luas bidang pipa ≈ panjang × keliling × jumlah batang")]),
 "M-RLG-02": ("Penggantian railing besi",
   "Untuk railing patah/korosi tembus/goyah.",
   "1) Bongkar railing lama.\n2) Fabrikasi & pasang railing pipa besi.\n3) Cat.",
   "Pipa besi hitam 1\" & 3\", kawat las, cat", "Mesin las, gerinda", "Tukang las", "1 hari/5 m'",
   "Railing pengaman harus memenuhi tinggi min. 1,1–1,2 m (keselamatan).", "usulan",
   [("SE-3.13.4", "panjang", 1, None)]),
 "M-KAJ-01": ("Kajian teknis lanjutan oleh ahli",
   "Temuan berindikasi struktural, utilitas, atau di luar cakupan arsitektural diarahkan ke pemeriksaan lanjutan.",
   "1) Amankan area & pasang rambu.\n2) Dokumentasi & pengukuran lanjutan (crack monitoring).\n3) Rujuk kepada ahli struktur/utilitas.\n4) Tindak lanjut sesuai rekomendasi ahli.",
   None, "Crack gauge, meteran", "Ahli struktur/MEP", "Sesuai kajian",
   "Tidak dihitung otomatis dalam QTO/RAB PRISMA.", "usulan", []),
}

# ---------------------------------------------------------------- jenis kerusakan + matriks
# (kode_komponen, [ (kode_suffix, nama, deskripsi, indikator, penyebab, dasar_ukur, potensi_struktural, {R:[m],S:[m],B:[m]}) ])
P_UKUR = "Pemeriksaan visual + pengukuran luas/panjang terdampak (meteran/laser distance meter), foto kondisi awal."
J = {
 "ATP-GTL": [
  ("01","Retak","Bagian penutup atap retak akibat tekanan angin, beban di atasnya, atau muai susut.","Garis retak pada genteng, rembes saat hujan","Beban injak, muai susut","luas",False,{"R":["M-ATP-01"],"S":["M-ATP-01"],"B":["M-ATP-01"]}),
  ("02","Pecah","Bagian penutup atap pecah karena kejatuhan benda keras.","Genteng terbelah/hilang sebagian","Benda jatuh, beban injak","luas",False,{"R":["M-ATP-01"],"S":["M-ATP-01"],"B":["M-ATP-01"]}),
  ("03","Rembes","Bagian atap porous akibat kepadatan bahan tidak merata atau retakan.","Noda basah pada plafon bawahnya","Umur bahan, retak mikro","luas",False,{"R":["M-ATP-05"],"S":["M-ATP-01"],"B":["M-ATP-01"]}),
  ("04","Bocor","Bagian atap berlubang sehingga air masuk.","Tetesan air, noda plafon","Genteng pecah/bergeser","luas",False,{"R":["M-ATP-01"],"S":["M-ATP-01"],"B":["M-ATP-01"]}),
  ("05","Hilang/bergeser","Elemen penutup atap hilang/bergeser karena jatuh atau tertiup angin.","Celah terbuka pada susunan genteng","Angin kencang, kaitan lepas","luas",False,{"R":["M-ATP-01"],"S":["M-ATP-01"],"B":["M-ATP-01"]}),
  ("06","Berlumut/berjamur","Permukaan atap ditumbuhi lumut/jamur sehingga licin dan kotor.","Lapisan hijau/hitam pada genteng","Kelembapan tinggi, teduh","luas",False,{"R":["M-UMM-01"],"S":["M-UMM-01"],"B":["M-ATP-01"]}),
  ("07","Ditumbuhi tanaman","Tanaman tumbuh pada pertemuan atap-dinding; akarnya dapat meretakkan penutup.","Tanaman liar di talang/genteng","Endapan tanah, kurang perawatan","luas",False,{"R":["M-UMM-01"],"S":["M-ATP-01"],"B":["M-ATP-01"]}),
 ],
 "ATP-GTB": [
  ("01","Retak","Genteng beton retak akibat beban/muai susut.","Garis retak, rembes","Beban injak, umur","luas",False,{"R":["M-ATP-02"],"S":["M-ATP-02"],"B":["M-ATP-02"]}),
  ("02","Pecah","Genteng beton pecah karena benda jatuh.","Genteng terbelah","Benda jatuh","luas",False,{"R":["M-ATP-02"],"S":["M-ATP-02"],"B":["M-ATP-02"]}),
  ("03","Bocor","Air masuk melalui celah/lubang penutup atap.","Tetesan air, noda plafon","Genteng pecah/bergeser","luas",False,{"R":["M-ATP-02"],"S":["M-ATP-02"],"B":["M-ATP-02"]}),
  ("04","Hilang/bergeser","Genteng bergeser atau hilang.","Celah pada susunan","Angin, paku lepas","luas",False,{"R":["M-ATP-02"],"S":["M-ATP-02"],"B":["M-ATP-02"]}),
  ("05","Berlumut/berjamur","Permukaan genteng berlumut.","Lapisan hijau/hitam","Kelembapan","luas",False,{"R":["M-UMM-01"],"S":["M-UMM-01"],"B":["M-ATP-02"]}),
 ],
 "ATP-MTL": [
  ("01","Korosi","Penutup atap metal berkarat dan rapuh.","Bercak karat, lubang","Lapisan pelindung habis, air tergenang","luas",False,{"R":["M-ATP-05"],"S":["M-ATP-03"],"B":["M-ATP-03"]}),
  ("02","Bocor/berlubang","Lembaran berlubang atau sambungan terbuka.","Tetesan air","Korosi, sekrup lepas","luas",False,{"R":["M-ATP-05"],"S":["M-ATP-03"],"B":["M-ATP-03"]}),
  ("03","Paku/sekrup lepas","Pengikat penutup atap longgar/lepas karena korosi.","Lembaran terangkat, bunyi saat angin","Korosi, getaran angin","luas",False,{"R":["M-ATP-03"],"S":["M-ATP-03"],"B":["M-ATP-03"]}),
  ("04","Flashing rusak","Lajur penutup pada perbatasan dinding-atap rapuh/lepas sehingga air mengalir ke dinding.","Rembes pada dinding di bawah pertemuan atap","Korosi, sealant getas","panjang",False,{"R":["M-ATP-05"],"S":["M-ATP-05"],"B":["M-ATP-03"]}),
 ],
 "ATP-NOK": [
  ("01","Adukan nok retak/lepas","Adukan pengikat nok retak atau lepas.","Retak sepanjang nok, rembes","Muai susut, umur","panjang",False,{"R":["M-ATP-04"],"S":["M-ATP-04"],"B":["M-ATP-04"]}),
  ("02","Nok pecah/hilang","Nok/bubungan pecah atau hilang.","Celah pada bubungan","Benda jatuh, angin","panjang",False,{"R":["M-ATP-04"],"S":["M-ATP-04"],"B":["M-ATP-04"]}),
 ],
 "TLG-SNG": [
  ("01","Korosi","Talang seng berkarat dan menipis.","Bercak karat, kebocoran","Air tergenang, sampah","panjang",False,{"R":["M-ATP-05"],"S":["M-TLG-01"],"B":["M-TLG-01"]}),
  ("02","Bocor/berlubang","Talang berlubang atau sambungan terbuka.","Air menetes di bawah talang","Korosi, sambungan lepas","panjang",False,{"R":["M-ATP-05"],"S":["M-TLG-01"],"B":["M-TLG-01"]}),
  ("03","Tersumbat","Talang tersumbat sampah sehingga air meluap.","Genangan, tanaman tumbuh","Daun, sampah","panjang",False,{"R":["M-UMM-01"],"S":["M-UMM-01"],"B":["M-TLG-01"]}),
  ("04","Melendut/lepas dari dudukan","Talang turun/lepas dari papan/pengait.","Kemiringan berubah, air tidak mengalir","Pengait korosi, papan lapuk","panjang",False,{"R":["M-TLG-01"],"S":["M-TLG-01"],"B":["M-TLG-01"]}),
 ],
 "LSP-KYU": [
  ("01","Cat pudar/terkelupas","Lapisan cat lisplang pudar atau mengelupas.","Warna pudar, cat menggelembung","Cuaca, UV","panjang",False,{"R":["M-LSP-01"],"S":["M-LSP-01"],"B":["M-LSP-02"]}),
  ("02","Lapuk/keropos","Kayu lisplang lapuk, keropos, atau dimakan rayap.","Kayu lunak saat ditekan","Kelembapan, rayap","panjang",False,{"R":["M-LSP-02"],"S":["M-LSP-02"],"B":["M-LSP-02"]}),
  ("03","Retak/patah","Papan lisplang retak atau patah.","Retak memanjang, bagian lepas","Susut kayu, benturan","panjang",False,{"R":["M-LSP-02"],"S":["M-LSP-02"],"B":["M-LSP-02"]}),
  ("04","Melengkung/lepas","Papan melengkung atau lepas dari dudukan.","Celah antara lisplang & atap","Kembang susut, paku lepas","panjang",False,{"R":["M-LSP-02"],"S":["M-LSP-02"],"B":["M-LSP-02"]}),
 ],
 "LSP-GRC": [
  ("01","Retak/pecah","Lisplang GRC retak atau pecah.","Retak, bagian lepas","Benturan, muai susut","panjang",False,{"R":["M-LSP-03"],"S":["M-LSP-03"],"B":["M-LSP-03"]}),
  ("02","Cat pudar/berjamur","Lapisan cat lisplang GRC pudar/berjamur.","Warna pudar, noda hitam","Cuaca","panjang",False,{"R":["M-DIN-02"],"S":["M-DIN-02"],"B":["M-LSP-03"]}),
 ],
}
DIN_COMMON = [
  ("01","Melengkung/cembung","Bidang dinding melengkung/cembung.","Bidang tidak tegak, retak di sekitarnya","Penurunan, beban lateral, pemasangan tidak tegak","luas",True,{"R":["M-KAJ-01"],"S":["M-KAJ-01"],"B":["M-KAJ-01"]}),
  ("02","Retak rambut","Retak halus pada permukaan akibat muai susut plesteran/acian.","Retak < 0,3 mm, pola acak/peta","Muai susut, acian terlalu tebal","panjang",False,{"R":["M-DIN-03"],"S":["M-DIN-03"],"B":["M-DIN-04"]}),
  ("03","Retak","Retak pada dinding akibat muai susut atau getaran.","Retak 0,3–2 mm, mengikuti siar","Getaran, muai susut, penurunan kecil","panjang",False,{"R":["M-DIN-03"],"S":["M-DIN-03"],"B":["M-KAJ-01"]}),
  ("04","Celah","Celah terbuka antara dinding dan elemen lain (kolom/balok/kusen).","Celah memanjang di pertemuan","Tidak ada angkur, susut","panjang",True,{"R":["M-DIN-03"],"S":["M-KAJ-01"],"B":["M-KAJ-01"]}),
  ("05","Pengapuran (efflorescence)","Endapan garam putih di permukaan dinding.","Bercak putih bertepung","Air membawa garam dari dalam pasangan","luas",False,{"R":["M-DIN-01"],"S":["M-DIN-05"],"B":["M-DIN-05"]}),
  ("06","Bocor/rembes","Air merembes melalui dinding.","Noda basah, cat menggelembung","Retak, waterproofing gagal","luas",False,{"R":["M-DIN-05"],"S":["M-DIN-05"],"B":["M-DIN-05"]}),
  ("07","Plesteran/adukan lepas","Plesteran lepas karena daya rekat dengan pasangan hilang.","Bunyi kopong saat diketuk, plester jatuh","Rekatan buruk, kelembapan","luas",False,{"R":["M-DIN-04"],"S":["M-DIN-04"],"B":["M-DIN-04"]}),
  ("08","Lapisan luar lepas/terkelupas","Acian atau cat lepas akibat rekatan antara acian/cat dengan plesteran hilang.","Cat mengelupas, menggelembung","Kelembapan, permukaan tidak siap","luas",False,{"R":["M-DIN-01"],"S":["M-DIN-01"],"B":["M-DIN-04"]}),
  ("09","Lembap","Bidang dinding lembap secara terus-menerus.","Bercak gelap, bau apek","Kapilaritas, kebocoran pipa/atap","luas",False,{"R":["M-DIN-05"],"S":["M-DIN-05"],"B":["M-DIN-05"]}),
  ("10","Berlumut/berjamur","Permukaan dinding ditumbuhi lumut/jamur.","Bercak hijau/hitam","Kelembapan, kurang sinar matahari","luas",False,{"R":["M-UMM-01"],"S":["M-DIN-01"],"B":["M-DIN-05"]}),
  ("11","Cat kotor/pudar/berbercak","Cat kusam, berbercak, atau pudar.","Warna tidak merata, noda","Usia cat, aktivitas pengguna","luas",False,{"R":["M-DIN-01"],"S":["M-DIN-01"],"B":["M-DIN-01"]}),
]
J["DDL-PLS"] = DIN_COMMON
J["DLR-PLS"] = [(c, n, d, i, p, u, s, ({k: [("M-DIN-02" if x == "M-DIN-01" else x) for x in v] for k, v in m.items()})) for (c, n, d, i, p, u, s, m) in DIN_COMMON] + [
  ("12","Ditumbuhi tanaman","Tanaman tumbuh pada dinding luar/celah.","Tanaman liar, akar di celah","Kelembapan, endapan tanah","luas",False,{"R":["M-UMM-01"],"S":["M-DIN-04"],"B":["M-DIN-04"]}),
  ("13","Terkikis","Permukaan plester terkikis cuaca.","Permukaan kasar, agregat terlihat","Hujan, angin","luas",False,{"R":["M-DIN-02"],"S":["M-DIN-04"],"B":["M-DIN-04"]}),
]
J["DDL-KRM"] = [
  ("01","Retak/pecah","Keramik dinding retak atau pecah.","Garis retak/serpihan","Benturan, susut","luas",False,{"R":["M-DKR-01"],"S":["M-DKR-01"],"B":["M-DKR-01"]}),
  ("02","Lepas/kopong","Keramik lepas atau kopong.","Bunyi kopong, keramik jatuh","Spesi tidak penuh","luas",False,{"R":["M-DKR-01"],"S":["M-DKR-01"],"B":["M-DKR-01"]}),
  ("03","Nat rusak/berjamur","Nat keramik rusak atau berjamur.","Nat hitam/rontok","Kelembapan","luas",False,{"R":["M-LNT-01"],"S":["M-LNT-01"],"B":["M-DKR-01"]}),
]
J["DDL-PRT"] = [
  ("01","Panel berlubang/pecah","Panel partisi berlubang atau pecah.","Lubang, retak panel","Benturan","luas",False,{"R":["M-PRT-01"],"S":["M-PRT-01"],"B":["M-PRT-01"]}),
  ("02","Sambungan retak","Sambungan antarpanel retak.","Retak lurus di sambungan","Getaran, compound susut","panjang",False,{"R":["M-DIN-03"],"S":["M-PRT-01"],"B":["M-PRT-01"]}),
  ("03","Lembap/berjamur","Panel lembap atau berjamur.","Noda, panel lunak","Kebocoran","luas",False,{"R":["M-PRT-01"],"S":["M-PRT-01"],"B":["M-PRT-01"]}),
]
PLF = [
  ("01","Kerusakan panel plafon","Panel plafon rusak secara umum.","Panel cacat","Usia, kebocoran","luas",False,{"R":["M-PLF-02"],"S":["M-PLF-02"],"B":["M-PLF-03"]}),
  ("02","Kotor/berbercak","Permukaan plafon kotor atau berbercak air.","Noda kuning/cokelat","Kebocoran atap, debu","luas",False,{"R":["M-PLF-01"],"S":["M-PLF-01"],"B":["M-PLF-02"]}),
  ("03","Pudar","Warna plafon pudar.","Warna tidak merata","Usia cat","luas",False,{"R":["M-PLF-01"],"S":["M-PLF-01"],"B":["M-PLF-01"]}),
  ("04","Panel lepas","Panel plafon lepas dari rangka.","Panel menggantung/terbuka","Paku/sekrup lepas, rangka rusak","luas",False,{"R":["M-PLF-02"],"S":["M-PLF-02"],"B":["M-PLF-03"]}),
  ("05","Panel longgar","Panel plafon longgar.","Panel bergerak saat ditekan","Pengikat kendur","luas",False,{"R":["M-PLF-02"],"S":["M-PLF-02"],"B":["M-PLF-03"]}),
  ("06","Panel hilang","Panel plafon hilang.","Rangka terlihat","Jatuh/dicopot","luas",False,{"R":["M-PLF-02"],"S":["M-PLF-02"],"B":["M-PLF-03"]}),
  ("07","Panel melengkung/melendut","Panel atau bidang plafon melengkung/melendut.","Bidang tidak rata","Basah, rangka melendut","luas",False,{"R":["M-PLF-02"],"S":["M-PLF-03"],"B":["M-PLF-03"]}),
  ("08","Panel retak","Panel plafon retak.","Garis retak","Getaran, rangka bergerak","luas",False,{"R":["M-PLF-02"],"S":["M-PLF-02"],"B":["M-PLF-03"]}),
]
J["PLF-PNL"] = PLF
J["PLF-TRP"] = [(c, n, d, i, p, u, s, ({k: [("M-PLF-04" if x in ("M-PLF-02", "M-PLF-03") else x) for x in v] for k, v in m.items()})) for (c, n, d, i, p, u, s, m) in PLF]
J["PLF-EKS"] = [(c, n, d, i, p, u, s, ({k: [("M-PLF-06" if x in ("M-PLF-02", "M-PLF-03") else x) for x in v] for k, v in m.items()})) for (c, n, d, i, p, u, s, m) in PLF]
J["PLF-LIS"] = [
  ("01","Retak/patah","List plafon retak atau patah.","Retak, potongan hilang","Benturan, getaran","panjang",False,{"R":["M-PLF-05"],"S":["M-PLF-05"],"B":["M-PLF-05"]}),
  ("02","Lepas/hilang","List plafon lepas atau hilang.","Celah antara plafon & dinding","Paku lepas","panjang",False,{"R":["M-PLF-05"],"S":["M-PLF-05"],"B":["M-PLF-05"]}),
]
LNT = lambda m_ganti: [
  ("01","Retak","Penutup lantai retak.","Garis retak pada ubin","Beban titik, benturan","luas",False,{"R":[m_ganti],"S":[m_ganti],"B":[m_ganti]}),
  ("02","Remuk","Penutup lantai remuk.","Ubin hancur","Beban berat","luas",False,{"R":[m_ganti],"S":[m_ganti],"B":[m_ganti]}),
  ("03","Kerusakan sambungan/nat","Sambungan antarubin rusak.","Nat rontok/menghitam","Usia, pembersihan kimia","luas",False,{"R":["M-LNT-01"],"S":["M-LNT-01"],"B":[m_ganti]}),
  ("04","Lepas/kopong","Ubin lepas dari dasar atau kopong.","Bunyi kopong, ubin terangkat","Spesi tidak penuh, muai","luas",False,{"R":[m_ganti],"S":[m_ganti],"B":[m_ganti]}),
  ("05","Hilang","Ubin hilang.","Lubang pada penutup lantai","Lepas tidak diganti","luas",False,{"R":[m_ganti],"S":[m_ganti],"B":[m_ganti]}),
  ("06","Berbercak/pudar","Permukaan berbercak atau pudar.","Noda permanen","Bahan kimia, aus","luas",False,{"R":["M-LNT-01"],"S":[m_ganti],"B":[m_ganti]}),
  ("07","Pecah/patah","Ubin pecah atau patah.","Ubin terbelah","Benda jatuh","luas",False,{"R":[m_ganti],"S":[m_ganti],"B":[m_ganti]}),
  ("08","Turun/amblas","Lantai turun/amblas.","Permukaan tidak rata, retak menerus","Penurunan tanah urug/pelat","luas",True,{"R":["M-KAJ-01"],"S":["M-KAJ-01"],"B":["M-KAJ-01"]}),
]
J["LNT-KRM"] = LNT("M-LNT-02")
J["LNT-HTL"] = LNT("M-LNT-03")
J["LNT-VNL"] = [
  ("01","Lepas/menggelembung","Vinyl lepas dari dasar atau menggelembung.","Tepi terangkat","Lem gagal, kelembapan","luas",False,{"R":["M-LNT-04"],"S":["M-LNT-04"],"B":["M-LNT-04"]}),
  ("02","Sobek/aus","Vinyl sobek atau aus.","Robekan, pola hilang","Gesekan, benda tajam","luas",False,{"R":["M-LNT-04"],"S":["M-LNT-04"],"B":["M-LNT-04"]}),
]
J["LNT-PLN"] = [
  ("01","Pecah/lepas","Plint pecah atau lepas.","Plint hilang/retak","Benturan","panjang",False,{"R":["M-LNT-05"],"S":["M-LNT-05"],"B":["M-LNT-05"]}),
]
PJD_KAYU = [
  ("01","Lapuk","Bagian kayu lapuk akibat kelembapan/jamur.","Kayu lunak, berubah warna","Kelembapan, air hujan","jumlah",False,{"R":["M-PJD-03"],"S":["M-PJD-04"],"B":["M-PJD-04"]}),
  ("02","Rapuh/keropos","Kayu rapuh/keropos, termasuk serangan rayap.","Serbuk kayu, lubang kecil","Rayap, usia","jumlah",False,{"R":["M-PJD-04"],"S":["M-PJD-04"],"B":["M-PJD-04"]}),
  ("03","Retak","Daun/kusen retak.","Garis retak serat","Susut kayu","jumlah",False,{"R":["M-PJD-01"],"S":["M-PJD-04"],"B":["M-PJD-04"]}),
  ("04","Berlubang","Daun berlubang.","Lubang pada panel","Benturan","jumlah",False,{"R":["M-PJD-05"],"S":["M-PJD-05"],"B":["M-PJD-05"]}),
  ("05","Patah","Bagian daun/kusen patah.","Elemen terpisah","Benturan, beban","jumlah",False,{"R":["M-PJD-04"],"S":["M-PJD-04"],"B":["M-PJD-04"]}),
  ("06","Sambungan lepas","Sambungan kayu lepas.","Celah pada sambungan","Lem gagal, kembang susut","jumlah",False,{"R":["M-PJD-01"],"S":["M-PJD-01"],"B":["M-PJD-04"]}),
  ("07","Melengkung/seret","Daun melengkung sehingga sulit dibuka/ditutup.","Daun seret, celah tidak rata","Kelembapan, engsel turun","jumlah",False,{"R":["M-PJD-01"],"S":["M-PJD-01"],"B":["M-PJD-04"]}),
  ("08","Cat pudar/terkelupas","Lapisan cat/pelitur pudar atau terkelupas.","Warna pudar, cat menggelembung","Cuaca, UV","jumlah",False,{"R":["M-PJD-03"],"S":["M-PJD-03"],"B":["M-PJD-03"]}),
]
J["PJD-PKY"] = PJD_KAYU
J["PJD-KSN"] = [
  ("01","Lapuk/keropos","Kusen lapuk/keropos/dimakan rayap.","Kayu lunak, serbuk","Kelembapan, rayap","panjang",False,{"R":["M-PJD-03"],"S":["M-PJD-08"],"B":["M-PJD-08"]}),
  ("02","Retak/patah","Kusen retak atau patah.","Retak serat","Benturan, susut","panjang",False,{"R":["M-PJD-03"],"S":["M-PJD-08"],"B":["M-PJD-08"]}),
  ("03","Celah dengan dinding","Celah antara kusen dan dinding.","Celah memanjang","Angkur lepas, susut","panjang",False,{"R":["M-DIN-03"],"S":["M-DIN-03"],"B":["M-PJD-08"]}),
  ("04","Cat pudar/terkelupas","Cat kusen pudar/terkelupas.","Warna pudar","Cuaca","panjang",False,{"R":["M-PJD-03"],"S":["M-PJD-03"],"B":["M-PJD-03"]}),
]
J["PJD-JKA"] = [
  ("01","Kaca retak/pecah","Kaca pada rangka aluminium retak/pecah.","Retak, kaca hilang","Benturan, tekanan angin","luas",False,{"R":["M-PJD-06"],"S":["M-PJD-06"],"B":["M-PJD-07"]}),
  ("02","Rangka bengkok/patah","Profil aluminium bengkok atau patah.","Daun tidak menutup rapat","Benturan","luas",False,{"R":["M-PJD-07"],"S":["M-PJD-07"],"B":["M-PJD-07"]}),
  ("03","Sealant/karet rusak","Sealant atau karet kaca getas/lepas.","Rembes saat hujan","Usia, UV","luas",False,{"R":["M-PJD-06"],"S":["M-PJD-06"],"B":["M-PJD-07"]}),
]
J["PJD-JKY"] = PJD_KAYU[:3] + [
  ("09","Kaca retak/pecah","Kaca jendela retak/pecah.","Retak/kaca hilang","Benturan","luas",False,{"R":["M-PJD-06"],"S":["M-PJD-06"],"B":["M-PJD-06"]}),
] + PJD_KAYU[5:]
J["PJD-NKO"] = [
  ("01","Bilah kaca pecah/hilang","Bilah kaca nako pecah atau hilang.","Celah pada jendela","Benturan","luas",False,{"R":["M-PJD-09"],"S":["M-PJD-09"],"B":["M-PJD-09"]}),
  ("02","Mekanisme macet/rusak","Engkol/klip nako macet atau rusak.","Tidak dapat dibuka/tutup","Korosi","luas",False,{"R":["M-PJD-09"],"S":["M-PJD-09"],"B":["M-PJD-09"]}),
]
J["PJD-AKS"] = [
  ("01","Kunci rusak","Kunci tanam macet/rusak.","Tidak dapat dikunci","Aus, korosi","jumlah",False,{"R":["M-PJD-02"],"S":["M-PJD-02"],"B":["M-PJD-02"]}),
  ("02","Engsel rusak/longgar","Engsel longgar, patah, atau berkarat.","Daun turun/seret","Aus, sekrup lepas","jumlah",False,{"R":["M-PJD-02"],"S":["M-PJD-02"],"B":["M-PJD-02"]}),
  ("03","Kait angin/grendel rusak","Kait angin atau grendel rusak/hilang.","Daun tidak tertahan","Aus","jumlah",False,{"R":["M-PJD-02"],"S":["M-PJD-02"],"B":["M-PJD-02"]}),
]
J["RLG-BSI"] = [
  ("01","Korosi","Railing berkarat.","Bercak karat, cat lepas","Air hujan, cat habis","panjang",False,{"R":["M-RLG-01"],"S":["M-RLG-01"],"B":["M-RLG-02"]}),
  ("02","Goyah/longgar","Railing goyah karena angkur/las lepas.","Bergoyang saat didorong","Angkur lepas, korosi","panjang",False,{"R":["M-RLG-02"],"S":["M-RLG-02"],"B":["M-RLG-02"]}),
  ("03","Patah/hilang","Bagian railing patah atau hilang.","Celah pada railing","Benturan, korosi","panjang",False,{"R":["M-RLG-02"],"S":["M-RLG-02"],"B":["M-RLG-02"]}),
]

# ---------------------------------------------------------------- AHSP (koefisien) — SE 47/2026 Lamp. VI + analogi
L = {"P": "L.01.01", "T": "L.02.01", "TK": "L.02.04", "TB": "L.02.03", "TC": "L.02.08", "TBS": "L.02.05", "TKR": "L.16.01", "TAL": "L.02.02", "KT": "L.03.01", "M": "L.04.01"}
def tk(*pairs):  # tenaga
    return [(L[c], v, "tenaga", None) for c, v in pairs]
B = lambda kode, v, asli=None: (kode, v, "bahan", asli)
A = lambda kode, v, asli=None: (kode, v, "alat", asli)
X = lambda v, asli: (None, v, "bahan", asli)  # bahan tanpa padanan HSD → item belum lengkap (perlu survei)
# Item ber-kode khusus: konversi satuan deterministik dari HSD Perwal
KONVERSI = {
  "K.GRC4-M2": ("Panel GRC tebal 4 mm (konversi dari M.201 per lembar 122×244 cm = 2,9768 m²)", "bahan", "m2", round(240525.44 / 2.9768, 2), "M.201"),
}
# (kode_item, kode_se, kelompok, uraian, satuan, status, catatan, rows)
AHSP = [
  ("SE-1.6.7", "1.6.7", "Pembongkaran", "Pembongkaran 1 m³ pasangan bata merah secara manual", "m3", "disetujui", None,
     tk(("P",0.3),("M",0.03)) + [A("A.143",0.002,"Palu/godam"),A("A.141",0.003,"Pahat beton"),A("A.111",0.007,"Linggis")]),
  ("SE-1.6.12", "1.6.12", "Pembongkaran", "Pembongkaran 1 m² plafon termasuk rangka kayu/hollow", "m2", "disetujui", None,
     tk(("P",0.1),("TK",0.033),("KT",0.003),("M",0.001))),
  ("SE-1.6.15", "1.6.15", "Pembongkaran", "Pembongkaran 1 m² lantai vinyl", "m2", "disetujui", None,
     tk(("P",0.0333),("TK",0.0333),("KT",0.0033),("M",0.0011))),
  ("SE-1.6.24", "1.6.24", "Pembongkaran", "Pembongkaran 1 m² dinding partisi termasuk insulasi & rangka hollow", "m2", "disetujui", None,
     tk(("P",0.025),("TBS",0.0125),("KT",0.0013),("M",0.0004))),
  ("SE-1.6.25", "1.6.25", "Pembongkaran", "Pembongkaran 1 buah daun pintu single termasuk kusen", "bh", "disetujui", None,
     tk(("P",0.2381),("TK",0.119),("KT",0.0119),("M",0.004))),
  ("SE-1.6.27", "1.6.27", "Pembongkaran", "Pembongkaran 1 buah daun pintu single", "bh", "disetujui", None,
     tk(("P",0.0952),("TK",0.0476),("KT",0.0048),("M",0.0016))),
  ("SE-1.6.31", "1.6.31", "Pembongkaran", "Pembongkaran 1 buah daun jendela single", "bh", "disetujui", None,
     tk(("P",0.0714),("TK",0.0357),("KT",0.0036),("M",0.0012))),
  ("SE-1.6.34", "1.6.34", "Pembongkaran", "Pembongkaran 1 m² penutup atap genteng tanah liat", "m2", "disetujui", None,
     tk(("P",0.0275),("TK",0.0092),("KT",0.0009),("M",0.0003))),
  ("SE-1.6.35", "1.6.35", "Pembongkaran", "Pembongkaran 1 m² atap genteng beton", "m2", "disetujui", None,
     tk(("P",0.0229),("TK",0.0076),("KT",0.0008),("M",0.0003))),
  ("SE-1.6.37", "1.6.37", "Pembongkaran", "Pembongkaran 1 m² penutup atap seng gelombang", "m2", "disetujui", None,
     tk(("P",0.0452),("TK",0.0151),("KT",0.0015),("M",0.0005))),
  ("SE-1.6.42", "1.6.42", "Pembongkaran", "Pembongkaran 1 m² plafon tanpa rangka (parsial)", "m2", "disetujui", None,
     tk(("P",0.0667),("TK",0.0333),("KT",0.0033),("M",0.0011))),
  ("SE-3.1.1.1", "3.1.1.1", "Atap", "Pemasangan 1 m² atap genteng palentong kecil", "m2", "disetujui", None,
     tk(("P",0.15),("TK",0.075),("KT",0.0075),("M",0.0025)) + [B("M.198",25,"Genteng palentong")]),
  ("SE-3.1.1.4", "3.1.1.4", "Atap", "Pemasangan 1 m² atap genteng beton", "m2", "disetujui", None,
     tk(("P",0.2),("TK",0.1),("KT",0.01),("M",0.0033)) + [B("M.195",11,"Genteng beton"),B("M.92",0.03,"Paku biasa 2\"–5\"")]),
  ("SE-3.1.1.8", "3.1.1.8", "Atap", "Pemasangan 1 m' nok/bubung genteng beton", "m", "disetujui", None,
     tk(("P",0.4),("TK",0.2),("KT",0.02),("M",0.0067)) + [B("M.230",3.5,"Nok genteng beton"),B("M.91",0.05,"Paku ½\"–1\""),B("M.53",10.8,"Semen Portland"),B("M.47",0.032,"Pasir pasang"),B("M.55",1.0,"Semen warna")]),
  ("SE-3.1.3.8", "3.1.3.8", "Atap", "Pemasangan 1 m² atap metal menerus tebal 0,4 mm", "m2", "disetujui", None,
     tk(("P",0.08),("T",0.04),("KT",0.004),("M",0.0013)) + [B("M.162",1.3,"Atap metal menerus 0,4 mm"),B("M.102",0.15,"Paku sekrup 2\"")]),
  ("SE-3.3.1", "3.3.1", "Talang & lisplang", "Pemasangan 1 m' talang datar/jurai seng BJLS 28 lebar 90 cm", "m", "disetujui", "Talang seng dipadankan ke M.300 Seng Pelat (m) — periksa kesetaraan lebar.",
     tk(("P",0.2),("T",0.2),("KT",0.02),("M",0.0067)) + [B("M.300",1.05,"Talang datar/jurai seng lebar 90 cm"),B("M.86",0.015,"Paku 1–2,5 cm"),B("M.543",0.019,"Papan kayu kelas II/III")]),
  ("SE-3.3.3", "3.3.3", "Talang & lisplang", "Pemasangan 1 m' lisplang kayu 3×20 cm kelas I/II", "m", "disetujui", None,
     tk(("P",0.1),("TK",0.2),("KT",0.02),("M",0.0067)) + [B("M.542",0.0108,"Papan kayu kelas I/II"),B("M.88",0.1,"Paku 5–7 cm")]),
  ("SE-3.3.5", "3.3.5", "Talang & lisplang", "Pemasangan 1 m' lisplang GRC/serat semen lebar 30 cm", "m", "disetujui", "Harga lisplang GRC belum tersedia di Perwal → perlu survei pasar.",
     tk(("P",0.1),("T",0.2),("KT",0.02),("M",0.0067)) + [X(1.05,"Lisplang GRC/serat semen lebar 30 cm (m')"),B("M.88",0.05,"Paku 5–7 cm")]),
  ("SE-3.4.3", "3.4.3", "Waterproofing", "Pelapisan 1 m² waterproofing semen base", "m2", "disetujui", None,
     tk(("P",0.1),("TC",0.1),("KT",0.01),("M",0.0033)) + [B("M.342",1.389,"Waterproofing semen base")]),
  ("SE-3.4.4", "3.4.4", "Waterproofing", "Pelapisan 1 m² waterproofing acrylic base", "m2", "disetujui", None,
     tk(("P",0.1),("TC",0.1),("KT",0.01),("M",0.0033)) + [B("M.339",1.389,"Waterproofing acrylic base")]),
  ("SE-3.5.2.2.1", "3.5.2.2.1", "Langit-langit", "Pemasangan 1 m² plafon GRC tebal 4 mm", "m2", "disetujui", "Panel GRC memakai konversi satuan dari HSD M.201 (lembar → m²).",
     tk(("P",0.03),("TK",0.07),("KT",0.007),("M",0.0023)) + [B("K.GRC4-M2",1.21,"Plafon GRC 4 mm"),B("M.105",0.01,"Paku tripleks")]),
  ("SE-3.5.2.3.2", "3.5.2.3.2", "Langit-langit", "Pemasangan 1 m² plafon kayu lapis tebal 4 mm", "m2", "disetujui", None,
     tk(("P",0.1),("TK",0.1),("KT",0.01),("M",0.0033)) + [B("M.537",0.375,"Kayu lapis 4 mm (lembar)"),B("M.105",0.03,"Paku tripleks")]),
  ("SE-3.5.2.6", "3.5.2.6", "Langit-langit", "Pemasangan 1 m' list plafon gypsum", "m", "disetujui", None,
     tk(("P",0.025),("TK",0.025),("KT",0.0025),("M",0.0008)) + [B("M.222",1.1,"List gypsum"),B("M.85",0.01,"Paku")]),
  ("SE-3.5.3.1", "3.5.3.1", "Langit-langit", "Pemasangan 1 m² rangka hollow galvanis 40.40 modul 60×60 untuk plafon", "m2", "disetujui", None,
     tk(("P",0.35),("TBS",0.35),("KT",0.035),("M",0.0117)) + [B("M.488",4.0,"Rangka metal hollow 40.40"),B("M.472",0.05,"Kawat las")]),
  ("SE-3.6.1.8", "3.6.1.8", "Dinding", "Pemasangan 1 m² dinding bata merah ½ batu mortar tipe N (1SP:4PP)", "m2", "disetujui", None,
     tk(("P",0.2),("TB",0.1),("KT",0.01),("M",0.0033)) + [B("M.59",71.91,"Bata merah"),B("M.53",11.5,"Semen Portland"),B("M.47",0.043,"Pasir pasang")]),
  ("SE-3.6.6", "3.6.6.1", "Dinding", "Pemasangan 1 m² dinding partisi gypsum board 12 mm + rockwool", "m2", "disetujui", "Rockwool & compound belum tersedia di Perwal → perlu survei pasar.",
     tk(("P",0.2),("T",0.1),("KT",0.01),("M",0.0033)) + [B("M.539",0.739,"Gypsum board 12 mm 122×244 (lembar)"),X(1.1,"Rockwool t=50 mm (m²)"),B("M.99",0.05,"Paku sekrup"),X(0.106,"Compound (kg)")]),
  ("SE-3.7.4", "3.7.4", "Plesteran & acian", "Pemasangan 1 m² plesteran 1SP:4PP tebal 15 mm", "m2", "disetujui", None,
     tk(("P",0.2),("TB",0.1),("KT",0.01),("M",0.0033)) + [B("M.53",6.24,"Semen Portland"),B("M.47",0.024,"Pasir pasang")]),
  ("SE-3.7.8", "3.7.8", "Plesteran & acian", "Pemasangan 1 m² acian", "m2", "disetujui", None,
     tk(("P",0.2),("TB",0.1),("KT",0.01),("M",0.0033)) + [B("M.53",3.25,"Semen Portland")]),
  ("SE-3.8.2", "3.8.2", "Pengecatan", "Pencucian 1 m² bidang permukaan tembok yang pernah dicat", "m2", "disetujui", None,
     [(L["P"],0.15,"tenaga",None),(L["M"],0.0075,"tenaga",None), B("M.368",0.05,"Sabun")]),
  ("SE-3.8.4", "3.8.4", "Pengecatan", "Pengecatan 1 m² bidang kayu (1 plamur, 1 cat dasar, 2 cat penutup)", "m2", "disetujui", "Pengencer SE dalam kg, HSD Perwal dalam liter (dianggap setara).",
     tk(("P",0.07),("TC",0.009),("KT",0.0009),("M",0.0003)) + [B("M.113",0.2,"Meni kayu"),B("M.136",0.15,"Plamur kayu"),B("M.70",0.17,"Cat dasar kayu"),B("M.72",0.26,"Cat penutup kayu"),B("M.41",0.01,"Kuas"),B("M.124",0.03,"Pengencer"),B("M.20",0.2,"Ampelas")]),
  ("SE-3.8.10.1", "3.8.10.1", "Pengecatan", "Pengecatan 1 m² tembok baru interior (1 cat dasar, 2 cat penutup)", "m2", "disetujui", None,
     tk(("P",0.0667),("TC",0.0667),("KT",0.0067),("M",0.0022)) + [B("M.70",0.1,"Cat dasar tembok"),B("M.74",0.26,"Cat tembok interior")]),
  ("SE-3.8.11.1", "3.8.11.1", "Pengecatan", "Pengecatan 1 m² tembok lama interior (1 cat dasar, 2 cat penutup)", "m2", "disetujui", None,
     tk(("P",0.05),("TC",0.05),("KT",0.005),("M",0.0017)) + [B("M.70",0.12,"Cat dasar tembok"),B("M.74",0.18,"Cat tembok interior")]),
  ("SE-3.8.11.2", "3.8.11.2", "Pengecatan", "Pengecatan 1 m² tembok lama eksterior (1 cat dasar, 2 cat penutup)", "m2", "disetujui", "Cat tembok eksterior belum tersedia di Perwal → perlu survei pasar.",
     tk(("P",0.05),("TC",0.05),("KT",0.005),("M",0.0017)) + [B("M.70",0.12,"Cat dasar tembok"),X(0.18,"Cat tembok eksterior (kg)")]),
  ("SE-3.8.16", "3.8.16", "Pengecatan", "Pengecatan 1 m² permukaan baja dengan menie besi", "m2", "disetujui", None,
     tk(("P",0.02),("TC",0.2),("KT",0.02),("M",0.0067)) + [B("M.112",0.1,"Menie besi"),B("M.41",0.01,"Kuas"),B("M.124",0.01,"Pengencer"),B("M.20",0.02,"Ampelas")]),
  ("SE-3.8.20.1", "3.8.20.1", "Pengecatan", "Pengecatan 1 m² plafon interior (1 cat dasar, 2 cat penutup)", "m2", "disetujui", None,
     tk(("P",0.0625),("TC",0.0625),("KT",0.0063),("M",0.0021)) + [B("M.70",0.12,"Cat dasar plafon"),B("M.75",0.18,"Cat plafon")]),
  ("SE-3.8.20.2", "3.8.20.2", "Pengecatan", "Pengecatan 1 m² plafon eksterior (1 cat dasar, 2 cat penutup)", "m2", "disetujui", "Cat plafon eksterior dipadankan ke M.75 Cat Plafond — periksa spesifikasi.",
     tk(("P",0.0625),("TC",0.0625),("KT",0.0063),("M",0.0021)) + [B("M.70",0.12,"Cat dasar plafon"),B("M.75",0.18,"Cat plafon eksterior")]),
  ("SE-3.9.8.4", "3.9.8.4", "Lantai", "Pemasangan 1 m² lantai keramik 30×30 cm (1SP:2PP)", "m2", "disetujui", None,
     tk(("P",0.1429),("TKR",0.0714),("KT",0.0071),("M",0.0024)) + [B("M.217",11.667,"Keramik 30×30"),B("M.53",13.632,"Semen Portland"),B("M.55",1.5,"Semen warna"),B("M.47",0.027,"Pasir pasang")]),
  ("SE-3.9.8.6", "3.9.8.6", "Lantai", "Pemasangan 1 m² lantai keramik 40×40 cm (1SP:2PP)", "m2", "disetujui", None,
     tk(("P",0.1538),("TKR",0.0769),("KT",0.0077),("M",0.0026)) + [B("M.218",6.563,"Keramik 40×40"),B("M.53",13.632,"Semen Portland"),B("M.55",1.5,"Semen warna"),B("M.47",0.027,"Pasir pasang")]),
  ("SE-3.9.8.18", "3.9.8.18", "Lantai", "Pemasangan 1 m' plint keramik 10–15 × 30 cm (1SP:2PP)", "m", "disetujui", None,
     tk(("P",0.0625),("TKR",0.0313),("KT",0.0031),("M",0.001)) + [B("M.253",3.5,"Plint keramik 30 cm"),B("M.53",1.704,"Semen Portland"),B("M.55",0.188,"Semen warna"),B("M.47",0.003,"Pasir pasang")]),
  ("SE-3.9.4.3", "3.9.4.3", "Lantai", "Pemasangan 1 m² lantai homogeneous tile polish 60×60 cm (1SP:2PP)", "m2", "disetujui", None,
     tk(("P",0.25),("TKR",0.0833),("KT",0.0083),("M",0.0028)) + [B("M.332",2.917,"Homogeneous tile 60×60"),B("M.53",13.632,"Semen Portland"),B("M.55",1.5,"Semen warna"),B("M.47",0.027,"Pasir pasang")]),
  ("SE-3.9.9.7", "3.9.9.7", "Lantai", "Pemasangan 1 m² lantai vinyl 30×30 cm", "m2", "disetujui", None,
     tk(("P",0.15),("T",0.15),("KT",0.015),("M",0.005)) + [B("M.327",11.87,"Vinyl 30×30"),B("M.109",0.35,"Lem karet")]),
  ("SE-3.10.1.4", "3.10.1.4", "Dinding", "Pemasangan 1 m² dinding keramik 20×20 cm (1SP:2PP)", "m2", "disetujui", None,
     tk(("P",0.4),("TKR",0.2),("KT",0.02),("M",0.007)) + [B("M.216",26,"Keramik dinding 20×20"),B("M.53",9.3,"Semen Portland"),B("M.47",0.018,"Pasir pasang"),B("M.55",1.94,"Semen warna")]),
  ("SE-3.11.1.6", "3.11.1.6", "Pintu & jendela", "Pemasangan 1 m² jendela kaca 6 mm rangka aluminium", "m2", "disetujui", None,
     tk(("P",0.085),("TAL",0.085),("KT",0.009),("M",0.003)) + [B("M.294",4.4,"Rangka aluminium"),B("M.624",1.1,"Kaca 6 mm"),B("M.650",0.27,"Sealant")]),
  ("SE-3.11.1.11", "3.11.1.11", "Pintu & jendela", "Pembuatan 1 m² daun pintu panel kayu kelas I/II", "m2", "disetujui", None,
     tk(("P",1.0),("TK",3.0),("KT",0.3),("M",0.1)) + [B("M.542",0.04,"Papan kayu kelas I/II"),B("M.110",0.5,"Lem kayu")]),
  ("SE-3.11.1.12", "3.11.1.12", "Pintu & jendela", "Pembuatan 1 m² daun pintu plywood rangkap rangka kayu kelas II", "m2", "disetujui", None,
     tk(("P",0.7),("TK",2.1),("KT",0.21),("M",0.07)) + [B("M.542",0.025,"Papan kayu kelas II"),B("M.86",0.03,"Paku 1–2,5 cm"),B("M.110",0.5,"Lem kayu"),B("M.537",1.0,"Plywood 4 mm")]),
  ("SE-3.11.2.1", "3.11.2.1", "Pintu & jendela", "Pemasangan 1 m² jendela kaca 5 mm nako aluminium", "m2", "disetujui", None,
     tk(("P",0.2),("T",0.2),("KT",0.02),("M",0.007)) + [B("M.207",1.1,"Jendela nako aluminium + kaca 5 mm"),B("M.100",10,"Paku sekrup 1–2 cm")]),
  ("SE-3.11.3.4", "3.11.3.4", "Pintu & jendela", "Pembuatan & pemasangan 1 m' kusen kayu kelas II/III 6×12 cm", "m", "disetujui", None,
     tk(("P",0.2857),("TK",0.1429),("KT",0.0143),("M",0.0048)) + [B("M.503",0.0086,"Balok kayu kelas II 6/12"),B("M.89",0.1276,"Paku 10 cm"),B("M.110",1.0,"Lem kayu")]),
  ("SE-3.11.4.2", "3.11.4.2", "Pintu & jendela", "Pemasangan 1 buah kunci tanam biasa", "bh", "disetujui", None,
     tk(("P",0.01),("TK",0.5),("KT",0.05),("M",0.017)) + [B("M.637",1,"Kunci tanam biasa")]),
  ("SE-3.11.4.5", "3.11.4.5", "Pintu & jendela", "Pemasangan 1 buah engsel pintu", "bh", "disetujui", None,
     tk(("P",0.015),("TK",0.15),("KT",0.015),("M",0.005)) + [B("M.610",1,"Engsel pintu")]),
  ("SE-3.11.4.15", "3.11.4.15", "Pintu & jendela", "Pemasangan 1 buah engsel jendela kupu-kupu", "bh", "disetujui", None,
     tk(("P",0.01),("TK",0.1),("KT",0.01),("M",0.0033)) + [B("M.608",1,"Engsel kupu-kupu")]),
  ("SE-3.11.4.18", "3.11.4.18", "Pintu & jendela", "Pemasangan 1 buah kait angin", "bh", "disetujui", None,
     tk(("P",0.015),("TK",0.15),("KT",0.015),("M",0.005)) + [B("M.632",1,"Kait angin")]),
  ("SE-3.13.4", "3.13.4", "Besi & railing", "Pembuatan & pemasangan 1 m' railing besi pengaman tinggi 1,2 m", "m", "disetujui", None,
     tk(("P",0.4551),("TBS",0.2275),("KT",0.0228),("M",0.0076)) + [B("M.482",4.8,"Pipa besi hitam 3\""),B("M.479",9.9,"Pipa besi hitam 1\""),B("M.77",0.1,"Cat zincromate"),B("M.472",0.098,"Kawat las")]),
  # ---- Item pelengkap (tidak tersedia di SE 47/2026) — analogi, WAJIB validasi pakar ----
  ("AI-01", None, "Pembongkaran", "Pembongkaran 1 m² keramik lantai/dinding termasuk spesi (manual)", "m2", "analogi_usulan",
     "Analogi koefisien SE 3.8.1 (pengerokan 1 m² permukaan, Pekerja 0,15 OH; Mandor 0,0075 OH). Item tidak tersedia di SE 47/2026.",
     tk(("P",0.15),("M",0.0075))),
  ("AI-02", None, "Pembongkaran", "Pembongkaran 1 m² plesteran dinding (manual)", "m2", "analogi_usulan",
     "Analogi kebutuhan pekerja pada plesteran SE 3.7.4 (Pekerja 0,2 OH; Mandor 0,01 OH). Item tidak tersedia di SE 47/2026.",
     tk(("P",0.2),("M",0.01))),
  ("AI-03", None, "Perbaikan dinding", "Perbaikan 1 m' retak dinding non-struktural (alur-V + mortar polimer)", "m", "analogi_usulan",
     "Tenaga dianalogikan dengan plesteran skoning SE 3.7.10 (per m'); bahan mortar polimer 0,5 kg/m' (usulan, alur ±1×1 cm).",
     tk(("P",0.1786),("TB",0.1786),("KT",0.0179),("M",0.006)) + [B("M.416",0.5,"Polymer mortar")]),
  ("AI-04", None, "Pintu & jendela", "Penggantian 1 m² kaca polos 5 mm pada rangka eksisting", "m2", "analogi_usulan",
     "Analogi SE 3.11.1.6 tanpa rangka aluminium (tenaga & sealant sama).",
     tk(("P",0.085),("T",0.085),("KT",0.009),("M",0.003)) + [B("M.623",1.1,"Kaca polos 5 mm"),B("M.650",0.27,"Sealant")]),
  ("AI-06", None, "Pintu & jendela", "Penyetelan & perbaikan ringan 1 buah daun pintu/jendela kayu", "bh", "analogi_usulan",
     "Analogi tenaga SE 1.6.27 (lepas/pasang daun pintu) + lem kayu 0,1 kg.",
     tk(("P",0.0952),("TK",0.0952),("KT",0.0048),("M",0.0016)) + [B("M.110",0.1,"Lem kayu")]),
  ("AI-07", None, "Lantai", "Perbaikan nat keramik 1 m² (kerok & isi ulang)", "m2", "analogi_usulan",
     "Usulan: tenaga ±1/3 pemasangan keramik SE 3.9.8.4; semen warna 0,5 kg/m².",
     tk(("P",0.05),("TKR",0.05),("KT",0.005),("M",0.0017)) + [B("M.55",0.5,"Semen warna")]),
]

# ---------------------------------------------------------------- tulis: komponen-jenis-metode-matriks
for kode_m, m in METODE.items():
    (nama, ring, langkah, mat, alat, komp, waktu, batas, status, _items) = m
    sumber = "PU24-2008" if status != "analogi_usulan" else "REF-PELENGKAP"
    sql.append(f"insert into public.metode (kode_metode,nama_metode,ringkasan,langkah_kerja,material,peralatan,kompetensi,estimasi_waktu,pembatasan,id_sumber,status_validasi,catatan_validasi) values "
               f"({q(kode_m)},{q(nama)},{q(ring)},{q(langkah)},{q(mat)},{q(alat)},{q(komp)},{q(waktu)},{q(batas)},{sid('REF-PELENGKAP')},{q(status)},"
               f"'Disusun sebagai referensi pelengkap (tidak dijelaskan rinci dalam proposal/regulasi). Wajib divalidasi pakar sebelum menjadi rekomendasi final.');")
sql.append("")

n_jenis = 0; n_matriks = 0
for kkode, items in J.items():
    for (suf, nama, desk, ind, peny, ukur, struk, matr) in items:
        jkode = f"{kkode}-{suf}"
        n_jenis += 1
        sql.append(f"insert into public.jenis_kerusakan (kode,id_komponen,nama_jenis,deskripsi,indikator_visual,dugaan_penyebab,metode_pemeriksaan,dasar_ukur,potensi_struktural,id_sumber,status_validasi) values "
                   f"({q(jkode)},(select id from public.komponen where kode={q(kkode)}),{q(nama)},{q(desk)},{q(ind)},{q(peny)},{q(P_UKUR)},{q(ukur)},{q(struk)},{sid('PU16-2010')},'usulan');")
        for tkode, mlist in matr.items():
            for pr, mk in enumerate(mlist, 1):
                n_matriks += 1
                sql.append(f"insert into public.matriks_metode (id_jenis,id_tingkat,kode_metode,prioritas,kondisi_penerapan,status_validasi) values "
                           f"((select id from public.jenis_kerusakan where kode={q(jkode)}),(select id from public.tingkat_kerusakan where kode={q(tkode)}),{q(mk)},{pr},"
                           f"{q('Indikasi struktural → kajian teknis lanjutan' if mk=='M-KAJ-01' else None)},'usulan');")
sql.append("")

# ---------------------------------------------------------------- sumber daya + harga dasar
def jenis_sd(kode):
    return {"L": "tenaga", "M": "bahan", "A": "alat"}.get(kode[0], "bahan")
def bersih(n):
    return re.sub(r"\s*(25 Hari\s*)?Kerja/Bulan\s*$", "", n).strip()

sql.append("--@@SPLIT 0004_seed_harga_perwal.sql")
sql.append("insert into public.periode_harga (nama_periode,dasar_hukum,lokasi,berlaku_mulai,berlaku_sampai,tarif_ppn,dpp_faktor,biaya_umum_keuntungan,status) values "
           "('Kota Semarang TA 2026','Perwal Kota Semarang No. 30 Tahun 2025 jo. No. 55 Tahun 2025; PMK 131/2024 (PPN 12% × DPP 11/12)','Kota Semarang','2026-01-01','2026-12-31',12,0.916667,10,'aktif');")
PER = "(select id from public.periode_harga where nama_periode='Kota Semarang TA 2026')"

rows_sd = []; rows_hd = []
seen = set()
for h in HSD:
    k = h["kode"]
    if k in seen: continue
    seen.add(k)
    rows_sd.append(f"({q(k)},{q(bersih(h['nama']))},{q(jenis_sd(k))},{q(h['satuan'])},{sid('PERWAL55-2025')})")
    rows_hd.append(f"({PER},{q(k)},{h['harga']},false,'perwal','Perwal 30/2025 Lamp. III jo. Perwal 55/2025')")
for k, (nama, jenis, sat, harga, asal) in KONVERSI.items():
    rows_sd.append(f"({q(k)},{q(nama)},{q(jenis)},{q(sat)},{sid('PERWAL55-2025')})")
    rows_hd.append(f"({PER},{q(k)},{harga},false,'perwal','Konversi satuan dari {asal}')")
for i in range(0, len(rows_sd), 400):
    sql.append("insert into public.sumber_daya (kode_sd,nama,jenis,satuan,id_sumber) values\n" + ",\n".join(rows_sd[i:i+400]) + ";")
for i in range(0, len(rows_hd), 400):
    sql.append("insert into public.harga_dasar (id_periode,kode_sd,harga,termasuk_pajak,sumber,halaman_sumber) values\n" + ",\n".join(rows_hd[i:i+400]) + ";")
sql.append("")

# sumber daya "belum tersedia" (perlu survei) — dibuat tanpa harga
SD_SURVEI = {}
for it in AHSP:
    for (kode, koef, kel, asli) in it[7]:
        if kode is None:
            sk = "SRV." + re.sub(r"[^A-Z0-9]+", "-", asli.upper()).strip("-")[:28]
            m = re.search(r"\(([^)]+)\)\s*$", asli)
            SD_SURVEI[sk] = (asli, m.group(1) if m else "unit")
for sk, (nama, sat) in SD_SURVEI.items():
    sql.append(f"insert into public.sumber_daya (kode_sd,nama,jenis,satuan,spesifikasi,id_sumber) values ({q(sk)},{q(re.sub(r'\s*\([^)]*\)$','',nama))},'bahan',{q(sat)},'Belum tersedia pada HSD Perwal — perlu survei harga pasar',{sid('SE47-2026-L6')});")
sql.append("")

# ---------------------------------------------------------------- item pekerjaan + AHSP
sql.append("--@@SPLIT 0005_seed_ahsp_kriteria.sql")
for (kode, kode_se, kel, uraian, sat, status, cat, rows) in AHSP:
    sumber = "SE47-2026-L6" if kode_se else "REF-PELENGKAP"
    sql.append(f"insert into public.item_pekerjaan (kode,uraian,satuan,kelompok,id_sumber,kode_se,kode_ahsp,dasar_koefisien,status_koefisien) values "
               f"({q(kode)},{q(uraian)},{q(sat)},{q(kel)},{sid(sumber)},{q(kode_se)},{q(kode_se or kode)},"
               f"{q(('SE 47/SE/Dk/2026 Lampiran VI butir ' + kode_se) if kode_se else 'Analogi — lihat catatan AHSP')},{q(status)});")
    sql.append(f"insert into public.ahsp (id_item,kode_ahsp,id_sumber,status_validasi,catatan) values "
               f"((select id from public.item_pekerjaan where kode={q(kode)}),{q(kode_se or kode)},{sid(sumber)},{q(status)},{q(cat)});")
    agg = {}
    for (kd, koef, kel2, asli) in rows:
        if kd is None:
            kd = "SRV." + re.sub(r"[^A-Z0-9]+", "-", asli.upper()).strip("-")[:28]
        if kd in agg:
            agg[kd] = (agg[kd][0] + koef, kel2, agg[kd][2])
        else:
            agg[kd] = (koef, kel2, asli)
    for kd, (koef, kel2, asli) in agg.items():
        sql.append(f"insert into public.ahsp_koefisien (id_ahsp,kode_sd,koefisien,kelompok_sumber_daya,uraian_asli) values "
                   f"((select a.id from public.ahsp a join public.item_pekerjaan i on i.id=a.id_item where i.kode={q(kode)}),{q(kd)},{koef},{q(kel2)},{q(asli)});")
sql.append("")

item_codes = {a[0] for a in AHSP}
for kode_m, m in METODE.items():
    for urut, (ik, dasar, faktor, cat) in enumerate(m[9], 1):
        assert ik in item_codes, (kode_m, ik)
        sql.append(f"insert into public.metode_item (kode_metode,id_item,urutan,dasar_volume,rumus_volume,faktor,catatan) values "
                   f"({q(kode_m)},(select id from public.item_pekerjaan where kode={q(ik)}),{urut},{q(dasar)},"
                   f"{q({'luas':'Q = luas terdampak × f','panjang':'Q = panjang terdampak × f','jumlah':'Q = jumlah unit × f','volume':'Q = luas × tebal × f','manual':'Q = dimensi manual × f'}[dasar])},{faktor},{q(cat)});")
sql.append("")

# ---------------------------------------------------------------- HSBGN
for kl, harga in (("tidak_sederhana", 6730000), ("sederhana", 5760000), ("rumah_negara_a", 6610000), ("rumah_negara_b", 6130000), ("rumah_negara_cde", 5190000)):
    sql.append(f"insert into public.hsbgn (id_periode,id_sumber,klasifikasi_gedung,harga_per_m2,termasuk_pajak) values ({PER},{sid('PERWAL30-2025')},{q(kl)},{harga},true);")
sql.append("")

# ---------------------------------------------------------------- AHP kriteria (definisi awal, Tabel 4.15)
KRIT = [
 ("K1", "Keamanan", "Dampak temuan terhadap keselamatan pengguna dan risiko apabila penanganan ditunda.",
  "Konsekuensi (cedera/kerugian), tingkat paparan pengguna, kemungkinan memburuk.", "Risiko keselamatan lebih tinggi → prioritas lebih tinggi."),
 ("K2", "Biaya", "Aspek efisiensi dan keterjangkauan biaya penanganan.",
  "Perkiraan biaya penanganan relatif, kebutuhan pendanaan.", "USULAN: biaya penanganan yang lebih efisien/terjangkau dinilai lebih prioritas — arah final ditetapkan pakar."),
 ("K3", "Waktu", "Urgensi waktu penanganan dan konsekuensi apabila perbaikan tertunda (bukan durasi pekerjaan).",
  "Laju perburukan, dampak penundaan terhadap fungsi.", "Konsekuensi penundaan lebih besar → prioritas lebih tinggi."),
 ("K4", "Pengaruh Konstruksi", "Dampak kerusakan terhadap elemen lain, fungsi komponen, atau keterkaitan konstruksi.",
  "Potensi rambatan kerusakan, keterkaitan dengan elemen lain.", "Potensi rambatan lebih besar → prioritas lebih tinggi."),
 ("K5", "Estetika", "Dampak kerusakan terhadap penampilan visual dan kualitas ruang.",
  "Keterlihatan, luas pengaruh visual, kesesuaian tampilan.", "Dampak visual lebih besar (area publik) → prioritas lebih tinggi."),
]
for i, (k, n, d, ind, arah) in enumerate(KRIT, 1):
    sql.append(f"insert into public.ahp_kriteria (kode,nama,definisi_operasional,indikator,arah_preferensi,urutan) values ({q(k)},{q(n)},{q(d)},{q(ind)},{q(arah)},{i});")

HEAD = sql[:3]
files = {"0003_seed_acuan_teknis.sql": []}; cur = "0003_seed_acuan_teknis.sql"
for line in sql:
    if line.startswith("--@@SPLIT "):
        cur = line.split()[1]; files[cur] = list(HEAD); continue
    files[cur].append(line)
for name, lines in files.items():
    open(os.path.join(MIG, name), "w", encoding="utf-8").write("\n".join(lines) + "\n")
print(f"OK → {list(files)}\n  komponen={len(KOMPONEN)} jenis={n_jenis} metode={len(METODE)} matriks={n_matriks} item/AHSP={len(AHSP)} sumber_daya={len(rows_sd)+len(SD_SURVEI)}")
