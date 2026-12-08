-- =====================================================================
-- PRISMA — Row Level Security (hak akses diperiksa di backend pada
-- setiap permintaan data; proposal §4.2 "Use Case Diagram dan Hak Akses")
--   Admin   : data induk, konfigurasi, akun & penugasan, audit
--   User    : gedung yang ditugaskan (penugasan aktif) — inspeksi, AHP, rencana, QTO/RAB
--   Teknisi : inspeksi yang ditugaskan — hasil, temuan, pengukuran, foto, masukan teknis
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'pengguna','gedung','area_bangunan','ruang','penugasan_pengguna','audit_log',
    'sumber_acuan','tingkat_kerusakan','komponen','jenis_kerusakan','metode','matriks_metode',
    'item_pekerjaan','metode_item','periode_harga','sumber_daya','harga_dasar','ahsp','ahsp_koefisien',
    'harga_satuan','hsbgn','batas_biaya','survei_harga','survei_vendor',
    'inspeksi','hasil_pemeriksaan','temuan','pengukuran_temuan','foto_temuan','rencana_penanganan',
    'ahp_kriteria','pakar_validasi','ahp_validasi_kriteria','ahp_model','ahp_perbandingan_kriteria',
    'ahp_bobot_kriteria','ahp_sesi','ahp_uji_konsistensi','ahp_sesi_alternatif','ahp_perbandingan_temuan',
    'ahp_bobot_temuan','ahp_sintesis','qto_item','rab','rab_item']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- pengguna ----------
create policy pengguna_select on public.pengguna for select to authenticated
  using (id = auth.uid() or public.is_aktif());
create policy pengguna_update on public.pengguna for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy pengguna_delete on public.pengguna for delete to authenticated using (public.is_admin());

-- ---------- data induk yang dibaca semua pengguna aktif, ditulis Admin ----------
do $$
declare t text;
begin
  foreach t in array array[
    'sumber_acuan','tingkat_kerusakan','komponen','jenis_kerusakan','metode','matriks_metode',
    'item_pekerjaan','metode_item','periode_harga','sumber_daya','harga_dasar','ahsp','ahsp_koefisien',
    'harga_satuan','hsbgn','batas_biaya',
    'ahp_kriteria','pakar_validasi','ahp_validasi_kriteria','ahp_model','ahp_perbandingan_kriteria','ahp_bobot_kriteria']
  loop
    execute format('create policy %1$s_select on public.%1$I for select to authenticated using (public.is_aktif())', t);
    execute format('create policy %1$s_admin_ins on public.%1$I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy %1$s_admin_upd on public.%1$I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy %1$s_admin_del on public.%1$I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- survei harga pasar: User & Admin boleh mencatat (proposal: "pengguna dapat mencatat survei pasar")
create policy survei_select on public.survei_harga for select to authenticated using (public.is_aktif());
create policy survei_ins on public.survei_harga for insert to authenticated with check (public.peran_saya() in ('admin','user'));
create policy survei_upd on public.survei_harga for update to authenticated
  using (public.is_admin() or (public.peran_saya() = 'user' and id_petugas = auth.uid() and status = 'draft'));
create policy survei_del on public.survei_harga for delete to authenticated
  using (public.is_admin() or (id_petugas = auth.uid() and status = 'draft'));
create policy vendor_select on public.survei_vendor for select to authenticated using (public.is_aktif());
create policy vendor_write on public.survei_vendor for all to authenticated
  using (public.is_admin() or exists (select 1 from public.survei_harga s where s.id = id_survei and s.id_petugas = auth.uid() and s.status = 'draft'))
  with check (public.is_admin() or exists (select 1 from public.survei_harga s where s.id = id_survei and s.id_petugas = auth.uid() and s.status = 'draft'));

-- ---------- gedung, area, ruang ----------
create policy gedung_select on public.gedung for select to authenticated using (public.akses_gedung(id));
create policy gedung_admin on public.gedung for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy area_select on public.area_bangunan for select to authenticated using (public.akses_gedung(id_gedung));
create policy area_admin on public.area_bangunan for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy ruang_select on public.ruang for select to authenticated
  using (exists (select 1 from public.area_bangunan a where a.id = id_area and public.akses_gedung(a.id_gedung)));
create policy ruang_admin on public.ruang for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy penugasan_select on public.penugasan_pengguna for select to authenticated
  using (public.is_admin() or id_pengguna = auth.uid());
create policy penugasan_admin on public.penugasan_pengguna for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_select on public.audit_log for select to authenticated using (public.is_admin());

-- ---------- inspeksi ----------
create policy inspeksi_select on public.inspeksi for select to authenticated using (public.akses_inspeksi(id));
create policy inspeksi_insert on public.inspeksi for insert to authenticated
  with check (public.is_admin() or (public.peran_saya() = 'user' and public.akses_gedung(id_gedung) and id_pembuat = auth.uid()));
create policy inspeksi_update on public.inspeksi for update to authenticated
  using (public.kelola_inspeksi(id) or (public.peran_saya() = 'teknisi' and public.akses_inspeksi(id)))
  with check (public.is_admin() or public.akses_gedung(id_gedung));
create policy inspeksi_delete on public.inspeksi for delete to authenticated
  using (public.is_admin() or (public.kelola_inspeksi(id) and status = 'draft'));

-- hasil pemeriksaan, temuan, pengukuran, foto: User berpenugasan & Teknisi yang ditugaskan
create policy hasil_select on public.hasil_pemeriksaan for select to authenticated using (public.akses_inspeksi(id_inspeksi));
create policy hasil_write  on public.hasil_pemeriksaan for all to authenticated
  using (public.akses_inspeksi(id_inspeksi)) with check (public.akses_inspeksi(id_inspeksi));

create policy temuan_select on public.temuan for select to authenticated using (public.akses_inspeksi(public.inspeksi_dari_hasil(id_hasil)));
create policy temuan_write  on public.temuan for all to authenticated
  using (public.akses_inspeksi(public.inspeksi_dari_hasil(id_hasil)))
  with check (public.akses_inspeksi(public.inspeksi_dari_hasil(id_hasil)));

create policy ukur_select on public.pengukuran_temuan for select to authenticated using (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)));
create policy ukur_write  on public.pengukuran_temuan for all to authenticated
  using (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)))
  with check (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)));

