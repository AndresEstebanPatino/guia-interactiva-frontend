const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { cargarRuta, construirSql } = require("../../scripts/generar-seed-mentor");

function extraerBloquesJson(sql) {
  const bloques = [];
  const regex = /values\s*\('([^']+)',\s*\$json\$\r?\n([\s\S]*?)\r?\n\$json\$::jsonb\)/g;
  let match;
  while ((match = regex.exec(sql)) !== null) {
    bloques.push({ moduloId: match[1], jsonTexto: match[2] });
  }
  return bloques;
}

describe("scripts/generar-seed-mentor.js — generación segura del seed SQL", () => {
  it("produce 8 inserts con dollar-quoting $json$ y on conflict a partir de data/ruta.js", () => {
    const ruta = cargarRuta();
    const sql = construirSql(ruta);

    const inserts = sql.match(/insert into public\.contenido_mentor/g) || [];
    assert.equal(inserts.length, 8, "Debe producir exactamente 8 inserts (uno por módulo)");

    const conflictos = sql.match(/on conflict \(modulo_id\) do update set datos = excluded\.datos;/g) || [];
    assert.equal(conflictos.length, 8, "Cada insert debe usar on conflict idempotente");

    const bloques = extraerBloquesJson(sql);
    assert.equal(bloques.length, 8, "Cada insert debe usar dollar-quoting $json$ ... $json$::jsonb");

    for (const bloque of bloques) {
      const parsed = JSON.parse(bloque.jsonTexto);
      assert.ok(parsed.mentor && typeof parsed.mentor === "object");
      assert.ok(Array.isArray(parsed.mentor.revisar));
      assert.ok(Array.isArray(parsed.mentor.erroresComunes));
      assert.ok(Array.isArray(parsed.mentor.preguntasParaLaRevision));
      assert.ok(parsed.soluciones && typeof parsed.soluciones === "object");
    }
  });

  it("sobrevive a solucionMentor con acentos graves (backticks), comillas y ${...}", () => {
    const codigoPeligroso = [
      "const saludo = `Hola ${nombre}, 'café' de \"Pereira\"`;",
      "const html = `<div data-x=\"${valor}\">O'Connor</div>`;",
      "console.log(`${1 + 1} === '2'`);"
    ].join("\n");

    const rutaSintetica = {
      modulos: [
        {
          id: "m4",
          semana: "5",
          titulo: "JS prueba",
          practica: [{ id: "m4-p1", solucionMentor: codigoPeligroso }],
          mentor: {
            revisar: ["Usa `const` y 'template literals'"],
            erroresComunes: ['Mezclar "comillas" con `backticks`'],
            preguntasParaLaRevision: ["¿Qué imprime `${x}`?"]
          }
        }
      ]
    };

    const sql = construirSql(rutaSintetica);
    const bloques = extraerBloquesJson(sql);
    assert.equal(bloques.length, 1);

    const parsed = JSON.parse(bloques[0].jsonTexto);
    assert.equal(parsed.soluciones["m4-p1"], codigoPeligroso);
    assert.equal(parsed.mentor.revisar[0], "Usa `const` y 'template literals'");
    assert.equal(parsed.mentor.preguntasParaLaRevision[0], "¿Qué imprime `${x}`?");
  });
});
