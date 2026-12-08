-- Inspeksi baru hanya dibuat oleh Operator (peran 'user') pada gedung yang ditugaskan.
-- Admin tetap dapat melihat, mengubah, dan menghapus inspeksi.
drop policy if exists inspeksi_insert on public.inspeksi;
create policy inspeksi_insert on public.inspeksi for insert to authenticated
  with check (public.peran_saya() = 'user' and public.akses_gedung(id_gedung) and id_pembuat = auth.uid());
