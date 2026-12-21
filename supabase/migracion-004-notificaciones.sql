-- =====================================================================
--  RUTA FRONTEND · Migración 004 · Centro de notificaciones
--  Supabase → SQL Editor → New query → Run (se puede repetir).
--  Requiere schema.sql, migracion-002 y migracion-003.
-- ---------------------------------------------------------------------
--  Las notificaciones las crea la BASE DE DATOS con triggers, no el
--  navegador: así nunca se pierden y nadie puede inventarse una.
--
--  Para el ESTUDIANTE:
--    cuenta_aprobada · mensaje_nuevo · entrega_en_revision ·
--    entrega_cambios · entrega_aprobada
--  Para el MENTOR:
--    estudiante_pendiente · mensaje_nuevo · entrega_nueva ·
--    entrega_reenviada
--  (La inactividad de un estudiante la calcula el panel del mentor; no
--   se guarda aquí.)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLA
-- ---------------------------------------------------------------------
create table if not exists public.notificaciones (
  id            bigint generated always as identity primary key,
  usuario_id    uuid not null references public.perfiles (id) on delete cascade,  -- quién la recibe
  tipo          text not null check (tipo in (
                  'cuenta_aprobada', 'estudiante_pendiente', 'mensaje_nuevo',
                  'entrega_nueva', 'entrega_reenviada', 'entrega_en_revision',
                  'entrega_cambios', 'entrega_aprobada')),
  titulo        text not null,
  mensaje       text,
  enlace        text,                                                              -- ruta relativa dentro de la guía
  modulo_id     text,
  estudiante_id uuid references public.perfiles (id) on delete cascade,            -- de qué estudiante trata
  creado_en     timestamptz not null default now(),
  leida_en      timestamptz
);
create index if not exists notificaciones_bandeja
  on public.notificaciones (usuario_id, leida_en, creado_en desc);

alter table public.notificaciones enable row level security;

-- Cada uno ve, marca como leída y borra SOLO las suyas. Nadie las crea
-- desde el navegador (no hay política de insert): solo los triggers.
drop policy if exists "ver mis notificaciones" on public.notificaciones;
create policy "ver mis notificaciones" on public.notificaciones for select to authenticated
  using (usuario_id = (select auth.uid()));
drop policy if exists "marcar mis notificaciones" on public.notificaciones;
create policy "marcar mis notificaciones" on public.notificaciones for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
drop policy if exists "borrar mis notificaciones" on public.notificaciones;
create policy "borrar mis notificaciones" on public.notificaciones for delete to authenticated
  using (usuario_id = (select auth.uid()));

-- Desde el navegador solo se puede cambiar leida_en (no el texto ni el destinatario).
do $$
begin
  revoke insert, update on public.notificaciones from authenticated;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.notificaciones from anon;
  end if;
  grant select, delete on public.notificaciones to authenticated;
  grant update (leida_en) on public.notificaciones to authenticated;
end $$;


-- ---------------------------------------------------------------------
-- 2. FUNCIONES DE APOYO
-- ---------------------------------------------------------------------
create or replace function public.alias_perfil(p_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(usuario_github, nombre, 'Un estudiante') from public.perfiles where id = p_id;
$$;

-- Crea la misma notificación para todos los mentores (menos quien la provoca).
create or replace function public.notificar_mentores(
  p_tipo text, p_titulo text, p_mensaje text, p_enlace text,
  p_modulo text, p_estudiante uuid, p_excepto uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id)
  select id, p_tipo, p_titulo, p_mensaje, p_enlace, p_modulo, p_estudiante
  from public.perfiles
  where rol = 'mentor' and id is distinct from p_excepto;
$$;


-- ---------------------------------------------------------------------
-- 3. TRIGGERS
-- ---------------------------------------------------------------------

-- 3.1 Mensajes del chat
create or replace function public.notificar_mensaje()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.autor_id = new.estudiante_id then
    -- Escribe el estudiante → avisar a los mentores
    perform public.notificar_mentores(
      'mensaje_nuevo',
      public.alias_perfil(new.estudiante_id) || ' te escribió',
      left(new.texto, 140),
      'mentor.html?estudiante=' || new.estudiante_id || '&proyecto=' || new.modulo_id,
      new.modulo_id, new.estudiante_id, new.autor_id);
  else
    -- Escribe el mentor → avisar al estudiante
    insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id)
    values (new.estudiante_id, 'mensaje_nuevo', 'Tu mentor te escribió',
            left(new.texto, 140), 'proyecto.html?id=' || new.modulo_id,
            new.modulo_id, new.estudiante_id);
  end if;
  return new;
