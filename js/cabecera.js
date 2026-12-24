/**
 * ============================================================================
 * CABECERA UNIFICADA POR ROL, MENÚ DE USUARIO Y NAVEGACIÓN MÓVIL (js/cabecera.js)
 * ============================================================================
 *
 * Una sola fila de 64 px en escritorio:
 *   [logo + "Ruta Frontend"]  [navegación por rol]  ····  [sync] [🔔] [menú usuario ▾]
 *
 * - Navegación estricta por rol (el enlace "Mentor" / "Panel" NUNCA se pinta
 *   para quien no es mentor).
 * - Sin sesión: cero porcentajes ni textos de guardado; solo "Entrar con GitHub",
 *   botón de icono de tema y (solo en localhost/127.0.0.1) menú "⋯" con acceso
 *   de prueba local.
 * - Con sesión: menú de usuario accesible (aria-expanded, Esc, flechas) con
 *   nombre, @usuario, rol, progreso (solo estudiante), tema en 3 opciones
 *   (Claro / Oscuro / Según el sistema) y Salir.
 * - Progreso del estudiante en una barra fina de 3 px al borde inferior de la
 *   cabecera (role="progressbar", aria-label="Tu progreso en la ruta").
 * - Indicador de sincronización discreto: solo visible al guardar (spinner),
 *   ✓ efímero de 2 s, sin conexión o con error.
 * - Celular (< 768 px): [logo] ···· [🔔] [☰] abriendo un panel lateral accesible.
 */

