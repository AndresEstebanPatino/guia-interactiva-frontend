/**
 * Configuración pública de Supabase para el frontend.
 *
 * Reemplaza los dos textos de marcador con los datos de tu proyecto en:
 * Supabase → Project Settings → API Keys
 *
 * ¿Por qué esta clave SÍ puede ir en el frontend (visible para cualquiera)?
 * Porque la "publishable key" (antes llamada "anon key") solo identifica tu
 * proyecto de Supabase y da acceso público muy limitado. Quien protege de
 * verdad tus datos, tus entregas y las soluciones del mentor son las reglas
 * RLS (Row Level Security) configuradas en la base de datos de Postgres.
 *
 * ⚠️ REGLA DE SEGURIDAD:
 * NUNCA pegues aquí la "secret key" ni la "service_role key", porque esas
 * claves se saltan todas las reglas RLS y solo deben vivir en servidores privados.
 */

const CONFIG_SUPABASE = {
  url: "https://aljcsvnpywwptagjjgib.supabase.co",
  clavePublica: "sb_publishable_wb76Usu14nlPm0qPkR4wVQ_kYcDnEzJ"
};

/**
 * Texto de expectativa mostrado al estudiante en la cabecera del chat directo.
 * Puedes editarlo libremente aquí según tu disponibilidad como mentor.
 */
const TEXTO_TIEMPO_RESPUESTA = "Tu mentor responde normalmente en menos de 24 horas";

window.CONFIG_SUPABASE = CONFIG_SUPABASE;
window.TEXTO_TIEMPO_RESPUESTA = TEXTO_TIEMPO_RESPUESTA;