create policy foto_select on public.foto_temuan for select to authenticated using (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)));
create policy foto_write  on public.foto_temuan for all to authenticated
  using (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)))
  with check (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)));

-- rencana penanganan: User/Admin menyusun; Teknisi memberi masukan (dibatasi trigger guard_rencana)
create policy rencana_select on public.rencana_penanganan for select to authenticated
  using (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)));
create policy rencana_ins on public.rencana_penanganan for insert to authenticated
  with check (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)));
create policy rencana_upd on public.rencana_penanganan for update to authenticated
  using (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)))
  with check (public.akses_inspeksi(public.inspeksi_dari_temuan(id_temuan)));
create policy rencana_del on public.rencana_penanganan for delete to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)) and status_validasi <> 'disetujui');

-- ---------- AHP per inspeksi ----------
create policy sesi_select on public.ahp_sesi for select to authenticated using (public.akses_inspeksi(id_inspeksi));
create policy sesi_write  on public.ahp_sesi for all to authenticated
  using (public.kelola_inspeksi(id_inspeksi)) with check (public.kelola_inspeksi(id_inspeksi));

do $$
declare t text;
begin
  foreach t in array array['ahp_sesi_alternatif','ahp_perbandingan_temuan','ahp_bobot_temuan','ahp_sintesis']
  loop
    execute format('create policy %1$s_select on public.%1$I for select to authenticated using (public.akses_inspeksi(public.inspeksi_dari_sesi(id_sesi)))', t);
    execute format('create policy %1$s_write on public.%1$I for all to authenticated using (public.kelola_inspeksi(public.inspeksi_dari_sesi(id_sesi))) with check (public.kelola_inspeksi(public.inspeksi_dari_sesi(id_sesi)))', t);
  end loop;
end $$;

create policy uji_select on public.ahp_uji_konsistensi for select to authenticated
  using (public.is_aktif() and (id_model is not null or public.akses_inspeksi(public.inspeksi_dari_sesi(id_sesi))));
create policy uji_write on public.ahp_uji_konsistensi for all to authenticated
  using ((id_model is not null and public.is_admin()) or (id_sesi is not null and public.kelola_inspeksi(public.inspeksi_dari_sesi(id_sesi))))
  with check ((id_model is not null and public.is_admin()) or (id_sesi is not null and public.kelola_inspeksi(public.inspeksi_dari_sesi(id_sesi))));

-- ---------- QTO & RAB (Teknisi tidak mengubah RAB) ----------
create policy qto_select on public.qto_item for select to authenticated
  using (public.akses_inspeksi(public.inspeksi_dari_rencana(id_rencana)));
create policy qto_write on public.qto_item for all to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_rencana(id_rencana)))
  with check (public.kelola_inspeksi(public.inspeksi_dari_rencana(id_rencana)));

create policy rab_select on public.rab for select to authenticated using (public.akses_inspeksi(id_inspeksi));
create policy rab_write  on public.rab for all to authenticated
  using (public.kelola_inspeksi(id_inspeksi)) with check (public.kelola_inspeksi(id_inspeksi));

create policy rab_item_select on public.rab_item for select to authenticated using (public.akses_inspeksi(public.inspeksi_dari_rab(id_rab)));
create policy rab_item_write  on public.rab_item for all to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_rab(id_rab))) with check (public.kelola_inspeksi(public.inspeksi_dari_rab(id_rab)));

-- ---------- Storage: foto temuan, gambar kerja, dokumen validasi ----------
insert into storage.buckets (id, name, public)
values ('prisma', 'prisma', false)
on conflict (id) do nothing;

create policy prisma_read on storage.objects for select to authenticated
  using (bucket_id = 'prisma' and public.is_aktif());
create policy prisma_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'prisma' and public.is_aktif());
create policy prisma_update on storage.objects for update to authenticated
  using (bucket_id = 'prisma' and (owner = auth.uid() or public.is_admin()));
create policy prisma_delete on storage.objects for delete to authenticated
  using (bucket_id = 'prisma' and (owner = auth.uid() or public.is_admin()));

-- ---------- Hak dasar Data API (RLS tetap menyaring baris) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke all on all tables in schema public from anon;
