-- =====================================================================
--  RUTA FRONTEND · Migración 005 · Chat directo mentor ↔ estudiante
--  Supabase → SQL Editor → New query → Run (se puede repetir).
--  Requiere las migraciones 002 y 004.
-- ---------------------------------------------------------------------
--  El chat directo reutiliza la tabla mensajes_entrega con un hilo
--  especial por estudiante: modulo_id = 'directo'. Así hereda todo lo
--  que ya funciona y está probado:
--   - Reglas RLS: el estudiante solo ve y escribe en su hilo; el mentor
--     en todos; nadie escribe como otra persona.
--   - Mensajes que no se pueden editar ni borrar (quedan como registro).
--   - Tiempo real, lecturas (no leídos) y notificaciones.
--  Lo único que cambia: el hilo 'directo' se acepta como válido y sus
--  notificaciones llevan a la página de mensajes, no a un proyecto.
-- =====================================================================

-- 1. Solo se aceptan hilos de módulos (m0, m0e, m1…) o el hilo 'directo'.
alter table public.mensajes_entrega drop constraint if exists mensajes_entrega_hilo_valido;
alter table public.mensajes_entrega add constraint mensajes_entrega_hilo_valido
  check (modulo_id ~ '^(m[0-9]+e?|directo)$');

alter table public.lecturas_entrega drop constraint if exists lecturas_entrega_hilo_valido;
alter table public.lecturas_entrega add constraint lecturas_entrega_hilo_valido
  check (modulo_id ~ '^(m[0-9]+e?|directo)$');

-- 2. Notificaciones: el hilo directo enlaza a la bandeja de mensajes.
create or replace function public.notificar_mensaje()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_directo boolean := (new.modulo_id = 'directo');
begin
  if new.autor_id = new.estudiante_id then
    -- Escribe el estudiante → avisar a los mentores
    perform public.notificar_mentores(
      'mensaje_nuevo',
      public.alias_perfil(new.estudiante_id) ||
        case when v_directo then ' te envió un mensaje directo' else ' te escribió' end,
      left(new.texto, 140),
      case when v_directo
        then 'mentor.html?estudiante=' || new.estudiante_id || '&chat=directo'
        else 'mentor.html?estudiante=' || new.estudiante_id || '&proyecto=' || new.modulo_id
      end,
      case when v_directo then null else new.modulo_id end,
      new.estudiante_id, new.autor_id);
  else
    -- Escribe el mentor → avisar al estudiante
    insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id)
    values (new.estudiante_id, 'mensaje_nuevo',
            case when v_directo then 'Tu mentor te envió un mensaje directo' else 'Tu mentor te escribió' end,
            left(new.texto, 140),
            case when v_directo then 'mensajes.html' else 'proyecto.html?id=' || new.modulo_id end,
            case when v_directo then null else new.modulo_id end,
            new.estudiante_id);
  end if;
  return new;
end;
$$;
