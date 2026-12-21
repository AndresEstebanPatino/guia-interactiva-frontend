/**
 * ============================================================================
 * COMPONENTE ÚNICO DE AVISOS EN LA PÁGINA (js/alertas.js)
 * ============================================================================
 *
 * Crea avisos accesibles y coherentes en toda la guía:
 * - 5 tipos con icono + color + texto (nunca solo color):
 *   info (ℹ️), exito (✅), aviso (⚠️), error (❌) y bloqueo (🔒).
 * - Accesibilidad:
 *   · tipo "error" → role="alert"
 *   · los demás tipos → role="status"
 * - Seguridad XSS:
 *   · Todo el texto se inserta exclusivamente con `textContent` (nunca `innerHTML`).
 * - Cierre persistente opcional:
 *   · Si `cerrable: true` y hay `clave`, guarda `"alerta-cerrada:<clave>"` en
 *     `localStorage` (dentro de try/catch) para no volver a mostrarla.
 *   · Los avisos de tipo "bloqueo" y "error" nunca se pueden cerrar.
 */

(function () {
  const PREFIJO_CLAVE = "alerta-cerrada:";

  const TIPOS = {
    info: { iconoId: "info", etiqueta: "Información", rol: "status", cerrablePermitido: true },
    exito: { iconoId: "check-circle", etiqueta: "Listo", rol: "status", cerrablePermitido: true },
    aviso: { iconoId: "alerta", etiqueta: "Aviso", rol: "status", cerrablePermitido: true },
    error: { iconoId: "alerta", etiqueta: "Error", rol: "alert", cerrablePermitido: false },
    bloqueo: { iconoId: "candado", etiqueta: "Bloqueado", rol: "status", cerrablePermitido: false }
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

  const NIVELES_TITULO = { h2: "h2", h3: "h3", h4: "h4", p: "p" };

  function estaCerrada(clave) {
    if (!clave || typeof clave !== "string") {
      return false;
    }
    try {
      return window.localStorage && window.localStorage.getItem(PREFIJO_CLAVE + clave) === "1";
    } catch (error) {
      return false;
    }
  }

  function marcarCerrada(clave) {
    if (!clave || typeof clave !== "string") {
      return;
    }
    try {
      if (window.localStorage) {
        window.localStorage.setItem(PREFIJO_CLAVE + clave, "1");
      }
    } catch (error) {
      // Si localStorage no está disponible, la alerta igual se oculta en esta visita.
    }
  }

  /**
   * Devuelve un elemento DOM listo para insertar en la página, o `null` si es
   * una alerta cerrable cuya `clave` ya fue cerrada por el usuario.
   */
  function crear(opciones) {
    const opts = opciones && typeof opciones === "object" ? opciones : {};
    const tipoSeguro = Object.prototype.hasOwnProperty.call(TIPOS, opts.tipo) ? opts.tipo : "info";
    const cfg = TIPOS[tipoSeguro];

    // Regla de seguridad y UX: los avisos de bloqueo y error nunca se pueden cerrar.
    const puedeCerrar = Boolean(opts.cerrable) && cfg.cerrablePermitido;
    const clave = typeof opts.clave === "string" && opts.clave.trim() ? opts.clave.trim() : null;

    if (puedeCerrar && clave && estaCerrada(clave)) {
      return null;
    }

    const contenedor = document.createElement("div");
    contenedor.className =
      "alerta alerta-" + tipoSeguro + (opts.compacta ? " alerta-compacta" : "");
    contenedor.setAttribute("role", cfg.rol);
    contenedor.setAttribute("data-alerta-tipo", tipoSeguro);
    if (clave) {
      contenedor.setAttribute("data-alerta-clave", clave);
    }
    if (typeof opts.id === "string" && opts.id.trim()) {
      contenedor.id = opts.id.trim();
    }

    // Icono SVG del sprite (oculto a lectores de pantalla porque el texto ya comunica el tipo)
    const iconoEl = document.createElement("span");
    iconoEl.className = "alerta-icono";
    iconoEl.setAttribute("aria-hidden", "true");
    iconoEl.appendChild(crearIconoSvg(cfg.iconoId, 20));
    contenedor.appendChild(iconoEl);

    const cuerpo = document.createElement("div");
    cuerpo.className = "alerta-cuerpo";

    if (typeof opts.titulo === "string" && opts.titulo.trim()) {
      const etiquetaTitulo = NIVELES_TITULO[opts.nivelTitulo] || "p";
      const tituloEl = document.createElement(etiquetaTitulo);
      tituloEl.className = "alerta-titulo";
      tituloEl.textContent = opts.titulo;
      cuerpo.appendChild(tituloEl);
    }

    if (typeof opts.mensaje === "string" && opts.mensaje.trim()) {
      const msgEl = document.createElement("p");
      msgEl.className = "alerta-mensaje";
      msgEl.textContent = opts.mensaje;
      cuerpo.appendChild(msgEl);
    }

    // Contenido extra opcional (por ejemplo una barra de progreso o enlaces a campos con error)
    if (opts.contenidoExtra) {
      cuerpo.appendChild(opts.contenidoExtra);
    }

    if (opts.accion && typeof opts.accion === "object" && typeof opts.accion.texto === "string" && opts.accion.texto.trim()) {
      const accionesWrap = document.createElement("div");
      accionesWrap.className = "alerta-acciones";

      if (typeof opts.accion.href === "string" && opts.accion.href.trim()) {
        const enlace = document.createElement("a");
        enlace.className = "boton boton-secundario alerta-accion";
        enlace.setAttribute("href", opts.accion.href.trim());
        if (opts.accion.externo) {
          enlace.setAttribute("target", "_blank");
          enlace.setAttribute("rel", "noopener noreferrer");
        }
        enlace.textContent = opts.accion.texto;
        accionesWrap.appendChild(enlace);
      } else if (typeof opts.accion.alHacerClic === "function") {
        const boton = document.createElement("button");
        boton.setAttribute("type", "button");
        boton.className = "boton boton-secundario alerta-accion";
        boton.textContent = opts.accion.texto;
        boton.addEventListener("click", opts.accion.alHacerClic);
        accionesWrap.appendChild(boton);
      }

      if (accionesWrap.children.length > 0) {
        cuerpo.appendChild(accionesWrap);
      }
    }

    contenedor.appendChild(cuerpo);

    if (puedeCerrar) {
      const btnCerrar = document.createElement("button");
      btnCerrar.setAttribute("type", "button");
      btnCerrar.className = "alerta-boton-cerrar";
      btnCerrar.setAttribute("aria-label", "Cerrar aviso");
      btnCerrar.appendChild(crearIconoSvg("x", 16));
      btnCerrar.addEventListener("click", function () {
        if (clave) {
          marcarCerrada(clave);
        }
        if (contenedor.parentNode) {
          contenedor.parentNode.removeChild(contenedor);
        }
        if (typeof opts.alCerrar === "function") {
          opts.alCerrar();
        }
      });
      contenedor.appendChild(btnCerrar);
    }

    return contenedor;
  }

  window.ALERTAS = {
    TIPOS: TIPOS,
    PREFIJO_CLAVE: PREFIJO_CLAVE,
    crear: crear,
    estaCerrada: estaCerrada,
    marcarCerrada: marcarCerrada
  };
})();
