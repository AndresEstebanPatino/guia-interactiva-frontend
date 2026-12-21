/**
 * ============================================================================
 * CHAT DE CONVERSACIÓN POR ENTREGA CON REALTIME (js/chat-entrega.js)
 * ============================================================================
 *
 * Componente compartido por la vista del estudiante (proyecto.html) y el panel
 * del mentor (mentor.html).
 *
 * Seguridad XSS:
 * - Cada mensaje se pinta creando nodos DOM con `textContent` (nunca `innerHTML`).
 * - Los saltos de línea se conservan con CSS (`white-space: pre-wrap`).
 *
 * Resiliencia Realtime:
 * - Suscripción `postgres_changes` (INSERT en `mensajes_entrega`, filtrado por
 *   `estudiante_id=eq.<id>` y filtrado por `modulo_id` en el cliente).
 * - Si Realtime falla o se cae, muestra un aviso discreto "Reconectando…",
 *   recarga los mensajes al enviar uno y cada 30 segundos mientras la pestaña
 *   esté visible.
 */

(function () {
  const MAX_CARACTERES = 4000;
  const INTERVALO_RESPALDO_MS = 30000;

  function formatearHoraMensaje(iso) {
    if (!iso) {
      return "";
    }
    try {
      return new Date(iso).toLocaleString("es-CO", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (error) {
      return String(iso).slice(0, 16).replace("T", " ");
    }
  }

  function obtenerNombreAutor(perfil, esMio) {
    if (perfil) {
      if (window.SESION && typeof window.SESION.obtenerAliasPerfil === "function") {
        // Nunca pasamos el correo de otros usuarios: solo usuario_github o nombre.
        return window.SESION.obtenerAliasPerfil(perfil);
      }
      if (typeof perfil.usuario_github === "string" && perfil.usuario_github.trim()) {
        return perfil.usuario_github.trim();
      }
      if (typeof perfil.nombre === "string" && perfil.nombre.trim()) {
        return perfil.nombre.trim();
      }
      return "Estudiante";
    }
    return esMio ? "Tú" : "Mentor";
  }

  /**
   * Crea una burbuja DOM segura usando solo createElement + textContent.
   */
  function crearBurbujaMensaje(mensaje, miId, perfilAutor) {
    const esMio = Boolean(miId && mensaje.autor_id === miId);
    const nombre = obtenerNombreAutor(perfilAutor, esMio);
    const inicial = (nombre.replace(/^@/, "").trim().charAt(0) || "?").toUpperCase();

    const fila = document.createElement("li");
    fila.className = "chat-fila " + (esMio ? "chat-fila-propia" : "chat-fila-otra");

    const avatar = document.createElement("span");
    avatar.className = "chat-avatar-inicial";
    avatar.setAttribute("aria-hidden", "true");

    if (perfilAutor && typeof perfilAutor.avatar_url === "string" && /^https?:\/\/.+/i.test(perfilAutor.avatar_url)) {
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

    const burbuja = document.createElement("div");
    burbuja.className = "chat-burbuja " + (esMio ? "chat-burbuja-propia" : "chat-burbuja-otra");

    const meta = document.createElement("div");
    meta.className = "chat-burbuja-meta";

    const autorEl = document.createElement("strong");
    autorEl.className = "chat-burbuja-autor";
    autorEl.textContent = esMio ? "Tú" : nombre;

    const horaEl = document.createElement("span");
    horaEl.className = "chat-burbuja-hora";
    horaEl.textContent = formatearHoraMensaje(mensaje.creado_en);

    meta.appendChild(autorEl);
    meta.appendChild(horaEl);

    const textoEl = document.createElement("p");
    textoEl.className = "chat-burbuja-texto";
    textoEl.textContent = typeof mensaje.texto === "string" ? mensaje.texto : "";

    burbuja.appendChild(meta);
    burbuja.appendChild(textoEl);

    fila.appendChild(avatar);
    fila.appendChild(burbuja);

    return fila;
  }

  /**
   * Monta la conversación en tiempo real en `contenedor` y devuelve controles de limpieza.
   */
  function montarChat(contenedor, opciones) {
    if (!contenedor || !opciones) {
      return { desmontar: function () {}, recargar: async function () {} };
    }

    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const estudianteId = opciones.estudianteId;
    const moduloId = opciones.moduloId;
    const miId = opciones.miId;
    const perfilesMapa = Object.assign({}, opciones.perfilesMapa || {});
    const moduloDesbloqueadoOpt = opciones.moduloDesbloqueado !== false;
    const puedeEscribir = Boolean(opciones.puedeEscribir) && moduloDesbloqueadoOpt;

    let mensajes = [];
    let canalRealtime = null;
    let intervaloRespaldo = null;
    let desmontado = false;

    contenedor.innerHTML = `
      <div class="chat-panel">
        <div class="chat-cabecera">
          <h2 class="chat-titulo">Conversación con ${miId === estudianteId ? "tu mentor" : "el estudiante"}</h2>
          <span class="chat-estado-conexion" id="chat-estado-conexion" aria-live="polite"></span>
        </div>

        <ol class="chat-lista" id="chat-lista-mensajes" aria-label="Mensajes de la conversación"></ol>
        <p class="chat-vacio" id="chat-vacio" hidden>
          Todavía no hay mensajes en este proyecto. Puedes escribir una duda aquí incluso antes de enviar tu entrega.
        </p>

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
            : opciones.avisoSoloLecturaHtml || ""
        }
      </div>
    `;

    const listaEl = contenedor.querySelector("#chat-lista-mensajes");
    const vacioEl = contenedor.querySelector("#chat-vacio");
    const estadoConexionEl = contenedor.querySelector("#chat-estado-conexion");
    const formEl = contenedor.querySelector("#chat-formulario");
    const inputEl = contenedor.querySelector("#chat-input-texto");
    const contadorEl = contenedor.querySelector("#chat-contador");
    const botonEnviar = contenedor.querySelector("#chat-boton-enviar");
    const estadoEnvioEl = contenedor.querySelector("#chat-estado-envio");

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

    function pintarLista() {
      if (!listaEl) {
        return;
      }
      listaEl.innerHTML = "";
      if (mensajes.length === 0) {
        if (vacioEl) vacioEl.hidden = false;
        return;
      }
      if (vacioEl) vacioEl.hidden = true;

      mensajes.forEach(function (msg) {
        const perfilAutor = perfilesMapa[msg.autor_id] || null;
        listaEl.appendChild(crearBurbujaMensaje(msg, miId, perfilAutor));
      });

      if (typeof listaEl.scrollTop === "number" && typeof listaEl.scrollHeight === "number") {
        listaEl.scrollTop = listaEl.scrollHeight;
      }
    }

    async function marcarComoLeido() {
      if (!cliente || !miId || !estudianteId || !moduloId) {
        return;
      }
      await cliente.from("lecturas_entrega").upsert(
        {
          usuario_id: miId,
          estudiante_id: estudianteId,
          modulo_id: moduloId,
          leido_hasta: new Date().toISOString()
        },
        { onConflict: "usuario_id,estudiante_id,modulo_id" }
      );
    }

    async function recargar() {
      if (!cliente || !estudianteId || !moduloId || desmontado) {
        return;
      }
      const res = await cliente
        .from("mensajes_entrega")
        .select("id, estudiante_id, modulo_id, autor_id, texto, creado_en")
        .eq("estudiante_id", estudianteId)
        .eq("modulo_id", moduloId)
        .order("creado_en", { ascending: true });

      if (!res.error && Array.isArray(res.data) && !desmontado) {
        mensajes = res.data;
        pintarLista();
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
          recargar();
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
          .channel("hilo-" + estudianteId + "-" + moduloId)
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
              if (!nuevo || nuevo.modulo_id !== moduloId || desmontado) {
                return;
              }
              const yaExiste = mensajes.some(function (m) {
                return m.id === nuevo.id;
              });
              if (!yaExiste) {
                mensajes.push(nuevo);
                pintarLista();
                marcarComoLeido();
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
      if (!puedeEscribir) {
        return { error: { message: "No tienes permiso para escribir en este módulo todavía." } };
      }
      const estadoSesionActual = window.SESION ? window.SESION.obtenerEstado() : null;
      if (
        estadoSesionActual &&
        estadoSesionActual.perfil &&
        estadoSesionActual.perfil.rol === "estudiante" &&
        window.PROGRESION &&
        window.APP
      ) {
        const desb = window.PROGRESION.moduloDesbloqueado(
          moduloId,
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
        modulo_id: moduloId,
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

      // Recargamos siempre al enviar para que el chat funcione incluso sin Realtime.
      await recargar();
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

    recargar();
    suscribirRealtime();

    return {
      recargar: recargar,
      enviarMensajeAutomatico: async function (texto) {
        if (!cliente || !miId || !texto) {
          return { error: null };
        }
        const res = await cliente.from("mensajes_entrega").insert({
          estudiante_id: estudianteId,
          modulo_id: moduloId,
          autor_id: miId,
          texto: texto
        });
        if (!res.error) {
          await recargar();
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
    crearBurbujaMensaje: crearBurbujaMensaje,
    montarChat: montarChat
  };
})();
