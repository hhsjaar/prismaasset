/** Daftar putih tabel & kolom yang boleh ditulis lewat form CRUD umum. Hak akses tetap diperiksa RLS. */
export type Opsi = [string | number, string][];
export type Kolom = {
  n: string;
  l: string;
  t?: "number" | "textarea" | "select" | "check" | "date" | "hidden";
  req?: boolean;
  o?: Opsi;
  def?: string | number;
  /** hanya diisi saat membuat (mis. kunci utama) */
  baru?: boolean;
};
export type Entitas = { tabel: string; nama: string; pk: string[]; kolom: Kolom[] };

const VALIDASI: Opsi = [["usulan", "Usulan"], ["analogi_usulan", "Analogi usulan"], ["perlu_survei", "Perlu survei"], ["perlu_revisi", "Perlu revisi"], ["disetujui", "Disetujui"], ["tidak_disetujui", "Tidak disetujui"]];
const DASAR: Opsi = [["luas", "Luas"], ["panjang", "Panjang"], ["jumlah", "Jumlah"], ["volume", "Volume"]];
const JENIS_SD: Opsi = [["tenaga", "Tenaga"], ["bahan", "Bahan"], ["alat", "Alat"]];
const e = (tabel: string, nama: string, kolom: Kolom[], pk: string[] = ["id"]): Entitas => ({ tabel, nama, kolom, pk });

