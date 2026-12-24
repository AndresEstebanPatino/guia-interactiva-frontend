const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("Estabilidad del reproductor de YouTube — sesión, DOM intacto, reutilización y fin de tramo", () => {
  it("haCambiadoLaSesion: false con mismo uid y rol (TOKEN_REFRESHED / SIGNED_IN repetido), true si cambia uid, rol o estado", async () => {
    const { window, supabaseFalso } = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      usuarioGithub: "salomon"
    });

    assert.equal(typeof window.SESION.haCambiadoLaSesion, "function", "Debe exportar haCambiadoLaSesion");
    const { haCambiadoLaSesion } = window.SESION;

    const estA = {
      cargando: false,
      sesion: { user: { id: "est-1" }, access_token: "tok-1" },
      perfil: { id: "est-1", rol: "estudiante" },
      sesionCaducada: false
    };
    const estARefrescado = {
      cargando: false,
      sesion: { user: { id: "est-1" }, access_token: "tok-2" },
      perfil: { id: "est-1", rol: "estudiante" },
      sesionCaducada: false
    };
    const estOtroRol = {
      cargando: false,
      sesion: { user: { id: "est-1" }, access_token: "tok-2" },
      perfil: { id: "est-1", rol: "mentor" },
      sesionCaducada: false
    };
    const estOtroUid = {
      cargando: false,
      sesion: { user: { id: "est-2" }, access_token: "tok-3" },
      perfil: { id: "est-2", rol: "estudiante" },
      sesionCaducada: false
    };
    const sinSesion = {
      cargando: false,
      sesion: null,
      perfil: null,
      sesionCaducada: false
    };

    assert.equal(haCambiadoLaSesion(estA, estARefrescado), false, "Refrescar token con mismo uid/rol no cambia la sesión");
    assert.equal(haCambiadoLaSesion(estA, estOtroRol), true, "Cambio de rol sí cambia la sesión");
    assert.equal(haCambiadoLaSesion(estA, estOtroUid), true, "Cambio de uid sí cambia la sesión");
    assert.equal(haCambiadoLaSesion(sinSesion, estA), true, "Iniciar sesión desde anónimo sí cambia");
    assert.equal(haCambiadoLaSesion(estA, sinSesion), true, "Cerrar sesión sí cambia");

    // Comprobamos que TOKEN_REFRESHED y SIGNED_IN con mismo uid/rol NO emiten sesion:cambio
    let eventosEmitidos = 0;
    window.addEventListener("sesion:cambio", () => {
      eventosEmitidos += 1;
    });
    let llamadasSuscriptor = 0;
    window.SESION.suscribirse(() => {
      llamadasSuscriptor += 1;
    });

    const sesionActual = window.SESION.obtenerEstado().sesion;
    supabaseFalso.dispararCambioAuth("TOKEN_REFRESHED", Object.assign({}, sesionActual, { access_token: "nuevo-tok" }));
    supabaseFalso.dispararCambioAuth("SIGNED_IN", Object.assign({}, sesionActual, { access_token: "otro-tok" }));
    await new Promise((r) => setTimeout(r, 40));

    assert.equal(eventosEmitidos, 0, "TOKEN_REFRESHED / SIGNED_IN con mismo uid y rol NO debe emitir sesion:cambio");
    assert.equal(llamadasSuscriptor, 0, "Tampoco debe disparar oyentes de SESION.suscribirse");
  });

  it("debeReutilizarReproductor y Matiz #1 (embed con end vs YT.Player sin end)", async () => {
    const { window } = await crearEntorno();
    const { debeReutilizarReproductor, construirUrlEmbed, construirOpcionesPlayerYT } = window.CLASES;
    assert.equal(typeof debeReutilizarReproductor, "function", "Debe exportar debeReutilizarReproductor");

    const claseGit1 = { id: "m1-c02", tipo: "video", video: { id: "3GymExBkKjE", inicio: 196, fin: 876 } };
    const claseGit2 = { id: "m1-c03", tipo: "video", video: { id: "3GymExBkKjE", inicio: 876, fin: 1500 } };
    const claseOtroVideo = { id: "m1-c09", tipo: "video", video: { id: "otroVideoId", inicio: 0, fin: 300 } };
    const claseSeccion = { id: "m1-c01", tipo: "seccion", seccion: "reto" };

    assert.equal(debeReutilizarReproductor(claseGit1, claseGit2), true, "Mismo video.id debe reutilizar reproductor");
    assert.equal(debeReutilizarReproductor(claseGit1, claseOtroVideo), false, "Distinto video.id crea uno nuevo");
    assert.equal(debeReutilizarReproductor(claseGit1, claseSeccion), false, "Cambiar a sección no reutiliza");
    assert.equal(debeReutilizarReproductor(null, claseGit1), false);

    // Matiz 1: respaldo sin iframe_api (iframe simple) SÍ conserva end en la URL
    const urlRespaldo = construirUrlEmbed(claseGit1.video);
    assert.ok(urlRespaldo.includes("end=876"), "El embed estático de respaldo debe conservar end=876");

    // Matiz 1: con YT.Player se omite end para poder saltar a tramos posteriores sin recrear el reproductor
    const optsYT = construirOpcionesPlayerYT(claseGit1.video, "https://andresestebanpatino.github.io");
    assert.equal("end" in optsYT.playerVars, false, "YT.Player debe omitir playerVars.end");
    assert.equal(optsYT.playerVars.start, 196);
  });

  it("Matiz #2 y #3: pausa solo una vez al llegar a fin, y seek manual fuera del tramo no suma tiempo ni corrige", async () => {
    const { window } = await crearEntorno({ rol: "estudiante", uid: "est-1" });
    const {
      crearEstadoVisualizacion,
      registrarAvanceVisualizacion,
      debePausarAlFinDeTramo
    } = window.CLASES;
    assert.equal(typeof debePausarAlFinDeTramo, "function", "Debe exportar debePausarAlFinDeTramo");

    const estado = crearEstadoVisualizacion({ inicio: 100, fin: 200 });

    // Matiz 3: seek manual ANTES de inicio (50 → 54) no cuenta para el 80 %
    registrarAvanceVisualizacion(estado, 50, 500);
    registrarAvanceVisualizacion(estado, 52, 500);
    registrarAvanceVisualizacion(estado, 54, 500);
    assert.equal(estado.segundosVistos, 0, "Tiempo visto antes de inicio no debe sumarse");

    // Tiempo dentro del tramo (100 → 104) sí suma
    registrarAvanceVisualizacion(estado, 100, 500);
    registrarAvanceVisualizacion(estado, 102, 500);
    registrarAvanceVisualizacion(estado, 104, 500);
    assert.equal(estado.segundosVistos, 4);

    // Antes de llegar a fin, no pausa
    assert.equal(debePausarAlFinDeTramo(estado, 199), false);

    // Al llegar a fin, pausa UNA vez
    assert.equal(debePausarAlFinDeTramo(estado, 200), true, "Debe pausar al llegar a fin por primera vez");
    estado.pausadoAlFin = true;

    // Si el estudiante vuelve a darle play y sigue después de fin (202, 204): NO vuelve a pausar ni suma tiempo
    assert.equal(debePausarAlFinDeTramo(estado, 202), false, "No debe volver a pausar si el estudiante reanuda");
    registrarAvanceVisualizacion(estado, 202, 500);
    registrarAvanceVisualizacion(estado, 204, 500);
    assert.equal(estado.segundosVistos, 4, "Tiempo visto después de fin no debe sumarse");
  });

  it("el iframe del video mantiene exactamente la misma referencia DOM ante TOKEN_REFRESHED, sync de progreso, cabecera y notificaciones", async () => {
    const { window, document, supabaseFalso } = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "profe",
      pagina: "modulo",
      pathname: "/ruta-frontend/modulo.html",
      search: "?id=m1&clase=m1-c02",
      incluirRenderModulo: true
    });

    await new Promise((r) => setTimeout(r, 30));
    const iframeInicial = document.getElementById("iframe-video-clase");
    assert.ok(iframeInicial, "Debe existir #iframe-video-clase al abrir una clase de video");

    // Disparamos todos los eventos ajenos a cambiar de clase
    const sesionActual = window.SESION.obtenerEstado().sesion;
    supabaseFalso.dispararCambioAuth("TOKEN_REFRESHED", Object.assign({}, sesionActual, { access_token: "ref-1" }));
    supabaseFalso.dispararCambioAuth("SIGNED_IN", Object.assign({}, sesionActual, { access_token: "ref-2" }));
    window.CABECERA.pintar();
    window.CABECERA.actualizarEstadoSyncDiscreto("guardado");
    window.CABECERA.actualizarInsigniaMensajes(3);
    await window.NOTIFICACIONES.cargarNotificaciones();
    window.PROGRESO.actualizarIndicadorSync("guardado");
    await new Promise((r) => setTimeout(r, 40));

    const iframeDespues = document.getElementById("iframe-video-clase");
    assert.equal(iframeDespues, iframeInicial, "El iframe del video debe ser exactamente la misma referencia DOM");
  });

  it("reutiliza YT.Player entre clases del mismo video.id con seekTo(inicio, true) y pausa una sola vez al llegar a fin", async () => {
    // Preparamos entorno con todas las clases de m0 y m0e vistas + entregas para que m1 esté desbloqueado para estudiante
    const ent = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "profe",
      pagina: "modulo",
      pathname: "/ruta-frontend/modulo.html",
      search: "?id=m1&clase=m1-c02",
      scripts: null,
      incluirRenderModulo: false
    });

    // Inyectamos un YT.Player falso ANTES de cargar render-modulo.js
    const llamadasPlayer = { creados: 0, seeks: [], pausas: 0, destruidos: 0, ultimaInstancia: null };
    let tiempoSimulado = 0;

    ent.window.YT = {
      PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2 },
      Player: function FakeYTPlayer(idObj, config) {
        llamadasPlayer.creados += 1;
        this._config = config;
        this._iframe = ent.document.createElement("iframe");
        this._iframe.id = "iframe-yt-falso-" + llamadasPlayer.creados;
        const cont = ent.document.getElementById(idObj);
        if (cont) cont.appendChild(this._iframe);
        this.getIframe = () => this._iframe;
        this.getCurrentTime = () => tiempoSimulado;
        this.getDuration = () => 18000;
        this.seekTo = (seg, allow) => {
          llamadasPlayer.seeks.push({ seg, allow });
          tiempoSimulado = seg;
        };
        this.pauseVideo = () => {
          llamadasPlayer.pausas += 1;
        };
        this.destroy = () => {
          llamadasPlayer.destruidos += 1;
        };
        llamadasPlayer.ultimaInstancia = this;
        if (config && config.events && typeof config.events.onReady === "function") {
          config.events.onReady({ target: this });
        }
      }
    };

    // Ahora cargamos js/render-modulo.js manualmente sobre este entorno
    const fs = require("node:fs");
    const path = require("node:path");
    const vm = require("node:vm");
    const { RAIZ_PROYECTO } = require("../helpers/entorno");
    const codigoRender = fs.readFileSync(path.join(RAIZ_PROYECTO, "js/render-modulo.js"), "utf8");
    vm.runInContext(codigoRender, ent.contexto, { filename: "js/render-modulo.js" });

    // Encontramos 2 clases consecutivas de m1 que compartan el mismo video.id (3GymExBkKjE)
    const clasesM1 = ent.window.RUTA_CLASES.m1;
    const videosGit = clasesM1.filter((c) => c.tipo === "video" && c.video && c.video.id === "3GymExBkKjE");
    assert.ok(videosGit.length >= 2, "m1 debe tener al menos 2 clases compartiendo 3GymExBkKjE");

    const primera = videosGit[0];
    const segunda = videosGit[1];

    // Navegamos a la primera clase de Git
    ent.window.RENDER_MODULO.irAClase("m1", primera.id, { actualizarHistorial: false, moverFocoTitulo: false });
    assert.equal(llamadasPlayer.creados, 1, "Debe crear exactamente 1 YT.Player para el video");
    const iframeHostAntes = ent.document.getElementById("reproductor-yt-host");
    const iframeAntes = llamadasPlayer.ultimaInstancia.getIframe();

    // Pasamos a la segunda clase del MISMO video.id → debe REUTILIZAR el reproductor con seekTo
    ent.window.RENDER_MODULO.irAClase("m1", segunda.id, { actualizarHistorial: false, moverFocoTitulo: false });
    assert.equal(llamadasPlayer.creados, 1, "NO debe crear un nuevo YT.Player para el mismo video.id");
    assert.equal(llamadasPlayer.destruidos, 0, "NO debe destruir el YT.Player existente");
    assert.equal(ent.document.getElementById("reproductor-yt-host"), iframeHostAntes, "El host del reproductor debe ser el mismo nodo");
    assert.equal(llamadasPlayer.ultimaInstancia.getIframe(), iframeAntes, "El iframe del player debe ser el mismo nodo");
    assert.ok(
      llamadasPlayer.seeks.some((s) => s.seg === segunda.video.inicio && s.allow === true),
      `Debe llamar seekTo(${segunda.video.inicio}, true)`
    );

    // Simulamos llegar al fin de la segunda clase → pausa UNA sola vez y muestra "Fin de esta clase"
    if (segunda.video.fin !== null) {
      tiempoSimulado = segunda.video.fin;
      ent.window.RENDER_MODULO.comprobarTickReproductor();
      assert.equal(llamadasPlayer.pausas, 1, "Debe pausar al llegar a fin");
      const avisoFin = ent.document.getElementById("aviso-fin-clase");
      assert.ok(avisoFin && !avisoFin.hidden, "Debe mostrarse #aviso-fin-clase");
      assert.ok(
        (avisoFin.textContent + avisoFin.innerHTML).includes("Fin de esta clase"),
        "El aviso debe decir 'Fin de esta clase'"
      );

      // Si el usuario vuelve a darle play y avanza más allá de fin, NO vuelve a pausar
      tiempoSimulado = segunda.video.fin + 5;
      ent.window.RENDER_MODULO.comprobarTickReproductor();
      assert.equal(llamadasPlayer.pausas, 1, "No debe volver a pausar tras el primer aviso de fin de clase");
    }
  });
});
