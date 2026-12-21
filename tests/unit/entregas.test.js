const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("Entregas — validación de URLs y upsert protegido por trigger", () => {
  it("valida URLs de Pull Request (acepta GitHub con /pull/ y rechaza http, otros dominios o sin /pull/)", async () => {
    const { window } = await crearEntorno({
      rol: "estudiante",
      pagina: "modulo",
      search: "?id=m1",
      incluirRenderModulo: true
    });
    const { esUrlPullRequestValida } = window.RENDER_MODULO;

    // Válidas
    assert.equal(esUrlPullRequestValida("https://github.com/u/r/pull/12"), true);
    assert.equal(esUrlPullRequestValida("  https://github.com/salomon/mi-bitacora/pull/1  "), true);

    // Inválidas
    assert.equal(esUrlPullRequestValida("http://github.com/u/r/pull/12"), false);
    assert.equal(esUrlPullRequestValida("https://gitlab.com/u/r/pull/12"), false);
    assert.equal(esUrlPullRequestValida("https://github.com/u/r"), false);
    assert.equal(esUrlPullRequestValida("https://github.com/u/r/issues/12"), false);
    assert.equal(esUrlPullRequestValida(""), false);
    assert.equal(esUrlPullRequestValida(null), false);
  });

  it("valida URLs de demo (opcional; si viene informada, debe empezar por https://)", async () => {
    const { window } = await crearEntorno({
      rol: "estudiante",
      pagina: "modulo",
      search: "?id=m1",
      incluirRenderModulo: true
    });
    const { esUrlDemoValida } = window.RENDER_MODULO;

    assert.equal(esUrlDemoValida(""), true);
    assert.equal(esUrlDemoValida("   "), true);
    assert.equal(esUrlDemoValida("https://salomon.github.io/proyecto-pereira/"), true);

    assert.equal(esUrlDemoValida("http://salomon.github.io/proyecto-pereira/"), false);
    assert.equal(esUrlDemoValida("javascript:alert(1)"), false);
    assert.equal(esUrlDemoValida("salomon.github.io/proyecto"), false);
  });

  it("el upsert de entregas usa onConflict exacto y nunca envía estado ni comentario_mentor", async () => {
    const { window, supabaseFalso } = await crearEntorno({ rol: "estudiante" });
    supabaseFalso.limpiarLlamadas();

    const res = await window.APP.guardarEntregaModulo(
      "m1",
      "https://github.com/salomon/mi-bitacora/pull/1",
      "https://salomon.github.io/mi-bitacora/"
    );

    assert.equal(res.error, null);

    const llamada = supabaseFalso.llamadas.find(
      (c) => c.tabla === "entregas" && c.operacion === "upsert"
    );
    assert.ok(llamada, "Debe hacer upsert en la tabla entregas");
    assert.equal(llamada.onConflict, "estudiante_id,modulo_id");
    assert.equal(llamada.datos.estudiante_id, "usr-prueba-1");
    assert.equal(llamada.datos.modulo_id, "m1");
    assert.equal(llamada.datos.url_pr, "https://github.com/salomon/mi-bitacora/pull/1");
    assert.equal(llamada.datos.url_demo, "https://salomon.github.io/mi-bitacora/");

    // Campos exclusivos del trigger/mentor: jamás deben viajar desde el cliente
    assert.equal("estado" in llamada.datos, false, "No debe enviar estado");
    assert.equal("comentario_mentor" in llamada.datos, false, "No debe enviar comentario_mentor");
    assert.equal("actualizado_en" in llamada.datos, false, "No debe enviar actualizado_en");
  });
});
