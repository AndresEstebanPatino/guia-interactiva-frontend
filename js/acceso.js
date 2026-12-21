/**
 * Control de acceso en interfaz según el rol del usuario.
 *
 * IMPORTANTE (lección de seguridad web para el estudiante):
 * El candado 🔒 que ves en la portada y en los módulos m1 a m7 es solo una
 * ayuda de navegación y motivación: el contenido de `data/ruta.js` es público
 * porque esta página es un sitio estático servido al navegador.
 * Lo que de verdad está protegido (tu progreso en la nube, tus entregas, las
 * evaluaciones del mentor y las soluciones de referencia) vive en Supabase y
 * está resguardado por las políticas RLS (Row Level Security) de la base de datos.
 */

(function () {
  function escapar(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function obtenerEstadoSesion() {
    if (window.SESION && typeof window.SESION.obtenerEstado === "function") {
      return window.SESION.obtenerEstado();
    }
    return {
      cargando: false,
      configurado: false,
      esFile: window.location && window.location.protocol === "file:",
      sesion: null,
      perfil: null,
      error: null
    };
  }

  function obtenerRol(estadoOpcional) {
    const estado = estadoOpcional || obtenerEstadoSesion();
    if (!estado || !estado.sesion || !estado.perfil) {
      return "sin_sesion";
    }
    return estado.perfil.rol || "pendiente";
  }

  function tieneAccesoCompleto(estadoOpcional) {
    const rol = obtenerRol(estadoOpcional);
    return rol === "estudiante" || rol === "mentor";
  }

  /**
   * Regla central de permisos de escritura:
   * Solo el rol "estudiante" guarda progreso personal en la ruta.
   * Sin sesión, rol "pendiente" y rol "mentor" nunca escriben en progreso.
   */
  function puedeGuardarProgreso(estadoOpcional) {
    if (estadoOpcional === null) {
      return false;
    }
    const rol = obtenerRol(estadoOpcional);
    return rol === "estudiante";
  }

  function esEstudiante(estadoOpcional) {
    return obtenerRol(estadoOpcional) === "estudiante";
  }

  function construirAvisoSoloLectura(estadoOpcional) {
    if (puedeGuardarProgreso(estadoOpcional)) {
      return "";
    }
    const rol = obtenerRol(estadoOpcional);
    if (rol === "pendiente") {
      return `
        <div class="aviso-solo-lectura" role="status">
          <span>⏳ Tu mentor tiene que aprobar tu cuenta</span>
        </div>
      `;
    }
    return `
      <div class="aviso-solo-lectura" role="status">
        <span>🔒 Entra con GitHub para guardar tu progreso</span>
        <button type="button" class="boton-github" data-entrar-github="true">
          Entrar con GitHub
        </button>
      </div>
    `;
  }

  function puedeVerModulo(moduloId, estadoOpcional) {
    if (moduloId === "m0") {
      return true;
    }
    return tieneAccesoCompleto(estadoOpcional);
  }

  function esMentor(estadoOpcional) {
    return obtenerRol(estadoOpcional) === "mentor";
  }

  function construirAvatarGrandeHtml(perfil) {
    const inicial = ((perfil.nombre || perfil.usuario_github || "?").trim().charAt(0) || "?").toUpperCase();
    const tieneUrl = /^https?:\/\/.+/i.test(perfil.avatar_url || "");
    if (!tieneUrl) {
      return `<span class="pendiente-avatar-inicial" aria-hidden="true">${escapar(inicial)}</span>`;
    }
    return `<img class="pendiente-avatar" src="${escapar(perfil.avatar_url)}" alt="Avatar de @${escapar(perfil.usuario_github)}" width="64" height="64" referrerpolicy="no-referrer" data-inicial="${escapar(inicial)}">`;
  }

  /**
   * Conecta el respaldo circular con inicial a cualquier avatar grande que falle al cargar,
   * y conecta cualquier botón [data-entrar-github] dentro de un contenedor.
   */
  function conectarAccionesAcceso(contenedor) {
    if (!contenedor) {
      return;
    }

    contenedor.querySelectorAll(".pendiente-avatar").forEach(function (img) {
      img.addEventListener("error", function () {
        const inicial = img.getAttribute("data-inicial") || "?";
        const marco = img.parentNode;
        if (marco) {
          const circulo = document.createElement("span");
          circulo.className = "pendiente-avatar-inicial";
          circulo.setAttribute("aria-hidden", "true");
          circulo.textContent = inicial;
          marco.innerHTML = "";
          marco.appendChild(circulo);
        }
      });
    });

    contenedor.querySelectorAll("[data-entrar-github]").forEach(function (boton) {
      boton.addEventListener("click", function () {
        if (window.SESION && typeof window.SESION.entrarConGitHub === "function") {
          window.SESION.entrarConGitHub();
        }
      });
    });
  }

  function construirPantallaPendiente(perfil, opciones) {
    const mostrarVolver = opciones && opciones.mostrarVolver;
    const usuario = perfil && perfil.usuario_github ? perfil.usuario_github : "tu-usuario";

    return `
      <section class="tarjeta tarjeta-pendiente-aprobacion" aria-labelledby="titulo-cuenta-pendiente">
        <div class="pendiente-cabecera">
          <span class="pendiente-avatar-marco">${construirAvatarGrandeHtml(perfil || {})}</span>
          <div>
            <span class="etiqueta etiqueta-pendiente">Pendiente de aprobación</span>
            <h2 id="titulo-cuenta-pendiente" style="margin-top: 0.4rem; margin-bottom: 0.25rem;">
              ¡Ya casi! Tu mentor tiene que aprobar tu cuenta. Avísale por WhatsApp.
            </h2>
            <p style="margin-bottom: 0; color: var(--color-texto-secundario);">
              Conectado como <strong>@${escapar(usuario)}</strong>. Mientras tanto puedes repasar la
              <a class="enlace-accion" href="modulo.html?id=m0">Semana 0</a>,
              <a class="enlace-accion" href="competencias.html">Competencias</a> y
              <a class="enlace-accion" href="bitacora.html">Bitácora</a>.
            </p>
          </div>
        </div>
        ${
          mostrarVolver
            ? `<div class="grupo-acciones" style="margin-top: 1rem;">
                 <a class="boton boton-primario" href="modulo.html?id=m0">Ir a Semana 0</a>
                 <a class="boton boton-sutil" href="index.html">Volver a la portada</a>
               </div>`
            : ""
        }
      </section>
    `;
  }

  function construirPantallaModuloBloqueado(modulo, estadoOpcional) {
    const estado = estadoOpcional || obtenerEstadoSesion();
    const rol = obtenerRol(estado);

    if (rol === "pendiente" && estado.perfil) {
      return `
        <div class="miga-pan">
          <a class="enlace-volver" href="index.html">← Volver al mapa de ruta</a>
        </div>
        ${construirPantallaPendiente(estado.perfil, { mostrarVolver: true })}
      `;
    }

    return `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver al mapa de ruta</a>
      </div>
      <section class="tarjeta tarjeta-desbloqueo" aria-labelledby="titulo-modulo-bloqueado">
        <span class="etiqueta etiqueta-pendiente">🔒 Módulo bloqueado</span>
        <h1 id="titulo-modulo-bloqueado" style="margin-top: 0.6rem;">
          Semana ${escapar(modulo.semana)} · ${escapar(modulo.titulo)}
        </h1>
        <p>
          <strong>Se desbloquea al completar el reto de GitHub.</strong>
          Empieza por la Semana 0, crea tu cuenta de GitHub e inicia sesión para que tu mentor apruebe tu acceso.
        </p>
        <div class="grupo-acciones">
          <button type="button" class="boton boton-primario" data-entrar-github="true">
            Entrar con GitHub
          </button>
          <a class="boton boton-secundario" href="modulo.html?id=m0">
            Completar Semana 0 primero
          </a>
        </div>
      </section>
    `;
  }

  /**
   * Sección destacada al final del módulo m0 ("🔓 Desbloquea la ruta").
   */
  function construirBloqueDesbloqueoM0(estadoOpcional) {
    const estado = estadoOpcional || obtenerEstadoSesion();
    const rol = obtenerRol(estado);

    if (rol === "estudiante" || rol === "mentor") {
      return `
        <section id="sec-desbloqueo" class="panel-fase tarjeta-desbloqueo tarjeta-desbloqueo-activo" aria-labelledby="titulo-desbloquea-ruta">
          <div class="fase-encabezado">
            <div>
              <span class="etiqueta etiqueta-primaria">🔓 Ruta desbloqueada</span>
              <h2 id="titulo-desbloquea-ruta">🔓 Desbloquea la ruta</h2>
            </div>
          </div>
          <p style="margin-bottom: 0.9rem;">
            ¡Tu cuenta ya está aprobada! Ya tienes acceso completo a las semanas 1 a 8 y tu progreso se guarda en la nube.
          </p>
          <div class="grupo-acciones">
            <a class="boton boton-primario" href="modulo.html?id=m1">Seguir a Semana 1: Git y GitHub →</a>
          </div>
        </section>
      `;
    }

    if (rol === "pendiente" && estado.perfil) {
      return `
        <section id="sec-desbloqueo" class="panel-fase tarjeta-desbloqueo" aria-labelledby="titulo-desbloquea-ruta">
          <div class="fase-encabezado">
            <div>
              <span class="etiqueta etiqueta-pendiente">Paso 3 de 3</span>
              <h2 id="titulo-desbloquea-ruta">🔓 Desbloquea la ruta</h2>
            </div>
          </div>
          <p>
            ¡Ya casi! Tu cuenta <strong>@${escapar(estado.perfil.usuario_github)}</strong> ya está conectada.
            Tu mentor tiene que aprobar tu cuenta: <strong>avísale por WhatsApp</strong> y, cuando te confirme, recarga esta página.
          </p>
        </section>
      `;
    }

    return `
      <section id="sec-desbloqueo" class="panel-fase tarjeta-desbloqueo" aria-labelledby="titulo-desbloquea-ruta">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-acento">Reto de acceso a las semanas 1 a 8</span>
            <h2 id="titulo-desbloquea-ruta">🔓 Desbloquea la ruta</h2>
          </div>
        </div>

        <p>
          Cuando termines tu entorno en esta Semana 0, sigue estos 3 pasos para abrir los módulos 1 al 7
          y guardar tu progreso en la nube:
        </p>

        <ol class="lista-reglas" style="margin-bottom: 1.15rem;">
          <li><strong>Crea tu cuenta de GitHub</strong> con un nombre de usuario profesional y tu README de perfil.</li>
          <li><strong>Haz clic en "Entrar con GitHub"</strong> usando el botón de abajo (o el de la cabecera).</li>
          <li><strong>Espera a que tu mentor apruebe tu cuenta</strong> (avísale por WhatsApp en cuanto entres).</li>
        </ol>

        <div class="grupo-acciones">
          <button type="button" class="boton boton-primario" data-entrar-github="true">
            Entrar con GitHub
          </button>
        </div>
      </section>
    `;
  }

  function construirBloqueoMentor(cargando) {
    if (cargando) {
      return `
        <section class="tarjeta" aria-live="polite">
          <h1>Verificando acceso…</h1>
          <p style="margin-bottom: 0; color: var(--color-texto-secundario);">
            Un momento mientras comprobamos tu sesión.
          </p>
        </section>
      `;
    }

    return `
      <section class="tarjeta" aria-labelledby="titulo-solo-mentores">
        <h1 id="titulo-solo-mentores">Esta sección es solo para mentores</h1>
        <p>No tienes permisos para ver esta página.</p>
        <div class="grupo-acciones">
          <a class="boton boton-primario" href="index.html">Volver a la portada</a>
        </div>
      </section>
    `;
  }

  window.ACCESO = {
    obtenerRol: obtenerRol,
    tieneAccesoCompleto: tieneAccesoCompleto,
    puedeGuardarProgreso: puedeGuardarProgreso,
    puedeVerModulo: puedeVerModulo,
    esEstudiante: esEstudiante,
    esMentor: esMentor,
    conectarAccionesAcceso: conectarAccionesAcceso,
    construirAvisoSoloLectura: construirAvisoSoloLectura,
    construirPantallaPendiente: construirPantallaPendiente,
    construirPantallaModuloBloqueado: construirPantallaModuloBloqueado,
    construirBloqueDesbloqueoM0: construirBloqueDesbloqueoM0,
    construirBloqueoMentor: construirBloqueoMentor
  };
})();
