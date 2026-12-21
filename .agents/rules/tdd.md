---
trigger: always_on
---

# Reglas de trabajo del proyecto (TDD y arquitectura)

## Flujo TDD obligatorio
Para cada cambio de lógica:
1. Escribe primero el test que falla y muéstramelo en rojo.
2. Escribe el código mínimo para que pase.
3. Refactoriza con los tests en verde.

No marques una tarea como terminada si `npm test` falla.

## Arquitectura y seguridad
- La guía es 100 % HTML, CSS y JavaScript vanilla sin build ni dependencias en `package.json`. El sitio servido al navegador nunca carga archivos de `tests/`.
- Los tests corren con `node --test` y `node:assert/strict` (cero dependencias) y nunca llaman al Supabase real: usan `tests/helpers/supabase-falso.js`.
- En el frontend (`js/config.js`) solo van la URL pública de Supabase y la publishable key; nunca `secret key` ni `service_role`.
- No modifiques `supabase/schema.sql` sin aprobación explícita.
- Tono: español de Colombia ("tú", nunca "vosotros" ni conjugaciones de España). Código legible y comentado como material de estudio para un estudiante de 10.º grado.
