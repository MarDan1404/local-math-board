-- Se pega una vez en Supabase → SQL Editor. Cada persona solo ve y cambia lo suyo: lo impone la base de datos, no la página.
-- Quién puede guardar aquí. Se cambia en Table Editor → aprobados; la página no puede leer ni tocar esta lista.
create table public.aprobados (correo text primary key);
alter table public.aprobados enable row level security;
revoke all on public.aprobados from anon, authenticated;
create function public.aprobado() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select from public.aprobados where lower(trim(correo)) = lower(auth.jwt() ->> 'email'))
$$;
revoke all on function public.aprobado() from public, anon;
grant execute on function public.aprobado() to authenticated;

create table public.pizarras (
  usuario uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9-]{1,64}$'),
  datos jsonb not null,
  marca text not null,
  borrada boolean not null default false,
  version bigint not null default 1,
  cambiada timestamptz not null default now(),
  primary key (usuario, id)
);
alter table public.pizarras enable row level security;
create policy "solo lo suyo" on public.pizarras for all to authenticated
  using (usuario = (select auth.uid()) and (select public.aprobado())) with check (usuario = (select auth.uid()) and (select public.aprobado()));
revoke all on public.pizarras from anon, authenticated;
grant select, insert, update on public.pizarras to authenticated;

-- La versión la pone la base de datos, para notar si otro equipo cambió la misma pizarra.
create function public.pizarra_cambiada() returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := case when tg_op = 'UPDATE' then old.version + 1 else 1 end;
  new.cambiada := now();
  return new;
end $$;
create trigger pizarra_cambiada before insert or update on public.pizarras for each row execute function public.pizarra_cambiada();

-- Imágenes y PDF, cada persona en su carpeta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('archivos', 'archivos', false, 52428800, array['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf']);
create policy "ver lo suyo" on storage.objects for select to authenticated
  using (bucket_id = 'archivos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.aprobado()));
create policy "subir lo suyo" on storage.objects for insert to authenticated
  with check (bucket_id = 'archivos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.aprobado()));
