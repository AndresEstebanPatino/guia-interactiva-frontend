const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/progreso.js — cálculo de avance y sincronización con Supabase", () => {
  it("calcula el % por módulo y el % global correctamente", async () => {
    const { window } = await crearEntorno({ rol: "estudiante" });
    const { PROGRESO, RUTA } = window;
    const datos = PROGRESO.cargar();
    const m0 = RUTA.modulos.find((m) => m.id === "m0");

    const inicial = PROGRESO.calcularAvanceModulo(m0, datos);
    assert.equal(inicial.casillasMarcadas, 0);
    assert.ok(inicial.casillasTotales > 0, "m0 debe tener casillas evaluables");
    assert.equal(inicial.porcentaje, 0);

    // Marcamos todos los recursos confirmados, ejercicios y requisitos obligatorios de m0
    (m0.explora || []).forEach((rec, i) => {
      if (rec.url && rec.url !== "PENDIENTE") {
        PROGRESO.registrarCasilla(datos, "m0", "exploraVistos", String(i), true);
      }
    });
    if (window.RUTA_CLASES && Array.isArray(window.RUTA_CLASES.m0)) {
      window.RUTA_CLASES.m0
        .filter((c) => !c.opcional)
        .forEach((c) => PROGRESO.registrarClaseVista(datos, "m0", c.id, true));
    }
    (m0.practica || []).forEach((ej) => {
      PROGRESO.registrarCasilla(datos, "m0", "practica", ej.id, true);
    });
    (m0.construye.requisitos || []).forEach((_, i) => {
      PROGRESO.registrarCasilla(datos, "m0", "construye", String(i), true);
    });

    const completoM0 = PROGRESO.calcularAvanceModulo(m0, datos);
    assert.equal(completoM0.casillasMarcadas, completoM0.casillasTotales);
    assert.equal(completoM0.porcentaje, 100);

    const global = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datos);
    assert.equal(global.casillasMarcadas, completoM0.casillasTotales);
    assert.equal(global.modulosCompletados, 1);
    assert.equal(
      global.porcentaje,
      Math.round((completoM0.casillasTotales / global.casillasTotales) * 100)
    );
  });

  it("desmarcar una casilla hace upsert con marcada = false y nunca borra la fila", async () => {
    const { window, supabaseFalso, esperarMicrotareas } = await crearEntorno({ rol: "estudiante" });
    const datos = window.PROGRESO.cargar();
    supabaseFalso.limpiarLlamadas();

    window.PROGRESO.registrarCasilla(datos, "m1", "practica", "m1-p1", true);
    await esperarMicrotareas(20);
    window.PROGRESO.registrarCasilla(datos, "m1", "practica", "m1-p1", false);
    await esperarMicrotareas(20);

    const borrados = supabaseFalso.llamadas.filter((c) => c.operacion === "delete");
    assert.equal(borrados.length, 0, "Nunca debe llamar delete() al desmarcar");

    const upserts = supabaseFalso.llamadas.filter(
      (c) => c.tabla === "casillas" && c.operacion === "upsert"
    );
    assert.equal(upserts.length, 2);
    assert.equal(upserts[0].datos.marcada, true);
    assert.equal(upserts[1].datos.marcada, false);
    assert.equal(upserts[1].datos.clave, "m1-p1");
  });

  it("los upsert usan los onConflict exactos del esquema y nunca envían actualizado_en", async () => {
    const { window, supabaseFalso, esperarMicrotareas } = await crearEntorno({ rol: "estudiante" });
    const datos = window.PROGRESO.cargar();
    supabaseFalso.limpiarLlamadas();

    window.PROGRESO.registrarCasilla(datos, "m1", "practica", "m1-p2", true);
    window.PROGRESO.registrarAutoevaluacion(datos, "m1", 0, "logrado");
    window.PROGRESO.registrarRespuesta(datos, "m1", "reflexiona", "0", "Aprendí ramas y PRs.");

    // Esperamos más de 800 ms para que dispare el debounce de respuestas
    await esperarMicrotareas(900);

    const upsertCasilla = supabaseFalso.llamadas.find(
      (c) => c.tabla === "casillas" && c.operacion === "upsert"
    );
    const upsertRespuesta = supabaseFalso.llamadas.find(
      (c) => c.tabla === "respuestas" && c.operacion === "upsert"
    );
    const upsertAuto = supabaseFalso.llamadas.find(
      (c) => c.tabla === "autoevaluaciones" && c.operacion === "upsert"
    );

    assert.ok(upsertCasilla, "Debe hacer upsert en casillas");
    assert.equal(upsertCasilla.onConflict, "estudiante_id,clave");
    assert.equal("actualizado_en" in upsertCasilla.datos, false);

    assert.ok(upsertRespuesta, "Debe hacer upsert en respuestas tras debounce");
    assert.equal(upsertRespuesta.onConflict, "estudiante_id,clave");
    assert.equal("actualizado_en" in upsertRespuesta.datos, false);

    assert.ok(upsertAuto, "Debe hacer upsert en autoevaluaciones");
    assert.equal(upsertAuto.onConflict, "estudiante_id,modulo_id,criterio");
    assert.equal("actualizado_en" in upsertAuto.datos, false);
    assert.equal(upsertAuto.datos.criterio, 0);
    assert.equal(upsertAuto.datos.nivel, "logrado");
  });

  it("en la fusión local/nube gana el actualizado_en más reciente en ambos sentidos", async () => {
    const tViejo = "2026-01-10T10:00:00.000Z";
    const tNuevo = "2026-01-20T18:00:00.000Z";

    const progresoLocal = {
      version: 1,
      actualizado: tNuevo,
      modulos: {
        m1: {
          retoListo: false,
          notaReto: "",
          exploraListo: false,
          exploraVistos: {},
          practica: {
            "m1-p1": false, // Local más viejo → debe ganar nube (true)
            "m1-p2": true // Local más nuevo → debe ganar local y subir a nube
          },
          construye: {},
          extras: {},
          enlacePR: "",
          reflexiona: { "0": "Reflexión más nueva escrita en local" },
          rubrica: { "0": "inicial" }
        }
      },
      fechas: {
        casillas: { "m1-p1": tViejo, "m1-p2": tNuevo },
        respuestas: { "m1-ref-0": tNuevo },
        autoevaluaciones: { "m1:0": tViejo }
      }
    };

    const { window, supabaseFalso } = await crearEntorno({
      rol: "estudiante",
      uid: "usr-prueba-1",
      localStorageInicial: {
        "rutaFrontend.progreso.v1.usr-prueba-1": JSON.stringify(progresoLocal)
      },
      tablas: {
        casillas: [
          { estudiante_id: "usr-prueba-1", clave: "m1-p1", marcada: true, actualizado_en: tNuevo },
          { estudiante_id: "usr-prueba-1", clave: "m1-p2", marcada: false, actualizado_en: tViejo }
        ],
        respuestas: [
          {
            estudiante_id: "usr-prueba-1",
            clave: "m1-ref-0",
            texto: "Reflexión vieja en la nube",
            actualizado_en: tViejo
          }
        ],
        autoevaluaciones: [
          {
            estudiante_id: "usr-prueba-1",
            modulo_id: "m1",
            criterio: 0,
            nivel: "destacado",
            actualizado_en: tNuevo
          }
        ]
      }
    });

    const cargado = window.PROGRESO.cargar();
    // Nube más nueva ganó en m1-p1 y rubrica 0
    assert.equal(cargado.modulos.m1.practica["m1-p1"], true);
    assert.equal(cargado.modulos.m1.rubrica["0"], "destacado");

    // Local más nuevo ganó en m1-p2 y m1-ref-0
    assert.equal(cargado.modulos.m1.practica["m1-p2"], true);
    assert.equal(cargado.modulos.m1.reflexiona["0"], "Reflexión más nueva escrita en local");

    // Verifica que solo se subieron a la nube los registros locales más recientes
    const upsertsCasillas = supabaseFalso.llamadas.filter(
      (c) => c.tabla === "casillas" && c.operacion === "upsert"
    );
    assert.equal(upsertsCasillas.length, 1);
    assert.equal(upsertsCasillas[0].onConflict, "estudiante_id,clave");
    assert.deepEqual(
      upsertsCasillas[0].datos.map((d) => ({ clave: d.clave, marcada: d.marcada })),
      [{ clave: "m1-p2", marcada: true }]
    );

    const upsertsResp = supabaseFalso.llamadas.filter(
      (c) => c.tabla === "respuestas" && c.operacion === "upsert"
    );
    assert.equal(upsertsResp.length, 1);
    assert.equal(upsertsResp[0].datos[0].texto, "Reflexión más nueva escrita en local");
  });

  it("cola sin conexión agrupa por tabla + clave y solo envía el último valor al reconectar", async () => {
    const { window, supabaseFalso, establecerOnline, esperarMicrotareas } = await crearEntorno({
      rol: "estudiante",
      online: true
    });
    const datos = window.PROGRESO.cargar();
    supabaseFalso.limpiarLlamadas();

    // Simulamos caída de red y varios cambios sobre la misma casilla
    establecerOnline(false);
    window.PROGRESO.registrarCasilla(datos, "m2", "practica", "m2-p1", true);
    window.PROGRESO.registrarCasilla(datos, "m2", "practica", "m2-p1", false);
    window.PROGRESO.registrarCasilla(datos, "m2", "practica", "m2-p1", true);
    await esperarMicrotareas(30);

    assert.equal(
      supabaseFalso.llamadas.filter((c) => c.operacion === "upsert").length,
      0,
      "Sin conexión no debe intentar upserts"
    );

    const cola = window.PROGRESO.cargarCola();
    const llavesCola = Object.keys(cola);
    assert.equal(llavesCola.length, 1, "La cola debe deduplicar por tabla + clave");
    assert.equal(llavesCola[0], "casillas::m2-p1");
    assert.equal(cola["casillas::m2-p1"].payload.marcada, true, "Debe conservar solo el último valor");

    // Volvemos online y disparamos el evento 'online'
    establecerOnline(true);
    window.dispatchEvent(new window.Event("online"));
    await esperarMicrotareas(40);

    const upserts = supabaseFalso.llamadas.filter(
      (c) => c.tabla === "casillas" && c.operacion === "upsert"
    );
    assert.equal(upserts.length, 1, "Al reconectar solo debe enviar 1 upsert agrupado");
    assert.equal(upserts[0].datos.clave, "m2-p1");
    assert.equal(upserts[0].datos.marcada, true);
    assert.equal(
      Object.keys(window.PROGRESO.cargarCola()).length,
      0,
      "La cola debe quedar vacía tras sincronizar"
    );
  });

  it("un error de permisos RLS (código 42501) no se encola ni se reintenta en bucle", async () => {
    const { window, supabaseFalso, esperarMicrotareas } = await crearEntorno({ rol: "estudiante" });
    const datos = window.PROGRESO.cargar();
    supabaseFalso.limpiarLlamadas();
    supabaseFalso.simularErrorRLS("casillas");

    window.PROGRESO.registrarCasilla(datos, "m1", "practica", "m1-p3", true);
    await esperarMicrotareas(30);

    assert.equal(
      Object.keys(window.PROGRESO.cargarCola()).length,
      0,
      "Un error 42501 nunca debe quedarse en la cola para reintentar"
    );

    // Disparar 'online' no debe provocar reintentos
    supabaseFalso.limpiarLlamadas();
    window.dispatchEvent(new window.Event("online"));
    await esperarMicrotareas(30);
    assert.equal(supabaseFalso.llamadas.length, 0, "No debe reintentar después de 42501");

    // El dato sí se conserva en localStorage
    assert.equal(window.PROGRESO.cargar().modulos.m1.practica["m1-p3"], true);
  });

  it("con rol pendiente o sin sesión no escribe en localStorage ni llama a Supabase y borra clave antigua sin uid", async () => {
    const progresoPrevio = JSON.stringify({
      version: 1,
      modulos: {
        m0: {
          clasesVistas: { "m0-c01": true },
          practica: {},
          construye: {}
        }
      },
      fechas: { casillas: { "clase:m0-c01": "2026-12-19T10:00:00.000Z" }, respuestas: {}, autoevaluaciones: {} }
    });

    for (const rol of [null, "pendiente"]) {
      const { window, localStorage, supabaseFalso, esperarMicrotareas } = await crearEntorno({
        rol,
        localStorageInicial: {
          "rutaFrontend.progreso.v1": progresoPrevio,
          "rutaFrontend.progreso.v1.otro-usuario": progresoPrevio
        }
      });
      const datos = window.PROGRESO.cargar();
      supabaseFalso.limpiarLlamadas();

      const r1 = window.PROGRESO.registrarCasilla(datos, "m0", "practica", "m0-p1", true);
      const r2 = window.PROGRESO.registrarClaseVista(datos, "m0", "m0-c02", true);
      const r3 = window.PROGRESO.registrarNotaClase(datos, "m0", "m0-c02", "Nota sin permiso");
      const r4 = window.PROGRESO.registrarAutoevaluacion(datos, "m0", 0, "logrado");
      const r5 = window.PROGRESO.registrarRespuesta(datos, "m0", "reflexiona", "0", "Reflexión sin permiso");
      await esperarMicrotareas(900);

      assert.equal(r1, false, "No debe guardar casilla sin permiso");
      assert.equal(r2, false, "No debe guardar clase vista sin permiso");
      assert.equal(r3, false, "No debe guardar nota de clase sin permiso");
      assert.equal(r4, false, "No debe guardar autoevaluación sin permiso");
      assert.equal(r5, false, "No debe guardar respuesta sin permiso");

      // La clave antigua sin uid se borra por privacidad; la caché de otro uid no se altera ni se lee
      assert.equal(localStorage.getItem("rutaFrontend.progreso.v1"), null);
      assert.equal(localStorage.getItem("rutaFrontend.progreso.v1.otro-usuario"), progresoPrevio);

      const llamadasEscritura = supabaseFalso.llamadas.filter((c) => c.tabla !== "perfiles");
      assert.equal(
        llamadasEscritura.length,
        0,
        `Con rol "${rol || "sin_sesion"}" no debe llamar a tablas de progreso en Supabase`
      );
      assert.equal(
        window.document.getElementById("indicador-sincronizacion").textContent,
        "🔒 Inicia sesión para guardar"
      );
    }

    // Al iniciar sesión como estudiante: la clave antigua sin uid se borra SIN migrarse,
    // mientras que la caché propia del mismo uid sí se sincroniza con Supabase.
    const entLogin = await crearEntorno({
      rol: "estudiante",
      uid: "usr-prueba-1",
      localStorageInicial: {
        "rutaFrontend.progreso.v1": progresoPrevio,
        "rutaFrontend.progreso.v1.usr-prueba-1": progresoPrevio
      }
    });
    assert.equal(entLogin.localStorage.getItem("rutaFrontend.progreso.v1"), null);
    const upsertPropio = entLogin.supabaseFalso.llamadas.find(
      (c) =>
        c.tabla === "casillas" &&
        c.operacion === "upsert" &&
        Array.isArray(c.datos) &&
        c.datos.some((d) => d.clave === "clase:m0-c01" && d.marcada === true)
    );
    assert.ok(upsertPropio, "La caché propia bajo clave con <uid> sí se sincroniza con Supabase");
  });

  it("sincroniza clases vistas (clase:{idClase}) en casillas y notas (nota:{idClase}) en respuestas", async () => {
    const { window, supabaseFalso, esperarMicrotareas } = await crearEntorno({ rol: "estudiante" });
    const datos = window.PROGRESO.cargar();
    supabaseFalso.limpiarLlamadas();

    window.PROGRESO.registrarClaseVista(datos, "m1", "m1-c03", true);
    window.PROGRESO.registrarNotaClase(datos, "m1", "m1-c03", "Recordar usar git switch -c.");
    await esperarMicrotareas(900);

    const upsertClase = supabaseFalso.llamadas.find(
      (c) => c.tabla === "casillas" && c.operacion === "upsert" && c.datos.clave === "clase:m1-c03"
    );
    assert.ok(upsertClase, "Debe guardar clase:m1-c03 en casillas");
    assert.equal(upsertClase.onConflict, "estudiante_id,clave");
    assert.equal(upsertClase.datos.marcada, true);
    assert.equal("actualizado_en" in upsertClase.datos, false);

    const upsertNota = supabaseFalso.llamadas.find(
      (c) => c.tabla === "respuestas" && c.operacion === "upsert" && c.datos.clave === "nota:m1-c03"
    );
    assert.ok(upsertNota, "Debe guardar nota:m1-c03 en respuestas tras debounce");
    assert.equal(upsertNota.onConflict, "estudiante_id,clave");
    assert.equal(upsertNota.datos.texto, "Recordar usar git switch -c.");
    assert.equal("actualizado_en" in upsertNota.datos, false);
  });
});
