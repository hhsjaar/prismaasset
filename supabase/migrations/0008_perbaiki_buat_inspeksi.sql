-- Membuat inspeksi gagal "row-level security" bahkan untuk Admin:
-- aplikasi memakai INSERT ... RETURNING, sedangkan kebijakan SELECT lama (akses_inspeksi)
-- mencari ulang baris di tabel inspeksi dan belum bisa melihat baris yang baru disisipkan.
-- Kebijakan baru memeriksa kolom baris itu langsung, dengan aturan akses yang sama.
drop policy if exists inspeksi_select on public.inspeksi;
create policy inspeksi_select on public.inspeksi for select to authenticated
  using (
    public.is_admin()
    or (public.peran_saya() = 'user' and public.akses_gedung(id_gedung))
    or (public.peran_saya() = 'teknisi' and id_teknisi = auth.uid() and public.akses_gedung(id_gedung))
  );
