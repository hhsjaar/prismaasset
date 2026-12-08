-- =====================================================================
-- PRISMA — Platform Rekam Inspeksi dan Manajemen Aset
-- Skema basis data relasional (PostgreSQL / Supabase)
-- Mengacu pada Bab IV proposal: 5 domain (pengguna & gedung, data acuan
-- teknis, data acuan biaya & AHSP, transaksi inspeksi, AHP, QTO & RAB).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- DOMAIN 1 · PENGGUNA, GEDUNG, AREA, RUANG, PENUGASAN, AUDIT
-- ---------------------------------------------------------------------
create table public.pengguna (
  id               uuid primary key references auth.users(id) on delete cascade,
  nama             text not null default '',
  email            text not null unique,
  peran            text not null default 'user' check (peran in ('admin','user','teknisi')),
  aktif            boolean not null default false,
  boleh_sahkan_rab boolean not null default false,
  jabatan          text,
  telepon          text,
  dibuat           timestamptz not null default now()
);
comment on table public.pengguna is 'Akun aplikasi. Peran: Admin, User/Operator, Teknisi. Pakar & pimpinan tidak memiliki akun (proposal Tabel 4.1).';

create table public.gedung (
  id              bigint generated always as identity primary key,
  kode_gedung     text not null unique,
  nama_gedung     text not null,
  alamat          text,
  fungsi          text not null default 'Hunian',
  jenis_hunian    text check (jenis_hunian in ('rusunawa','rusunami','rusun_milik','asrama','rumah_negara','apartemen','lainnya')),
  klasifikasi     text not null default 'tidak_sederhana' check (klasifikasi in ('sederhana','tidak_sederhana','khusus')),
  jumlah_lantai   int not null default 1 check (jumlah_lantai >= 1),
  luas_lantai_m2  numeric(14,2) not null check (luas_lantai_m2 > 0),
  tahun_dibangun  int check (tahun_dibangun between 1800 and 2200),
  pengelola       text,
  catatan         text,
  aktif           boolean not null default true,
  dibuat_oleh     uuid references public.pengguna(id) on delete set null,
  dibuat          timestamptz not null default now()
);

create table public.area_bangunan (
  id              bigint generated always as identity primary key,
  id_gedung       bigint not null references public.gedung(id) on delete cascade,
  id_area_induk   bigint references public.area_bangunan(id) on delete set null,
  kode_area       text not null,
  nama_area       text not null,
  kategori_objek  text not null default 'bagian_bersama'
                  check (kategori_objek in ('sarusun','bagian_bersama','benda_bersama','tanah_bersama','lainnya')),
  jenis_area      text not null default 'lantai' check (jenis_area in ('tower','lantai','unit','koridor','tangga','atap','fasad','lainnya')),
  tower           text,
  lantai          text,
  nomor_unit      text,
  catatan         text,
  unique (id_gedung, kode_area),
  check (id_area_induk is null or id_area_induk <> id)
);

create table public.ruang (
  id          bigint generated always as identity primary key,
  id_area     bigint not null references public.area_bangunan(id) on delete cascade,
  kode_ruang  text not null,
  nama_ruang  text not null,
  lantai      text,
  fungsi      text not null,
  catatan     text,
  unique (id_area, kode_ruang)
);

create table public.penugasan_pengguna (
  id_pengguna     uuid   not null references public.pengguna(id) on delete cascade,
  id_gedung       bigint not null references public.gedung(id) on delete cascade,
  tanggal_mulai   date   not null default current_date,
  tanggal_selesai date,
  status          text   not null default 'aktif' check (status in ('aktif','nonaktif')),
  primary key (id_pengguna, id_gedung, tanggal_mulai),
  check (tanggal_selesai is null or tanggal_selesai >= tanggal_mulai)
);

create table public.audit_log (
  id            bigint generated always as identity primary key,
  id_pengguna   uuid,
  nama_entitas  text not null,
  id_objek      text,
  jenis_aksi    text not null,
  waktu         timestamptz not null default now(),
  nilai_sebelum jsonb,
  nilai_sesudah jsonb,
  keterangan    text
);
create index on public.audit_log (nama_entitas, waktu desc);

-- ---------------------------------------------------------------------
-- DOMAIN 2 · DATA ACUAN TEKNIS
-- ---------------------------------------------------------------------
create table public.sumber_acuan (
  id              bigint generated always as identity primary key,
  kode            text not null unique,
  jenis_dokumen   text not null,
  nomor           text,
  tahun           int,
  judul           text not null,
  pasal_lampiran  text,
  halaman         text,
  url             text,
  status_berlaku  boolean not null default true
);

-- status validasi bersama untuk data acuan
-- usulan        : disusun dari referensi pelengkap, menunggu validasi pakar
-- analogi_usulan: koefisien/langkah dianalogikan dari item sejenis, menunggu validasi
-- perlu_survei  : data harga/spesifikasi perlu survei
-- perlu_revisi / disetujui / tidak_disetujui : hasil validasi pakar (Tabel 4.21)

