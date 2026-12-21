/**
 * ============================================================================
 * PROGRESIÓN OBLIGATORIA PARA ESTUDIANTES (js/progresion.js)
 * ============================================================================
 *
 * Reglas puras de avance secuencial (aplican SOLO al rol "estudiante";
 * el mentor ve toda la guía sin candados de progresión):
 * - Dentro de un módulo, una clase obligatoria está disponible solo cuando
 *   todas las clases obligatorias anteriores del módulo ya fueron vistas.
 * - Las clases opcionales están disponibles apenas el módulo esté desbloqueado.
 * - Entre módulos: m0 siempre está abierto. Cada módulo siguiente requiere
 *   haber completado el módulo anterior (todas sus clases no opcionales vistas
 *   y, si EXIGIR_ENTREGA_PARA_AVANZAR está activo, haber enviado su proyecto).
 */

(function () {
  // Si algún día quieres permitir avanzar sin entregar proyecto, cambia a false.
  const EXIGIR_ENTREGA_PARA_AVANZAR = true;
  // Si algún día quieres exigir que el mentor apruebe el proyecto antes de avanzar, cambia a true.
  const EXIGIR_APROBACION_PARA_AVANZAR = false;

  const ID_LIMITE_ARRANQUE_M0 = "m0-c06";

  function obtenerRutaClases(opcional) {
    return opcional && typeof opcional === "object" ? opcional : window.RUTA_CLASES || {};
  }

  function obtenerRutaModulos(opcional) {
    if (Array.isArray(opcional)) {
      return opcional;
    }
    return window.RUTA && Array.isArray(window.RUTA.modulos) ? window.RUTA.modulos : [];
  }

  /**
   * Normaliza un mapa plano `{ "m0-c00": true }` o un objeto completo `datosProgreso`
   * (`{ modulos: { m0: { clasesVistas: { ... } } } }`) en un mapa plano por id de clase.
   */
  function normalizarClasesVistas(origen) {
    if (!origen || typeof origen !== "object") {
      return {};
    }
    if (origen.modulos && typeof origen.modulos === "object") {
      const plano = {};
      Object.keys(origen.modulos).forEach(function (modId) {
        const mod = origen.modulos[modId];
        if (mod && mod.clasesVistas && typeof mod.clasesVistas === "object") {
          Object.keys(mod.clasesVistas).forEach(function (cid) {
            if (mod.clasesVistas[cid]) {
              plano[cid] = true;
            }
          });
        }
      });
      return plano;
    }
    return origen;
  }

  function buscarModuloDeClase(idClase, rutaClases) {
    if (typeof idClase !== "string" || !idClase.trim()) {
      return null;
    }
    const prefijo = idClase.split("-")[0];
    if (Array.isArray(rutaClases[prefijo])) {
      const existe = rutaClases[prefijo].some(function (c) {
        return c && c.id === idClase;
      });
      if (existe) {
        return prefijo;
      }
    }
    const mods = Object.keys(rutaClases);
    for (let i = 0; i < mods.length; i += 1) {
      const lista = rutaClases[mods[i]];
      if (Array.isArray(lista) && lista.some(function (c) { return c && c.id === idClase; })) {
        return mods[i];
      }
    }
    return null;
  }

  /**
   * Devuelve la primera clase obligatoria anterior que falta por ver para
   * desbloquear `idClase`, o `null` si `idClase` ya está disponible.
   */
  function primeraClasePendienteAnterior(idClase, clasesVistas, rutaClasesOpcional) {
    const rutaClases = obtenerRutaClases(rutaClasesOpcional);
    const modId = buscarModuloDeClase(idClase, rutaClases);
    if (!modId) {
      return null;
    }
    const lista = rutaClases[modId] || [];
    const idx = lista.findIndex(function (c) {
      return c && c.id === idClase;
    });
    if (idx <= 0) {
      return null;
    }
    const actual = lista[idx];
    if (actual && actual.opcional) {
      return null;
    }

    const vistas = normalizarClasesVistas(clasesVistas);
    for (let i = 0; i < idx; i += 1) {
      const prev = lista[i];
      if (prev && !prev.opcional && !vistas[prev.id]) {
        return prev;
      }
    }
    return null;
  }

  /**
   * Dentro de un módulo, una clase opcional siempre está disponible; una clase
   * obligatoria solo está disponible si todas las obligatorias anteriores están vistas.
   */
  function claseDisponible(idClase, clasesVistas, rutaClasesOpcional) {
    const rutaClases = obtenerRutaClases(rutaClasesOpcional);
    const modId = buscarModuloDeClase(idClase, rutaClases);
    if (!modId) {
      return false;
    }
    return primeraClasePendienteAnterior(idClase, clasesVistas, rutaClases) === null;
  }

  function clasesFaltantesModulo(idModulo, clasesVistas, rutaClasesOpcional) {
    const rutaClases = obtenerRutaClases(rutaClasesOpcional);
    const lista = Array.isArray(rutaClases[idModulo]) ? rutaClases[idModulo] : [];
    const vistas = normalizarClasesVistas(clasesVistas);
    return lista.filter(function (c) {
      return c && !c.opcional && !vistas[c.id];
    });
  }

  function entregaCumpleAvance(entrega) {
    if (!EXIGIR_ENTREGA_PARA_AVANZAR && !EXIGIR_APROBACION_PARA_AVANZAR) {
      return true;
    }
    const estado =
      window.PROYECTOS && typeof window.PROYECTOS.estadoProyecto === "function"
        ? window.PROYECTOS.estadoProyecto(entrega)
        : entrega && entrega.estado
          ? entrega.estado
          : "sin_entregar";

    if (EXIGIR_APROBACION_PARA_AVANZAR) {
      return estado === "aprobada";
    }
    if (EXIGIR_ENTREGA_PARA_AVANZAR) {
      return estado !== "sin_entregar";
    }
    return true;
  }

  /**
   * m0 siempre está desbloqueado. Cualquier otro módulo requiere que el anterior
   * tenga todas sus clases obligatorias vistas y su proyecto entregado (y que el
   * anterior también esté desbloqueado).
   */
  function moduloDesbloqueado(idModulo, clasesVistas, entregas, rutaModulosOpcional, rutaClasesOpcional) {
    if (idModulo === "m0") {
      return true;
    }
    const modulos = obtenerRutaModulos(rutaModulosOpcional);
    const rutaClases = obtenerRutaClases(rutaClasesOpcional);
    const idx = modulos.findIndex(function (m) {
      return m && m.id === idModulo;
    });
    if (idx <= 0) {
      return true;
    }

    const vistas = normalizarClasesVistas(clasesVistas);
    const mapaEntregas = entregas && typeof entregas === "object" ? entregas : {};

    for (let i = 0; i < idx; i += 1) {
      const modPrev = modulos[i];
      if (!modPrev) continue;
      if (clasesFaltantesModulo(modPrev.id, vistas, rutaClases).length > 0) {
        return false;
      }
      if (!entregaCumpleAvance(mapaEntregas[modPrev.id])) {
        return false;
      }
    }

    return true;
  }

  /**
   * Explica por qué un módulo está bloqueado por progresión y ofrece la acción
   * directa a lo primero que falta completar.
   */
  function detalleBloqueoModulo(idModulo, clasesVistas, entregas, rutaModulosOpcional, rutaClasesOpcional) {
    const modulos = obtenerRutaModulos(rutaModulosOpcional);
    const rutaClases = obtenerRutaClases(rutaClasesOpcional);
    if (moduloDesbloqueado(idModulo, clasesVistas, entregas, modulos, rutaClases)) {
      return { bloqueado: false };
    }

    const idx = modulos.findIndex(function (m) {
      return m && m.id === idModulo;
    });
    const prev = idx > 0 ? modulos[idx - 1] : modulos[0];
    const vistas = normalizarClasesVistas(clasesVistas);
    const mapaEntregas = entregas && typeof entregas === "object" ? entregas : {};

    // Buscamos el módulo pendiente concreto: mostramos el anterior inmediato y sus pendientes;
    // si el anterior inmediato ya estuviera completo pero uno previo no, apuntamos al primero incompleto.
    let referencia = prev;
    let faltantes = clasesFaltantesModulo(referencia.id, vistas, rutaClases);
    let faltaEntrega = !entregaCumpleAvance(mapaEntregas[referencia.id]);

    if (faltantes.length === 0 && !faltaEntrega) {
      for (let i = 0; i < idx; i += 1) {
        const cand = modulos[i];
        const fCand = clasesFaltantesModulo(cand.id, vistas, rutaClases);
        const eCand = !entregaCumpleAvance(mapaEntregas[cand.id]);
        if (fCand.length > 0 || eCand) {
          referencia = cand;
          faltantes = fCand;
          faltaEntrega = eCand;
          break;
        }
      }
    }

    const partes = [];
    if (faltantes.length > 0) {
      partes.push(
        "te " + (faltantes.length === 1 ? "falta 1 clase" : "faltan " + faltantes.length + " clases")
      );
    }
    if (faltaEntrega) {
      partes.push(faltantes.length > 0 ? "y entregar su proyecto" : "te falta entregar su proyecto");
    }

    const resumen = partes.join(" ");
    const mensaje =
      "🔒 Este módulo se desbloquea cuando completes «" +
      referencia.titulo +
      "»: " +
      (resumen || "completa el módulo anterior");

    const primeraFaltante = faltantes[0] || null;
    const enlaceAccion = primeraFaltante
      ? "modulo.html?id=" + encodeURIComponent(referencia.id) + "&clase=" + encodeURIComponent(primeraFaltante.id)
      : "proyecto.html?id=" + encodeURIComponent(referencia.id);
    const textoAccion = primeraFaltante
      ? "Ir a «" + primeraFaltante.titulo + "» →"
      : "Entregar proyecto de «" + referencia.titulo + "» →";

    return {
      bloqueado: true,
      moduloAnterior: referencia,
      clasesFaltantes: faltantes,
      primeraClaseFaltante: primeraFaltante,
      faltaEntrega: faltaEntrega,
      mensaje: mensaje,
      enlaceAccion: enlaceAccion,
      textoAccion: textoAccion
    };
  }

  /**
   * Devuelve las clases iniciales de m0 desde el principio hasta m0-c06 incluida
   * (las que el estudiante ya pudo leer antes de crear su cuenta de GitHub).
   */
  function obtenerClasesInicialesM0(rutaClasesOpcional) {
    const rutaClases = obtenerRutaClases(rutaClasesOpcional);
    const lista = Array.isArray(rutaClases.m0) ? rutaClases.m0 : [];
    const resultado = [];
    for (let i = 0; i < lista.length; i += 1) {
      const c = lista[i];
      if (!c) continue;
      if (!c.opcional) {
        resultado.push(c);
      }
      if (c.id === ID_LIMITE_ARRANQUE_M0) {
        break;
      }
    }
    return resultado;
  }

  function faltanClasesInicialesM0(clasesVistas, rutaClasesOpcional) {
    const vistas = normalizarClasesVistas(clasesVistas);
    return obtenerClasesInicialesM0(rutaClasesOpcional).some(function (c) {
      return !vistas[c.id];
    });
  }

  window.PROGRESION = {
    EXIGIR_ENTREGA_PARA_AVANZAR: EXIGIR_ENTREGA_PARA_AVANZAR,
    EXIGIR_APROBACION_PARA_AVANZAR: EXIGIR_APROBACION_PARA_AVANZAR,
    ID_LIMITE_ARRANQUE_M0: ID_LIMITE_ARRANQUE_M0,
    normalizarClasesVistas: normalizarClasesVistas,
    claseDisponible: claseDisponible,
    primeraClasePendienteAnterior: primeraClasePendienteAnterior,
    clasesFaltantesModulo: clasesFaltantesModulo,
    moduloDesbloqueado: moduloDesbloqueado,
    detalleBloqueoModulo: detalleBloqueoModulo,
    obtenerClasesInicialesM0: obtenerClasesInicialesM0,
    faltanClasesInicialesM0: faltanClasesInicialesM0
  };
})();
