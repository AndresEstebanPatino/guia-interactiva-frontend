/**
 * ============================================================================
 * GESTIÓN DE PROGRESO: localStorage + SUPABASE (Material de estudio para m5)
 * ============================================================================
 *
 * ¿Qué es `localStorage`?
 * Es un casillero dentro de tu navegador que guarda texto incluso si recargas
 * o cierras la pestaña. Como solo entiende texto (strings), usamos:
 * - `JSON.stringify(objeto)` para convertir un objeto JavaScript en texto JSON.
 * - `JSON.parse(texto)` para convertir ese texto de vuelta en objeto usable.
 *
 * ¿Cómo se combina con Supabase?
 * 1. Respuesta instantánea (optimista): al marcar una casilla o escribir,
 *    guardamos primero en `localStorage` para que la interfaz responda al instante.
 * 2. Fuente de verdad en la nube: si tienes sesión aprobada (rol estudiante o
 *    mentor), enviamos el cambio a Supabase usando `async / await` y `.upsert()`.
 *    `upsert` significa "inserta la fila si no existe, o actualízala si ya existe"
 *    usando `onConflict` sobre la clave primaria.
 * 3. Manejo de errores `{ data, error }`: Supabase no lanza excepción por errores
 *    de red o permisos; devuelve `{ data, error }`. Si no hay internet, guardamos
 *    el cambio en una cola local y reintentamos al volver la conexión (`online`).
 *    Si el error es de permisos RLS (`42501`), NO reintentamos en bucle.
 * 4. Migración y conflictos por fecha: guardamos un timestamp `actualizado_en`
 *    local por cada clave y, al iniciar sesión, comparamos clave por clave con
 *    la nube para que SIEMPRE gane el dato más reciente.
 */

