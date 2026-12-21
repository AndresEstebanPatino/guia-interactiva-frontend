const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("Inventario de alertas por página (Entrega 2 del sistema de alertas)", () => {
  it("proyecto.html (bloqueo de entrega): con clases faltantes hay aviso arriba y NO existe el formulario; con todas vistas existe deshabilitado hasta confirmar", async () => {
    // 1. Estudiante en m0 con clases faltantes → aviso arriba del todo y SIN formulario en el DOM
    const entBloq = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m0",
      incluirVistaProyectos: true
    });
    const htmlBloq = entBloq.document.getElementById("contenido-principal").innerHTML;
    assert.ok(
      htmlBloq.includes("Todavía no puedes entregar este proyecto. Primero termina las clases del módulo: llevas 0 de 9."),
      "Debe mostrar el aviso de bloqueo arriba del todo con X de Y"
    );
    assert.ok(htmlBloq.includes("Ir a la siguiente clase pendiente →"), "Debe incluir botón a la siguiente clase pendiente");
    assert.ok(
      htmlBloq.indexOf("Todavía no puedes entregar este proyecto") < htmlBloq.indexOf("Enunciado del proyecto"),
      "El aviso de bloqueo debe aparecer ANTES del enunciado"
    );
    assert.equal(
      htmlBloq.includes('id="formulario-proyecto-entrega"'),
      false,
      "Cuando faltan clases, el formulario NO debe existir en el DOM"
    );

    // 2. Estudiante en m0 con TODAS las clases requeridas vistas → formulario EXISTE y botón deshabilitado hasta confirmar
    const vistasReqM0 = {};
    ["m0-c00", "m0-c01", "m0-c02", "m0-c03", "m0-c04", "m0-c05", "m0-c06", "m0-c07", "m0-c09"].forEach((id) => {
      vistasReqM0[id] = true;
    });
    const entListo = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m0",
      incluirVistaProyectos: true,
      localStorageInicial: {
        "rutaFrontend.progreso.v1.est-1": JSON.stringify({
          version: 1,
          modulos: { m0: { clasesVistas: vistasReqM0 } },
          fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
        })
      }
    });
    const htmlListo = entListo.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlListo.includes('id="formulario-proyecto-entrega"'), "Cuando ya no faltan clases, el formulario sí existe");
    assert.match(htmlListo, /id="boton-enviar-proyecto"[^>]*disabled/, "El botón sigue deshabilitado hasta marcar la confirmación");
    assert.ok(htmlListo.includes("Confirmo que vi todas las clases y que mi proyecto cumple la lista de comprobación"));

    // 3. En proyectos.html muestra etiqueta "🔒 Faltan 9 clases" en ámbar
    const entProys = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyectos",
      incluirVistaProyectos: true
    });
    const htmlProys = entProys.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlProys.includes("🔒 Faltan 9 clases"), "proyectos.html debe mostrar '🔒 Faltan 9 clases'");
  });

  it("portada (index.html): estudiante ve avisos de cambios pedidos, mensajes nuevos y proyecto listo; mentor ve resumen de alertas", async () => {
    const vistasReqM0 = {};
    ["m0-c00", "m0-c01", "m0-c02", "m0-c03", "m0-c04", "m0-c05", "m0-c06", "m0-c07", "m0-c09", "m0-c10", "m0-c11", "m0-c12", "m0-c13"].forEach((id) => {
      vistasReqM0[id] = true;
    });
    const vistasReqM0e = {};
    ["m0e-c01", "m0e-c02", "m0e-c03", "m0e-c04", "m0e-c05", "m0e-c06", "m0e-c07", "m0e-c08", "m0e-c09"].forEach((id) => {
      vistasReqM0e[id] = true;
    });

    const entEst = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "inicio",
      localStorageInicial: {
        "rutaFrontend.progreso.v1.est-1": JSON.stringify({
          version: 1,
          modulos: {
            m0: { clasesVistas: vistasReqM0 },
            m0e: { clasesVistas: vistasReqM0e }
          },
          fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
        })
      },
      tablas: {
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "cambios", comentario_mentor: "Agrega tu bio", version: 1, enviada_en: "2026-12-20T10:00:00Z" }
        ],
        mensajes_entrega: [
          { id: 1, estudiante_id: "est-1", modulo_id: "m0", autor_id: "mentor-1", texto: "Revisa esto", creado_en: "2026-12-21T10:00:00Z" }
        ]
      }
    });
    await entEst.esperarMicrotareas(60);
    const htmlEst = entEst.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlEst.includes("Tu mentor te pidió cambios en"), "Portada estudiante debe avisar entregas en cambios");
    assert.ok(htmlEst.includes("Tienes 1 mensaje nuevo de tu mentor") || htmlEst.includes("Tienes 1 mensajes nuevos de tu mentor"), "Portada estudiante debe avisar mensajes sin leer");
    assert.ok(htmlEst.includes("Listo para entregar"), "Portada estudiante debe mostrar aviso info de proyecto listo para entregar");

    // Portada mentor
    const hace5Dias = new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString();
    const entMentor = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "inicio",
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor", creado_en: hace5Dias },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: hace5Dias },
          { id: "pend-1", usuario_github: "sofia", nombre: "Sofía", rol: "pendiente", creado_en: hace5Dias }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: hace5Dias }
        ]
      }
    });
    await entMentor.esperarMicrotareas(60);
    const htmlMentor = entMentor.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlMentor.includes("por revisar"), "Portada mentor debe mostrar entregas por revisar");
    assert.ok(htmlMentor.includes("espera aprobación") || htmlMentor.includes("esperan aprobación"));
    assert.ok(htmlMentor.includes("más de 3 días sin actividad"));
  });

  it("modulo.html, competencias.html y mentor.html muestran los avisos clave del inventario", async () => {
    // 1. modulo.html: clase opcional muestra aviso info + CONSTRUYE muestra "🔒 Te faltan N clases"
    const entOpcional = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c08",
      incluirRenderModulo: true
    });
    const htmlOp = entOpcional.document.getElementById("contenido-principal").innerHTML;
    assert.ok(
      htmlOp.includes("Esta clase es opcional: no cuenta para tu progreso"),
      "Clase opcional debe mostrar aviso info"
    );

    // 2. competencias.html: estudiante sin validaciones ve info con enlace a Proyectos
    const entComp = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "competencias"
    });
    await entComp.esperarMicrotareas(50);
    const htmlComp = entComp.document.getElementById("contenido-principal").innerHTML;
    assert.ok(
      htmlComp.includes("Tus competencias se validan cuando tu mentor revisa tus proyectos"),
      "competencias.html sin validaciones debe mostrar aviso info"
    );

    // 3. mentor.html: al abrir entrega enviada muestra info "La entrega pasó a En revisión", y en ficha muestra aviso >5 días en cambios
    const hace7Dias = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const entMentorEnt = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      search: "?estudiante=est-1&proyecto=m0",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor", creado_en: hace7Dias },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: hace7Dias }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: hace7Dias, actualizado_en: hace7Dias }
        ]
      }
    });
    await entMentorEnt.esperarMicrotareas(60);
    const htmlMEnt = entMentorEnt.document.getElementById("contenido-principal").innerHTML;
    assert.ok(
      htmlMEnt.includes("La entrega pasó a En revisión: el estudiante ya lo sabe"),
      "Al pasar una entrega enviada a en_revision debe mostrar el aviso info"
    );

    const entFicha = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      search: "?estudiante=est-1",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor", creado_en: hace7Dias },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: hace7Dias }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "cambios", version: 1, enviada_en: hace7Dias, actualizado_en: hace7Dias }
        ]
      }
    });
    await entFicha.esperarMicrotareas(60);
    const htmlFicha = entFicha.document.getElementById("contenido-principal").innerHTML;
    assert.ok(
      htmlFicha.includes("más de 5 días"),
      "En la ficha del estudiante debe avisar si tiene una entrega en cambios hace más de 5 días"
    );
  });
});
