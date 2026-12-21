-- =====================================================================
--  RUTA FRONTEND · Pruebas de la migración 002 (entregas, chat y
--  validaciones). Supabase → SQL Editor → pega TODO → Run.
--  Usa usuarios FALSOS y los borra al final: tus datos no se tocan.
--  Todas las filas del informe deben salir con ok = true.
-- =====================================================================
begin;

drop table if exists pg_temp.resultados_finales;
create temp table resultados_finales (n int, prueba text, ok boolean, detalle text);

create schema pruebas_ruta;
create table pruebas_ruta.resultados (n int, prueba text, ok boolean, detalle text);
grant usage on schema pruebas_ruta to authenticated;
grant insert, select on pruebas_ruta.resultados to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
  ('b0000000-0000-4000-8000-000000000001', 'mentor@prueba.local', '{"user_name":"prueba-mentor"}'),
  ('b0000000-0000-4000-8000-000000000002', 'est-a@prueba.local',  '{"user_name":"prueba-estudiante-a"}'),
  ('b0000000-0000-4000-8000-000000000003', 'est-b@prueba.local',  '{"user_name":"prueba-estudiante-b"}');
update public.perfiles set rol = 'mentor'     where id = 'b0000000-0000-4000-8000-000000000001';
update public.perfiles set rol = 'estudiante' where id in ('b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000003');

set local role authenticated;

-- ===== Estudiante A entrega y escribe =====
set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-000000000002","role":"authenticated"}';

insert into public.entregas (estudiante_id, modulo_id, url_repo, url_demo, mensaje, estado, comentario_mentor, version)
values ('b0000000-0000-4000-8000-000000000002', 'm2', 'https://github.com/a/todo-sobre', 'https://a.github.io/todo-sobre/', 'Hola profe, aquí va', 'aprobada', 'me apruebo', 99);
insert into pruebas_ruta.resultados
select 1, 'Primera entrega: estado enviada, versión 1, sin comentario del mentor',
       estado = 'enviada' and version = 1 and comentario_mentor is null,
       'estado=' || estado || ', version=' || version
from public.entregas where estudiante_id = 'b0000000-0000-4000-8000-000000000002';

