/**
 * ============================================================================
 * CHAT DE CONVERSACIÓN COMPARTIDO CON REALTIME (js/chat-entrega.js)
 * ============================================================================
 *
 * Componente compartido por:
 * - proyectos del estudiante (`proyecto.html`, hilo = "m0"…"m7", "m0e")
 * - chat directo del estudiante (`mensajes.html`, hilo = "directo" o proyecto)
 * - panel del mentor (`mentor.html`, tanto revisión de entregas como bandeja
 *   unificada de mensajes directos y de proyecto)
 *
 * Seguridad XSS:
 * - Cada mensaje se pinta creando nodos DOM con `createElement` + `createTextNode`
 *   / `textContent` (nunca `innerHTML`).
 * - `enlazarTexto()` solo convierte URLs que empiezan por `https://` en `<a>`
 *   con `target="_blank"` y `rel="noopener noreferrer"`; todo lo demás queda
 *   como texto literal.
 *
 * Resiliencia Realtime:
 * - Suscripción `postgres_changes` (INSERT en `mensajes_entrega`, filtrado por
 *   `estudiante_id=eq.<id>` y por `modulo_id` en el cliente).
 * - Si Realtime falla o se cae, muestra un aviso discreto "Reconectando…",
 *   recarga los mensajes al enviar uno y cada 30 segundos mientras la pestaña
 *   esté visible.
 */