export const ENTITAS = {
  gedung: e("gedung", "gedung", []),
  area: e("area_bangunan", "area", [
    { n: "kode_area", l: "Kode", req: true }, { n: "nama_area", l: "Nama area", req: true },
    { n: "jenis_area", l: "Jenis", t: "select", o: ["tower", "lantai", "unit", "koridor", "tangga", "atap", "fasad", "lainnya"].map((x) => [x, x[0].toUpperCase() + x.slice(1)]) },
    { n: "kategori_objek", l: "Kategori objek", t: "select", o: [["sarusun", "Sarusun"], ["privat", "Privat"], ["semi_privat", "Semi Privat"], ["publik", "Publik"], ["lainnya", "Lainnya"]] },
    { n: "lantai", l: "Lantai" }, { n: "tower", l: "Tower" }, { n: "nomor_unit", l: "No. unit" },
  ]),
  ruang: e("ruang", "ruang", [{ n: "kode_ruang", l: "Kode", req: true }, { n: "nama_ruang", l: "Nama ruang", req: true }, { n: "fungsi", l: "Fungsi", req: true }, { n: "lantai", l: "Lantai" }]),
  penugasan: e("penugasan_pengguna", "penugasan", [
    { n: "tanggal_mulai", l: "Mulai", t: "date", req: true }, { n: "tanggal_selesai", l: "Selesai", t: "date" },
    { n: "status", l: "Status", t: "select", o: [["aktif", "Aktif"], ["nonaktif", "Nonaktif"]] },
  ], ["id_pengguna", "id_gedung", "tanggal_mulai"]),
  temuan: e("temuan", "temuan", []),
  pengukuran: e("pengukuran_temuan", "pengukuran", [
    { n: "nama_dimensi", l: "Dimensi", t: "select", o: [...DASAR, ["tebal", "Tebal"], ["lebar", "Lebar"], ["tinggi", "Tinggi"]] },
    { n: "satuan", l: "Satuan", req: true }, { n: "nilai_asli", l: "Total", t: "number" }, { n: "nilai_rusak", l: "Rusak", t: "number", req: true }, { n: "metode_ukur", l: "Metode ukur" },
  ]),
  foto: e("foto_temuan", "foto", [{ n: "keterangan", l: "Keterangan" }, { n: "jenis_foto", l: "Jenis", t: "select", o: [["kondisi_awal", "Kondisi awal"], ["detail", "Detail"], ["lainnya", "Lainnya"]] }]),
  rab: e("rab", "RAB", []),
  inspeksi: e("inspeksi", "inspeksi", []),
  model: e("ahp_model", "model", [{ n: "nama_model", l: "Nama model", req: true }, { n: "tujuan", l: "Tujuan", t: "textarea" }]),
  kriteria: e("ahp_kriteria", "kriteria", [
    { n: "kode", l: "Kode", req: true }, { n: "nama", l: "Nama", req: true }, { n: "urutan", l: "Urutan", t: "number", req: true },
    { n: "definisi_operasional", l: "Definisi operasional", t: "textarea" }, { n: "indikator", l: "Indikator", t: "textarea" }, { n: "arah_preferensi", l: "Arah preferensi", t: "textarea" },
  ]),
  validasiKriteria: e("ahp_validasi_kriteria", "catatan validasi", []),
  pakar: e("pakar_validasi", "pakar", [
    { n: "nama", l: "Nama", req: true }, { n: "jabatan", l: "Jabatan" }, { n: "instansi", l: "Instansi" }, { n: "kompetensi", l: "Kompetensi" }, { n: "pengalaman_relevan", l: "Pengalaman relevan", t: "textarea" },
  ]),
  komponen: e("komponen", "komponen", [
    { n: "kode", l: "Kode", req: true }, { n: "kelompok", l: "Kelompok", req: true }, { n: "nama_komponen", l: "Nama komponen", req: true }, { n: "material", l: "Material" },
    { n: "lokasi", l: "Lokasi", t: "select", o: [["interior", "Interior"], ["eksterior", "Eksterior"], ["keduanya", "Keduanya"]] },
    { n: "dasar_ukur", l: "Dasar ukur", t: "select", o: DASAR }, { n: "satuan_ukur", l: "Satuan", req: true, def: "m2" },
    { n: "status_aktif", l: "Komponen aktif", t: "check", def: 1 },
  ]),
  jenis: e("jenis_kerusakan", "jenis kerusakan", [
    { n: "id_komponen", l: "Komponen", t: "hidden" }, { n: "kode", l: "Kode", req: true }, { n: "nama_jenis", l: "Nama jenis", req: true },
    { n: "deskripsi", l: "Deskripsi", t: "textarea" }, { n: "indikator_visual", l: "Indikator visual" }, { n: "dugaan_penyebab", l: "Dugaan penyebab" },
    { n: "dasar_ukur", l: "Dasar ukur", t: "select", o: DASAR }, { n: "status_validasi", l: "Validasi", t: "select", o: VALIDASI }, { n: "potensi_struktural", l: "Berpotensi struktural", t: "check" },
  ]),
  metode: e("metode", "metode", [
    { n: "kode_metode", l: "Kode", req: true, baru: true }, { n: "nama_metode", l: "Nama metode", req: true }, { n: "ringkasan", l: "Ringkasan", t: "textarea" }, { n: "langkah_kerja", l: "Langkah kerja", t: "textarea" },
    { n: "material", l: "Material" }, { n: "peralatan", l: "Peralatan" }, { n: "kompetensi", l: "Kompetensi" }, { n: "estimasi_waktu", l: "Estimasi waktu" }, { n: "pembatasan", l: "Pembatasan" },
  ], ["kode_metode"]),
  metodeItem: e("metode_item", "item metode", [
    { n: "kode_metode", l: "Metode", t: "hidden" }, { n: "id_item", l: "Item pekerjaan", t: "select", req: true, baru: true }, { n: "urutan", l: "Urutan", t: "number", def: 1 },
    { n: "dasar_volume", l: "Dasar volume", t: "select", o: [...DASAR, ["manual", "Manual"]] }, { n: "faktor", l: "Faktor", t: "number", def: 1 }, { n: "catatan", l: "Catatan" },
  ]),
  matriks: e("matriks_metode", "rekomendasi", [
    { n: "kode_metode", l: "Metode", t: "hidden" }, { n: "id_jenis", l: "Jenis kerusakan", t: "select", req: true }, { n: "id_tingkat", l: "Tingkat", t: "select", req: true },
    { n: "prioritas", l: "Prioritas", t: "number", def: 1 }, { n: "kondisi_penerapan", l: "Kondisi penerapan" },
  ]),
  item: e("item_pekerjaan", "item pekerjaan", [
    { n: "kode", l: "Kode", req: true }, { n: "uraian", l: "Uraian", t: "textarea", req: true }, { n: "satuan", l: "Satuan", req: true }, { n: "kelompok", l: "Kelompok" },
    { n: "dasar_koefisien", l: "Dasar koefisien" }, { n: "status_koefisien", l: "Status koefisien", t: "select", o: VALIDASI, def: "usulan" },
  ]),
  ahsp: e("ahsp", "AHSP", [{ n: "id_item", l: "Item", t: "hidden" }, { n: "kode_ahsp", l: "Kode AHSP" }, { n: "status_validasi", l: "Validasi", t: "select", o: VALIDASI, def: "usulan" }, { n: "catatan", l: "Catatan", t: "textarea" }]),
  koefisien: e("ahsp_koefisien", "koefisien", [
    { n: "id_ahsp", l: "AHSP", t: "hidden" }, { n: "kode_sd", l: "Sumber daya", t: "select", req: true, baru: true }, { n: "koefisien", l: "Koefisien", t: "number", req: true },
    { n: "kelompok_sumber_daya", l: "Kelompok", t: "select", o: JENIS_SD },
  ]),
  sumberDaya: e("sumber_daya", "sumber daya", [
    { n: "kode_sd", l: "Kode", req: true, baru: true }, { n: "nama", l: "Nama", req: true }, { n: "jenis", l: "Jenis", t: "select", o: JENIS_SD }, { n: "satuan", l: "Satuan", req: true }, { n: "spesifikasi", l: "Spesifikasi" },
  ], ["kode_sd"]),
  periode: e("periode_harga", "periode harga", [
    { n: "nama_periode", l: "Nama periode", req: true }, { n: "dasar_hukum", l: "Dasar hukum" }, { n: "lokasi", l: "Lokasi" },
    { n: "berlaku_mulai", l: "Berlaku mulai", t: "date", req: true }, { n: "berlaku_sampai", l: "Berlaku sampai", t: "date" },
    { n: "tarif_ppn", l: "PPN %", t: "number", def: 12 }, { n: "dpp_faktor", l: "Faktor DPP", t: "number", def: 0.916667 }, { n: "biaya_umum_keuntungan", l: "BU % (maks 15)", t: "number", def: 10 },
    { n: "status", l: "Status", t: "select", o: [["draft", "Draft"], ["aktif", "Aktif"], ["arsip", "Arsip"]] },
  ]),
  hsbgn: e("hsbgn", "HSBGN", [
    { n: "id_periode", l: "Periode", t: "select", req: true }, { n: "klasifikasi_gedung", l: "Klasifikasi", t: "select", o: [["sederhana", "Sederhana"], ["tidak_sederhana", "Tidak sederhana"], ["khusus", "Khusus"]] },
    { n: "harga_per_m2", l: "Harga per m²", t: "number", req: true },
  ]),
  survei: e("survei_harga", "survei", [{ n: "spesifikasi", l: "Spesifikasi" }, { n: "lokasi", l: "Lokasi" }, { n: "tanggal", l: "Tanggal", t: "date", req: true }, { n: "catatan", l: "Catatan", t: "textarea" }]),
  vendor: e("survei_vendor", "penawaran vendor", []),
  sumberAcuan: e("sumber_acuan", "sumber acuan", [
    { n: "kode", l: "Kode", req: true }, { n: "jenis_dokumen", l: "Jenis dokumen", req: true }, { n: "nomor", l: "Nomor" }, { n: "tahun", l: "Tahun", t: "number" },
    { n: "judul", l: "Judul", t: "textarea", req: true }, { n: "pasal_lampiran", l: "Pasal / lampiran" }, { n: "url", l: "Tautan" },
  ]),
} satisfies Record<string, Entitas>;

export type KunciEntitas = keyof typeof ENTITAS;