create table public.tingkat_kerusakan (
  id                    bigint generated always as identity primary key,
  kode                  text not null unique,
  nama                  text not null,
  urutan                int  not null,
  definisi_operasional  text,
  indikator             text,
  batas_bawah           numeric(6,2),
  batas_atas            numeric(6,2),
  id_sumber             bigint references public.sumber_acuan(id) on delete set null,
  status_validasi       text not null default 'usulan'
                        check (status_validasi in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui'))
);

create table public.komponen (
  id             bigint generated always as identity primary key,
  kode           text not null unique,
  kelompok       text not null,
  nama_komponen  text not null,
  id_induk       bigint references public.komponen(id) on delete set null,
  material       text,
  lokasi         text not null default 'interior' check (lokasi in ('interior','eksterior','keduanya')),
  satuan_ukur    text not null default 'm2',
  dasar_ukur     text not null default 'luas' check (dasar_ukur in ('luas','panjang','jumlah','volume')),
  id_sumber      bigint references public.sumber_acuan(id) on delete set null,
  status_aktif   boolean not null default true
);

create table public.jenis_kerusakan (
  id                      bigint generated always as identity primary key,
  kode                    text not null unique,
  id_komponen             bigint not null references public.komponen(id) on delete cascade,
  nama_jenis              text not null,
  deskripsi               text,
  indikator_visual        text,
  dugaan_penyebab         text,
  metode_pemeriksaan      text,
  dasar_ukur              text not null default 'luas' check (dasar_ukur in ('luas','panjang','jumlah','volume')),
  potensi_struktural      boolean not null default false,
  id_sumber               bigint references public.sumber_acuan(id) on delete set null,
  status_validasi         text not null default 'usulan'
                          check (status_validasi in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui'))
);

create table public.metode (
  kode_metode      text primary key,
  nama_metode      text not null,
  ringkasan        text,
  langkah_kerja    text,
  prasyarat        text,
  material         text,
  peralatan        text,
  kompetensi       text,
  estimasi_waktu   text,
  pembatasan       text,
  id_sumber        bigint references public.sumber_acuan(id) on delete set null,
  status_validasi  text not null default 'usulan'
                   check (status_validasi in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui')),
  catatan_validasi text
);

create table public.matriks_metode (
  id                bigint generated always as identity primary key,
  id_jenis          bigint not null references public.jenis_kerusakan(id) on delete cascade,
  id_tingkat        bigint not null references public.tingkat_kerusakan(id) on delete cascade,
  kode_metode       text   not null references public.metode(kode_metode) on delete cascade,
  prioritas         int    not null default 1,
  kondisi_penerapan text,
  catatan           text,
  status_validasi   text not null default 'usulan'
                    check (status_validasi in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui')),
  unique (id_jenis, id_tingkat, kode_metode)
);

create table public.item_pekerjaan (
  id                bigint generated always as identity primary key,
  kode              text not null unique,
  uraian            text not null,
  satuan            text not null,
  kelompok          text,
  id_sumber         bigint references public.sumber_acuan(id) on delete set null,
  kode_perwal       text,
  kode_se           text,
  kode_ahsp         text,
  dasar_koefisien   text,
  status_koefisien  text not null default 'disetujui'
                    check (status_koefisien in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui'))
);

create table public.metode_item (
  id            bigint generated always as identity primary key,
  kode_metode   text   not null references public.metode(kode_metode) on delete cascade,
  id_item       bigint not null references public.item_pekerjaan(id) on delete cascade,
  urutan        int    not null default 1,
  dasar_volume  text   not null default 'luas' check (dasar_volume in ('luas','panjang','jumlah','volume','manual')),
  rumus_volume  text,
  faktor        numeric(10,4) not null default 1 check (faktor > 0),
  catatan       text,
  unique (kode_metode, id_item)
);

-- ---------------------------------------------------------------------
-- DOMAIN 3 · DATA ACUAN BIAYA & AHSP
-- ---------------------------------------------------------------------
create table public.periode_harga (
  id                      bigint generated always as identity primary key,
  nama_periode            text not null,
  dasar_hukum             text,
  lokasi                  text,
  berlaku_mulai           date not null,
  berlaku_sampai          date,
  tarif_ppn               numeric(5,2) not null default 12,
  dpp_faktor              numeric(8,6) not null default 1 check (dpp_faktor > 0 and dpp_faktor <= 1),
  biaya_umum_keuntungan   numeric(5,2) not null default 10 check (biaya_umum_keuntungan between 0 and 15),
  status                  text not null default 'aktif' check (status in ('draft','aktif','arsip')),
  check (berlaku_sampai is null or berlaku_sampai >= berlaku_mulai)
);

create table public.sumber_daya (
  kode_sd      text primary key,
  nama         text not null,
  jenis        text not null check (jenis in ('tenaga','bahan','alat')),
  satuan       text not null,
  spesifikasi  text,
  id_sumber    bigint references public.sumber_acuan(id) on delete set null
);

create table public.harga_dasar (
  id              bigint generated always as identity primary key,
  id_periode      bigint not null references public.periode_harga(id) on delete cascade,
  kode_sd         text   not null references public.sumber_daya(kode_sd) on delete cascade,
  harga           numeric(16,2) not null check (harga >= 0),
  termasuk_pajak  boolean not null default false,
  sumber          text not null default 'perwal' check (sumber in ('perwal','survei','se','lainnya')),
  halaman_sumber  text,
  keterangan      text,
  unique (id_periode, kode_sd)
);

create table public.ahsp (
  id                            bigint generated always as identity primary key,
  id_item                       bigint not null unique references public.item_pekerjaan(id) on delete cascade,
  kode_ahsp                     text,
  id_sumber                     bigint references public.sumber_acuan(id) on delete set null,
  biaya_umum_keuntungan_persen  numeric(5,2) check (biaya_umum_keuntungan_persen between 0 and 15),
  status_validasi               text not null default 'disetujui'
                                check (status_validasi in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui')),
  catatan                       text
);

create table public.ahsp_koefisien (
  id                    bigint generated always as identity primary key,
  id_ahsp               bigint not null references public.ahsp(id) on delete cascade,
  kode_sd               text   not null references public.sumber_daya(kode_sd),
  koefisien             numeric(14,6) not null check (koefisien > 0),
  kelompok_sumber_daya  text not null check (kelompok_sumber_daya in ('tenaga','bahan','alat')),
  uraian_asli           text,
  unique (id_ahsp, kode_sd)
);

create table public.harga_satuan (
  id              bigint generated always as identity primary key,
  id_periode      bigint not null references public.periode_harga(id) on delete cascade,
  id_item         bigint not null references public.item_pekerjaan(id) on delete cascade,
  harga           numeric(16,2) not null check (harga >= 0),
  satuan          text not null,
  termasuk_pajak  boolean not null default false,
  sumber          text,
  unique (id_periode, id_item)
);
comment on table public.harga_satuan is 'Harga satuan pekerjaan langsung (mis. dari daftar Perwal). Bila ada, dipakai menggantikan perhitungan AHSP.';

create table public.hsbgn (
  id                  bigint generated always as identity primary key,
  id_periode          bigint not null references public.periode_harga(id) on delete cascade,
  id_sumber           bigint references public.sumber_acuan(id) on delete set null,
  klasifikasi_gedung  text not null,
  harga_per_m2        numeric(16,2) not null check (harga_per_m2 > 0),
  termasuk_pajak      boolean not null default true,
  status_validasi     text not null default 'disetujui'
                      check (status_validasi in ('usulan','analogi_usulan','perlu_survei','perlu_revisi','disetujui','tidak_disetujui')),
  unique (id_periode, klasifikasi_gedung)
);

create table public.batas_biaya (
  id                 bigint generated always as identity primary key,
  id_tingkat         bigint not null references public.tingkat_kerusakan(id) on delete cascade,
  id_sumber          bigint references public.sumber_acuan(id) on delete set null,
  persen_maksimum    numeric(6,2) not null check (persen_maksimum > 0),
  dasar_perhitungan  text,
  periode_berlaku    text,
  unique (id_tingkat)
);

create table public.survei_harga (
  id           bigint generated always as identity primary key,
  kode_sd      text not null references public.sumber_daya(kode_sd) on delete cascade,
  id_periode   bigint not null references public.periode_harga(id) on delete cascade,
  versi        int  not null default 1,
  spesifikasi  text,
  tanggal      date not null default current_date,
  lokasi       text,
  id_petugas   uuid references public.pengguna(id) on delete set null,
  alasan_vendor_kurang text,
  status       text not null default 'draft' check (status in ('draft','diterapkan','arsip')),
  catatan      text,
  unique (kode_sd, id_periode, versi)
);

create table public.survei_vendor (
  id                 bigint generated always as identity primary key,
  id_survei          bigint not null references public.survei_harga(id) on delete cascade,
  nama_vendor        text not null,
  kontak             text,
  harga_penawaran    numeric(16,2) not null check (harga_penawaran >= 0),
  satuan             text not null,
  termasuk_ppn       boolean not null default false,
  harga_normalisasi  numeric(16,2) not null check (harga_normalisasi >= 0),
  tanggal            date,
  bukti_path         text
);

-- ---------------------------------------------------------------------
-- DOMAIN 4 · TRANSAKSI INSPEKSI & PENANGANAN
-- ---------------------------------------------------------------------
create table public.inspeksi (
  id              bigint generated always as identity primary key,
  kode            text unique,
  id_gedung       bigint not null references public.gedung(id) on delete restrict,
  id_pembuat      uuid   not null references public.pengguna(id) on delete restrict default auth.uid(),
  id_teknisi      uuid   references public.pengguna(id) on delete set null,
  id_periode      bigint references public.periode_harga(id) on delete set null,
  tanggal         date   not null default current_date,
  jenis_inspeksi  text   not null default 'berkala' check (jenis_inspeksi in ('berkala','insidental','khusus','pasca_bencana')),
  status          text   not null default 'draft' check (status in ('draft','berjalan','selesai','diverifikasi')),
  catatan         text,
  dibuat          timestamptz not null default now()
);
create index on public.inspeksi (id_gedung, tanggal desc);

create table public.hasil_pemeriksaan (
  id                  bigint generated always as identity primary key,
  id_inspeksi         bigint not null references public.inspeksi(id) on delete cascade,
  id_area             bigint not null references public.area_bangunan(id) on delete restrict,
  id_ruang            bigint references public.ruang(id) on delete set null,
  id_komponen         bigint not null references public.komponen(id) on delete restrict,
  status_pemeriksaan  text not null default 'belum_diperiksa'
                      check (status_pemeriksaan in ('belum_diperiksa','tidak_rusak','rusak','tidak_berlaku','tidak_dapat_diperiksa')),
  kesesuaian_rencana  text not null default 'tidak_diketahui' check (kesesuaian_rencana in ('sesuai','tidak_sesuai','tidak_diketahui')),
  alasan              text,
  catatan             text,
  waktu_pemeriksaan   timestamptz not null default now(),
  id_pemeriksa        uuid references public.pengguna(id) on delete set null default auth.uid(),
  check (status_pemeriksaan not in ('tidak_berlaku','tidak_dapat_diperiksa') or coalesce(trim(alasan),'') <> '')
);
create index on public.hasil_pemeriksaan (id_inspeksi);

create table public.temuan (
  id                    bigint generated always as identity primary key,
  kode                  text,
  id_hasil              bigint not null references public.hasil_pemeriksaan(id) on delete cascade,
  id_jenis              bigint not null references public.jenis_kerusakan(id) on delete restrict,
  id_tingkat            bigint not null references public.tingkat_kerusakan(id) on delete restrict,
  persentase_kerusakan  numeric(7,3) check (persentase_kerusakan between 0 and 100),
  keterangan            text,
  dugaan_penyebab       text,
  catatan_teknisi       text,
  indikasi_struktural   boolean not null default false,
  status_cakupan        text not null default 'dalam_cakupan' check (status_cakupan in ('dalam_cakupan','luar_cakupan','kajian_lanjutan')),
  status_validasi       text not null default 'belum' check (status_validasi in ('belum','terverifikasi','perlu_revisi')),
  id_pencatat           uuid references public.pengguna(id) on delete set null default auth.uid(),
  dibuat                timestamptz not null default now()
);
create index on public.temuan (id_hasil);

create table public.pengukuran_temuan (
  id            bigint generated always as identity primary key,
  id_temuan     bigint not null references public.temuan(id) on delete cascade,
  nama_dimensi  text not null check (nama_dimensi in ('luas','panjang','jumlah','volume','tebal','lebar','tinggi')),
  nilai_asli    numeric(14,4) check (nilai_asli >= 0),
  nilai_rusak   numeric(14,4) not null check (nilai_rusak >= 0),
  satuan        text not null,
  metode_ukur   text,
  keterangan    text,
  check (nilai_asli is null or nilai_rusak <= nilai_asli)
);

create table public.foto_temuan (
  id          bigint generated always as identity primary key,
  id_temuan   bigint not null references public.temuan(id) on delete cascade,
  path_file   text not null,
  keterangan  text,
  tanggal     date not null default current_date,
  jenis_foto  text not null default 'kondisi_awal' check (jenis_foto in ('kondisi_awal','detail','lainnya'))
);

create table public.rencana_penanganan (
  id                  bigint generated always as identity primary key,
  id_temuan           bigint not null references public.temuan(id) on delete cascade,
  kode_metode         text references public.metode(kode_metode) on delete set null,
  versi               int not null default 1,
  analisis_kerusakan  text,
  langkah_perbaikan   text,
  estimasi_waktu      text,
  jumlah_teknisi      int check (jumlah_teknisi >= 0),
  kompetensi          text,
  gambar_kerja_path   text,
  masukan_teknisi     text,
  status_validasi     text not null default 'draft' check (status_validasi in ('draft','ditinjau','disetujui','perlu_revisi')),
  id_penyusun         uuid references public.pengguna(id) on delete set null default auth.uid(),
  id_teknisi          uuid references public.pengguna(id) on delete set null,
  id_pengesah         uuid references public.pengguna(id) on delete set null,
  tanggal_pengesahan  timestamptz,
  dibuat              timestamptz not null default now(),
  unique (id_temuan, versi)
);

-- ---------------------------------------------------------------------
-- DOMAIN 5 · AHP
-- ---------------------------------------------------------------------
create table public.ahp_kriteria (
  id                    bigint generated always as identity primary key,
  kode                  text not null unique,
  nama                  text not null,
  definisi_operasional  text,
  indikator             text,
  arah_preferensi       text,
  urutan                int not null,
  aktif                 boolean not null default true,
  terkunci              boolean not null default false
);

create table public.pakar_validasi (
  id                     bigint generated always as identity primary key,
  nama                   text not null,
  jabatan                text,
  kompetensi             text,
  instansi               text,
  pengalaman_relevan     text,
  tanggal_validasi       date,
  dokumen_validasi_path  text
);

create table public.ahp_validasi_kriteria (
  id                       bigint generated always as identity primary key,
  id_kriteria              bigint not null references public.ahp_kriteria(id) on delete cascade,
  id_pakar                 bigint not null references public.pakar_validasi(id) on delete restrict,
  tanggal                  date not null default current_date,
  definisi_snapshot        text,
  indikator_snapshot       text,
  arah_preferensi_snapshot text,
  status                   text not null default 'disetujui' check (status in ('disetujui','perlu_revisi','tidak_disetujui')),
  catatan                  text,
  id_admin                 uuid references public.pengguna(id) on delete set null default auth.uid(),
  waktu                    timestamptz not null default now()
);

create table public.ahp_model (
  id               bigint generated always as identity primary key,
  nama_model       text not null,
  versi            int  not null default 1,
  tujuan           text,
  status           text not null default 'draft' check (status in ('draft','tervalidasi','nonaktif')),
  tanggal_berlaku  date,
  id_pembuat       uuid references public.pengguna(id) on delete set null default auth.uid(),
  dibuat           timestamptz not null default now(),
  unique (nama_model, versi)
);

create table public.ahp_perbandingan_kriteria (
  id              bigint generated always as identity primary key,
  id_model        bigint not null references public.ahp_model(id) on delete cascade,
  id_pakar        bigint not null references public.pakar_validasi(id) on delete restrict,
  kriteria_i      bigint not null references public.ahp_kriteria(id),
  kriteria_j      bigint not null references public.ahp_kriteria(id),
  nilai_pembilang int not null check (nilai_pembilang between 1 and 9),
  nilai_penyebut  int not null check (nilai_penyebut between 1 and 9),
  check (kriteria_i <> kriteria_j),
  check (nilai_pembilang = 1 or nilai_penyebut = 1),
  unique (id_model, id_pakar, kriteria_i, kriteria_j)
);

create table public.ahp_bobot_kriteria (
  id_model     bigint not null references public.ahp_model(id) on delete cascade,
  id_kriteria  bigint not null references public.ahp_kriteria(id),
  bobot        numeric(12,8) not null check (bobot between 0 and 1),
  primary key (id_model, id_kriteria)
);

create table public.ahp_sesi (
  id           bigint generated always as identity primary key,
  id_inspeksi  bigint not null references public.inspeksi(id) on delete cascade,
  id_model     bigint not null references public.ahp_model(id) on delete restrict,
  id_pengguna  uuid references public.pengguna(id) on delete set null default auth.uid(),
  versi_sesi   int not null default 1,
  tanggal      date not null default current_date,
  status       text not null default 'draft' check (status in ('draft','dihitung','final')),
  catatan      text,
  unique (id_inspeksi, versi_sesi)
);

create table public.ahp_uji_konsistensi (
  id            bigint generated always as identity primary key,
  id_model      bigint references public.ahp_model(id) on delete cascade,
  id_sesi       bigint references public.ahp_sesi(id) on delete cascade,
  id_kriteria   bigint references public.ahp_kriteria(id),
  id_pakar      bigint references public.pakar_validasi(id) on delete cascade,
  jenis_matriks text not null check (jenis_matriks in ('kriteria','alternatif')),
  n             int not null,
  lambda_maks   numeric(14,8),
  ci            numeric(14,8),
  ri            numeric(6,3),
  cr            numeric(14,8),
  status        text not null check (status in ('konsisten','tidak_konsisten','tidak_perlu')),
  dihitung      timestamptz not null default now(),
  check ((id_model is not null) <> (id_sesi is not null)),
  check (jenis_matriks <> 'alternatif' or id_kriteria is not null)
);

create table public.ahp_sesi_alternatif (
  id_sesi                bigint not null references public.ahp_sesi(id) on delete cascade,
  id_temuan              bigint not null references public.temuan(id) on delete cascade,
  urutan_alternatif      int not null,
  status_ikut_penilaian  boolean not null default true,
  alasan_dikecualikan    text,
  primary key (id_sesi, id_temuan)
);

create table public.ahp_perbandingan_temuan (
  id              bigint generated always as identity primary key,
  id_sesi         bigint not null references public.ahp_sesi(id) on delete cascade,
  id_pakar        bigint not null references public.pakar_validasi(id) on delete restrict,
  id_kriteria     bigint not null references public.ahp_kriteria(id),
  temuan_i        bigint not null references public.temuan(id) on delete cascade,
  temuan_j        bigint not null references public.temuan(id) on delete cascade,
  nilai_pembilang int not null check (nilai_pembilang between 1 and 9),
  nilai_penyebut  int not null check (nilai_penyebut between 1 and 9),
  check (temuan_i <> temuan_j),
  check (nilai_pembilang = 1 or nilai_penyebut = 1),
  unique (id_sesi, id_pakar, id_kriteria, temuan_i, temuan_j)
);

create table public.ahp_bobot_temuan (
  id_sesi      bigint not null references public.ahp_sesi(id) on delete cascade,
  id_kriteria  bigint not null references public.ahp_kriteria(id),
  id_temuan    bigint not null references public.temuan(id) on delete cascade,
  bobot_lokal  numeric(12,8) not null,
  primary key (id_sesi, id_kriteria, id_temuan)
);

create table public.ahp_sintesis (
  id_sesi      bigint not null references public.ahp_sesi(id) on delete cascade,
  id_temuan    bigint not null references public.temuan(id) on delete cascade,
  skor_global  numeric(12,8) not null,
  peringkat    int not null,
  primary key (id_sesi, id_temuan)
);

-- ---------------------------------------------------------------------
-- DOMAIN 6 · QTO & RAB
-- ---------------------------------------------------------------------
create table public.qto_item (
  id               bigint generated always as identity primary key,
  id_rencana       bigint not null references public.rencana_penanganan(id) on delete cascade,
  id_item          bigint not null references public.item_pekerjaan(id) on delete restrict,
  id_metode_item   bigint references public.metode_item(id) on delete set null,
  id_pengukuran    bigint references public.pengukuran_temuan(id) on delete set null,
  sumber_volume    text not null default 'pengukuran' check (sumber_volume in ('pengukuran','manual')),
  dimensi_dasar    numeric(14,4) not null check (dimensi_dasar >= 0),
  faktor           numeric(10,4) not null default 1 check (faktor > 0),
  volume           numeric(16,4) generated always as (dimensi_dasar * faktor) stored,
  satuan           text not null,
  formula_volume   text,
  keterangan       text,
  status_validasi  text not null default 'draft' check (status_validasi in ('draft','tervalidasi','perlu_revisi')),
  dibuat           timestamptz not null default now(),
  check (sumber_volume <> 'manual' or coalesce(trim(keterangan),'') <> '')
);

create table public.rab (
  id                    bigint generated always as identity primary key,
  nomor_rab             text,
  id_inspeksi           bigint not null references public.inspeksi(id) on delete restrict,
  id_sesi               bigint references public.ahp_sesi(id) on delete set null,
  id_periode            bigint not null references public.periode_harga(id) on delete restrict,
  versi                 int not null default 1,
  status                text not null default 'draft' check (status in ('draft','perlu_validasi','final')),
  subtotal              numeric(18,2) not null default 0,
  bu_persen_snapshot    numeric(5,2),
  tarif_pajak_snapshot  numeric(5,2),
  dpp_faktor_snapshot   numeric(8,6),
  nilai_pajak           numeric(18,2) not null default 0,
  total_rab             numeric(18,2) not null default 0,
  hsbgn_snapshot        numeric(16,2),
  luas_snapshot         numeric(14,2),
  rasio_biaya           numeric(10,4),
  item_belum_lengkap    int not null default 0,
  catatan_revisi        text,
  revisi_dari_id        bigint references public.rab(id) on delete set null,
  id_pembuat            uuid references public.pengguna(id) on delete set null default auth.uid(),
  id_pengesah           uuid references public.pengguna(id) on delete set null,
  tanggal_final         timestamptz,
  dibuat                timestamptz not null default now(),
  unique (id_inspeksi, versi)
);

create table public.rab_item (
  id                     bigint generated always as identity primary key,
  id_rab                 bigint not null references public.rab(id) on delete cascade,
  id_qto_item            bigint references public.qto_item(id) on delete set null,
  id_item                bigint references public.item_pekerjaan(id) on delete set null,
  id_temuan              bigint references public.temuan(id) on delete set null,
  urutan                 int not null default 1,
  kelompok_snapshot      text,
  uraian_snapshot        text not null,
  satuan_snapshot        text not null,
  volume_snapshot        numeric(16,4) not null,
  harga_satuan_snapshot  numeric(16,2),
  sumber_harga_snapshot  text,
  rincian_ahsp           jsonb,
  lengkap                boolean not null default false,
  jumlah_biaya           numeric(18,2)
);

-- =====================================================================
-- FUNGSI BANTU
-- =====================================================================
create or replace function public.is_aktif() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pengguna where id = auth.uid() and aktif);
$$;

create or replace function public.peran_saya() returns text
language sql stable security definer set search_path = public as $$
  select peran from public.pengguna where id = auth.uid() and aktif;
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.peran_saya() = 'admin', false);
$$;

-- penugasan aktif pengguna saat ini pada gedung tertentu
create or replace function public.akses_gedung(p_gedung bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.penugasan_pengguna pp
    join public.pengguna u on u.id = pp.id_pengguna and u.aktif
    where pp.id_pengguna = auth.uid()
      and pp.id_gedung = p_gedung
      and pp.status = 'aktif'
      and current_date >= pp.tanggal_mulai
      and (pp.tanggal_selesai is null or current_date <= pp.tanggal_selesai)
  );
$$;

-- akses baca/tulis inspeksi: Admin; User dgn penugasan aktif; Teknisi yang ditugaskan pada inspeksi tsb & gedungnya
create or replace function public.akses_inspeksi(p_inspeksi bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case public.peran_saya()
      when 'admin'   then true
      when 'user'    then public.akses_gedung(i.id_gedung)
      when 'teknisi' then i.id_teknisi = auth.uid() and public.akses_gedung(i.id_gedung)
      else false end
    from public.inspeksi i where i.id = p_inspeksi), false);
$$;

-- tulis data perencanaan (AHP sesi, rencana, QTO, RAB): Admin atau User berpenugasan
create or replace function public.kelola_inspeksi(p_inspeksi bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case public.peran_saya()
      when 'admin' then true
      when 'user'  then public.akses_gedung(i.id_gedung)
      else false end
    from public.inspeksi i where i.id = p_inspeksi), false);
$$;

create or replace function public.inspeksi_dari_hasil(p_hasil bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select id_inspeksi from public.hasil_pemeriksaan where id = p_hasil;
$$;

create or replace function public.inspeksi_dari_temuan(p_temuan bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select h.id_inspeksi from public.temuan t join public.hasil_pemeriksaan h on h.id = t.id_hasil where t.id = p_temuan;
$$;

create or replace function public.inspeksi_dari_rencana(p_rencana bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select public.inspeksi_dari_temuan(id_temuan) from public.rencana_penanganan where id = p_rencana;
$$;

create or replace function public.inspeksi_dari_sesi(p_sesi bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select id_inspeksi from public.ahp_sesi where id = p_sesi;
$$;

create or replace function public.inspeksi_dari_rab(p_rab bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select id_inspeksi from public.rab where id = p_rab;
$$;

-- =====================================================================
-- TRIGGER: pengguna baru, proteksi peran, kode otomatis, aturan bisnis
-- =====================================================================
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_admin_ada boolean;
begin
  select exists(select 1 from public.pengguna where peran = 'admin') into v_admin_ada;
  insert into public.pengguna (id, email, nama, peran, aktif, boleh_sahkan_rab)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'nama', split_part(new.email,'@',1)),
          case when v_admin_ada then 'user' else 'admin' end,
          not v_admin_ada,
          not v_admin_ada)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Pengguna non-admin hanya boleh mengubah nama/jabatan/telepon dirinya.
create or replace function public.guard_pengguna() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if new.peran is distinct from old.peran or new.aktif is distinct from old.aktif
       or new.boleh_sahkan_rab is distinct from old.boleh_sahkan_rab or new.email is distinct from old.email then
      raise exception 'Hanya Admin yang dapat mengubah peran, status aktif, atau kewenangan pengesahan RAB.';
    end if;
  end if;
  if old.peran = 'admin' and (new.peran <> 'admin' or not new.aktif) and
     (select count(*) from public.pengguna where peran = 'admin' and aktif and id <> old.id) = 0 then
    raise exception 'Minimal harus ada satu Admin aktif.';
  end if;
  return new;
end $$;
create trigger trg_guard_pengguna before update on public.pengguna
  for each row execute function public.guard_pengguna();

create or replace function public.kode_inspeksi() returns trigger
language plpgsql as $$
begin
  if new.kode is null then
    new.kode := 'INS-' || to_char(new.tanggal,'YYYYMMDD') || '-' || lpad(new.id::text, 4, '0');
  end if;
  return new;
end $$;
create trigger trg_kode_inspeksi before insert on public.inspeksi
  for each row execute function public.kode_inspeksi();

-- Temuan hanya boleh dibuat untuk hasil pemeriksaan berstatus "rusak" dan tingkat ≠ tidak rusak.
create or replace function public.validasi_temuan() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_status text; v_tk text;
begin
  select status_pemeriksaan into v_status from public.hasil_pemeriksaan where id = new.id_hasil;
  if v_status <> 'rusak' then
    raise exception 'Temuan hanya dapat dicatat pada hasil pemeriksaan berstatus "rusak" (status saat ini: %).', v_status;
  end if;
  select kode into v_tk from public.tingkat_kerusakan where id = new.id_tingkat;
  if v_tk = 'TR' then
    raise exception 'Tingkat "Tidak rusak" tidak dapat dipakai pada temuan kerusakan.';
  end if;
  if new.indikasi_struktural and new.status_cakupan = 'dalam_cakupan' then
    new.status_cakupan := 'kajian_lanjutan';
  end if;
  if tg_op = 'INSERT' and new.kode is null then
    new.kode := 'T-' || lpad(new.id::text, 4, '0');
  end if;
  return new;
end $$;
create trigger trg_validasi_temuan before insert or update on public.temuan
  for each row execute function public.validasi_temuan();

-- Status hasil pemeriksaan tidak boleh diubah dari "rusak" jika masih memiliki temuan.
create or replace function public.validasi_hasil() returns trigger
language plpgsql as $$
begin
  if old.status_pemeriksaan = 'rusak' and new.status_pemeriksaan <> 'rusak'
     and exists (select 1 from public.temuan where id_hasil = old.id) then
    raise exception 'Hapus temuan terlebih dahulu sebelum mengubah status dari "rusak".';
  end if;
  return new;
end $$;
create trigger trg_validasi_hasil before update on public.hasil_pemeriksaan
  for each row execute function public.validasi_hasil();

-- Persentase kerusakan fisik (Pers. 4.1) dari pengukuran dengan dasar ukur sama (luas diutamakan).
create or replace function public.hitung_persentase_temuan(p_temuan bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v numeric;
begin
  select round(100 * sum(nilai_rusak) / nullif(sum(nilai_asli),0), 3) into v
  from public.pengukuran_temuan
  where id_temuan = p_temuan and nilai_asli is not null and nilai_asli > 0
    and nama_dimensi = coalesce(
      (select nama_dimensi from public.pengukuran_temuan where id_temuan = p_temuan and nilai_asli > 0 and nama_dimensi = 'luas' limit 1),
      (select nama_dimensi from public.pengukuran_temuan where id_temuan = p_temuan and nilai_asli > 0 order by id limit 1));
  update public.temuan set persentase_kerusakan = v where id = p_temuan and persentase_kerusakan is distinct from v;
end $$;

create or replace function public.trg_pengukuran_persen() returns trigger
language plpgsql as $$
begin
  perform public.hitung_persentase_temuan(coalesce(new.id_temuan, old.id_temuan));
  return null;
end $$;
create trigger trg_pengukuran_persen after insert or update or delete on public.pengukuran_temuan
  for each row execute function public.trg_pengukuran_persen();

-- Teknisi hanya boleh mengisi masukan teknis pada rencana penanganan.
create or replace function public.guard_rencana() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.peran_saya() = 'teknisi' then
    if tg_op <> 'UPDATE' then raise exception 'Teknisi hanya dapat memberi masukan pada rencana penanganan.'; end if;
    if (to_jsonb(new) - 'masukan_teknisi') is distinct from (to_jsonb(old) - 'masukan_teknisi') then
      raise exception 'Teknisi hanya dapat mengubah kolom masukan teknis.';
    end if;
  end if;
  if tg_op = 'UPDATE' and new.status_validasi = 'disetujui' and old.status_validasi <> 'disetujui' then
    if not (public.is_admin() or exists (select 1 from public.pengguna where id = auth.uid() and boleh_sahkan_rab)) then
      raise exception 'Pengesahan rencana penanganan hanya oleh User yang ditunjuk pengelola.';
    end if;
    new.id_pengesah := auth.uid();
    new.tanggal_pengesahan := now();
  end if;
  return new;
end $$;
create trigger trg_guard_rencana before insert or update on public.rencana_penanganan
  for each row execute function public.guard_rencana();

-- Teknisi tidak mengubah status cakupan menjadi dalam cakupan untuk temuan berindikasi struktural, dsb. (ditangani validasi_temuan)

-- Kunci kriteria AHP setelah dipakai penilaian (proposal: instrumen terkunci setelah penilaian dimulai)
create or replace function public.kunci_kriteria() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.ahp_kriteria set terkunci = true where id in (new.kriteria_i, new.kriteria_j) and not terkunci;
  return new;
end $$;
create trigger trg_kunci_kriteria after insert on public.ahp_perbandingan_kriteria
  for each row execute function public.kunci_kriteria();

create or replace function public.guard_kriteria() returns trigger
language plpgsql as $$
begin
  if old.terkunci and (new.definisi_operasional is distinct from old.definisi_operasional
      or new.arah_preferensi is distinct from old.arah_preferensi or new.indikator is distinct from old.indikator
      or new.nama is distinct from old.nama) then
    raise exception 'Kriteria % terkunci karena penilaian AHP telah dimulai. Buat versi model baru untuk perubahan definisi.', old.kode;
  end if;
  return new;
end $$;
create trigger trg_guard_kriteria before update on public.ahp_kriteria
  for each row execute function public.guard_kriteria();

-- Model AHP tervalidasi tidak dapat diubah penilaiannya
create or replace function public.guard_perbandingan_kriteria() returns trigger
language plpgsql as $$
declare v_status text;
begin
  select status into v_status from public.ahp_model where id = coalesce(new.id_model, old.id_model);
  if v_status = 'tervalidasi' then
    raise exception 'Model AHP sudah tervalidasi; buat versi baru untuk mengubah penilaian.';
  end if;
  return coalesce(new, old);
end $$;
create trigger trg_guard_pk before insert or update or delete on public.ahp_perbandingan_kriteria
  for each row execute function public.guard_perbandingan_kriteria();

-- Sesi AHP hanya memakai model tervalidasi; inspeksi minimal memiliki 1 temuan dalam cakupan
create or replace function public.validasi_sesi() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_status text; v_n int;
begin
  select status into v_status from public.ahp_model where id = new.id_model;
  if v_status <> 'tervalidasi' then
    raise exception 'Sesi AHP hanya dapat memakai model yang berstatus tervalidasi.';
  end if;
  if tg_op = 'INSERT' then
    select count(*) into v_n from public.temuan t join public.hasil_pemeriksaan h on h.id = t.id_hasil
      where h.id_inspeksi = new.id_inspeksi;
    if v_n = 0 then
      raise exception 'Inspeksi tidak memiliki temuan; sesi AHP tidak dibuat.';
    end if;
  end if;
  return new;
end $$;
create trigger trg_validasi_sesi before insert or update of id_model on public.ahp_sesi
  for each row execute function public.validasi_sesi();

create or replace function public.guard_sesi_final() returns trigger
language plpgsql as $$
declare v_status text;
begin
  select status into v_status from public.ahp_sesi where id = coalesce(new.id_sesi, old.id_sesi);
  if v_status = 'final' then
    raise exception 'Sesi AHP telah final; buat sesi versi baru untuk perubahan.';
  end if;
  return coalesce(new, old);
end $$;
create trigger trg_guard_pt before insert or update or delete on public.ahp_perbandingan_temuan
  for each row execute function public.guard_sesi_final();
create trigger trg_guard_alt before insert or update or delete on public.ahp_sesi_alternatif
  for each row execute function public.guard_sesi_final();

-- RAB final immutable (snapshot); finalisasi hanya oleh User berwenang & tanpa item belum lengkap
create or replace function public.guard_rab() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'final' then raise exception 'RAB final tidak dapat dihapus.'; end if;
    return old;
  end if;
  if old.status = 'final' then
    raise exception 'RAB % versi % sudah final dan tersimpan sebagai snapshot. Buat revisi (versi baru).', old.nomor_rab, old.versi;
  end if;
  if new.status = 'final' then
    if not (public.is_admin() or exists (select 1 from public.pengguna where id = auth.uid() and aktif and boleh_sahkan_rab)) then
      raise exception 'Pengesahan RAB hanya oleh User yang diberi kewenangan oleh pengelola.';
    end if;
    if new.item_belum_lengkap > 0 or exists (select 1 from public.rab_item where id_rab = new.id and not lengkap) then
      raise exception 'RAB tidak dapat difinalkan: masih ada item dengan volume atau harga belum lengkap.';
    end if;
    if not exists (select 1 from public.rab_item where id_rab = new.id) then
      raise exception 'RAB tanpa item tidak dapat difinalkan.';
    end if;
    new.id_pengesah := auth.uid();
    new.tanggal_final := now();
  end if;
  return new;
end $$;
create trigger trg_guard_rab before update or delete on public.rab
  for each row execute function public.guard_rab();

create or replace function public.guard_rab_item() returns trigger
language plpgsql as $$
declare v_status text;
begin
  select status into v_status from public.rab where id = coalesce(new.id_rab, old.id_rab);
  if v_status = 'final' then
    raise exception 'Rincian RAB final tidak dapat diubah.';
  end if;
  return coalesce(new, old);
end $$;
create trigger trg_guard_rab_item before insert or update or delete on public.rab_item
  for each row execute function public.guard_rab_item();

create or replace function public.nomor_rab() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_kode text;
begin
  if new.nomor_rab is null then
    select kode into v_kode from public.inspeksi where id = new.id_inspeksi;
    new.nomor_rab := 'RAB/' || coalesce(v_kode, new.id_inspeksi::text) || '/V' || new.versi;
  end if;
  return new;
end $$;
create trigger trg_nomor_rab before insert on public.rab
  for each row execute function public.nomor_rab();

-- =====================================================================
-- AUDIT LOG (nilai sebelum & sesudah setiap perubahan data penting)
-- =====================================================================
create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  v_id := coalesce(
    (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'id',
    (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'kode_metode',
    (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'kode_sd');
  insert into public.audit_log (id_pengguna, nama_entitas, id_objek, jenis_aksi, nilai_sebelum, nilai_sesudah)
  values (auth.uid(), tg_table_name, v_id, lower(tg_op),
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'pengguna','gedung','area_bangunan','ruang','penugasan_pengguna',
    'sumber_acuan','tingkat_kerusakan','komponen','jenis_kerusakan','metode','matriks_metode',
    'item_pekerjaan','metode_item','periode_harga','harga_dasar','ahsp','ahsp_koefisien','harga_satuan',
    'hsbgn','batas_biaya','survei_harga',
    'inspeksi','hasil_pemeriksaan','temuan','pengukuran_temuan','foto_temuan','rencana_penanganan',
    'ahp_kriteria','ahp_model','pakar_validasi','ahp_perbandingan_kriteria','ahp_validasi_kriteria','ahp_sesi',
    'qto_item','rab']
  loop
    execute format('create trigger trg_audit_%1$s after insert or update or delete on public.%1$I
                    for each row execute function public.audit_trigger()', t);
  end loop;
end $$;

-- =====================================================================
-- VIEW (informasi turunan, Tabel 4.14) — security_invoker agar RLS berlaku
-- =====================================================================
create or replace view public.v_hasil_pemeriksaan with (security_invoker = on) as
select h.*, i.kode as kode_inspeksi, i.id_gedung, i.tanggal as tanggal_inspeksi,
       a.kode_area, a.nama_area, a.kategori_objek, r.kode_ruang, r.nama_ruang,
       k.kode as kode_komponen, k.nama_komponen, k.kelompok as kelompok_komponen
from public.hasil_pemeriksaan h
join public.inspeksi i on i.id = h.id_inspeksi
join public.area_bangunan a on a.id = h.id_area
left join public.ruang r on r.id = h.id_ruang
join public.komponen k on k.id = h.id_komponen;

create or replace view public.v_temuan with (security_invoker = on) as
select t.*, h.id_inspeksi, i.kode as kode_inspeksi, i.id_gedung, g.nama_gedung, g.kode_gedung, i.tanggal as tanggal_inspeksi,
       h.id_area, a.nama_area, a.kode_area, h.id_ruang, r.nama_ruang, h.id_komponen, k.nama_komponen, k.kelompok as kelompok_komponen,
       j.kode as kode_jenis, j.nama_jenis, tk.kode as kode_tingkat, tk.nama as nama_tingkat, tk.urutan as urutan_tingkat,
       (select count(*) from public.foto_temuan f where f.id_temuan = t.id) as jumlah_foto
from public.temuan t
join public.hasil_pemeriksaan h on h.id = t.id_hasil
join public.inspeksi i on i.id = h.id_inspeksi
join public.gedung g on g.id = i.id_gedung
join public.area_bangunan a on a.id = h.id_area
left join public.ruang r on r.id = h.id_ruang
join public.komponen k on k.id = h.id_komponen
join public.jenis_kerusakan j on j.id = t.id_jenis
join public.tingkat_kerusakan tk on tk.id = t.id_tingkat;

create or replace view public.v_prioritas_temuan with (security_invoker = on) as
select s.id_sesi, se.id_inspeksi, se.id_model, se.versi_sesi, se.status as status_sesi,
       s.id_temuan, vt.kode, vt.nama_jenis, vt.nama_komponen, vt.nama_tingkat, vt.persentase_kerusakan,
       s.skor_global, s.peringkat
from public.ahp_sintesis s
join public.ahp_sesi se on se.id = s.id_sesi
join public.v_temuan vt on vt.id = s.id_temuan;

-- harga efektif per item per periode = Σ(koef × harga dasar) × (1 + BU%)
create or replace view public.v_harga_efektif with (security_invoker = on) as
select p.id as id_periode, it.id as id_item, it.kode, it.uraian, it.satuan,
       a.id as id_ahsp,
       coalesce(a.biaya_umum_keuntungan_persen, p.biaya_umum_keuntungan) as bu_persen,
       count(k.id) as jumlah_koefisien,
       count(hd.id) as jumlah_harga,
       sum(k.koefisien * hd.harga) filter (where k.kelompok_sumber_daya = 'tenaga') as biaya_tenaga,
       sum(k.koefisien * hd.harga) filter (where k.kelompok_sumber_daya = 'bahan')  as biaya_bahan,
       sum(k.koefisien * hd.harga) filter (where k.kelompok_sumber_daya = 'alat')   as biaya_alat,
       case when hs.id is not null then hs.harga
            when count(k.id) > 0 and count(k.id) = count(hd.id)
              then round(sum(k.koefisien * hd.harga) * (1 + coalesce(a.biaya_umum_keuntungan_persen, p.biaya_umum_keuntungan)/100), 2)
       end as harga_satuan_pekerjaan,
       case when hs.id is not null then 'harga_satuan' when a.id is not null then 'ahsp' else 'tidak_ada' end as sumber_harga,
       (hs.id is not null) or (count(k.id) > 0 and count(k.id) = count(hd.id)) as lengkap
from public.periode_harga p
cross join public.item_pekerjaan it
left join public.harga_satuan hs on hs.id_periode = p.id and hs.id_item = it.id
left join public.ahsp a on a.id_item = it.id
left join public.ahsp_koefisien k on k.id_ahsp = a.id
left join public.harga_dasar hd on hd.id_periode = p.id and hd.kode_sd = k.kode_sd
group by p.id, it.id, a.id, hs.id;

create or replace view public.v_qto_item with (security_invoker = on) as
select q.*, rp.id_temuan, rp.kode_metode, it.kode as kode_item, it.uraian, public.inspeksi_dari_temuan(rp.id_temuan) as id_inspeksi
from public.qto_item q
join public.rencana_penanganan rp on rp.id = q.id_rencana
join public.item_pekerjaan it on it.id = q.id_item;

create or replace view public.v_rekap_rab_riwayat with (security_invoker = on) as
select r.*, i.kode as kode_inspeksi, i.tanggal as tanggal_inspeksi, i.id_gedung, g.nama_gedung, g.kode_gedung,
       p.nama_periode, (select count(*) from public.rab_item ri where ri.id_rab = r.id) as jumlah_item
from public.rab r
join public.inspeksi i on i.id = r.id_inspeksi
join public.gedung g on g.id = i.id_gedung
join public.periode_harga p on p.id = r.id_periode;
