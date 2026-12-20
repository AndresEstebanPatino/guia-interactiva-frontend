/**
 * Módulo de persistencia local usando localStorage.
 *
 * ¿Por qué envolvemos TODAS las llamadas a localStorage en try/catch?
 * Porque el navegador puede lanzar errores si el usuario navega en modo
 * privado estricto, si se llena la cuota de espacio o en ciertas políticas
 * de archivos locales (file://). Así la guía nunca se rompe.
 */

(function () {
  const CLAVE_PROGRESO = "ruta_frontend_vacaciones_v1";

  // Si localStorage falla, guardamos una copia en memoria para esta sesión.
  let copiaEnMemoria = crearEstadoInicial();
  let almacenamientoDisponible = comprobarDisponibilidad();

  function crearEstadoInicial() {
    return {
      version: 1,
      modulos: {}
    };
  }

  function crearEstadoModuloVacio() {
    return {
      retoListo: false,
      notaReto: "",
      exploraListo: false,
      practica: {},
      construye: {},
      enlacePR: "",
      reflexiones: {},
      rubrica: {}
    };
  }

  function comprobarDisponibilidad() {
    try {
      const clavePrueba = "__prueba_guia_frontend__";
      window.localStorage.setItem(clavePrueba, "ok");
      window.localStorage.removeItem(clavePrueba);
      return true;
    } catch (error) {
      return false;
    }
  }

  function cargarProgreso() {
    if (!almacenamientoDisponible) {
      return copiaEnMemoria;
    }

    try {
      const textoGuardado = window.localStorage.getItem(CLAVE_PROGRESO);
      if (!textoGuardado) {
        return crearEstadoInicial();
      }

      const datos = JSON.parse(textoGuardado);
      if (!datos || typeof datos !== "object" || typeof datos.modulos !== "object") {
        return crearEstadoInicial();
      }

      copiaEnMemoria = datos;
      return datos;
    } catch (error) {
      // Si el JSON guardado se dañó por alguna razón, volvemos a un estado limpio.
      return crearEstadoInicial();
    }
  }

  function guardarProgreso(progreso) {
    copiaEnMemoria = progreso;

    if (!almacenamientoDisponible) {
      return false;
    }

    try {
      const texto = JSON.stringify(progreso);
      window.localStorage.setItem(CLAVE_PROGRESO, texto);
      return true;
    } catch (error) {
      almacenamientoDisponible = false;
      return false;
    }
  }

  function obtenerDatosModulo(progreso, moduloId) {
    if (!progreso.modulos[moduloId]) {
      progreso.modulos[moduloId] = crearEstadoModuloVacio();
    }

    const base = crearEstadoModuloVacio();
    const actual = progreso.modulos[moduloId];

    // Mezclamos con la estructura base para evitar undefined si se agregan campos nuevos.
    progreso.modulos[moduloId] = {
      retoListo: Boolean(actual.retoListo),
      notaReto: typeof actual.notaReto === "string" ? actual.notaReto : "",
      exploraListo: Boolean(actual.exploraListo),
      practica: actual.practica && typeof actual.practica === "object" ? actual.practica : base.practica,
      construye: actual.construye && typeof actual.construye === "object" ? actual.construye : base.construye,
      enlacePR: typeof actual.enlacePR === "string" ? actual.enlacePR : "",
      reflexiones: actual.reflexiones && typeof actual.reflexiones === "object" ? actual.reflexiones : base.reflexiones,
      rubrica: actual.rubrica && typeof actual.rubrica === "object" ? actual.rubrica : base.rubrica
    };

    return progreso.modulos[moduloId];
  }

  function reiniciarProgreso() {
    copiaEnMemoria = crearEstadoInicial();

    if (almacenamientoDisponible) {
      try {
        window.localStorage.removeItem(CLAVE_PROGRESO);
      } catch (error) {
        // Aunque falle el borrado en disco, la copia en memoria ya quedó limpia.
      }
    }

    return copiaEnMemoria;
  }

  function estaDisponible() {
    return almacenamientoDisponible;
  }

  // Exponemos solo las funciones necesarias en window para usar sin módulos ES.
  window.ALMACENAMIENTO = {
    cargarProgreso: cargarProgreso,
    guardarProgreso: guardarProgreso,
    obtenerDatosModulo: obtenerDatosModulo,
    reiniciarProgreso: reiniciarProgreso,
    estaDisponible: estaDisponible
  };
})();