(function () {
  const MAX_CARACTERES = 4000;
  const INTERVALO_RESPALDO_MS = 30000;
  const HILO_DIRECTO = "directo";

  let cacheMentores = null;
  let cacheMentoresUid = null;

  function claveDiaLocal(fecha) {
    return (
      fecha.getFullYear() +
      "-" +
      String(fecha.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(fecha.getDate()).padStart(2, "0")
    );
  }

  function formatearEtiquetaDia(fecha, referencia) {
    const ref = referencia instanceof Date ? referencia : new Date();
    const hoyClave = claveDiaLocal(ref);
    const ayer = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
    const ayerClave = claveDiaLocal(ayer);
    const diaClave = claveDiaLocal(fecha);

    if (diaClave === hoyClave) {
      return "Hoy";
    }
    if (diaClave === ayerClave) {
      return "Ayer";
    }
    const meses = [
      "enero",
      "febrero",
      "marzo",
      "abril",
      "mayo",
      "junio",
      "julio",
      "agosto",
      "septiembre",
      "octubre",
      "noviembre",
      "diciembre"
    ];
    const base = fecha.getDate() + " de " + meses[fecha.getMonth()];
    return fecha.getFullYear() === ref.getFullYear() ? base : base + " de " + fecha.getFullYear();
  }

  function formatearHoraCorta(iso) {
    if (!iso) {
      return "";
    }
    try {
      return new Date(iso).toLocaleTimeString("es-CO", {
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (error) {
      return String(iso).slice(11, 16);
    }
  }

  function obtenerNombreAutor(perfil, esMio) {
    if (perfil) {
      if (typeof perfil.nombre === "string" && perfil.nombre.trim()) {
        return perfil.nombre.trim();
      }
      if (window.SESION && typeof window.SESION.obtenerAliasPerfil === "function") {
        return window.SESION.obtenerAliasPerfil(perfil);
      }
      if (typeof perfil.usuario_github === "string" && perfil.usuario_github.trim()) {
        return perfil.usuario_github.trim();
      }
      return "Estudiante";
    }
    return esMio ? "Tú" : "Mentor";
  }

  // ===========================================================================
  // 1. Funciones puras (probadas unitariamente)
  // ===========================================================================

  /**
   * Añade `claveDia` y `etiquetaDia` (solo cuando cambia de día respecto al
   * mensaje anterior: "Hoy", "Ayer" o "21 de diciembre").
   */
  function separadoresDeDia(mensajes, fechaReferencia) {
    if (!Array.isArray(mensajes)) {
      return [];
    }
    const ref = fechaReferencia instanceof Date ? fechaReferencia : new Date();
    let ultimoDia = null;

    return mensajes.map(function (msg) {
      const f = msg && msg.creado_en ? new Date(msg.creado_en) : new Date(0);
      const valida = !Number.isNaN(f.getTime());
      const clave = valida ? claveDiaLocal(f) : "sin-fecha";
      const cambia = clave !== ultimoDia;
      ultimoDia = clave;
      return Object.assign({}, msg, {
        claveDia: clave,
        etiquetaDia: cambia && valida ? formatearEtiquetaDia(f, ref) : null
      });
    });
  }

  /**
   * Marca `esPrimeroDeGrupo: true` solo en el primer mensaje de una racha
   * consecutiva del mismo autor en el mismo día (para no repetir avatar).
   */
  function agruparConsecutivos(mensajes) {
    if (!Array.isArray(mensajes)) {
      return [];
    }
    let autorAnterior = null;
    let diaAnterior = null;

    return mensajes.map(function (msg) {
      const diaActual =
        msg && msg.claveDia
          ? msg.claveDia
          : msg && msg.creado_en
            ? claveDiaLocal(new Date(msg.creado_en))
            : "";
      const autorActual = msg ? msg.autor_id : null;
      const esPrimero = autorActual !== autorAnterior || diaActual !== diaAnterior;
      autorAnterior = autorActual;
      diaAnterior = diaActual;
      return Object.assign({}, msg, {
        esPrimeroDeGrupo: esPrimero
      });
    });
  }

  /**
   * Convierte únicamente URLs `https://...` válidas en nodos `<a>` seguros
   * (`target="_blank"`, `rel="noopener noreferrer"`), construidos con
   * `createElement` y `createTextNode` (jamás `innerHTML`).
   * Cualquier otro texto (`http://`, `javascript:`, `<script>`, etc.) queda literal.
   */
  function enlazarTexto(texto, docRef) {
    const doc = docRef || document;
    const frag = doc.createDocumentFragment();
    const cadena = typeof texto === "string" ? texto : "";
    if (!cadena) {
      return frag;
    }

    const regexHttps = /https:\/\/[^\s<>"'()]+/g;
    let ultimoIndice = 0;
    let coincidencia;

    while ((coincidencia = regexHttps.exec(cadena)) !== null) {
      const inicio = coincidencia.index;
      if (inicio > ultimoIndice) {
        frag.appendChild(doc.createTextNode(cadena.slice(ultimoIndice, inicio)));
      }

      // Recortamos puntuación final común que no forma parte de la URL (.,;:!?)
      let url = coincidencia[0];
      let sufijo = "";
      while (url.length > 8 && /[.,;:!?]$/.test(url)) {
        sufijo = url.slice(-1) + sufijo;
        url = url.slice(0, -1);
      }

      const enlace = doc.createElement("a");
      enlace.className = "chat-enlace";
      enlace.setAttribute("href", url);
      enlace.setAttribute("target", "_blank");
      enlace.setAttribute("rel", "noopener noreferrer");
      enlace.textContent = url;
      frag.appendChild(enlace);

      if (sufijo) {
        frag.appendChild(doc.createTextNode(sufijo));
      }

      ultimoIndice = regexHttps.lastIndex;
    }

    if (ultimoIndice < cadena.length) {
      frag.appendChild(doc.createTextNode(cadena.slice(ultimoIndice)));
    }

    return frag;
  }

  /**
   * Agrupa una lista de mensajes en conversaciones únicas por `(estudiante_id, hilo)`,
   * calculando el último mensaje, la fecha más reciente y los mensajes no leídos
   * (mensajes enviados por otros posteriores a `leido_hasta`).
   *
   * Si se pasa `opciones.fijarDirectoParaEstudianteId`, el hilo `"directo"` de ese
   * estudiante siempre va primero en la lista (incluso si todavía no tiene mensajes).
   */
  function agruparConversaciones(mensajes, lecturas, miId, opciones) {
    const opts = opciones || {};
    const lecturasMapa = {};

    (Array.isArray(lecturas) ? lecturas : []).forEach(function (lec) {
      if (!lec || !lec.estudiante_id || !lec.modulo_id) {
        return;
      }
      if (miId && lec.usuario_id && lec.usuario_id !== miId) {
        return;
      }
      const clave = lec.estudiante_id + "::" + lec.modulo_id;
      const msNuevo = Date.parse(lec.leido_hasta || 0);
      const msActual = lecturasMapa[clave] ? Date.parse(lecturasMapa[clave]) : -1;
      if (msNuevo > msActual) {
        lecturasMapa[clave] = lec.leido_hasta;
      }
    });

    const grupos = {};

    (Array.isArray(mensajes) ? mensajes : []).forEach(function (msg) {
      if (!msg || !msg.estudiante_id || !msg.modulo_id) {
        return;
      }
      const clave = msg.estudiante_id + "::" + msg.modulo_id;
      if (!grupos[clave]) {
        grupos[clave] = {
          clave: clave,
          estudianteId: msg.estudiante_id,
          hilo: msg.modulo_id,
          esDirecto: msg.modulo_id === HILO_DIRECTO,
          ultimoMensaje: "",
          ultimoAutorId: null,
          ultimaFecha: null,
          noLeidos: 0,
          totalMensajes: 0
        };
      }

      const g = grupos[clave];
      g.totalMensajes += 1;

      const msMsg = Date.parse(msg.creado_en || 0);
      const msUlt = g.ultimaFecha ? Date.parse(g.ultimaFecha) : -1;
      if (!g.ultimaFecha || msMsg >= msUlt) {
        g.ultimaFecha = msg.creado_en;
        g.ultimoMensaje = typeof msg.texto === "string" ? msg.texto : "";
        g.ultimoAutorId = msg.autor_id || null;
      }

      const esDeOtro = !miId || msg.autor_id !== miId;
      if (esDeOtro) {
        const leidoHasta = lecturasMapa[clave] || null;
        if (!leidoHasta || msMsg > Date.parse(leidoHasta)) {
          g.noLeidos += 1;
        }
      }
    });

    const estFijado = opts.fijarDirectoParaEstudianteId || null;
    if (estFijado) {
      const claveDir = estFijado + "::" + HILO_DIRECTO;
      if (!grupos[claveDir]) {
        grupos[claveDir] = {
          clave: claveDir,
          estudianteId: estFijado,
          hilo: HILO_DIRECTO,
          esDirecto: true,
          ultimoMensaje: "",
          ultimoAutorId: null,
          ultimaFecha: null,
          noLeidos: 0,
          totalMensajes: 0
        };
      }
    }

    const lista = Object.keys(grupos).map(function (k) {
      return grupos[k];
    });

    lista.sort(function (a, b) {
      if (estFijado) {
        const aFijo = a.estudianteId === estFijado && a.esDirecto;
        const bFijo = b.estudianteId === estFijado && b.esDirecto;
        if (aFijo && !bFijo) return -1;
        if (bFijo && !aFijo) return 1;
      }
      const msA = a.ultimaFecha ? Date.parse(a.ultimaFecha) : 0;
      const msB = b.ultimaFecha ? Date.parse(b.ultimaFecha) : 0;
      return msB - msA;
    });

    return lista;
  }

  // ===========================================================================
  // 2. Carga compartida de perfiles de mentores (migración 006)
  // ===========================================================================

  async function cargarPerfilesMentores(forzar) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const estado = window.SESION ? window.SESION.obtenerEstado() : null;
    const uid = estado && estado.sesion && estado.sesion.user ? estado.sesion.user.id : null;
    if (!cliente || !uid) {
      return [];
    }
    if (!forzar && cacheMentores && cacheMentoresUid === uid) {
      return cacheMentores.slice();
    }
    const res = await cliente
      .from("perfiles")
      .select("id, usuario_github, nombre, avatar_url, rol")
      .eq("rol", "mentor");
    if (!res.error && Array.isArray(res.data)) {
      cacheMentores = res.data;
      cacheMentoresUid = uid;
      return res.data.slice();
    }
    return [];
  }

  // ===========================================================================
  // 3. Construcción segura de burbujas DOM (createElement + enlazarTexto)
  // ===========================================================================

  function crearSeparadorDiaElemento(etiqueta) {
    const li = document.createElement("li");
    li.className = "chat-separador-dia";
    li.setAttribute("role", "separator");
    const span = document.createElement("span");
    span.textContent = etiqueta;
    li.appendChild(span);
    return li;
  }

  function crearBurbujaMensaje(mensaje, miId, perfilAutor, opcionesBurbuja) {
    const opts = opcionesBurbuja || {};
    const esPrimero = opts.esPrimeroDeGrupo !== false;
    const esMio = Boolean(miId && mensaje.autor_id === miId);
    const nombre = obtenerNombreAutor(perfilAutor, esMio);
    const inicial = (nombre.replace(/^@/, "").trim().charAt(0) || "?").toUpperCase();

    const fila = document.createElement("li");
    fila.className =
      "chat-fila " +
      (esMio ? "chat-fila-propia" : "chat-fila-otra") +
      (esPrimero ? " chat-fila-primera" : " chat-fila-agrupada");

    const avatar = document.createElement("span");
    avatar.className = esPrimero ? "chat-avatar-inicial" : "chat-avatar-espaciador";
    avatar.setAttribute("aria-hidden", "true");

    if (esPrimero) {
      if (
        perfilAutor &&
        typeof perfilAutor.avatar_url === "string" &&
        /^https?:\/\/.+/i.test(perfilAutor.avatar_url)
      ) {
        const img = document.createElement("img");
        img.className = "chat-avatar-img";
        img.setAttribute("src", perfilAutor.avatar_url);
        img.setAttribute("alt", "Avatar de " + nombre);
        img.setAttribute("width", "32");
        img.setAttribute("height", "32");
        img.setAttribute("referrerpolicy", "no-referrer");
        img.addEventListener("error", function () {
          avatar.textContent = inicial;
        });
        avatar.appendChild(img);
      } else {
        avatar.textContent = inicial;
      }
    }

    const burbuja = document.createElement("div");
    burbuja.className = "chat-burbuja " + (esMio ? "chat-burbuja-propia" : "chat-burbuja-otra");

    const meta = document.createElement("div");
    meta.className = "chat-burbuja-meta";

    if (esPrimero) {
      const autorEl = document.createElement("strong");
      autorEl.className = "chat-burbuja-autor";
      autorEl.textContent = esMio ? "Tú" : nombre;
      meta.appendChild(autorEl);
    }

    const horaEl = document.createElement("span");
    horaEl.className = "chat-burbuja-hora";
    horaEl.textContent = formatearHoraCorta(mensaje.creado_en);
    meta.appendChild(horaEl);

    const textoEl = document.createElement("p");
    textoEl.className = "chat-burbuja-texto";
    textoEl.appendChild(enlazarTexto(typeof mensaje.texto === "string" ? mensaje.texto : "", document));

    burbuja.appendChild(meta);
    burbuja.appendChild(textoEl);

    fila.appendChild(avatar);
    fila.appendChild(burbuja);

    return fila;
  }

  // ===========================================================================
  // 4. Montaje del componente de chat (hilos de proyecto y "directo")
  // ===========================================================================

  function montarChat(contenedor, opciones) {
    if (!contenedor || !opciones) {
      return {
        desmontar: function () {},
        recargar: async function () {},
        enviarTexto: async function () {
          return { error: { message: "Chat no inicializado" } };
        }
      };
    }

    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const estadoSesionInicial = window.SESION ? window.SESION.obtenerEstado() : null;
    const estudianteId = opciones.estudianteId;
    const hilo = opciones.hilo || opciones.moduloId || HILO_DIRECTO;
    const esDirecto = hilo === HILO_DIRECTO;
    const miId = opciones.miId;
    const rolActual =
      opciones.rol ||
      (window.ACCESO ? window.ACCESO.obtenerRol(estadoSesionInicial) : null) ||
      (miId === estudianteId ? "estudiante" : "mentor");
    const perfilesMapa = Object.assign({}, opciones.perfilesMapa || {});

    // El chat directo NO depende de la progresión de módulos; solo bloquea si es "pendiente" o sin sesión.
    const esPendiente = rolActual === "pendiente";
    const moduloDesbloqueadoOpt = esDirecto ? true : opciones.moduloDesbloqueado !== false;
    const puedeEscribir =
      !esPendiente &&
      (rolActual === "estudiante" || rolActual === "mentor") &&
      Boolean(opciones.puedeEscribir !== false) &&
      moduloDesbloqueadoOpt;

    let mensajes = [];
    let canalRealtime = null;
    let intervaloRespaldo = null;
    let desmontado = false;
    let hayNuevosSinVer = false;

    const tituloPorDefecto = esDirecto
      ? miId === estudianteId
        ? "Tu mentor"
        : "Chat directo"
      : "Conversación con " + (miId === estudianteId ? "tu mentor" : "el estudiante");

    const textoVacio =
      opciones.textoVacio ||
      (esDirecto
        ? miId === estudianteId
          ? "Aquí puedes escribirle a tu mentor cuando quieras: dudas, cómo vas, o si te atascaste. 👋"
          : "Escríbele a " + (opciones.aliasEstudiante || "este estudiante") + " para saber cómo va"
        : "Todavía no hay mensajes en este proyecto. Puedes escribir una duda aquí incluso antes de enviar tu entrega.");

    const ocultarCabeceraPropia = Boolean(opciones.ocultarCabecera);

    contenedor.innerHTML = `
      <div class="chat-panel${esDirecto ? " chat-panel-directo" : ""}">
        ${
          ocultarCabeceraPropia
            ? '<span class="chat-estado-conexion" id="chat-estado-conexion" aria-live="polite"></span>'
            : `
              <div class="chat-cabecera">
                <h2 class="chat-titulo">${tituloPorDefecto}</h2>
                <span class="chat-estado-conexion" id="chat-estado-conexion" aria-live="polite"></span>
              </div>
            `
        }

        <div class="chat-lista-wrap">
          <ol class="chat-lista" id="chat-lista-mensajes" aria-label="Mensajes de la conversación"></ol>
          <button type="button" class="chat-btn-nuevos" id="chat-btn-nuevos" hidden>
            <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#flecha-abajo"></use></svg>
            <span>Mensajes nuevos</span>
          </button>
        </div>

        <p class="chat-vacio" id="chat-vacio" hidden></p>
        <div id="chat-aviso-bloqueo"></div>

        ${
          puedeEscribir
            ? `
              <form class="chat-formulario" id="chat-formulario">
                <label class="campo-etiqueta" for="chat-input-texto">Escribe un mensaje</label>
                <textarea
                  id="chat-input-texto"
                  class="campo-area chat-textarea"
                  maxlength="${MAX_CARACTERES}"
                  rows="3"
                  placeholder="Pregunta una duda o deja un comentario… (Ctrl+Enter para enviar)"
                ></textarea>
                <div class="chat-formulario-pie">
                  <span class="chat-contador" id="chat-contador">0 / ${MAX_CARACTERES}</span>
                  <button type="submit" class="boton boton-primario" id="chat-boton-enviar">Enviar</button>
                </div>
                <div class="estado-guardado" id="chat-estado-envio" aria-live="polite"></div>
              </form>
            `
            : ""
        }
      </div>
    `;

    const listaEl = contenedor.querySelector("#chat-lista-mensajes");
    const btnNuevosEl = contenedor.querySelector("#chat-btn-nuevos");
    const vacioEl = contenedor.querySelector("#chat-vacio");
    const avisoBloqueoEl = contenedor.querySelector("#chat-aviso-bloqueo");
    const estadoConexionEl = contenedor.querySelector("#chat-estado-conexion");
    const formEl = contenedor.querySelector("#chat-formulario");
    const inputEl = contenedor.querySelector("#chat-input-texto");
    const contadorEl = contenedor.querySelector("#chat-contador");
    const botonEnviar = contenedor.querySelector("#chat-boton-enviar");
    const estadoEnvioEl = contenedor.querySelector("#chat-estado-envio");

    if (vacioEl) {
      vacioEl.textContent = textoVacio;
    }

    if (!puedeEscribir) {
      const destinoAviso = avisoBloqueoEl || contenedor;
      if (esPendiente) {
        const msgPend = "⏳ Podrás escribirle a tu mentor cuando apruebe tu cuenta";
        if (window.ALERTAS && typeof window.ALERTAS.crear === "function") {
          destinoAviso.appendChild(
            window.ALERTAS.crear({
              tipo: "bloqueo",
              titulo: "Cuenta pendiente de aprobación",
              mensaje: msgPend
            })
          );
        } else {
          const pAviso = document.createElement("p");
          pAviso.textContent = msgPend;
          destinoAviso.appendChild(pAviso);
        }
      } else if (opciones.avisoSoloLecturaHtml && avisoBloqueoEl) {
        avisoBloqueoEl.innerHTML = opciones.avisoSoloLecturaHtml;
      }
    }

    function estaCercaDelFondo() {
      if (
        !listaEl ||
        typeof listaEl.scrollHeight !== "number" ||
        typeof listaEl.clientHeight !== "number" ||
        typeof listaEl.scrollTop !== "number"
      ) {
        return true;
      }
      return listaEl.scrollHeight - listaEl.scrollTop - listaEl.clientHeight < 64;
    }

    function bajarAlFondo() {
      if (listaEl && typeof listaEl.scrollTop === "number" && typeof listaEl.scrollHeight === "number") {
        listaEl.scrollTop = listaEl.scrollHeight;
      }
      hayNuevosSinVer = false;
      if (btnNuevosEl) {
        btnNuevosEl.hidden = true;
      }
    }

    if (listaEl && typeof listaEl.addEventListener === "function") {
      listaEl.addEventListener("scroll", function () {
        if (estaCercaDelFondo() && hayNuevosSinVer) {
          hayNuevosSinVer = false;
          if (btnNuevosEl) btnNuevosEl.hidden = true;
        }
      });
    }

    if (btnNuevosEl) {
      btnNuevosEl.addEventListener("click", bajarAlFondo);
    }

    function mostrarEstadoConexion(texto) {
      if (!estadoConexionEl) {
        return;
      }
      estadoConexionEl.textContent = "";
      if (!texto) {
        return;
      }
      if (window.ALERTAS && typeof window.ALERTAS.crear === "function") {
        const aviso = window.ALERTAS.crear({
          tipo: "aviso",
          mensaje: texto,
          compacta: true
        });
        if (aviso) {
          estadoConexionEl.appendChild(aviso);
          return;
        }
      }
      estadoConexionEl.textContent = texto;
    }

    function pintarLista(opcionesPintado) {
      if (!listaEl) {
        return;
      }
      const optsP = opcionesPintado || {};
      const estabaEnFondo = optsP.forzarFondo ? true : estaCercaDelFondo();

      listaEl.textContent = "";
      if (mensajes.length === 0) {
        if (vacioEl) vacioEl.hidden = false;
        return;
      }
      if (vacioEl) vacioEl.hidden = true;

      const preparados = agruparConsecutivos(separadoresDeDia(mensajes));
      preparados.forEach(function (msg) {
        if (msg.etiquetaDia) {
          listaEl.appendChild(crearSeparadorDiaElemento(msg.etiquetaDia));
        }
        const perfilAutor = perfilesMapa[msg.autor_id] || null;
        listaEl.appendChild(
          crearBurbujaMensaje(msg, miId, perfilAutor, {
            esPrimeroDeGrupo: msg.esPrimeroDeGrupo
          })
        );
      });

      if (estabaEnFondo) {
        bajarAlFondo();
      } else if (optsP.llegoNuevo) {
        hayNuevosSinVer = true;
        if (btnNuevosEl) {
          btnNuevosEl.hidden = false;
        }
      }
    }

    async function marcarComoLeido() {
      if (!cliente || !miId || !estudianteId || !hilo || esPendiente) {
        return;
      }
      await cliente.from("lecturas_entrega").upsert(
        {
          usuario_id: miId,
          estudiante_id: estudianteId,
          modulo_id: hilo,
          leido_hasta: new Date().toISOString()
        },
        { onConflict: "usuario_id,estudiante_id,modulo_id" }
      );
      if (typeof opciones.alLeer === "function") {
        opciones.alLeer(estudianteId, hilo);
      }
    }

    async function asegurarPerfilesMentores() {
      if (rolActual !== "estudiante") {
        return;
      }
      const mentores = await cargarPerfilesMentores(false);
      mentores.forEach(function (m) {
        if (m && m.id && !perfilesMapa[m.id]) {
          perfilesMapa[m.id] = m;
        }
      });
    }

    async function recargar(forzarFondo) {
      if (!cliente || !estudianteId || !hilo || desmontado) {
        return;
      }
      await asegurarPerfilesMentores();
      const res = await cliente
        .from("mensajes_entrega")
        .select("id, estudiante_id, modulo_id, autor_id, texto, creado_en")
        .eq("estudiante_id", estudianteId)
        .eq("modulo_id", hilo)
        .order("creado_en", { ascending: true });

      if (!res.error && Array.isArray(res.data) && !desmontado) {
        const previa = mensajes.length;
        mensajes = res.data;
        pintarLista({
          forzarFondo: forzarFondo !== false && previa === 0,
          llegoNuevo: res.data.length > previa && previa > 0
        });
        marcarComoLeido();
      }
    }

    function iniciarRespaldoPolling() {
      if (intervaloRespaldo || desmontado) {
        return;
      }
      mostrarEstadoConexion("Reconectando…");
      intervaloRespaldo = window.setInterval(function () {
        if (!desmontado && !document.hidden) {
          recargar(false);
        }
      }, INTERVALO_RESPALDO_MS);
    }

    function detenerRespaldoPolling() {
      if (intervaloRespaldo) {
        window.clearInterval(intervaloRespaldo);
        intervaloRespaldo = null;
      }
      mostrarEstadoConexion("");
    }

    function suscribirRealtime() {
      if (!cliente || typeof cliente.channel !== "function" || !estudianteId) {
        return;
      }
      try {
        canalRealtime = cliente
          .channel("hilo-" + estudianteId + "-" + hilo)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "mensajes_entrega",
              filter: "estudiante_id=eq." + estudianteId
            },
            function (payload) {
              const nuevo = payload && payload.new ? payload.new : null;
              if (!nuevo || nuevo.modulo_id !== hilo || desmontado) {
                return;
              }
              const yaExiste = mensajes.some(function (m) {
                return m.id === nuevo.id;
              });
              if (!yaExiste) {
                mensajes.push(nuevo);
                pintarLista({ llegoNuevo: true, forzarFondo: nuevo.autor_id === miId });
                marcarComoLeido();
                if (typeof opciones.alRecibirMensaje === "function") {
                  opciones.alRecibirMensaje(nuevo);
                }
              }
            }
          )
          .subscribe(function (status) {
            if (desmontado) {
              return;
            }
            if (status === "SUBSCRIBED") {
              detenerRespaldoPolling();
            } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
              iniciarRespaldoPolling();
            }
          });
      } catch (error) {
        iniciarRespaldoPolling();
      }
    }

    async function enviarTexto(textoPlano) {
      if (esPendiente) {
        return { error: { message: "Podrás escribirle a tu mentor cuando apruebe tu cuenta." } };
      }
      if (!puedeEscribir) {
        return { error: { message: "No tienes permiso para escribir en este hilo todavía." } };
      }
      const estadoSesionActual = window.SESION ? window.SESION.obtenerEstado() : null;
      // Solo comprobamos progresión en hilos de módulo (nunca en "directo").
      if (
        !esDirecto &&
        estadoSesionActual &&
        estadoSesionActual.perfil &&
        estadoSesionActual.perfil.rol === "estudiante" &&
        window.PROGRESION &&
        window.APP
      ) {
        const desb = window.PROGRESION.moduloDesbloqueado(
          hilo,
          window.APP.obtenerEstadoProgreso(),
          window.APP.obtenerEntregasUsuarioMapa ? window.APP.obtenerEntregasUsuarioMapa() : {}
        );
        if (!desb) {
          return { error: { message: "Este módulo aún no está desbloqueado por progresión." } };
        }
      }
      const limpio = typeof textoPlano === "string" ? textoPlano.trim() : "";
      if (!limpio) {
        if (estadoEnvioEl) estadoEnvioEl.textContent = "Escribe un mensaje antes de enviar.";
        return { error: { message: "Mensaje vacío" } };
      }
      if (limpio.length > MAX_CARACTERES) {
        if (estadoEnvioEl) estadoEnvioEl.textContent = "El mensaje supera los 4000 caracteres.";
        return { error: { message: "Demasiado largo" } };
      }
      if (!cliente || !miId) {
        return { error: { message: "Sin sesión" } };
      }

      if (botonEnviar) botonEnviar.disabled = true;
      if (estadoEnvioEl) estadoEnvioEl.textContent = "Enviando…";

      const res = await cliente.from("mensajes_entrega").insert({
        estudiante_id: estudianteId,
        modulo_id: hilo,
        autor_id: miId,
        texto: limpio
      });

      if (botonEnviar) botonEnviar.disabled = false;

      if (res.error) {
        if (estadoEnvioEl) {
          estadoEnvioEl.textContent = "No pudimos enviar el mensaje. Intenta de nuevo.";
        }
        return res;
      }

      if (inputEl) {
        inputEl.value = "";
      }
      if (contadorEl) {
        contadorEl.textContent = "0 / " + MAX_CARACTERES;
      }
      if (estadoEnvioEl) {
        estadoEnvioEl.textContent = "";
      }

      await recargar(true);
      if (typeof opciones.alEnviar === "function") {
        opciones.alEnviar(limpio);
      }
      return res;
    }

    if (inputEl && contadorEl) {
      inputEl.addEventListener("input", function () {
        contadorEl.textContent = inputEl.value.length + " / " + MAX_CARACTERES;
      });
      inputEl.addEventListener("keydown", function (ev) {
        if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
          ev.preventDefault();
          enviarTexto(inputEl.value);
        }
      });
    }

    if (formEl && inputEl) {
      formEl.addEventListener("submit", function (ev) {
        ev.preventDefault();
        enviarTexto(inputEl.value);
      });
    }

    recargar(true);
    suscribirRealtime();

    return {
      recargar: recargar,
      enviarTexto: enviarTexto,
      enviarMensajeAutomatico: async function (texto) {
        if (!cliente || !miId || !texto) {
          return { error: null };
        }
        const res = await cliente.from("mensajes_entrega").insert({
          estudiante_id: estudianteId,
          modulo_id: hilo,
          autor_id: miId,
          texto: texto
        });
        if (!res.error) {
          await recargar(true);
        }
        return res;
      },
      desmontar: function () {
        desmontado = true;
        detenerRespaldoPolling();
        if (canalRealtime && cliente && typeof cliente.removeChannel === "function") {
          try {
            cliente.removeChannel(canalRealtime);
          } catch (error) {
            // Ignoramos errores al cerrar el canal.
          }
        }
        canalRealtime = null;
      }
    };
  }

  window.CHAT_ENTREGA = {
    MAX_CARACTERES: MAX_CARACTERES,
    INTERVALO_RESPALDO_MS: INTERVALO_RESPALDO_MS,
    HILO_DIRECTO: HILO_DIRECTO,
    separadoresDeDia: separadoresDeDia,
    agruparConsecutivos: agruparConsecutivos,
    enlazarTexto: enlazarTexto,
    agruparConversaciones: agruparConversaciones,
    cargarPerfilesMentores: cargarPerfilesMentores,
    crearBurbujaMensaje: crearBurbujaMensaje,
    montarChat: montarChat
  };
})();
