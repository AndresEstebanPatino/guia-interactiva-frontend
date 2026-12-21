/**
 * Genera supabase/seed-contenido-mentor.sql a partir de data/ruta.js.
 *
 * Uso (sin dependencias externas, solo Node.js):
 *   node scripts/generar-seed-mentor.js
 *
 * ¿Por qué usamos dollar-quoting ($json$ ... $json$)?
 * Porque las soluciones de referencia contienen comillas simples, dobles y
 * acentos graves (backticks). Con $json$ ... $json$ Postgres lee el JSON
 * tal cual sin necesidad de escapar comillas una por una.
 *
 * Nota: supabase/seed-contenido-mentor.sql está en .gitignore para que las
 * soluciones nunca se suban al repositorio público.
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RUTA_ORIGEN = path.join(__dirname, "..", "data", "ruta.js");
const RUTA_SALIDA = path.join(__dirname, "..", "supabase", "seed-contenido-mentor.sql");

function cargarRuta() {
  const codigo = fs.readFileSync(RUTA_ORIGEN, "utf8");
  const contexto = { window: {} };
  vm.runInNewContext(codigo, contexto);
  if (!contexto.window.RUTA || !Array.isArray(contexto.window.RUTA.modulos)) {
    throw new Error("No se encontró window.RUTA.modulos en data/ruta.js");
  }
  return contexto.window.RUTA;
}

function construirSql(ruta) {
  const bloques = [
    "-- =====================================================================",
    "-- RUTA FRONTEND · Seed privado de contenido_mentor (NO subir a GitHub)",
    "-- Generado automáticamente con: node scripts/generar-seed-mentor.js",
    "-- Pégalo en Supabase → SQL Editor → New query → Run.",
    "-- Se puede volver a ejecutar tantas veces como quieras (usa on conflict).",
    "-- =====================================================================",
    ""
  ];

  ruta.modulos.forEach(function (modulo) {
    const soluciones = {};
    (modulo.practica || []).forEach(function (ej) {
      if (ej.id && typeof ej.solucionMentor === "string") {
        soluciones[ej.id] = ej.solucionMentor;
      }
    });

    const mentor = modulo.mentor || {
      revisar: [],
      erroresComunes: [],
      preguntasParaLaRevision: []
    };

    const datos = {
      mentor: {
        revisar: Array.isArray(mentor.revisar) ? mentor.revisar : [],
        erroresComunes: Array.isArray(mentor.erroresComunes) ? mentor.erroresComunes : [],
        preguntasParaLaRevision: Array.isArray(mentor.preguntasParaLaRevision)
          ? mentor.preguntasParaLaRevision
          : []
      },
      soluciones: soluciones
    };

    const jsonTexto = JSON.stringify(datos, null, 2);
    if (jsonTexto.indexOf("$json$") !== -1) {
      throw new Error("El JSON del módulo " + modulo.id + " contiene la secuencia $json$");
    }

    bloques.push("-- Módulo " + modulo.id + " · Semana " + modulo.semana + " (" + modulo.titulo + ")");
    bloques.push("insert into public.contenido_mentor (modulo_id, datos)");
    bloques.push("values ('" + modulo.id + "', $json$");
    bloques.push(jsonTexto);
    bloques.push("$json$::jsonb)");
    bloques.push("on conflict (modulo_id) do update set datos = excluded.datos;");
    bloques.push("");
  });

  return bloques.join("\n");
}

function ejecutar() {
  const ruta = cargarRuta();
  const sql = construirSql(ruta);
  fs.mkdirSync(path.dirname(RUTA_SALIDA), { recursive: true });
  fs.writeFileSync(RUTA_SALIDA, sql, "utf8");
  console.log("Generado:", RUTA_SALIDA, "(" + ruta.modulos.length + " módulos)");
}

if (require.main === module) {
  ejecutar();
}

module.exports = {
  cargarRuta: cargarRuta,
  construirSql: construirSql,
  ejecutar: ejecutar
};
