// Validasi migrasi SQL secara lokal memakai PGlite (Postgres WASM) dengan stub skema auth & storage Supabase.
// Jalankan: node scripts/test/validate-sql.mjs
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("supabase/migrations");
const db = new PGlite();
process.on("unhandledRejection", (e) => { console.error("✗", e.message, "\n  query:", e.query?.slice(0, 200)); process.exit(1); });
const stub = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name,'/') $$;
grant usage on schema public, auth, storage to authenticated, anon;
`;
await db.exec(stub);
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  let sql = fs.readFileSync(path.join(dir, f), "utf8").replace(/create extension[^;]*;/gi, "");
  const t = Date.now();
  try { await db.exec(sql); } catch (e) { console.error(`✗ ${f}: ${e.message}`); process.exit(1); }
  console.log(`✓ ${f} (${Date.now() - t} ms)`);
}
await db.exec(`grant all on all tables in schema public to authenticated; grant all on all sequences in schema public to authenticated;
  grant select on all tables in schema storage to authenticated;`);

const q = async (s, p) => (await db.query(s, p)).rows;
const ok = (c, m) => { if (!c) { console.error("✗", m); process.exit(1); } console.log("✓", m); };

const c = await q(`select (select count(*) from komponen) k,(select count(*) from jenis_kerusakan) j,(select count(*) from metode) m,
  (select count(*) from matriks_metode) mm,(select count(*) from ahsp) a,(select count(*) from harga_dasar) hd`);
console.log(c[0]);
const he = await q(`select kode, harga_satuan_pekerjaan, lengkap from v_harga_efektif order by kode`);
console.table(he.map((r) => ({ kode: r.kode, hsp: r.harga_satuan_pekerjaan, lengkap: r.lengkap })));
const mi = await q(`select count(*) n from metode m where not exists(select 1 from metode_item x where x.kode_metode=m.kode_metode) and kode_metode<>'M-KAJ-01'`);
ok(Number(mi[0].n) === 0, "semua metode (kecuali kajian) memiliki item pekerjaan");

// --- skenario hak akses ---
const A = "00000000-0000-0000-0000-00000000000a", U = "00000000-0000-0000-0000-00000000000b", T = "00000000-0000-0000-0000-00000000000c", X = "00000000-0000-0000-0000-00000000000d";
for (const [id, e] of [[A, "admin@x.id"], [U, "user@x.id"], [T, "tek@x.id"], [X, "lain@x.id"]]) await db.query(`insert into auth.users(id,email) values ($1,$2)`, [id, e]);
const peran = await q(`select email, peran, aktif from pengguna order by email`);
console.table(peran);
ok(peran.find((r) => r.email === "admin@x.id").peran === "admin", "pengguna pertama menjadi admin aktif");
const as = async (uid, s) => { await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}',false);`); try { return await db.query(s); } finally { await db.exec(`reset role;`); } };
const asx = async (uid, s, m) => { try { await as(uid, s); console.error("✗ seharusnya ditolak:", m); process.exit(1); } catch (e) { console.log("✓", m, "→", e.message.slice(0, 90)); } };

ok(peran.filter((r) => r.email !== "admin@x.id").every((r) => r.peran === "user" && r.aktif), "pendaftar berikutnya langsung aktif sebagai user");

