/**
 * ============================================================================
 * VISTA DE MENSAJES DEL ESTUDIANTE (mensajes.html — js/vista-mensajes.js)
 * ============================================================================
 *
 * Dos zonas en escritorio (una columna en móvil con botón "← Volver"):
 * - Lista de conversaciones: "Tu mentor" / "Tus mentores" (hilo directo,
 *   siempre fijado arriba) y debajo los hilos de proyecto que tengan mensajes.
 * - Conversación abierta (por defecto el hilo directo), reutilizando
 *   `CHAT_ENTREGA.montarChat({ estudianteId, hilo })`.
 *
 * Usa los perfiles reales de mentores (migración 006) para mostrar avatar y
 * nombre real del mentor (o "Tus mentores" con avatares apilados si hay varios)
 * junto con `window.TEXTO_TIEMPO_RESPUESTA`.
 */

(function () {
  const contenedor = document.getElementById("contenido-principal");
  const RUTA = window.RUTA;
  const CHAT = window.CHAT_ENTREGA;
  const APP = window.APP;
  const ACCESO = window.ACCESO;

  let hiloActivo = "directo";
  let vistaMovilEnChat = false;
  let conversaciones = [];
  let mentoresLista = [];
  let perfilesMapa = {};
  let instanciaChat = null;
  let yaCargoConUid = null;

  function desmontarChat() {
    if (instanciaChat && typeof instanciaChat.desmontar === "function") {
      instanciaChat.desmontar();
    }
    instanciaChat = null;
  }

  function obtenerNombreMentor(perfil) {
    if (!perfil) return "Tu mentor";
    if (typeof perfil.nombre === "string" && perfil.nombre.trim()) {
      return perfil.nombre.trim();
    }
    if (window.SESION && typeof window.SESION.obtenerAliasPerfil === "function") {
      return window.SESION.obtenerAliasPerfil(perfil);
    }
    return perfil.usuario_github || "Tu mentor";
  }

  function construirAvatarSimple(perfil, tam) {
    const t = tam || 36;
    const nombre = obtenerNombreMentor(perfil);
    const inicial = (nombre.replace(/^@/, "").trim().charAt(0) || "M").toUpperCase();
    const tieneUrl = perfil && typeof perfil.avatar_url === "string" && /^https?:\/\/.+/i.test(perfil.avatar_url);
    if (!tieneUrl) {
      return `<span class="sesion-avatar-inicial chat-avatar-cabecera" style="width:${t}px;height:${t}px;" aria-hidden="true">${APP.escaparHtml(inicial)}</span>`;
    }
    return `<img class="sesion-avatar chat-avatar-cabecera" src="${APP.escaparHtml(perfil.avatar_url)}" alt="Avatar de ${APP.escaparHtml(nombre)}" width="${t}" height="${t}" referrerpolicy="no-referrer">`;
  }

  function construirCabeceraDirectoMentoresHtml() {
    const tiempoTexto = window.TEXTO_TIEMPO_RESPUESTA || "Tu mentor responde normalmente en menos de 24 horas";
    let avataresHtml = "";
    let titulo = "Tu mentor";

    if (mentoresLista.length === 1) {
      titulo = obtenerNombreMentor(mentoresLista[0]);
      avataresHtml = construirAvatarSimple(mentoresLista[0], 40);
    } else if (mentoresLista.length > 1) {
      titulo = "Tus mentores";
      avataresHtml =
        '<div class="avatares-apilados" aria-hidden="true">' +
        mentoresLista
          .slice(0, 4)
          .map(function (m) {
            return construirAvatarSimple(m, 34);
          })
          .join("") +
        "</div>";
    } else {
      avataresHtml =
        '<span class="sesion-avatar-inicial chat-avatar-cabecera" style="width:40px;height:40px;" aria-hidden="true">M</span>';
    }

    return `
      <div class="mensajes-cabecera-hilo">
        <button type="button" class="boton-fantasma solo-movil-chat" id="btn-volver-lista-mensajes">
          <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#flecha-izquierda"></use></svg>
          <span>Conversaciones</span>
        </button>
        <div class="mensajes-cabecera-identidad">
          ${avataresHtml}
          <div>
            <h2 class="mensajes-hilo-titulo">${APP.escaparHtml(titulo)}</h2>
            <p class="mensajes-expectativa">${APP.escaparHtml(tiempoTexto)}</p>
          </div>
        </div>
      </div>
    `;
  }

  function obtenerTituloHiloProyecto(moduloId) {
    const mod = (RUTA && RUTA.modulos ? RUTA.modulos : []).find(function (m) {
      return m.id === moduloId;
    });
    if (mod && mod.construye && mod.construye.titulo) {
      return "Proyecto " + moduloId + " · " + mod.construye.titulo;
    }
    return "Proyecto " + moduloId;
  }

  function construirCabeceraProyectoHtml(moduloId) {
    const titulo = obtenerTituloHiloProyecto(moduloId);
    const urlProy = "proyecto.html?id=" + encodeURIComponent(moduloId);
    return `
      <div class="mensajes-cabecera-hilo">
        <button type="button" class="boton-fantasma solo-movil-chat" id="btn-volver-lista-mensajes">
          <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#flecha-izquierda"></use></svg>
          <span>Conversaciones</span>
        </button>
        <div class="mensajes-cabecera-identidad">
          <span class="estado-vacio-icono" style="width:40px;height:40px;" aria-hidden="true">
            <svg class="icono" width="20" height="20" aria-hidden="true"><use href="img/iconos.svg#martillo"></use></svg>
          </span>
          <div>
            <h2 class="mensajes-hilo-titulo">${APP.escaparHtml(titulo)}</h2>
            <p class="mensajes-expectativa">Conversación del proyecto</p>
          </div>
        </div>
        <a class="boton boton-secundario boton-sm" href="${APP.escaparHtml(urlProy)}">
          <span>Ver proyecto</span>
          <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#external-link"></use></svg>
        </a>
      </div>
    `;
  }

  function formatearHace(iso) {
    if (!iso) return "";
    if (window.MENTOR_DATOS && typeof window.MENTOR_DATOS.formatearHaceCuanto === "function") {
      return window.MENTOR_DATOS.formatearHaceCuanto(iso);
    }
    try {
      return new Date(iso).toLocaleDateString("es-CO", { day: "2-digit", month: "short" });
    } catch (e) {
      return "";
    }
  }

  function recortarTexto(txt, max) {
    const limpio = String(txt || "").replace(/\s+/g, " ").trim();
    if (!limpio) return "Sin mensajes todavía";
    return limpio.length > max ? limpio.slice(0, max - 1) + "…" : limpio;
  }

  function actualizarInsigniaGlobalMensajes() {
    const total = conversaciones.reduce(function (acc, c) {
      return acc + (c.noLeidos || 0);
    }, 0);
    if (window.CABECERA && typeof window.CABECERA.actualizarInsigniaMensajes === "function") {
      window.CABECERA.actualizarInsigniaMensajes(total);
    }
  }

  async function cargarDatosMensajes(estadoSesion) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const uid = estadoSesion && estadoSesion.sesion && estadoSesion.sesion.user ? estadoSesion.sesion.user.id : null;
    if (!cliente || !uid) {
      return;
    }

    const res = await Promise.all([
      CHAT.cargarPerfilesMentores(false),
      cliente
        .from("mensajes_entrega")
        .select("id, estudiante_id, modulo_id, autor_id, texto, creado_en")
        .eq("estudiante_id", uid)
        .order("creado_en", { ascending: false })
        .limit(500),
      cliente
        .from("lecturas_entrega")
        .select("usuario_id, estudiante_id, modulo_id, leido_hasta")
        .eq("usuario_id", uid)
    ]);

    mentoresLista = Array.isArray(res[0]) ? res[0] : [];
    perfilesMapa = {};
    if (estadoSesion.perfil) {
      perfilesMapa[uid] = estadoSesion.perfil;
    }
    mentoresLista.forEach(function (m) {
      if (m && m.id) {
        perfilesMapa[m.id] = m;
      }
    });

    const mensajes = res[1] && !res[1].error && Array.isArray(res[1].data) ? res[1].data : [];
    const lecturas = res[2] && !res[2].error && Array.isArray(res[2].data) ? res[2].data : [];

    conversaciones = CHAT.agruparConversaciones(mensajes, lecturas, uid, {
      fijarDirectoParaEstudianteId: uid
    });

    const params = new URLSearchParams(window.location.search || "");
    const hiloParam = (params.get("hilo") || "").trim();
    if (hiloParam && conversaciones.some(function (c) { return c.hilo === hiloParam; })) {
      hiloActivo = hiloParam;
    }

    actualizarInsigniaGlobalMensajes();
    pintar(estadoSesion);
  }

  function pintar(estadoSesion) {
    if (!contenedor) return;
    desmontarChat();

    const rol = ACCESO ? ACCESO.obtenerRol(estadoSesion) : "sin_sesion";

    if (rol === "sin_sesion") {
      contenedor.innerHTML = `<h1 class="titulo-pagina-mensajes">Mensajes</h1><div id="mensajes-aviso-acceso"></div>`;
      const zona = document.getElementById("mensajes-aviso-acceso");
      if (zona && window.ALERTAS) {
        zona.appendChild(
          window.ALERTAS.crear({
            tipo: "bloqueo",
            titulo: "Inicia sesión para escribirle a tu mentor",
            mensaje: "Entra con tu cuenta de GitHub para ver tus conversaciones directas y de proyectos.",
            accion: {
              texto: "Entrar con GitHub",
              alHacerClic: function () {
                if (window.SESION) window.SESION.entrarConGitHub();
              }
            }
          })
        );
      }
      return;
    }

    if (rol === "pendiente") {
      contenedor.innerHTML = `<h1 class="titulo-pagina-mensajes">Mensajes</h1><div id="mensajes-aviso-pendiente"></div>`;
      const zona = document.getElementById("mensajes-aviso-pendiente");
      if (zona && window.ALERTAS) {
        zona.appendChild(
          window.ALERTAS.crear({
            tipo: "bloqueo",
            titulo: "Cuenta pendiente de aprobación",
            mensaje: "⏳ Podrás escribirle a tu mentor cuando apruebe tu cuenta"
          })
        );
      }
      return;
    }

    if (rol === "mentor") {
      contenedor.innerHTML = `<h1 class="titulo-pagina-mensajes">Mensajes</h1><div id="mensajes-aviso-mentor"></div>`;
      const zona = document.getElementById("mensajes-aviso-mentor");
      if (zona && window.ALERTAS) {
        zona.appendChild(
          window.ALERTAS.crear({
            tipo: "info",
            titulo: "Tu bandeja de conversaciones está en el Panel del mentor",
            mensaje: "Desde ahí puedes ver todos los mensajes directos y de proyectos de tus estudiantes.",
            accion: {
              texto: "Ir a la bandeja de mensajes",
              href: "mentor.html?pestana=mensajes"
            }
          })
        );
      }
      return;
    }

    const uid = estadoSesion.sesion.user.id;
    const tituloDirecto = mentoresLista.length > 1 ? "Tus mentores" : "Tu mentor";

    const itemsHtml = conversaciones
      .map(function (conv) {
        const activo = conv.hilo === hiloActivo;
        const titulo = conv.esDirecto ? tituloDirecto : obtenerTituloHiloProyecto(conv.hilo);
        const insigniaHtml =
          conv.noLeidos > 0
            ? `<span class="nav-insignia" aria-label="${conv.noLeidos} sin leer">${conv.noLeidos > 9 ? "9+" : conv.noLeidos}</span>`
            : "";
        const iconoId = conv.esDirecto ? "mensaje" : "martillo";
        return `
          <li>
            <button
              type="button"
              class="conv-item${activo ? " conv-item-activa" : ""}"
              data-abrir-hilo="${APP.escaparHtml(conv.hilo)}"
              aria-current="${activo ? "true" : "false"}"
            >
              <span class="conv-item-icono" aria-hidden="true">
                <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#${iconoId}"></use></svg>
              </span>
              <span class="conv-item-cuerpo">
                <span class="conv-item-fila-sup">
                  <strong class="conv-item-titulo">${APP.escaparHtml(titulo)}</strong>
                  <span class="conv-item-hora">${APP.escaparHtml(formatearHace(conv.ultimaFecha))}</span>
                </span>
                <span class="conv-item-fila-inf">
                  <span class="conv-item-preview">${APP.escaparHtml(recortarTexto(conv.ultimoMensaje, 64))}</span>
                  ${insigniaHtml}
                </span>
              </span>
            </button>
          </li>
        `;
      })
      .join("");

    const cabeceraHiloHtml =
      hiloActivo === "directo"
        ? construirCabeceraDirectoMentoresHtml()
        : construirCabeceraProyectoHtml(hiloActivo);

    contenedor.innerHTML = `
      <div class="mensajes-encabezado">
        <h1 class="titulo-pagina-mensajes">Mensajes</h1>
      </div>

      <section class="mensajes-layout${vistaMovilEnChat ? " mensajes-movil-en-chat" : ""}" aria-label="Conversaciones con tu mentor">
        <aside class="mensajes-lista-panel" aria-label="Lista de conversaciones">
          <h2 class="solo-lectores">Tus conversaciones</h2>
          <ul class="conv-lista">${itemsHtml}</ul>
        </aside>

        <div class="mensajes-chat-panel">
          ${cabeceraHiloHtml}
          <div id="mensajes-chat-contenedor"></div>
        </div>
      </section>
    `;

    contenedor.querySelectorAll("[data-abrir-hilo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        hiloActivo = btn.getAttribute("data-abrir-hilo") || "directo";
        vistaMovilEnChat = true;
        pintar(estadoSesion);
      });
    });

    const btnVolver = document.getElementById("btn-volver-lista-mensajes");
    if (btnVolver) {
      btnVolver.addEventListener("click", function () {
        vistaMovilEnChat = false;
        const layout = contenedor.querySelector(".mensajes-layout");
        if (layout) layout.classList.remove("mensajes-movil-en-chat");
      });
    }

    const contChat = document.getElementById("mensajes-chat-contenedor");
    if (contChat && CHAT) {
      instanciaChat = CHAT.montarChat(contChat, {
        estudianteId: uid,
        hilo: hiloActivo,
        miId: uid,
        rol: "estudiante",
        puedeEscribir: true,
        perfilesMapa: perfilesMapa,
        ocultarCabecera: true,
        alLeer: function (estId, h) {
          const item = conversaciones.find(function (c) {
            return c.estudianteId === estId && c.hilo === h;
          });
          if (item && item.noLeidos > 0) {
            item.noLeidos = 0;
            actualizarInsigniaGlobalMensajes();
          }
          if (window.NOTIFICACIONES && typeof window.NOTIFICACIONES.marcarLeidasPorPaginaActual === "function") {
            window.NOTIFICACIONES.marcarLeidasPorPaginaActual();
          }
        },
        alEnviar: function (textoEnviado) {
          const item = conversaciones.find(function (c) {
            return c.hilo === hiloActivo;
          });
          if (item) {
            item.ultimoMensaje = textoEnviado;
            item.ultimaFecha = new Date().toISOString();
          }
        }
      });
    }
  }

  function iniciar() {
    if (!contenedor || contenedor.getAttribute("data-pagina") !== "mensajes") {
      return;
    }

    function alCambiarSesion(estado) {
      const uid = estado && estado.sesion && estado.sesion.user ? estado.sesion.user.id : null;
      const rol = ACCESO ? ACCESO.obtenerRol(estado) : "sin_sesion";
      if (rol !== "estudiante") {
        yaCargoConUid = null;
        pintar(estado);
        return;
      }
      if (uid && yaCargoConUid !== uid) {
        yaCargoConUid = uid;
        cargarDatosMensajes(estado);
      } else {
        pintar(estado);
      }
    }

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(alCambiarSesion);
      alCambiarSesion(window.SESION.obtenerEstado());
    } else {
      pintar(null);
    }
  }

  iniciar();
})();
