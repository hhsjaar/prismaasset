-- Pendaftar memilih perannya sendiri (Operator atau Teknisi) dan langsung aktif.
-- Metadata pendaftaran dikirim dari perangkat pengguna, jadi hanya 'teknisi' yang dibaca; peran Admin tidak bisa dipilih.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_admin_ada boolean;
begin
  select exists(select 1 from public.pengguna where peran = 'admin') into v_admin_ada;
  insert into public.pengguna (id, email, nama, peran, aktif, boleh_sahkan_rab)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'nama', split_part(new.email,'@',1)),
          case
            when not v_admin_ada then 'admin'
            when new.raw_user_meta_data->>'peran' = 'teknisi' then 'teknisi'
            else 'user'
          end,
          true,
          not v_admin_ada)
  on conflict (id) do nothing;
  return new;
end $$;
