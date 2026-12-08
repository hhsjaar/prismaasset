-- Kategori objek area: Sarusun, Privat, Semi Privat, Publik, Lainnya.
-- Data lama bagian/benda/tanah bersama dipindahkan ke 'publik'.
alter table public.area_bangunan drop constraint if exists area_bangunan_kategori_objek_check;

update public.area_bangunan set kategori_objek = 'publik'
 where kategori_objek in ('bagian_bersama','benda_bersama','tanah_bersama');

alter table public.area_bangunan alter column kategori_objek set default 'publik';
alter table public.area_bangunan add constraint area_bangunan_kategori_objek_check
  check (kategori_objek in ('sarusun','privat','semi_privat','publik','lainnya'));
