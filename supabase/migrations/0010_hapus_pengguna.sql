-- Hapus akun oleh Admin: menghapus auth.users (baris pengguna ikut terhapus lewat cascade).
create or replace function public.hapus_pengguna(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya Admin yang dapat menghapus akun.';
  end if;
  if p_id = auth.uid() then
    raise exception 'Anda tidak dapat menghapus akun sendiri.';
  end if;
  delete from auth.users where id = p_id;
end $$;

revoke all on function public.hapus_pengguna(uuid) from public, anon;
grant execute on function public.hapus_pengguna(uuid) to authenticated;