end;
$$;

drop trigger if exists notificar_mensaje on public.mensajes_entrega;
create trigger notificar_mensaje after insert on public.mensajes_entrega
  for each row execute function public.notificar_mensaje();

-- 3.2 Entregas: nueva, reenviada y cambios de estado
create or replace function public.notificar_entrega()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enlace_mentor text := 'mentor.html?estudiante=' || new.estudiante_id || '&proyecto=' || new.modulo_id;
  v_enlace_estudiante text := 'proyecto.html?id=' || new.modulo_id;
begin
  if tg_op = 'INSERT' then
    perform public.notificar_mentores(
      'entrega_nueva', public.alias_perfil(new.estudiante_id) || ' envió una entrega',
      'Proyecto ' || new.modulo_id || ' · versión 1', v_enlace_mentor,
      new.modulo_id, new.estudiante_id, new.estudiante_id);
    return new;
  end if;

  if new.version > old.version then
    perform public.notificar_mentores(
      'entrega_reenviada', public.alias_perfil(new.estudiante_id) || ' envió una nueva versión',
      'Proyecto ' || new.modulo_id || ' · versión ' || new.version, v_enlace_mentor,
      new.modulo_id, new.estudiante_id, new.estudiante_id);
  elsif new.estado is distinct from old.estado then
    if new.estado = 'en_revision' then
      insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id)
      values (new.estudiante_id, 'entrega_en_revision', 'Tu mentor está revisando tu entrega',
              'Proyecto ' || new.modulo_id, v_enlace_estudiante, new.modulo_id, new.estudiante_id);
    elsif new.estado = 'cambios' then
      insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id)
      values (new.estudiante_id, 'entrega_cambios', 'Tu mentor te pidió cambios',
              coalesce(left(new.comentario_mentor, 140), 'Proyecto ' || new.modulo_id),
              v_enlace_estudiante, new.modulo_id, new.estudiante_id);
    elsif new.estado = 'aprobada' then
      insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id)
      values (new.estudiante_id, 'entrega_aprobada', '¡Tu proyecto fue aprobado! 🎉',
              'Proyecto ' || new.modulo_id, v_enlace_estudiante, new.modulo_id, new.estudiante_id);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists notificar_entrega on public.entregas;
create trigger notificar_entrega after insert or update on public.entregas
  for each row execute function public.notificar_entrega();

-- 3.3 Perfiles: alguien nuevo espera aprobación / cuenta aprobada
create or replace function public.notificar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.rol = 'pendiente' then
    perform public.notificar_mentores(
      'estudiante_pendiente', coalesce(new.usuario_github, new.nombre, 'Alguien') || ' quiere unirse',
      'Apruébalo desde tu panel de mentor', 'mentor.html', null, new.id, new.id);
  elsif tg_op = 'UPDATE' and old.rol = 'pendiente' and new.rol = 'estudiante' then
    insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, estudiante_id)
    values (new.id, 'cuenta_aprobada', '¡Tu cuenta fue aprobada! 🔓',
            'Ya tienes acceso a toda la ruta. Empieza por «Prepara tu computador».', 'index.html', new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists notificar_perfil on public.perfiles;
create trigger notificar_perfil after insert or update of rol on public.perfiles
  for each row execute function public.notificar_perfil();


-- ---------------------------------------------------------------------
-- 4. REALTIME (la campana se actualiza sola)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notificaciones'
     ) then
    execute 'alter publication supabase_realtime add table public.notificaciones';
  end if;
end $$;
