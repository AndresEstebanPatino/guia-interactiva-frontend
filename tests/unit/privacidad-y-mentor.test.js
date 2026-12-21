const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("Privacidad en computadores compartidos y rol mentor sin progreso", () => {
  it("las claves antiguas sin uid se borran sin leerlas y su contenido no aparece en el progreso del usuario nuevo", async () => {
    const progresoAjeno = JSON.stringify({
      version: 1,
      modulos: {
        m0: { clasesVistas: { "m0-c00": true, "m0-c01": true }, practica: { "m0-p1": true }, construye: {} }
      },
      fechas: { casillas: { "clase:m0-c00": "2026-12-20T10:00:00Z" }, respuestas: {}, autoevaluaciones: {} }
    });

    const ent = await crearEntorno({
      rol: "estudiante",
      uid: "est-nuevo-99",
      localStorageInicial: {
        "rutaFrontend.progreso.v1": progresoAjeno,
        "rutaFrontend.colaSync.v1": JSON.stringify({ "casillas::m0-p1": { tabla: "casillas" } }),
        "rutaFrontend.ultimaClase.v1": JSON.stringify({ reciente: { moduloId: "m0", claseId: "m0-c05" } }),
        "ruta_frontend_tema_v1": "oscuro"
      }
    });

    // Las claves antiguas sin uid fueron borradas
    assert.equal(ent.localStorage.getItem("rutaFrontend.progreso.v1"), null);
    assert.equal(ent.localStorage.getItem("rutaFrontend.colaSync.v1"), null);
    assert.equal(ent.localStorage.getItem("rutaFrontend.ultimaClase.v1"), null);

    // El progreso del nuevo usuario NO contiene nada del progreso ajeno
    const datos = ent.window.PROGRESO.cargar();
    assert.equal(Boolean(datos.modulos.m0 && datos.modulos.m0.clasesVistas && datos.modulos.m0.clasesVistas["m0-c00"]), false);
    assert.equal(ent.localStorage.getItem("ruta_frontend_tema_v1"), "oscuro", "El tema se conserva");
  });

  it("al cambiar de uid no se lee la caché del anterior y al pulsar Salir se borra todo lo del usuario salvo el tema", async () => {
    // Usuario A guarda en su propia clave con uid
    const entA = await crearEntorno({
      rol: "estudiante",
      uid: "uid-A",
      localStorageInicial: {
        "ruta_frontend_tema_v1": "oscuro",
        "alerta-cerrada:bienvenida-aprobada": "1"
      }
    });
    const datosA = entA.window.PROGRESO.cargar();
    entA.window.PROGRESO.registrarClaseVista(datosA, "m0", "m0-c00", true);
    entA.window.CLASES.guardarUltimaClaseVista("m0", "m0-c00");
    assert.ok(entA.localStorage.getItem("rutaFrontend.progreso.v1.uid-A"), "Debe guardar bajo clave con uid");
    assert.ok(entA.localStorage.getItem("rutaFrontend.ultimaClase.v1.uid-A"), "Última clase debe guardar bajo clave con uid");

    // Usuario B con la misma memoria localStorage NO lee la caché de uid-A
    const dumpA = entA.localStorage._dump();
    const entB = await crearEntorno({
      rol: "estudiante",
      uid: "uid-B",
      localStorageInicial: dumpA
    });
    const datosB = entB.window.PROGRESO.cargar();
    assert.equal(Boolean(datosB.modulos.m0 && datosB.modulos.m0.clasesVistas && datosB.modulos.m0.clasesVistas["m0-c00"]), false);

    // Al pulsar Salir en entA, borra todo lo del usuario (progreso, última clase, cola, alertas cerradas) excepto el tema
    await entA.window.SESION.salir({ forzar: true });
    assert.equal(entA.localStorage.getItem("rutaFrontend.progreso.v1.uid-A"), null);
    assert.equal(entA.localStorage.getItem("rutaFrontend.ultimaClase.v1.uid-A"), null);
    assert.equal(entA.localStorage.getItem("rutaFrontend.colaSync.v1.uid-A"), null);
    assert.equal(entA.localStorage.getItem("alerta-cerrada:bienvenida-aprobada"), null);
    assert.equal(entA.localStorage.getItem("ruta_frontend_tema_v1"), "oscuro", "El tema claro/oscuro se conserva al salir");
  });

  it("sin sesión la cabecera oculta el % y el indicador, y la portada no muestra anillos ni Continuar", async () => {
    const ent = await crearEntorno({ rol: null, pagina: "inicio" });
    const bloqueCabecera = ent.document.getElementById("bloque-progreso-cabecera");
    assert.equal(bloqueCabecera.hidden, true, "Sin sesión debe ocultar el bloque de progreso en la cabecera");

    const htmlPortada = ent.document.getElementById("contenido-principal").innerHTML;
    assert.equal(htmlPortada.includes("anillo-progreso"), false, "Sin sesión no debe mostrar anillos en el mapa");
    assert.equal(htmlPortada.includes("Tu progreso en el viaje"), false, "Sin sesión no debe mostrar progreso global");
    assert.equal(htmlPortada.includes("▶ Continuar:"), false, "Sin sesión no debe mostrar botón Continuar");
  });

  it("rol mentor: no escribe nada en casillas/respuestas/autoevaluaciones, sin % en cabecera, ve todas las clases y portada de mentor", async () => {
    const ent = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "inicio",
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante" },
          { id: "pend-1", usuario_github: "nuevo", nombre: "Sofía", rol: "pendiente" }
        ],
        entregas: [
          { estudiante_id: "est-1", modulo_id: "m0", estado: "enviada", version: 1, enviada_en: "2026-12-21T10:00:00Z" }
        ]
      }
    });
    await ent.esperarMicrotareas(60);

    // 1. Cabecera sin % ni indicador
    assert.equal(ent.document.getElementById("bloque-progreso-cabecera").hidden, true);

    // 2. Portada del mentor: resumen de estudiantes + acceso a mentor.html, sin mapa de progreso personal ni Continuar
    const htmlPortada = ent.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlPortada.includes("1 entrega por revisar") || htmlPortada.includes("1 entregas por revisar"));
    assert.ok(htmlPortada.includes("mentor.html"));
    assert.equal(htmlPortada.includes("▶ Continuar:"), false);
    assert.equal(htmlPortada.includes("Tu progreso en el viaje"), false);

    // 3. Cero escrituras en casillas, respuestas o autoevaluaciones con rol mentor
    ent.supabaseFalso.limpiarLlamadas();
    const datos = ent.window.PROGRESO.cargar();
    assert.equal(ent.window.PROGRESO.registrarCasilla(datos, "m0", "practica", "m0-p1", true), false);
    assert.equal(ent.window.PROGRESO.registrarClaseVista(datos, "m0", "m0-c00", true), false);
    assert.equal(ent.window.PROGRESO.registrarNotaClase(datos, "m0", "m0-c00", "Nota"), false);
    assert.equal(ent.window.PROGRESO.registrarAutoevaluacion(datos, "m0", 0, "logrado"), false);
    assert.equal(ent.window.PROGRESO.registrarRespuesta(datos, "m0", "reflexiona", "0", "Ref"), false);
    await ent.esperarMicrotareas(50);

    const escrituras = ent.supabaseFalso.llamadas.filter(
      (c) =>
        (c.tabla === "casillas" || c.tabla === "respuestas" || c.tabla === "autoevaluaciones") &&
        (c.operacion === "upsert" || c.operacion === "insert" || c.operacion === "update")
    );
    assert.equal(escrituras.length, 0, "El mentor nunca debe escribir en casillas, respuestas ni autoevaluaciones");

    // 4. En modulo.html (incluso m3 clase avanzada), el mentor ve todo sin bloqueo, etiqueta Vista de mentor e interruptor
    const entMod = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "modulo",
      search: "?id=m3&clase=m3-c05",
      incluirRenderModulo: true
    });
    const htmlMod = entMod.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlMod.includes("🧑‍🏫 Vista de mentor"), "Debe mostrar etiqueta Vista de mentor");
    assert.ok(htmlMod.includes("👁 Ver como estudiante"), "Debe incluir interruptor Ver como estudiante");
    assert.equal(htmlMod.includes('id="boton-marcar-clase"'), false, "Mentor no debe tener botón Marcar como vista");
    assert.equal(htmlMod.includes("Primero termina"), false, "Mentor ve todas las clases sin bloqueo de progresión");
  });
});
