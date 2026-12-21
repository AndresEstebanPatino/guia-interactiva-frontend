/**
 * ============================================================================
 * FUNCIONES PURAS DE CLASES, REPRODUCTOR Y NAVEGACIÓN (js/clases.js)
 * ============================================================================
 *
 * Centraliza toda la lógica que no depende del DOM para:
 * - Construir URLs seguras de YouTube sin cookies (youtube-nocookie.com)
 * - Preparar las opciones de la YouTube IFrame Player API
 * - Calcular navegación Anterior / Siguiente dentro y entre módulos
 * - Elegir la primera clase no vista al abrir un módulo
 * - Medir el 80 % de visualización real (evitando saltos al final)
 * - Recordar la última clase vista por módulo en localStorage
 */

(function () {
  const CLAVE_ULTIMA_CLASE = "rutaFrontend.ultimaClase.v1";
  const HOST_YOUTUBE_NOCOOKIE = "https://www.youtube-nocookie.com";
  const UMBRAL_VISUALIZACION_DEFECTO = 0.8;
  const TIPOS_CLASE_VALIDOS = [
    "bienvenida",
    "articulo",
    "video",
    "seccion",
    "lectura",
    "documentacion",
    "curso",
    "juego",
    "video-enlace"
  ];
  // Un salto mayor a 5 segundos entre mediciones consecutivas se considera
  // un adelanto manual en la barra de tiempo, no tiempo realmente visto.
  const MAX_SALTO_SEGUNDOS = 5;

  function obtenerMapaClases(rutaClasesOpcional) {
    if (rutaClasesOpcional && typeof rutaClasesOpcional === "object") {
      return rutaClasesOpcional;
    }
    return window.RUTA_CLASES || {};
  }

  function obtenerClasesModulo(moduloId, rutaClasesOpcional) {
    const mapa = obtenerMapaClases(rutaClasesOpcional);
    const lista = mapa[moduloId];
    return Array.isArray(lista) ? lista : [];
  }

  function obtenerClasesObligatorias(moduloId, rutaClasesOpcional) {
    return obtenerClasesModulo(moduloId, rutaClasesOpcional).filter(function (clase) {
      return !clase.opcional;
    });
  }

  function buscarClasePorId(moduloId, claseId, rutaClasesOpcional) {
    if (!claseId) {
      return null;
    }
    return (
      obtenerClasesModulo(moduloId, rutaClasesOpcional).find(function (clase) {
        return clase.id === claseId;
      }) || null
    );
  }

  function estaClaseVista(moduloId, claseId, datosProgreso) {
    if (!datosProgreso || !datosProgreso.modulos || !datosProgreso.modulos[moduloId]) {
      return false;
    }
    const mod = datosProgreso.modulos[moduloId];
    return Boolean(mod.clasesVistas && mod.clasesVistas[claseId]);
  }

  /**
   * Construye la URL de YouTube incrustado sin cookies.
   * - Codifica el ID del video para evitar caracteres maliciosos o mal formados.
   * - Omite `end` cuando `fin` es null o indefinido (nunca deja parámetros vacíos).
   */
  function construirUrlEmbed(video) {
    if (!video || typeof video.id !== "string" || !video.id.trim()) {
      return "";
    }
    const idCodificado = encodeURIComponent(video.id.trim());
    const parametros = [];

    if (typeof video.inicio === "number" && !Number.isNaN(video.inicio) && video.inicio >= 0) {
      parametros.push("start=" + Math.floor(video.inicio));
    }
    if (typeof video.fin === "number" && !Number.isNaN(video.fin) && video.fin > 0) {
      parametros.push("end=" + Math.floor(video.fin));
    }
    parametros.push("rel=0");

    return HOST_YOUTUBE_NOCOOKIE + "/embed/" + idCodificado + "?" + parametros.join("&");
  }

  /**
   * Construye el objeto de configuración para `new YT.Player(...)` manteniendo
   * el host sin cookies (`https://www.youtube-nocookie.com`).
   */
  function construirOpcionesPlayerYT(video, origin) {
    const playerVars = {
      start: typeof video.inicio === "number" && video.inicio >= 0 ? Math.floor(video.inicio) : 0,
      rel: 0,
      enablejsapi: 1
    };

    if (typeof video.fin === "number" && !Number.isNaN(video.fin) && video.fin > 0) {
      playerVars.end = Math.floor(video.fin);
    }

    if (typeof origin === "string" && /^https?:\/\//i.test(origin)) {
      playerVars.origin = origin;
    }

    return {
      host: HOST_YOUTUBE_NOCOOKIE,
      videoId: video.id.trim(),
      playerVars: playerVars
    };
  }

  /**
   * Devuelve la primera clase no vista del módulo (priorizando las obligatorias).
   * Si todas están vistas, devuelve la primera clase del módulo.
   */
  function obtenerPrimeraClaseNoVista(moduloId, datosProgreso, rutaClasesOpcional) {
    const clases = obtenerClasesModulo(moduloId, rutaClasesOpcional);
    if (clases.length === 0) {
      return null;
    }

    const obligatorias = clases.filter(function (c) {
      return !c.opcional;
    });
    const primeraObligatoriaNoVista = obligatorias.find(function (c) {
      return !estaClaseVista(moduloId, c.id, datosProgreso);
    });

    if (primeraObligatoriaNoVista) {
      return primeraObligatoriaNoVista;
    }

    return clases[0];
  }

  /**
   * Navega a la clase anterior dentro del módulo o salta a la última clase
   * del módulo previo. Devuelve null si estamos en la primera clase de m0.
   */
  function claseAnterior(moduloId, claseId, rutaModulosOpcional, rutaClasesOpcional) {
    const modulos = Array.isArray(rutaModulosOpcional)
      ? rutaModulosOpcional
      : window.RUTA && Array.isArray(window.RUTA.modulos)
        ? window.RUTA.modulos
        : [];
    const clasesActuales = obtenerClasesModulo(moduloId, rutaClasesOpcional);
    const idxClase = clasesActuales.findIndex(function (c) {
      return c.id === claseId;
    });

    if (idxClase > 0) {
      return { moduloId: moduloId, claseId: clasesActuales[idxClase - 1].id };
    }

    const idxModulo = modulos.findIndex(function (m) {
      return m.id === moduloId;
    });

    for (let i = idxModulo - 1; i >= 0; i -= 1) {
      const clasesPrev = obtenerClasesModulo(modulos[i].id, rutaClasesOpcional);
      if (clasesPrev.length > 0) {
        return {
          moduloId: modulos[i].id,
          claseId: clasesPrev[clasesPrev.length - 1].id
        };
      }
    }

    return null;
  }

  /**
   * Navega a la clase siguiente dentro del módulo o salta a la primera clase
   * del módulo siguiente. Devuelve null si estamos en la última clase de m7.
   */
  function claseSiguiente(moduloId, claseId, rutaModulosOpcional, rutaClasesOpcional) {
    const modulos = Array.isArray(rutaModulosOpcional)
      ? rutaModulosOpcional
      : window.RUTA && Array.isArray(window.RUTA.modulos)
        ? window.RUTA.modulos
        : [];
    const clasesActuales = obtenerClasesModulo(moduloId, rutaClasesOpcional);
    const idxClase = clasesActuales.findIndex(function (c) {
      return c.id === claseId;
    });

    if (idxClase >= 0 && idxClase < clasesActuales.length - 1) {
      return { moduloId: moduloId, claseId: clasesActuales[idxClase + 1].id };
    }

    const idxModulo = modulos.findIndex(function (m) {
      return m.id === moduloId;
    });

    for (let i = idxModulo + 1; i < modulos.length; i += 1) {
      const clasesSig = obtenerClasesModulo(modulos[i].id, rutaClasesOpcional);
      if (clasesSig.length > 0) {
        return {
          moduloId: modulos[i].id,
          claseId: clasesSig[0].id
        };
      }
    }

    return null;
  }

  /**
   * Cuenta cuántas clases no opcionales del módulo están marcadas como vistas.
   */
  function calcularProgresoClasesModulo(moduloId, datosProgreso, rutaClasesOpcional) {
    const obligatorias = obtenerClasesObligatorias(moduloId, rutaClasesOpcional);
    const total = obligatorias.length;
    let vistas = 0;

    obligatorias.forEach(function (clase) {
      if (estaClaseVista(moduloId, clase.id, datosProgreso)) {
        vistas += 1;
      }
    });

    return {
      vistas: vistas,
      total: total,
      porcentaje: total > 0 ? Math.round((vistas / total) * 100) : 0
    };
  }

  /**
   * Fuente única de verdad del % del módulo (clases obligatorias + práctica + requisitos).
   * Garantiza que portada, cabecera del módulo, barra lateral y panel del mentor
   * muestren exactamente el mismo porcentaje.
   */
  function obtenerProgresoUnificadoModulo(modulo, datosProgreso, progresoApiOpcional) {
    const api = progresoApiOpcional || window.PROGRESO;
    if (!api || typeof api.calcularAvanceModulo !== "function") {
      return { casillasMarcadas: 0, casillasTotales: 0, porcentaje: 0, terminado: false };
    }
    return api.calcularAvanceModulo(modulo, datosProgreso);
  }

  function obtenerIconoClase(clase) {
    if (!clase) {
      return "📘";
    }
    if (clase.tipo === "bienvenida") {
      return "👋";
    }
    if (clase.tipo === "articulo") {
      return "📘";
    }
    if (clase.tipo === "video" || clase.tipo === "video-enlace") {
      return "▶";
    }
    if (clase.tipo === "lectura" || clase.tipo === "documentacion") {
      return "📄";
    }
    if (clase.tipo === "juego") {
      return "🎮";
    }
    if (clase.tipo === "curso") {
      return "🎓";
    }
    if (clase.tipo === "seccion") {
      const mapaSecciones = {
        reto: "🧭",
        practica: "⚙️",
        construye: "🏗️",
        usoIA: "🤖",
        reflexiona: "📓",
        evalua: "🏁"
      };
      return mapaSecciones[clase.seccion] || "📘";
    }
    return "📘";
  }

  function obtenerEtiquetaTipoClase(clase) {
    if (!clase) {
      return "Clase";
    }
    const mapa = {
      bienvenida: "Bienvenida",
      articulo: "Lectura guiada",
      video: "Video",
      "video-enlace": "Video externo",
      lectura: "Lectura",
      documentacion: "Documentación",
      curso: "Curso",
      juego: "Juego interactivo",
      seccion: "Actividad del módulo"
    };
    return mapa[clase.tipo] || "Clase";
  }

  /**
   * Devuelve las pestañas visibles debajo de una clase de video/recurso.
   * La pestaña "Otra explicación" solo aparece si la clase trae `alternativas` no vacías.
   */
  function obtenerPestanasClase(clase) {
    const pestanas = [
      { id: "resumen", etiqueta: "Resumen" },
      { id: "recursos", etiqueta: "Recursos" },
      { id: "notas", etiqueta: "Mis notas" }
    ];

    if (clase && Array.isArray(clase.alternativas) && clase.alternativas.length > 0) {
      pestanas.push({ id: "alternativas", etiqueta: "Otra explicación" });
    }

    return pestanas;
  }

  // ===========================================================================
  // Lógica pura del 80 % de visualización real (anti-salto)
  // ===========================================================================

  function crearEstadoVisualizacion(opciones) {
    const cfg = opciones || {};
    return {
      inicio: typeof cfg.inicio === "number" && cfg.inicio >= 0 ? cfg.inicio : 0,
      fin: typeof cfg.fin === "number" && cfg.fin > 0 ? cfg.fin : null,
      umbral:
        typeof cfg.umbral === "number" && cfg.umbral > 0 && cfg.umbral <= 1
          ? cfg.umbral
          : UMBRAL_VISUALIZACION_DEFECTO,
      ultimoTiempo: null,
      segundosVistos: 0,
      desmarcadoManualmente: Boolean(cfg.desmarcadoManualmente),
      autoMarcado: false
    };
  }

  function calcularDuracionTramo(estado, duracionVideo) {
    const finEfectivo =
      estado.fin !== null
        ? estado.fin
        : typeof duracionVideo === "number" && duracionVideo > 0
          ? duracionVideo
          : 0;
    return Math.max(0, finEfectivo - estado.inicio);
  }

  /**
   * Acumula tiempo real reproducido a partir de lecturas periódicas de `getCurrentTime()`.
   * Si el estudiante salta hacia adelante (> MAX_SALTO_SEGUNDOS), no suma ese salto.
   */
  function registrarAvanceVisualizacion(estado, tiempoActual, duracionVideo) {
    if (!estado || typeof tiempoActual !== "number" || Number.isNaN(tiempoActual)) {
      return estado;
    }

    const finEfectivo =
      estado.fin !== null
        ? estado.fin
        : typeof duracionVideo === "number" && duracionVideo > 0
          ? duracionVideo
          : Infinity;

    if (estado.ultimoTiempo !== null) {
      const delta = tiempoActual - estado.ultimoTiempo;
      const dentroDelTramo =
        tiempoActual >= estado.inicio && estado.ultimoTiempo <= finEfectivo;

      if (dentroDelTramo && delta > 0 && delta <= MAX_SALTO_SEGUNDOS) {
        estado.segundosVistos += delta;
      }
    }

    estado.ultimoTiempo = tiempoActual;
    return estado;
  }

  function puedeGuardar(estadoSesionOpcional) {
    if (window.ACCESO && typeof window.ACCESO.puedeGuardarProgreso === "function") {
      return window.ACCESO.puedeGuardarProgreso(estadoSesionOpcional);
    }
    return false;
  }

  function debeAutoMarcarClase(estado, duracionVideo, estadoSesionOpcional) {
    if (!puedeGuardar(estadoSesionOpcional)) {
      return false;
    }
    if (!estado || estado.desmarcadoManualmente || estado.autoMarcado) {
      return false;
    }
    const duracionTramo = calcularDuracionTramo(estado, duracionVideo);
    if (duracionTramo <= 0) {
      return false;
    }
    return estado.segundosVistos / duracionTramo >= estado.umbral;
  }

  // ===========================================================================
  // Última clase vista en localStorage + botón "Continuar" en portada
  // ===========================================================================

  function obtenerClaveUltimaClaseUsuario() {
    if (!puedeGuardar()) {
      return null;
    }
    const estado =
      window.SESION && typeof window.SESION.obtenerEstado === "function"
        ? window.SESION.obtenerEstado()
        : null;
    const uid = estado && estado.sesion && estado.sesion.user ? estado.sesion.user.id : null;
    return uid ? CLAVE_ULTIMA_CLASE + "." + uid : null;
  }

  function leerMapaUltimasClases() {
    const clave = obtenerClaveUltimaClaseUsuario();
    if (!clave) {
      return { porModulo: {}, reciente: null };
    }
    try {
      const texto = window.localStorage.getItem(clave);
      if (!texto) {
        return { porModulo: {}, reciente: null };
      }
      const parsed = JSON.parse(texto);
      return {
        porModulo: parsed && typeof parsed.porModulo === "object" ? parsed.porModulo : {},
        reciente: parsed && parsed.reciente ? parsed.reciente : null
      };
    } catch (error) {
      return { porModulo: {}, reciente: null };
    }
  }

  function guardarUltimaClaseVista(moduloId, claseId) {
    const clave = obtenerClaveUltimaClaseUsuario();
    if (!clave || !moduloId || !claseId) {
      return false;
    }
    try {
      const actual = leerMapaUltimasClases();
      actual.porModulo[moduloId] = claseId;
      actual.reciente = { moduloId: moduloId, claseId: claseId };
      window.localStorage.setItem(clave, JSON.stringify(actual));
      return true;
    } catch (error) {
      return false;
    }
  }

  function obtenerUltimaClaseVista(moduloId) {
    const mapa = leerMapaUltimasClases();
    if (moduloId) {
      return mapa.porModulo[moduloId] || null;
    }
    return mapa.reciente;
  }

  /**
   * Determina qué clase mostrar en el botón destacado "▶ Continuar: ..." de la portada.
   * Respeta los candados de acceso (js/acceso.js) para nunca sugerir un módulo bloqueado.
   */
  function obtenerClaseParaContinuar(modulos, rutaClases, datosProgreso, accesoApi) {
    const puedeVer = function (modId) {
      if (!accesoApi || typeof accesoApi.puedeVerModulo !== "function") {
        return true;
      }
      return accesoApi.puedeVerModulo(modId);
    };

    const reciente = obtenerUltimaClaseVista();
    if (reciente && puedeVer(reciente.moduloId)) {
      const clase = buscarClasePorId(reciente.moduloId, reciente.claseId, rutaClases);
      if (clase) {
        return { moduloId: reciente.moduloId, clase: clase };
      }
    }

    for (let i = 0; i < (modulos || []).length; i += 1) {
      const mod = modulos[i];
      if (!puedeVer(mod.id)) {
        continue;
      }
      const avance = obtenerProgresoUnificadoModulo(mod, datosProgreso);
      if (!avance.terminado) {
        const clase = obtenerPrimeraClaseNoVista(mod.id, datosProgreso, rutaClases);
        if (clase) {
          return { moduloId: mod.id, clase: clase };
        }
      }
    }

    if (modulos && modulos.length > 0 && puedeVer(modulos[0].id)) {
      const primera = obtenerPrimeraClaseNoVista(modulos[0].id, datosProgreso, rutaClases);
      if (primera) {
        return { moduloId: modulos[0].id, clase: primera };
      }
    }

    return null;
  }

  window.CLASES = {
    HOST_YOUTUBE_NOCOOKIE: HOST_YOUTUBE_NOCOOKIE,
    CLAVE_ULTIMA_CLASE: CLAVE_ULTIMA_CLASE,
    UMBRAL_VISUALIZACION_DEFECTO: UMBRAL_VISUALIZACION_DEFECTO,
    TIPOS_CLASE_VALIDOS: TIPOS_CLASE_VALIDOS,
    obtenerClasesModulo: obtenerClasesModulo,
    obtenerClasesObligatorias: obtenerClasesObligatorias,
    buscarClasePorId: buscarClasePorId,
    estaClaseVista: estaClaseVista,
    construirUrlEmbed: construirUrlEmbed,
    construirOpcionesPlayerYT: construirOpcionesPlayerYT,
    obtenerPrimeraClaseNoVista: obtenerPrimeraClaseNoVista,
    claseAnterior: claseAnterior,
    claseSiguiente: claseSiguiente,
    calcularProgresoClasesModulo: calcularProgresoClasesModulo,
    obtenerProgresoUnificadoModulo: obtenerProgresoUnificadoModulo,
    obtenerIconoClase: obtenerIconoClase,
    obtenerEtiquetaTipoClase: obtenerEtiquetaTipoClase,
    obtenerPestanasClase: obtenerPestanasClase,
    crearEstadoVisualizacion: crearEstadoVisualizacion,
    calcularDuracionTramo: calcularDuracionTramo,
    registrarAvanceVisualizacion: registrarAvanceVisualizacion,
    debeAutoMarcarClase: debeAutoMarcarClase,
    guardarUltimaClaseVista: guardarUltimaClaseVista,
    obtenerUltimaClaseVista: obtenerUltimaClaseVista,
    obtenerClaseParaContinuar: obtenerClaseParaContinuar
  };
})();
