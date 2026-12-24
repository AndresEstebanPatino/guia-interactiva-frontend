-- =====================================================================
--  RUTA FRONTEND · Pruebas de la migración 005 (chat directo)
--  Supabase → SQL Editor → pega TODO → Run. Usuarios FALSOS que se
--  borran al final. Todas las filas deben salir con ok = true.
-- =====================================================================
begin;

drop table if exists pg_temp.resultados_finales;
create temp table resultados_finales (n int, prueba text, ok boolean, detalle text);

create schema pruebas_ruta;
create table pruebas_ruta.resultados (n int, prueba text, ok boolean, detalle text);
grant usage on schema pruebas_ruta to authenticated;
grant insert, select on pruebas_ruta.resultados to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
  ('e0000000-0000-4000-8000-000000000001', 'mentor@prueba.local', '{"user_name":"prueba-mentor"}');
update public.perfiles set rol = 'mentor' where id = 'e0000000-0000-4000-8000-000000000001';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e0000000-0000-4000-8000-000000000002', 'est@prueba.local',  '{"user_name":"prueba-est"}'),
  ('e0000000-0000-4000-8000-000000000003', 'otro@prueba.local', '{"user_name":"prueba-otro"}'),
  ('e0000000-0000-4000-8000-000000000004', 'pend@prueba.local', '{"user_name":"prueba-pendiente"}');
update public.perfiles set rol = 'estudiante'
where id in ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000003');

set local role authenticated;

-- ===== Mentor inicia la conversación directa =====
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}';
insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
values ('e0000000-0000-4000-8000-000000000002', 'directo', 'e0000000-0000-4000-8000-000000000001', '¡Hola! ¿Cómo vas con la instalación?');
insert into pruebas_ruta.resultados values (1, 'Mentor puede iniciar un chat directo', true, 'ok');

do $$ begin
  insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
  values ('e0000000-0000-4000-8000-000000000002', 'cualquier-cosa', 'e0000000-0000-4000-8000-000000000001', 'x');
  insert into pruebas_ruta.resultados values (2, 'Solo se aceptan hilos válidos (m0…m7, m0e, directo)', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (2, 'Solo se aceptan hilos válidos (m0…m7, m0e, directo)', true, sqlerrm);
end $$;

-- ===== Estudiante responde y recibe =====
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}';
insert into pruebas_ruta.resultados
select 3, 'Estudiante recibe "mensaje directo" con enlace a mensajes.html',
       count(*) = 1 and bool_and(enlace = 'mensajes.html' and modulo_id is null), coalesce(string_agg(titulo, ''), '(nada)')
from public.notificaciones where tipo = 'mensaje_nuevo';

insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
values ('e0000000-0000-4000-8000-000000000002', 'directo', 'e0000000-0000-4000-8000-000000000002', 'Bien, ya instalé VS Code');
insert into pruebas_ruta.resultados
select 4, 'Estudiante ve su conversación directa completa', count(*) = 2, count(*) || ' mensajes'
from public.mensajes_entrega where modulo_id = 'directo';

do $$ begin
  insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
  values ('e0000000-0000-4000-8000-000000000003', 'directo', 'e0000000-0000-4000-8000-000000000002', 'Hola, otro');
  insert into pruebas_ruta.resultados values (5, 'Estudiante NO puede escribir en el chat directo de otro estudiante', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (5, 'Estudiante NO puede escribir en el chat directo de otro estudiante', true, sqlerrm);
end $$;

update public.mensajes_entrega set texto = 'editado' where modulo_id = 'directo';
insert into pruebas_ruta.resultados
select 6, 'Los mensajes directos no se pueden editar', bool_and(texto <> 'editado'), count(*) || ' intactos'
from public.mensajes_entrega where modulo_id = 'directo';

insert into public.lecturas_entrega (usuario_id, estudiante_id, modulo_id)
values ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002', 'directo');
insert into pruebas_ruta.resultados values (7, 'Se guarda hasta dónde leyó el chat directo', true, 'ok');

-- ===== Mentor recibe =====
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}';
insert into pruebas_ruta.resultados
select 8, 'Mentor recibe "mensaje directo" con enlace a su panel',
       count(*) = 1 and bool_and(enlace like 'mentor.html?estudiante=%&chat=directo'), coalesce(string_agg(titulo, ''), '(nada)')
from public.notificaciones where tipo = 'mensaje_nuevo' and estudiante_id = 'e0000000-0000-4000-8000-000000000002';

-- ===== Otro estudiante no ve nada =====
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}';
insert into pruebas_ruta.resultados
select 9, 'Otro estudiante NO ve el chat directo ajeno', count(*) = 0, count(*) || ' mensajes visibles'
from public.mensajes_entrega;

-- ===== Pendiente no puede escribir =====
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000004","role":"authenticated"}';
do $$ begin
  insert into public.mensajes_entrega (estudiante_id, modulo_id, autor_id, texto)
  values ('e0000000-0000-4000-8000-000000000004', 'directo', 'e0000000-0000-4000-8000-000000000004', 'Hola');
  insert into pruebas_ruta.resultados values (10, 'Un usuario pendiente NO puede escribir', false, 'Se permitió');
exception when others then
  insert into pruebas_ruta.resultados values (10, 'Un usuario pendiente NO puede escribir', true, sqlerrm);
end $$;

reset role;
insert into pg_temp.resultados_finales select * from pruebas_ruta.resultados;
delete from auth.users where id::text like 'e0000000-0000-4000-8000-00000000000_';
drop schema pruebas_ruta cascade;
commit;

select n, prueba, ok, detalle from pg_temp.resultados_finales order by n;
