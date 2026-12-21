/**
 * ============================================================================
 * LÓGICA PURA DEL PANEL DEL MENTOR Y FICHA DEL ESTUDIANTE (js/mentor-datos.js)
 * ============================================================================
 *
 * Agrupa y analiza datos ya descargados de Supabase en el navegador para evitar
 * el problema N+1 (en lugar de hacer consultas por cada estudiante, traemos las
 * tablas necesarias en 6 consultas como máximo y calculamos métricas aquí).
 *
 * Todas las funciones de este archivo son puras: reciben datos y devuelven
 * resultados predecibles, fáciles de probar con node:test.
 */

(function () {
  const TRES_DIAS_MS = 3 * 24 * 60 * 60 * 1000;

  /**
   * Devuelve el primer módulo que el estudiante aún no ha completado al 100 %.
   * Si ya terminó todos los módulos, devuelve el último módulo de la ruta.
   */
  function moduloActual(modulos, datosProgreso, progresoApi) {
    const lista = Array.isArray(modulos) ? modulos : [];
    if (lista.length === 0) {
      return null;
    }
    const api = progresoApi || window.PROGRESO;
    if (!api || typeof api.calcularAvanceModulo !== "function") {
      return lista[0];
    }

    for (let i = 0; i < lista.length; i += 1) {
      const avance = api.calcularAvanceModulo(lista[i], datosProgreso);
      if (!avance.terminado) {
        return lista[i];
      }
    }

    return lista[lista.length - 1];
  }

  /**
   * Encuentra la fecha más reciente de actividad entre casillas, respuestas,
   * entregas y mensajes del estudiante, e indica si lleva más de 3 días inactivo.
   */
  function ultimaActividad(casillas, respuestas, entregas, mensajes, ahoraMsOpcional) {
    let maxMs = 0;
    let maxIso = null;

    function revisarFecha(iso) {
      if (!iso || typeof iso !== "string") {
        return;
      }
      const ms = Date.parse(iso);
      if (!Number.isNaN(ms) && ms > maxMs) {
        maxMs = ms;
        maxIso = iso;
      }
    }

    (Array.isArray(casillas) ? casillas : []).forEach(function (c) {
      if (c) revisarFecha(c.actualizado_en);
    });
    (Array.isArray(respuestas) ? respuestas : []).forEach(function (r) {
      if (r) revisarFecha(r.actualizado_en);
    });
    (Array.isArray(entregas) ? entregas : []).forEach(function (e) {
      if (e) {
        revisarFecha(e.enviada_en);
        revisarFecha(e.actualizado_en);
      }
    });
    (Array.isArray(mensajes) ? mensajes : []).forEach(function (m) {
      if (m) revisarFecha(m.creado_en);
    });

    const ahora = typeof ahoraMsOpcional === "number" ? ahoraMsOpcional : Date.now();
    const inactivoMasDe3Dias = maxMs === 0 ? true : ahora - maxMs > TRES_DIAS_MS;

    return {
      iso: maxIso,
      ms: maxMs,
      inactivoMasDe3Dias: inactivoMasDe3Dias
    };
  }

  /**
   * Comparador para ordenar estudiantes por prioridad de atención del mentor:
   * 1. Quien tenga más entregas pendientes por revisar (`porRevisar`).
   * 2. Quien tenga más mensajes nuevos sin leer (`noLeidos`).
   * 3. Quien lleve más tiempo sin actividad (`ultimaMs` más pequeño / 0).
   */
  function necesitaAtencion(a, b) {
    const revA = (a && a.porRevisar) || 0;
    const revB = (b && b.porRevisar) || 0;
    if (revB !== revA) {
      return revB - revA;
    }

    const msgA = (a && a.noLeidos) || 0;
    const msgB = (b && b.noLeidos) || 0;
    if (msgB !== msgA) {
      return msgB - msgA;
    }

    const msA = (a && a.ultimaMs) || 0;
    const msB = (b && b.ultimaMs) || 0;
    return msA - msB;
  }

  /**
   * Busca el título legible de una clase dado su id y módulo.
   */
  function buscarTituloClase(moduloId, claseId, rutaClasesOpcional) {
    const mapa = rutaClasesOpcional || window.RUTA_CLASES || {};
    const lista = Array.isArray(mapa[moduloId]) ? mapa[moduloId] : [];
    const encontrada = lista.find(function (c) {
      return c && c.id === claseId;
    });
    return encontrada ? encontrada.titulo : claseId;
  }

  /**
   * Mezcla clases vistas (`clase:*`), entregas enviadas, mensajes del chat y
   * validaciones de competencias en orden cronológico inverso (más reciente primero).
   */
  function construirLineaDeTiempo(opciones) {
    const opts = opciones && typeof opciones === "object" ? opciones : {};
    const limite = typeof opts.limite === "number" && opts.limite > 0 ? opts.limite : 30;
    const eventos = [];
    const nombresNivel = (window.PROYECTOS && window.PROYECTOS.NOMBRES_NIVEL) || {
      inicial: "Inicial",
      enDesarrollo: "En desarrollo",
      logrado: "Logrado",
      destacado: "Destacado"
    };

    // 1. Clases vistas (casillas con clave "clase:<idClase>" y marcada = true)
    (Array.isArray(opts.casillas) ? opts.casillas : []).forEach(function (c) {
      if (!c || !c.marcada || typeof c.clave !== "string" || c.clave.indexOf("clase:") !== 0) {
        return;
      }
      const ms = Date.parse(c.actualizado_en);
      if (Number.isNaN(ms)) {
        return;
      }
      const claseId = c.clave.slice(6);
      const moduloId = claseId.split("-")[0] || "";
      const tituloClase = buscarTituloClase(moduloId, claseId, opts.rutaClases);
      eventos.push({
        tipo: "clase",
        icono: "✓",
        fecha: c.actualizado_en,
        ms: ms,
        moduloId: moduloId,
        titulo: "Vio la clase " + claseId,
        detalle: tituloClase
      });
    });

    // 2. Entregas enviadas
    (Array.isArray(opts.entregas) ? opts.entregas : []).forEach(function (e) {
      if (!e) return;
      const fecha = e.enviada_en || e.actualizado_en;
      const ms = Date.parse(fecha);
      if (Number.isNaN(ms)) return;
      const infoEstado =
        window.PROYECTOS && typeof window.PROYECTOS.obtenerInfoEstadoProyecto === "function"
          ? window.PROYECTOS.obtenerInfoEstadoProyecto(e).texto
          : e.estado || "Enviada";
      eventos.push({
        tipo: "entrega",
        icono: "📤",
        fecha: fecha,
        ms: ms,
        moduloId: e.modulo_id || "",
        titulo: "Entrega de " + (e.modulo_id || "proyecto") + " (v" + (e.version || 1) + ")",
        detalle: infoEstado
      });
    });

    // 3. Mensajes de conversación
    (Array.isArray(opts.mensajes) ? opts.mensajes : []).forEach(function (m) {
      if (!m) return;
      const ms = Date.parse(m.creado_en);
      if (Number.isNaN(ms)) return;
      const texto = typeof m.texto === "string" ? m.texto.trim() : "";
      eventos.push({
        tipo: "mensaje",
        icono: "💬",
        fecha: m.creado_en,
        ms: ms,
        moduloId: m.modulo_id || "",
        titulo: "Mensaje en " + (m.modulo_id || "proyecto"),
        detalle: texto.length > 140 ? texto.slice(0, 137) + "…" : texto
      });
    });

    // 4. Validaciones de competencia
    (Array.isArray(opts.validaciones) ? opts.validaciones : []).forEach(function (v) {
      if (!v) return;
      const ms = Date.parse(v.actualizado_en);
      if (Number.isNaN(ms)) return;
      const nivelTxt = nombresNivel[v.nivel] || v.nivel || "";
      eventos.push({
        tipo: "validacion",
        icono: v.validada ? "✅" : "🏁",
        fecha: v.actualizado_en,
        ms: ms,
        moduloId: v.modulo_id || "",
        titulo:
          "Competencia " +
          String(v.competencia_id || "").toUpperCase() +
          " en " +
          (v.modulo_id || "proyecto"),
        detalle: nivelTxt + (v.validada ? " · Validada" : " · Aún sin validar")
      });
    });

    eventos.sort(function (a, b) {
      return b.ms - a.ms;
    });

    return eventos.slice(0, limite);
  }

  /**
   * Calcula el resumen de estados de entrega de los estudiantes para un proyecto dado.
   * Cuenta `enviada` y `en_revision` dentro de `porRevisar` para que la suma
   * porRevisar + cambios + aprobados + sinEntregar coincida con totalEstudiantes.
   */
  function resumenEntregasPorProyecto(moduloId, estudiantes, entregas) {
    const listaEst = Array.isArray(estudiantes)
      ? estudiantes.filter(function (p) {
          return p && p.rol === "estudiante";
        })
      : [];
    const entregasModPorEst = {};
    (Array.isArray(entregas) ? entregas : []).forEach(function (e) {
      if (e && e.modulo_id === moduloId && e.estudiante_id) {
        entregasModPorEst[e.estudiante_id] = e;
      }
    });

    let porRevisar = 0;
    let enRevision = 0;
    let cambios = 0;
    let aprobados = 0;
    let sinEntregar = 0;

    listaEst.forEach(function (est) {
      const ent = entregasModPorEst[est.id];
      if (!ent || !ent.estado) {
        sinEntregar += 1;
      } else if (ent.estado === "enviada") {
        porRevisar += 1;
      } else if (ent.estado === "en_revision") {
        porRevisar += 1;
        enRevision += 1;
      } else if (ent.estado === "cambios") {
        cambios += 1;
      } else if (ent.estado === "aprobada") {
        aprobados += 1;
      } else {
        sinEntregar += 1;
      }
    });

    return {
      totalEstudiantes: listaEst.length,
      porRevisar: porRevisar,
      enRevision: enRevision,
      cambios: cambios,
      aprobados: aprobados,
      sinEntregar: sinEntregar
    };
  }

  /**
   * Determina cuál es el próximo paso concreto del estudiante:
   * la siguiente clase pendiente de su módulo actual o la entrega de su proyecto.
   */
  function proximoPasoEstudiante(modulos, rutaClases, datosProgreso, entregasEst, progresoApi) {
    const mod = moduloActual(modulos, datosProgreso, progresoApi);
    if (!mod) {
      return {
        tipo: "completado",
        moduloId: null,
        claseId: null,
        titulo: "Ruta completada",
        detalle: "No hay módulos pendientes."
      };
    }

    const api = progresoApi || window.PROGRESO;
    const modEstado = api && typeof api.obtenerModulo === "function" ? api.obtenerModulo(datosProgreso, mod.id) : { clasesVistas: {} };
    const clasesMod = (rutaClases && Array.isArray(rutaClases[mod.id]) ? rutaClases[mod.id] : []).filter(function (c) {
      return c && !c.opcional;
    });

    const siguienteClase = clasesMod.find(function (c) {
      return !(modEstado.clasesVistas && modEstado.clasesVistas[c.id]);
    });

    if (siguienteClase) {
      return {
        tipo: "clase",
        moduloId: mod.id,
        claseId: siguienteClase.id,
        titulo: siguienteClase.titulo,
        detalle: "Siguiente clase en " + mod.id + " (" + siguienteClase.id + ")"
      };
    }

    const entregaMod = entregasEst && entregasEst[mod.id] ? entregasEst[mod.id] : null;
    if (!entregaMod || entregaMod.estado !== "aprobada") {
      return {
        tipo: "proyecto",
        moduloId: mod.id,
        claseId: null,
        titulo: (mod.construye && mod.construye.titulo) || "Proyecto de " + mod.id,
        detalle: entregaMod
          ? "Entrega en estado: " + entregaMod.estado
          : "Listo para enviar la entrega del proyecto de " + mod.id
      };
    }

    return {
      tipo: "practica",
      moduloId: mod.id,
      claseId: null,
      titulo: "Completar actividades de " + mod.id,
      detalle: mod.titulo
    };
  }

  window.MENTOR_DATOS = {
    TRES_DIAS_MS: TRES_DIAS_MS,
    moduloActual: moduloActual,
    ultimaActividad: ultimaActividad,
    necesitaAtencion: necesitaAtencion,
    construirLineaDeTiempo: construirLineaDeTiempo,
    resumenEntregasPorProyecto: resumenEntregasPorProyecto,
    proximoPasoEstudiante: proximoPasoEstudiante
  };
})();
