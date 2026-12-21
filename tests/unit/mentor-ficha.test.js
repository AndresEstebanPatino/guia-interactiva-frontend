const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/mentor-datos.js y ficha del estudiante en mentor.html — lógica pura y rendimiento N+1", () => {
  it("moduloActual, ultimaActividad, necesitaAtencion y construirLineaDeTiempo funcionan con casos límite", async () => {
    const { window } = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      pagina: "mentor",
      incluirMentor: true
    });
    const MD = window.MENTOR_DATOS;
    assert.ok(MD, "window.MENTOR_DATOS debe existir");

    // 1. moduloActual: primer módulo sin completar
    const datosVacio = { version: 1, modulos: {}, fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} } };
    assert.equal(MD.moduloActual(window.RUTA.modulos, datosVacio, window.PROGRESO).id, "m0");

    // Si completamos todas las casillas de m0, pasa a m0e
    const m0 = window.RUTA.modulos[0];
    const datosM0Completo = {
      version: 1,
      modulos: {
        m0: {
          clasesVistas: Object.fromEntries(window.RUTA_CLASES.m0.filter((c) => !c.opcional).map((c) => [c.id, true])),
          practica: Object.fromEntries(m0.practica.map((p) => [p.id, true])),
          construye: Object.fromEntries(m0.construye.requisitos.map((_, i) => [String(i), true]))
        }
      },
      fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
    };
    assert.equal(MD.moduloActual(window.RUTA.modulos, datosM0Completo, window.PROGRESO).id, "m0e");

    // 2. ultimaActividad e inactividad > 3 días
    const hace5Dias = new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString();
    const hace1Hora = new Date(Date.now() - 3600 * 1000).toISOString();
    const actVieja = MD.ultimaActividad([{ actualizado_en: hace5Dias }], [], [], []);
    assert.equal(actVieja.iso, hace5Dias);
    assert.equal(actVieja.inactivoMasDe3Dias, true);

    const actReciente = MD.ultimaActividad([{ actualizado_en: hace5Dias }], [], [{ enviada_en: hace1Hora }], []);
    assert.equal(actReciente.iso, hace1Hora);
    assert.equal(actReciente.inactivoMasDe3Dias, false);

    // 3. necesitaAtencion: primero entregas por revisar, luego mensajes nuevos, luego mayor inactividad
    const listaEst = [
      { id: "al-dia", porRevisar: 0, noLeidos: 0, ultimaMs: Date.now() - 1000 },
      { id: "inactivo", porRevisar: 0, noLeidos: 0, ultimaMs: Date.now() - 10 * 86400 * 1000 },
      { id: "con-chat", porRevisar: 0, noLeidos: 2, ultimaMs: Date.now() - 1000 },
      { id: "con-entrega", porRevisar: 1, noLeidos: 0, ultimaMs: Date.now() - 1000 }
    ];
    listaEst.sort(MD.necesitaAtencion);
    assert.deepEqual(
      listaEst.map((e) => e.id),
      ["con-entrega", "con-chat", "inactivo", "al-dia"]
    );

    // 4. construirLineaDeTiempo: mezcla clases, entregas, mensajes y validaciones, orden inverso y máximo 30
    const casillas = Array.from({ length: 35 }, (_, i) => ({
      clave: `clase:m0-c${String(i).padStart(2, "0")}`,
      marcada: true,
      actualizado_en: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString()
    }));
    const linea = MD.construirLineaDeTiempo({
      casillas,
      entregas: [{ modulo_id: "m0", version: 1, enviada_en: "2026-12-20T12:00:00.000Z" }],
      mensajes: [{ modulo_id: "m0", texto: "Hola", creado_en: "2026-12-20T15:00:00.000Z" }],
      validaciones: [{ modulo_id: "m0", competencia_id: "c1", nivel: "logrado", validada: true, actualizado_en: "2026-12-20T16:00:00.000Z" }],
      limite: 30
    });
    assert.equal(linea.length, 30, "Debe limitar a las últimas 30 acciones");
    assert.equal(linea[0].tipo, "validacion", "El evento más reciente debe ir primero");
    assert.equal(linea[1].tipo, "mensaje");
    assert.equal(linea[2].tipo, "entrega");
  });

  it("rendimiento (sin N+1): renderizar la lista de 3 estudiantes hace como mucho 6 consultas a Supabase", async () => {
    const hace4Dias = new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString();
    const ent = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor", creado_en: hace4Dias },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: hace4Dias },
          { id: "est-2", usuario_github: null, nombre: "camila", rol: "estudiante", creado_en: hace4Dias },
          { id: "est-3", usuario_github: "mateo", nombre: "Mateo", rol: "estudiante", creado_en: hace4Dias },
          { id: "pend-1", usuario_github: "nuevo-dev", nombre: "Sofía", rol: "pendiente", creado_en: hace4Dias }
        ],
        casillas: [
          { estudiante_id: "est-1", clave: "clase:m0-c00", marcada: true, actualizado_en: hace4Dias },
          { estudiante_id: "est-2", clave: "clase:m0-c00", marcada: true, actualizado_en: hace4Dias }
        ],
        entregas: [
          { estudiante_id: "est-2", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: hace4Dias }
        ],
        mensajes_entrega: [
          { id: 1, estudiante_id: "est-3", modulo_id: "m0", autor_id: "est-3", texto: "Duda", creado_en: hace4Dias }
        ],
        validaciones_competencia: [
          { estudiante_id: "est-1", modulo_id: "m0", competencia_id: "c1", nivel: "enDesarrollo", validada: true, actualizado_en: hace4Dias }
        ]
      }
    });

    // Limpiamos y volvemos a disparar la carga del panel para contar SOLO las consultas del panel del mentor
    ent.supabaseFalso.limpiarLlamadas();
    await ent.window.PANEL_MENTOR.cargarDatosDelPanel();
    ent.window.PANEL_MENTOR.cambiarPestanaPrincipal("estudiantes");

    const consultasPanel = ent.supabaseFalso.llamadas.slice();
    assert.ok(
      consultasPanel.length <= 6,
      `La lista de 3 estudiantes debe hacer como mucho 6 consultas (hizo ${consultasPanel.length}: ${consultasPanel.map((c) => c.tabla).join(", ")})`
    );
    assert.equal(
      consultasPanel.some((c) => c.tabla === "respuestas"),
      false,
      "No debe cargar respuestas (reflexiones/notas) hasta abrir la ficha de un estudiante"
    );

    const htmlLista = ent.document.getElementById("contenido-principal").innerHTML;
    // Pendientes: enlace a GitHub y "Se registró hace"
    assert.ok(htmlLista.includes("https://github.com/nuevo-dev"), "Pendientes debe enlazar al GitHub si existe");
    assert.ok(htmlLista.includes("Se registró hace"), "Pendientes debe mostrar hace cuánto se registró");
    // Estudiantes: ordenados por atención (est-2 con entrega antes que est-3 con mensaje, antes que est-1)
    assert.ok(htmlLista.indexOf("@camila") < htmlLista.indexOf("@mateo"), "Entrega por revisar debe ir antes que mensaje nuevo");
    assert.ok(htmlLista.indexOf("@mateo") < htmlLista.indexOf("@salomon"), "Mensaje nuevo debe ir antes que inactividad");
    assert.ok(htmlLista.includes("⚠️"), "Inactividad > 3 días debe mostrar alerta ⚠️");
  });

  it("ficha del estudiante (mentor.html?estudiante=<uuid>) muestra cabecera y sus 5 pestañas y carga respuestas bajo demanda", async () => {
    const ent = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      search: "?estudiante=est-1",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor", creado_en: "2026-12-01T10:00:00Z" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: "2026-12-10T10:00:00Z" }
        ],
        casillas: [
          { estudiante_id: "est-1", clave: "clase:m0-c00", marcada: true, actualizado_en: "2026-12-20T10:00:00Z" }
        ],
        respuestas: [
          { estudiante_id: "est-1", clave: "nota:m0-c02", texto: "Git es como puntos de guardado", actualizado_en: "2026-12-20T11:00:00Z" }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "aprobada", version: 1, enviada_en: "2026-12-20T12:00:00Z" }
        ],
        validaciones_competencia: [
          { estudiante_id: "est-1", modulo_id: "m0", competencia_id: "c1", nivel: "logrado", validada: true, actualizado_en: "2026-12-20T13:00:00Z" }
        ]
      }
    });
    await ent.esperarMicrotareas(80);

    const htmlFicha = ent.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlFicha.includes("Salomón"));
    assert.ok(htmlFicha.includes("https://github.com/salomon"));
    assert.ok(htmlFicha.includes("Resumen"));
    assert.ok(htmlFicha.includes("Proyectos"));
    assert.ok(htmlFicha.includes("Competencias"));
    assert.ok(htmlFicha.includes("Actividad"));
    assert.ok(htmlFicha.includes("Bitácora y notas"));
    assert.ok(htmlFicha.includes("Próximo paso"));

    // Al abrir la ficha sí se cargaron respuestas para est-1
    assert.ok(
      ent.supabaseFalso.llamadas.some((c) => c.tabla === "respuestas"),
      "Al abrir la ficha del estudiante debe cargar sus respuestas bajo demanda"
    );
  });
});
