const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/progresion.js — progresión obligatoria, bloqueo de chat/entregas y atajo de m0", () => {
  it("claseDisponible y moduloDesbloqueado aplican las reglas de secuencia, opcionales y entrega previa", async () => {
    const { window } = await crearEntorno({ rol: "estudiante", uid: "est-1" });
    const P = window.PROGRESION;
    assert.ok(P, "window.PROGRESION debe existir");
    assert.equal(P.EXIGIR_ENTREGA_PARA_AVANZAR, true);
    assert.equal(P.EXIGIR_APROBACION_PARA_AVANZAR, false);

    // 1. Dentro de m0: m0-c00 está disponible; m0-c01 NO hasta ver m0-c00; m0-c08 (opcional) SÍ está disponible
    assert.equal(P.claseDisponible("m0-c00", {}), true);
    assert.equal(P.claseDisponible("m0-c01", {}), false);
    assert.equal(P.claseDisponible("m0-c08", {}), true, "Las clases opcionales están disponibles en cuanto el módulo lo está");
    assert.equal(P.claseDisponible("m0-c01", { "m0-c00": true }), true);
    assert.equal(P.claseDisponible("m0-c02", { "m0-c00": true }), false);

    // 2. moduloDesbloqueado: m0 siempre true; m0e requiere TODAS las clases no opcionales de m0 Y entrega de m0
    assert.equal(P.moduloDesbloqueado("m0", {}, {}), true);
    assert.equal(P.moduloDesbloqueado("m0e", {}, {}), false);

    const todasM0 = {};
    window.RUTA_CLASES.m0.filter((c) => !c.opcional).forEach((c) => {
      todasM0[c.id] = true;
    });
    // Con todas las clases de m0 pero sin entrega → todavía bloqueado
    assert.equal(P.moduloDesbloqueado("m0e", todasM0, {}), false);
    // Con todas las clases de m0 Y entrega enviada (no hace falta aprobada) → desbloqueado
    assert.equal(P.moduloDesbloqueado("m0e", todasM0, { m0: { estado: "enviada" } }), true);
    // Pero m1 sigue bloqueado hasta completar m0e
    assert.equal(P.moduloDesbloqueado("m1", todasM0, { m0: { estado: "enviada" } }), false);
  });

  it("URL directa modulo.html?id=m0&clase=m0-c03 bloqueada para estudiante no pinta video y enlaza a la clase pendiente", async () => {
    const ent = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c03",
      incluirRenderModulo: true
    });
    const html = ent.document.getElementById("contenido-principal").innerHTML;
    assert.equal(html.includes("youtube-nocookie.com/embed"), false, "No debe pintar el video si la clase no está disponible");
    assert.ok(html.includes("Primero termina"), "Debe mostrar aviso de bloqueo indicando qué clase terminar primero");
    assert.ok(html.includes("Bienvenido a la Ruta Frontend"), "Debe nombrar la primera clase pendiente (m0-c00)");

    // URL directa a m3 bloqueado por progresión → aviso con módulo anterior y clases/entrega faltantes
    const entM3 = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "modulo",
      search: "?id=m3&clase=m3-c05",
      incluirRenderModulo: true
    });
    const htmlM3 = entM3.document.getElementById("contenido-principal").innerHTML;
    assert.equal(htmlM3.includes("youtube-nocookie.com/embed"), false);
    assert.ok(htmlM3.includes("Este módulo se desbloquea cuando completes"), "Debe mostrar bloqueo por progresión");
    assert.ok(htmlM3.includes("entregar su proyecto"), "Debe mencionar la entrega del módulo anterior");
  });

  it("chat y entregas bloqueados en módulos no desbloqueados por progresión (proyecto.html muestra solo enunciado)", async () => {
    const ent = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m2",
      incluirVistaProyectos: true
    });
    await ent.esperarMicrotareas(50);

    const html = ent.document.getElementById("contenido-principal").innerHTML;
    assert.ok(html.includes("Enunciado del proyecto"), "Debe mostrar el enunciado para que sepa qué viene");
    assert.ok(
      html.includes("Podrás escribirle a tu mentor y entregar este proyecto cuando llegues a este módulo"),
      "Debe mostrar el aviso de bloqueo por progresión"
    );
    assert.equal(html.includes('id="formulario-proyecto-entrega"'), false, "No debe mostrar el formulario");
    assert.equal(html.includes('id="chat-formulario"'), false, "No debe mostrar el chat");

    // Función pura puedeEntregar respeta desbloqueado: false
    assert.equal(
      ent.window.PROYECTOS.puedeEntregar({
        rol: "estudiante",
        entrega: null,
        faltantes: [],
        confirmado: true,
        desbloqueado: false
      }),
      false,
      "puedeEntregar debe devolver false si el módulo no está desbloqueado"
    );

    // Intento directo de enviarEntregaProyecto en módulo bloqueado no llama a Supabase
    ent.supabaseFalso.limpiarLlamadas();
    const res = await ent.window.PROYECTOS.enviarEntregaProyecto("m2", {
      url_repo: "https://github.com/u/r",
      url_demo: "https://u.github.io/r/",
      mensaje: "Intento saltando módulos"
    });
    assert.ok(res.error, "Debe rechazar entrega en módulo no desbloqueado");
    assert.equal(
      ent.supabaseFalso.llamadas.filter((c) => c.tabla === "entregas" && c.operacion === "upsert").length,
      0
    );
  });

  it("arranque de m0: estudiante recién aprobado ve aviso 'Sí, ya las vi' y al pulsarlo marca SOLO m0-c00..m0-c06", async () => {
    const ent = await crearEntorno({
      rol: "estudiante",
      uid: "est-nuevo",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c00",
      incluirRenderModulo: true
    });
    const html = ent.document.getElementById("contenido-principal").innerHTML;
    assert.ok(
      html.includes("¿Ya leíste estas clases antes de crear tu cuenta? Márcalas como vistas para continuar"),
      "Debe mostrar el aviso de arranque de m0"
    );
    assert.ok(html.includes("Sí, ya las vi"), "Debe mostrar el botón 'Sí, ya las vi'");

    // Ejecutamos la acción del atajo
    ent.window.RENDER_MODULO.marcarClasesInicialesM0();
    const progreso = ent.window.PROGRESO.cargar();
    const vistasM0 = progreso.modulos.m0.clasesVistas;
    for (const id of ["m0-c00", "m0-c01", "m0-c02", "m0-c03", "m0-c04", "m0-c05", "m0-c06"]) {
      assert.equal(vistasM0[id], true, `${id} debe quedar marcada como vista`);
    }
    assert.notEqual(vistasM0["m0-c07"], true, "m0-c07 NO debe marcarse automáticamente");
    assert.notEqual(vistasM0["m0-c09"], true, "m0-c09 NO debe marcarse automáticamente");

    // En otro módulo (o para mentor) el aviso NO aparece
    const entMentor = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c00",
      incluirRenderModulo: true
    });
    assert.equal(
      entMentor.document.getElementById("contenido-principal").innerHTML.includes("Sí, ya las vi"),
      false,
      "El atajo de m0 solo aparece para rol estudiante"
    );
  });
});
