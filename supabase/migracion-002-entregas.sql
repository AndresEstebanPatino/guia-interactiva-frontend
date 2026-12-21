-- =====================================================================
--  RUTA FRONTEND · Migración 002 · Entregas tipo Simplonline
--  Ejecútala en Supabase (se puede repetir sin problema) → SQL Editor → New query → Run.
--  Requiere que schema.sql ya esté aplicado.
-- =====================================================================
--  Qué añade:
--  1. entregas: enlaces flexibles (repo, demo, PR opcional), mensaje del
--     estudiante, número de versión y fecha de envío. Estado nuevo
--     'en_revision'.
--  2. mensajes_entrega: conversación (chat) por estudiante y proyecto.
--  3. validaciones_competencia: el mentor valida cada competencia de
--     cada proyecto con un nivel y un comentario.
--  4. lecturas_entrega: hasta dónde leyó cada persona cada conversación
--     (para los avisos de "mensajes nuevos").
--  5. Realtime para que el chat se actualice sin recargar.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. ENTREGAS: columnas nuevas y estado 'en_revision'
-- ---------------------------------------------------------------------
alter table public.entregas
  add column if not exists url_repo   text,
  add column if not exists mensaje    text,
  add column if not exists version    int not null default 1,
  add column if not exists enviada_en timestamptz not null default now();

alter table public.entregas drop constraint if exists entregas_estado_check;
alter table public.entregas add constraint entregas_estado_check
  check (estado in ('enviada', 'en_revision', 'cambios', 'aprobada'));

-- Las URL, si vienen, tienen que ser https.
alter table public.entregas drop constraint if exists entregas_urls_https;
alter table public.entregas add constraint entregas_urls_https check (
  (url_repo is null or url_repo like 'https://%') and
  (url_demo is null or url_demo like 'https://%') and
  (url_pr   is null or url_pr   like 'https://%')
);

-- Reglas al guardar una entrega:
-- - Estudiante: no puede cambiar el estado ni el comentario del mentor.
--   Si vuelve a enviar (update), sube la versión y la fecha de envío.
-- - Mentor: puede cambiar estado y comentario, pero no los enlaces ni el
--   mensaje del estudiante.
create or replace function public.proteger_entrega()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.mi_rol() is distinct from 'mentor' or new.estudiante_id = (select auth.uid()) then
    -- Lo guarda el propio estudiante (o el mentor probando con su propia cuenta)
    new.estado := 'enviada';
    new.enviada_en := now();
    if tg_op = 'UPDATE' then
      new.comentario_mentor := old.comentario_mentor;
      new.version := old.version + 1;
    else
      new.comentario_mentor := null;
      new.version := 1;
    end if;
  else
    -- Lo guarda el mentor sobre la entrega de un estudiante
    if tg_op = 'UPDATE' then
      new.url_repo   := old.url_repo;
      new.url_demo   := old.url_demo;
      new.url_pr     := old.url_pr;
      new.mensaje    := old.mensaje;
      new.version    := old.version;
      new.enviada_en := old.enviada_en;
    end if;
  end if;
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 2. MENSAJES (chat por estudiante y proyecto)
-- ---------------------------------------------------------------------
create table if not exists public.mensajes_entrega (
  id            bigint generated always as identity primary key,
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  modulo_id     text not null,
  autor_id      uuid not null references public.perfiles (id) on delete cascade,
  texto         text not null check (char_length(trim(texto)) between 1 and 4000),
  creado_en     timestamptz not null default now()
);
create index if not exists mensajes_entrega_hilo
  on public.mensajes_entrega (estudiante_id, modulo_id, creado_en);

alter table public.mensajes_entrega enable row level security;

-- Leer: el estudiante su propia conversación; el mentor todas.
drop policy if exists "ver mis mensajes" on public.mensajes_entrega;
create policy "ver mis mensajes" on public.mensajes_entrega for select to authenticated
  using (estudiante_id = (select auth.uid()) or (select public.mi_rol()) = 'mentor');

-- Escribir: siempre como uno mismo (autor_id). El estudiante aprobado solo
-- en su conversación; el mentor en cualquiera.
drop policy if exists "escribir mensajes" on public.mensajes_entrega;
create policy "escribir mensajes" on public.mensajes_entrega for insert to authenticated
  with check (
    autor_id = (select auth.uid())
    and (
      (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'))
      or (select public.mi_rol()) = 'mentor'
    )
  );
-- Sin políticas de update ni delete: los mensajes no se editan ni se borran.


-- ---------------------------------------------------------------------
-- 3. VALIDACIONES DE COMPETENCIA (por estudiante, proyecto y competencia)
-- ---------------------------------------------------------------------
create table if not exists public.validaciones_competencia (
  estudiante_id  uuid not null references public.perfiles (id) on delete cascade,
  modulo_id      text not null,
  competencia_id text not null check (competencia_id ~ '^c[0-9]+$'),
  nivel          text not null check (nivel in ('inicial', 'enDesarrollo', 'logrado', 'destacado')),
  validada       boolean not null default false,
  comentario     text,
  actualizado_en timestamptz not null default now(),
  primary key (estudiante_id, modulo_id, competencia_id)
);

drop trigger if exists fecha_validaciones on public.validaciones_competencia;
create trigger fecha_validaciones before update on public.validaciones_competencia
  for each row execute function public.tocar_fecha();

alter table public.validaciones_competencia enable row level security;

drop policy if exists "mentor valida" on public.validaciones_competencia;
create policy "mentor valida" on public.validaciones_competencia for all to authenticated
  using ((select public.mi_rol()) = 'mentor')
  with check ((select public.mi_rol()) = 'mentor');
drop policy if exists "estudiante ve sus validaciones" on public.validaciones_competencia;
create policy "estudiante ve sus validaciones" on public.validaciones_competencia for select to authenticated
  using (estudiante_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 4. LECTURAS (para saber si hay mensajes nuevos)
-- ---------------------------------------------------------------------
create table if not exists public.lecturas_entrega (
  usuario_id    uuid not null references public.perfiles (id) on delete cascade,
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  modulo_id     text not null,
  leido_hasta   timestamptz not null default now(),
  primary key (usuario_id, estudiante_id, modulo_id)
);

alter table public.lecturas_entrega enable row level security;

drop policy if exists "gestiono mis lecturas" on public.lecturas_entrega;
create policy "gestiono mis lecturas" on public.lecturas_entrega for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (
    usuario_id = (select auth.uid())
    and (estudiante_id = (select auth.uid()) or (select public.mi_rol()) = 'mentor')
  );


-- ---------------------------------------------------------------------
-- 5. REALTIME (el chat se actualiza solo). Respeta las reglas RLS.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mensajes_entrega'
     ) then
    execute 'alter publication supabase_realtime add table public.mensajes_entrega';
  end if;
end $$;
