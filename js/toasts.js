/**
 * ============================================================================
 * MENSAJES BREVES ACCESIBLES / TOASTS (js/toasts.js)
 * ============================================================================
 *
 * Muestra confirmaciones temporales en la esquina inferior derecha (abajo a
 * todo el ancho en celular):
 * - Máximo 3 simultáneos (un 4.º desplaza al más antiguo).
 * - Se cierran automáticamente tras `duracion` ms (por defecto 4000) o con su botón.
 * - Se pausan cuando el usuario pasa el mouse o enfoca el toast con el teclado.
 * - Un único contenedor con `aria-live="polite"`; los errores usan `role="alert"`
 *   y `aria-live="assertive"`.
 * - Todo el texto se inserta con `textContent` (protección XSS).
 */

(function () {
  const MAX_TOASTS = 3;
  const DURACION_DEFECTO = 4000;

  const ICONOS = {
    info: "info",
    exito: "check-circle",
    aviso: "alerta",
    error: "alerta",
    bloqueo: "candado"
  };

  function crearIconoSvg(idIcono, tamano) {
    const t = String(tamano || 20);
    const ns = "http://www.w3.org/2000/svg";
    const svg =
      typeof document.createElementNS === "function"
        ? document.createElementNS(ns, "svg")
        : document.createElement("svg");
    svg.setAttribute("class", "icono" + (tamano === 16 ? " icono-sm" : ""));
    svg.setAttribute("width", t);
    svg.setAttribute("height", t);
    svg.setAttribute("aria-hidden", "true");
    const use =
      typeof document.createElementNS === "function"
        ? document.createElementNS(ns, "use")
        : document.createElement("use");
    use.setAttribute("href", "img/iconos.svg#" + idIcono);
    svg.appendChild(use);
    return svg;
  }

  let activos = [];

  function asegurarContenedor() {
    let contenedor = document.getElementById("contenedor-toasts");
    if (contenedor) {
      return contenedor;
    }
    contenedor = document.createElement("div");
    contenedor.id = "contenedor-toasts";
    contenedor.className = "contenedor-toasts";
    contenedor.setAttribute("aria-live", "polite");
    contenedor.setAttribute("aria-atomic", "false");
    if (document.body) {
      document.body.appendChild(contenedor);
    }
    return contenedor;
  }

  function mostrar(opciones) {
    const opts = opciones && typeof opciones === "object" ? opciones : {};
    const mensaje = typeof opts.mensaje === "string" ? opts.mensaje.trim() : "";
    if (!mensaje) {
      return null;
    }

    const tipo = Object.prototype.hasOwnProperty.call(ICONOS, opts.tipo) ? opts.tipo : "info";
    const duracion =
      typeof opts.duracion === "number" && opts.duracion > 0 ? opts.duracion : DURACION_DEFECTO;

    const contenedor = asegurarContenedor();

    // Si ya hay 3 toasts visibles, cerramos el más antiguo primero.
    while (activos.length >= MAX_TOASTS) {
      activos[0].cerrar();
    }

    const nodo = document.createElement("div");
    nodo.className = "toast-item toast-" + tipo;
    nodo.setAttribute("data-toast-tipo", tipo);
    if (tipo === "error") {
      nodo.setAttribute("role", "alert");
      nodo.setAttribute("aria-live", "assertive");
    } else {
      nodo.setAttribute("role", "status");
    }

    const iconoEl = document.createElement("span");
    iconoEl.className = "toast-icono";
    iconoEl.setAttribute("aria-hidden", "true");
    iconoEl.appendChild(crearIconoSvg(ICONOS[tipo], 20));

    const textoEl = document.createElement("span");
    textoEl.className = "toast-mensaje";
    textoEl.textContent = mensaje;

    const btnCerrar = document.createElement("button");
    btnCerrar.setAttribute("type", "button");
    btnCerrar.className = "toast-cerrar";
    btnCerrar.setAttribute("aria-label", "Cerrar notificación breve");
    btnCerrar.appendChild(crearIconoSvg("x", 16));

    nodo.appendChild(iconoEl);
    nodo.appendChild(textoEl);
    nodo.appendChild(btnCerrar);

    const registro = {
      nodo: nodo,
      timerId: null,
      restanteMs: duracion,
      inicioMs: Date.now(),
      cerrado: false,
      cerrar: function () {
        if (registro.cerrado) {
          return;
        }
        registro.cerrado = true;
        if (registro.timerId) {
          window.clearTimeout(registro.timerId);
          registro.timerId = null;
        }
        activos = activos.filter(function (item) {
          return item !== registro;
        });
        if (nodo.parentNode) {
          nodo.parentNode.removeChild(nodo);
        }
      }
    };

    function iniciarTemporizador() {
      if (registro.cerrado || registro.restanteMs <= 0) {
        return;
      }
      registro.inicioMs = Date.now();
      registro.timerId = window.setTimeout(function () {
        registro.cerrar();
      }, registro.restanteMs);
    }

    function pausarTemporizador() {
      if (registro.cerrado || !registro.timerId) {
        return;
      }
      window.clearTimeout(registro.timerId);
      registro.timerId = null;
      const transcurrido = Date.now() - registro.inicioMs;
      registro.restanteMs = Math.max(400, registro.restanteMs - transcurrido);
    }

    btnCerrar.addEventListener("click", function () {
      registro.cerrar();
    });
    nodo.addEventListener("mouseenter", pausarTemporizador);
    nodo.addEventListener("mouseleave", iniciarTemporizador);
    nodo.addEventListener("focusin", pausarTemporizador);
    nodo.addEventListener("focusout", iniciarTemporizador);

    activos.push(registro);
    contenedor.appendChild(nodo);
    iniciarTemporizador();

    return nodo;
  }

  function limpiarTodos() {
    activos.slice().forEach(function (item) {
      item.cerrar();
    });
  }

  window.TOASTS = {
    MAX_TOASTS: MAX_TOASTS,
    DURACION_DEFECTO: DURACION_DEFECTO,
    mostrar: mostrar,
    limpiarTodos: limpiarTodos
  };
})();
