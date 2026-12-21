const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("data/ruta.js — integridad de los datos de la ruta", () => {
  it("los IDs de módulos y de ejercicios son únicos en toda la ruta", async () => {
    const { window } = await crearEntorno({ scripts: ["data/ruta.js"] });
    const ruta = window.RUTA;

    assert.ok(ruta && Array.isArray(ruta.modulos), "window.RUTA.modulos debe existir");
    assert.equal(ruta.modulos.length, 9, "La ruta debe tener 9 módulos (m0, m0e y m1 a m7)");
    assert.deepEqual(
      Array.from(ruta.modulos, (m) => m.id),
      ["m0", "m0e", "m1", "m2", "m3", "m4", "m5", "m6", "m7"],
      "El orden exacto de módulos debe ser m0, m0e, m1..m7"
    );

    const idsModulos = new Set();
    const idsEjercicios = new Set();

    for (const modulo of ruta.modulos) {
      assert.ok(modulo.id && typeof modulo.id === "string", "Cada módulo debe tener id");
      assert.equal(idsModulos.has(modulo.id), false, `ID de módulo duplicado: ${modulo.id}`);
      idsModulos.add(modulo.id);

      for (const ejercicio of modulo.practica || []) {
        assert.ok(ejercicio.id && typeof ejercicio.id === "string", `Ejercicio sin id en ${modulo.id}`);
        assert.equal(
          idsEjercicios.has(ejercicio.id),
          false,
          `ID de ejercicio duplicado: ${ejercicio.id}`
        );
        idsEjercicios.add(ejercicio.id);
      }
    }
  });

  it("toda competencia usada en módulos y rúbricas existe en RUTA.competencias", async () => {
    const { window } = await crearEntorno({ scripts: ["data/ruta.js"] });
    const ruta = window.RUTA;
    const competenciasValidas = new Set((ruta.competencias || []).map((c) => c.id));

    assert.ok(competenciasValidas.size >= 8, "Debe haber al menos 8 competencias definidas");

    for (const modulo of ruta.modulos) {
      for (const compId of modulo.competencias || []) {
        assert.ok(
          competenciasValidas.has(compId),
          `Módulo ${modulo.id} referencia una competencia inexistente: ${compId}`
        );
      }

      for (const criterio of modulo.rubrica || []) {
        assert.ok(
          competenciasValidas.has(criterio.competencia),
          `Rúbrica de ${modulo.id} referencia competencia inexistente: ${criterio.competencia}`
        );
      }
    }
  });

  it("cada criterio de rúbrica tiene los 4 niveles con texto no vacío", async () => {
    const { window } = await crearEntorno({ scripts: ["data/ruta.js"] });
    const nivelesRequeridos = ["inicial", "enDesarrollo", "logrado", "destacado"];

    for (const modulo of window.RUTA.modulos) {
      assert.ok(Array.isArray(modulo.rubrica) && modulo.rubrica.length > 0, `${modulo.id} debe tener rúbrica`);

      modulo.rubrica.forEach((criterio, indice) => {
        assert.ok(criterio.criterio && criterio.criterio.trim().length > 0, `${modulo.id} criterio ${indice} sin título`);
        assert.ok(criterio.niveles && typeof criterio.niveles === "object", `${modulo.id} criterio ${indice} sin niveles`);

        for (const nivel of nivelesRequeridos) {
          const texto = criterio.niveles[nivel];
          assert.ok(
            typeof texto === "string" && texto.trim().length > 0,
            `${modulo.id} criterio ${indice} no tiene descripción en nivel "${nivel}"`
          );
        }
      });
    }
  });

  it("ningún recurso ni descarga tiene url vacía", async () => {
    const { window } = await crearEntorno({ scripts: ["data/ruta.js"] });

    for (const modulo of window.RUTA.modulos) {
      for (const recurso of modulo.explora || []) {
        assert.ok(
          typeof recurso.url === "string" && recurso.url.trim().length > 0,
          `Recurso "${recurso.titulo}" en ${modulo.id} tiene url vacía`
        );
      }

      for (const descarga of modulo.descargas || []) {
        assert.ok(
          typeof descarga.url === "string" && descarga.url.trim().length > 0,
          `Descarga "${descarga.nombre}" en ${modulo.id} tiene url vacía`
        );
      }
    }
  });

  it("después de S6, ningún módulo contiene solucionMentor ni mentor en data/ruta.js", async () => {
      const { window } = await crearEntorno({ scripts: ["data/ruta.js"] });

      for (const modulo of window.RUTA.modulos) {
        assert.equal(
          Object.prototype.hasOwnProperty.call(modulo, "mentor"),
          false,
          `El módulo ${modulo.id} todavía contiene el campo público "mentor"`
        );

        for (const ejercicio of modulo.practica || []) {
          assert.equal(
            Object.prototype.hasOwnProperty.call(ejercicio, "solucionMentor"),
            false,
            `El ejercicio ${ejercicio.id} todavía contiene "solucionMentor"`
          );
        }
      }
    }
  );
});
