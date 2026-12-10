# PRISMA

**Platform Rekam Inspeksi dan Manajemen Aset** — Sistem Informasi Manajemen Bangunan untuk inspeksi kerusakan non-struktural, penentuan prioritas penanganan dengan AHP, dan penyusunan RAB perbaikan berbasis AHSP & harga satuan dasar daerah.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Storage, RLS) · Vercel.

## Fitur

| Modul | Ringkasan |
|---|---|
| Inventaris gedung | Gedung → area → ruang, luas, HSBGN, penugasan pengguna per gedung. |
| Inspeksi | Penugasan teknisi, hasil pemeriksaan per komponen (Permen PU 16/2010), temuan, pengukuran, foto, masukan teknisi, cetak laporan. |
| Klasifikasi | Saran tingkat kerusakan otomatis dari persentase kerusakan; batas biaya Permen PU 24/2008 (ringan 35%, sedang 45%, berat 65% HSBGN). |
| Prioritas (AHP) | Model kriteria berversi, perbandingan berpasangan skala Saaty, CR ≤ 0,10, agregasi multi-pakar (rata-rata geometrik), sintesis skor global per temuan. |
| Rencana & RAB | Matriks jenis kerusakan → metode → item pekerjaan, QTO (Q = D × f), HSP = Σ(koef × HSD) × (1 + BU), PPN 12% × DPP 11/12, rasio biaya terhadap HSBGN × luas, versi RAB final yang tidak dapat diubah, ekspor CSV & cetak. |
| Data acuan | Komponen, tingkat, metode, AHSP (SE 47/SE/Dk/2026), harga Perwal Kota Semarang TA 2026, survei harga (≥ 3 vendor, median). |
| Administrasi | Pengguna & peran, audit log, laporan. |

### Hak akses (sesuai proposal)

| Peran | Akses |
|---|---|
| **Admin** | Data master & acuan, akun pengguna, penugasan, model AHP, audit, seluruh data (tidak membuat inspeksi baru). |
| **User (pengelola)** | Hanya gedung yang ditugaskan; mengelola inspeksi, prioritas & RAB gedung tersebut; mengesahkan RAB hanya jika diberi izin `boleh_sahkan_rab`. |
| **Teknisi** | Hanya inspeksi yang ditugaskan kepadanya: hasil pemeriksaan, temuan, pengukuran, foto, masukan teknisi. |

Semua aturan ditegakkan di basis data (Row Level Security + trigger), bukan hanya di antarmuka. Pengguna pertama yang mendaftar otomatis menjadi **admin aktif**; pendaftar berikutnya langsung aktif sebagai **user** tanpa verifikasi, dan melihat data gedung setelah ditugaskan admin.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # isi URL & publishable key Supabase
npm run dev
```

Perintah lain: `npm test` (uji AHP/RAB + uji SQL/RLS di PGlite), `npm run lint`, `npm run build`, `npm run seed:generate` (membangkitkan ulang file seed dari `scripts/generate_seed.py`).

## Menyiapkan Supabase

1. **Migrasi** — jalankan berurutan di *SQL Editor* Supabase:
   `supabase/migrations/0001_schema.sql` → `0002_rls.sql` → `0003_seed_acuan_teknis.sql` → `0004_seed_harga_perwal.sql` → `0005_seed_ahsp_kriteria.sql` → `0006_daftar_langsung_aktif.sql` → `0007_kategori_objek_area.sql` → `0008_perbaiki_buat_inspeksi.sql` → `0009_inspeksi_hanya_operator.sql` → `0010_hapus_pengguna.sql` → `0011_daftar_pilih_peran.sql` → `0012_teknisi_baca_semua.sql`.
   Atau dengan connection string database:
   ```bash
   SUPABASE_DB_URL="postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres" npm run db:push
   ```
2. **Auth → Sign In / Providers → Email**: matikan *Confirm email* agar pendaftar bisa langsung masuk.
3. **Auth → URL Configuration**
   - Site URL: domain produksi (mis. `https://prismaasset.vercel.app`).
   - Redirect URLs: `http://localhost:3000/auth/confirm`, `https://<domain-vercel>/auth/confirm`.
4. Daftar akun pertama melalui `/daftar` — akun ini menjadi admin.

## Deploy ke Vercel

Impor repositori ini di Vercel lalu isi *Environment Variables*:

| Variabel | Nilai |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key Supabase |
| `NEXT_PUBLIC_SITE_URL` | domain Vercel, mis. `https://prismaasset.vercel.app` |

## Data acuan pelengkap

Bagian yang tidak dijelaskan proposal/regulasi (batas persentase tingkat kerusakan, metode perbaikan, beberapa AHSP analogi, padanan harga) dilengkapi dan **ditandai `usulan`** di basis data agar divalidasi pakar. Rinciannya: [docs/CATATAN-ACUAN.md](docs/CATATAN-ACUAN.md). Tiga item AHSP menunggu harga hasil survei dan tampil sebagai *belum lengkap* di RAB — tidak ada harga fiktif.

## Struktur

```
src/app/            halaman (landing, auth, /app/*, /cetak/*, /api/ekspor/*)
src/components/     UI, form, shell, pairwise AHP, tabel RAB, grafik
src/lib/            supabase client, auth, AHP, RAB, harga, format
supabase/migrations skema, RLS, seed
scripts/            generator seed, uji, db-push
```
