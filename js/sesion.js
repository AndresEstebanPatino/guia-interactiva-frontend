/**
 * Cliente de Supabase e inicio de sesión con GitHub (OAuth).
 *
 * Responsabilidades:
 * 1. Crear el cliente con `supabase.createClient(...)` si hay configuración válida.
 * 2. Permitir entrar con GitHub (`signInWithOAuth`) y cerrar sesión (`signOut`).
 * 3. Leer el perfil desde la tabla `perfiles` tratando el rol "pendiente" como caso normal.
 * 4. Dejar que supabase-js procese el regreso de GitHub (`detectSessionInUrl`)
 *    y DESPUÉS limpiar la URL con `history.replaceState` sin recargar.
 * 5. Pintar la zona de sesión en la cabecera común con respaldo de inicial si falla el avatar.
 */

(function () {
  const MENSAJE_FILE = "Para iniciar sesión abre la guía con Live Server o desde GitHub Pages";

  const ICONO_GITHUB_SVG =
    '<svg class="icono-github" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path fill="currentColor" d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.22-3.37-1.22-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"/>' +
    "</svg>";

  let clienteSupabase = null;
  let estadoActual = {
    cargando: true,
    configurado: false,
    esFile: esEntornoFile(),
    sesion: null,
    perfil: null,
    error: null
  };
  let oyentes = [];

  // ===========================================================================
  // Helpers de entorno, configuración y limpieza de URL
  // ===========================================================================

  function esEntornoFile() {
    return typeof window !== "undefined" && window.location && window.location.protocol === "file:";
  }

  function configuracionValida() {
    const cfg = window.CONFIG_SUPABASE;
    if (!cfg || typeof cfg.url !== "string" || typeof cfg.clavePublica !== "string") {
      return false;
    }
    const url = cfg.url.trim();
    const clave = cfg.clavePublica.trim();
    if (!/^https?:\/\/.+/i.test(url) || url.indexOf("PEGA_AQUI") !== -1) {
      return false;
    }
    if (!clave || clave.indexOf("PEGA_AQUI") !== -1) {
      return false;
    }
    return true;
  }

  function crearCliente() {
    if (!configuracionValida()) {
      return null;
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      return null;
    }
    // detectSessionInUrl viene activado por defecto para leer la sesión al volver de GitHub.
    return window.supabase.createClient(
      window.CONFIG_SUPABASE.url.trim(),
      window.CONFIG_SUPABASE.clavePublica.trim()
    );
  }

  function escaparTexto(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Construye la URL actual sin parámetros temporales de OAuth ni de error,
   * conservando parámetros útiles de la guía como `?id=m0`.
   */
  function construirUrlActualLimpia() {
    const url = new URL(window.location.href);
    const paramsOAuth = ["code", "state", "error", "error_code", "error_description"];
    paramsOAuth.forEach(function (clave) {
      url.searchParams.delete(clave);
    });

    // Si el hash contiene tokens de OAuth, lo limpiamos; si es un ancla (#sec-reto), se conserva.
    if (
      url.hash &&
      /(?:access_token|refresh_token|provider_token|token_type|error_description)=/i.test(url.hash)
    ) {
      url.hash = "";
    }

    return url.toString();
  }

  /**
   * Limpia la URL con history.replaceState DESPUÉS de que supabase-js procesó la sesión,
   * sin recargar la página.
   */
  function limpiarUrlDespuesDeOAuth() {
    if (!window.history || typeof window.history.replaceState !== "function") {
      return;
    }
    try {
      const actual = window.location.href;
      const limpia = construirUrlActualLimpia();
      if (limpia !== actual) {
        window.history.replaceState(null, "", limpia);
      }
    } catch (error) {
      // Si el navegador restringe replaceState (ej. en file://), no interrumpimos la carga.
    }
  }

  function leerErrorOAuthEnUrl() {
    try {
      const url = new URL(window.location.href);
      const desc = url.searchParams.get("error_description") || url.searchParams.get("error");
      if (desc) {
        return desc;
      }
      if (url.hash && url.hash.indexOf("error_description=") !== -1) {
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
        return hashParams.get("error_description") || hashParams.get("error");
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  function traducirErrorAmigable(error, contexto) {
    if (!error) {
      return null;
    }
    const mensaje = typeof error === "string" ? error : error.message || "";
    if (/failed to fetch|network|offline/i.test(mensaje)) {
      return "No pudimos conectarnos con Supabase. Revisa tu conexión a internet e intenta de nuevo.";
    }
    if (/access_denied|cancel/i.test(mensaje)) {
      return "Cancelaste el inicio de sesión con GitHub. Puedes volver a intentarlo cuando quieras.";
    }
    if (contexto === "entrar") {
      return "No pudimos iniciar sesión con GitHub en este momento. Intenta de nuevo en unos segundos.";
    }
    if (contexto === "salir") {
      return "Hubo un problema al cerrar la sesión. Intenta recargar la página.";
    }
    if (contexto === "perfil") {
      return "Iniciaste sesión, pero no pudimos leer tu perfil todavía. Recarga la página en unos segundos.";
    }
    return "Ocurrió un inconveniente al conectar con tu cuenta. Intenta de nuevo más tarde.";
  }

  function mostrarAvisoFileSiAplica() {
    if (!estadoActual.esFile) {
      return;
    }
    const avisoFile = document.getElementById("aviso-file-protocolo");
    if (!avisoFile) {
      return;
    }
    const parrafo = avisoFile.querySelector("p");
    if (parrafo) {
      parrafo.textContent = MENSAJE_FILE;
    }
    avisoFile.hidden = false;
  }

  function mostrarMensajeSesion(texto) {
    const aviso = document.getElementById("aviso-sesion");
    if (!aviso) {
      return;
    }
    if (!texto) {
      aviso.hidden = true;
      return;
    }
    const parrafo = aviso.querySelector("p");
    if (parrafo) {
      parrafo.textContent = texto;
    }
    aviso.hidden = false;
  }

  // ===========================================================================
  // API pública de autenticación y perfil
  // ===========================================================================

  function obtenerCliente() {
    return clienteSupabase;
  }

  async function entrarConGitHub() {
    if (esEntornoFile()) {
      mostrarAvisoFileSiAplica();
      mostrarMensajeSesion(MENSAJE_FILE);
      return { data: null, error: new Error(MENSAJE_FILE) };
    }

    if (!clienteSupabase) {
      const msg =
        "Falta configurar la URL y la clave pública de Supabase en js/config.js (o no cargó internet).";
      mostrarMensajeSesion(msg);
      return { data: null, error: new Error(msg) };
    }

    mostrarMensajeSesion("");
    const redirectTo = construirUrlActualLimpia();

    const respuesta = await clienteSupabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: redirectTo }
    });

    if (respuesta.error) {
      mostrarMensajeSesion(traducirErrorAmigable(respuesta.error, "entrar"));
    }

    return respuesta;
  }

  async function salir() {
    if (!clienteSupabase) {
      return { error: null };
    }

    mostrarMensajeSesion("");
    const respuesta = await clienteSupabase.auth.signOut();

    if (respuesta.error) {
      mostrarMensajeSesion(traducirErrorAmigable(respuesta.error, "salir"));
      return respuesta;
    }

    estadoActual.sesion = null;
    estadoActual.perfil = null;
    estadoActual.error = null;
    pintarCabeceraSesion();
    notificarCambio();
    return respuesta;
  }

  async function obtenerSesion() {
    if (!clienteSupabase) {
      return { data: { session: null }, error: null };
    }

    const respuesta = await clienteSupabase.auth.getSession();
    if (respuesta.error) {
      mostrarMensajeSesion(traducirErrorAmigable(respuesta.error, "sesion"));
      return { data: { session: null }, error: respuesta.error };
    }

    return respuesta;
  }

  /**
   * Lee la fila del usuario en la tabla `perfiles`.
   * El rol "pendiente" es un estado normal mientras el mentor aprueba la cuenta.
   */
  async function obtenerPerfil(sesionOpcional) {
    if (!clienteSupabase) {
      return { data: null, error: null };
    }

    let sesion = sesionOpcional;
    if (!sesion) {
      const resSesion = await obtenerSesion();
      sesion = resSesion.data ? resSesion.data.session : null;
    }

    if (!sesion || !sesion.user) {
      return { data: null, error: null };
    }

    const usuario = sesion.user;
    const metadatos = usuario.user_metadata || {};

    const respuesta = await clienteSupabase
      .from("perfiles")
      .select("id, usuario_github, nombre, avatar_url, rol")
      .eq("id", usuario.id)
      .maybeSingle();

    if (respuesta.error) {
      mostrarMensajeSesion(traducirErrorAmigable(respuesta.error, "perfil"));
      return { data: null, error: respuesta.error };
    }

    const fila = respuesta.data;
    const usuarioGithub =
      (fila && fila.usuario_github) ||
      metadatos.user_name ||
      metadatos.preferred_username ||
      "usuario";
    const nombre = (fila && fila.nombre) || metadatos.full_name || metadatos.name || usuarioGithub;
    const avatarUrl = (fila && fila.avatar_url) || metadatos.avatar_url || "";
    const rol = (fila && fila.rol) || "pendiente";

    const perfilNormalizado = {
      id: usuario.id,
      usuario_github: usuarioGithub,
      nombre: nombre,
      avatar_url: avatarUrl,
      rol: rol
    };

    return { data: perfilNormalizado, error: null };
  }

  function obtenerEstado() {
    return Object.assign({}, estadoActual);
  }

  function suscribirse(callback) {
    if (typeof callback === "function") {
      oyentes.push(callback);
    }
  }

  function notificarCambio() {
    const copia = obtenerEstado();
    oyentes.forEach(function (fn) {
      try {
        fn(copia);
      } catch (error) {
        // Evitamos que un error de un oyente detenga a los demás.
      }
    });

    if (typeof window.dispatchEvent === "function" && typeof window.CustomEvent === "function") {
      window.dispatchEvent(new window.CustomEvent("sesion:cambio", { detail: copia }));
    }
  }

  // ===========================================================================
  // Render de la cabecera común (Entrar con GitHub / Avatar + Rol + Salir)
  // ===========================================================================

  function obtenerInfoRol(rol) {
    if (rol === "mentor") {
      return { texto: "Mentor", clase: "rol-mentor" };
    }
    if (rol === "estudiante") {
      return { texto: "Estudiante", clase: "rol-estudiante" };
    }
    return { texto: "Pendiente de aprobación", clase: "rol-pendiente" };
  }

  function obtenerInicial(perfil) {
    const fuente = (perfil.nombre || perfil.usuario_github || "?").trim();
    return fuente ? fuente.charAt(0).toUpperCase() : "?";
  }

  function crearAvatarRespaldo(inicial) {
    const circulo = document.createElement("span");
    circulo.className = "sesion-avatar-inicial";
    circulo.setAttribute("aria-hidden", "true");
    circulo.textContent = inicial;
    return circulo;
  }

  function pintarCabeceraSesion() {
    const contenedor = document.getElementById("contenedor-sesion");
    if (!contenedor) {
      return;
    }

    if (estadoActual.sesion && estadoActual.perfil) {
      const perfil = estadoActual.perfil;
      const infoRol = obtenerInfoRol(perfil.rol);
      const inicial = obtenerInicial(perfil);
      const tieneAvatar = /^https?:\/\/.+/i.test(perfil.avatar_url || "");

      const avatarHtml = tieneAvatar
        ? `<img class="sesion-avatar" src="${escaparTexto(perfil.avatar_url)}" alt="Avatar de @${escaparTexto(perfil.usuario_github)}" width="32" height="32" referrerpolicy="no-referrer">`
        : `<span class="sesion-avatar-inicial" aria-hidden="true">${escaparTexto(inicial)}</span>`;

      contenedor.innerHTML = `
        <div class="sesion-usuario">
          <span class="sesion-avatar-marco">${avatarHtml}</span>
          <span class="sesion-handle">@${escaparTexto(perfil.usuario_github)}</span>
          <span class="sesion-rol-etiqueta ${infoRol.clase}">${escaparTexto(infoRol.texto)}</span>
          <button type="button" class="boton-salir" id="boton-salir-sesion">Salir</button>
        </div>
      `;

      // Si el avatar de GitHub falla al cargar, lo reemplazamos por un círculo con la inicial.
      const imgAvatar = contenedor.querySelector(".sesion-avatar");
      if (imgAvatar) {
        imgAvatar.addEventListener("error", function () {
          const marco = imgAvatar.parentNode;
          if (marco) {
            marco.innerHTML = "";
            marco.appendChild(crearAvatarRespaldo(inicial));
          }
        });
      }

      const botonSalir = document.getElementById("boton-salir-sesion");
      if (botonSalir) {
        botonSalir.addEventListener("click", function () {
          salir();
        });
      }

      // Mantenemos el indicador de guardado sincronizado con el estado real de la sesión.
      if (window.PROGRESO && typeof window.PROGRESO.actualizarIndicadorSync === "function") {
        window.PROGRESO.actualizarIndicadorSync();
      }
      return;
    }

    contenedor.innerHTML = `
      <button type="button" class="boton-github" id="boton-entrar-github">
        ${ICONO_GITHUB_SVG}
        <span>Entrar con GitHub</span>
      </button>
    `;

    const botonEntrar = document.getElementById("boton-entrar-github");
    if (botonEntrar) {
      botonEntrar.addEventListener("click", function () {
        entrarConGitHub();
      });
    }

    if (window.PROGRESO && typeof window.PROGRESO.actualizarIndicadorSync === "function") {
      window.PROGRESO.actualizarIndicadorSync();
    }
  }

  // ===========================================================================
  // Sincronización inicial y escucha de onAuthStateChange
  // ===========================================================================

  async function actualizarEstadoConSesion(sesion) {
    estadoActual.sesion = sesion || null;

    if (sesion && sesion.user) {
      const resPerfil = await obtenerPerfil(sesion);
      estadoActual.perfil = resPerfil.data;
      estadoActual.error = resPerfil.error;
    } else {
      estadoActual.perfil = null;
      estadoActual.error = null;
    }

    estadoActual.cargando = false;
    pintarCabeceraSesion();
    notificarCambio();
  }

  async function iniciar() {
    mostrarAvisoFileSiAplica();
    clienteSupabase = crearCliente();
    estadoActual.configurado = Boolean(clienteSupabase);

    // Pintamos de inmediato la cabecera para que no quede vacía mientras resuelve la sesión.
    pintarCabeceraSesion();

    const errorUrl = leerErrorOAuthEnUrl();
    if (errorUrl) {
      mostrarMensajeSesion(traducirErrorAmigable(errorUrl, "entrar"));
    }

    if (!clienteSupabase) {
      estadoActual.cargando = false;
      notificarCambio();
      return;
    }

    // 1. Dejamos que supabase-js procese la sesión de la URL (detectSessionInUrl).
    const resSesion = await obtenerSesion();
    const sesionInicial = resSesion.data ? resSesion.data.session : null;

    // 2. DESPUÉS de leer/intercambiar la sesión, limpiamos la URL sin recargar la página.
    limpiarUrlDespuesDeOAuth();

    await actualizarEstadoConSesion(sesionInicial);

    // 3. Escuchamos futuros cambios (inicio de sesión, cierre o renovación de token).
    clienteSupabase.auth.onAuthStateChange(function (evento, nuevaSesion) {
      if (evento === "SIGNED_IN") {
        limpiarUrlDespuesDeOAuth();
      }
      // Diferimos ligeramente la consulta a perfiles fuera del callback síncrono de auth.
      window.setTimeout(function () {
        actualizarEstadoConSesion(nuevaSesion);
      }, 0);
    });
  }

  window.SESION = {
    MENSAJE_FILE: MENSAJE_FILE,
    obtenerCliente: obtenerCliente,
    entrarConGitHub: entrarConGitHub,
    salir: salir,
    obtenerSesion: obtenerSesion,
    obtenerPerfil: obtenerPerfil,
    obtenerEstado: obtenerEstado,
    suscribirse: suscribirse,
    esEntornoFile: esEntornoFile,
    construirUrlActualLimpia: construirUrlActualLimpia
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