await as(A, `update pengguna set aktif=true, peran='user', boleh_sahkan_rab=true where id='${U}'`);
await as(A, `update pengguna set aktif=true, peran='teknisi' where id='${T}'`);
await asx(U, `update pengguna set peran='admin' where id='${U}'`, "User tidak dapat menaikkan perannya");
await as(A, `insert into gedung(kode_gedung,nama_gedung,luas_lantai_m2,jenis_hunian,jumlah_lantai) values ('G1','Rusunawa A',2400,'rusunawa',5),('G2','Rusunawa B',1800,'rusunawa',4)`);
await as(A, `insert into area_bangunan(id_gedung,kode_area,nama_area,jenis_area) values (1,'L1','Lantai 1','lantai')`);
await as(A, `insert into penugasan_pengguna(id_pengguna,id_gedung) values ('${U}',1),('${T}',1)`);
ok((await as(U, `select * from gedung`)).rows.length === 1, "User hanya melihat gedung yang ditugaskan");
ok((await as(X, `select * from gedung`)).rows.length === 0, "User baru tanpa penugasan tidak melihat gedung");
await as(A, `update pengguna set aktif=false where id='${X}'`);
ok((await as(X, `select * from komponen`)).rows.length === 0, "Akun nonaktif tidak melihat data");
await asx(U, `insert into gedung(kode_gedung,nama_gedung,luas_lantai_m2) values ('G3','x',10)`, "User tidak dapat menambah gedung (data induk)");
await asx(U, `insert into inspeksi(id_gedung,id_pembuat) values (2,'${U}')`, "User tidak dapat membuat inspeksi pada gedung tanpa penugasan");
// aplikasi memakai insert ... returning, sehingga kebijakan SELECT harus meloloskan baris yang baru dibuat
await asx(A, `insert into inspeksi(id_gedung,id_pembuat) values (2,'${A}') returning id`, "Admin tidak dapat membuat inspeksi");
await as(U, `insert into inspeksi(id_gedung,id_pembuat,id_teknisi,id_periode) values (1,'${U}','${T}',1) returning id`);
ok(true, "User dapat membuat inspeksi dan menerima id-nya");
ok((await as(T, `select * from inspeksi`)).rows.length === 1, "Teknisi melihat inspeksi yang ditugaskan");
ok((await as(X, `select * from inspeksi`)).rows.length === 0, "Akun lain tidak melihat inspeksi");
const I = (await q(`select id, kode from inspeksi`))[0].id; console.log('inspeksi', I);
await as(U, `insert into hasil_pemeriksaan(id_inspeksi,id_area,id_komponen,status_pemeriksaan) values (${I},1,(select id from komponen where kode='DDL-PLS'),'rusak'),(${I},1,(select id from komponen where kode='LNT-KRM'),'rusak'),(${I},1,(select id from komponen where kode='PLF-PNL'),'tidak_rusak')`);
await asx(U, `insert into temuan(id_hasil,id_jenis,id_tingkat) values (3,(select id from jenis_kerusakan where kode='PLF-PNL-02'),(select id from tingkat_kerusakan where kode='R'))`, "Temuan ditolak pada hasil 'tidak_rusak'");
await as(U, `insert into temuan(id_hasil,id_jenis,id_tingkat) values (1,(select id from jenis_kerusakan where kode='DDL-PLS-07'),(select id from tingkat_kerusakan where kode='S')),(2,(select id from jenis_kerusakan where kode='LNT-KRM-07'),(select id from tingkat_kerusakan where kode='R')),(1,(select id from jenis_kerusakan where kode='DDL-PLS-01'),(select id from tingkat_kerusakan where kode='B'))`);
const [t1, t2, t3] = (await q(`select id from temuan order by id`)).map((r) => r.id);
await as(U, `insert into pengukuran_temuan(id_temuan,nama_dimensi,nilai_asli,nilai_rusak,satuan) values (${t1},'luas',24,9,'m2'),(${t2},'luas',36,4,'m2')`);
await as(T, `update temuan set indikasi_struktural=true where id=${t3}`);
console.table(await q(`select kode, persentase_kerusakan, status_cakupan from temuan order by id`));
await asx(T, `insert into rencana_penanganan(id_temuan,kode_metode) values (${t1},'M-DIN-04')`, "Teknisi tidak dapat menyusun rencana");
await as(U, `insert into rencana_penanganan(id_temuan,kode_metode) values (${t1},'M-DIN-04')`);
// 0012: Teknisi hanya mengubah data temuan, selebihnya baca saja
await as(T, `update temuan set keterangan='dicek teknisi', catatan_teknisi='retak melebar', status_cakupan='luar_cakupan' where id=${t2}`);
ok((await q(`select keterangan from temuan where id=${t2}`))[0].keterangan === "dicek teknisi", "Teknisi dapat mengubah data temuan");
await as(T, `update temuan set status_cakupan='dalam_cakupan' where id=${t2}`);
await asx(T, `update temuan set status_validasi='terverifikasi' where id=${t2}`, "Teknisi tidak dapat memvalidasi temuan");
await asx(T, `insert into temuan(id_hasil,id_jenis,id_tingkat) values (1,(select id from jenis_kerusakan where kode='DDL-PLS-01'),(select id from tingkat_kerusakan where kode='R'))`, "Teknisi tidak dapat menambah temuan");
await asx(T, `insert into pengukuran_temuan(id_temuan,nama_dimensi,nilai_rusak,satuan) values (${t2},'luas',1,'m2')`, "Teknisi tidak dapat menambah pengukuran");
await asx(T, `insert into hasil_pemeriksaan(id_inspeksi,id_area,id_komponen,status_pemeriksaan) values (${I},1,(select id from komponen where kode='DDL-CAT'),'rusak')`, "Teknisi tidak dapat menambah hasil pemeriksaan");
for (const [sql, nama] of [
  [`delete from temuan`, "menghapus temuan"],
  [`delete from pengukuran_temuan`, "menghapus pengukuran"],
  [`update hasil_pemeriksaan set catatan='x'`, "mengubah hasil pemeriksaan"],
  [`update rencana_penanganan set masukan_teknisi='x'`, "mengubah rencana"],
  [`update inspeksi set status='berjalan'`, "mengubah inspeksi"],
  [`delete from inspeksi`, "menghapus inspeksi"],
  [`update gedung set nama_gedung='x'`, "mengubah gedung"],
]) ok((await as(T, `${sql} returning 1`)).rows.length === 0, `Teknisi tidak dapat ${nama}`);
ok((await as(T, `select * from gedung`)).rows.length === 2, "Teknisi melihat semua gedung tanpa penugasan");
ok((await as(T, `select * from rencana_penanganan`)).rows.length === 1, "Teknisi dapat melihat rencana penanganan");
await asx(U, `insert into ahp_model(nama_model) values ('m')`, "User tidak dapat membuat model AHP");
await as(A, `insert into pakar_validasi(nama) values ('Pakar Uji')`);
await as(A, `insert into ahp_model(nama_model) values ('Model 2026')`);
await asx(U, `insert into ahp_sesi(id_inspeksi,id_model) values (${I},(select max(id) from ahp_model))`, "Sesi AHP ditolak bila model belum tervalidasi");
await as(A, `update ahp_model set status='tervalidasi' where id=(select max(id) from ahp_model)`);
await as(U, `insert into ahp_sesi(id_inspeksi,id_model) values (${I},(select max(id) from ahp_model))`);
await asx(A, `insert into ahp_perbandingan_kriteria(id_model,id_pakar,kriteria_i,kriteria_j,nilai_pembilang,nilai_penyebut) values ((select max(id) from ahp_model),(select max(id) from pakar_validasi),(select min(id) from ahp_kriteria),(select max(id) from ahp_kriteria),3,1)`, "Perbandingan model tervalidasi terkunci");
await as(U, `insert into qto_item(id_rencana,id_item,dimensi_dasar,faktor,satuan) values ((select max(id) from rencana_penanganan),(select id from item_pekerjaan where kode='SE-3.7.4'),9,1,'m2')`);
await as(U, `insert into rab(id_inspeksi,id_periode) values (${I},1)`);
await as(U, `insert into rab_item(id_rab,uraian_snapshot,satuan_snapshot,volume_snapshot,harga_satuan_snapshot,lengkap,jumlah_biaya) values ((select max(id) from rab),'Plester','m2',9,100000,true,900000)`);
await as(U, `update rab set status='final', subtotal=900000, total_rab=999000 where id=(select max(id) from rab)`);
await asx(U, `update rab set total_rab=1 where id=(select max(id) from rab)`, "RAB final immutable");
await asx(U, `insert into rab_item(id_rab,uraian_snapshot,satuan_snapshot,volume_snapshot) values ((select max(id) from rab),'x','m2',1)`, "Rincian RAB final terkunci");
ok((await as(U, `select * from audit_log`)).rows.length === 0, "Audit log hanya untuk Admin");
ok(Number((await q(`select count(*) n from audit_log where nama_entitas='rab'`))[0].n) >= 2, "Perubahan RAB tercatat di audit log");
await asx(A, `delete from ahp_model where id=(select id_model from ahp_sesi limit 1)`, "Model yang dipakai sesi tidak dapat dihapus");
await as(A, `insert into ahp_model(nama_model) values ('Model hapus')`);
const MH = (await q(`select id from ahp_model where nama_model='Model hapus'`))[0].id;
await as(A, `insert into ahp_perbandingan_kriteria(id_model,id_pakar,kriteria_i,kriteria_j,nilai_pembilang,nilai_penyebut) values (${MH},(select max(id) from pakar_validasi),(select min(id) from ahp_kriteria),(select max(id) from ahp_kriteria),3,1)`);
await as(A, `update ahp_model set status='tervalidasi' where id=${MH}`);
await as(U, `delete from ahp_model where id=${MH}`);
ok((await q(`select 1 from ahp_model where id=${MH}`)).length === 1, "User tidak dapat menghapus model");
await as(A, `delete from ahp_model where id=${MH} returning id`);
ok((await q(`select 1 from ahp_perbandingan_kriteria where id_model=${MH}`)).length === 0, "Admin dapat menghapus model tervalidasi yang belum dipakai, beserta penilaiannya");