do $$ begin
  insert into public.entregas (estudiante_id, modulo_id, url_repo)
  values ('b0000000-0000-4000-8000-000000000002', 'm3', 'http://inseguro.com');
  insert into pruebas_ruta.resultados values (2, 'Rechaza enlaces que no son https', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (2, 'Rechaza enlaces que no son https', true, sqlerrm);
end $$;

insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
values ('b0000000-0000-4000-8000-000000000002', 'm2', 'b0000000-0000-4000-8000-000000000002', '¿Puedo usar Google Fonts?');
insert into pruebas_ruta.resultados values (3, 'Estudiante escribe en su conversación', true, 'ok');

do $$ begin
  insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
  values ('b0000000-0000-4000-8000-000000000002', 'm2', 'b0000000-0000-4000-8000-000000000001', 'Firmo como el mentor');
  insert into pruebas_ruta.resultados values (4, 'Estudiante NO puede escribir haciéndose pasar por el mentor', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (4, 'Estudiante NO puede escribir haciéndose pasar por el mentor', true, sqlerrm);
end $$;

do $$ begin
  insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
  values ('b0000000-0000-4000-8000-000000000003', 'm2', 'b0000000-0000-4000-8000-000000000002', 'Me meto en el chat de B');
  insert into pruebas_ruta.resultados values (5, 'Estudiante NO escribe en la conversación de otro', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (5, 'Estudiante NO escribe en la conversación de otro', true, sqlerrm);
end $$;

do $$ begin
  insert into public.validaciones_competencia (estudiante_id, modulo_id, competencia_id, nivel, validada)
  values ('b0000000-0000-4000-8000-000000000002', 'm2', 'c2', 'destacado', true);
  insert into pruebas_ruta.resultados values (6, 'Estudiante NO puede validarse competencias', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (6, 'Estudiante NO puede validarse competencias', true, sqlerrm);
end $$;

-- ===== Mentor revisa =====
set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}';

update public.entregas set estado = 'cambios', comentario_mentor = 'Faltan los alt', url_repo = 'https://hackeado.com'
where estudiante_id = 'b0000000-0000-4000-8000-000000000002' and modulo_id = 'm2';
insert into pruebas_ruta.resultados
select 7, 'Mentor cambia el estado pero NO los enlaces del estudiante',
       estado = 'cambios' and url_repo = 'https://github.com/a/todo-sobre',
       'estado=' || estado || ', repo=' || url_repo
from public.entregas where estudiante_id = 'b0000000-0000-4000-8000-000000000002' and modulo_id = 'm2';

insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
values ('b0000000-0000-4000-8000-000000000002', 'm2', 'b0000000-0000-4000-8000-000000000001', 'Sí, puedes usar Google Fonts. Revisa los alt de las imágenes.');
insert into public.validaciones_competencia (estudiante_id, modulo_id, competencia_id, nivel, validada, comentario) values
  ('b0000000-0000-4000-8000-000000000002', 'm2', 'c2', 'logrado', true, 'Buena semántica'),
  ('b0000000-0000-4000-8000-000000000002', 'm2', 'c8', 'enDesarrollo', false, 'Falta el README');
insert into pruebas_ruta.resultados
select 8, 'Mentor lee la conversación completa', count(*) = 2, count(*) || ' mensajes'
from public.mensajes_entrega where estudiante_id = 'b0000000-0000-4000-8000-000000000002';

-- ===== Estudiante A reenvía y lee =====
set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-000000000002","role":"authenticated"}';

update public.entregas set url_demo = 'https://a.github.io/todo-sobre/v2', mensaje = 'Ya agregué los alt'
where estudiante_id = 'b0000000-0000-4000-8000-000000000002' and modulo_id = 'm2';
insert into pruebas_ruta.resultados
select 9, 'Reenvío: versión 2, vuelve a enviada y conserva el comentario del mentor',
       version = 2 and estado = 'enviada' and comentario_mentor = 'Faltan los alt',
       'version=' || version || ', estado=' || estado || ', comentario=' || coalesce(comentario_mentor, '(vacío)')
from public.entregas where estudiante_id = 'b0000000-0000-4000-8000-000000000002' and modulo_id = 'm2';

insert into pruebas_ruta.resultados
select 10, 'Estudiante ve sus validaciones de competencia', count(*) = 2, count(*) || ' validaciones'
from public.validaciones_competencia;

update public.mensajes_entrega set texto = 'editado' where estudiante_id = 'b0000000-0000-4000-8000-000000000002';
insert into pruebas_ruta.resultados
select 11, 'Los mensajes no se pueden editar', bool_and(texto <> 'editado'), count(*) || ' mensajes intactos'
from public.mensajes_entrega;

insert into public.lecturas_entrega (usuario_id, estudiante_id, modulo_id)
values ('b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'm2');
insert into pruebas_ruta.resultados values (12, 'Estudiante guarda hasta dónde leyó', true, 'ok');

-- ===== Estudiante B no ve nada de A =====
set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-000000000003","role":"authenticated"}';
insert into pruebas_ruta.resultados
select 13, 'Otro estudiante NO ve entregas, mensajes ni validaciones ajenas',
       (select count(*) from public.entregas) = 0
       and (select count(*) from public.mensajes_entrega) = 0
       and (select count(*) from public.validaciones_competencia) = 0,
       'entregas=' || (select count(*) from public.entregas)
       || ', mensajes=' || (select count(*) from public.mensajes_entrega)
       || ', validaciones=' || (select count(*) from public.validaciones_competencia);

-- ===== Informe y limpieza =====
reset role;
insert into pg_temp.resultados_finales select * from pruebas_ruta.resultados;
delete from auth.users where id::text like 'b0000000-0000-4000-8000-00000000000_';
drop schema pruebas_ruta cascade;
commit;

select n, prueba, ok, detalle from pg_temp.resultados_finales order by n;
