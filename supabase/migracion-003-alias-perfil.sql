-- =====================================================================
--  RUTA FRONTEND · Migración 003 · Nombre de respaldo en perfiles
--  Supabase → SQL Editor → New query → Run (se puede repetir).
-- ---------------------------------------------------------------------
--  Los usuarios que no entran con GitHub (por ejemplo, el estudiante de
--  prueba con correo) no tienen user_name ni full_name. El mentor no
--  puede leer su correo desde el navegador, así que guardamos en
--  perfiles.nombre la parte del correo antes de la @ como respaldo.
-- =====================================================================

create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, usuario_github, nombre, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'user_name',
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

-- Rellena los perfiles que ya existen sin nombre.
update public.perfiles p
set nombre = split_part(u.email, '@', 1)
from auth.users u
where u.id = p.id
  and p.nombre is null
  and u.email is not null;