// hapus model beserta sesinya (alur tombol "Hapus model")
await as(A, `insert into ahp_model(nama_model) values ('Model bersesi')`);
const MS = (await q(`select id from ahp_model where nama_model='Model bersesi'`))[0].id;
await as(A, `update ahp_model set status='tervalidasi' where id=${MS}`);
await as(U, `insert into ahp_sesi(id_inspeksi,id_model,versi_sesi) values (${I},${MS},9)`);
const SS = (await q(`select id from ahp_sesi where id_model=${MS}`))[0].id;
await as(U, `insert into ahp_sesi_alternatif(id_sesi,id_temuan,urutan_alternatif) values (${SS},${t1},1)`);
await as(U, `update ahp_sesi set status='final' where id=${SS}`);
await as(A, `delete from ahp_sesi where id_model=${MS}`);
await as(A, `delete from ahp_model where id=${MS}`);
ok((await q(`select 1 from ahp_model where id=${MS}`)).length === 0, "Admin dapat menghapus model beserta sesi final yang memakainya");

// 0011: pendaftar memilih Operator atau Teknisi, tidak bisa memilih Admin
for (const [n, minta, jadi] of [[1, "teknisi", "teknisi"], [2, "user", "user"], [3, "admin", "user"]]) {
  const id = `00000000-0000-0000-0000-0000000001${n}0`;
  await db.query(`insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)`, [id, `daftar${n}@x.id`, JSON.stringify({ peran: minta })]);
  const [p] = await q(`select peran, aktif from pengguna where id='${id}'`);
  ok(p.peran === jadi && p.aktif, `Daftar memilih '${minta}' menjadi '${jadi}' dan langsung aktif`);
}

// 0010: hapus pengguna hanya oleh admin
const Z = "00000000-0000-0000-0000-0000000000e1";
await q(`insert into auth.users (id, email) values ('${Z}', 'hapus@test.id')`);
await asx(U, `select public.hapus_pengguna('${Z}')`, "Operator tidak dapat menghapus pengguna");
await asx(A, `select public.hapus_pengguna('${A}')`, "Admin tidak dapat menghapus akunnya sendiri");
await as(A, `select public.hapus_pengguna('${Z}')`);
const sisaZ = await q(`select 1 from auth.users where id = '${Z}'`);
ok((sisaZ.rows ?? sisaZ).length === 0, "Admin dapat menghapus pengguna");

console.log("\nSemua validasi SQL lulus.");
