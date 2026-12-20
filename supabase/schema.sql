-- =====================================================================
-- RUTA FRONTEND · Esquema de Supabase
-- Pégalo completo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar una sola vez sobre un proyecto vacío.
-- =====================================================================
-- Roles de la plataforma (columna perfiles.rol):
-- pendiente → acaba de entrar con GitHub; el mentor aún no lo aprueba.
-- estudiante → aprobado: guarda progreso, reflexiones y entregas.
-- mentor → ve todo, evalúa, aprueba estudiantes y lee las soluciones.

-- Seguridad: todas las tablas tienen RLS. La clave pública (publishable /
-- anon key) que va en el frontend NO da acceso a nada sin estas reglas.
-- =====================================================================

-- 1. PERFILES (uno por usuario de GitHub que inicia sesión)

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  usuario_github text,
  nombre text,
  avatar_url text,
  rol text not null default 'pendiente' check (rol in ('pendiente', 'estudiante', 'mentor')),
  creado_en timestamptz not null default now()
);

-- Crea el perfil automáticamente la primera vez que alguien entra con GitHub.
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
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger al_crear_usuario
after insert on auth.users
for each row execute function public.crear_perfil();

-- Devuelve el rol de quien hace la consulta. security definer evita que
-- las políticas de perfiles se llamen a sí mismas en bucle.
create or replace function public.mi_rol()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = (select auth.uid());
$$;

-- 2. DATOS DEL ESTUDIANTE

-- Cada casilla de la guía: recurso visto, ejercicio hecho, requisito cumplido…
-- clave = el mismo identificador que usa js/progreso.js (ej. "m1-p3").
create table public.casillas (
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  clave text not null,
  marcada boolean not null default false,
  actualizado_en timestamptz not null default now(),
  primary key (estudiante_id, clave)
);

-- Textos libres: respuestas de reflexión, notas de bitácora, etc.
create table public.respuestas (
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  clave text not null,
  texto text not null default '',
  actualizado_en timestamptz not null default now(),
  primary key (estudiante_id, clave)
);

-- Autoevaluación del estudiante en cada criterio de la rúbrica.
create table public.autoevaluaciones (
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  modulo_id text not null,
  criterio int not null,
  nivel text not null check (nivel in ('inicial', 'enDesarrollo', 'logrado', 'destacado')),
  actualizado_en timestamptz not null default now(),
  primary key (estudiante_id, modulo_id, criterio)
);

-- Entrega del proyecto de cada módulo (enlace al PR y a la demo).
create table public.entregas (
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  modulo_id text not null,
  url_pr text,
  url_demo text,
  estado text not null default 'enviada' check (estado in ('enviada', 'cambios', 'aprobada')),
  comentario_mentor text,
  actualizado_en timestamptz not null default now(),
  primary key (estudiante_id, modulo_id)
);

-- 3. DATOS DEL MENTOR

-- Evaluación del mentor por criterio (el estudiante la ve junto a la suya).
create table public.evaluaciones_mentor (
  estudiante_id uuid not null references public.perfiles (id) on delete cascade,
  modulo_id text not null,
  criterio int not null,
  nivel text not null check (nivel in ('inicial', 'enDesarrollo', 'logrado', 'destacado')),
  comentario text,
  actualizado_en timestamptz not null default now(),
  primary key (estudiante_id, modulo_id, criterio)
);

-- Soluciones y checklists del mentor (lo que antes estaba en data/ruta.js).
-- datos = { "mentor": {...}, "soluciones": { "m1-p1": "...", ... } }
create table public.contenido_mentor (
  modulo_id text primary key,
  datos jsonb not null,
  actualizado_en timestamptz not null default now()
);

-- 4. FECHA DE ACTUALIZACIÓN AUTOMÁTICA

create or replace function public.tocar_fecha()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger fecha_casillas before update on public.casillas for each row execute function public.tocar_fecha();
create trigger fecha_respuestas before update on public.respuestas for each row execute function public.tocar_fecha();
create trigger fecha_autoevaluaciones before update on public.autoevaluaciones for each row execute function public.tocar_fecha();
create trigger fecha_entregas before update on public.entregas for each row execute function public.tocar_fecha();
create trigger fecha_evaluaciones_mentor before update on public.evaluaciones_mentor for each row execute function public.tocar_fecha();
create trigger fecha_contenido_mentor before update on public.contenido_mentor for each row execute function public.tocar_fecha();