(function () {
  const CLAVE_TEMA = "ruta_frontend_tema_v1";

  const ICONO_GITHUB_SVG =
    '<svg class="icono-github" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path fill="currentColor" d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.22-3.37-1.22-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"/>' +
    "</svg>";

  let menuUsuarioAbierto = false;
  let menuLocalAbierto = false;
  let drawerMovilAbierto = false;
  let pendientesMentorConteo = 0;
  let noLeidosEstudianteConteo = 0;
  let timerSyncFade = null;
  let ultimoMentorUidContado = null;
  let ultimoEstUidContado = null;

  function escapar(texto) {
    return String(texto === null || texto === undefined ? "" : texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function svgIconoHtml(id, tamano) {
    const t = tamano || 20;
    const clase = t === 16 ? "icono icono-sm" : "icono";
    return `<svg class="${clase}" width="${t}" height="${t}" aria-hidden="true"><use href="img/iconos.svg#${escapar(id)}"></use></svg>`;
  }

  // ===========================================================================
  // 1. Función pura: enlaces de navegación según el rol (los 4 estados)
  // ===========================================================================

  function enlacesPorRol(rol, paginaActual, pendientesMentor, noLeidosMensajes) {
    const p = paginaActual || "";
    const nPend = typeof pendientesMentor === "number" && pendientesMentor > 0 ? pendientesMentor : 0;
    const nMsg = typeof noLeidosMensajes === "number" && noLeidosMensajes > 0 ? noLeidosMensajes : 0;

    if (rol === "mentor") {
      return [
        { texto: "Inicio", href: "index.html", icono: "inicio", activo: p === "inicio" },
        {
          texto: "Panel",
          href: "mentor.html",
          icono: "bandeja",
          activo: p === "mentor",
          insignia: nPend
        },
        {
          texto: "Proyectos",
          href: "proyectos.html",
          icono: "martillo",
          activo: p === "proyectos" || p === "proyecto"
        },
        { texto: "Clases", href: "modulo.html?id=m0", icono: "libro", activo: p === "modulo" }
      ];
    }

    if (rol === "estudiante") {
      return [
        { texto: "Inicio", href: "index.html", icono: "inicio", activo: p === "inicio" },
        { texto: "Clases", href: "index.html#mapa", icono: "play", activo: p === "modulo" },
        {
          texto: "Proyectos",
          href: "proyectos.html",
          icono: "martillo",
          activo: p === "proyectos" || p === "proyecto"
        },
        {
          texto: "Mensajes",
          href: "mensajes.html",
          icono: "mensaje",
          activo: p === "mensajes",
          insignia: nMsg
        },
        {
          texto: "Competencias",
          href: "competencias.html",
          icono: "bandera",
          activo: p === "competencias"
        },
        { texto: "Bitácora", href: "bitacora.html", icono: "cuaderno", activo: p === "bitacora" }
      ];
    }

    // Sin sesión o pendiente: solo Inicio y Cómo funciona (jamás enlace Mentor)
    return [
      { texto: "Inicio", href: "index.html", icono: "inicio", activo: p === "inicio" },
      {
        texto: "Cómo funciona",
        href: "modulo.html?id=m0&clase=m0-c00",
        icono: "libro",
        activo: p === "modulo"
      }
    ];
  }

  // ===========================================================================
  // 2. Tema en 3 opciones: Claro / Oscuro / Según el sistema
  // ===========================================================================

  function obtenerPreferenciaTema() {
    try {
      const guardado = window.localStorage && window.localStorage.getItem(CLAVE_TEMA);
      if (guardado === "claro" || guardado === "oscuro") {
        return guardado;
      }
    } catch (error) {
      // Sin localStorage seguimos el tema del sistema.
    }
    return "sistema";
  }

  function obtenerTemaEfectivo() {
    const pref = obtenerPreferenciaTema();
    if (pref === "claro" || pref === "oscuro") {
      return pref;
    }
    const oscuroSistema =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    return oscuroSistema ? "oscuro" : "claro";
  }

  function aplicarPreferenciaTema(modo) {
    if (modo === "claro" || modo === "oscuro") {
      document.documentElement.setAttribute("data-tema", modo);
      try {
        if (window.localStorage) {
          window.localStorage.setItem(CLAVE_TEMA, modo);
        }
      } catch (error) {
        // Ignoramos si localStorage está bloqueado.
      }
    } else {
      document.documentElement.removeAttribute("data-tema");
      try {
        if (window.localStorage) {
          window.localStorage.removeItem(CLAVE_TEMA);
        }
      } catch (error) {
        // Ignoramos si localStorage está bloqueado.
      }
    }
    pintar();
  }

  function alternarTemaRapido() {
    const actual = obtenerTemaEfectivo();
    aplicarPreferenciaTema(actual === "oscuro" ? "claro" : "oscuro");
  }

  // ===========================================================================
  // 3. Barra fina de progreso (3 px) e indicador de sincronización discreto
  // ===========================================================================

  function obtenerPorcentajeEstudiante() {
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (!window.ACCESO || !window.ACCESO.esEstudiante(estadoSesion)) {
      return null;
    }
    if (!window.RUTA || !window.PROGRESO) {
      return 0;
    }
    const datos =
      window.APP && typeof window.APP.obtenerEstadoProgreso === "function"
        ? window.APP.obtenerEstadoProgreso()
        : window.PROGRESO.cargar();
    return window.PROGRESO.calcularAvanceGlobal(window.RUTA.modulos, datos).porcentaje;
  }

  function actualizarBarraProgresoFina() {
    const barra = document.getElementById("barra-progreso-cabecera-fino");
    if (!barra) {
      return;
    }
    const pct = obtenerPorcentajeEstudiante();
    if (pct === null) {
      barra.hidden = true;
      barra.innerHTML = "";
      barra.removeAttribute("role");
      return;
    }
    barra.hidden = false;
    barra.setAttribute("role", "progressbar");
    barra.setAttribute("aria-label", "Tu progreso en la ruta");
    barra.setAttribute("aria-valuemin", "0");
    barra.setAttribute("aria-valuemax", "100");
    barra.setAttribute("aria-valuenow", String(pct));
    barra.innerHTML = `<div class="barra-cabecera-fino-relleno" style="width: ${pct}%;"></div>`;
  }

  /**
   * Indicador discreto junto a la campana:
   * - "guardando": spinner pequeño
   * - "guardado": ✓ que se desvanece a los 2 s (en reposo no se muestra nada)
   * - "offline" / "error": icono de alerta con etiqueta
   * - "local" / sin permiso: oculto
   */
  function actualizarEstadoSyncDiscreto(estadoClave) {
    const el = document.getElementById("indicador-sync-discreto");
    if (!el) {
      return;
    }
    if (timerSyncFade) {
      window.clearTimeout(timerSyncFade);
      timerSyncFade = null;
    }

    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const esEstudiante = window.ACCESO && window.ACCESO.esEstudiante(estadoSesion);
    if (!esEstudiante || !estadoClave || estadoClave === "local" || estadoClave === "idle") {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }

    if (estadoClave === "guardando") {
      el.hidden = false;
      el.className = "sync-discreto sync-discreto-guardando";
      el.setAttribute("aria-label", "Guardando cambios");
      el.innerHTML = '<span class="spinner-mini" aria-hidden="true"></span>';
      return;
    }

    if (estadoClave === "offline" || estadoClave === "error") {
      el.hidden = false;
      el.className = "sync-discreto sync-discreto-aviso";
      el.setAttribute(
        "aria-label",
        estadoClave === "offline" ? "Sin conexión: se guardará al reconectar" : "Error al guardar"
      );
      el.innerHTML = svgIconoHtml("alerta", 16);
      return;
    }

    if (estadoClave === "guardado") {
      el.hidden = false;
      el.className = "sync-discreto sync-discreto-ok";
      el.setAttribute("aria-label", "Guardado en la nube");
      el.innerHTML = svgIconoHtml("check-circle", 16);
      timerSyncFade = window.setTimeout(function () {
        el.hidden = true;
        el.innerHTML = "";
      }, 2000);
    }
  }

  // ===========================================================================
  // 4. Render principal de la cabecera
  // ===========================================================================

  function obtenerPaginaActual() {
    const main = document.getElementById("contenido-principal");
    return main ? main.getAttribute("data-pagina") || "" : "";
  }

  function obtenerInfoRol(rol) {
    if (rol === "mentor") return { texto: "Mentor", clase: "rol-mentor" };
    if (rol === "estudiante") return { texto: "Estudiante", clase: "rol-estudiante" };
    return { texto: "Pendiente de aprobación", clase: "rol-pendiente" };
  }

  function construirAvatarUsuarioHtml(perfil) {
    const alias =
      window.SESION && typeof window.SESION.obtenerAliasPerfil === "function"
        ? window.SESION.obtenerAliasPerfil(perfil, perfil && perfil.email)
        : (perfil && (perfil.usuario_github || perfil.nombre)) || "Estudiante";
    const inicial = ((alias || "?").trim().charAt(0) || "?").toUpperCase();
    const tieneUrl = /^https?:\/\/.+/i.test((perfil && perfil.avatar_url) || "");
    if (!tieneUrl) {
      return `<span class="sesion-avatar-inicial" aria-hidden="true">${escapar(inicial)}</span>`;
    }
    return `<img class="sesion-avatar" src="${escapar(perfil.avatar_url)}" alt="Avatar de @${escapar(alias)}" width="32" height="32" referrerpolicy="no-referrer" data-inicial="${escapar(inicial)}">`;
  }

  function pintarNavegacion(rol) {
    const lista = document.getElementById("nav-principal-lista");
    if (!lista) {
      return;
    }
    const enlaces = enlacesPorRol(rol, obtenerPaginaActual(), pendientesMentorConteo, noLeidosEstudianteConteo);
    lista.innerHTML = enlaces
      .map(function (item) {
        const etiquetaInsignia =
          item.texto === "Mensajes"
            ? item.insignia + " mensajes sin leer"
            : item.insignia + " por revisar";
        const insigniaHtml =
          item.insignia && item.insignia > 0
            ? `<span class="nav-insignia" aria-label="${etiquetaInsignia}">${item.insignia > 9 ? "9+" : item.insignia}</span>`
            : "";
        return `
          <li>
            <a class="nav-enlace" href="${escapar(item.href)}"${item.activo ? ' aria-current="page"' : ""}>
              <span>${escapar(item.texto)}</span>${insigniaHtml}
            </a>
          </li>
        `;
      })
      .join("");
  }

  function construirSelectorTema3Html() {
    const pref = obtenerPreferenciaTema();
    const opciones = [
      { id: "claro", texto: "Claro", icono: "sol" },
      { id: "oscuro", texto: "Oscuro", icono: "luna" },
      { id: "sistema", texto: "Según el sistema", icono: "monitor" }
    ];
    return `
      <div class="menu-usuario-tema" role="group" aria-label="Tema de la interfaz">
        <span class="menu-usuario-subtitulo">Tema</span>
        <div class="selector-tema-tres">
          ${opciones
            .map(function (o) {
              const act = pref === o.id;
              return `<button type="button" class="boton-tema-opcion${act ? " boton-tema-opcion-activo" : ""}" data-elegir-tema="${o.id}" aria-pressed="${act ? "true" : "false"}">${svgIconoHtml(o.icono, 16)}<span>${o.texto}</span></button>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function crearEl(tag, opciones) {
    const el = document.createElement(tag);
    if (!opciones) return el;
    if (opciones.id) el.id = opciones.id;
    if (opciones.className) el.className = opciones.className;
    if (opciones.type) el.setAttribute("type", opciones.type);
    if (opciones.text !== undefined) el.textContent = opciones.text;
    if (opciones.html !== undefined) el.innerHTML = opciones.html;
    if (opciones.hidden) el.hidden = true;
    if (opciones.attrs) {
      Object.keys(opciones.attrs).forEach(function (k) {
        if (opciones.attrs[k] !== null && opciones.attrs[k] !== undefined) {
          el.setAttribute(k, String(opciones.attrs[k]));
        }
      });
    }
    return el;
  }

  function crearAvatarElemento(perfil, alias) {
    const inicial = ((alias || "?").trim().charAt(0) || "?").toUpperCase();
    const tieneUrl = /^https?:\/\/.+/i.test((perfil && perfil.avatar_url) || "");
    if (!tieneUrl) {
      return crearEl("span", {
        className: "sesion-avatar-inicial",
        text: inicial,
        attrs: { "aria-hidden": "true" }
      });
    }
    const img = crearEl("img", {
      className: "sesion-avatar",
      attrs: {
        src: perfil.avatar_url,
        alt: "Avatar de @" + alias,
        width: "32",
        height: "32",
        referrerpolicy: "no-referrer",
        "data-inicial": inicial
      }
    });
    img.addEventListener("error", function () {
      const marco = img.parentNode;
      if (marco) {
        marco.textContent = "";
        marco.appendChild(
          crearEl("span", {
            className: "sesion-avatar-inicial",
            text: inicial,
            attrs: { "aria-hidden": "true" }
          })
        );
      }
    });
    return img;
  }

  function crearSelectorTema3Elemento() {
    const pref = obtenerPreferenciaTema();
    const opciones = [
      { id: "claro", texto: "Claro", icono: "sol" },
      { id: "oscuro", texto: "Oscuro", icono: "luna" },
      { id: "sistema", texto: "Según el sistema", icono: "monitor" }
    ];
    const grupo = crearEl("div", {
      className: "menu-usuario-tema",
      attrs: { role: "group", "aria-label": "Tema de la interfaz" }
    });
    grupo.appendChild(crearEl("span", { className: "menu-usuario-subtitulo", text: "Tema" }));
    const barra = crearEl("div", { className: "selector-tema-tres" });
    opciones.forEach(function (o) {
      const act = pref === o.id;
      const btn = crearEl("button", {
        type: "button",
        className: "boton-tema-opcion" + (act ? " boton-tema-opcion-activo" : ""),
        attrs: { "data-elegir-tema": o.id, "aria-pressed": act ? "true" : "false" }
      });
      const ic = crearEl("span", { html: svgIconoHtml(o.icono, 16) });
      const lb = crearEl("span", { text: o.texto });
      btn.appendChild(ic);
      btn.appendChild(lb);
      btn.addEventListener("click", function () {
        aplicarPreferenciaTema(o.id);
      });
      barra.appendChild(btn);
    });
    grupo.appendChild(barra);
    return grupo;
  }

  function pintarZonaDerecha(estadoSesion, rol) {
    const contenedor = document.getElementById("contenedor-sesion");
    if (!contenedor) {
      return;
    }

    contenedor.textContent = "";
    const tieneSesion = Boolean(estadoSesion && estadoSesion.sesion && estadoSesion.perfil);
    const temaEfectivo = obtenerTemaEfectivo();
    const esLocal =
      window.SESION &&
      typeof window.SESION.esEntornoLocal === "function" &&
      window.SESION.esEntornoLocal();

    if (!tieneSesion) {
      const acciones = crearEl("div", { className: "cabecera-acciones-anon" });

      const btnGithub = crearEl("button", {
        id: "boton-entrar-github",
        type: "button",
        className: "boton-github"
      });
      btnGithub.appendChild(crearEl("span", { html: ICONO_GITHUB_SVG }));
      btnGithub.appendChild(crearEl("span", { text: "Entrar con GitHub" }));
      btnGithub.addEventListener("click", function () {
        if (window.SESION) window.SESION.entrarConGitHub();
      });
      acciones.appendChild(btnGithub);

      if (esLocal) {
        const wrapLocal = crearEl("div", { className: "menu-local-wrap" });
        const btnLocal = crearEl("button", {
          id: "boton-menu-local",
          type: "button",
          className: "boton-icono",
          attrs: {
            "aria-label": "Opciones de prueba local",
            "aria-expanded": menuLocalAbierto ? "true" : "false",
            "aria-controls": "popover-login-prueba"
          }
        });
        btnLocal.appendChild(crearEl("span", { html: svgIconoHtml("elipsis", 20) }));

        const popLocal = crearEl("div", {
          id: "popover-login-prueba",
          className: "popover-menu popover-local",
          hidden: !menuLocalAbierto
        });
        popLocal.appendChild(
          crearEl("p", {
            className: "menu-usuario-subtitulo",
            text: "🧪 Entrar con usuario de prueba"
          })
        );

        const formPrueba = crearEl("form", { id: "formulario-login-prueba" });
        const gCorreo = crearEl("div", { className: "campo-grupo" });
        gCorreo.appendChild(crearEl("label", { className: "campo-ayuda", text: "Correo", attrs: { for: "prueba-correo" } }));
        const inputCorreo = crearEl("input", {
          id: "prueba-correo",
          type: "email",
          className: "campo-texto",
          attrs: { autocomplete: "username", required: "required", placeholder: "estudiante@prueba.co" }
        });
        gCorreo.appendChild(inputCorreo);

        const gPass = crearEl("div", { className: "campo-grupo" });
        gPass.appendChild(crearEl("label", { className: "campo-ayuda", text: "Contraseña", attrs: { for: "prueba-contrasena" } }));
        const inputPass = crearEl("input", {
          id: "prueba-contrasena",
          type: "password",
          className: "campo-texto",
          attrs: { autocomplete: "current-password", required: "required" }
        });
        gPass.appendChild(inputPass);

        const btnEnviar = crearEl("button", {
          id: "boton-enviar-prueba",
          type: "submit",
          className: "boton boton-primario",
          text: "Entrar"
        });
        const estadoEl = crearEl("div", {
          id: "estado-login-prueba",
          className: "error-campo-inline",
          attrs: { "aria-live": "polite" }
        });

        formPrueba.appendChild(gCorreo);
        formPrueba.appendChild(gPass);
        formPrueba.appendChild(btnEnviar);
        formPrueba.appendChild(estadoEl);
        formPrueba.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          const correoVal = inputCorreo.value || "";
          const passVal = inputPass.value || "";
          btnEnviar.disabled = true;
          estadoEl.textContent = "";
          const res = await window.SESION.entrarComoPrueba(correoVal, passVal);
          inputPass.value = "";
          btnEnviar.disabled = false;
          if (res.error) {
            estadoEl.textContent = res.error.message || "No se pudo iniciar sesión.";
          } else {
            menuLocalAbierto = false;
          }
        });
        popLocal.appendChild(formPrueba);

        btnLocal.addEventListener("click", function (ev) {
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          menuLocalAbierto = !menuLocalAbierto;
          popLocal.hidden = !menuLocalAbierto;
          btnLocal.setAttribute("aria-expanded", menuLocalAbierto ? "true" : "false");
          if (menuLocalAbierto && typeof inputCorreo.focus === "function") {
            inputCorreo.focus();
          }
        });

        wrapLocal.appendChild(btnLocal);
        wrapLocal.appendChild(popLocal);
        acciones.appendChild(wrapLocal);
      }

      const btnTema = crearEl("button", {
        id: "boton-tema-icono",
        type: "button",
        className: "boton-icono",
        attrs: {
          "aria-label": temaEfectivo === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro",
          "aria-pressed": temaEfectivo === "oscuro" ? "true" : "false"
        }
      });
      btnTema.appendChild(
        crearEl("span", { html: svgIconoHtml(temaEfectivo === "oscuro" ? "sol" : "luna", 20) })
      );
      btnTema.addEventListener("click", alternarTemaRapido);
      acciones.appendChild(btnTema);

      const btnMovil = crearEl("button", {
        id: "boton-menu-movil",
        type: "button",
        className: "boton-icono solo-movil-cabecera",
        attrs: {
          "aria-label": "Abrir menú de navegación",
          "aria-expanded": drawerMovilAbierto ? "true" : "false",
          "aria-controls": "drawer-cabecera-movil"
        }
      });
      btnMovil.appendChild(crearEl("span", { html: svgIconoHtml("menu", 20) }));
      btnMovil.addEventListener("click", function () {
        drawerMovilAbierto = !drawerMovilAbierto;
        pintar();
      });
      acciones.appendChild(btnMovil);

      contenedor.appendChild(acciones);
      return;
    }

    const perfil = estadoSesion.perfil;
    const infoRol = obtenerInfoRol(perfil.rol);
    const alias =
      window.SESION && typeof window.SESION.obtenerAliasPerfil === "function"
        ? window.SESION.obtenerAliasPerfil(perfil, perfil.email)
        : perfil.usuario_github || perfil.nombre || "Estudiante";
    const pctEst = obtenerPorcentajeEstudiante();

    const wrap = crearEl("div", { className: "menu-usuario-wrap" });
    const btnMenu = crearEl("button", {
      id: "boton-menu-usuario",
      type: "button",
      className: "boton-menu-usuario",
      attrs: {
        "aria-expanded": menuUsuarioAbierto ? "true" : "false",
        "aria-haspopup": "menu",
        "aria-controls": "desplegable-usuario"
      }
    });
    const marcoAvatar = crearEl("span", { className: "sesion-avatar-marco" });
    marcoAvatar.appendChild(crearAvatarElemento(perfil, alias));
    btnMenu.appendChild(marcoAvatar);
    btnMenu.appendChild(crearEl("span", { className: "sesion-handle", text: "@" + alias }));
    btnMenu.appendChild(crearEl("span", { html: svgIconoHtml("chevron-down", 16) }));

    const panel = crearEl("div", {
      id: "desplegable-usuario",
      className: "popover-menu menu-usuario-panel",
      hidden: !menuUsuarioAbierto,
      attrs: { role: "menu" }
    });

    const identidad = crearEl("div", { className: "menu-usuario-identidad" });
    identidad.appendChild(crearEl("strong", { text: perfil.nombre || alias }));
    identidad.appendChild(crearEl("span", { className: "campo-ayuda", text: "@" + alias }));
    identidad.appendChild(
      crearEl("span", { className: "sesion-rol-etiqueta " + infoRol.clase, text: infoRol.texto })
    );
    panel.appendChild(identidad);

    if (pctEst !== null) {
      const bloqueProg = crearEl("div", { className: "menu-usuario-progreso" });
      const filaProg = crearEl("div", { className: "menu-usuario-progreso-fila" });
      filaProg.appendChild(crearEl("span", { text: "Tu progreso: " + pctEst + " %" }));
      const barraProg = crearEl("div", {
        className: "barra-progreso",
        attrs: {
          role: "progressbar",
          "aria-label": "Tu progreso en la ruta",
          "aria-valuenow": String(pctEst),
          "aria-valuemin": "0",
          "aria-valuemax": "100"
        }
      });
      const relleno = crearEl("div", { className: "barra-progreso-relleno" });
      relleno.style.width = pctEst + "%";
      barraProg.appendChild(relleno);
      bloqueProg.appendChild(filaProg);
      bloqueProg.appendChild(barraProg);
      panel.appendChild(bloqueProg);
    }

    panel.appendChild(crearSelectorTema3Elemento());

    const pie = crearEl("div", { className: "menu-usuario-pie" });
    const btnSalir = crearEl("button", {
      id: "boton-salir-sesion",
      type: "button",
      className: "boton-menu-salir",
      attrs: { role: "menuitem" }
    });
    btnSalir.appendChild(crearEl("span", { html: svgIconoHtml("salir", 16) }));
    btnSalir.appendChild(crearEl("span", { text: "Salir" }));
    btnSalir.addEventListener("click", function () {
      menuUsuarioAbierto = false;
      if (window.SESION) window.SESION.salir();
    });
    pie.appendChild(btnSalir);
    panel.appendChild(pie);

    btnMenu.addEventListener("click", function (ev) {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      menuUsuarioAbierto = !menuUsuarioAbierto;
      panel.hidden = !menuUsuarioAbierto;
      btnMenu.setAttribute("aria-expanded", menuUsuarioAbierto ? "true" : "false");
      if (menuUsuarioAbierto) {
        const primerBtn = panel.querySelector("button");
        if (primerBtn && typeof primerBtn.focus === "function") primerBtn.focus();
      }
    });

    const btnMovil = crearEl("button", {
      id: "boton-menu-movil",
      type: "button",
      className: "boton-icono solo-movil-cabecera",
      attrs: {
        "aria-label": "Abrir menú de navegación",
        "aria-expanded": drawerMovilAbierto ? "true" : "false",
        "aria-controls": "drawer-cabecera-movil"
      }
    });
    btnMovil.appendChild(crearEl("span", { html: svgIconoHtml("menu", 20) }));
    btnMovil.addEventListener("click", function () {
      drawerMovilAbierto = !drawerMovilAbierto;
      pintar();
    });

    wrap.appendChild(btnMenu);
    wrap.appendChild(panel);
    wrap.appendChild(btnMovil);
    contenedor.appendChild(wrap);
  }

  function pintarDrawerMovil(estadoSesion, rol) {
    let drawer = document.getElementById("drawer-cabecera-movil");
    let backdrop = document.getElementById("backdrop-cabecera-movil");

    if (!drawerMovilAbierto) {
      if (drawer && drawer.parentNode) drawer.parentNode.removeChild(drawer);
      if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      return;
    }

    if (!backdrop && document.body) {
      backdrop = document.createElement("div");
      backdrop.id = "backdrop-cabecera-movil";
      backdrop.className = "drawer-movil-backdrop";
      backdrop.addEventListener("click", function () {
        drawerMovilAbierto = false;
        pintar();
      });
      document.body.appendChild(backdrop);
    }

    if (!drawer && document.body) {
      drawer = document.createElement("aside");
      drawer.id = "drawer-cabecera-movil";
      drawer.className = "drawer-cabecera-movil";
      drawer.setAttribute("aria-label", "Menú principal móvil");
      document.body.appendChild(drawer);
    }
    if (!drawer) return;

    const enlaces = enlacesPorRol(rol, obtenerPaginaActual(), pendientesMentorConteo, noLeidosEstudianteConteo);
    const navHtml = enlaces
      .map(function (item) {
        const insHtml =
          item.insignia && item.insignia > 0
            ? `<span class="nav-insignia" style="margin-left:auto;">${item.insignia > 9 ? "9+" : item.insignia}</span>`
            : "";
        return `<li><a class="drawer-nav-enlace" href="${escapar(item.href)}"${item.activo ? ' aria-current="page"' : ""}>${svgIconoHtml(item.icono, 20)}<span>${escapar(item.texto)}</span>${insHtml}</a></li>`;
      })
      .join("");

    const tieneSesion = Boolean(estadoSesion && estadoSesion.sesion && estadoSesion.perfil);
    const pieHtml = tieneSesion
      ? `<button type="button" class="boton boton-secundario" id="boton-salir-movil" style="width:100%;">${svgIconoHtml("salir", 16)}<span>Salir</span></button>`
      : `<button type="button" class="boton-github" id="boton-entrar-movil" style="width:100%; justify-content:center;">${ICONO_GITHUB_SVG}<span>Entrar con GitHub</span></button>`;

    drawer.innerHTML = `
      <div class="drawer-movil-cabecera">
        <strong>Ruta Frontend</strong>
        <button type="button" id="boton-cerrar-drawer-movil" class="boton-icono" aria-label="Cerrar menú">${svgIconoHtml("x", 20)}</button>
      </div>
      <nav aria-label="Navegación móvil">
        <ul class="drawer-nav-lista">${navHtml}</ul>
      </nav>
      <div class="drawer-movil-pie">
        ${construirSelectorTema3Html()}
        ${pieHtml}
      </div>
    `;

    const btnCerrar = document.getElementById("boton-cerrar-drawer-movil");
    if (btnCerrar) {
      btnCerrar.addEventListener("click", function () {
        drawerMovilAbierto = false;
        pintar();
      });
    }
    drawer.querySelectorAll("[data-elegir-tema]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        aplicarPreferenciaTema(btn.getAttribute("data-elegir-tema"));
      });
    });
    const btnSalirM = document.getElementById("boton-salir-movil");
    if (btnSalirM) {
      btnSalirM.addEventListener("click", function () {
        drawerMovilAbierto = false;
        pintar();
        if (window.SESION) window.SESION.salir();
      });
    }
    const btnEntrarM = document.getElementById("boton-entrar-movil");
    if (btnEntrarM) {
      btnEntrarM.addEventListener("click", function () {
        drawerMovilAbierto = false;
        if (window.SESION) window.SESION.entrarConGitHub();
      });
    }
  }

  async function cargarInsigniaMentorSiAplica(estadoSesion) {
    if (!window.ACCESO || !window.ACCESO.esMentor(estadoSesion)) {
      pendientesMentorConteo = 0;
      ultimoMentorUidContado = null;
      return;
    }
    const uid = estadoSesion.sesion && estadoSesion.sesion.user ? estadoSesion.sesion.user.id : null;
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!uid || !cliente || ultimoMentorUidContado === uid) {
      return;
    }
    ultimoMentorUidContado = uid;
    const res = await cliente
      .from("entregas")
      .select("modulo_id, estado")
      .eq("estado", "enviada");
    if (!res.error && Array.isArray(res.data)) {
      pendientesMentorConteo = res.data.length;
      pintarNavegacion("mentor");
    }
  }

  async function cargarInsigniaMensajesEstudianteSiAplica(estadoSesion) {
    if (!window.ACCESO || !window.ACCESO.esEstudiante(estadoSesion)) {
      noLeidosEstudianteConteo = 0;
      ultimoEstUidContado = null;
      return;
    }
    const uid = estadoSesion.sesion && estadoSesion.sesion.user ? estadoSesion.sesion.user.id : null;
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!uid || !cliente || ultimoEstUidContado === uid) {
      return;
    }
    ultimoEstUidContado = uid;
    const resultados = await Promise.all([
      cliente
        .from("mensajes_entrega")
        .select("estudiante_id, modulo_id, autor_id, creado_en")
        .eq("estudiante_id", uid),
      cliente
        .from("lecturas_entrega")
        .select("estudiante_id, modulo_id, leido_hasta")
        .eq("usuario_id", uid)
    ]);
    const resMsg = resultados[0];
    const resLec = resultados[1];
    if (resMsg.error || !Array.isArray(resMsg.data)) {
      return;
    }
    const lecturasMapa = {};
    (Array.isArray(resLec.data) ? resLec.data : []).forEach(function (l) {
      lecturasMapa[l.modulo_id] = l.leido_hasta;
    });
    let total = 0;
    resMsg.data.forEach(function (m) {
      if (m.autor_id === uid) return;
      const lh = lecturasMapa[m.modulo_id];
      if (!lh || Date.parse(m.creado_en || 0) > Date.parse(lh)) {
        total += 1;
      }
    });
    noLeidosEstudianteConteo = total;
    pintarNavegacion("estudiante");
  }

  function actualizarInsigniaMensajes(cantidad) {
    noLeidosEstudianteConteo = typeof cantidad === "number" && cantidad > 0 ? Math.floor(cantidad) : 0;
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const rol = window.ACCESO ? window.ACCESO.obtenerRol(estadoSesion) : "sin_sesion";
    pintarNavegacion(rol);
  }

  function pintar() {
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const rol = window.ACCESO ? window.ACCESO.obtenerRol(estadoSesion) : "sin_sesion";
    pintarNavegacion(rol);
    pintarZonaDerecha(estadoSesion, rol);
    actualizarBarraProgresoFina();
    pintarDrawerMovil(estadoSesion, rol);
  }

  function iniciar() {
    // Aplicamos preferencia de tema guardada o según sistema
    const pref = obtenerPreferenciaTema();
    if (pref === "claro" || pref === "oscuro") {
      document.documentElement.setAttribute("data-tema", pref);
    } else {
      document.documentElement.removeAttribute("data-tema");
    }

    pintar();

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function (estado) {
        menuUsuarioAbierto = false;
        menuLocalAbierto = false;
        pintar();
        cargarInsigniaMentorSiAplica(estado);
        cargarInsigniaMensajesEstudianteSiAplica(estado);
      });
      const estadoInit = window.SESION.obtenerEstado();
      cargarInsigniaMentorSiAplica(estadoInit);
      cargarInsigniaMensajesEstudianteSiAplica(estadoInit);
    }

    if (window.PROGRESO && typeof window.PROGRESO.suscribirseSincronizacion === "function") {
      window.PROGRESO.suscribirseSincronizacion(function () {
        actualizarBarraProgresoFina();
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (!ev) return;
      if (ev.key === "Escape") {
        let cerroAlgo = false;
        if (menuUsuarioAbierto) {
          menuUsuarioAbierto = false;
          cerroAlgo = true;
          const btn = document.getElementById("boton-menu-usuario");
          const panel = document.getElementById("desplegable-usuario");
          if (panel) panel.hidden = true;
          if (btn) {
            btn.setAttribute("aria-expanded", "false");
            if (typeof btn.focus === "function") btn.focus();
          }
        }
        if (menuLocalAbierto) {
          menuLocalAbierto = false;
          cerroAlgo = true;
          const pop = document.getElementById("popover-login-prueba");
          const btnL = document.getElementById("boton-menu-local");
          if (pop) pop.hidden = true;
          if (btnL) {
            btnL.setAttribute("aria-expanded", "false");
            if (typeof btnL.focus === "function") btnL.focus();
          }
        }
        if (drawerMovilAbierto) {
          drawerMovilAbierto = false;
          cerroAlgo = true;
          pintar();
        }
        if (cerroAlgo && typeof ev.preventDefault === "function") {
          ev.preventDefault();
        }
        return;
      }

      if (menuUsuarioAbierto && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
        const panel = document.getElementById("desplegable-usuario");
        if (!panel) return;
        const botones = Array.from(panel.querySelectorAll("button:not([disabled])"));
        if (botones.length === 0) return;
        const idx = botones.indexOf(document.activeElement);
        const sig =
          ev.key === "ArrowDown"
            ? (idx + 1) % botones.length
            : (idx - 1 + botones.length) % botones.length;
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (typeof botones[sig].focus === "function") botones[sig].focus();
      }
    });

    document.addEventListener("click", function (ev) {
      if (menuUsuarioAbierto) {
        const cont = document.getElementById("contenedor-sesion");
        if (cont && ev && ev.target && typeof cont.contains === "function" && !cont.contains(ev.target)) {
          menuUsuarioAbierto = false;
          const panel = document.getElementById("desplegable-usuario");
          const btn = document.getElementById("boton-menu-usuario");
          if (panel) panel.hidden = true;
          if (btn) btn.setAttribute("aria-expanded", "false");
        }
      }
      if (menuLocalAbierto) {
        const cont = document.getElementById("contenedor-sesion");
        if (cont && ev && ev.target && typeof cont.contains === "function" && !cont.contains(ev.target)) {
          menuLocalAbierto = false;
          const pop = document.getElementById("popover-login-prueba");
          const btnL = document.getElementById("boton-menu-local");
          if (pop) pop.hidden = true;
          if (btnL) btnL.setAttribute("aria-expanded", "false");
        }
      }
    });
  }

  window.CABECERA = {
    enlacesPorRol: enlacesPorRol,
    obtenerPreferenciaTema: obtenerPreferenciaTema,
    obtenerTemaEfectivo: obtenerTemaEfectivo,
    aplicarPreferenciaTema: aplicarPreferenciaTema,
    actualizarBarraProgresoFina: actualizarBarraProgresoFina,
    actualizarEstadoSyncDiscreto: actualizarEstadoSyncDiscreto,
    actualizarInsigniaMensajes: actualizarInsigniaMensajes,
    svgIconoHtml: svgIconoHtml,
    pintar: pintar
  };

  iniciar();
})();
