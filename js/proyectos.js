/**
 * ============================================================================
 * LÓGICA PURA DE PROYECTOS, ENTREGAS Y COMPETENCIAS (js/proyectos.js)
 * ============================================================================
 *
 * Centraliza las reglas de negocio del flujo de entregas tipo Simplonline:
 * - Validación dinámica de campos según window.RUTA_PROYECTOS
 * - Comparación y alcance de niveles (inicial < enDesarrollo < logrado < destacado)
 * - Regla de visibilidad de resultados (puedeVerResultado)
 * - Conteo de mensajes no leídos por hilo
 * - Balance global de competencias validadas por el mentor
 * - Construcción segura del payload de entrega (sin estado, version ni enviada_en)
 */

(function () {
  const ORDEN_NIVELES = ["inicial", "enDesarrollo", "logrado", "destacado"];

  const NOMBRES_NIVEL = {
    inicial: "Inicial",
    enDesarrollo: "En desarrollo",
    logrado: "Logrado",
    destacado: "Destacado"
  };

  const ESTADOS_PROYECTO = {
    sin_entregar: { texto: "⚪ Sin entregar", clase: "etiqueta-neutra" },
    enviada: { texto: "📤 Enviada", clase: "etiqueta-neutra" },
    en_revision: { texto: "👀 En revisión", clase: "etiqueta-pendiente" },
    cambios: { texto: "🔧 Cambios pedidos", clase: "etiqueta-pendiente" },
    aprobada: { texto: "✅ Aprobada", clase: "etiqueta-primaria" }
  };

  function obtenerMapaProyectos(rutaProyectosOpcional) {
    if (rutaProyectosOpcional && typeof rutaProyectosOpcional === "object") {
      return rutaProyectosOpcional;
    }
    return window.RUTA_PROYECTOS || {};
  }

  function obtenerCompetenciasBase(rutaCompetenciasOpcional) {
    if (Array.isArray(rutaCompetenciasOpcional)) {
      return rutaCompetenciasOpcional;
    }
    return window.RUTA && Array.isArray(window.RUTA.competencias) ? window.RUTA.competencias : [];
  }

  // ===========================================================================
  // 1. Validación de campos y entregas
  // ===========================================================================

  function validarCampoEntrega(campo, valor) {
    if (!campo || typeof campo !== "object") {
      return { valido: false, valorLimpio: "", error: "Definición de campo inválida." };
    }

    const texto = typeof valor === "string" ? valor.trim() : "";

    if (!texto) {
      if (campo.obligatorio) {
        return {
          valido: false,
          valorLimpio: "",
          error: "Este campo es obligatorio."
        };
      }
      return { valido: true, valorLimpio: "", error: "" };
    }

    if (campo.columna && campo.columna.indexOf("url_") === 0) {
      if (/^http:\/\//i.test(texto)) {
        return {
          valido: false,
          valorLimpio: texto,
          error: "El enlace debe empezar por https:// (no uses http://)."
        };
      }
      if (/\s/.test(texto)) {
        return {
          valido: false,
          valorLimpio: texto,
          error: "El enlace no puede tener espacios en medio."
        };
      }
    }

    if (campo.patron) {
      let regex;
      try {
        regex = new RegExp(campo.patron);
      } catch (error) {
        return {
          valido: false,
          valorLimpio: texto,
          error: "Patrón de validación inválido."
        };
      }

      if (!regex.test(texto)) {
        let detalle = "El formato no coincide con lo esperado.";
        if (campo.columna === "url_pr") {
          detalle =
            "Debe ser un Pull Request de GitHub con número al final (ej. https://github.com/usuario/repo/pull/1).";
        } else if (campo.columna === "url_demo") {
          detalle = campo.ayuda
            ? "Revisa el enlace de la demo. Ejemplo: " + campo.ayuda
            : "La URL de la demo debe empezar por https://";
        } else if (campo.columna === "url_repo") {
          detalle = campo.ayuda
            ? "Revisa el enlace de GitHub. Ejemplo: " + campo.ayuda
            : "Debe ser un enlace válido de GitHub que empiece por https://github.com/.";
        }
        return {
          valido: false,
          valorLimpio: texto,
          error: detalle
        };
      }
    }

    return { valido: true, valorLimpio: texto, error: "" };
  }

  function validarEntrega(idProyecto, valores, rutaProyectosOpcional) {
    const proyectos = obtenerMapaProyectos(rutaProyectosOpcional);
    const def = proyectos[idProyecto];

    if (!def || !Array.isArray(def.campos)) {
      return {
        valida: false,
        errores: { _general: "No encontramos la configuración del proyecto." },
        valoresLimpios: {}
      };
    }

    const entrada = valores && typeof valores === "object" ? valores : {};
    const errores = {};
    const valoresLimpios = {};

    def.campos.forEach(function (campo) {
      const res = validarCampoEntrega(campo, entrada[campo.columna]);
      valoresLimpios[campo.columna] = res.valorLimpio;
      if (!res.valido) {
        errores[campo.columna] = res.error;
      }
    });

    return {
      valida: Object.keys(errores).length === 0,
      errores: errores,
      valoresLimpios: valoresLimpios
    };
  }

  // ===========================================================================
  // 2. Niveles, estado del proyecto y visibilidad del resultado
  // ===========================================================================

  function compararNiveles(a, b) {
    const idxA = ORDEN_NIVELES.indexOf(a);
    const idxB = ORDEN_NIVELES.indexOf(b);
    if (idxA === idxB) {
      return 0;
    }
    return idxA < idxB ? -1 : 1;
  }

  function alcanzaNivel(nivel, esperado) {
    if (ORDEN_NIVELES.indexOf(nivel) === -1 || ORDEN_NIVELES.indexOf(esperado) === -1) {
      return false;
    }
    return compararNiveles(nivel, esperado) >= 0;
  }

  function validadaPorDefecto(nivel, esperado) {
    return alcanzaNivel(nivel, esperado);
  }

  function estadoProyecto(entrega) {
    if (!entrega || typeof entrega !== "object" || !entrega.estado) {
      return "sin_entregar";
    }
    if (ESTADOS_PROYECTO[entrega.estado]) {
      return entrega.estado;
    }
    return "sin_entregar";
  }

  function obtenerInfoEstadoProyecto(estadoOEntrega) {
    const clave =
      typeof estadoOEntrega === "string"
        ? ESTADOS_PROYECTO[estadoOEntrega]
          ? estadoOEntrega
          : "sin_entregar"
        : estadoProyecto(estadoOEntrega);
    return ESTADOS_PROYECTO[clave] || ESTADOS_PROYECTO.sin_entregar;
  }

  /**
   * El estudiante solo ve el resultado de la evaluación cuando el mentor
   * terminó de revisar y dejó la entrega en "cambios" o "aprobada".
   */
  function puedeVerResultado(entrega) {
    const est = estadoProyecto(entrega);
    return est === "cambios" || est === "aprobada";
  }

  // ===========================================================================
  // 2b. Requisitos previos de clases para habilitar la entrega del proyecto
  // ===========================================================================

  /**
   * Devuelve todas las clases NO opcionales de un módulo que aparecen ANTES
   * de la clase de tipo "seccion" con `seccion === "construye"`.
   * Incluye bienvenida, artículos, videos, reto y práctica; excluye opcionales,
   * el propio proyecto (construye), usoIA, reflexiona y evalua.
   */
  function clasesRequeridasProyecto(idModulo, rutaClasesOpcional) {
    const mapa =
      rutaClasesOpcional && typeof rutaClasesOpcional === "object"
        ? rutaClasesOpcional
        : window.RUTA_CLASES || {};
    const lista = Array.isArray(mapa[idModulo]) ? mapa[idModulo] : [];
    const requeridas = [];

    for (let i = 0; i < lista.length; i += 1) {
      const clase = lista[i];
      if (!clase) {
        continue;
      }
      if (clase.tipo === "seccion" && clase.seccion === "construye") {
        break;
      }
      if (!clase.opcional) {
        requeridas.push(clase);
      }
    }

    return requeridas;
  }

  /**
   * Devuelve la lista de clases requeridas que el estudiante aún no ha marcado
   * como vistas en `clasesVistas` (mapa `{ [idClase]: true }`).
   */
  function faltantesParaEntregar(idModulo, clasesVistas, rutaClasesOpcional) {
    const requeridas = clasesRequeridasProyecto(idModulo, rutaClasesOpcional);
    const vistas = clasesVistas && typeof clasesVistas === "object" ? clasesVistas : {};
    return requeridas.filter(function (clase) {
      return !vistas[clase.id];
    });
  }

  /**
   * Regla pura para habilitar el envío de una entrega de proyecto:
   * - Solo el rol "estudiante" puede entregar (el mentor nunca entrega).
   * - Si está "aprobada", queda en solo lectura (false).
   * - Si está en "cambios", siempre puede reenviar aunque falte alguna clase (true).
   * - En cualquier otro caso, solo si no faltan clases Y marcó la confirmación.
   */
  function puedeEntregar(opciones) {
    const opts = opciones && typeof opciones === "object" ? opciones : {};
    if (opts.rol !== "estudiante") {
      return false;
    }
    if (opts.desbloqueado === false) {
      return false;
    }
    if (
      opts.moduloId &&
      opts.clasesVistas &&
      opts.entregas &&
      window.PROGRESION &&
      typeof window.PROGRESION.moduloDesbloqueado === "function" &&
      !window.PROGRESION.moduloDesbloqueado(opts.moduloId, opts.clasesVistas, opts.entregas)
    ) {
      return false;
    }
    const estado = estadoProyecto(opts.entrega);
    if (estado === "aprobada") {
      return false;
    }
    if (estado === "cambios") {
      return true;
    }
    const faltantes = Array.isArray(opts.faltantes) ? opts.faltantes : [];
    return faltantes.length === 0 && Boolean(opts.confirmado);
  }

  // ===========================================================================
  // 3. Mensajes no leídos, balance de competencias y regla de aprobación
  // ===========================================================================

  function contarNoLeidos(mensajes, leidoHasta, miId) {
    if (!Array.isArray(mensajes) || mensajes.length === 0) {
      return 0;
    }
    const msLeido = leidoHasta ? Date.parse(leidoHasta) : 0;
    const limiteValido = Number.isNaN(msLeido) ? 0 : msLeido;

    return mensajes.filter(function (msg) {
      if (!msg || msg.autor_id === miId) {
        return false;
      }
      if (!leidoHasta) {
        return true;
      }
      const msMsg = Date.parse(msg.creado_en);
      return !Number.isNaN(msMsg) && msMsg > limiteValido;
    }).length;
  }

  /**
   * Calcula el balance por competencia a partir de `validaciones_competencia`.
   * Si se pasa `entregasPorModulo` (vista del estudiante), oculta las validaciones
   * de proyectos que todavía no cumplen `puedeVerResultado(entrega)`.
   */
  function balanceCompetencias(
    validaciones,
    rutaProyectosOpcional,
    rutaCompetenciasOpcional,
    entregasPorModuloOpcional
  ) {
    const proyectos = obtenerMapaProyectos(rutaProyectosOpcional);
    const competencias = obtenerCompetenciasBase(rutaCompetenciasOpcional);
    const listaValidaciones = Array.isArray(validaciones) ? validaciones : [];
    const filtrarPorEntrega = Boolean(entregasPorModuloOpcional);

    // Mapa rápido de validaciones visibles por "moduloId::compId"
    const mapaVal = {};
    listaValidaciones.forEach(function (v) {
      if (!v || !v.modulo_id || !v.competencia_id) {
        return;
      }
      if (filtrarPorEntrega) {
        const entregaMod = entregasPorModuloOpcional[v.modulo_id] || null;
        if (!puedeVerResultado(entregaMod)) {
          return;
        }
      }
      mapaVal[v.modulo_id + "::" + v.competencia_id] = v;
    });

    return competencias.map(function (comp) {
      let nivelMasAltoValidado = null;
      const proyectosValidados = [];
      const proyectosSinValidar = [];
      const proyectosPendientes = [];

      Object.keys(proyectos).forEach(function (modId) {
        const def = proyectos[modId];
        const compDef = (def.competencias || []).find(function (c) {
          return c.id === comp.id;
        });
        if (!compDef) {
          return;
        }

        const val = mapaVal[modId + "::" + comp.id];
        if (!val || !val.nivel) {
          proyectosPendientes.push({ moduloId: modId, esperado: compDef.nivelEsperado });
          return;
        }

        if (val.validada) {
          proyectosValidados.push({
            moduloId: modId,
            nivel: val.nivel,
            esperado: compDef.nivelEsperado,
            comentario: val.comentario || ""
          });
          if (!nivelMasAltoValidado || compararNiveles(val.nivel, nivelMasAltoValidado) > 0) {
            nivelMasAltoValidado = val.nivel;
          }
        } else {
          proyectosSinValidar.push({
            moduloId: modId,
            nivel: val.nivel,
            esperado: compDef.nivelEsperado,
            comentario: val.comentario || ""
          });
        }
      });

      const indiceNivel = nivelMasAltoValidado ? ORDEN_NIVELES.indexOf(nivelMasAltoValidado) + 1 : 0;

      return {
        id: comp.id,
        nombre: comp.nombre,
        nivelMasAltoValidado: nivelMasAltoValidado,
        nivelNombre: nivelMasAltoValidado ? NOMBRES_NIVEL[nivelMasAltoValidado] : "Sin validar aún",
        indiceNivel: indiceNivel,
        porcentaje: indiceNivel * 25,
        proyectosValidados: proyectosValidados,
        proyectosSinValidar: proyectosSinValidar,
        proyectosPendientes: proyectosPendientes
      };
    });
  }

  /**
   * Un proyecto solo se puede aprobar si TODAS sus competencias tienen un nivel asignado.
   */
  function puedeAprobar(validaciones, idProyecto, rutaProyectosOpcional) {
    const proyectos = obtenerMapaProyectos(rutaProyectosOpcional);
    const def = proyectos[idProyecto];
    if (!def || !Array.isArray(def.competencias) || def.competencias.length === 0) {
      return false;
    }

    const lista = Array.isArray(validaciones) ? validaciones : [];
    const mapa = {};
    lista.forEach(function (v) {
      if (v && v.modulo_id === idProyecto && v.competencia_id && ORDEN_NIVELES.indexOf(v.nivel) !== -1) {
        mapa[v.competencia_id] = v;
      }
    });

    return def.competencias.every(function (comp) {
      return Boolean(mapa[comp.id]);
    });
  }

  // ===========================================================================
  // 4. Payload y envío seguro de entregas a Supabase
  // ===========================================================================

  /**
   * Construye el objeto exacto para upsert en `entregas`.
   * Solo incluye `estudiante_id`, `modulo_id` y las columnas definidas en
   * `RUTA_PROYECTOS[idProyecto].campos`. Nunca incluye estado, comentario_mentor,
   * version ni enviada_en (los controla el trigger proteger_entrega()).
   */
  function construirPayloadEntrega(idProyecto, estudianteId, valores, rutaProyectosOpcional) {
    const proyectos = obtenerMapaProyectos(rutaProyectosOpcional);
    const def = proyectos[idProyecto];
    const payload = {
      estudiante_id: estudianteId,
      modulo_id: idProyecto
    };

    if (!def || !Array.isArray(def.campos)) {
      return payload;
    }

    const origen = valores && typeof valores === "object" ? valores : {};
    def.campos.forEach(function (campo) {
      const col = campo.columna;
      if (col !== "url_repo" && col !== "url_demo" && col !== "url_pr" && col !== "mensaje") {
        return;
      }
      const texto = typeof origen[col] === "string" ? origen[col].trim() : "";
      payload[col] = texto || null;
    });

    return payload;
  }

  async function enviarEntregaProyecto(idProyecto, valores) {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      return {
        data: null,
        error: { message: "Debes iniciar sesión con GitHub para enviar tu entrega." }
      };
    }

    const estadoSesion = window.SESION.obtenerEstado();
    const rolActual = estadoSesion && estadoSesion.perfil ? estadoSesion.perfil.rol : null;
    if (rolActual !== "estudiante") {
      return {
        data: null,
        error: {
          message:
            rolActual === "mentor"
              ? "Las cuentas de mentor no envían entregas de proyecto."
              : "Necesitas una cuenta aprobada como estudiante para entregar proyectos."
        }
      };
    }

    if (
      !estadoSesion ||
      !estadoSesion.sesion ||
      !estadoSesion.sesion.user ||
      (window.ACCESO && !window.ACCESO.puedeGuardarProgreso(estadoSesion))
    ) {
      return {
        data: null,
        error: { message: "Necesitas una cuenta aprobada por tu mentor para entregar proyectos." }
      };
    }

    if (
      window.PROGRESION &&
      typeof window.PROGRESION.moduloDesbloqueado === "function" &&
      window.APP &&
      typeof window.APP.obtenerEstadoProgreso === "function"
    ) {
      const progresoActual = window.APP.obtenerEstadoProgreso();
      const entregasActuales =
        typeof window.APP.obtenerEntregasUsuarioMapa === "function"
          ? window.APP.obtenerEntregasUsuarioMapa()
          : {};
      if (!window.PROGRESION.moduloDesbloqueado(idProyecto, progresoActual, entregasActuales)) {
        return {
          data: null,
          error: {
            message:
              "Podrás entregar este proyecto cuando completes el módulo anterior."
          }
        };
      }
    }

    const validacion = validarEntrega(idProyecto, valores);
    if (!validacion.valida) {
      return {
        data: null,
        error: { message: "Revisa los campos marcados antes de enviar.", errores: validacion.errores }
      };
    }

    const cliente = window.SESION.obtenerCliente();
    const uid = estadoSesion.sesion.user.id;
    const payload = construirPayloadEntrega(idProyecto, uid, validacion.valoresLimpios);

    return cliente
      .from("entregas")
      .upsert(payload, { onConflict: "estudiante_id,modulo_id" })
      .select("estudiante_id, modulo_id, url_repo, url_demo, url_pr, mensaje, version, enviada_en, estado, comentario_mentor, actualizado_en")
      .single();
  }

  function formatearHaceCuanto(iso) {
    if (!iso) {
      return "";
    }
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) {
      return "";
    }
    const diffSeg = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSeg < 60) {
      return "hace unos segundos";
    }
    const min = Math.floor(diffSeg / 60);
    if (min < 60) {
      return "hace " + min + (min === 1 ? " minuto" : " minutos");
    }
    const horas = Math.floor(min / 60);
    if (horas < 24) {
      return "hace " + horas + (horas === 1 ? " hora" : " horas");
    }
    const dias = Math.floor(horas / 24);
    return "hace " + dias + (dias === 1 ? " día" : " días");
  }

  window.PROYECTOS = {
    ORDEN_NIVELES: ORDEN_NIVELES,
    NOMBRES_NIVEL: NOMBRES_NIVEL,
    ESTADOS_PROYECTO: ESTADOS_PROYECTO,
    validarCampoEntrega: validarCampoEntrega,
    validarEntrega: validarEntrega,
    compararNiveles: compararNiveles,
    alcanzaNivel: alcanzaNivel,
    validadaPorDefecto: validadaPorDefecto,
    estadoProyecto: estadoProyecto,
    obtenerInfoEstadoProyecto: obtenerInfoEstadoProyecto,
    puedeVerResultado: puedeVerResultado,
    clasesRequeridasProyecto: clasesRequeridasProyecto,
    faltantesParaEntregar: faltantesParaEntregar,
    puedeEntregar: puedeEntregar,
    contarNoLeidos: contarNoLeidos,
    balanceCompetencias: balanceCompetencias,
    puedeAprobar: puedeAprobar,
    construirPayloadEntrega: construirPayloadEntrega,
    enviarEntregaProyecto: enviarEntregaProyecto,
    formatearHaceCuanto: formatearHaceCuanto
  };
})();
