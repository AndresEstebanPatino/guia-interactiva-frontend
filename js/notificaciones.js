/**
 * ============================================================================
 * CENTRO DE NOTIFICACIONES EN TIEMPO REAL 🔔 (js/notificaciones.js)
 * ============================================================================
 *
 * Conecta la campana de la cabecera con la tabla `public.notificaciones`:
 * - Las notificaciones las crean únicamente TRIGGERS de Supabase. Este archivo
 *   NUNCA hace `insert` en `notificaciones`: solo lee, marca `leida_en` y borra.
 * - Seguridad de navegación: `esEnlaceInternoSeguro` valida contra una lista
 *   blanca de páginas de la guía antes de navegar (bloquea ://, //, javascript:, data:).
 * - Agrupación inteligente (< 2 minutos + mismo enlace + tipos relacionados).
 * - Auto-lectura al abrir la página de destino (`debeMarcarseAlAbrir`).
 * - Realtime (`postgres_changes` INSERT filtrado por usuario) + respaldo cada 60 s.
 */

(function () {
  const PAGINAS_PERMITIDAS = [
    "index.html",
    "modulo.html",
    "proyectos.html",
    "proyecto.html",
    "mensajes.html",
    "competencias.html",
    "bitacora.html",
    "mentor.html"
  ];

  const ICONOS_TIPO = {
    cuenta_aprobada: "🔓",
    estudiante_pendiente: "👤",
    mensaje_nuevo: "💬",
    entrega_nueva: "📥",
    entrega_reenviada: "🔁",
    entrega_en_revision: "👀",
    entrega_cambios: "🔧",
    entrega_aprobada: "✅"
  };

  // Mayor número = título más importante cuando se agrupan 2 notificaciones en < 2 min.
  const PRIORIDAD_TIPO = {
    entrega_aprobada: 6,
    entrega_cambios: 5,
    cuenta_aprobada: 5,
    entrega_nueva: 4,
    entrega_reenviada: 4,
    estudiante_pendiente: 4,
    entrega_en_revision: 3,
    mensaje_nuevo: 1
  };

  const VENTANA_AGRUPACION_MS = 2 * 60 * 1000;
  const INTERVALO_RESPALDO_MS = 60000;

  let notificacionesLista = [];
  let panelAbierto = false;
  let uidActivo = null;
  let canalRealtime = null;
  let intervaloRespaldo = null;

  // ===========================================================================
  // 1. Funciones puras (probadas unitariamente)
  // ===========================================================================

  /**
   * Valida que un enlace de notificación sea una ruta relativa segura dentro
   * de la lista blanca de páginas de la guía (con ?parámetros o #ancla opcionales).
   */
  function esEnlaceInternoSeguro(enlace) {
    if (typeof enlace !== "string") {
      return false;
    }
    const limpio = enlace.trim();
    if (!limpio) {
      return false;
    }
    // Rechaza esquemas, rutas de protocolo relativo, backslashes o rutas absolutas.
    if (
      limpio.indexOf("://") !== -1 ||
      limpio.indexOf("//") !== -1 ||
      limpio.indexOf("\\") !== -1 ||
      limpio.charAt(0) === "/" ||
      /^\s*(javascript|data|vbscript):/i.test(limpio) ||
      /(javascript|data):/i.test(limpio) ||
      /[\r\n\t]/.test(limpio)
    ) {
      return false;
    }

    const sinHash = limpio.split("#")[0];
    const pagina = sinHash.split("?")[0];
    return PAGINAS_PERMITIDAS.indexOf(pagina) !== -1;
  }

  function iconoNotificacion(tipo) {
    return ICONOS_TIPO[tipo] || "🔔";
  }

  function contarNoLeidas(lista) {
    if (!Array.isArray(lista)) {
      return 0;
    }
    return lista.filter(function (n) {
      return n && !n.leida_en;
    }).length;
  }

  function textoContador(cantidad) {
    const n = typeof cantidad === "number" && cantidad > 0 ? Math.floor(cantidad) : 0;
    if (n === 0) {
      return "";
    }
    return n > 9 ? "9+" : String(n);
  }

  function sonTiposRelacionados(tipoA, tipoB) {
    if (tipoA === tipoB) {
      return true;
    }
    const grupoEntregaChat = [
      "mensaje_nuevo",
      "entrega_nueva",
      "entrega_reenviada",
      "entrega_en_revision",
      "entrega_cambios",
      "entrega_aprobada"
    ];
    return grupoEntregaChat.indexOf(tipoA) !== -1 && grupoEntregaChat.indexOf(tipoB) !== -1;
  }

  /**
   * Agrupa notificaciones con el mismo enlace y tipos relacionados creadas con
   * menos de 2 minutos de diferencia, conservando el título más importante.
   */
  function agruparNotificaciones(lista) {
    if (!Array.isArray(lista) || lista.length === 0) {
      return [];
    }

    const ordenadas = lista
      .filter(Boolean)
      .slice()
      .sort(function (a, b) {
        return Date.parse(b.creado_en || 0) - Date.parse(a.creado_en || 0);
      });

    const grupos = [];

    ordenadas.forEach(function (item) {
      const msItem = Date.parse(item.creado_en || 0);
      const enlaceItem = typeof item.enlace === "string" ? item.enlace.trim() : "";

      const grupoExistente = enlaceItem
        ? grupos.find(function (g) {
            if (g.enlace !== enlaceItem) {
              return false;
            }
            if (!sonTiposRelacionados(g.tipo, item.tipo)) {
              return false;
            }
            return Math.abs(g._msRef - msItem) < VENTANA_AGRUPACION_MS;
          })
        : null;

      if (!grupoExistente) {
        grupos.push({
          id: item.id,
          idsAgrupados: [item.id],
          tipo: item.tipo,
          titulo: item.titulo,
          mensaje: item.mensaje || "",
          enlace: enlaceItem,
          modulo_id: item.modulo_id || null,
          estudiante_id: item.estudiante_id || null,
          creado_en: item.creado_en,
          leida_en: item.leida_en || null,
          _msRef: Number.isNaN(msItem) ? 0 : msItem
        });
        return;
      }

      grupoExistente.idsAgrupados.push(item.id);
      if (!item.leida_en) {
        grupoExistente.leida_en = null;
      }

      const prioActual = PRIORIDAD_TIPO[grupoExistente.tipo] || 0;
      const prioNuevo = PRIORIDAD_TIPO[item.tipo] || 0;
      if (prioNuevo > prioActual) {
        grupoExistente.tipo = item.tipo;
        grupoExistente.titulo = item.titulo;
        if (item.mensaje) {
          grupoExistente.mensaje = item.mensaje;
        }
      }
    });

    return grupos.map(function (g) {
      return {
        id: g.id,
        idsAgrupados: g.idsAgrupados,
        tipo: g.tipo,
        titulo: g.titulo,
        mensaje: g.mensaje,
        enlace: g.enlace,
        modulo_id: g.modulo_id,
        estudiante_id: g.estudiante_id,
        creado_en: g.creado_en,
        leida_en: g.leida_en
      };
    });
  }

  /**
   * Comprueba si una notificación apunta exactamente a la página abierta
   * actualmente (ej. `proyecto.html?id=m2`) para marcarla leída al entrar.
   */
  function debeMarcarseAlAbrir(enlace, urlActual) {
    if (!esEnlaceInternoSeguro(enlace)) {
      return false;
    }
    const urlStr = typeof urlActual === "string" && urlActual ? urlActual : window.location && window.location.href;
    if (!urlStr) {
      return false;
    }

    let actual;
    try {
      actual = new URL(urlStr, "https://guia.local/");
    } catch (error) {
      return false;
    }

    const limpio = enlace.trim().split("#")[0];
    const partes = limpio.split("?");
    const paginaEnlace = partes[0];
    const queryEnlace = partes[1] || "";

    const segmentoActual = (actual.pathname || "").split("/").pop() || "index.html";
    if (segmentoActual !== paginaEnlace) {
      return false;
    }

    const paramsEnlace = new URLSearchParams(queryEnlace);
    let coincide = true;
    paramsEnlace.forEach(function (valor, clave) {
      if (actual.searchParams.get(clave) !== valor) {
        coincide = false;
      }
    });
    return coincide;
  }

  function navegarSeguro(enlace) {
    if (!esEnlaceInternoSeguro(enlace)) {
      console.warn("[Notificaciones] Se bloqueó un enlace no permitido:", enlace);
      return false;
    }
    try {
      window.location.href = enlace.trim();
      return true;
    } catch (error) {
      return false;
    }
  }

  // ===========================================================================
  // 2. Operaciones con Supabase (solo SELECT, UPDATE leida_en y DELETE)
  // ===========================================================================

  async function cargarNotificaciones() {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente || !uidActivo) {
      return;
    }

    const res = await cliente
      .from("notificaciones")
      .select("id, usuario_id, tipo, titulo, mensaje, enlace, modulo_id, estudiante_id, creado_en, leida_en")
      .eq("usuario_id", uidActivo)
      .order("creado_en", { ascending: false })
      .limit(30);

    if (res.error) {
      console.warn("[Notificaciones] Error cargando bandeja:", res.error);
      return;
    }

    notificacionesLista = Array.isArray(res.data) ? res.data : [];
    await marcarCoincidentesConPaginaActual();
    pintarCampana();
  }

  async function marcarIdsComoLeidos(ids) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente || !uidActivo || !Array.isArray(ids) || ids.length === 0) {
      return;
    }
    const ahora = new Date().toISOString();
    // Solo actualizamos la columna `leida_en` (la única permitida por GRANT UPDATE).
    const res = await cliente
      .from("notificaciones")
      .update({ leida_en: ahora })
      .eq("usuario_id", uidActivo)
      .in("id", ids);

    if (res.error) {
      console.warn("[Notificaciones] Error marcando como leída:", res.error);
      return;
    }

    notificacionesLista.forEach(function (n) {
      if (ids.indexOf(n.id) !== -1 && !n.leida_en) {
        n.leida_en = ahora;
      }
    });
    pintarCampana();
  }

  async function marcarTodasComoLeidas() {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente || !uidActivo) {
      return;
    }
    const ahora = new Date().toISOString();
    const res = await cliente
      .from("notificaciones")
      .update({ leida_en: ahora })
      .eq("usuario_id", uidActivo)
      .is("leida_en", null);

    if (res.error) {
      console.warn("[Notificaciones] Error al marcar todas como leídas:", res.error);
      if (window.TOASTS) {
        window.TOASTS.mostrar({ tipo: "error", mensaje: "No pudimos marcar las notificaciones como leídas." });
      }
      return;
    }

    notificacionesLista.forEach(function (n) {
      if (!n.leida_en) {
        n.leida_en = ahora;
      }
    });
    pintarCampana();
  }

  async function borrarLeidas() {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente || !uidActivo) {
      return;
    }
    const res = await cliente
      .from("notificaciones")
      .delete()
      .eq("usuario_id", uidActivo)
      .not("leida_en", "is", null);

    if (res.error) {
      console.warn("[Notificaciones] Error borrando notificaciones leídas:", res.error);
      if (window.TOASTS) {
        window.TOASTS.mostrar({ tipo: "error", mensaje: "No pudimos borrar las notificaciones leídas." });
      }
      return;
    }

    notificacionesLista = notificacionesLista.filter(function (n) {
      return !n.leida_en;
    });
    pintarCampana();
  }

  async function marcarCoincidentesConPaginaActual() {
    const urlActual = window.location ? window.location.href : "";
    const ids = notificacionesLista
      .filter(function (n) {
        return n && !n.leida_en && debeMarcarseAlAbrir(n.enlace, urlActual);
      })
      .map(function (n) {
        return n.id;
      });
    if (ids.length > 0) {
      await marcarIdsComoLeidos(ids);
    }
  }

  // ===========================================================================
  // 3. Realtime + sondeo de respaldo cada 60 s
  // ===========================================================================

  function detenerRespaldo() {
    if (intervaloRespaldo) {
      window.clearInterval(intervaloRespaldo);
      intervaloRespaldo = null;
    }
  }

  function iniciarRespaldo() {
    if (intervaloRespaldo) {
      return;
    }
    intervaloRespaldo = window.setInterval(function () {
      if (uidActivo && !document.hidden) {
        cargarNotificaciones();
      }
    }, INTERVALO_RESPALDO_MS);
  }

  function desmontarRealtime() {
    detenerRespaldo();
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (canalRealtime && cliente && typeof cliente.removeChannel === "function") {
      try {
        cliente.removeChannel(canalRealtime);
      } catch (error) {
        // Ignoramos errores al limpiar el canal.
      }
    }
    canalRealtime = null;
  }

  function tipoToastParaNotificacion(tipo) {
    if (tipo === "entrega_aprobada" || tipo === "cuenta_aprobada") return "exito";
    if (tipo === "entrega_cambios") return "aviso";
    return "info";
  }

  function suscribirRealtime(uid) {
    desmontarRealtime();
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente || typeof cliente.channel !== "function" || !uid) {
      return;
    }

    try {
      canalRealtime = cliente
        .channel("notificaciones-" + uid)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notificaciones",
            filter: "usuario_id=eq." + uid
          },
          function (payload) {
            const nueva = payload && payload.new ? payload.new : null;
            if (!nueva || nueva.usuario_id !== uidActivo) {
              return;
            }
            const yaEsta = notificacionesLista.some(function (n) {
              return n.id === nueva.id;
            });
            if (!yaEsta) {
              notificacionesLista = [nueva].concat(notificacionesLista).slice(0, 30);
              pintarCampana();
              if (window.TOASTS && nueva.titulo) {
                window.TOASTS.mostrar({
                  tipo: tipoToastParaNotificacion(nueva.tipo),
                  mensaje: nueva.titulo
                });
              }
            }
          }
        )
        .subscribe(function (status) {
          if (status === "SUBSCRIBED") {
            detenerRespaldo();
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            iniciarRespaldo();
          }
        });
    } catch (error) {
      iniciarRespaldo();
    }
  }

  // ===========================================================================
  // 4. Interfaz de la campana y panel desplegable (100 % DOM seguro)
  // ===========================================================================

  function cerrarPanel() {
    if (!panelAbierto) {
      return;
    }
    panelAbierto = false;
    pintarCampana();
  }

  function pintarCampana() {
    const host = document.getElementById("contenedor-notificaciones");
    if (!host) {
      return;
    }

    host.textContent = "";
    if (!uidActivo) {
      return;
    }

    const noLeidas = contarNoLeidas(notificacionesLista);
    const badgeTexto = textoContador(noLeidas);

    const wrap = document.createElement("div");
    wrap.className = "notificaciones-wrap";

    const boton = document.createElement("button");
    boton.id = "boton-campana-notificaciones";
    boton.setAttribute("type", "button");
    boton.className = "boton-campana";
    boton.setAttribute("aria-label", "Notificaciones: " + noLeidas + " sin leer");
    boton.setAttribute("aria-expanded", panelAbierto ? "true" : "false");
    boton.setAttribute("aria-controls", "panel-notificaciones");

    const iconoCampana = document.createElement("span");
    iconoCampana.setAttribute("aria-hidden", "true");
    const nsSvg = "http://www.w3.org/2000/svg";
    const svgCampana =
      typeof document.createElementNS === "function"
        ? document.createElementNS(nsSvg, "svg")
        : document.createElement("svg");
    svgCampana.setAttribute("class", "icono");
    svgCampana.setAttribute("width", "20");
    svgCampana.setAttribute("height", "20");
    svgCampana.setAttribute("aria-hidden", "true");
    const useCampana =
      typeof document.createElementNS === "function"
        ? document.createElementNS(nsSvg, "use")
        : document.createElement("use");
    useCampana.setAttribute("href", "img/iconos.svg#campana");
    svgCampana.appendChild(useCampana);
    iconoCampana.appendChild(svgCampana);
    boton.appendChild(iconoCampana);

    if (badgeTexto) {
      const badge = document.createElement("span");
      badge.className = "campana-contador";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = badgeTexto;
      boton.appendChild(badge);
    }

    boton.addEventListener("click", function (ev) {
      if (ev && typeof ev.stopPropagation === "function") {
        ev.stopPropagation();
      }
      panelAbierto = !panelAbierto;
      pintarCampana();
    });

    wrap.appendChild(boton);

    if (panelAbierto) {
      const panel = document.createElement("section");
      panel.id = "panel-notificaciones";
      panel.className = "panel-notificaciones";
      panel.setAttribute("aria-label", "Centro de notificaciones");

      const cab = document.createElement("div");
      cab.className = "panel-notificaciones-cabecera";

      const titulo = document.createElement("h2");
      titulo.className = "panel-notificaciones-titulo";
      titulo.textContent = "Notificaciones";
      cab.appendChild(titulo);

      const btnCerrar = document.createElement("button");
      btnCerrar.setAttribute("type", "button");
      btnCerrar.className = "boton-cerrar-drawer";
      btnCerrar.setAttribute("aria-label", "Cerrar notificaciones");
      const svgX =
        typeof document.createElementNS === "function"
          ? document.createElementNS(nsSvg, "svg")
          : document.createElement("svg");
      svgX.setAttribute("class", "icono");
      svgX.setAttribute("width", "20");
      svgX.setAttribute("height", "20");
      svgX.setAttribute("aria-hidden", "true");
      const useX =
        typeof document.createElementNS === "function"
          ? document.createElementNS(nsSvg, "use")
          : document.createElement("use");
      useX.setAttribute("href", "img/iconos.svg#x");
      svgX.appendChild(useX);
      btnCerrar.appendChild(svgX);
      btnCerrar.addEventListener("click", cerrarPanel);
      cab.appendChild(btnCerrar);

      panel.appendChild(cab);

      const barraAcciones = document.createElement("div");
      barraAcciones.className = "panel-notificaciones-acciones";

      const btnMarcarTodas = document.createElement("button");
      btnMarcarTodas.setAttribute("type", "button");
      btnMarcarTodas.className = "boton boton-sutil boton-notif-mini";
      btnMarcarTodas.textContent = "Marcar todas como leídas";
      btnMarcarTodas.disabled = noLeidas === 0;
      btnMarcarTodas.addEventListener("click", function () {
        marcarTodasComoLeidas();
      });

      const hayLeidas = notificacionesLista.some(function (n) {
        return Boolean(n && n.leida_en);
      });
      const btnBorrarLeidas = document.createElement("button");
      btnBorrarLeidas.setAttribute("type", "button");
      btnBorrarLeidas.className = "boton boton-sutil boton-notif-mini";
      btnBorrarLeidas.textContent = "Borrar las leídas";
      btnBorrarLeidas.disabled = !hayLeidas;
      btnBorrarLeidas.addEventListener("click", function () {
        borrarLeidas();
      });

      barraAcciones.appendChild(btnMarcarTodas);
      barraAcciones.appendChild(btnBorrarLeidas);
      panel.appendChild(barraAcciones);

      const agrupadas = agruparNotificaciones(notificacionesLista);

      if (agrupadas.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "panel-notificaciones-vacio";
        vacio.textContent = "Todo al día ✨";
        panel.appendChild(vacio);
      } else {
        const ul = document.createElement("ul");
        ul.className = "lista-notificaciones";

        agrupadas.forEach(function (n) {
          const li = document.createElement("li");
          li.className = "item-notificacion" + (!n.leida_en ? " item-notificacion-no-leida" : "");

          const btnItem = document.createElement("button");
          btnItem.setAttribute("type", "button");
          btnItem.className = "boton-item-notificacion";

          const ic = document.createElement("span");
          ic.className = "notif-icono";
          ic.setAttribute("aria-hidden", "true");
          ic.textContent = iconoNotificacion(n.tipo);

          const cuerpo = document.createElement("span");
          cuerpo.className = "notif-cuerpo";

          const tit = document.createElement("strong");
          tit.className = "notif-titulo";
          tit.textContent = n.titulo || "Notificación";
          cuerpo.appendChild(tit);

          if (n.mensaje) {
            const msg = document.createElement("span");
            msg.className = "notif-mensaje";
            msg.textContent = n.mensaje;
            cuerpo.appendChild(msg);
          }

          const tiempo = document.createElement("span");
          tiempo.className = "notif-tiempo";
          tiempo.textContent =
            window.PROYECTOS && typeof window.PROYECTOS.formatearHaceCuanto === "function"
              ? window.PROYECTOS.formatearHaceCuanto(n.creado_en)
              : "";
          cuerpo.appendChild(tiempo);

          btnItem.appendChild(ic);
          btnItem.appendChild(cuerpo);

          if (!n.leida_en) {
            const punto = document.createElement("span");
            punto.className = "notif-punto-no-leida";
            punto.setAttribute("aria-label", "Sin leer");
            btnItem.appendChild(punto);
          }

          btnItem.addEventListener("click", async function () {
            await marcarIdsComoLeidos(n.idsAgrupados || [n.id]);
            cerrarPanel();
            if (n.enlace) {
              navegarSeguro(n.enlace);
            }
          });

          li.appendChild(btnItem);
          ul.appendChild(li);
        });

        panel.appendChild(ul);
      }

      wrap.appendChild(panel);
    }

    host.appendChild(wrap);
  }

  // ===========================================================================
  // 5. Arranque y sincronización con sesión
  // ===========================================================================

  function sincronizarConSesion(estado) {
    const nuevoUid =
      estado && estado.sesion && estado.sesion.user ? estado.sesion.user.id : null;

    if (!nuevoUid) {
      uidActivo = null;
      notificacionesLista = [];
      panelAbierto = false;
      desmontarRealtime();
      pintarCampana();
      return;
    }

    if (nuevoUid !== uidActivo) {
      uidActivo = nuevoUid;
      pintarCampana();
      cargarNotificaciones();
      suscribirRealtime(nuevoUid);
    }
  }

  function iniciar() {
    if (window.SESION && typeof window.SESION.obtenerEstado === "function") {
      sincronizarConSesion(window.SESION.obtenerEstado());
    }
    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function (estado) {
        sincronizarConSesion(estado);
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && panelAbierto) {
        cerrarPanel();
      }
    });

    document.addEventListener("click", function (ev) {
      if (!panelAbierto) {
        return;
      }
      const host = document.getElementById("contenedor-notificaciones");
      if (host && ev && ev.target && typeof host.contains === "function" && !host.contains(ev.target)) {
        cerrarPanel();
      }
    });
  }

  window.NOTIFICACIONES = {
    PAGINAS_PERMITIDAS: PAGINAS_PERMITIDAS,
    esEnlaceInternoSeguro: esEnlaceInternoSeguro,
    navegarSeguro: navegarSeguro,
    iconoNotificacion: iconoNotificacion,
    contarNoLeidas: contarNoLeidas,
    textoContador: textoContador,
    agruparNotificaciones: agruparNotificaciones,
    debeMarcarseAlAbrir: debeMarcarseAlAbrir,
    cargarNotificaciones: cargarNotificaciones,
    marcarTodasComoLeidas: marcarTodasComoLeidas,
    borrarLeidas: borrarLeidas,
    obtenerLista: function () {
      return notificacionesLista.slice();
    }
  };

  iniciar();
})();