-- El estudiante no puede aprobarse a sí mismo ni escribir el comentario del
-- mentor: si quien guarda no es mentor, el estado vuelve a 'enviada' y el
-- comentario se conserva.
create or replace function public.proteger_entrega()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.mi_rol() is distinct from 'mentor' then
    new.estado := 'enviada';
    if tg_op = 'UPDATE' then
      new.comentario_mentor := old.comentario_mentor;
    else
      new.comentario_mentor := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger proteger_entrega
before insert or update on public.entregas
for each row execute function public.proteger_entrega();

-- 5. SEGURIDAD A NIVEL DE FILA (RLS)

alter table public.perfiles enable row level security;
alter table public.casillas enable row level security;
alter table public.respuestas enable row level security;
alter table public.autoevaluaciones enable row level security;
alter table public.entregas enable row level security;
alter table public.evaluaciones_mentor enable row level security;
alter table public.contenido_mentor enable row level security;

-- perfiles: cada uno ve el suyo; el mentor ve y modifica todos (para aprobar).
create policy "ver mi perfil" on public.perfiles for select to authenticated using (id = (select auth.uid()));
create policy "mentor ve perfiles" on public.perfiles for select to authenticated using ((select public.mi_rol()) = 'mentor');
create policy "mentor cambia roles" on public.perfiles for update to authenticated using ((select public.mi_rol()) = 'mentor') with check ((select public.mi_rol()) = 'mentor');

-- casillas, respuestas y autoevaluaciones: el estudiante aprobado gestiona
-- solo las suyas; el mentor las lee todas.
create policy "estudiante gestiona sus casillas" on public.casillas for all to authenticated
  using (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'))
  with check (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'));
create policy "mentor lee casillas" on public.casillas for select to authenticated using ((select public.mi_rol()) = 'mentor');

create policy "estudiante gestiona sus respuestas" on public.respuestas for all to authenticated
  using (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'))
  with check (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'));
create policy "mentor lee respuestas" on public.respuestas for select to authenticated using ((select public.mi_rol()) = 'mentor');

create policy "estudiante gestiona su autoevaluacion" on public.autoevaluaciones for all to authenticated
  using (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'))
  with check (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'));
create policy "mentor lee autoevaluaciones" on public.autoevaluaciones for select to authenticated using ((select public.mi_rol()) = 'mentor');

-- entregas: el estudiante crea y edita las suyas; el mentor ve y actualiza todas.
create policy "estudiante gestiona sus entregas" on public.entregas for all to authenticated
  using (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'))
  with check (estudiante_id = (select auth.uid()) and (select public.mi_rol()) in ('estudiante', 'mentor'));
create policy "mentor ve entregas" on public.entregas for select to authenticated using ((select public.mi_rol()) = 'mentor');
create policy "mentor revisa entregas" on public.entregas for update to authenticated using ((select public.mi_rol()) = 'mentor') with check ((select public.mi_rol()) = 'mentor');

-- evaluaciones del mentor: el mentor gestiona todas; el estudiante lee las suyas.
create policy "mentor evalua" on public.evaluaciones_mentor for all to authenticated using ((select public.mi_rol()) = 'mentor') with check ((select public.mi_rol()) = 'mentor');
create policy "estudiante ve su evaluacion" on public.evaluaciones_mentor for select to authenticated using (estudiante_id = (select auth.uid()));

-- contenido del mentor: solo lectura y solo para el mentor.
-- (Se carga desde el SQL Editor, que no pasa por RLS.)
create policy "solo mentor lee soluciones" on public.contenido_mentor for select to authenticated using ((select public.mi_rol()) = 'mentor');

-- =====================================================================
-- DESPUÉS DE EJECUTAR ESTE ARCHIVO
-- =====================================================================
-- 1. Entra a la guía con TU cuenta de GitHub (se crea tu perfil).
-- 2. Vuelve al SQL Editor y conviértete en mentor (cambia TU_USUARIO):
-- update public.perfiles set rol = 'mentor' where usuario_github = 'TU_USUARIO';
-- 3. Cuando Salomón entre por primera vez, apruébalo desde tu panel de
-- mentor o con:
-- update public.perfiles set rol = 'estudiante' where usuario_github = 'USUARIO_DE_SALOMON';
-- =====================================================================
