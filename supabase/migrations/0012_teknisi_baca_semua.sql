-- Teknisi: melihat semua data operasional seperti Admin (tanpa perlu penugasan gedung),
-- tetapi satu-satunya yang boleh ditulis adalah mengubah data temuan.
-- Akun pengguna, penugasan, dan jejak audit tidak termasuk. Aman dijalankan berulang.

-- ---------- baca ----------
-- akses_gedung dan akses_inspeksi kini hanya menentukan hak BACA bagi Teknisi
create or replace function public.akses_gedung(p_gedung bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.peran_saya() in ('admin','teknisi'), false) or exists (
    select 1 from public.penugasan_pengguna pp
    join public.pengguna u on u.id = pp.id_pengguna and u.aktif
    where pp.id_pengguna = auth.uid()
      and pp.id_gedung = p_gedung
      and pp.status = 'aktif'
      and current_date >= pp.tanggal_mulai
      and (pp.tanggal_selesai is null or current_date <= pp.tanggal_selesai)
  );
$$;

create or replace function public.akses_inspeksi(p_inspeksi bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case public.peran_saya()
      when 'admin'   then true
      when 'teknisi' then true
      when 'user'    then public.akses_gedung(i.id_gedung)
      else false end
    from public.inspeksi i where i.id = p_inspeksi), false);
$$;

drop policy if exists inspeksi_select on public.inspeksi;
create policy inspeksi_select on public.inspeksi for select to authenticated
  using (
    public.peran_saya() in ('admin','teknisi')
    or (public.peran_saya() = 'user' and public.akses_gedung(id_gedung))
  );

-- ---------- tulis: hanya Admin & Operator (kelola_inspeksi) ----------
drop policy if exists inspeksi_update on public.inspeksi;
create policy inspeksi_update on public.inspeksi for update to authenticated
  using (public.kelola_inspeksi(id))
  with check (public.is_admin() or public.akses_gedung(id_gedung));

drop policy if exists hasil_write on public.hasil_pemeriksaan;
create policy hasil_write on public.hasil_pemeriksaan for all to authenticated
  using (public.kelola_inspeksi(id_inspeksi)) with check (public.kelola_inspeksi(id_inspeksi));

drop policy if exists temuan_write on public.temuan;
create policy temuan_write on public.temuan for all to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_hasil(id_hasil)))
  with check (public.kelola_inspeksi(public.inspeksi_dari_hasil(id_hasil)));

drop policy if exists ukur_write on public.pengukuran_temuan;
create policy ukur_write on public.pengukuran_temuan for all to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)))
  with check (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)));

drop policy if exists foto_write on public.foto_temuan;
create policy foto_write on public.foto_temuan for all to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)))
  with check (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)));

drop policy if exists rencana_upd on public.rencana_penanganan;
create policy rencana_upd on public.rencana_penanganan for update to authenticated
  using (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)))
  with check (public.kelola_inspeksi(public.inspeksi_dari_temuan(id_temuan)));

drop policy if exists prisma_insert on storage.objects;
create policy prisma_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'prisma' and public.peran_saya() in ('admin','user'));

-- ---------- satu-satunya hak tulis Teknisi: mengubah data temuan ----------
drop policy if exists temuan_teknisi_upd on public.temuan;
create policy temuan_teknisi_upd on public.temuan for update to authenticated
  using (public.peran_saya() = 'teknisi') with check (public.peran_saya() = 'teknisi');

-- hanya kolom yang ada pada form "Ubah temuan"; status validasi tetap milik Admin/Operator
create or replace function public.guard_temuan_teknisi() returns trigger
language plpgsql security definer set search_path = public as $$
declare boleh text[] := array['id_jenis','id_tingkat','keterangan','dugaan_penyebab','catatan_teknisi','indikasi_struktural','status_cakupan'];
begin
  -- pg_trigger_depth > 1: pembaruan otomatis oleh sistem (mis. persentase dari pengukuran)
  if public.peran_saya() = 'teknisi' and pg_trigger_depth() = 1 and (to_jsonb(new) - boleh) is distinct from (to_jsonb(old) - boleh) then
    raise exception 'Teknisi hanya dapat mengubah data temuan.';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_temuan_teknisi on public.temuan;
create trigger trg_guard_temuan_teknisi before update on public.temuan
  for each row execute function public.guard_temuan_teknisi();
