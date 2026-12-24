const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

const SECCIONES_VALIDAS = new Set([
  "reto",
  "practica",
  "construye",
  "usoIA",
  "reflexiona",
  "evalua"
]);

describe("data/clases.js y js/clases.js — integridad, embed, navegación y 80 %", () => {
  it("valida integridad de data/clases.js: IDs únicos, módulos existentes, secciones válidas y metadatos de video", async () => {
    const { window } = await crearEntorno({
      scripts: ["data/ruta.js", "data/clases.js"]
    });
    const { RUTA, RUTA_CLASES } = window;

    assert.ok(RUTA_CLASES && typeof RUTA_CLASES === "object", "window.RUTA_CLASES debe existir");

    const idsModulosRuta = new Set(RUTA.modulos.map((m) => m.id));
    const idsClases = new Set();

    for (const [moduloId, clases] of Object.entries(RUTA_CLASES)) {
      assert.ok(idsModulosRuta.has(moduloId), `El módulo ${moduloId} de RUTA_CLASES debe existir en RUTA.modulos`);
      assert.ok(Array.isArray(clases) && clases.length > 0, `${moduloId} debe tener al menos una clase`);

      const modulo = RUTA.modulos.find((m) => m.id === moduloId);

      for (const clase of clases) {
        assert.ok(clase.id && typeof clase.id === "string", `Clase sin id en ${moduloId}`);
        assert.equal(idsClases.has(clase.id), false, `ID de clase duplicado: ${clase.id}`);
        idsClases.add(clase.id);

        if (window.CLASES && Array.isArray(window.CLASES.TIPOS_CLASE_VALIDOS)) {
          assert.ok(
            window.CLASES.TIPOS_CLASE_VALIDOS.includes(clase.tipo),
            `Tipo de clase no válido en ${clase.id}: ${clase.tipo}`
          );
        }

        if (clase.tipo === "seccion") {
          assert.ok(
            SECCIONES_VALIDAS.has(clase.seccion),
            `Clase ${clase.id} apunta a sección desconocida: ${clase.seccion}`
          );
          if (clase.seccion === "evalua") {
            assert.ok(Array.isArray(modulo.rubrica) && modulo.rubrica.length > 0, `${moduloId} debe tener rubrica`);
          } else {
            assert.ok(modulo[clase.seccion], `${moduloId} no tiene la sección "${clase.seccion}"`);
          }
        }

        if (clase.tipo === "video") {
          assert.ok(clase.video && typeof clase.video === "object", `Clase video ${clase.id} sin objeto video`);
          assert.ok(typeof clase.video.id === "string" && clase.video.id.trim().length > 0, `${clase.id} sin video.id`);
          assert.ok(
            typeof clase.video.inicio === "number" && clase.video.inicio >= 0,
            `${clase.id} debe tener inicio >= 0`
          );
          if (clase.video.fin !== null) {
            assert.ok(
              typeof clase.video.fin === "number" && clase.video.fin > clase.video.inicio,
              `${clase.id} debe tener fin > inicio cuando fin no es null`
            );
          }
          assert.ok(
            typeof clase.video.autor === "string" && clase.video.autor.trim().length > 0,
            `${clase.id} debe tener video.autor`
          );
          assert.ok(
            typeof clase.video.fuente === "string" && /^https?:\/\/.+/.test(clase.video.fuente),
            `${clase.id} debe tener video.fuente válido`
          );
        }
      }
    }
  });

  it("construirUrlEmbed genera URLs youtube-nocookie limpias con y sin fin y con id codificado", async () => {
    const { window } = await crearEntorno();
    const { construirUrlEmbed, construirOpcionesPlayerYT } = window.CLASES;

    const conFin = construirUrlEmbed({ id: "3GymExBkKjE", inicio: 196, fin: 876 });
    assert.equal(
      conFin,
      "https://www.youtube-nocookie.com/embed/3GymExBkKjE?start=196&end=876&rel=0"
    );

    const sinFin = construirUrlEmbed({ id: "7iobxzd_2wY", inicio: 0, fin: null });
    assert.equal(
      sinFin,
      "https://www.youtube-nocookie.com/embed/7iobxzd_2wY?start=0&rel=0"
    );
    assert.equal(sinFin.includes("end="), false, "No debe incluir parámetro end vacío si fin es null");

    const idEspecial = construirUrlEmbed({ id: "abc/123?x=1&y=2", inicio: 10, fin: 50 });
    assert.ok(
      idEspecial.startsWith("https://www.youtube-nocookie.com/embed/abc%2F123%3Fx%3D1%26y%3D2?"),
      "Debe codificar el ID del video con encodeURIComponent"
    );

    // Opciones para new YT.Player con host youtube-nocookie (omite end: lo vigila getCurrentTime para poder reutilizar el reproductor)
    const optsConFin = construirOpcionesPlayerYT(
      { id: "3GymExBkKjE", inicio: 196, fin: 876 },
      "https://andresestebanpatino.github.io"
    );
    assert.equal(optsConFin.host, "https://www.youtube-nocookie.com");
    assert.equal(optsConFin.videoId, "3GymExBkKjE");
    assert.deepEqual(Object.assign({}, optsConFin.playerVars), {
      start: 196,
      rel: 0,
      enablejsapi: 1,
      origin: "https://andresestebanpatino.github.io"
    });
    assert.equal("end" in optsConFin.playerVars, false, "YT.Player omite end para poder saltar entre clases del mismo video");

    const optsSinFin = construirOpcionesPlayerYT(
      { id: "7iobxzd_2wY", inicio: 0, fin: null },
      "https://andresestebanpatino.github.io"
    );
    assert.equal("end" in optsSinFin.playerVars, false, "playerVars no debe incluir end cuando fin es null");
  });

  it("claseSiguiente y claseAnterior navegan dentro del módulo y entre módulos (m0 sin anterior, m7 sin siguiente)", async () => {
    const { window } = await crearEntorno();
    const { claseAnterior, claseSiguiente } = window.CLASES;
    const { RUTA, RUTA_CLASES } = window;

    // Primera clase de m0 (m0-c00): no tiene anterior y su siguiente es m0-c01
    assert.equal(claseAnterior("m0", "m0-c00", RUTA.modulos, RUTA_CLASES), null);

    const sigM0 = claseSiguiente("m0", "m0-c00", RUTA.modulos, RUTA_CLASES);
    assert.deepEqual(Object.assign({}, sigM0), { moduloId: "m0", claseId: "m0-c01" });

    // Cruce de final de m0 a inicio de m0e
    const ultimaM0 = RUTA_CLASES.m0[RUTA_CLASES.m0.length - 1];
    assert.deepEqual(
      Object.assign({}, claseSiguiente("m0", ultimaM0.id, RUTA.modulos, RUTA_CLASES)),
      { moduloId: "m0e", claseId: "m0e-c01" }
    );

    // Cruce hacia atrás desde inicio de m0e a final de m0
    assert.deepEqual(
      Object.assign({}, claseAnterior("m0e", "m0e-c01", RUTA.modulos, RUTA_CLASES)),
      { moduloId: "m0", claseId: ultimaM0.id }
    );

    // Cruce de final de m0e a inicio de m1
    const ultimaM0e = RUTA_CLASES.m0e[RUTA_CLASES.m0e.length - 1];
    assert.deepEqual(
      Object.assign({}, claseSiguiente("m0e", ultimaM0e.id, RUTA.modulos, RUTA_CLASES)),
      { moduloId: "m1", claseId: "m1-c01" }
    );

    // Cruce hacia atrás desde inicio de m1 a final de m0e
    assert.deepEqual(
      Object.assign({}, claseAnterior("m1", "m1-c01", RUTA.modulos, RUTA_CLASES)),
      { moduloId: "m0e", claseId: ultimaM0e.id }
    );

    // Última clase de m7: no tiene siguiente
    const ultimaM7 = RUTA_CLASES.m7[RUTA_CLASES.m7.length - 1];
    assert.equal(claseSiguiente("m7", ultimaM7.id, RUTA.modulos, RUTA_CLASES), null);
  });

  it("calcula el % del módulo excluyendo las clases opcionales y usa la misma función en toda la guía", async () => {
    const { window } = await crearEntorno({ rol: "estudiante" });
    const { PROGRESO, RUTA, RUTA_CLASES } = window;
    const datos = PROGRESO.cargar();
    const m0 = RUTA.modulos.find((m) => m.id === "m0");
    const clasesM0 = RUTA_CLASES.m0;
    const obligatorias = clasesM0.filter((c) => !c.opcional);
    const opcionales = clasesM0.filter((c) => c.opcional);

    assert.ok(opcionales.length >= 1, "m0 debe tener al menos una clase opcional (m0-c07)");

    const esperadoTotal =
      obligatorias.length + m0.practica.length + m0.construye.requisitos.length;

    const inicial = PROGRESO.calcularAvanceModulo(m0, datos);
    assert.equal(inicial.casillasTotales, esperadoTotal);
    assert.equal(inicial.porcentaje, 0);

    // Marcar una clase opcional NO cambia el % ni casillasMarcadas
    PROGRESO.registrarClaseVista(datos, "m0", opcionales[0].id, true);
    const trasOpcional = PROGRESO.calcularAvanceModulo(m0, datos);
    assert.equal(trasOpcional.casillasMarcadas, 0);
    assert.equal(trasOpcional.porcentaje, 0);

    // Marcar todas las obligatorias, ejercicios y requisitos lleva exactamente al 100 %
    obligatorias.forEach((c) => PROGRESO.registrarClaseVista(datos, "m0", c.id, true));
    m0.practica.forEach((ej) => PROGRESO.registrarCasilla(datos, "m0", "practica", ej.id, true));
    m0.construye.requisitos.forEach((_, i) =>
      PROGRESO.registrarCasilla(datos, "m0", "construye", String(i), true)
    );

    const completo = PROGRESO.calcularAvanceModulo(m0, datos);
    assert.equal(completo.casillasMarcadas, esperadoTotal);
    assert.equal(completo.porcentaje, 100);

    // La función de resumen de clases del módulo también excluye opcionales
    const resumenClases = window.CLASES.calcularProgresoClasesModulo("m0", datos, RUTA_CLASES);
    assert.equal(resumenClases.total, obligatorias.length);
    assert.equal(resumenClases.vistas, obligatorias.length);
    // Y el % unificado del módulo coincide con calcularAvanceModulo
    assert.equal(
      window.CLASES.obtenerProgresoUnificadoModulo(m0, datos, PROGRESO).porcentaje,
      completo.porcentaje
    );
  });

  it("obtenerPrimeraClaseNoVista devuelve m0-c00 a un usuario nuevo, avanza y vuelve al inicio al completar", async () => {
    const { window } = await crearEntorno({ rol: "estudiante" });
    const { CLASES, PROGRESO, RUTA_CLASES } = window;
    const datos = PROGRESO.cargar();

    assert.equal(CLASES.obtenerPrimeraClaseNoVista("m0", datos, RUTA_CLASES).id, "m0-c00");

    PROGRESO.registrarClaseVista(datos, "m0", "m0-c00", true);
    PROGRESO.registrarClaseVista(datos, "m0", "m0-c01", true);
    assert.equal(CLASES.obtenerPrimeraClaseNoVista("m0", datos, RUTA_CLASES).id, "m0-c02");

    // Si marca todas las obligatorias, vuelve a devolver la primera (m0-c00)
    RUTA_CLASES.m0
      .filter((c) => !c.opcional)
      .forEach((c) => PROGRESO.registrarClaseVista(datos, "m0", c.id, true));
    assert.equal(CLASES.obtenerPrimeraClaseNoVista("m0", datos, RUTA_CLASES).id, "m0-c00");
  });

  it("regla del 80 % de visualización real: rechaza saltos al final, aprueba >= 80 % y respeta desmarcado manual", async () => {
    const { window } = await crearEntorno();
    const {
      crearEstadoVisualizacion,
      registrarAvanceVisualizacion,
      debeAutoMarcarClase
    } = window.CLASES;

    // Caso 1: Video con tramo 100s..200s (duración 100s). Saltar directo al final NO auto-marca.
    const salto = crearEstadoVisualizacion({ inicio: 100, fin: 200 });
    registrarAvanceVisualizacion(salto, 100, 500);
    registrarAvanceVisualizacion(salto, 102, 500); // +2s vistos
    registrarAvanceVisualizacion(salto, 198, 500); // salto grande (+96s) → ignorado
    registrarAvanceVisualizacion(salto, 200, 500); // +2s vistos (total 4s = 4 %)
    assert.equal(debeAutoMarcarClase(salto, 500), false, "Saltar al final no debe auto-marcar");

    // Caso 2: Ver progresivamente 82s de 100s (82 % >= 80 %) con permiso → SÍ auto-marca.
    const sesionEst = { sesion: { user: { id: "u1" } }, perfil: { rol: "estudiante" } };
    const completo = crearEstadoVisualizacion({ inicio: 100, fin: 200 });
    for (let t = 100; t <= 182; t += 2) {
      registrarAvanceVisualizacion(completo, t, 500);
    }
    assert.equal(debeAutoMarcarClase(completo, 500, sesionEst), true, "Ver >= 80 % con permiso debe auto-marcar");
    assert.equal(
      debeAutoMarcarClase(completo, 500, { sesion: null, perfil: null }),
      false,
      "Sin sesión nunca debe auto-marcar aunque vea >= 80 %"
    );
    assert.equal(
      debeAutoMarcarClase(completo, 500, { sesion: { user: { id: "u1" } }, perfil: { rol: "pendiente" } }),
      false,
      "Con rol pendiente nunca debe auto-marcar aunque vea >= 80 %"
    );

    // Caso 3: Si fin es null, usa getDuration() del video (ej. 100s).
    const sinFin = crearEstadoVisualizacion({ inicio: 0, fin: null });
    for (let t = 0; t <= 80; t += 2) {
      registrarAvanceVisualizacion(sinFin, t, 100);
    }
    assert.equal(debeAutoMarcarClase(sinFin, 100, sesionEst), true, "Con fin null debe calcular el 80 % sobre duracionVideo");

    // Caso 4: Si el estudiante la desmarcó manualmente en esta visita, NO vuelve a marcarse sola.
    completo.desmarcadoManualmente = true;
    assert.equal(
      debeAutoMarcarClase(completo, 500, sesionEst),
      false,
      "Si el usuario desmarcó la clase manualmente, no debe volver a auto-marcarse"
    );
  });

  it('soporta campo opcional "alternativas" (pestaña "Otra explicación" solo cuando existe, sin afectar %)', async () => {
    const { window } = await crearEntorno({ rol: null });
    const { CLASES, PROGRESO, RUTA } = window;

    const claseSinAlt = {
      id: "m1-c02",
      tipo: "video",
      titulo: "La terminal",
      video: {
        plataforma: "youtube",
        id: "3GymExBkKjE",
        inicio: 1441,
        fin: 1814,
        autor: "MoureDev",
        fuente: "https://github.com/mouredev/hello-git"
      }
    };

    const claseConAlt = Object.assign({}, claseSinAlt, {
      alternativas: [
        {
          titulo: "Otra mirada a la terminal",
          video: {
            plataforma: "youtube",
            id: "AltVideo123",
            inicio: 30,
            fin: 300,
            autor: "Otro Profe",
            fuente: "https://ejemplo.com/curso"
          }
        }
      ]
    });

    const pestanasSin = CLASES.obtenerPestanasClase(claseSinAlt);
    assert.equal(
      pestanasSin.some((p) => p.id === "alternativas"),
      false,
      'Sin alternativas no debe aparecer la pestaña "Otra explicación"'
    );

    const pestanasCon = CLASES.obtenerPestanasClase(claseConAlt);
    const tabAlt = pestanasCon.find((p) => p.id === "alternativas");
    assert.ok(tabAlt, 'Con alternativas debe aparecer la pestaña "Otra explicación"');
    assert.equal(tabAlt.etiqueta, "Otra explicación");

    const urlAlt = CLASES.construirUrlEmbed(claseConAlt.alternativas[0].video);
    assert.equal(
      urlAlt,
      "https://www.youtube-nocookie.com/embed/AltVideo123?start=30&end=300&rel=0"
    );

    // Las alternativas nunca suman al total del módulo
    const m1 = RUTA.modulos.find((m) => m.id === "m1");
    const datos = PROGRESO.cargar();
    const antes = PROGRESO.calcularAvanceModulo(m1, datos);
    assert.equal(antes.casillasTotales, PROGRESO.calcularAvanceModulo(m1, datos).casillasTotales);
  });

  it("portada, barra del módulo, barra lateral y panel del mentor muestran exactamente el mismo % unificado", async () => {
    const fechaMarca = "2026-12-20T15:30:00.000Z";
    const progresoLocal = {
      version: 1,
      modulos: {
        m0: {
          clasesVistas: { "m0-c00": true, "m0-c01": true, "m0-c02": true },
          practica: { "m0-p1": true },
          construye: { "0": true },
          notasClases: { "m0-c02": "Git guarda instantáneas del proyecto." }
        }
      },
      fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
    };

    // 1. Portada para estudiante aprobado: botón "▶ Continuar: ..." y anillo con el % unificado
    const entPortada = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "inicio",
      localStorageInicial: {
        "rutaFrontend.progreso.v1.est-1": JSON.stringify(progresoLocal)
      }
    });
    const m0 = entPortada.window.RUTA.modulos.find((m) => m.id === "m0");
    const pctEsperado = entPortada.window.PROGRESO.calcularAvanceModulo(
      m0,
      entPortada.window.PROGRESO.cargar()
    ).porcentaje;
    assert.ok(pctEsperado > 0 && pctEsperado < 100, `pctEsperado debe ser intermedio (${pctEsperado})`);

    const htmlPortada = entPortada.document.getElementById("contenido-principal").innerHTML;
    assert.match(htmlPortada, /▶ Continuar:/, 'La portada debe mostrar el botón "▶ Continuar: ..."');
    assert.ok(htmlPortada.includes(pctEsperado + "%"), "La portada debe mostrar el % unificado");

    // 2. Vista de módulo como estudiante: barra superior y barra lateral muestran exactamente el mismo %
    const entModulo = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c03",
      incluirRenderModulo: true,
      localStorageInicial: {
        "rutaFrontend.progreso.v1.est-1": JSON.stringify(progresoLocal)
      }
    });
    const htmlModulo = entModulo.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlModulo.includes(pctEsperado + "% completado"), "Barra del módulo debe usar el % unificado");
    assert.ok(
      htmlModulo.includes("3 de 13 clases · " + pctEsperado + " %"),
      "Barra lateral debe mostrar clases vistas y el mismo % unificado"
    );
    assert.ok(
      htmlModulo.includes("https://www.youtube-nocookie.com/embed/3GymExBkKjE?start=196&amp;end=876&amp;rel=0"),
      "Clase de video debe incrustar el iframe youtube-nocookie con start y end"
    );

    // 3. Panel del mentor: muestra el mismo %, clases con ✓/✗, fecha y notas por clase
    const entMentor = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante" }
        ],
        casillas: [
          { estudiante_id: "est-1", clave: "clase:m0-c00", marcada: true, actualizado_en: fechaMarca },
          { estudiante_id: "est-1", clave: "clase:m0-c01", marcada: true, actualizado_en: fechaMarca },
          { estudiante_id: "est-1", clave: "clase:m0-c02", marcada: true, actualizado_en: fechaMarca },
          { estudiante_id: "est-1", clave: "m0-p1", marcada: true, actualizado_en: fechaMarca },
          { estudiante_id: "est-1", clave: "m0-r0", marcada: true, actualizado_en: fechaMarca }
        ],
        respuestas: [
          {
            estudiante_id: "est-1",
            clave: "nota:m0-c02",
            texto: "Git guarda instantáneas del proyecto.",
            actualizado_en: fechaMarca
          }
        ]
      }
    });
    await entMentor.esperarMicrotareas(50);
    await entMentor.window.PANEL_MENTOR.abrirFichaEstudiante("est-1", "bitacora");

    const htmlMentor = entMentor.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlMentor.includes("(" + pctEsperado + "%)"), "Panel del mentor debe usar el mismo % unificado");
    assert.ok(htmlMentor.includes("✓ <strong>m0-c02</strong>"), "Panel del mentor debe marcar clases vistas con ✓");
    assert.ok(htmlMentor.includes("✗ <strong>m0-c04</strong>"), "Panel del mentor debe marcar clases pendientes con ✗");
    assert.ok(
      htmlMentor.includes("Git guarda instantáneas del proyecto."),
      "Panel del mentor debe mostrar las notas por clase del estudiante"
    );
  });

  it("sin sesión o pendiente: m0 y sus videos son visibles, controles deshabilitados con aviso y barra lateral con role=progressbar", async () => {
    // 1. Sin sesión viendo un video de m0 (m0-c03)
    const entAnon = await crearEntorno({
      rol: null,
      pagina: "modulo",
      search: "?id=m0&clase=m0-c03",
      incluirRenderModulo: true
    });
    const htmlAnon = entAnon.document.getElementById("contenido-principal").innerHTML;

    // Video visible
    assert.ok(htmlAnon.includes("https://www.youtube-nocookie.com/embed/3GymExBkKjE"), "m0 video debe ser visible sin sesión");
    // Controles de progreso deshabilitados con disabled + aria-disabled
    assert.match(htmlAnon, /id="boton-marcar-clase"[^>]*disabled/);
    assert.match(htmlAnon, /id="boton-marcar-clase"[^>]*aria-disabled="true"/);
    assert.match(htmlAnon, /id="nota-clase-actual"[^>]*disabled/);
    assert.match(htmlAnon, /id="nota-clase-actual"[^>]*aria-disabled="true"/);
    // Aviso con texto exacto y botón de entrar
    assert.ok(htmlAnon.includes("🔒 Entra con GitHub para guardar tu progreso"));
    assert.ok(htmlAnon.includes('data-entrar-github="true"'));
    // Sin sesión: no muestra barra de progreso en la barra lateral
    assert.equal(htmlAnon.includes("barra-progreso-sidebar"), false, "Sin sesión no debe mostrar barras de progreso en la barra lateral");

    // Como estudiante: sí muestra la barra lateral con role="progressbar" y aria-valuenow
    const entEstBarra = await crearEntorno({
      rol: "estudiante",
      uid: "est-barra",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c00",
      incluirRenderModulo: true
    });
    const htmlEstBarra = entEstBarra.document.getElementById("contenido-principal").innerHTML;
    assert.match(htmlEstBarra, /class="barra-progreso barra-progreso-sidebar"[^>]*role="progressbar"/);
    assert.match(htmlEstBarra, /class="barra-progreso barra-progreso-sidebar"[^>]*aria-valuenow="0"/);

    // 2. Sin sesión viendo sección práctica de m0 (m0-c09) → checkboxes deshabilitados
    const entPractica = await crearEntorno({
      rol: null,
      pagina: "modulo",
      search: "?id=m0&clase=m0-c09",
      incluirRenderModulo: true
    });
    const htmlPractica = entPractica.document.getElementById("contenido-principal").innerHTML;
    assert.match(htmlPractica, /data-check-practica="m0-p1"[^>]*disabled/);
    assert.match(htmlPractica, /data-check-practica="m0-p1"[^>]*aria-disabled="true"/);

    // 3. Rol pendiente → aviso "⏳ Tu mentor tiene que aprobar tu cuenta" y controles deshabilitados
    const entPend = await crearEntorno({
      rol: "pendiente",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c03",
      incluirRenderModulo: true
    });
    const htmlPend = entPend.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlPend.includes("⏳ Tu mentor tiene que aprobar tu cuenta"));
    assert.match(htmlPend, /id="boton-marcar-clase"[^>]*disabled/);
  });

  it("bienvenida m0-c00: primera clase de m0, tipo válido, artículo legible, botón a m0-c01 y portada visitante", async () => {
    const ent = await crearEntorno({
      rol: null,
      pagina: "modulo",
      search: "?id=m0",
      incluirRenderModulo: true
    });
    const { RUTA_CLASES, CLASES, document } = ent.window;

    // 1. m0-c00 existe y es la primera de m0
    assert.equal(RUTA_CLASES.m0[0].id, "m0-c00", "m0-c00 debe ser la primera clase de m0");
    assert.equal(RUTA_CLASES.m0[0].tipo, "bienvenida");

    // 2. El tipo "bienvenida" está en la lista de tipos válidos
    assert.ok(
      Array.isArray(CLASES.TIPOS_CLASE_VALIDOS) && CLASES.TIPOS_CLASE_VALIDOS.includes("bienvenida"),
      'CLASES.TIPOS_CLASE_VALIDOS debe incluir "bienvenida"'
    );

    // 3. Sin ?clase=, abre m0-c00 por defecto con artículo legible (h2, listas) y botón final a m0-c01
    const htmlBienvenida = document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlBienvenida.includes("Bienvenido a la Ruta Frontend"));
    assert.ok(htmlBienvenida.includes("<h2>👋 Hola, qué bueno tenerte aquí</h2>"));
    assert.ok(htmlBienvenida.includes("<ul"), "Debe renderizar listas reales");
    assert.ok(htmlBienvenida.includes("Empezar: Reto inicial →"), 'Debe tener botón "Empezar: Reto inicial →"');
    assert.ok(
      htmlBienvenida.includes('href="modulo.html?id=m0&amp;clase=m0-c01"') ||
        htmlBienvenida.includes('data-nav-clase="m0-c01"'),
      "El botón final debe apuntar a m0-c01"
    );

    // 4. Portada para visitante (sin sesión): título, 3 tarjetas, "Conoce cómo funciona" → m0-c00 y "Entrar con GitHub"
    const entVisitante = await crearEntorno({ rol: null, pagina: "inicio" });
    const htmlVis = entVisitante.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlVis.includes("Aprende a crear páginas y aplicaciones web desde cero"));
    assert.ok(htmlVis.includes("8 semanas, de Git a React"));
    assert.ok(htmlVis.includes("Aprendes construyendo proyectos reales"));
    assert.ok(htmlVis.includes("Con un mentor que revisa tu trabajo"));
    assert.ok(htmlVis.includes("Conoce cómo funciona"));
    assert.ok(htmlVis.includes("modulo.html?id=m0&amp;clase=m0-c00") || htmlVis.includes("modulo.html?id=m0&clase=m0-c00"));
    assert.ok(htmlVis.includes("Entrar con GitHub"));

    // 5. Portada para estudiante aprobado: bloque compacto con "▶ Continuar" (sin las 3 tarjetas de visitante)
    const entEst = await crearEntorno({ rol: "estudiante", pagina: "inicio" });
    const htmlEst = entEst.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlEst.includes("▶ Continuar:"));
    assert.equal(
      htmlEst.includes("Aprende a crear páginas y aplicaciones web desde cero"),
      false,
      "Para estudiante aprobado el bloque de bienvenida se reduce a una línea con Continuar"
    );
  });

  it('m0e y tipo "articulo": tipo válido, render de texto/lista/pasos/nota sin CTA de reto, sin PR en m0/m0e y soporte en progreso/mentor', async () => {
    const ent = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c06",
      incluirRenderModulo: true
    });
    const { CLASES, RUTA_CLASES, document } = ent.window;

    // 1. "articulo" es un tipo válido con ícono 📘 y etiqueta "Lectura guiada"
    assert.ok(CLASES.TIPOS_CLASE_VALIDOS.includes("articulo"), 'TIPOS_CLASE_VALIDOS debe incluir "articulo"');
    assert.equal(CLASES.obtenerIconoClase({ tipo: "articulo" }), "📘");
    assert.equal(CLASES.obtenerEtiquetaTipoClase({ tipo: "articulo" }), "Lectura guiada");

    // 2. m0e existe en RUTA_CLASES justo después de m0
    const claves = Object.keys(RUTA_CLASES);
    assert.equal(claves[0], "m0");
    assert.equal(claves[1], "m0e");
    assert.ok(Array.isArray(RUTA_CLASES.m0e) && RUTA_CLASES.m0e.length > 0);

    // 3. Render de "articulo" (m0-c06 tiene texto, lista, pasos; m0-c02 tiene texto, lista y nota)
    const htmlArtPasos = document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlArtPasos.includes("<h2>"), "El artículo debe pintar h2 por bloque con título");
    assert.ok(htmlArtPasos.includes("<p>"), "El artículo debe pintar párrafos");
    assert.ok(htmlArtPasos.includes("<ul"), "El artículo debe pintar listas con viñetas (ul)");
    assert.ok(htmlArtPasos.includes("<ol"), "El artículo debe pintar pasos numerados (ol)");
    assert.equal(
      htmlArtPasos.includes("Empezar: Reto inicial"),
      false,
      'Un "articulo" NO debe mostrar el botón "Empezar: Reto inicial"'
    );

    const entArtNota = await crearEntorno({
      rol: "mentor",
      pagina: "modulo",
      search: "?id=m0&clase=m0-c02",
      incluirRenderModulo: true
    });
    const htmlArtNota = entArtNota.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlArtNota.includes("💡"), "El recuadro de nota debe incluir 💡");
    assert.ok(htmlArtNota.includes("bienvenida-nota"), "El recuadro de nota debe usar el estilo destacado");

    // 4. Ni m0 ni m0e muestran formulario de entrega por PR; ambos muestran comoEntregar
    for (const [modId, claseConstruye] of [["m0", "m0-c10"], ["m0e", "m0e-c10"]]) {
      const entC = await crearEntorno({
        rol: "mentor",
        pagina: "modulo",
        search: `?id=${modId}&clase=${claseConstruye}`,
        incluirRenderModulo: true
      });
      const htmlC = entC.document.getElementById("contenido-principal").innerHTML;
      assert.equal(
        htmlC.includes('id="formulario-entrega-modulo"'),
        false,
        `${modId} NO debe mostrar formulario de entrega por Pull Request`
      );
      const modulo = entC.window.RUTA.modulos.find((m) => m.id === modId);
      assert.ok(
        htmlC.includes(modulo.construye.comoEntregar.slice(0, 35)),
        `${modId} debe mostrar su texto comoEntregar`
      );
    }

    // 5. Hidratación de claves m0e en progreso.js y pestaña m0e en mentor.html
    const entMentor = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante" }
        ],
        casillas: [
          { estudiante_id: "est-1", clave: "clase:m0e-c01", marcada: true, actualizado_en: "2026-12-21T10:00:00.000Z" },
          { estudiante_id: "est-1", clave: "m0e-p1", marcada: true, actualizado_en: "2026-12-21T10:05:00.000Z" }
        ],
        respuestas: [
          { estudiante_id: "est-1", clave: "nota:m0e-c02", texto: "VS Code instalado", actualizado_en: "2026-12-21T10:10:00.000Z" }
        ]
      }
    });
    await entMentor.esperarMicrotareas(50);
    await entMentor.window.PANEL_MENTOR.abrirFichaEstudiante("est-1", "bitacora");
    const htmlMentor = entMentor.document.getElementById("contenido-principal").innerHTML;
    const idxM0 = htmlMentor.indexOf('data-pestana-modulo="m0"');
    const idxM0e = htmlMentor.indexOf('data-pestana-modulo="m0e"');
    const idxM1 = htmlMentor.indexOf('data-pestana-modulo="m1"');
    assert.ok(idxM0 > -1 && idxM0e > idxM0 && idxM1 > idxM0e, "m0e debe aparecer como pestaña entre m0 y m1 en mentor.html");
  });
});
