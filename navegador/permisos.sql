-- Se pega una vez en Supabase → SQL Editor, después de `supabase.sql`.
-- Quien entra con Google y no está en `aprobados` pide permiso solo; a quien administra le llega un correo con el enlace para responder.
-- Antes hay que guardar en Vault dos secretos: `resend_clave` (clave de Resend, solo de envío) y `correo_admin` (el correo de la cuenta de Resend).
create extension if not exists pg_net;

create table public.solicitudes (
  usuario uuid primary key references auth.users on delete cascade,
  correo text not null,
  ficha uuid not null unique default gen_random_uuid(),
  estado text not null default 'espera' check (estado in ('espera', 'si', 'no')),
  avisada timestamptz not null default now()
);
alter table public.solicitudes enable row level security;
revoke all on public.solicitudes from anon, authenticated;

-- Un correo por persona; si nadie responde, se repite como mucho cada 3 días.
create or replace function public.pedir_permiso() returns text language plpgsql security definer set search_path = '' as $$
declare s public.solicitudes; clave text; admin text;
begin
  if public.aprobado() then return 'si'; end if;
  insert into public.solicitudes as x (usuario, correo) values (auth.uid(), lower(trim(auth.jwt() ->> 'email')))
    on conflict (usuario) do update set avisada = now() where x.estado = 'espera' and x.avisada < now() - interval '3 days'
    returning * into s;
  if not found then
    return (select case estado when 'espera' then 'espera' else 'no' end from public.solicitudes where usuario = auth.uid());
  end if;
  select decrypted_secret into clave from vault.decrypted_secrets where name = 'resend_clave';
  select decrypted_secret into admin from vault.decrypted_secrets where name = 'correo_admin';
  -- El error deshace la solicitud: se vuelve a intentar cuando esté configurado.
  if clave is null or admin is null then raise exception 'Falta configurar el correo'; end if;
  -- shortcut: pg_net guarda la clave un momento en su cola, visible solo con acceso SQL; pasar a una Edge Function si alguien más lo tiene.
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || clave, 'Content-Type', 'application/json'),
    body := jsonb_build_object(
      'from', 'Check Board <onboarding@resend.dev>', 'to', admin,
      'subject', 'Permiso para Check Board',
      'text', s.correo || E' pide permiso para guardar sus pizarras en la nube.\n\nAprobar o rechazar:\nhttps://mardan1404.github.io/local-math-board/permiso.html#' || s.ficha));
  return 'espera';
end $$;
revoke all on function public.pedir_permiso() from public, anon;
grant execute on function public.pedir_permiso() to authenticated;

-- La ficha solo viaja en ese correo: quien la tiene puede responder. Sin `si`, solo consulta.
create function public.responder_permiso(f uuid, si boolean default null) returns json language plpgsql security definer set search_path = '' as $$
declare s public.solicitudes;
begin
  if si is null then select * into s from public.solicitudes where ficha = f;
  else
    update public.solicitudes set estado = case when si then 'si' else 'no' end where ficha = f returning * into s;
    if found and si then insert into public.aprobados values (s.correo) on conflict do nothing;
    elsif found then delete from public.aprobados where lower(trim(correo)) = s.correo; end if;
  end if;
  if s.usuario is null then return null; end if;
  return json_build_object('correo', s.correo, 'estado', s.estado);
end $$;
revoke all on function public.responder_permiso(uuid, boolean) from public;
grant execute on function public.responder_permiso(uuid, boolean) to anon, authenticated;
