const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("data/proyectos.js y js/proyectos.js — entregas, competencias y chat seguro", () => {
  it("valida integridad de data/proyectos.js: competencias en RUTA, proyectos en RUTA.modulos y patrones RegExp válidos", async () => {
    const { window } = await crearEntorno({
      scripts: ["data/ruta.js", "data/proyectos.js"]
    });
    const { RUTA, RUTA_PROYECTOS } = window;

    assert.ok(RUTA_PROYECTOS && typeof RUTA_PROYECTOS === "object");

    const idsCompetencias = new Set(RUTA.competencias.map((c) => c.id));
    const idsModulos = new Set(RUTA.modulos.map((m) => m.id));
    const nivelesValidos = new Set(["inicial", "enDesarrollo", "logrado", "destacado"]);

    for (const [idProyecto, def] of Object.entries(RUTA_PROYECTOS)) {
      assert.ok(idsModulos.has(idProyecto), `Proyecto ${idProyecto} debe existir en RUTA.modulos`);
      assert.ok(Array.isArray(def.competencias) && def.competencias.length > 0);
      assert.ok(Array.isArray(def.campos) && def.campos.length > 0);

      for (const comp of def.competencias) {
        assert.ok(idsCompetencias.has(comp.id), `Competencia ${comp.id} de ${idProyecto} debe existir en RUTA.competencias`);
        assert.ok(nivelesValidos.has(comp.nivelEsperado), `Nivel esperado inválido en ${idProyecto}/${comp.id}`);
      }

      for (const campo of def.campos) {
        assert.ok(["url_repo", "url_demo", "url_pr", "mensaje"].includes(campo.columna));
        if (campo.patron) {
          assert.doesNotThrow(() => new RegExp(campo.patron), `Patrón inválido en ${idProyecto}.${campo.columna}`);
        }
      }
    }
  });

  it("validarCampoEntrega y validarEntrega cubren http, espacios, PR sin número y campos vacíos obligatorios/opcionales", async () => {
    const { window } = await crearEntorno();
    const { validarCampoEntrega, validarEntrega } = window.PROYECTOS;

    const campoPr = window.RUTA_PROYECTOS.m1.campos.find((c) => c.columna === "url_pr");
    const campoMensajeOpc = window.RUTA_PROYECTOS.m1.campos.find((c) => c.columna === "mensaje");

    // Válido con espacios alrededor (recorta espacios)
    const prConEspacios = validarCampoEntrega(campoPr, "  https://github.com/salomon/mi-bitacora/pull/12  ");
    assert.equal(prConEspacios.valido, true);
    assert.equal(prConEspacios.valorLimpio, "https://github.com/salomon/mi-bitacora/pull/12");

    // Inválidos: http://, PR sin número, vacío obligatorio
    assert.equal(validarCampoEntrega(campoPr, "http://github.com/salomon/mi-bitacora/pull/12").valido, false);
    assert.equal(validarCampoEntrega(campoPr, "https://github.com/salomon/mi-bitacora/pull/").valido, false);
    assert.equal(validarCampoEntrega(campoPr, "https://github.com/salomon/mi-bitacora/pull/abc").valido, false);
    assert.equal(validarCampoEntrega(campoPr, "   ").valido, false);

    // Opcional vacío → válido
    assert.equal(validarCampoEntrega(campoMensajeOpc, "   ").valido, true);

    // validarEntrega completo en m1
    const resMal = validarEntrega("m1", {
      url_repo: "http://github.com/salomon/mi-bitacora",
      url_demo: "",
      url_pr: "https://github.com/salomon/mi-bitacora/pull/",
      mensaje: ""
    });
    assert.equal(resMal.valida, false);
    assert.ok(resMal.errores.url_repo);
    assert.ok(resMal.errores.url_demo);
    assert.ok(resMal.errores.url_pr);
    assert.equal(resMal.errores.mensaje, undefined);

    const resBien = validarEntrega("m1", {
      url_repo: " https://github.com/salomon/mi-bitacora ",
      url_demo: "https://salomon.github.io/mi-bitacora/",
      url_pr: "https://github.com/salomon/mi-bitacora/pull/1",
      mensaje: ""
    });
    assert.equal(resBien.valida, true);
    assert.deepEqual(Object.assign({}, resBien.errores), {});
  });

  it("compararNiveles, alcanzaNivel, validadaPorDefecto, estadoProyecto y puedeVerResultado", async () => {
    const { window } = await crearEntorno();
    const {
      compararNiveles,
      alcanzaNivel,
      validadaPorDefecto,
      estadoProyecto,
      puedeVerResultado
    } = window.PROYECTOS;

    assert.ok(compararNiveles("inicial", "enDesarrollo") < 0);
    assert.ok(compararNiveles("enDesarrollo", "logrado") < 0);
    assert.ok(compararNiveles("logrado", "destacado") < 0);
    assert.equal(compararNiveles("logrado", "logrado"), 0);
    assert.ok(compararNiveles("destacado", "inicial") > 0);

    assert.equal(alcanzaNivel("logrado", "logrado"), true, "Niveles iguales deben alcanzar");
    assert.equal(alcanzaNivel("destacado", "logrado"), true);
    assert.equal(alcanzaNivel("enDesarrollo", "logrado"), false);
    assert.equal(validadaPorDefecto("logrado", "logrado"), true);
    assert.equal(validadaPorDefecto("inicial", "enDesarrollo"), false);

    assert.equal(estadoProyecto(null), "sin_entregar");
    assert.equal(estadoProyecto({ estado: "enviada" }), "enviada");
    assert.equal(estadoProyecto({ estado: "en_revision" }), "en_revision");
    assert.equal(estadoProyecto({ estado: "cambios" }), "cambios");
    assert.equal(estadoProyecto({ estado: "aprobada" }), "aprobada");

    // Regla de privacidad de evaluación parcial (ajuste #2)
    assert.equal(puedeVerResultado(null), false);
    assert.equal(puedeVerResultado({ estado: "enviada" }), false);
    assert.equal(puedeVerResultado({ estado: "en_revision" }), false);
    assert.equal(puedeVerResultado({ estado: "cambios" }), true);
    assert.equal(puedeVerResultado({ estado: "aprobada" }), true);
  });

  it("contarNoLeidos cuenta solo mensajes de otros posteriores a leidoHasta", async () => {
    const { window } = await crearEntorno();
    const { contarNoLeidos } = window.PROYECTOS;

    const mensajes = [
      { id: 1, autor_id: "mentor-1", creado_en: "2026-12-20T10:00:00Z" },
      { id: 2, autor_id: "est-1", creado_en: "2026-12-20T11:00:00Z" },
      { id: 3, autor_id: "mentor-1", creado_en: "2026-12-20T12:00:00Z" },
      { id: 4, autor_id: "mentor-1", creado_en: "2026-12-20T13:00:00Z" }
    ];

    assert.equal(contarNoLeidos(mensajes, "2026-12-20T10:30:00Z", "est-1"), 2);
    assert.equal(contarNoLeidos(mensajes, "2026-12-20T13:00:00Z", "est-1"), 0);
    assert.equal(contarNoLeidos(mensajes, null, "est-1"), 3, "Sin lectura previa cuenta todos los de otros");
    assert.equal(contarNoLeidos(mensajes, "2026-12-20T10:00:00Z", "mentor-1"), 1, "No cuenta mensajes propios");
  });

  it("balanceCompetencias y puedeAprobar manejan proyectos validados, sin validar y sin evaluar", async () => {
    const { window } = await crearEntorno();
    const { balanceCompetencias, puedeAprobar } = window.PROYECTOS;
    const { RUTA_PROYECTOS, RUTA } = window;

    const validaciones = [
      { modulo_id: "m0", competencia_id: "c1", nivel: "enDesarrollo", validada: true },
      { modulo_id: "m1", competencia_id: "c1", nivel: "destacado", validada: true },
      { modulo_id: "m2", competencia_id: "c1", nivel: "inicial", validada: false },
      { modulo_id: "m2", competencia_id: "c2", nivel: "logrado", validada: true },
      // m3 en revisión: si filtramos por entregas del estudiante, no debe contarse aún
      { modulo_id: "m3", competencia_id: "c3", nivel: "logrado", validada: true }
    ];

    const entregas = {
      m0: { estado: "aprobada" },
      m1: { estado: "aprobada" },
      m2: { estado: "cambios" },
      m3: { estado: "en_revision" }
    };

    const balanceEst = balanceCompetencias(validaciones, RUTA_PROYECTOS, RUTA.competencias, entregas);
    const c1 = balanceEst.find((b) => b.id === "c1");
    const c3 = balanceEst.find((b) => b.id === "c3");
    const c5 = balanceEst.find((b) => b.id === "c5");

    assert.equal(c1.nivelMasAltoValidado, "destacado");
    assert.deepEqual(Array.from(c1.proyectosValidados, (p) => p.moduloId), ["m0", "m1"]);
    assert.deepEqual(Array.from(c1.proyectosSinValidar, (p) => p.moduloId), ["m2"]);

    // m3 está en_revision → estudiante no debe ver todavía la validación de c3
    assert.equal(c3.nivelMasAltoValidado, null);
    assert.equal(c3.proyectosValidados.length, 0);

    // c5 nunca evaluada
    assert.equal(c5.nivelMasAltoValidado, null);
    assert.equal(c5.proyectosValidados.length, 0);

    // puedeAprobar: m0e pide c7 y c1
    assert.equal(puedeAprobar([{ modulo_id: "m0e", competencia_id: "c7", nivel: "logrado" }], "m0e"), false);
    assert.equal(
      puedeAprobar(
        [
          { modulo_id: "m0e", competencia_id: "c7", nivel: "logrado" },
          { modulo_id: "m0e", competencia_id: "c1", nivel: "enDesarrollo" }
        ],
        "m0e"
      ),
      true
    );
  });

  it("el upsert de entregas nunca envía estado, comentario_mentor, version ni enviada_en", async () => {
    const { window, supabaseFalso } = await crearEntorno({ rol: "estudiante", uid: "est-1" });
    supabaseFalso.limpiarLlamadas();

    const res = await window.PROYECTOS.enviarEntregaProyecto("m0", {
      url_repo: "https://github.com/salomon",
      mensaje: "Listo, cuenta de GitHub creada",
      // Campos maliciosos que nunca deben pasar al payload
      estado: "aprobada",
      comentario_mentor: "Me auto-apruebo",
      version: 99,
      enviada_en: "2020-01-01T00:00:00Z"
    });

    assert.equal(res.error, null);
    const llamada = supabaseFalso.llamadas.find((c) => c.tabla === "entregas" && c.operacion === "upsert");
    assert.ok(llamada, "Debe hacer upsert en entregas");
    assert.equal(llamada.onConflict, "estudiante_id,modulo_id");
    assert.equal(llamada.datos.url_repo, "https://github.com/salomon");
    assert.equal(llamada.datos.mensaje, "Listo, cuenta de GitHub creada");

    assert.equal("estado" in llamada.datos, false);
    assert.equal("comentario_mentor" in llamada.datos, false);
    assert.equal("version" in llamada.datos, false);
    assert.equal("enviada_en" in llamada.datos, false);
  });

  it("el chat pinta los mensajes con textContent: un texto con <script> aparece como texto literal", async () => {
    const { window } = await crearEntorno({ rol: "estudiante", incluirChat: true });
    const nodo = window.CHAT_ENTREGA.crearBurbujaMensaje(
      {
        id: 1,
        autor_id: "mentor-1",
        texto: 'Revisa <script>alert("xss")</script>\nsegunda línea',
        creado_en: "2026-12-21T10:00:00Z"
      },
      "est-1",
      { nombre: "Esteban", usuario_github: "AndresEstebanPatino" }
    );

    // Buscamos el nodo de texto dentro de la burbuja (fila → burbuja → texto)
    const burbuja = nodo.children.find((c) => c.className.includes("chat-burbuja"));
    assert.ok(burbuja, "Debe crear la burbuja del mensaje");
    const cuerpo = burbuja.children.find((c) => c.className.includes("chat-burbuja-texto"));
    assert.ok(cuerpo, "Debe crear el nodo de texto de la burbuja");
    assert.equal(cuerpo.innerHTML, "", "No debe asignar innerHTML con datos del usuario");
    assert.equal(cuerpo.textContent, 'Revisa <script>alert("xss")</script>\nsegunda línea');
  });

  it("la sección CONSTRUYE de los módulos ya no tiene el formulario de PR y enlaza a proyecto.html", async () => {
    const { window } = await crearEntorno({
      rol: "mentor",
      pagina: "modulo",
      search: "?id=m2&clase=m2-c06",
      incluirRenderModulo: true
    });
    const html = window.document.getElementById("contenido-principal").innerHTML;

    assert.equal(html.includes('id="formulario-entrega-modulo"'), false, "No debe existir el formulario de PR de S4 en CONSTRUYE");
    assert.ok(html.includes("Entregar este proyecto →"), 'Debe mostrar la tarjeta "Entregar este proyecto →"');
    assert.ok(html.includes('href="proyecto.html?id=m2"'), "Debe enlazar a proyecto.html?id=m2");
  });

  it("mentor no pasa a en_revision su propia entrega de prueba, pero sí la de un estudiante", async () => {
    // 1. Mentor abre entrega de un estudiante en estado 'enviada' → update a 'en_revision'
    const entOtro = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      search: "?estudiante=est-1&proyecto=m2",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante" }
        ],
        entregas: [
          {
            estudiante_id: "est-1",
            modulo_id: "m2",
            url_repo: "https://github.com/salomon/hobby",
            estado: "enviada",
            version: 1,
            enviada_en: "2026-12-21T10:00:00Z"
          }
        ]
      }
    });
    await entOtro.esperarMicrotareas(60);
    const updOtro = entOtro.supabaseFalso.llamadas.find(
      (c) => c.tabla === "entregas" && c.operacion === "update" && c.datos.estado === "en_revision"
    );
    assert.ok(updOtro, "Al abrir entrega ajena en estado enviada debe pasarla a en_revision");

    // 2. Mentor abre su PROPIA entrega de prueba (estudiante_id === miUid) → NO hace update a en_revision
    const entPropia = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      search: "?estudiante=mentor-1&proyecto=m2",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" }
        ],
        entregas: [
          {
            estudiante_id: "mentor-1",
            modulo_id: "m2",
            url_repo: "https://github.com/AndresEstebanPatino/prueba",
            estado: "enviada",
            version: 1,
            enviada_en: "2026-12-21T10:00:00Z"
          }
        ]
      }
    });
    await entPropia.esperarMicrotareas(60);
    const updPropia = entPropia.supabaseFalso.llamadas.find(
      (c) => c.tabla === "entregas" && c.operacion === "update" && c.datos.estado === "en_revision"
    );
    assert.equal(updPropia, undefined, "El mentor no debe pasar a en_revision su propia entrega de prueba");
  });

  it("proyecto.html oculta el resultado mientras está en_revision y lo muestra cuando está aprobada", async () => {
    const entRev = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m0",
      incluirVistaProyectos: true,
      tablas: {
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "en_revision", version: 1, enviada_en: "2026-12-21T10:00:00Z" }
        ],
        validaciones_competencia: [
          { estudiante_id: "est-1", modulo_id: "m0", competencia_id: "c1", nivel: "logrado", validada: true, comentario: "Parcial" }
        ]
      }
    });
    await entRev.esperarMicrotareas(60);
    const htmlRev = entRev.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlRev.includes("👀 Tu mentor está revisando tu entrega"));
    assert.equal(htmlRev.includes("Parcial"), false, "No debe mostrar comentarios parciales mientras está en_revision");

    const entAprob = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m0",
      incluirVistaProyectos: true,
      tablas: {
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "aprobada", version: 2, enviada_en: "2026-12-21T10:00:00Z" }
        ],
        validaciones_competencia: [
          { estudiante_id: "est-1", modulo_id: "m0", competencia_id: "c1", nivel: "destacado", validada: true, comentario: "Excelente perfil de GitHub" }
        ]
      }
    });
    await entAprob.esperarMicrotareas(60);
    const htmlAprob = entAprob.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlAprob.includes("✅ Proyecto aprobado"));
    assert.ok(htmlAprob.includes("✅ Validada"));
    assert.ok(htmlAprob.includes("Excelente perfil de GitHub"));
  });

  it("clasesRequeridasProyecto, faltantesParaEntregar y puedeEntregar cubren opcionales, construye en medio y mentor bloqueado", async () => {
    const { window, supabaseFalso } = await crearEntorno({ rol: "mentor", uid: "mentor-1" });
    const {
      clasesRequeridasProyecto,
      faltantesParaEntregar,
      puedeEntregar,
      enviarEntregaProyecto
    } = window.PROYECTOS;

    // m0 tiene m0-c00..m0-c09 antes de construye (m0-c10), siendo m0-c08 opcional → 9 requeridas
    const reqM0 = clasesRequeridasProyecto("m0");
    const idsM0 = Array.from(reqM0, (c) => c.id);
    assert.equal(idsM0.includes("m0-c00"), true, "Incluye bienvenida");
    assert.equal(idsM0.includes("m0-c01"), true, "Incluye reto");
    assert.equal(idsM0.includes("m0-c09"), true, "Incluye practica antes de construye");
    assert.equal(idsM0.includes("m0-c08"), false, "Excluye clases opcionales (m0-c08)");
    assert.equal(idsM0.includes("m0-c10"), false, "Excluye la propia sección construye");
    assert.equal(idsM0.includes("m0-c11"), false, "Excluye usoIA posterior a construye");
    assert.equal(idsM0.includes("m0-c12"), false, "Excluye reflexiona");
    assert.equal(idsM0.includes("m0-c13"), false, "Excluye evalua");
    assert.equal(idsM0.length, 9);

    // m3 tiene m3-c06 opcional y m3-c08 construye → m3-c01..m3-c05 + m3-c07 = 6 requeridas
    const idsM3 = Array.from(clasesRequeridasProyecto("m3"), (c) => c.id);
    assert.equal(idsM3.includes("m3-c06"), false, "Excluye CSS Diner opcional");
    assert.equal(idsM3.includes("m3-c08"), false, "Excluye construye");
    assert.equal(idsM3.length, 6);

    // Sin clases vistas: faltan todas las requeridas
    assert.equal(faltantesParaEntregar("m0", {}).length, 9);
    assert.equal(faltantesParaEntregar("m0", { "m0-c00": true, "m0-c01": true }).length, 7);
    const todasVistasM0 = {};
    idsM0.forEach((id) => { todasVistasM0[id] = true; });
    assert.equal(faltantesParaEntregar("m0", todasVistasM0).length, 0);

    // Los 4 casos de puedeEntregar
    assert.equal(
      puedeEntregar({ rol: "mentor", entrega: null, faltantes: [], confirmado: true }),
      false,
      "El mentor nunca puede entregar"
    );
    assert.equal(
      puedeEntregar({ rol: "pendiente", entrega: null, faltantes: [], confirmado: true }),
      false,
      "Pendiente nunca puede entregar"
    );
    assert.equal(
      puedeEntregar({ rol: "estudiante", entrega: { estado: "aprobada" }, faltantes: [], confirmado: true }),
      false,
      "Proyecto aprobado queda en solo lectura"
    );
    assert.equal(
      puedeEntregar({ rol: "estudiante", entrega: { estado: "cambios" }, faltantes: [{ id: "m0-c01" }], confirmado: false }),
      true,
      "En estado cambios puede reenviar aunque falte alguna clase"
    );
    assert.equal(
      puedeEntregar({ rol: "estudiante", entrega: null, faltantes: [{ id: "m0-c01" }], confirmado: true }),
      false,
      "Si faltan clases no puede entregar"
    );
    assert.equal(
      puedeEntregar({ rol: "estudiante", entrega: null, faltantes: [], confirmado: false }),
      false,
      "Si no marcó la casilla de confirmación no puede entregar"
    );
    assert.equal(
      puedeEntregar({ rol: "estudiante", entrega: null, faltantes: [], confirmado: true }),
      true,
      "Estudiante sin faltantes y con confirmación marcada SÍ puede entregar"
    );

    // El mentor nunca hace upsert en entregas en ningún caso
    supabaseFalso.limpiarLlamadas();
    const resMentor = await enviarEntregaProyecto("m0", {
      url_repo: "https://github.com/AndresEstebanPatino",
      mensaje: "Prueba como mentor"
    });
    assert.ok(resMentor.error, "enviarEntregaProyecto debe rechazar rol mentor");
    assert.equal(
      supabaseFalso.llamadas.filter((c) => c.tabla === "entregas" && c.operacion === "upsert").length,
      0,
      "El mentor jamás debe hacer upsert en entregas"
    );
  });

  it("proyecto.html estudiante muestra bloque Antes de entregar y vista mentor muestra entregas de estudiantes y modo solo lectura", async () => {
    // 1. Estudiante con clases faltantes en m0
    const entFaltan = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m0",
      incluirVistaProyectos: true
    });
    const htmlFaltan = entFaltan.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlFaltan.includes("Antes de entregar"));
    assert.ok(htmlFaltan.includes("📚 Te faltan 9 clases para poder entregar"));
    assert.ok(htmlFaltan.includes("0 de 9 clases vistas"));
    assert.ok(htmlFaltan.includes("modulo.html?id=m0&amp;clase=m0-c00"));
    assert.match(htmlFaltan, /id="boton-enviar-proyecto"[^>]*disabled/);
    assert.match(htmlFaltan, /id="boton-enviar-proyecto"[^>]*aria-disabled="true"/);
    assert.match(htmlFaltan, /id="boton-enviar-proyecto"[^>]*aria-describedby=/);

    // 2. Estudiante con m0 completo + entregado y todas las clases requeridas vistas en m0e
    const clasesM0Todas = {};
    ["m0-c00", "m0-c01", "m0-c02", "m0-c03", "m0-c04", "m0-c05", "m0-c06", "m0-c07", "m0-c09", "m0-c10", "m0-c11", "m0-c12", "m0-c13"].forEach((id) => {
      clasesM0Todas[id] = true;
    });
    const clasesM0e = {};
    ["m0e-c01", "m0e-c02", "m0e-c03", "m0e-c04", "m0e-c05", "m0e-c06", "m0e-c07", "m0e-c08", "m0e-c09"].forEach((id) => {
      clasesM0e[id] = true;
    });
    const entListo = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyecto",
      search: "?id=m0e",
      incluirVistaProyectos: true,
      localStorageInicial: {
        "rutaFrontend.progreso.v1.est-1": JSON.stringify({
          version: 1,
          modulos: {
            m0: { clasesVistas: clasesM0Todas },
            m0e: { clasesVistas: clasesM0e }
          },
          fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
        })
      },
      tablas: {
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: "2026-12-21T10:00:00Z" }
        ]
      }
    });
    await entListo.esperarMicrotareas(60);
    const htmlListo = entListo.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlListo.includes("✅ Viste todas las clases de este proyecto"));
    assert.ok(htmlListo.includes("Confirmo que vi todas las clases y que mi proyecto cumple la lista de comprobación"));

    // 3. Vista de proyectos.html como mentor: resumen de estudiantes
    const entMentorProys = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "proyectos",
      incluirVistaProyectos: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante" },
          { id: "est-2", usuario_github: "ana", nombre: "Ana", rol: "estudiante" }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: "2026-12-21T10:00:00Z" }
        ]
      }
    });
    await entMentorProys.esperarMicrotareas(60);
    const htmlMProys = entMentorProys.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlMProys.includes("📥 1 por revisar"));
    assert.ok(htmlMProys.includes("⚪ 1 sin entregar"));
    assert.ok(htmlMProys.includes("Ver entregas"));
    assert.ok(htmlMProys.includes("Ver enunciado"));

    // 4. Vista de proyecto.html como mentor: banner, entregas de estudiantes e interruptor "👁 Ver como estudiante"
    const entMentorDet = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "proyecto",
      search: "?id=m0",
      incluirVistaProyectos: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante" }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: "2026-12-21T10:00:00Z" }
        ]
      }
    });
    await entMentorDet.esperarMicrotareas(60);
    const htmlMDet = entMentorDet.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlMDet.includes("🧑‍🏫 Estás viendo este proyecto como mentor"));
    assert.ok(htmlMDet.includes("Entregas de tus estudiantes"));
    assert.ok(htmlMDet.includes("👁 Ver como estudiante"));
    assert.ok(htmlMDet.includes("mentor.html?estudiante=est-1&amp;proyecto=m0"));
    assert.equal(htmlMDet.includes("id=\"formulario-proyecto-entrega\""), false, "En vista mentor por defecto no muestra Mi entrega");

    // 5. En proyectos.html para estudiante: muestra "📚 Faltan N clases" o "🟢 Listo para entregar"
    const entEstProys = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "proyectos",
      incluirVistaProyectos: true,
      localStorageInicial: {
        "rutaFrontend.progreso.v1.est-1": JSON.stringify({
          version: 1,
          modulos: { m0: { clasesVistas: clasesM0Todas }, m0e: { clasesVistas: clasesM0e } },
          fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
        })
      },
      tablas: {
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: "2026-12-21T10:00:00Z" }
        ]
      }
    });
    await entEstProys.esperarMicrotareas(60);
    const htmlEstProys = entEstProys.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlEstProys.includes("🟢 Listo para entregar"), "proyectos.html debe mostrar Listo para entregar en m0e");
    assert.ok(htmlEstProys.includes("Este módulo se desbloquea cuando completes"), "proyectos.html debe mostrar candado de progresión en m1");
  });
});