(function () {
  const CLAVE_PROGRESO = "rutaFrontend.progreso.v1";
  const CLAVE_COLA = "rutaFrontend.colaSync.v1";
  const CLAVE_TEMA = "ruta_frontend_tema_v1";
  const MENSAJE_SIN_STORAGE = "Tu progreso no se podrá guardar en este navegador.";
  const DEBOUNCE_MS = 800;

  const TEXTOS_SYNC = {
    local: "🔒 Inicia sesión para guardar",
    guardando: "⏳ Guardando…",
    guardado: "☁️ Guardado",
    offline: "⚠️ Sin conexión: se guardará al reconectar"
  };

  let estadoEnMemoria = crearEstadoInicial();
  let colaEnMemoria = {};
  let temaEnMemoria = null;
  let avisoMostrado = false;
  let disponible = verificarDisponibilidad();
  let temporizadoresDebounce = {};
  let operacionesEnCurso = 0;
  let oyentesSincronizacion = [];
  let escuchasInicializadas = false;
  let ultimoUsuarioSincronizado = null;

  // ===========================================================================
  // Estructuras base y helpers de fecha/disponibilidad
  // ===========================================================================

  function crearEstadoInicial() {
    return {
      version: 1,
      modulos: {},
      fechas: {
        casillas: {},
        respuestas: {},
        autoevaluaciones: {}
      }
    };
  }

  function crearModuloVacio() {
    return {
      retoListo: false,
      notaReto: "",
      exploraListo: false,
      exploraVistos: {},
      clasesVistas: {},
      notasClases: {},
      practica: {},
      construye: {},
      extras: {},
      enlacePR: "",
      reflexiona: {},
      rubrica: {}
    };
  }

  function obtenerFechaHoyIso() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");
    return anio + "-" + mes + "-" + dia;
  }

  function ahoraIso() {
    return new Date().toISOString();
  }

  function aMilisegundos(iso) {
    if (!iso) {
      return 0;
    }
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? 0 : ms;
  }

  function verificarDisponibilidad() {
    try {
      const clavePrueba = "__prueba_rutaFrontend__";
      window.localStorage.setItem(clavePrueba, "ok");
      window.localStorage.removeItem(clavePrueba);
      return true;
    } catch (error) {
      return false;
    }
  }

  function mostrarAvisoSinStorageUnaVez() {
    if (avisoMostrado) {
      return;
    }
    avisoMostrado = true;
    if (typeof document === "undefined") {
      return;
    }
    const contenedorAviso = document.getElementById("aviso-almacenamiento");
    if (!contenedorAviso) {
      return;
    }
    const parrafo = contenedorAviso.querySelector("p");
    if (parrafo) {
      parrafo.textContent = MENSAJE_SIN_STORAGE;
    }
    contenedorAviso.hidden = false;
  }

  function asegurarEstructuraFechas(datos) {
    if (!datos.fechas || typeof datos.fechas !== "object") {
      datos.fechas = { casillas: {}, respuestas: {}, autoevaluaciones: {} };
    }
    if (!datos.fechas.casillas || typeof datos.fechas.casillas !== "object") {
      datos.fechas.casillas = {};
    }
    if (!datos.fechas.respuestas || typeof datos.fechas.respuestas !== "object") {
      datos.fechas.respuestas = {};
    }
    if (!datos.fechas.autoevaluaciones || typeof datos.fechas.autoevaluaciones !== "object") {
      datos.fechas.autoevaluaciones = {};
    }
    return datos.fechas;
  }

  function normalizarModulo(actual) {
    const base = crearModuloVacio();
    const origen = actual && typeof actual === "object" ? actual : {};

    return {
      retoListo: Boolean(origen.retoListo),
      notaReto: typeof origen.notaReto === "string" ? origen.notaReto : "",
      exploraListo: Boolean(origen.exploraListo),
      exploraVistos:
        origen.exploraVistos && typeof origen.exploraVistos === "object"
          ? origen.exploraVistos
          : base.exploraVistos,
      clasesVistas:
        origen.clasesVistas && typeof origen.clasesVistas === "object"
          ? origen.clasesVistas
          : base.clasesVistas,
      notasClases:
        origen.notasClases && typeof origen.notasClases === "object"
          ? origen.notasClases
          : base.notasClases,
      practica:
        origen.practica && typeof origen.practica === "object" ? origen.practica : base.practica,
      construye:
        origen.construye && typeof origen.construye === "object" ? origen.construye : base.construye,
      extras: origen.extras && typeof origen.extras === "object" ? origen.extras : base.extras,
      enlacePR: typeof origen.enlacePR === "string" ? origen.enlacePR : "",
      reflexiona:
        origen.reflexiona && typeof origen.reflexiona === "object"
          ? origen.reflexiona
          : base.reflexiona,
      rubrica:
        origen.rubrica && typeof origen.rubrica === "object" ? origen.rubrica : base.rubrica
    };
  }

  // ===========================================================================
  // Indicador visual de sincronización en la cabecera
  // ===========================================================================

  function puedeSincronizarConNube(estadoOpcional) {
    if (!window.SESION || typeof window.SESION.obtenerEstado !== "function") {
      return false;
    }
    const estado = estadoOpcional || window.SESION.obtenerEstado();
    if (!estado || !estado.sesion || !estado.perfil) {
      return false;
    }
    // Solo el rol "estudiante" sincroniza progreso personal; el mentor no hace la ruta.
    return estado.perfil.rol === "estudiante" && Boolean(window.SESION.obtenerCliente());
  }

  function obtenerUsuarioIdActivo() {
    if (!window.SESION || typeof window.SESION.obtenerEstado !== "function") {
      return null;
    }
    const estado = window.SESION.obtenerEstado();
    return estado && estado.sesion && estado.sesion.user ? estado.sesion.user.id : null;
  }

  function obtenerClaveProgresoUsuario(uidOpcional) {
    const uid = uidOpcional || obtenerUsuarioIdActivo();
    return uid ? CLAVE_PROGRESO + "." + uid : null;
  }

  function obtenerClaveColaUsuario(uidOpcional) {
    const uid = uidOpcional || obtenerUsuarioIdActivo();
    return uid ? CLAVE_COLA + "." + uid : null;
  }

  /**
   * Por privacidad en computadores compartidos, borramos las claves antiguas
   * sin `<uid>` sin leerlas jamás (pueden pertenecer a otra persona).
   */
  function borrarClavesAntiguasSinUid() {
    if (!disponible) {
      return;
    }
    try {
      window.localStorage.removeItem(CLAVE_PROGRESO);
      window.localStorage.removeItem(CLAVE_COLA);
      window.localStorage.removeItem("rutaFrontend.ultimaClase.v1");
    } catch (error) {
      // Ignoramos si localStorage está bloqueado.
    }
  }

  /**
   * Borra del localStorage todo lo perteneciente al usuario al cerrar sesión
   * (progreso, cola, última clase y avisos cerrados), conservando el tema.
   */
  function limpiarDatosUsuarioLocal(uidOpcional) {
    const uid = uidOpcional || obtenerUsuarioIdActivo();
    Object.keys(temporizadoresDebounce).forEach(function (k) {
      window.clearTimeout(temporizadoresDebounce[k]);
      delete temporizadoresDebounce[k];
    });
    estadoEnMemoria = crearEstadoInicial();
    colaEnMemoria = {};
    ultimoUsuarioSincronizado = null;

    if (!disponible) {
      return;
    }
    try {
      borrarClavesAntiguasSinUid();
      if (uid) {
        window.localStorage.removeItem(CLAVE_PROGRESO + "." + uid);
        window.localStorage.removeItem(CLAVE_COLA + "." + uid);
        window.localStorage.removeItem("rutaFrontend.ultimaClase.v1." + uid);
      }
      // Borramos también los avisos cerrados ("alerta-cerrada:*"), conservando solo el tema.
      const clavesABorrar = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.indexOf("alerta-cerrada:") === 0) {
          clavesABorrar.push(k);
        }
      }
      clavesABorrar.forEach(function (k) {
        window.localStorage.removeItem(k);
      });
    } catch (error) {
      // Ignoramos si el navegador restringe localStorage.
    }
    actualizarIndicadorSync("local");
  }

  function actualizarIndicadorSync(estadoClave) {
    if (typeof document === "undefined") {
      return;
    }
    const mostrarProgreso = puedeGuardarConPermiso();
    const bloqueCabecera = document.getElementById("bloque-progreso-cabecera");
    if (bloqueCabecera) {
      bloqueCabecera.hidden = !mostrarProgreso;
    }

    let texto = TEXTOS_SYNC.local;
    let claseEstado = "sync-local";
    let claveDiscreta = "idle";

    if (!puedeSincronizarConNube()) {
      texto = TEXTOS_SYNC.local;
      claseEstado = "sync-local";
      claveDiscreta = "local";
    } else if (estadoClave === "guardando" || operacionesEnCurso > 0) {
      texto = TEXTOS_SYNC.guardando;
      claseEstado = "sync-guardando";
      claveDiscreta = "guardando";
    } else if (
      estadoClave === "offline" ||
      (typeof navigator !== "undefined" && navigator.onLine === false) ||
      Object.keys(cargarCola()).length > 0
    ) {
      texto = TEXTOS_SYNC.offline;
      claseEstado = "sync-offline";
      claveDiscreta = "offline";
    } else {
      texto = TEXTOS_SYNC.guardado;
      claseEstado = "sync-guardado";
      claveDiscreta = estadoClave === "guardado" ? "guardado" : "idle";
    }

    if (window.CABECERA && typeof window.CABECERA.actualizarEstadoSyncDiscreto === "function") {
      window.CABECERA.actualizarEstadoSyncDiscreto(claveDiscreta);
    }
    if (window.CABECERA && typeof window.CABECERA.actualizarBarraProgresoFina === "function") {
      window.CABECERA.actualizarBarraProgresoFina();
    }

    const indicador = document.getElementById("indicador-sincronizacion");
    if (!indicador) {
      return;
    }

    indicador.textContent = texto;
    indicador.className = "indicador-sync " + claseEstado;
  }

  // ===========================================================================
  // Lectura y escritura en localStorage (siempre dentro de try/catch y por <uid>)
  // ===========================================================================

  function cargar() {
    borrarClavesAntiguasSinUid();

    if (!puedeGuardarConPermiso()) {
      estadoEnMemoria = crearEstadoInicial();
      return estadoEnMemoria;
    }

    if (!disponible) {
      mostrarAvisoSinStorageUnaVez();
      return estadoEnMemoria;
    }

    const claveUsuario = obtenerClaveProgresoUsuario();
    if (!claveUsuario) {
      estadoEnMemoria = crearEstadoInicial();
      return estadoEnMemoria;
    }

    try {
      const textoGuardado = window.localStorage.getItem(claveUsuario);
      if (!textoGuardado) {
        estadoEnMemoria = crearEstadoInicial();
        return estadoEnMemoria;
      }
      const datos = JSON.parse(textoGuardado);
      if (!datos || typeof datos !== "object" || !datos.modulos || typeof datos.modulos !== "object") {
        estadoEnMemoria = crearEstadoInicial();
        return estadoEnMemoria;
      }
      asegurarEstructuraFechas(datos);
      estadoEnMemoria = datos;
      return datos;
    } catch (error) {
      disponible = false;
      mostrarAvisoSinStorageUnaVez();
      return estadoEnMemoria;
    }
  }

  function puedeGuardarConPermiso(estadoOpcional) {
    if (window.ACCESO && typeof window.ACCESO.puedeGuardarProgreso === "function") {
      return window.ACCESO.puedeGuardarProgreso(estadoOpcional);
    }
    const estado =
      estadoOpcional !== undefined
        ? estadoOpcional
        : window.SESION && typeof window.SESION.obtenerEstado === "function"
          ? window.SESION.obtenerEstado()
          : null;
    if (!estado || !estado.sesion || !estado.perfil) {
      return false;
    }
    return estado.perfil.rol === "estudiante";
  }

  function guardar(datos) {
    if (!puedeGuardarConPermiso()) {
      return false;
    }
    asegurarEstructuraFechas(datos);
    estadoEnMemoria = datos;

    if (!disponible) {
      mostrarAvisoSinStorageUnaVez();
      return false;
    }

    const claveUsuario = obtenerClaveProgresoUsuario();
    if (!claveUsuario) {
      return false;
    }

    try {
      window.localStorage.setItem(claveUsuario, JSON.stringify(datos));
      return true;
    } catch (error) {
      disponible = false;
      mostrarAvisoSinStorageUnaVez();
      return false;
    }
  }

  function obtenerModulo(datos, moduloId) {
    if (!datos.modulos || typeof datos.modulos !== "object") {
      datos.modulos = {};
    }
    asegurarEstructuraFechas(datos);
    datos.modulos[moduloId] = normalizarModulo(datos.modulos[moduloId]);
    return datos.modulos[moduloId];
  }

  function reiniciar() {
    estadoEnMemoria = crearEstadoInicial();
    colaEnMemoria = {};

    if (disponible) {
      try {
        borrarClavesAntiguasSinUid();
        const claveP = obtenerClaveProgresoUsuario();
        const claveC = obtenerClaveColaUsuario();
        if (claveP) window.localStorage.removeItem(claveP);
        if (claveC) window.localStorage.removeItem(claveC);
      } catch (error) {
        disponible = false;
        mostrarAvisoSinStorageUnaVez();
      }
    }

    actualizarIndicadorSync();
    return estadoEnMemoria;
  }

  function estaDisponible() {
    return disponible;
  }

  function obtenerTema() {
    if (!disponible) {
      return temaEnMemoria;
    }
    try {
      const guardado = window.localStorage.getItem(CLAVE_TEMA);
      if (guardado === "claro" || guardado === "oscuro") {
        temaEnMemoria = guardado;
        return guardado;
      }
      return null;
    } catch (error) {
      return temaEnMemoria;
    }
  }

  function guardarTema(tema) {
    if (tema !== "claro" && tema !== "oscuro") {
      return false;
    }
    temaEnMemoria = tema;
    if (!disponible) {
      return false;
    }
    try {
      window.localStorage.setItem(CLAVE_TEMA, tema);
      return true;
    } catch (error) {
      return false;
    }
  }

  // ===========================================================================
  // Mapeo de claves entre estado local y tablas de Supabase
  // ===========================================================================

  function construirClaveCasilla(moduloId, campo, subClave) {
    if (campo === "clasesVistas") {
      return "clase:" + String(subClave); // Ej. "clase:m1-c03"
    }
    if (campo === "practica") {
      return String(subClave); // Ej. "m1-p3"
    }
    if (campo === "exploraVistos") {
      return moduloId + "-e" + subClave;
    }
    if (campo === "construye") {
      return moduloId + "-r" + subClave;
    }
    if (campo === "extras") {
      return moduloId + "-x" + subClave;
    }
    if (campo === "retoListo") {
      return moduloId + "-reto";
    }
    if (campo === "exploraListo") {
      return moduloId + "-explora";
    }
    return moduloId + "-" + campo;
  }

  function aplicarClaveCasillaEnLocal(datos, clave, marcada) {
    const valor = Boolean(marcada);
    let m;

    if ((m = /^clase:((m\d+[a-z]*)-c\d+)$/.exec(clave))) {
      obtenerModulo(datos, m[2]).clasesVistas[m[1]] = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-p\d+$/.exec(clave))) {
      obtenerModulo(datos, m[1]).practica[clave] = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-e(\d+)$/.exec(clave))) {
      obtenerModulo(datos, m[1]).exploraVistos[m[2]] = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-r(\d+)$/.exec(clave))) {
      obtenerModulo(datos, m[1]).construye[m[2]] = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-x(\d+)$/.exec(clave))) {
      obtenerModulo(datos, m[1]).extras[m[2]] = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-reto$/.exec(clave))) {
      obtenerModulo(datos, m[1]).retoListo = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-explora$/.exec(clave))) {
      obtenerModulo(datos, m[1]).exploraListo = valor;
    }
  }

  function construirClaveRespuesta(moduloId, campo, subClave) {
    if (campo === "notasClases") {
      return "nota:" + String(subClave); // Ej. "nota:m1-c03"
    }
    if (campo === "notaReto") {
      return moduloId + "-nota-reto";
    }
    return moduloId + "-ref-" + subClave;
  }

  function aplicarClaveRespuestaEnLocal(datos, clave, texto) {
    const valor = typeof texto === "string" ? texto : "";
    let m;
    if ((m = /^nota:((m\d+[a-z]*)-c\d+)$/.exec(clave))) {
      obtenerModulo(datos, m[2]).notasClases[m[1]] = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-nota-reto$/.exec(clave))) {
      obtenerModulo(datos, m[1]).notaReto = valor;
      return;
    }
    if ((m = /^(m\d+[a-z]*)-ref-(\d+)$/.exec(clave))) {
      obtenerModulo(datos, m[1]).reflexiona[m[2]] = valor;
    }
  }

  /**
   * Extrae todas las casillas, respuestas y autoevaluaciones locales con sus
   * timestamps para compararlas contra la nube durante la migración.
   */
  function recolectarRegistrosLocales(datos) {
    const fechas = asegurarEstructuraFechas(datos);
    const casillas = [];
    const respuestas = [];
    const autoevaluaciones = [];

    Object.keys(datos.modulos || {}).forEach(function (moduloId) {
      const mod = normalizarModulo(datos.modulos[moduloId]);

      function agregarCasilla(clave, marcada) {
        // Solo incluimos casillas que ya fueron tocadas (marcadas o con fecha registrada).
        if (marcada || fechas.casillas[clave]) {
          casillas.push({
            clave: clave,
            marcada: Boolean(marcada),
            actualizado_en: fechas.casillas[clave] || ahoraIso()
          });
        }
      }

      agregarCasilla(moduloId + "-reto", mod.retoListo);
      agregarCasilla(moduloId + "-explora", mod.exploraListo);

      Object.keys(mod.exploraVistos).forEach(function (idx) {
        agregarCasilla(moduloId + "-e" + idx, mod.exploraVistos[idx]);
      });
      Object.keys(mod.clasesVistas).forEach(function (claseId) {
        agregarCasilla("clase:" + claseId, mod.clasesVistas[claseId]);
      });
      Object.keys(mod.practica).forEach(function (ejId) {
        agregarCasilla(ejId, mod.practica[ejId]);
      });
      Object.keys(mod.construye).forEach(function (idx) {
        agregarCasilla(moduloId + "-r" + idx, mod.construye[idx]);
      });
      Object.keys(mod.extras).forEach(function (idx) {
        agregarCasilla(moduloId + "-x" + idx, mod.extras[idx]);
      });

      const claveNota = moduloId + "-nota-reto";
      if (mod.notaReto.trim().length > 0 || fechas.respuestas[claveNota]) {
        respuestas.push({
          clave: claveNota,
          texto: mod.notaReto,
          actualizado_en: fechas.respuestas[claveNota] || ahoraIso()
        });
      }

      Object.keys(mod.notasClases).forEach(function (claseId) {
        const claveNotaClase = "nota:" + claseId;
        if ((mod.notasClases[claseId] || "").trim().length > 0 || fechas.respuestas[claveNotaClase]) {
          respuestas.push({
            clave: claveNotaClase,
            texto: mod.notasClases[claseId] || "",
            actualizado_en: fechas.respuestas[claveNotaClase] || ahoraIso()
          });
        }
      });

      Object.keys(mod.reflexiona).forEach(function (idx) {
        const claveRef = moduloId + "-ref-" + idx;
        if ((mod.reflexiona[idx] || "").trim().length > 0 || fechas.respuestas[claveRef]) {
          respuestas.push({
            clave: claveRef,
            texto: mod.reflexiona[idx] || "",
            actualizado_en: fechas.respuestas[claveRef] || ahoraIso()
          });
        }
      });

      Object.keys(mod.rubrica).forEach(function (idx) {
        const nivel = mod.rubrica[idx];
        if (nivel) {
          const claveAuto = moduloId + ":" + idx;
          autoevaluaciones.push({
            modulo_id: moduloId,
            criterio: Number(idx),
            nivel: nivel,
            actualizado_en: fechas.autoevaluaciones[claveAuto] || ahoraIso()
          });
        }
      });
    });

    return {
      casillas: casillas,
      respuestas: respuestas,
      autoevaluaciones: autoevaluaciones
    };
  }

  // ===========================================================================
  // Cola sin conexión agrupada por tabla + clave
  // ===========================================================================

  function cargarCola() {
    if (!puedeGuardarConPermiso()) {
      return {};
    }
    if (!disponible) {
      return colaEnMemoria;
    }
    const claveCola = obtenerClaveColaUsuario();
    if (!claveCola) {
      return {};
    }
    try {
      const texto = window.localStorage.getItem(claveCola);
      if (!texto) {
        colaEnMemoria = {};
        return colaEnMemoria;
      }
      const parsed = JSON.parse(texto);
      colaEnMemoria = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      return colaEnMemoria;
    } catch (error) {
      return colaEnMemoria;
    }
  }

  function guardarCola(cola) {
    if (!puedeGuardarConPermiso()) {
      return;
    }
    colaEnMemoria = cola;
    if (!disponible) {
      return;
    }
    const claveCola = obtenerClaveColaUsuario();
    if (!claveCola) {
      return;
    }
    try {
      window.localStorage.setItem(claveCola, JSON.stringify(cola));
    } catch (error) {
      // Si falla localStorage, la cola queda en memoria durante esta sesión.
    }
  }

  /**
   * Agrupa cambios pendientes por tabla + clave para enviar únicamente el último valor.
   */
  function encolarOperacion(tabla, claveUnica, onConflict, payload) {
    const cola = cargarCola();
    cola[tabla + "::" + claveUnica] = {
      tabla: tabla,
      onConflict: onConflict,
      payload: payload
    };
    guardarCola(cola);
    actualizarIndicadorSync("offline");
  }

  function esErrorPermisosRLS(error) {
    if (!error) {
      return false;
    }
    const codigo = String(error.code || "");
    const mensaje = String(error.message || "");
    return codigo === "42501" || /row-level security|permission denied/i.test(mensaje);
  }

  async function enviarUpsertSupabase(tabla, claveUnica, onConflict, payload) {
    if (!puedeSincronizarConNube()) {
      actualizarIndicadorSync("local");
      return { ok: false, motivo: "sin_sesion" };
    }

    const cliente = window.SESION.obtenerCliente();
    const sinRed = typeof navigator !== "undefined" && navigator.onLine === false;
    if (sinRed) {
      encolarOperacion(tabla, claveUnica, onConflict, payload);
      return { ok: false, motivo: "offline" };
    }

    operacionesEnCurso += 1;
    actualizarIndicadorSync("guardando");

    try {
      // Nunca enviamos actualizado_en: Postgres lo asigna con el trigger tocar_fecha().
      const respuesta = await cliente.from(tabla).upsert(payload, { onConflict: onConflict });

      if (respuesta.error) {
        if (esErrorPermisosRLS(respuesta.error)) {
          // Error de permisos (42501): NO reintentamos en bucle; queda seguro en localStorage.
          console.warn(
            "[Progreso] Supabase rechazó la escritura por permisos RLS (42501). Se conservó en localStorage.",
            respuesta.error
          );
          return { ok: false, motivo: "rls", error: respuesta.error };
        }

        encolarOperacion(tabla, claveUnica, onConflict, payload);
        return { ok: false, motivo: "red", error: respuesta.error };
      }

      // Si había una operación previa para esa misma tabla+clave en la cola, la limpiamos.
      const cola = cargarCola();
      if (cola[tabla + "::" + claveUnica]) {
        delete cola[tabla + "::" + claveUnica];
        guardarCola(cola);
      }

      return { ok: true };
    } catch (error) {
      encolarOperacion(tabla, claveUnica, onConflict, payload);
      return { ok: false, motivo: "red", error: error };
    } finally {
      operacionesEnCurso = Math.max(0, operacionesEnCurso - 1);
      actualizarIndicadorSync();
    }
  }

  async function procesarColaOffline() {
    if (!puedeSincronizarConNube()) {
      actualizarIndicadorSync("local");
      return;
    }

    const cola = cargarCola();
    const llaves = Object.keys(cola);
    if (llaves.length === 0) {
      actualizarIndicadorSync("guardado");
      return;
    }

    const cliente = window.SESION.obtenerCliente();
    const usuarioId = obtenerUsuarioIdActivo();
    operacionesEnCurso += 1;
    actualizarIndicadorSync("guardando");

    try {
      for (let i = 0; i < llaves.length; i++) {
        const llave = llaves[i];
        const op = cola[llave];
        if (!op || !op.payload) {
          delete cola[llave];
          continue;
        }

        const payloadConUsuario = Object.assign({}, op.payload, { estudiante_id: usuarioId });
        const res = await cliente
          .from(op.tabla)
          .upsert(payloadConUsuario, { onConflict: op.onConflict });

        if (!res.error) {
          delete cola[llave];
        } else if (esErrorPermisosRLS(res.error)) {
          // No reintentar en bucle si hay error 42501.
          console.warn("[Progreso] Error RLS (42501) al vaciar cola; se descarta el reintento.", res.error);
          delete cola[llave];
        } else {
          // Si falló por red, detenemos y esperamos al siguiente evento online.
          break;
        }
      }
      guardarCola(cola);
    } catch (error) {
      // Sigue en cola para el próximo reintento.
    } finally {
      operacionesEnCurso = Math.max(0, operacionesEnCurso - 1);
      actualizarIndicadorSync();
    }
  }

  // ===========================================================================
  // Escrituras granulares (casillas, respuestas con debounce 800ms y rúbrica)
  // ===========================================================================

  function registrarCasilla(datos, moduloId, campo, subClave, marcada) {
    if (!puedeGuardarConPermiso()) {
      actualizarIndicadorSync("local");
      return false;
    }

    const mod = obtenerModulo(datos, moduloId);
    const valor = Boolean(marcada);

    if (campo === "retoListo") {
      mod.retoListo = valor;
    } else if (campo === "exploraListo") {
      mod.exploraListo = valor;
    } else if (campo === "exploraVistos") {
      mod.exploraVistos[String(subClave)] = valor;
    } else if (campo === "clasesVistas") {
      mod.clasesVistas[String(subClave)] = valor;
    } else if (campo === "practica") {
      mod.practica[String(subClave)] = valor;
    } else if (campo === "construye") {
      mod.construye[String(subClave)] = valor;
    } else if (campo === "extras") {
      mod.extras[String(subClave)] = valor;
    }

    const clave = construirClaveCasilla(moduloId, campo, subClave);
    asegurarEstructuraFechas(datos).casillas[clave] = ahoraIso();
    const okLocal = guardar(datos);

    if (puedeSincronizarConNube()) {
      const usuarioId = obtenerUsuarioIdActivo();
      // Desmarcar también se sincroniza (marcada: false), sin borrar la fila.
      enviarUpsertSupabase("casillas", clave, "estudiante_id,clave", {
        estudiante_id: usuarioId,
        clave: clave,
        marcada: valor
      });
    } else {
      actualizarIndicadorSync("local");
    }

    return okLocal;
  }

  function registrarRespuesta(datos, moduloId, campo, subClave, texto) {
    if (!puedeGuardarConPermiso()) {
      actualizarIndicadorSync("local");
      return false;
    }

    const mod = obtenerModulo(datos, moduloId);
    const valorTexto = typeof texto === "string" ? texto : "";

    if (campo === "notaReto") {
      mod.notaReto = valorTexto;
    } else if (campo === "notasClases") {
      mod.notasClases[String(subClave)] = valorTexto;
    } else {
      mod.reflexiona[String(subClave)] = valorTexto;
    }

    const clave = construirClaveRespuesta(moduloId, campo, subClave);
    asegurarEstructuraFechas(datos).respuestas[clave] = ahoraIso();
    const okLocal = guardar(datos);

    if (!puedeSincronizarConNube()) {
      actualizarIndicadorSync("local");
      return okLocal;
    }

    // Debounce de 800 ms: esperamos a que el estudiante termine de escribir antes de llamar a Supabase.
    if (temporizadoresDebounce[clave]) {
      window.clearTimeout(temporizadoresDebounce[clave]);
    }
    actualizarIndicadorSync("guardando");

    const usuarioId = obtenerUsuarioIdActivo();
    temporizadoresDebounce[clave] = window.setTimeout(function () {
      delete temporizadoresDebounce[clave];
      enviarUpsertSupabase("respuestas", clave, "estudiante_id,clave", {
        estudiante_id: usuarioId,
        clave: clave,
        texto: valorTexto
      });
    }, DEBOUNCE_MS);

    return okLocal;
  }

  function registrarClaseVista(datos, moduloId, claseId, vista) {
    return registrarCasilla(datos, moduloId, "clasesVistas", claseId, vista);
  }

  function registrarNotaClase(datos, moduloId, claseId, texto) {
    return registrarRespuesta(datos, moduloId, "notasClases", claseId, texto);
  }

  function registrarAutoevaluacion(datos, moduloId, criterioIdx, nivel) {
    if (!puedeGuardarConPermiso()) {
      actualizarIndicadorSync("local");
      return false;
    }

    const mod = obtenerModulo(datos, moduloId);
    const indiceNum = Number(criterioIdx);
    mod.rubrica[String(indiceNum)] = nivel;

    const claveFecha = moduloId + ":" + indiceNum;
    asegurarEstructuraFechas(datos).autoevaluaciones[claveFecha] = ahoraIso();
    const okLocal = guardar(datos);

    if (puedeSincronizarConNube()) {
      const usuarioId = obtenerUsuarioIdActivo();
      enviarUpsertSupabase("autoevaluaciones", claveFecha, "estudiante_id,modulo_id,criterio", {
        estudiante_id: usuarioId,
        modulo_id: moduloId,
        criterio: indiceNum,
        nivel: nivel
      });
    } else {
      actualizarIndicadorSync("local");
    }

    return okLocal;
  }

  // ===========================================================================
  // Hidratación desde Supabase + Migración sin pisar datos más recientes
  // ===========================================================================

  async function sincronizarConNube(datosLocales) {
    if (!puedeSincronizarConNube()) {
      actualizarIndicadorSync("local");
      return { ok: false, datos: datosLocales };
    }

    const cliente = window.SESION.obtenerCliente();
    const usuarioId = obtenerUsuarioIdActivo();
    operacionesEnCurso += 1;
    actualizarIndicadorSync("guardando");

    try {
      // Primero intentamos vaciar cualquier cambio que quedó en la cola offline.
      await procesarColaOffline();

      const [resCasillas, resRespuestas, resAuto] = await Promise.all([
        cliente.from("casillas").select("clave, marcada, actualizado_en").eq("estudiante_id", usuarioId),
        cliente.from("respuestas").select("clave, texto, actualizado_en").eq("estudiante_id", usuarioId),
        cliente
          .from("autoevaluaciones")
          .select("modulo_id, criterio, nivel, actualizado_en")
          .eq("estudiante_id", usuarioId)
      ]);

      if (resCasillas.error || resRespuestas.error || resAuto.error) {
        const err = resCasillas.error || resRespuestas.error || resAuto.error;
        if (esErrorPermisosRLS(err)) {
          console.warn("[Progreso] Error RLS (42501) al leer progreso de Supabase.", err);
        } else {
          actualizarIndicadorSync("offline");
        }
        return { ok: false, datos: datosLocales, error: err };
      }

      const fechasLocales = asegurarEstructuraFechas(datosLocales);
      const locales = recolectarRegistrosLocales(datosLocales);

      // Mapas de lo que hay en la nube por clave para comparar timestamps.
      const mapaRemotoCasillas = {};
      (resCasillas.data || []).forEach(function (fila) {
        mapaRemotoCasillas[fila.clave] = fila;
        const msRemoto = aMilisegundos(fila.actualizado_en);
        const msLocal = aMilisegundos(fechasLocales.casillas[fila.clave]);
        if (msRemoto >= msLocal) {
          aplicarClaveCasillaEnLocal(datosLocales, fila.clave, fila.marcada);
          fechasLocales.casillas[fila.clave] = fila.actualizado_en;
        }
      });

      const mapaRemotoRespuestas = {};
      (resRespuestas.data || []).forEach(function (fila) {
        mapaRemotoRespuestas[fila.clave] = fila;
        const msRemoto = aMilisegundos(fila.actualizado_en);
        const msLocal = aMilisegundos(fechasLocales.respuestas[fila.clave]);
        if (msRemoto >= msLocal) {
          aplicarClaveRespuestaEnLocal(datosLocales, fila.clave, fila.texto);
          fechasLocales.respuestas[fila.clave] = fila.actualizado_en;
        }
      });

      const mapaRemotoAuto = {};
      (resAuto.data || []).forEach(function (fila) {
        const claveAuto = fila.modulo_id + ":" + fila.criterio;
        mapaRemotoAuto[claveAuto] = fila;
        const msRemoto = aMilisegundos(fila.actualizado_en);
        const msLocal = aMilisegundos(fechasLocales.autoevaluaciones[claveAuto]);
        if (msRemoto >= msLocal) {
          obtenerModulo(datosLocales, fila.modulo_id).rubrica[String(fila.criterio)] = fila.nivel;
          fechasLocales.autoevaluaciones[claveAuto] = fila.actualizado_en;
        }
      });

      // Migración automática: solo subimos datos locales que no existen en la nube
      // o cuyo timestamp local es estrictamente más reciente que el de la nube.
      const casillasPorSubir = locales.casillas
        .filter(function (item) {
          const remoto = mapaRemotoCasillas[item.clave];
          return !remoto || aMilisegundos(item.actualizado_en) > aMilisegundos(remoto.actualizado_en);
        })
        .map(function (item) {
          return { estudiante_id: usuarioId, clave: item.clave, marcada: item.marcada };
        });

      const respuestasPorSubir = locales.respuestas
        .filter(function (item) {
          const remoto = mapaRemotoRespuestas[item.clave];
          return !remoto || aMilisegundos(item.actualizado_en) > aMilisegundos(remoto.actualizado_en);
        })
        .map(function (item) {
          return { estudiante_id: usuarioId, clave: item.clave, texto: item.texto };
        });

      const autoPorSubir = locales.autoevaluaciones
        .filter(function (item) {
          const claveAuto = item.modulo_id + ":" + item.criterio;
          const remoto = mapaRemotoAuto[claveAuto];
          return !remoto || aMilisegundos(item.actualizado_en) > aMilisegundos(remoto.actualizado_en);
        })
        .map(function (item) {
          return {
            estudiante_id: usuarioId,
            modulo_id: item.modulo_id,
            criterio: item.criterio,
            nivel: item.nivel
          };
        });

      if (casillasPorSubir.length > 0) {
        await cliente.from("casillas").upsert(casillasPorSubir, { onConflict: "estudiante_id,clave" });
      }
      if (respuestasPorSubir.length > 0) {
        await cliente.from("respuestas").upsert(respuestasPorSubir, { onConflict: "estudiante_id,clave" });
      }
      if (autoPorSubir.length > 0) {
        await cliente
          .from("autoevaluaciones")
          .upsert(autoPorSubir, { onConflict: "estudiante_id,modulo_id,criterio" });
      }

      guardar(datosLocales);
      notificarSincronizacion(datosLocales);
      return { ok: true, datos: datosLocales };
    } catch (error) {
      actualizarIndicadorSync("offline");
      return { ok: false, datos: datosLocales, error: error };
    } finally {
      operacionesEnCurso = Math.max(0, operacionesEnCurso - 1);
      actualizarIndicadorSync();
    }
  }

  function suscribirseSincronizacion(callback) {
    if (typeof callback === "function") {
      oyentesSincronizacion.push(callback);
    }
  }

  function notificarSincronizacion(datos) {
    oyentesSincronizacion.forEach(function (fn) {
      try {
        fn(datos);
      } catch (error) {
        // Aislamos errores de oyentes.
      }
    });
  }

  function reaccionarACambioDeSesion(estado) {
    borrarClavesAntiguasSinUid();
    if (!estado || estado.cargando) {
      return;
    }
    if (puedeSincronizarConNube(estado)) {
      const uid = estado.sesion && estado.sesion.user ? estado.sesion.user.id : null;
      actualizarIndicadorSync("guardado");
      if (uid && ultimoUsuarioSincronizado !== uid) {
        ultimoUsuarioSincronizado = uid;
        sincronizarConNube(cargar());
      }
    } else {
      ultimoUsuarioSincronizado = null;
      estadoEnMemoria = crearEstadoInicial();
      colaEnMemoria = {};
      actualizarIndicadorSync("local");
    }
  }

  function iniciarEscuchasSync() {
    if (escuchasInicializadas) {
      return;
    }
    escuchasInicializadas = true;

    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("online", function () {
        procesarColaOffline();
      });
      window.addEventListener("offline", function () {
        if (puedeSincronizarConNube()) {
          actualizarIndicadorSync("offline");
        }
      });
      window.addEventListener("sesion:cambio", function (evento) {
        reaccionarACambioDeSesion(evento && evento.detail ? evento.detail : null);
      });
    }

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(reaccionarACambioDeSesion);
      // Si la sesión ya había resuelto antes de cargar progreso.js, sincronizamos de inmediato.
      reaccionarACambioDeSesion(window.SESION.obtenerEstado());
    } else {
      actualizarIndicadorSync();
    }
  }

  // ===========================================================================
  // Exportar e importar JSON (respaldo local siempre disponible)
  // ===========================================================================

  function serializarParaExportar(datosProgreso) {
    const paquete = {
      formato: CLAVE_PROGRESO,
      exportadoEn: obtenerFechaHoyIso(),
      progreso: datosProgreso
    };
    return JSON.stringify(paquete, null, 2);
  }

  function exportarArchivo(datosProgreso) {
    const contenido = serializarParaExportar(datosProgreso);
    const nombreArchivo = "progreso-ruta-frontend-" + obtenerFechaHoyIso() + ".json";

    try {
      const archivo = new Blob([contenido], { type: "application/json;charset=utf-8" });
      const urlTemporal = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      enlace.href = urlTemporal;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      window.setTimeout(function () {
        URL.revokeObjectURL(urlTemporal);
      }, 1000);
      return { ok: true, nombreArchivo: nombreArchivo };
    } catch (error) {
      return { ok: false, mensaje: "No se pudo descargar el archivo de progreso en este navegador." };
    }
  }

  function importarDesdeTexto(textoJson) {
    try {
      const leido = JSON.parse(textoJson);
      if (!leido || typeof leido !== "object") {
        return { ok: false, mensaje: "El archivo no contiene un objeto JSON válido." };
      }

      const candidato =
        leido.progreso && typeof leido.progreso === "object" ? leido.progreso : leido;

      if (!candidato.modulos || typeof candidato.modulos !== "object" || Array.isArray(candidato.modulos)) {
        return {
          ok: false,
          mensaje: "Este archivo JSON no corresponde a un respaldo de Ruta Frontend."
        };
      }

      const limpio = crearEstadoInicial();
      const ahora = ahoraIso();
      Object.keys(candidato.modulos).forEach(function (moduloId) {
        limpio.modulos[moduloId] = normalizarModulo(candidato.modulos[moduloId]);
      });

      if (candidato.fechas && typeof candidato.fechas === "object") {
        limpio.fechas = {
          casillas: Object.assign({}, candidato.fechas.casillas || {}),
          respuestas: Object.assign({}, candidato.fechas.respuestas || {}),
          autoevaluaciones: Object.assign({}, candidato.fechas.autoevaluaciones || {})
        };
      } else {
        // Si es un JSON de una versión anterior sin fechas, sellamos sus registros con ahora.
        const recs = recolectarRegistrosLocales(limpio);
        recs.casillas.forEach(function (c) { limpio.fechas.casillas[c.clave] = ahora; });
        recs.respuestas.forEach(function (r) { limpio.fechas.respuestas[r.clave] = ahora; });
        recs.autoevaluaciones.forEach(function (a) {
          limpio.fechas.autoevaluaciones[a.modulo_id + ":" + a.criterio] = ahora;
        });
      }

      guardar(limpio);
      if (puedeSincronizarConNube()) {
        sincronizarConNube(limpio);
      }
      return { ok: true, datos: limpio };
    } catch (error) {
      return {
        ok: false,
        mensaje: "No pudimos leer el archivo. Asegúrate de elegir un .json exportado desde esta guía."
      };
    }
  }

  function importarDesdeArchivo(archivo, alTerminar) {
    if (!archivo) {
      alTerminar({ ok: false, mensaje: "No seleccionaste ningún archivo." });
      return;
    }

    try {
      const lector = new FileReader();
      lector.onload = function () {
        alTerminar(importarDesdeTexto(String(lector.result || "")));
      };
      lector.onerror = function () {
        alTerminar({ ok: false, mensaje: "Ocurrió un error al leer el archivo desde tu equipo." });
      };
      lector.readAsText(archivo, "utf-8");
    } catch (error) {
      alTerminar({ ok: false, mensaje: "Tu navegador no permitió leer el archivo seleccionado." });
    }
  }

  // ===========================================================================
  // Cálculo de porcentaje por módulo, global y promedio de competencias
  // ===========================================================================

  function esUrlConfirmada(url) {
    return typeof url === "string" && /^https?:\/\/.+/i.test(url.trim());
  }

  function moduloTieneContenido(modulo) {
    if (!modulo) {
      return false;
    }
    const tieneReto = Boolean(modulo.reto && modulo.reto.titulo && modulo.reto.enunciado);
    const tienePractica = Array.isArray(modulo.practica) && modulo.practica.length > 0;
    const tieneConstruye = Boolean(
      modulo.construye &&
      Array.isArray(modulo.construye.requisitos) &&
      modulo.construye.requisitos.length > 0
    );
    return tieneReto || tienePractica || tieneConstruye;
  }

  function calcularAvanceModulo(modulo, datosProgreso) {
    const listoParaCursar = moduloTieneContenido(modulo);
    if (!listoParaCursar) {
      return {
        listoParaCursar: false,
        estadoFases: {
          reto: false,
          explora: false,
          practica: false,
          construye: false,
          reflexiona: false,
          evalua: false
        },
        completadas: 0,
        total: 6,
        casillasMarcadas: 0,
        casillasTotales: 0,
        porcentaje: 0,
        terminado: false
      };
    }

    const estado = obtenerModulo(datosProgreso, modulo.id);
    let casillasTotales = 0;
    let casillasMarcadas = 0;

    // Fuente única de verdad del % del módulo:
    // Si existen clases en window.RUTA_CLASES, reemplazamos las casillas de `explora`
    // por las clases no opcionales para no contar dos veces los mismos recursos.
    const clasesModulo =
      window.RUTA_CLASES && Array.isArray(window.RUTA_CLASES[modulo.id])
        ? window.RUTA_CLASES[modulo.id]
        : null;
    const clasesObligatorias = clasesModulo
      ? clasesModulo.filter(function (c) {
          return !c.opcional;
        })
      : [];

    const indicesExploraConfirmados = [];
    if (clasesObligatorias.length > 0) {
      clasesObligatorias.forEach(function (clase) {
        casillasTotales += 1;
        if (estado.clasesVistas && estado.clasesVistas[clase.id]) {
          casillasMarcadas += 1;
        }
      });
    } else if (Array.isArray(modulo.explora)) {
      modulo.explora.forEach(function (rec, indice) {
        if (esUrlConfirmada(rec.url)) {
          const clave = String(indice);
          indicesExploraConfirmados.push(clave);
          casillasTotales += 1;
          if (estado.exploraVistos[clave]) {
            casillasMarcadas += 1;
          }
        }
      });
    }

    const ejercicios = Array.isArray(modulo.practica) ? modulo.practica : [];
    ejercicios.forEach(function (ej) {
      casillasTotales += 1;
      if (estado.practica[ej.id]) {
        casillasMarcadas += 1;
      }
    });

    const requisitos =
      modulo.construye && Array.isArray(modulo.construye.requisitos)
        ? modulo.construye.requisitos
        : [];
    requisitos.forEach(function (_req, indice) {
      casillasTotales += 1;
      if (estado.construye[String(indice)]) {
        casillasMarcadas += 1;
      }
    });

    const exploraCompleta =
      indicesExploraConfirmados.length > 0
        ? indicesExploraConfirmados.every(function (clave) {
            return Boolean(estado.exploraVistos[clave]);
          })
        : Boolean(estado.exploraListo);

    const practicaCompleta =
      ejercicios.length > 0 &&
      ejercicios.every(function (ej) {
        return Boolean(estado.practica[ej.id]);
      });

    const construyeCompleto =
      requisitos.length > 0 &&
      requisitos.every(function (_req, indice) {
        return Boolean(estado.construye[String(indice)]);
      });

    const reflexionaCompleta =
      Array.isArray(modulo.reflexiona) &&
      modulo.reflexiona.length > 0 &&
      modulo.reflexiona.every(function (_preg, indice) {
        return (estado.reflexiona[String(indice)] || "").trim().length > 0;
      });

    const evaluaCompleta =
      Array.isArray(modulo.rubrica) &&
      modulo.rubrica.length > 0 &&
      modulo.rubrica.every(function (_crit, indice) {
        return Boolean(estado.rubrica[String(indice)]);
      });

    const estadoFases = {
      reto: Boolean(estado.retoListo),
      explora: exploraCompleta,
      practica: practicaCompleta,
      construye: construyeCompleto,
      reflexiona: reflexionaCompleta,
      evalua: evaluaCompleta
    };

    const fasesCompletadas = Object.keys(estadoFases).filter(function (k) {
      return estadoFases[k];
    }).length;

    const porcentaje =
      casillasTotales > 0 ? Math.round((casillasMarcadas / casillasTotales) * 100) : 0;

    return {
      listoParaCursar: true,
      estadoFases: estadoFases,
      completadas: fasesCompletadas,
      total: 6,
      casillasMarcadas: casillasMarcadas,
      casillasTotales: casillasTotales,
      porcentaje: porcentaje,
      terminado: casillasTotales > 0 && casillasMarcadas === casillasTotales
    };
  }

  function calcularAvanceGlobal(modulos, datosProgreso) {
    let casillasMarcadas = 0;
    let casillasTotales = 0;
    let fasesCompletadas = 0;
    let fasesTotales = 0;
    let modulosActivos = 0;
    let modulosCompletados = 0;

    modulos.forEach(function (modulo) {
      const avance = calcularAvanceModulo(modulo, datosProgreso);
      if (!avance.listoParaCursar) {
        return;
      }
      modulosActivos += 1;
      casillasMarcadas += avance.casillasMarcadas;
      casillasTotales += avance.casillasTotales;
      fasesCompletadas += avance.completadas;
      fasesTotales += avance.total;
      if (avance.terminado) {
        modulosCompletados += 1;
      }
    });

    const porcentaje =
      casillasTotales > 0 ? Math.round((casillasMarcadas / casillasTotales) * 100) : 0;

    return {
      casillasMarcadas: casillasMarcadas,
      casillasTotales: casillasTotales,
      fasesCompletadas: fasesCompletadas,
      fasesTotales: fasesTotales,
      modulosActivos: modulosActivos,
      modulosCompletados: modulosCompletados,
      totalModulos: modulos.length,
      porcentaje: porcentaje
    };
  }

  function calcularResumenCompetencias(ruta, datosProgreso) {
    const puntosPorNivel = { inicial: 1, enDesarrollo: 2, logrado: 3, destacado: 4 };
    const nombresPorPunto = { 1: "Inicial", 2: "En desarrollo", 3: "Logrado", 4: "Destacado" };

    const acumulados = {};
    (ruta.competencias || []).forEach(function (comp) {
      acumulados[comp.id] = { suma: 0, total: 0 };
    });

    (ruta.modulos || []).forEach(function (modulo) {
      if (!Array.isArray(modulo.rubrica) || modulo.rubrica.length === 0) {
        return;
      }
      const estado = obtenerModulo(datosProgreso, modulo.id);
      modulo.rubrica.forEach(function (criterio, indice) {
        const nivel = estado.rubrica[String(indice)];
        const puntos = puntosPorNivel[nivel];
        if (puntos && acumulados[criterio.competencia]) {
          acumulados[criterio.competencia].suma += puntos;
          acumulados[criterio.competencia].total += 1;
        }
      });
    });

    return (ruta.competencias || []).map(function (comp) {
      const dato = acumulados[comp.id] || { suma: 0, total: 0 };
      const promedio = dato.total > 0 ? Math.round((dato.suma / dato.total) * 10) / 10 : 0;
      const nivelRedondeado = dato.total > 0 ? Math.round(promedio) : 0;
      return {
        id: comp.id,
        nombre: comp.nombre,
        evaluaciones: dato.total,
        promedio: promedio,
        porcentaje: dato.total > 0 ? Math.round((promedio / 4) * 100) : 0,
        nivelNombre: nivelRedondeado ? nombresPorPunto[nivelRedondeado] : "Sin evaluar"
      };
    });
  }

  window.PROGRESO = {
    CLAVE_PROGRESO: CLAVE_PROGRESO,
    CLAVE_COLA: CLAVE_COLA,
    MENSAJE_SIN_STORAGE: MENSAJE_SIN_STORAGE,
    TEXTOS_SYNC: TEXTOS_SYNC,
    cargar: cargar,
    guardar: guardar,
    obtenerModulo: obtenerModulo,
    reiniciar: reiniciar,
    borrarClavesAntiguasSinUid: borrarClavesAntiguasSinUid,
    limpiarDatosUsuarioLocal: limpiarDatosUsuarioLocal,
    obtenerClaveProgresoUsuario: obtenerClaveProgresoUsuario,
    obtenerClaveColaUsuario: obtenerClaveColaUsuario,
    estaDisponible: estaDisponible,
    mostrarAvisoSinStorageUnaVez: mostrarAvisoSinStorageUnaVez,
    obtenerTema: obtenerTema,
    guardarTema: guardarTema,
    construirClaveCasilla: construirClaveCasilla,
    construirClaveRespuesta: construirClaveRespuesta,
    registrarCasilla: registrarCasilla,
    registrarRespuesta: registrarRespuesta,
    registrarClaseVista: registrarClaseVista,
    registrarNotaClase: registrarNotaClase,
    registrarAutoevaluacion: registrarAutoevaluacion,
    sincronizarConNube: sincronizarConNube,
    procesarColaOffline: procesarColaOffline,
    cargarCola: cargarCola,
    actualizarIndicadorSync: actualizarIndicadorSync,
    suscribirseSincronizacion: suscribirseSincronizacion,
    serializarParaExportar: serializarParaExportar,
    exportarArchivo: exportarArchivo,
    importarDesdeTexto: importarDesdeTexto,
    importarDesdeArchivo: importarDesdeArchivo,
    moduloTieneContenido: moduloTieneContenido,
    calcularAvanceModulo: calcularAvanceModulo,
    calcularAvanceGlobal: calcularAvanceGlobal,
    calcularResumenCompetencias: calcularResumenCompetencias
  };

  iniciarEscuchasSync();
})();
