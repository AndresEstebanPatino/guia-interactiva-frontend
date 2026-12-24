/**
 * ============================================================================
 * VISTA DE MÓDULO ESTILO PLATAFORMA DE CURSOS (js/render-modulo.js)
 * ============================================================================
 *
 * Pinta modulo.html?id=mX&clase=mX-cYY usando:
 * - window.RUTA (objetivos, retos, ejercicios, proyectos, rúbricas, descargas)
 * - window.RUTA_CLASES (secuencia ordenada de clases de video, recursos y secciones)
 * - window.CLASES (funciones puras de embed, navegación, 80 % y última clase vista)
 * - window.PROGRESO (localStorage + sincronización Supabase con claves clase:* y nota:*)
 */

(function () {
  const RUTA = window.RUTA;
  const RUTA_CLASES = window.RUTA_CLASES || {};
  const CLASES = window.CLASES;
  const PROGRESO = window.PROGRESO;
  const APP = window.APP;
  const ACCESO = window.ACCESO;

  const contenedorPrincipal = document.getElementById("contenido-principal");

  let moduloActual = null;
  let claseActualId = null;
  let pestanaActiva = "resumen";
  let drawerAbierto = false;
  let temporizadorCelebracion = null;
  let entregaRemotaModulo = null;
  let evaluacionesMentorModulo = {};
  let ultimoUidRemotoCargado = null;
  let verComoEstudianteMentor = false;
  let toastNotaMostradoEnSesion = false;

  // Registro en memoria de clases desmarcadas manualmente en esta visita:
  // si el estudiante la desmarca a mano, nunca se vuelve a auto-marcar sola.
  const clasesDesmarcadasEnVisita = new Set();

  // Estado del reproductor de YouTube IFrame API y preservación del DOM
  let reproductorYTActual = null;
  let intervaloYTActual = null;
  let estadoVisualizacionActual = null;
  let scriptYTSolicitado = false;
  let colaCallbacksYT = [];
  let manejadorTecladoDrawer = null;
  let claseRenderizadaActual = null;
  let shellVideoMontado = false;
  let moduloParaYTActual = null;
  let claseParaYTActual = null;

  // ===========================================================================
  // Helpers de URL, fechas y formato
  // ===========================================================================

  function leerParametrosUrl() {
    const params = new URLSearchParams(window.location.search);
    return {
      id: (params.get("id") || "m0").trim(),
      clase: (params.get("clase") || "").trim()
    };
  }

  function obtenerInfoFase(faseId) {
    return (
      APP.CICLO_FASES.find(function (fase) {
        return fase.id === faseId;
      }) || APP.CICLO_FASES[0]
    );
  }

  function obtenerIconoTipoRecurso(tipo) {
    const mapa = {
      video: { icono: "🎬", etiqueta: "Video" },
      documentacion: { icono: "📘", etiqueta: "Documentación" },
      curso: { icono: "🎓", etiqueta: "Curso" },
      lectura: { icono: "📄", etiqueta: "Lectura" },
      juego: { icono: "🎮", etiqueta: "Juego" }
    };
    return mapa[tipo] || { icono: "📚", etiqueta: "Recurso" };
  }

  function construirEstrellasNivel(nivel) {
    const seguro = nivel === 1 || nivel === 2 || nivel === 3 ? nivel : 1;
    const llenas = "★".repeat(seguro);
    const vacias = "☆".repeat(3 - seguro);
    const nombres = { 1: "Base", 2: "Intermedio", 3: "Retador" };
    return `
      <span class="estrellas-nivel estrellas-nivel-${seguro}">
        <span aria-hidden="true">${llenas}${vacias}</span>
        <span>Nivel ${seguro} · ${nombres[seguro]}</span>
      </span>
    `;
  }

  function obtenerFechaHoyIso() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");
    return anio + "-" + mes + "-" + dia;
  }

  function restaurarFoco(selector) {
    if (!contenedorPrincipal || !selector) {
      return;
    }
    const elemento = contenedorPrincipal.querySelector(selector);
    if (elemento && typeof elemento.focus === "function") {
      elemento.focus();
    }
  }

  // ===========================================================================
  // Validadores puros de entregas (expuestos en window.RENDER_MODULO)
  // ===========================================================================

  function esUrlPullRequestValida(url) {
    if (typeof url !== "string") {
      return false;
    }
    const limpia = url.trim();
    return limpia.indexOf("https://github.com/") === 0 && limpia.indexOf("/pull/") !== -1;
  }

  function esUrlDemoValida(url) {
    if (typeof url !== "string" || !url.trim()) {
      return true;
    }
    return url.trim().indexOf("https://") === 0;
  }

  // ===========================================================================
  // Limpieza y mejora progresiva con YouTube IFrame Player API (youtube-nocookie)
  // ===========================================================================

  function destruirReproductorYT() {
    if (intervaloYTActual) {
      window.clearInterval(intervaloYTActual);
      intervaloYTActual = null;
    }
    if (reproductorYTActual && typeof reproductorYTActual.destroy === "function") {
      try {
        reproductorYTActual.destroy();
      } catch (error) {
        // Ignoramos errores al desmontar un iframe ya eliminado del DOM.
      }
    }
    reproductorYTActual = null;
    estadoVisualizacionActual = null;
    moduloParaYTActual = null;
    claseParaYTActual = null;
    shellVideoMontado = false;
  }

  function asegurarApiYouTube(callback) {
    if (!window.location || !/^https?:$/i.test(window.location.protocol)) {
      return;
    }
    if (window.YT && typeof window.YT.Player === "function") {
      callback();
      return;
    }

    colaCallbacksYT.push(callback);

    if (scriptYTSolicitado) {
      return;
    }
    scriptYTSolicitado = true;

    const previo = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof previo === "function") {
        previo();
      }
      const pendientes = colaCallbacksYT.slice();
      colaCallbacksYT = [];
      pendientes.forEach(function (fn) {
        try {
          fn();
        } catch (error) {
          // Si falla un reproductor no bloqueamos los demás.
        }
      });
    };

    try {
      const etiqueta = document.createElement("script");
      etiqueta.src = "https://www.youtube.com/iframe_api";
      etiqueta.async = true;
      const cabeza = document.head || document.getElementsByTagName("head")[0] || document.body;
      if (cabeza && typeof cabeza.appendChild === "function") {
        cabeza.appendChild(etiqueta);
      }
    } catch (error) {
      // Si el entorno no soporta inyectar scripts, el iframe estático sigue funcionando.
    }
  }

  function actualizarUiTrasAutoMarcado(modulo, clase) {
    const datosProgreso = APP.obtenerEstadoProgreso();
    const avance = PROGRESO.calcularAvanceModulo(modulo, datosProgreso);
    const progresoClases = CLASES.calcularProgresoClasesModulo(modulo.id, datosProgreso, RUTA_CLASES);

    const botonMarcar = document.getElementById("boton-marcar-clase");
    if (botonMarcar) {
      botonMarcar.textContent = "Vista ✓";
      botonMarcar.setAttribute("aria-pressed", "true");
      botonMarcar.classList.add("boton-clase-vista");
    }

    const itemSidebar = contenedorPrincipal.querySelector('[data-ir-clase="' + clase.id + '"]');
    if (itemSidebar) {
      itemSidebar.classList.add("clase-item-vista");
    }

    const textoProgresoMod = document.getElementById("sidebar-progreso-" + modulo.id);
    if (textoProgresoMod) {
      textoProgresoMod.textContent =
        progresoClases.vistas + " de " + progresoClases.total + " clases · " + avance.porcentaje + " %";
    }
    const barraProgresoMod = document.getElementById("sidebar-barra-" + modulo.id);
    if (barraProgresoMod) {
      barraProgresoMod.style.width = avance.porcentaje + "%";
      if (barraProgresoMod.parentNode) {
        barraProgresoMod.parentNode.setAttribute("aria-valuenow", String(avance.porcentaje));
      }
    }
    const barraCabeceraMod = document.getElementById("modulo-barra-progreso-relleno");
    if (barraCabeceraMod) {
      barraCabeceraMod.style.width = avance.porcentaje + "%";
      if (barraCabeceraMod.parentNode) {
        barraCabeceraMod.parentNode.setAttribute("aria-valuenow", String(avance.porcentaje));
      }
    }
    const textoCabeceraMod = document.getElementById("modulo-porcentaje-pill");
    if (textoCabeceraMod) {
      textoCabeceraMod.textContent = avance.porcentaje + "% completado";
    }

    APP.actualizarCabeceraProgreso();
    if (window.TOASTS) {
      window.TOASTS.mostrar({ tipo: "exito", mensaje: "Clase marcada como vista: " + clase.titulo });
    }
    APP.anunciar("Clase marcada como vista automáticamente: " + clase.titulo);
  }

  function evaluarAutoMarcadoActual() {
    if (!estadoVisualizacionActual || !moduloParaYTActual || !claseParaYTActual) {
      return;
    }
    if (claseParaYTActual.opcional) {
      return;
    }
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (!ACCESO || !ACCESO.puedeGuardarProgreso(estadoSesion)) {
      return;
    }
    const claseIdLocal = claseParaYTActual.id;
    if (claseActualId !== claseIdLocal) {
      return;
    }
    if (clasesDesmarcadasEnVisita.has(claseIdLocal)) {
      estadoVisualizacionActual.desmarcadoManualmente = true;
      return;
    }
    const duracion =
      reproductorYTActual && typeof reproductorYTActual.getDuration === "function"
        ? reproductorYTActual.getDuration()
        : 0;
    if (CLASES.debeAutoMarcarClase(estadoVisualizacionActual, duracion, estadoSesion)) {
      estadoVisualizacionActual.autoMarcado = true;
      const progreso = APP.obtenerEstadoProgreso();
      const antes = PROGRESO.calcularAvanceModulo(moduloParaYTActual, progreso).porcentaje;
      PROGRESO.registrarClaseVista(progreso, moduloParaYTActual.id, claseIdLocal, true);
      const despues = PROGRESO.calcularAvanceModulo(moduloParaYTActual, progreso).porcentaje;
      actualizarUiTrasAutoMarcado(moduloParaYTActual, claseParaYTActual);
      if (antes < 100 && despues === 100) {
        mostrarCelebracionModulo(moduloParaYTActual);
      }
    }
  }

  function mostrarAvisoFinDeClase(modulo, clase) {
    const avisoFin = document.getElementById("aviso-fin-clase");
    if (!avisoFin) {
      return;
    }
    const next = CLASES.claseSiguiente(modulo.id, clase.id, RUTA.modulos, RUTA_CLASES);
    avisoFin.textContent = "";
    avisoFin.hidden = false;

    const cuerpo = document.createElement("div");
    cuerpo.className = "alerta-cuerpo";

    const msg = document.createElement("p");
    msg.className = "alerta-mensaje";
    msg.textContent = next ? "Fin de esta clase · Siguiente →" : "Fin de esta clase";
    cuerpo.appendChild(msg);

    if (next) {
      const acciones = document.createElement("div");
      acciones.className = "alerta-acciones";
      const btnSig = document.createElement("button");
      btnSig.setAttribute("type", "button");
      btnSig.id = "boton-fin-clase-siguiente";
      btnSig.className = "boton boton-primario boton-sm";
      btnSig.textContent = "Siguiente →";
      btnSig.addEventListener("click", function () {
        irAClase(next.moduloId, next.claseId, {
          actualizarHistorial: true,
          moverFocoTitulo: true
        });
      });
      acciones.appendChild(btnSig);
      cuerpo.appendChild(acciones);
    }

    avisoFin.appendChild(cuerpo);
    APP.anunciar("Fin de esta clase: " + clase.titulo);
  }

  /**
   * Evalúa un tick de progreso del reproductor activo:
   * - Acumula tiempo real dentro del tramo [inicio, fin] (sin corregir seeks manuales).
   * - Si alcanza `fin` por primera vez en esta clase, pausa UNA sola vez, evalúa
   *   auto-marcado del 80 % y muestra "Fin de esta clase · Siguiente →".
   */
  function comprobarTickReproductor() {
    if (!reproductorYTActual || !estadoVisualizacionActual || !claseParaYTActual || !moduloParaYTActual) {
      return;
    }
    try {
      const t = reproductorYTActual.getCurrentTime();
      const dur = reproductorYTActual.getDuration();
      CLASES.registrarAvanceVisualizacion(estadoVisualizacionActual, t, dur);

      if (CLASES.debePausarAlFinDeTramo(estadoVisualizacionActual, t)) {
        estadoVisualizacionActual.pausadoAlFin = true;
        if (typeof reproductorYTActual.pauseVideo === "function") {
          reproductorYTActual.pauseVideo();
        }
        evaluarAutoMarcadoActual();
        mostrarAvisoFinDeClase(moduloParaYTActual, claseParaYTActual);
        return;
      }

      if (
        claseParaYTActual.video &&
        claseParaYTActual.video.fin !== null &&
        typeof t === "number" &&
        t >= claseParaYTActual.video.fin - 1
      ) {
        evaluarAutoMarcadoActual();
      }
    } catch (err) {
      // Si el iframe dejó de responder, no interrumpimos la página.
    }
  }

  function prepararEstadoVisualizacionParaClase(modulo, clase) {
    moduloParaYTActual = modulo;
    claseParaYTActual = clase;
    const datosProgreso = APP.obtenerEstadoProgreso();
    const yaVista = CLASES.estaClaseVista(modulo.id, clase.id, datosProgreso);
    estadoVisualizacionActual = CLASES.crearEstadoVisualizacion({
      inicio: clase.video.inicio,
      fin: clase.video.fin,
      desmarcadoManualmente: clasesDesmarcadasEnVisita.has(clase.id)
    });
    if (yaVista) {
      estadoVisualizacionActual.autoMarcado = true;
    }
  }

  function conectarReproductorYouTube(modulo, clase) {
    if (!clase || clase.tipo !== "video" || !clase.video) {
      return;
    }
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const esEstudiante = ACCESO ? ACCESO.esEstudiante(estadoSesion) : false;
    const datosProgresoCheck = APP.obtenerEstadoProgreso();
    if (
      esEstudiante &&
      window.PROGRESION &&
      !window.PROGRESION.claseDisponible(clase.id, datosProgresoCheck)
    ) {
      return;
    }

    const marco = document.getElementById("reproductor-yt-host");
    if (!marco) {
      return;
    }

    prepararEstadoVisualizacionParaClase(modulo, clase);

    asegurarApiYouTube(function () {
      // Comprobamos que seguimos en una clase con este mismo video.id antes de montar YT.Player.
      if (!moduloActual || !claseParaYTActual || !claseParaYTActual.video) {
        return;
      }
      if (claseParaYTActual.video.id.trim() !== clase.video.id.trim()) {
        return;
      }
      if (reproductorYTActual) {
        return;
      }
      const contenedorActual = document.getElementById("reproductor-yt-host");
      if (!contenedorActual || !window.YT || typeof window.YT.Player !== "function") {
        return;
      }

      const opcionesYT = CLASES.construirOpcionesPlayerYT(
        claseParaYTActual.video,
        window.location.origin
      );
      const idObjetivo = "yt-player-activo";
      contenedorActual.textContent = "";
      const divObj = document.createElement("div");
      divObj.id = idObjetivo;
      contenedorActual.appendChild(divObj);

      reproductorYTActual = new window.YT.Player(idObjetivo, {
        host: opcionesYT.host,
        videoId: opcionesYT.videoId,
        playerVars: opcionesYT.playerVars,
        events: {
          onReady: function (ev) {
            const iframe =
              ev.target && typeof ev.target.getIframe === "function"
                ? ev.target.getIframe()
                : null;
            if (iframe) {
              iframe.setAttribute("title", "Video: " + (claseParaYTActual ? claseParaYTActual.titulo : clase.titulo));
              iframe.setAttribute(
                "allow",
                "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              );
            }
          },
          onError: function () {
            const avisoErr = document.getElementById("aviso-video-error");
            if (avisoErr) {
              avisoErr.hidden = false;
            }
          },
          onStateChange: function (ev) {
            const estados = window.YT && window.YT.PlayerState ? window.YT.PlayerState : {};
            if (ev.data === estados.PLAYING) {
              if (!intervaloYTActual) {
                intervaloYTActual = window.setInterval(comprobarTickReproductor, 1500);
              }
            } else {
              if (intervaloYTActual) {
                window.clearInterval(intervaloYTActual);
                intervaloYTActual = null;
              }
              if (ev.data === estados.ENDED) {
                evaluarAutoMarcadoActual();
              }
            }
          }
        }
      });
    });
  }

  // ===========================================================================
  // Vistas especiales: módulo no encontrado o en preparación
  // ===========================================================================

  function pintarModuloNoEncontrado(idBuscado) {
    destruirReproductorYT();
    const listaEnlaces = RUTA.modulos
      .map(function (m) {
        return `
          <li>
            <a class="enlace-accion" href="modulo.html?id=${encodeURIComponent(m.id)}">
              Semana ${APP.escaparHtml(m.semana)} · ${APP.escaparHtml(m.titulo)} (${APP.escaparHtml(m.id)})
            </a>
          </li>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver a la portada</a>
      </div>
      <section class="tarjeta" aria-labelledby="titulo-no-encontrado">
        <h1 id="titulo-no-encontrado">No encontramos el módulo "${APP.escaparHtml(idBuscado)}"</h1>
        <p>
          Puede que el enlace esté mal escrito o que ese identificador no exista en esta ruta.
          Vuelve a la portada o elige una de las semanas disponibles:
        </p>
        <div class="grupo-acciones" style="margin-bottom: 1rem;">
          <a class="boton boton-primario" href="index.html">Ir a la portada</a>
        </div>
        <ul class="lista-reglas">${listaEnlaces}</ul>
      </section>
    `;
  }

  // ===========================================================================
  // Renderizadores reutilizables de secciones del módulo (reto, practica, etc.)
  // ===========================================================================

  function construirSeccionReto(modulo, estado, completa, puedeGuardar) {
    const info = obtenerInfoFase("reto");
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';
    return `
      <section id="sec-reto" class="panel-fase" data-fase-tema="reto" aria-labelledby="titulo-sec-reto">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-fase"><span aria-hidden="true">${info.icono}</span> 1 · Reto</span>
            <h2 id="titulo-sec-reto">${APP.formatearTextoSeguro(modulo.reto.titulo)}</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Intentado" : "Pendiente"}
          </span>
        </div>

        <p class="aviso-reto-pedagogico">
          Intenta el reto antes de ver los videos. Equivocarte aquí está bien: es parte del aprendizaje.
        </p>

        <div class="caja-reto-escenario">
          <h3>Enunciado del reto</h3>
          <p style="margin-bottom: 0;">${APP.formatearTextoSeguro(modulo.reto.enunciado)}</p>
        </div>

        ${
          modulo.reto.pista
            ? `<details class="detalles-desplegable" style="margin-bottom: 1rem;">
                 <summary>¿Atascado? Mira la pista</summary>
                 <p>${APP.formatearTextoSeguro(modulo.reto.pista)}</p>
               </details>`
            : ""
        }

        <div class="campo-grupo">
          <label class="campo-etiqueta" for="nota-reto">Tus notas iniciales (opcional)</label>
          <span class="campo-ayuda">Anota tu primera idea antes de ver los videos. Se guarda automáticamente.</span>
          <textarea
            id="nota-reto"
            class="campo-area"
            data-campo-reto="true"
            ${attrsBloqueo}
            placeholder="Escribe aquí cómo lo abordarías con lo que sabes hoy..."
          >${APP.escaparHtml(estado.notaReto)}</textarea>
          <div class="estado-guardado" id="guardado-reto" aria-live="polite"></div>
        </div>

        <div class="item-checklist${estado.retoListo ? " item-checklist-marcado" : ""}">
          <label class="etiqueta-checkbox">
            <input type="checkbox" data-check-reto="true" ${estado.retoListo ? "checked" : ""} ${attrsBloqueo}>
            <span class="texto-checklist">
              <strong>Ya intenté el reto antes de pasar a los videos</strong>
              <p>Marca esta casilla para registrar tu avance en la fase Reto.</p>
            </span>
          </label>
        </div>
      </section>
    `;
  }

  /**
   * Lista de consulta rápida de recursos y descargas (usada en la pestaña "Recursos").
   * No incluye casillas duplicadas "Visto" porque cada recurso ya cuenta como clase.
   */
  function construirListaRecursosConsulta(modulo) {
    const recursos = Array.isArray(modulo.explora) ? modulo.explora : [];
    if (recursos.length === 0) {
      return "";
    }

    const itemsHtml = recursos
      .map(function (rec) {
        const confirmado = APP.esUrlWebValida(rec.url);
        const tipoInfo = obtenerIconoTipoRecurso(rec.tipo);
        const badgeOpcional = rec.opcional
          ? `<span class="etiqueta etiqueta-neutra">Opcional</span>`
          : `<span class="etiqueta etiqueta-primaria">Esencial</span>`;

        if (!confirmado) {
          return `
            <li class="tarjeta-recurso tarjeta-recurso-pendiente" aria-disabled="true">
              <div class="recurso-cabecera">
                <strong><span aria-hidden="true">${tipoInfo.icono}</span> ${APP.formatearTextoSeguro(rec.titulo)}</strong>
                <div class="grupo-acciones" style="gap: 0.4rem;">
                  ${badgeOpcional}
                  <span class="etiqueta etiqueta-pendiente">Recurso por confirmar</span>
                </div>
              </div>
              <p class="recurso-meta">
                ${APP.escaparHtml(tipoInfo.etiqueta)} · Autor: ${APP.escaparHtml(rec.autor)} ·
                Duración: ${APP.escaparHtml(rec.duracion)} · Idioma: ${APP.escaparHtml(rec.idioma)}
              </p>
            </li>
          `;
        }

        return `
          <li class="tarjeta-recurso">
            <div class="recurso-cabecera">
              <strong><span aria-hidden="true">${tipoInfo.icono}</span> ${APP.formatearTextoSeguro(rec.titulo)}</strong>
              <div class="grupo-acciones" style="gap: 0.4rem;">
                ${badgeOpcional}
                <span class="etiqueta etiqueta-neutra">${APP.escaparHtml(tipoInfo.etiqueta)}</span>
              </div>
            </div>
            <p class="recurso-meta">
              Autor: ${APP.escaparHtml(rec.autor)} · Duración: ${APP.escaparHtml(rec.duracion)} ·
              Idioma: ${APP.escaparHtml(rec.idioma)}
            </p>
            <div class="recurso-pie">
              <a class="enlace-accion" href="${APP.escaparHtml(rec.url.trim())}" target="_blank" rel="noopener noreferrer">
                Abrir recurso ↗ <span class="solo-lectores">(abre en una pestaña nueva)</span>
              </a>
            </div>
          </li>
        `;
      })
      .join("");

    return `
      <div class="recursos-consulta-bloque">
        <h3>Recursos del módulo</h3>
        <ul class="lista-recursos">${itemsHtml}</ul>
      </div>
    `;
  }

  function construirSeccionDescargas(modulo) {
    const descargas = Array.isArray(modulo.descargas) ? modulo.descargas : [];
    if (descargas.length === 0) {
      return "";
    }

    const filasHtml = descargas
      .map(function (item) {
        const confirmado = APP.esUrlWebValida(item.url);
        const celdaNombre = confirmado
          ? `<div class="descarga-nombre-celda">
               <strong>${APP.escaparHtml(item.nombre)}</strong>
               <a class="enlace-accion" href="${APP.escaparHtml(item.url.trim())}" target="_blank" rel="noopener noreferrer">
                 Descargar ↗ <span class="solo-lectores">(abre en una pestaña nueva)</span>
               </a>
             </div>`
          : `<div class="descarga-nombre-celda">
               <strong>${APP.escaparHtml(item.nombre)}</strong>
               <span class="etiqueta etiqueta-pendiente">Recurso por confirmar</span>
             </div>`;

        return `
          <tr>
            <td data-columna="Qué descargar">${celdaNombre}</td>
            <td data-columna="Para qué sirve">${APP.formatearTextoSeguro(item.para)}</td>
            <td data-columna="Notas">${APP.formatearTextoSeguro(item.nota)}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <section id="sec-descargas" class="panel-fase" aria-labelledby="titulo-sec-descargas">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-neutra">⬇️ Herramientas</span>
            <h2 id="titulo-sec-descargas">Descargas para este módulo</h2>
          </div>
        </div>

        <div class="tabla-responsive">
          <table class="tabla-descargas">
            <caption class="solo-lectores">Lista de descargas y herramientas necesarias para este módulo</caption>
            <thead>
              <tr>
                <th scope="col">Qué descargar</th>
                <th scope="col">Para qué sirve</th>
                <th scope="col">Notas</th>
              </tr>
            </thead>
            <tbody>${filasHtml}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  function construirSeccionPractica(modulo, estado, completa, puedeGuardar) {
    const info = obtenerInfoFase("practica");
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';
    const ejerciciosOrdenados = (modulo.practica || [])
      .slice()
      .sort(function (a, b) {
        return (a.nivel || 1) - (b.nivel || 1);
      });

    const itemsHtml = ejerciciosOrdenados
      .map(function (ej, idx) {
        const hecho = Boolean(estado.practica[ej.id]);
        return `
          <li class="item-checklist item-ejercicio${hecho ? " item-checklist-marcado" : ""}">
            <label class="etiqueta-checkbox">
              <input type="checkbox" data-check-practica="${APP.escaparHtml(ej.id)}" ${hecho ? "checked" : ""} ${attrsBloqueo}>
              <span class="texto-checklist">
                <span class="texto-checklist-cabecera">
                  <strong>${idx + 1}. ${APP.formatearTextoSeguro(ej.titulo)}</strong>
                  ${construirEstrellasNivel(ej.nivel)}
                </span>
                <p>${APP.formatearTextoSeguro(ej.enunciado)}</p>
              </span>
            </label>
            ${
              ej.pista
                ? `<details class="detalles-desplegable" style="margin-top: 0.65rem;">
                     <summary>¿Necesitas una pista?</summary>
                     <p>${APP.formatearTextoSeguro(ej.pista)}</p>
                   </details>`
                : ""
            }
          </li>
        `;
      })
      .join("");

    return `
      <section id="sec-practica" class="panel-fase" data-fase-tema="practica" aria-labelledby="titulo-sec-practica">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-fase"><span aria-hidden="true">${info.icono}</span> 3 · Practica</span>
            <h2 id="titulo-sec-practica">Ejercicios ordenados por nivel</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Todos hechos" : "En progreso"}
          </span>
        </div>

        <p>Empieza por nivel 1 (★☆☆) y sube poco a poco. Marca "Hecho" solo cuando lo hayas probado tú mismo.</p>
        <ul class="lista-checklist">${itemsHtml}</ul>
      </section>
    `;
  }

  function construirBloqueEntregaNube(modulo, estadoMod, estadoSesion) {
    const infoEstado = window.PROYECTOS
      ? window.PROYECTOS.obtenerInfoEstadoProyecto(entregaRemotaModulo)
      : APP.obtenerEstadoEntregaInfo(entregaRemotaModulo ? entregaRemotaModulo.estado : "sin_entregar");
    const estadoClave = window.PROYECTOS
      ? window.PROYECTOS.estadoProyecto(entregaRemotaModulo)
      : "sin_entregar";
    const textoVersion =
      entregaRemotaModulo && entregaRemotaModulo.version
        ? " · Versión " + entregaRemotaModulo.version
        : "";
    const esEstudiante = ACCESO && ACCESO.esEstudiante(estadoSesion);
    const faltantes =
      esEstudiante && window.PROYECTOS && estadoMod
        ? window.PROYECTOS.faltantesParaEntregar(modulo.id, estadoMod.clasesVistas)
        : [];
    const badgeFaltantesHtml =
      esEstudiante && estadoClave === "sin_entregar" && faltantes.length > 0
        ? `<span class="etiqueta etiqueta-pendiente">🔒 Te ${faltantes.length === 1 ? "falta 1 clase" : "faltan " + faltantes.length + " clases"}</span>`
        : "";

    return `
      <div class="tarjeta tarjeta-ir-proyecto" style="margin-top: 1rem;">
        <div class="recurso-cabecera" style="margin-bottom: 0.45rem;">
          <h3 style="margin-bottom: 0;">Entrega y evaluación del proyecto</h3>
          <div class="grupo-acciones" style="gap:0.4rem;">
            ${badgeFaltantesHtml}
            <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}${APP.escaparHtml(textoVersion)}</span>
          </div>
        </div>
        <p style="margin-bottom: 0.85rem; color: var(--color-texto-secundario);">
          ${
            estadoClave === "aprobada"
              ? "Tu proyecto ya fue aprobado. Puedes revisar tus competencias validadas y la conversación con tu mentor."
              : "Desde la página del proyecto puedes enviar tus enlaces, chatear con tu mentor y revisar tus competencias evaluadas."
          }
        </p>
        <div class="grupo-acciones">
          <a class="boton boton-primario" href="proyecto.html?id=${encodeURIComponent(modulo.id)}">
            Entregar este proyecto →
          </a>
        </div>
      </div>
    `;
  }

  function construirSeccionConstruye(modulo, estado, completa, puedeGuardar, estadoSesion) {
    const info = obtenerInfoFase("construye");
    const proyecto = modulo.construye;
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';

    const requisitosHtml = (proyecto.requisitos || [])
      .map(function (req, indice) {
        const clave = String(indice);
        const marcado = Boolean(estado.construye[clave]);
        return `
          <li class="item-checklist${marcado ? " item-checklist-marcado" : ""}">
            <label class="etiqueta-checkbox">
              <input type="checkbox" data-check-construye="${clave}" ${marcado ? "checked" : ""} ${attrsBloqueo}>
              <span class="texto-checklist">
                <p>${APP.formatearTextoSeguro(req)}</p>
              </span>
            </label>
          </li>
        `;
      })
      .join("");

    const extrasHtml =
      Array.isArray(proyecto.extras) && proyecto.extras.length > 0
        ? `
          <h3>Extras opcionales</h3>
          <ul class="lista-checklist">
            ${proyecto.extras
              .map(function (extra, indice) {
                const clave = String(indice);
                const marcado = Boolean(estado.extras[clave]);
                return `
                  <li class="item-checklist${marcado ? " item-checklist-marcado" : ""}">
                    <label class="etiqueta-checkbox">
                      <input type="checkbox" data-check-extra="${clave}" ${marcado ? "checked" : ""} ${attrsBloqueo}>
                      <span class="texto-checklist">
                        <p>${APP.formatearTextoSeguro(extra)}</p>
                      </span>
                    </label>
                  </li>
                `;
              })
              .join("")}
          </ul>
        `
        : "";

    const entregaHtml = construirBloqueEntregaNube(modulo, estado, estadoSesion);
    const sinPullRequest = modulo.id === "m0" || modulo.id === "m0e";
    const cajaEntregableHtml = sinPullRequest
      ? `
        <div class="caja-entregable">
          <h3>Cómo entregar este módulo</h3>
          ${
            proyecto.nombreRepo
              ? `<p style="margin-bottom: 0.5rem;">
                   <strong>Repositorio:</strong> <code>${APP.escaparHtml(proyecto.nombreRepo)}</code>
                 </p>`
              : ""
          }
          <p style="margin-bottom: 0;">${APP.formatearTextoSeguro(proyecto.comoEntregar)}</p>
        </div>
      `
      : `
        <div class="caja-entregable">
          <h3>Entrega como Pull Request a tu mentor</h3>
          <p style="margin-bottom: 0.5rem;">
            <strong>Nombre sugerido del repositorio:</strong> <code>${APP.escaparHtml(proyecto.nombreRepo)}</code>
          </p>
          <p style="margin-bottom: 0.5rem;">${APP.formatearTextoSeguro(proyecto.comoEntregar)}</p>
          <ol class="lista-pasos-entrega">
            <li>Crea una rama nueva para esta entrega (no trabajes directo en <code>main</code>).</li>
            <li>Haz commits pequeños con mensajes claros en español y sube tu rama con <code>git push -u origin tu-rama</code>.</li>
            <li>Abre el Pull Request hacia <code>main</code> usando la plantilla y compártele el enlace a tu mentor.</li>
          </ol>
          <div class="grupo-acciones">
            <a class="boton boton-secundario" href="plantillas/pull_request_template.md" download>Descargar plantilla de PR</a>
            <a class="boton boton-sutil" href="plantillas/README-proyecto.md" download>Descargar README de proyecto</a>
          </div>
        </div>
      `;

    return `
      <section id="sec-construye" class="panel-fase" data-fase-tema="construye" aria-labelledby="titulo-sec-construye">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-fase"><span aria-hidden="true">${info.icono}</span> 4 · Construye</span>
            <h2 id="titulo-sec-construye">${APP.escaparHtml(proyecto.titulo)}</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Requisitos listos" : "En progreso"}
          </span>
        </div>

        <p>${APP.formatearTextoSeguro(proyecto.descripcion)}</p>

        <h3>Requisitos obligatorios</h3>
        <ul class="lista-checklist">${requisitosHtml}</ul>

        ${extrasHtml}

        ${cajaEntregableHtml}

        ${entregaHtml}
      </section>
    `;
  }

  function construirSeccionUsoIA(modulo) {
    if (!modulo.usoIA || (!modulo.usoIA.permitido && !modulo.usoIA.prohibido)) {
      return "";
    }

    return `
      <section id="sec-uso-ia" class="panel-fase" aria-labelledby="titulo-sec-uso-ia">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-neutra">🤖 Copiloto con criterio</span>
            <h2 id="titulo-sec-uso-ia">Uso de IA en este módulo</h2>
          </div>
        </div>

        <div class="cuadricula-ia" style="margin: 0;">
          <div class="caja-ia caja-ia-permitido">
            <h3>Puedes pedirle a la IA…</h3>
            <p>${APP.formatearTextoSeguro(modulo.usoIA.permitido)}</p>
          </div>
          <div class="caja-ia caja-ia-prohibido">
            <h3>Todavía no le pidas…</h3>
            <p>${APP.formatearTextoSeguro(modulo.usoIA.prohibido)}</p>
          </div>
        </div>
      </section>
    `;
  }

  function construirSeccionReflexiona(modulo, estado, completa, puedeGuardar) {
    const info = obtenerInfoFase("reflexiona");
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';
    const preguntasHtml = (modulo.reflexiona || [])
      .map(function (pregunta, indice) {
        const clave = String(indice);
        const valor = estado.reflexiona[clave] || "";
        return `
          <div class="campo-grupo">
            <label class="campo-etiqueta" for="reflexion-${clave}">
              ${indice + 1}. ${APP.formatearTextoSeguro(pregunta)}
            </label>
            <textarea
              id="reflexion-${clave}"
              class="campo-area"
              data-campo-reflexion="${clave}"
              ${attrsBloqueo}
              placeholder="Escribe un borrador aquí o cópialo a tu archivo de bitácora..."
            >${APP.escaparHtml(valor)}</textarea>
            <div class="estado-guardado" id="guardado-reflexion-${clave}" aria-live="polite"></div>
          </div>
        `;
      })
      .join("");

    return `
      <section id="sec-reflexiona" class="panel-fase" data-fase-tema="reflexiona" aria-labelledby="titulo-sec-reflexiona">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-fase"><span aria-hidden="true">${info.icono}</span> 5 · Reflexiona</span>
            <h2 id="titulo-sec-reflexiona">Preguntas para tu bitácora</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Completada" : "Pendiente"}
          </span>
        </div>

        <p>
          Responder con tus propias palabras fija mucho mejor lo que aprendiste. Puedes escribir un borrador aquí
          y luego copiarlo listo en formato Markdown para tu repositorio <code>mi-bitacora</code>.
        </p>

        ${preguntasHtml}

        <div class="grupo-acciones">
          <button type="button" class="boton boton-primario" id="boton-copiar-plantilla-bitacora">
            Copiar plantilla
          </button>
          <a class="boton boton-sutil" href="bitacora.html">Ver guía de la bitácora</a>
        </div>
        <div class="estado-guardado" id="estado-copiar-bitacora" aria-live="polite"></div>
      </section>
    `;
  }

  function construirSeccionEvalua(modulo, estado, completa, puedeGuardar) {
    const info = obtenerInfoFase("evalua");
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';

    const filasTablaHtml = (modulo.rubrica || [])
      .map(function (criterio, indice) {
        const clave = String(indice);
        const seleccionado = estado.rubrica[clave] || "";
        const nombreComp = APP.obtenerNombreCompetencia(criterio.competencia);
        const bloqueMentorHtml = "";

        const celdasNivelesHtml = APP.NIVELES_RUBRICA.map(function (nivel) {
          const activo = seleccionado === nivel.clave;
          const idInput = "rub-" + modulo.id + "-" + clave + "-" + nivel.clave;
          return `
            <td class="celda-nivel-tabla" data-nivel-nombre="${APP.escaparHtml(nivel.nombre)}">
              <label class="opcion-rubrica-celda${activo ? " opcion-rubrica-celda-activa" : ""}" for="${idInput}">
                <span class="celda-nivel-cabecera">
                  <input
                    id="${idInput}"
                    type="radio"
                    name="rubrica-${APP.escaparHtml(modulo.id)}-${clave}"
                    value="${nivel.clave}"
                    data-rubrica-criterio="${clave}"
                    ${activo ? "checked" : ""}
                    ${attrsBloqueo}
                  >
                  <span class="celda-nivel-etiqueta">${APP.escaparHtml(nivel.nombre)}</span>
                  ${activo ? '<span class="celda-nivel-marca" aria-hidden="true">✓</span>' : ""}
                </span>
                <span class="celda-nivel-descripcion">${APP.formatearTextoSeguro(criterio.niveles[nivel.clave])}</span>
              </label>
            </td>
          `;
        }).join("");

        return `
          <tr class="fila-rubrica" role="radiogroup" aria-label="Autoevaluación de ${APP.escaparHtml(criterio.criterio)}">
            <th scope="row" class="celda-criterio-rubrica">
              <span class="criterio-titulo">${indice + 1}. ${APP.escaparHtml(criterio.criterio)}</span>
              <a class="etiqueta etiqueta-primaria" style="text-decoration: none;" href="competencias.html#${encodeURIComponent(criterio.competencia)}">
                ${APP.escaparHtml(criterio.competencia.toUpperCase())} · ${APP.escaparHtml(nombreComp)}
              </a>
              ${bloqueMentorHtml}
            </th>
            ${celdasNivelesHtml}
          </tr>
        `;
      })
      .join("");

    return `
      <section id="sec-evalua" class="panel-fase" data-fase-tema="evalua" aria-labelledby="titulo-sec-evalua">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-fase"><span aria-hidden="true">${info.icono}</span> 6 · Evalúa</span>
            <h2 id="titulo-sec-evalua">Rúbrica de autoevaluación</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Autoevaluada" : "Pendiente"}
          </span>
        </div>

        <p>
          Elige el nivel que mejor describa tus evidencias reales (commits, código y despliegue). Tu selección se
          guarda automáticamente y alimenta tu resumen en <a class="enlace-accion" href="competencias.html">Competencias</a>.
        </p>

        <div class="tabla-rubrica-envoltura">
          <table class="tabla-rubrica">
            <caption class="solo-lectores">Rúbrica de 4 niveles para autoevaluar este módulo</caption>
            <thead>
              <tr>
                <th scope="col">Criterio</th>
                <th scope="col">Inicial</th>
                <th scope="col">En desarrollo</th>
                <th scope="col">Logrado</th>
                <th scope="col">Destacado</th>
              </tr>
            </thead>
            <tbody>
              ${filasTablaHtml}
            </tbody>
          </table>
        </div>

        <div class="caja-resumen-pr">
          <h3>Resumen listo para tu Pull Request</h3>
          <p>
            Genera un bloque Markdown con el proyecto, tu autoevaluación en cada criterio y los espacios para contar
            qué fue lo más difícil y qué le preguntaste a la IA.
          </p>
          <div class="grupo-acciones">
            <button type="button" class="boton boton-primario" id="boton-generar-resumen-pr">
              Generar resumen para mi Pull Request
            </button>
            <a class="boton boton-sutil" href="competencias.html">Ver mi balance en Competencias</a>
          </div>
          <div class="estado-guardado" id="estado-resumen-pr" aria-live="polite"></div>
          <div id="contenedor-vista-resumen-pr" hidden style="margin-top: 0.85rem;">
            <div class="bloque-codigo" style="margin: 0;">
              <div class="bloque-codigo-titulo">Resumen Markdown generado para tu Pull Request</div>
              <pre><code id="codigo-resumen-pr"></code></pre>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ===========================================================================
  // Barra lateral tipo Platzi (acordeón de 8 módulos + drawer accesible en móvil)
  // ===========================================================================

  function construirSidebarCurso(moduloActivo, claseActiva, datosProgreso, estadoSesion) {
    const esEstudiante = ACCESO ? ACCESO.esEstudiante(estadoSesion) : false;
    const entregasMap = APP.obtenerEntregasUsuarioMapa ? APP.obtenerEntregasUsuarioMapa() : {};

    const modulosHtml = RUTA.modulos
      .map(function (mod) {
        const permitidoPorRol = ACCESO ? ACCESO.puedeVerModulo(mod.id, estadoSesion) : true;
        const bloqueoProgMod =
          esEstudiante && permitidoPorRol && window.PROGRESION
            ? window.PROGRESION.detalleBloqueoModulo(mod.id, datosProgreso, entregasMap)
            : { bloqueado: false };
        const desbloqueado = permitidoPorRol && !bloqueoProgMod.bloqueado;
        const esModuloActual = mod.id === moduloActivo.id;
        const avanceUnificado = PROGRESO.calcularAvanceModulo(mod, datosProgreso);
        const progresoClases = CLASES.calcularProgresoClasesModulo(mod.id, datosProgreso, RUTA_CLASES);
        const clasesMod = CLASES.obtenerClasesModulo(mod.id, RUTA_CLASES);

        const listaClasesHtml = clasesMod
          .map(function (clase) {
            const vista = esEstudiante && CLASES.estaClaseVista(mod.id, clase.id, datosProgreso);
            const esActual = esModuloActual && claseActiva && clase.id === claseActiva.id;
            const iconoTipo = CLASES.obtenerIconoClase(clase);
            const claseDisponibleMod =
              !desbloqueado
                ? false
                : !esEstudiante || !window.PROGRESION
                  ? true
                  : window.PROGRESION.claseDisponible(clase.id, datosProgreso);

            let estadoIcono = "○";
            let estadoTexto = "Pendiente";
            if (!desbloqueado || !claseDisponibleMod) {
              estadoIcono = "🔒";
              estadoTexto = "Bloqueada";
            } else if (esActual) {
              estadoIcono = "●";
              estadoTexto = vista ? "Actual (vista)" : "Actual";
            } else if (vista) {
              estadoIcono = "✓";
              estadoTexto = "Vista";
            }

            const clasesCss = [
              "clase-sidebar-item",
              esActual ? "clase-item-actual" : "",
              vista ? "clase-item-vista" : "",
              !desbloqueado || !claseDisponibleMod ? "clase-item-bloqueada" : ""
            ]
              .filter(Boolean)
              .join(" ");

            const duracionHtml = clase.duracionMin
              ? `<span class="clase-sidebar-duracion">${clase.duracionMin} min</span>`
              : "";
            const opcionalHtml = clase.opcional
              ? `<span class="clase-sidebar-opcional">Opcional</span>`
              : "";

            if (!permitidoPorRol) {
              return `
                <li>
                  <div class="${clasesCss}" aria-disabled="true">
                    <span class="clase-sidebar-estado" aria-hidden="true">${estadoIcono}</span>
                    <span class="clase-sidebar-icono" aria-hidden="true">${iconoTipo}</span>
                    <span class="clase-sidebar-cuerpo">
                      <span class="clase-sidebar-titulo">${APP.escaparHtml(clase.titulo)}</span>
                      <span class="clase-sidebar-meta">${duracionHtml}${opcionalHtml}</span>
                    </span>
                    <span class="solo-lectores">(${estadoTexto})</span>
                  </div>
                </li>
              `;
            }

            return `
              <li>
                <a
                  href="modulo.html?id=${encodeURIComponent(mod.id)}&clase=${encodeURIComponent(clase.id)}"
                  class="${clasesCss}"
                  data-ir-modulo="${APP.escaparHtml(mod.id)}"
                  data-ir-clase="${APP.escaparHtml(clase.id)}"
                  ${!desbloqueado || !claseDisponibleMod ? 'aria-disabled="true"' : ""}
                  ${esActual ? 'aria-current="page"' : ""}
                >
                  <span class="clase-sidebar-estado" aria-hidden="true">${estadoIcono}</span>
                  <span class="clase-sidebar-icono" aria-hidden="true">${iconoTipo}</span>
                  <span class="clase-sidebar-cuerpo">
                    <span class="clase-sidebar-titulo">${APP.escaparHtml(clase.titulo)}</span>
                    <span class="clase-sidebar-meta">${duracionHtml}${opcionalHtml}</span>
                  </span>
                  <span class="solo-lectores">(${estadoTexto})</span>
                </a>
              </li>
            `;
          })
          .join("");

        const barraProgresoSidebarHtml = esEstudiante
          ? `
            <div class="sidebar-progreso-modulo">
              <span id="sidebar-progreso-${APP.escaparHtml(mod.id)}" class="sidebar-progreso-texto">
                ${progresoClases.vistas} de ${progresoClases.total} clases · ${avanceUnificado.porcentaje} %
              </span>
              <div
                class="barra-progreso barra-progreso-sidebar"
                role="progressbar"
                aria-label="Progreso de Semana ${APP.escaparHtml(mod.semana)}"
                aria-valuenow="${avanceUnificado.porcentaje}"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div id="sidebar-barra-${APP.escaparHtml(mod.id)}" class="barra-progreso-relleno" style="width: ${avanceUnificado.porcentaje}%;"></div>
              </div>
            </div>
          `
          : "";

        return `
          <details class="acordeon-modulo-sidebar${!desbloqueado ? " acordeon-modulo-bloqueado" : ""}" ${esModuloActual ? "open" : ""}>
            <summary class="acordeon-modulo-resumen">
              <div class="acordeon-modulo-cabecera">
                <span class="acordeon-modulo-semana">
                  <span aria-hidden="true">${desbloqueado ? APP.escaparHtml(mod.emoji) : "🔒"}</span>
                  Semana ${APP.escaparHtml(mod.semana)}
                </span>
                ${esEstudiante ? `<span class="acordeon-modulo-pct">${avanceUnificado.porcentaje}%</span>` : ""}
              </div>
              <span class="acordeon-modulo-titulo">${APP.escaparHtml(mod.titulo)}</span>
            </summary>

            <div class="acordeon-modulo-cuerpo">
              ${barraProgresoSidebarHtml}
              ${
                !permitidoPorRol
                  ? `<p class="sidebar-nota-bloqueo">Se desbloquea al completar el reto de GitHub.</p>`
                  : bloqueoProgMod.bloqueado
                    ? `<p class="sidebar-nota-bloqueo">${APP.escaparHtml(bloqueoProgMod.mensaje)}</p>`
                    : ""
              }
              <ol class="lista-clases-sidebar">${listaClasesHtml}</ol>
            </div>
          </details>
        `;
      })
      .join("");

    return `
      <div class="curso-backdrop${drawerAbierto ? " curso-backdrop-visible" : ""}" id="curso-backdrop" ${drawerAbierto ? "" : "hidden"}></div>
      <aside
        id="panel-sidebar-clases"
        class="curso-sidebar${drawerAbierto ? " curso-drawer-abierto" : ""}"
        aria-label="Temario y clases de los ${RUTA.modulos.length} módulos"
      >
        <div class="curso-sidebar-cabecera">
          <div>
            <h2 class="curso-sidebar-titulo">Temario de la ruta</h2>
            <p class="curso-sidebar-subtitulo">${RUTA.modulos.length} módulos · orden sugerido</p>
          </div>
          <button
            type="button"
            class="boton-cerrar-drawer"
            id="boton-cerrar-drawer"
            aria-label="Cerrar panel de clases"
          >✕</button>
        </div>
        <div class="curso-sidebar-scroll">
          ${modulosHtml}
        </div>
      </aside>
    `;
  }

  // ===========================================================================
  // Zona principal: barra de acciones, pestañas accesibles y tipos de clase
  // ===========================================================================

  function construirBarraAccionesClase(modulo, clase, datosProgreso, estadoSesion) {
    const esMentor = ACCESO ? ACCESO.esMentor(estadoSesion) : false;
    const puedeGuardar = ACCESO ? ACCESO.puedeGuardarProgreso(estadoSesion) : false;
    const mostrarControlesSoloLectura = !esMentor || verComoEstudianteMentor;
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';
    const avisoSoloLectura =
      !esMentor && ACCESO ? ACCESO.construirAvisoSoloLectura(estadoSesion) : "";
    const vista = puedeGuardar && CLASES.estaClaseVista(modulo.id, clase.id, datosProgreso);
    const prev = CLASES.claseAnterior(modulo.id, clase.id, RUTA.modulos, RUTA_CLASES);
    const next = CLASES.claseSiguiente(modulo.id, clase.id, RUTA.modulos, RUTA_CLASES);

    const prevBloqueado = prev && ACCESO && !ACCESO.puedeVerModulo(prev.moduloId, estadoSesion);
    const nextBloqueado = next && ACCESO && !ACCESO.puedeVerModulo(next.moduloId, estadoSesion);

    const botonAnteriorHtml = prev
      ? `<button
           type="button"
           class="boton boton-sutil"
           id="boton-clase-anterior"
           data-nav-modulo="${APP.escaparHtml(prev.moduloId)}"
           data-nav-clase="${APP.escaparHtml(prev.claseId)}"
           ${prevBloqueado ? "disabled" : ""}
         >← Anterior</button>`
      : `<button type="button" class="boton boton-sutil" disabled>← Anterior</button>`;

    const botonMarcarHtml = mostrarControlesSoloLectura
      ? `
      <button
        type="button"
        class="boton ${vista ? "boton-clase-vista" : "boton-primario"}"
        id="boton-marcar-clase"
        aria-pressed="${vista ? "true" : "false"}"
        ${attrsBloqueo}
      >
        ${vista ? "Vista ✓" : "✓ Marcar como vista"}
      </button>
    `
      : "";

    const etiquetaSiguiente = nextBloqueado
      ? "🔒 Siguiente módulo"
      : next && next.moduloId !== modulo.id
        ? "Siguiente módulo →"
        : "Siguiente →";

    const botonSiguienteHtml = next
      ? `<button
           type="button"
           class="boton boton-secundario"
           id="boton-clase-siguiente"
           data-nav-modulo="${APP.escaparHtml(next.moduloId)}"
           data-nav-clase="${APP.escaparHtml(next.claseId)}"
         >${etiquetaSiguiente}</button>`
      : `<a class="boton boton-secundario" href="competencias.html">Ver competencias →</a>`;

    return `
      <div class="barra-acciones-clase" role="group" aria-label="Navegación y estado de la clase">
        ${botonAnteriorHtml}
        ${botonMarcarHtml}
        ${botonSiguienteHtml}
      </div>
      ${avisoSoloLectura}
    `;
  }

  function construirPestanasClaseHtml(modulo, clase, estado, estadoSesion) {
    const esMentor = ACCESO ? ACCESO.esMentor(estadoSesion) : false;
    const puedeGuardar = ACCESO ? ACCESO.puedeGuardarProgreso(estadoSesion) : false;
    const mostrarNotas = !esMentor || verComoEstudianteMentor;
    const attrsBloqueo = puedeGuardar ? "" : 'disabled aria-disabled="true"';
    const avisoSoloLectura = !esMentor && ACCESO ? ACCESO.construirAvisoSoloLectura(estadoSesion) : "";
    const pestanas = CLASES.obtenerPestanasClase(clase).filter(function (p) {
      return mostrarNotas || p.id !== "notas";
    });
    const idsValidos = pestanas.map(function (p) {
      return p.id;
    });
    if (idsValidos.indexOf(pestanaActiva) === -1) {
      pestanaActiva = "resumen";
    }

    const botonesHtml = pestanas
      .map(function (p) {
        const activa = p.id === pestanaActiva;
        return `
          <button
            type="button"
            role="tab"
            id="tab-${p.id}"
            class="pestana-boton${activa ? " pestana-boton-activa" : ""}"
            aria-selected="${activa ? "true" : "false"}"
            aria-controls="panel-${p.id}"
            tabindex="${activa ? "0" : "-1"}"
            data-tab-id="${p.id}"
          >${APP.escaparHtml(p.etiqueta)}</button>
        `;
      })
      .join("");

    const notaValor = (estado.notasClases && estado.notasClases[clase.id]) || "";
    const chipsCompetencias = (modulo.competencias || [])
      .map(function (idComp) {
        return `<a class="etiqueta etiqueta-primaria" style="text-decoration: none;" href="competencias.html#${encodeURIComponent(idComp)}">${APP.escaparHtml(APP.obtenerNombreCompetencia(idComp))}</a>`;
      })
      .join("");

    const panelResumenHtml = `
      <div role="tabpanel" id="panel-resumen" aria-labelledby="tab-resumen" class="pestana-panel" ${pestanaActiva === "resumen" ? "" : "hidden"}>
        <p>${APP.formatearTextoSeguro(clase.descripcion || modulo.objetivo)}</p>
        ${
          chipsCompetencias
            ? `<div class="lista-chips-competencias" aria-label="Competencias de este módulo">${chipsCompetencias}</div>`
            : ""
        }
      </div>
    `;

    const recursosHtml = construirListaRecursosConsulta(modulo);
    const descargasHtml = construirSeccionDescargas(modulo);
    const panelRecursosHtml = `
      <div role="tabpanel" id="panel-recursos" aria-labelledby="tab-recursos" class="pestana-panel" ${pestanaActiva === "recursos" ? "" : "hidden"}>
        ${recursosHtml || "<p>Este módulo no tiene enlaces adicionales en Explora.</p>"}
        ${descargasHtml}
      </div>
    `;

    const panelNotasHtml = mostrarNotas
      ? `
      <div role="tabpanel" id="panel-notas" aria-labelledby="tab-notas" class="pestana-panel" ${pestanaActiva === "notas" ? "" : "hidden"}>
        ${avisoSoloLectura}
        <div class="campo-grupo" style="margin-bottom: 0;">
          <label class="campo-etiqueta" for="nota-clase-actual">Mis notas sobre "${APP.escaparHtml(clase.titulo)}"</label>
          <span class="campo-ayuda">Se guarda automáticamente en este navegador y en tu cuenta de Supabase (clave <code>nota:${APP.escaparHtml(clase.id)}</code>).</span>
          <textarea
            id="nota-clase-actual"
            class="campo-area"
            data-nota-clase="${APP.escaparHtml(clase.id)}"
            ${attrsBloqueo}
            placeholder="Anota comandos, ideas clave o dudas para preguntarle a tu mentor..."
          >${APP.escaparHtml(notaValor)}</textarea>
          <div class="estado-guardado" id="guardado-nota-clase" aria-live="polite"></div>
        </div>
      </div>
    `
      : "";

    let panelAlternativasHtml = "";
    if (Array.isArray(clase.alternativas) && clase.alternativas.length > 0) {
      const videosAltHtml = clase.alternativas
        .map(function (alt) {
          const urlAlt = CLASES.construirUrlEmbed(alt.video);
          return `
            <article class="tarjeta-video-alternativo">
              <h3>${APP.escaparHtml(alt.titulo)}</h3>
              <div class="reproductor-marco">
                <iframe
                  src="${APP.escaparHtml(urlAlt)}"
                  title="Video alternativo: ${APP.escaparHtml(alt.titulo)}"
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowfullscreen
                ></iframe>
              </div>
              <div class="video-creditos">
                <span>Por <strong>${APP.escaparHtml(alt.video.autor)}</strong></span>
                <a class="enlace-accion" href="${APP.escaparHtml(alt.video.fuente)}" target="_blank" rel="noopener noreferrer">
                  Ver el curso completo ↗
                </a>
              </div>
            </article>
          `;
        })
        .join("");

      panelAlternativasHtml = `
        <div role="tabpanel" id="panel-alternativas" aria-labelledby="tab-alternativas" class="pestana-panel" ${pestanaActiva === "alternativas" ? "" : "hidden"}>
          <p class="campo-ayuda" style="margin-bottom: 1rem;">
            Otra forma de ver el mismo tema. Estos videos son opcionales y no cuentan para el porcentaje del módulo.
          </p>
          <div class="lista-videos-alternativos">${videosAltHtml}</div>
        </div>
      `;
    }

    return `
      <section class="pestanas-clase" aria-label="Información complementaria de la clase">
        <div class="pestanas-lista" role="tablist" aria-label="Secciones de la clase">
          ${botonesHtml}
        </div>
        ${panelResumenHtml}
        ${panelRecursosHtml}
        ${panelNotasHtml}
        ${panelAlternativasHtml}
      </section>
    `;
  }

  function construirContenidoClasePrincipal(modulo, clase, estado, avance, datosProgreso, estadoSesion) {
    const barraAcciones = construirBarraAccionesClase(modulo, clase, datosProgreso, estadoSesion);
    const badgeOpcional = clase.opcional
      ? `<span class="etiqueta etiqueta-neutra">Opcional</span>`
      : "";
    const avisoOpcionalHtml = clase.opcional
      ? `<div class="alerta alerta-info alerta-compacta" role="status" style="margin-bottom: 0.9rem;">
           <span class="alerta-icono" aria-hidden="true">ℹ️</span>
           <div class="alerta-cuerpo">
             <p class="alerta-mensaje">Esta clase es opcional: no cuenta para tu progreso</p>
           </div>
         </div>`
      : "";
    const bloqueDesbloqueoM0 =
      modulo.id === "m0" && ACCESO ? ACCESO.construirBloqueDesbloqueoM0(estadoSesion) : "";

    // 0. CLASE DE LECTURA GUIADA ("bienvenida" y "articulo" comparten un solo renderizador)
    if (clase.tipo === "bienvenida" || clase.tipo === "articulo") {
      const esBienvenida = clase.tipo === "bienvenida";
      const textoDuracion = clase.duracionMin ? " · " + clase.duracionMin + " min de lectura" : "";
      const iconoClase = CLASES.obtenerIconoClase(clase);
      const etiquetaClase = CLASES.obtenerEtiquetaTipoClase(clase);

      let videoMentorHtml = "";
      if (esBienvenida && clase.videoMentor) {
        const videoObj =
          typeof clase.videoMentor === "string"
            ? { id: clase.videoMentor, inicio: 0, fin: null }
            : clase.videoMentor;
        const urlMentor = CLASES.construirUrlEmbed(videoObj);
        if (urlMentor) {
          videoMentorHtml = `
            <div class="reproductor-marco" style="margin-bottom: 1.25rem;">
              <iframe
                src="${APP.escaparHtml(urlMentor)}"
                title="Video de bienvenida del mentor: ${APP.escaparHtml(clase.titulo)}"
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowfullscreen
              ></iframe>
            </div>
          `;
        }
      }

      const seccionesContenidoHtml = (clase.contenido || [])
        .map(function (bloque) {
          const tituloHtml = bloque.titulo ? `<h2>${APP.escaparHtml(bloque.titulo)}</h2>` : "";
          const parrafoHtml = bloque.texto ? `<p>${APP.formatearTextoSeguro(bloque.texto)}</p>` : "";
          const listaHtml =
            Array.isArray(bloque.lista) && bloque.lista.length > 0
              ? `<ul class="bienvenida-lista">${bloque.lista
                  .map(function (item) {
                    return `<li>${APP.formatearTextoSeguro(item)}</li>`;
                  })
                  .join("")}</ul>`
              : "";
          const pasosHtml =
            Array.isArray(bloque.pasos) && bloque.pasos.length > 0
              ? `<ol class="bienvenida-pasos">${bloque.pasos
                  .map(function (paso) {
                    return `<li>${APP.formatearTextoSeguro(paso)}</li>`;
                  })
                  .join("")}</ol>`
              : "";
          const notaHtml = bloque.nota
            ? `<p class="bienvenida-nota"><span aria-hidden="true">💡</span> ${APP.formatearTextoSeguro(bloque.nota)}</p>`
            : "";

          return `
            <section class="bienvenida-bloque">
              ${tituloHtml}
              ${parrafoHtml}
              ${listaHtml}
              ${pasosHtml}
              ${notaHtml}
            </section>
          `;
        })
        .join("");

      let ctaFinalHtml = "";
      if (esBienvenida) {
        const siguienteClase = CLASES.claseSiguiente(modulo.id, clase.id, RUTA.modulos, RUTA_CLASES);
        const idDestino = siguienteClase ? siguienteClase.claseId : "m0-c01";
        const modDestino = siguienteClase ? siguienteClase.moduloId : modulo.id;
        ctaFinalHtml = `
          <div class="bienvenida-cta-final">
            <a
              class="boton boton-primario"
              id="boton-empezar-reto-inicial"
              href="modulo.html?id=${encodeURIComponent(modDestino)}&clase=${encodeURIComponent(idDestino)}"
              data-ir-modulo="${APP.escaparHtml(modDestino)}"
              data-ir-clase="${APP.escaparHtml(idDestino)}"
            >
              Empezar: Reto inicial →
            </a>
          </div>
        `;
      }

      return `
        <article class="clase-escenario-bienvenida">
          ${videoMentorHtml}
          <div class="tarjeta articulo-bienvenida">
            <header class="bienvenida-cabecera">
              <div class="clase-cabecera-etiquetas">
                <span class="etiqueta etiqueta-primaria"><span aria-hidden="true">${iconoClase}</span> ${APP.escaparHtml(etiquetaClase)}</span>
                ${badgeOpcional}
              </div>
              <h1 id="titulo-clase-actual" tabindex="-1">${APP.escaparHtml(clase.titulo)}</h1>
              <p class="bienvenida-bajada">
                ${APP.formatearTextoSeguro(clase.descripcion || "")}
                ${textoDuracion ? `<span class="bienvenida-duracion">${APP.escaparHtml(textoDuracion)}</span>` : ""}
              </p>
            </header>

            ${seccionesContenidoHtml}
            ${ctaFinalHtml}
          </div>

          ${barraAcciones}
        </article>
      `;
    }

    // 1. CLASE DE VIDEO INCRUSTADO
    if (clase.tipo === "video" && clase.video) {
      const urlEmbed = CLASES.construirUrlEmbed(clase.video);
      const urlDirectaYT =
        "https://www.youtube.com/watch?v=" +
        encodeURIComponent(clase.video.id) +
        (typeof clase.video.inicio === "number" && clase.video.inicio > 0
          ? "&t=" + Math.floor(clase.video.inicio) + "s"
          : "");
      const textoDuracion = clase.duracionMin ? " · " + clase.duracionMin + " min" : "";

      return `
        <article class="clase-escenario-video">
          ${avisoOpcionalHtml}
          <div class="reproductor-marco" id="reproductor-yt-host">
            <iframe
              id="iframe-video-clase"
              src="${APP.escaparHtml(urlEmbed)}"
              title="Video: ${APP.escaparHtml(clase.titulo)}"
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowfullscreen
            ></iframe>
          </div>

          <div id="aviso-video-error" class="alerta alerta-info alerta-compacta" role="status" hidden style="margin-top: 0.75rem;">
            <span class="alerta-icono" aria-hidden="true">ℹ️</span>
            <div class="alerta-cuerpo">
              <p class="alerta-mensaje">Si el video no carga, ábrelo en YouTube ↗</p>
              <div class="alerta-acciones">
                <a class="boton boton-secundario" href="${APP.escaparHtml(urlDirectaYT)}" target="_blank" rel="noopener noreferrer">
                  Abrir en YouTube al minuto exacto ↗
                </a>
              </div>
            </div>
          </div>

          <header class="clase-cabecera">
            <div class="clase-cabecera-etiquetas">
              <span class="etiqueta etiqueta-primaria">▶ Video</span>
              ${badgeOpcional}
            </div>
            <h1 id="titulo-clase-actual" tabindex="-1">${APP.escaparHtml(clase.titulo)}</h1>
            <div class="video-creditos">
              <span>Por <strong>${APP.escaparHtml(clase.video.autor)}</strong>${APP.escaparHtml(textoDuracion)}</span>
              <a
                class="enlace-accion"
                href="${APP.escaparHtml(clase.video.fuente)}"
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver el curso completo ↗ <span class="solo-lectores">(abre en una pestaña nueva)</span>
              </a>
            </div>
          </header>

          ${barraAcciones}
          ${construirPestanasClaseHtml(modulo, clase, estado, estadoSesion)}
        </article>
      `;
    }

    // 2. CLASE DE RECURSO EXTERNO (lectura, documentacion, curso, juego, video-enlace)
    if (clase.tipo !== "seccion") {
      const icono = CLASES.obtenerIconoClase(clase);
      const etiquetaTipo = CLASES.obtenerEtiquetaTipoClase(clase);
      const textoDuracion = clase.duracionMin ? " · " + clase.duracionMin + " min" : "";
      const enlaceValido = APP.esUrlWebValida(clase.enlace);

      return `
        <article class="clase-escenario-recurso">
          ${avisoOpcionalHtml}
          <div class="tarjeta tarjeta-recurso-clase">
            <div class="clase-cabecera-etiquetas">
              <span class="etiqueta etiqueta-primaria"><span aria-hidden="true">${icono}</span> ${APP.escaparHtml(etiquetaTipo)}</span>
              ${badgeOpcional}
            </div>
            <h1 id="titulo-clase-actual" tabindex="-1">${APP.escaparHtml(clase.titulo)}</h1>
            <p class="recurso-clase-meta">
              Por <strong>${APP.escaparHtml(clase.autor || "Recurso recomendado")}</strong>${APP.escaparHtml(textoDuracion)}
            </p>
            <p class="recurso-clase-descripcion">${APP.formatearTextoSeguro(clase.descripcion || "")}</p>
            <div class="grupo-acciones">
              ${
                enlaceValido
                  ? `<a class="boton boton-primario" href="${APP.escaparHtml(clase.enlace.trim())}" target="_blank" rel="noopener noreferrer">
                       Abrir recurso ↗ <span class="solo-lectores">(abre en una pestaña nueva)</span>
                     </a>`
                  : `<span class="etiqueta etiqueta-pendiente">Recurso por confirmar</span>`
              }
            </div>
          </div>

          ${barraAcciones}
          ${construirPestanasClaseHtml(modulo, clase, estado, estadoSesion)}
        </article>
      `;
    }

    // 3. CLASE DE SECCIÓN EXISTENTE (reto, practica, construye, usoIA, reflexiona, evalua)
    const puedeGuardar = ACCESO ? ACCESO.puedeGuardarProgreso(estadoSesion) : false;
    const avisoSoloLecturaSeccion = ACCESO ? ACCESO.construirAvisoSoloLectura(estadoSesion) : "";
    let seccionHtml = "";
    if (clase.seccion === "reto") {
      seccionHtml =
        construirSeccionReto(modulo, estado, avance.estadoFases.reto, puedeGuardar) +
        (Array.isArray(modulo.descargas) && modulo.descargas.length > 0
          ? construirSeccionDescargas(modulo)
          : "");
    } else if (clase.seccion === "practica") {
      seccionHtml = construirSeccionPractica(modulo, estado, avance.estadoFases.practica, puedeGuardar);
    } else if (clase.seccion === "construye") {
      seccionHtml =
        construirSeccionConstruye(modulo, estado, avance.estadoFases.construye, puedeGuardar, estadoSesion) +
        bloqueDesbloqueoM0;
    } else if (clase.seccion === "usoIA") {
      seccionHtml = construirSeccionUsoIA(modulo);
    } else if (clase.seccion === "reflexiona") {
      seccionHtml = construirSeccionReflexiona(modulo, estado, avance.estadoFases.reflexiona, puedeGuardar);
    } else if (clase.seccion === "evalua") {
      seccionHtml =
        construirSeccionEvalua(modulo, estado, avance.estadoFases.evalua, puedeGuardar) +
        bloqueDesbloqueoM0;
    }

    return `
      <article class="clase-escenario-seccion">
        <header class="clase-cabecera clase-cabecera-seccion">
          <div class="clase-cabecera-etiquetas">
            <span class="etiqueta etiqueta-neutra">
              <span aria-hidden="true">${CLASES.obtenerIconoClase(clase)}</span>
              Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.titulo)}
            </span>
            ${badgeOpcional}
          </div>
          <h1 id="titulo-clase-actual" tabindex="-1">${APP.escaparHtml(clase.titulo)}</h1>
          ${clase.descripcion ? `<p style="margin-bottom: 0; color: var(--color-texto-secundario);">${APP.formatearTextoSeguro(clase.descripcion)}</p>` : ""}
        </header>

        ${avisoSoloLecturaSeccion}
        ${seccionHtml}
        ${barraAcciones}
      </article>
    `;
  }

  // ===========================================================================
  // Render principal de la vista de curso
  // ===========================================================================

  function construirAvisoArranqueM0(modulo, datosProgreso, estadoSesion) {
    const esEstudiante = ACCESO ? ACCESO.esEstudiante(estadoSesion) : false;
    if (!esEstudiante || !modulo || modulo.id !== "m0" || !window.PROGRESION) {
      return "";
    }
    if (!window.PROGRESION.faltanClasesInicialesM0(datosProgreso)) {
      return "";
    }
    return `
      <div class="alerta alerta-info" role="status" id="aviso-arranque-m0" style="margin-bottom: 1rem;">
        <span class="alerta-icono" aria-hidden="true">ℹ️</span>
        <div class="alerta-cuerpo">
          <p class="alerta-mensaje">¿Ya leíste estas clases antes de crear tu cuenta? Márcalas como vistas para continuar</p>
          <div class="alerta-acciones">
            <button type="button" class="boton boton-primario" id="boton-atajo-m0-iniciales">
              Sí, ya las vi
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function marcarClasesInicialesM0() {
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (!ACCESO || !ACCESO.esEstudiante(estadoSesion) || !window.PROGRESION) {
      return false;
    }
    const datosProgreso = APP.obtenerEstadoProgreso();
    const iniciales = window.PROGRESION.obtenerClasesInicialesM0(RUTA_CLASES);
    iniciales.forEach(function (c) {
      if (!CLASES.estaClaseVista("m0", c.id, datosProgreso)) {
        PROGRESO.registrarClaseVista(datosProgreso, "m0", c.id, true);
      }
    });
    APP.actualizarCabeceraProgreso();
    if (window.TOASTS && typeof window.TOASTS.mostrar === "function") {
      window.TOASTS.mostrar({ tipo: "exito", mensaje: "Clases iniciales de Semana 0 marcadas como vistas." });
    }
    if (moduloActual && moduloActual.id === "m0") {
      dibujarModulo();
    }
    return true;
  }

  function construirBloqueDespuesDelVideoHtml(modulo, clase, estado, datosProgreso, estadoSesion) {
    const barraAcciones = construirBarraAccionesClase(modulo, clase, datosProgreso, estadoSesion);
    const badgeOpcional = clase.opcional
      ? `<span class="etiqueta etiqueta-neutra">Opcional</span>`
      : "";
    const urlDirectaYT =
      "https://www.youtube.com/watch?v=" +
      encodeURIComponent(clase.video.id) +
      (typeof clase.video.inicio === "number" && clase.video.inicio > 0
        ? "&t=" + Math.floor(clase.video.inicio) + "s"
        : "");
    const textoDuracion = clase.duracionMin ? " · " + clase.duracionMin + " min" : "";

    return `
      <div id="aviso-video-error" class="alerta alerta-info alerta-compacta" role="status" hidden style="margin-top: 0.75rem;">
        <span class="alerta-icono" aria-hidden="true">ℹ️</span>
        <div class="alerta-cuerpo">
          <p class="alerta-mensaje">Si el video no carga, ábrelo en YouTube ↗</p>
          <div class="alerta-acciones">
            <a class="boton boton-secundario" href="${APP.escaparHtml(urlDirectaYT)}" target="_blank" rel="noopener noreferrer">
              Abrir en YouTube al minuto exacto ↗
            </a>
          </div>
        </div>
      </div>

      <header class="clase-cabecera">
        <div class="clase-cabecera-etiquetas">
          <span class="etiqueta etiqueta-primaria">▶ Video</span>
          ${badgeOpcional}
        </div>
        <h1 id="titulo-clase-actual" tabindex="-1">${APP.escaparHtml(clase.titulo)}</h1>
        <div class="video-creditos">
          <span>Por <strong>${APP.escaparHtml(clase.video.autor)}</strong>${APP.escaparHtml(textoDuracion)}</span>
          <a
            class="enlace-accion"
            href="${APP.escaparHtml(clase.video.fuente)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver el curso completo ↗ <span class="solo-lectores">(abre en una pestaña nueva)</span>
          </a>
        </div>
      </header>

      ${barraAcciones}
      ${construirPestanasClaseHtml(modulo, clase, estado, estadoSesion)}
    `;
  }

  function dibujarModulo(opciones) {
    const opts = opciones || {};
    limpiarTrampaFocoDrawer();

    const modulo = moduloActual;
    const datosProgreso = APP.obtenerEstadoProgreso();
    const estado = PROGRESO.obtenerModulo(datosProgreso, modulo.id);
    const avance = PROGRESO.calcularAvanceModulo(modulo, datosProgreso);
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const esMentor = ACCESO ? ACCESO.esMentor(estadoSesion) : false;
    const esEstudiante = ACCESO ? ACCESO.esEstudiante(estadoSesion) : false;
    const entregasMap = APP.obtenerEntregasUsuarioMapa ? APP.obtenerEntregasUsuarioMapa() : {};

    let clase = CLASES.buscarClasePorId(modulo.id, claseActualId, RUTA_CLASES);
    if (!clase) {
      clase = CLASES.obtenerPrimeraClaseNoVista(modulo.id, datosProgreso, RUTA_CLASES);
      claseActualId = clase ? clase.id : null;
    }

    if (!clase) {
      claseRenderizadaActual = null;
      pintarModuloNoEncontrado(modulo.id);
      return;
    }

    // Progresión obligatoria (solo para rol estudiante): módulo o clase bloqueados.
    const bloqueoModProg =
      esEstudiante && window.PROGRESION
        ? window.PROGRESION.detalleBloqueoModulo(modulo.id, datosProgreso, entregasMap)
        : { bloqueado: false };

    const clasePendientePrev =
      esEstudiante && !bloqueoModProg.bloqueado && window.PROGRESION
        ? window.PROGRESION.primeraClasePendienteAnterior(clase.id, datosProgreso, RUTA_CLASES)
        : null;

    const bloqueadoPorProgresion = bloqueoModProg.bloqueado || Boolean(clasePendientePrev);

    if (esEstudiante && !bloqueadoPorProgresion) {
      CLASES.guardarUltimaClaseVista(modulo.id, clase.id);
    }

    document.title =
      clase.titulo + " · Semana " + modulo.semana + " — " + RUTA.meta.titulo;

    const bannerMentorModuloHtml = esMentor
      ? `
        <div class="banner-vista-mentor" role="status">
          <span>🧑‍🏫 Vista de mentor</span>
          <button
            type="button"
            id="boton-toggle-vista-estudiante-modulo"
            class="boton boton-sutil"
            aria-pressed="${verComoEstudianteMentor ? "true" : "false"}"
          >
            ${verComoEstudianteMentor ? "👁 Ver como estudiante (activo · volver)" : "👁 Ver como estudiante"}
          </button>
        </div>
      `
      : "";

    const pillProgresoTopHtml = esEstudiante
      ? `<span id="modulo-porcentaje-pill" class="etiqueta ${avance.terminado ? "etiqueta-primaria" : "etiqueta-neutra"}">
           ${avance.porcentaje}% completado
         </span>`
      : "";

    const barraProgresoTopHtml = esEstudiante
      ? `
        <div
          class="barra-progreso curso-barra-progreso-top"
          role="progressbar"
          aria-label="Progreso de Semana ${APP.escaparHtml(modulo.semana)}"
          aria-valuenow="${avance.porcentaje}"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div id="modulo-barra-progreso-relleno" class="barra-progreso-relleno" style="width: ${avance.porcentaje}%;"></div>
        </div>
      `
      : "";

    const barraSupInternaHtml = `
      <div class="curso-barra-izq">
        <a class="enlace-volver" href="index.html">← Mapa de la ruta</a>
        <span class="curso-modulo-resumen-top">
          <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
          Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.titulo)}
        </span>
      </div>
      <div class="curso-barra-der">
        ${pillProgresoTopHtml}
        <button
          type="button"
          class="boton boton-sutil boton-abrir-clases"
          id="boton-abrir-clases"
          aria-expanded="${drawerAbierto ? "true" : "false"}"
          aria-controls="panel-sidebar-clases"
        >☰ Clases del módulo</button>
      </div>
      ${barraProgresoTopHtml}
    `;

    // =========================================================================
    // RUTA DE VIDEO CON SHELL PERSISTENTE (nunca desmonta ni recarga el iframe)
    // =========================================================================
    const esVideoVisible = !bloqueadoPorProgresion && clase.tipo === "video" && Boolean(clase.video);

    if (esVideoVisible) {
      const avisoOpcionalHtml = clase.opcional
        ? `<div class="alerta alerta-info alerta-compacta" role="status" style="margin-bottom: 0.9rem;">
             <span class="alerta-icono" aria-hidden="true">ℹ️</span>
             <div class="alerta-cuerpo">
               <p class="alerta-mensaje">Esta clase es opcional: no cuenta para tu progreso</p>
             </div>
           </div>`
        : "";
      const avisoArranqueHtml = construirAvisoArranqueM0(modulo, datosProgreso, estadoSesion);
      const sidebarHtml = construirSidebarCurso(modulo, clase, datosProgreso, estadoSesion);
      const despuesVideoHtml = construirBloqueDespuesDelVideoHtml(
        modulo,
        clase,
        estado,
        datosProgreso,
        estadoSesion
      );

      const hostVivo = document.getElementById("reproductor-yt-host");
      const reutilizaMismoVideo = Boolean(
        shellVideoMontado &&
          hostVivo &&
          CLASES.debeReutilizarReproductor(claseRenderizadaActual, clase)
      );

      if (reutilizaMismoVideo) {
        const cambioDeClase = !claseRenderizadaActual || claseRenderizadaActual.id !== clase.id;

        const slotBanner = document.getElementById("slot-banner-mentor");
        const slotBarra = document.getElementById("curso-barra-superior");
        const slotSidebar = document.getElementById("slot-sidebar-curso");
        const slotArranque = document.getElementById("slot-aviso-arranque");
        const slotOpc = document.getElementById("slot-aviso-opcional");
        const slotDespues = document.getElementById("slot-despues-video");
        const avisoFin = document.getElementById("aviso-fin-clase");

        if (slotBanner) slotBanner.innerHTML = bannerMentorModuloHtml;
        if (slotBarra) slotBarra.innerHTML = barraSupInternaHtml;
        if (slotSidebar) slotSidebar.innerHTML = sidebarHtml;
        if (slotArranque) slotArranque.innerHTML = avisoArranqueHtml;
        if (slotOpc) slotOpc.innerHTML = avisoOpcionalHtml;
        if (slotDespues) slotDespues.innerHTML = despuesVideoHtml;

        if (cambioDeClase) {
          if (avisoFin) {
            avisoFin.hidden = true;
            avisoFin.textContent = "";
          }
          prepararEstadoVisualizacionParaClase(modulo, clase);

          if (reproductorYTActual && typeof reproductorYTActual.seekTo === "function") {
            const inicioNuevo =
              typeof clase.video.inicio === "number" && clase.video.inicio >= 0
                ? Math.floor(clase.video.inicio)
                : 0;
            try {
              reproductorYTActual.seekTo(inicioNuevo, true);
              const ifr =
                typeof reproductorYTActual.getIframe === "function"
                  ? reproductorYTActual.getIframe()
                  : null;
              if (ifr) {
                ifr.setAttribute("title", "Video: " + clase.titulo);
              }
            } catch (e) {
              // Ignoramos errores transitorios del player.
            }
          } else {
            // Respaldo sin YouTube IFrame API: actualizamos src del iframe simple (incluye end)
            const iframeSimple = document.getElementById("iframe-video-clase");
            if (iframeSimple) {
              iframeSimple.setAttribute("src", CLASES.construirUrlEmbed(clase.video));
              iframeSimple.setAttribute("title", "Video: " + clase.titulo);
            }
          }
        }

        claseRenderizadaActual = clase;
        conectarEventos(modulo, clase);
        if (ACCESO) {
          ACCESO.conectarAccionesAcceso(contenedorPrincipal);
        }
        if (opts.moverFocoTitulo) {
          const tituloEl = document.getElementById("titulo-clase-actual");
          if (tituloEl && typeof tituloEl.focus === "function") {
            tituloEl.focus();
          }
          APP.anunciar("Clase abierta: " + clase.titulo);
        }
        return;
      }

      // Montaje inicial de un video nuevo (o primer video): creamos el shell con nodos reales
      destruirReproductorYT();
      contenedorPrincipal.textContent = "";

      const slotBanner = document.createElement("div");
      slotBanner.id = "slot-banner-mentor";
      slotBanner.innerHTML = bannerMentorModuloHtml;
      contenedorPrincipal.appendChild(slotBanner);

      const slotBarra = document.createElement("div");
      slotBarra.id = "curso-barra-superior";
      slotBarra.className = "curso-barra-superior";
      slotBarra.innerHTML = barraSupInternaHtml;
      contenedorPrincipal.appendChild(slotBarra);

      const layoutEl = document.createElement("div");
      layoutEl.className = "curso-layout";

      const slotSidebar = document.createElement("div");
      slotSidebar.id = "slot-sidebar-curso";
      slotSidebar.innerHTML = sidebarHtml;
      layoutEl.appendChild(slotSidebar);

      const escenarioEl = document.createElement("div");
      escenarioEl.className = "curso-escenario";

      const slotArranque = document.createElement("div");
      slotArranque.id = "slot-aviso-arranque";
      slotArranque.innerHTML = avisoArranqueHtml;
      escenarioEl.appendChild(slotArranque);

      const articulo = document.createElement("article");
      articulo.className = "clase-escenario-video";

      const slotOpc = document.createElement("div");
      slotOpc.id = "slot-aviso-opcional";
      slotOpc.innerHTML = avisoOpcionalHtml;
      articulo.appendChild(slotOpc);

      const hostEl = document.createElement("div");
      hostEl.className = "reproductor-marco";
      hostEl.id = "reproductor-yt-host";

      // Iframe de respaldo sin API (conserva `end` en la URL para que el tramo termine solo)
      const iframeRespaldo = document.createElement("iframe");
      iframeRespaldo.id = "iframe-video-clase";
      iframeRespaldo.setAttribute("src", CLASES.construirUrlEmbed(clase.video));
      iframeRespaldo.setAttribute("title", "Video: " + clase.titulo);
      iframeRespaldo.setAttribute("loading", "lazy");
      iframeRespaldo.setAttribute(
        "allow",
        "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      );
      iframeRespaldo.setAttribute("allowfullscreen", "");
      hostEl.appendChild(iframeRespaldo);
      articulo.appendChild(hostEl);

      const avisoFinEl = document.createElement("div");
      avisoFinEl.id = "aviso-fin-clase";
      avisoFinEl.className = "alerta alerta-exito alerta-compacta";
      avisoFinEl.setAttribute("role", "status");
      avisoFinEl.hidden = true;
      articulo.appendChild(avisoFinEl);

      const slotDespues = document.createElement("div");
      slotDespues.id = "slot-despues-video";
      slotDespues.innerHTML = despuesVideoHtml;
      articulo.appendChild(slotDespues);

      escenarioEl.appendChild(articulo);
      layoutEl.appendChild(escenarioEl);
      contenedorPrincipal.appendChild(layoutEl);

      shellVideoMontado = true;
      claseRenderizadaActual = clase;

      conectarEventos(modulo, clase);
      if (ACCESO) {
        ACCESO.conectarAccionesAcceso(contenedorPrincipal);
      }
      conectarReproductorYouTube(modulo, clase);

      if (opts.moverFocoTitulo) {
        const tituloEl = document.getElementById("titulo-clase-actual");
        if (tituloEl && typeof tituloEl.focus === "function") {
          tituloEl.focus();
        }
        APP.anunciar("Clase abierta: " + clase.titulo);
      }
      return;
    }

    // =========================================================================
    // CLASES NO-VIDEO O BLOQUEADAS (render estándar)
    // =========================================================================
    destruirReproductorYT();
    claseRenderizadaActual = bloqueadoPorProgresion ? null : clase;

    let escenarioHtml = "";
    if (bloqueoModProg.bloqueado) {
      escenarioHtml = `
        <section class="tarjeta" aria-labelledby="titulo-clase-actual">
          <div class="alerta alerta-bloqueo" role="status">
            <span class="alerta-icono" aria-hidden="true">🔒</span>
            <div class="alerta-cuerpo">
              <h1 id="titulo-clase-actual" class="alerta-titulo" tabindex="-1">${APP.escaparHtml(bloqueoModProg.mensaje)}</h1>
              <p class="alerta-mensaje">Completa el módulo anterior en orden para desbloquear estas clases.</p>
              <div class="alerta-acciones">
                <a class="boton boton-primario" href="${APP.escaparHtml(bloqueoModProg.enlaceAccion)}">
                  ${APP.escaparHtml(bloqueoModProg.textoAccion)}
                </a>
              </div>
            </div>
          </div>
        </section>
      `;
    } else if (clasePendientePrev) {
      const urlPend =
        "modulo.html?id=" +
        encodeURIComponent(modulo.id) +
        "&clase=" +
        encodeURIComponent(clasePendientePrev.id);
      escenarioHtml = `
        ${construirAvisoArranqueM0(modulo, datosProgreso, estadoSesion)}
        <section class="tarjeta" aria-labelledby="titulo-clase-actual">
          <div class="alerta alerta-bloqueo" role="status">
            <span class="alerta-icono" aria-hidden="true">🔒</span>
            <div class="alerta-cuerpo">
              <h1 id="titulo-clase-actual" class="alerta-titulo" tabindex="-1">
                🔒 Primero termina «${APP.escaparHtml(clasePendientePrev.titulo)}»
              </h1>
              <p class="alerta-mensaje">
                Marca como vista la clase anterior para desbloquear «${APP.escaparHtml(clase.titulo)}».
              </p>
              <div class="alerta-acciones">
                <a
                  class="boton boton-primario"
                  href="${APP.escaparHtml(urlPend)}"
                  data-ir-modulo="${APP.escaparHtml(modulo.id)}"
                  data-ir-clase="${APP.escaparHtml(clasePendientePrev.id)}"
                >
                  Ir a «${APP.escaparHtml(clasePendientePrev.titulo)}» →
                </a>
              </div>
            </div>
          </div>
        </section>
      `;
    } else {
      escenarioHtml =
        construirAvisoArranqueM0(modulo, datosProgreso, estadoSesion) +
        construirContenidoClasePrincipal(modulo, clase, estado, avance, datosProgreso, estadoSesion);
    }

    contenedorPrincipal.innerHTML = `
      ${bannerMentorModuloHtml}

      <div class="curso-barra-superior">
        ${barraSupInternaHtml}
      </div>

      <div class="curso-layout">
        ${construirSidebarCurso(modulo, clase, datosProgreso, estadoSesion)}
        <div class="curso-escenario">
          ${escenarioHtml}
        </div>
      </div>
    `;

    conectarEventos(modulo, clase);
    if (ACCESO) {
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
    }

    if (opts.moverFocoTitulo) {
      const tituloEl = document.getElementById("titulo-clase-actual");
      if (tituloEl && typeof tituloEl.focus === "function") {
        tituloEl.focus();
      }
      APP.anunciar("Clase abierta: " + clase.titulo);
    }
  }

  // ===========================================================================
  // Generadores Markdown (bitácora y Pull Request) y celebración
  // ===========================================================================

  function construirPlantillaBitacoraMarkdown(modulo, estado) {
    const fechaHoy = obtenerFechaHoyIso();
    const lineas = [];

    lineas.push("# Bitácora — Semana " + modulo.semana + ": " + modulo.titulo);
    lineas.push("");
    lineas.push("- **Fecha:** " + fechaHoy);
    lineas.push("- **Módulo:** " + modulo.id + " (Semana " + modulo.semana + ")");
    lineas.push("- **Pull Request:** " + (estado.enlacePR.trim() || "[pega aquí el enlace de tu PR]"));
    lineas.push("");
    lineas.push("## Reflexión");
    lineas.push("");

    (modulo.reflexiona || []).forEach(function (pregunta, indice) {
      const borrador = (estado.reflexiona[String(indice)] || "").trim();
      lineas.push("### " + (indice + 1) + ". " + pregunta);
      lineas.push(borrador || "_Escribe aquí tu respuesta..._");
      lineas.push("");
    });

    return lineas.join("\n").trim() + "\n";
  }

  function construirResumenPullRequestMarkdown(modulo, estado) {
    const lineas = [];
    lineas.push("## Entrega — Semana " + modulo.semana + ": " + modulo.titulo + " (" + modulo.id + ")");
    lineas.push("");
    lineas.push("**Proyecto:** " + (modulo.construye ? modulo.construye.titulo : modulo.titulo));
    if (modulo.construye && modulo.construye.nombreRepo) {
      lineas.push("**Repositorio:** `" + modulo.construye.nombreRepo + "`");
    }
    lineas.push("");
    lineas.push("### Autoevaluación según la rúbrica");
    (modulo.rubrica || []).forEach(function (criterio, indice) {
      const nivelNombre = APP.obtenerNombreNivel(estado.rubrica[String(indice)]);
      lineas.push(
        "- **" + criterio.criterio + "** (" + criterio.competencia.toUpperCase() + "): " + nivelNombre
      );
    });
    lineas.push("");
    lineas.push("### Lo que más me costó:");
    lineas.push("_(Completa aquí qué parte te dio más pelea y cómo la resolviste)_");
    lineas.push("");
    lineas.push("### Lo que le pregunté a la IA:");
    lineas.push("_(Completa aquí qué le pediste a la IA, qué te sirvió y qué corregiste tú mismo)_");
    lineas.push("");
    return lineas.join("\n");
  }

  function mostrarCelebracionModulo(modulo) {
    const existente = document.getElementById("banner-celebracion");
    if (existente && existente.parentNode) {
      existente.parentNode.removeChild(existente);
    }
    if (temporizadorCelebracion) {
      window.clearTimeout(temporizadorCelebracion);
    }

    const banner = document.createElement("div");
    banner.id = "banner-celebracion";
    banner.className = "celebracion-modulo";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");
    banner.innerHTML = `
      <div class="celebracion-destellos" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
      <div class="celebracion-contenido">
        <span class="celebracion-icono" aria-hidden="true">🎉</span>
        <div>
          <strong>¡Completaste el 100 % de Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.titulo)}!</strong>
          <p>Buen trabajo. Revisa tu bitácora, la rúbrica y entrega tu proyecto al mentor.</p>
          ${
            !entregaRemotaModulo
              ? `<p style="margin-top:0.35rem;"><a class="enlace-accion" href="proyecto.html?id=${encodeURIComponent(modulo.id)}">Ya puedes entregar tu proyecto →</a></p>`
              : ""
          }
        </div>
        <button type="button" class="boton boton-sutil celebracion-cerrar" aria-label="Cerrar mensaje de celebración">
          Cerrar
        </button>
      </div>
    `;

    document.body.appendChild(banner);
    APP.anunciar("¡Felicitaciones! Completaste el 100 por ciento de " + modulo.titulo);

    const botonCerrar = banner.querySelector(".celebracion-cerrar");
    if (botonCerrar) {
      botonCerrar.addEventListener("click", function () {
        if (banner.parentNode) {
          banner.parentNode.removeChild(banner);
        }
      });
    }

    temporizadorCelebracion = window.setTimeout(function () {
      if (banner.parentNode) {
        banner.parentNode.removeChild(banner);
      }
    }, 9000);
  }

  function actualizarCasillaYComprobarCien(modulo, callbackCambio, selectorFoco) {
    const datosProgreso = APP.obtenerEstadoProgreso();
    const antes = PROGRESO.calcularAvanceModulo(modulo, datosProgreso).porcentaje;

    callbackCambio();
    APP.actualizarCabeceraProgreso();

    const despues = PROGRESO.calcularAvanceModulo(modulo, datosProgreso).porcentaje;
    dibujarModulo();
    restaurarFoco(selectorFoco);

    if (antes < 100 && despues === 100) {
      mostrarCelebracionModulo(modulo);
    }
  }

  function mostrarAvisoGuardado(idElemento, okLocal) {
    const el = document.getElementById(idElemento);
    if (el) {
      el.textContent = okLocal ? "Guardado" : "Guardado solo en esta sesión";
    }
    if (okLocal && !toastNotaMostradoEnSesion && window.TOASTS) {
      toastNotaMostradoEnSesion = true;
      window.TOASTS.mostrar({ tipo: "exito", mensaje: "Nota guardada" });
    }
  }

  // ===========================================================================
  // Drawer móvil/tablet (< 1024 px): Esc y trampa de foco accesible
  // ===========================================================================

  function limpiarTrampaFocoDrawer() {
    if (manejadorTecladoDrawer) {
      document.removeEventListener("keydown", manejadorTecladoDrawer);
      manejadorTecladoDrawer = null;
    }
  }

  function abrirOCerrarDrawer(abrir) {
    drawerAbierto = Boolean(abrir);
    const sidebar = document.getElementById("panel-sidebar-clases");
    const backdrop = document.getElementById("curso-backdrop");
    const botonAbrir = document.getElementById("boton-abrir-clases");

    if (sidebar) {
      sidebar.classList.toggle("curso-drawer-abierto", drawerAbierto);
    }
    if (backdrop) {
      backdrop.classList.toggle("curso-backdrop-visible", drawerAbierto);
      backdrop.hidden = !drawerAbierto;
    }
    if (botonAbrir) {
      botonAbrir.setAttribute("aria-expanded", drawerAbierto ? "true" : "false");
    }

    limpiarTrampaFocoDrawer();

    if (drawerAbierto && sidebar) {
      const botonCerrar = document.getElementById("boton-cerrar-drawer");
      if (botonCerrar && typeof botonCerrar.focus === "function") {
        botonCerrar.focus();
      }

      manejadorTecladoDrawer = function (ev) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          abrirOCerrarDrawer(false);
          if (botonAbrir && typeof botonAbrir.focus === "function") {
            botonAbrir.focus();
          }
          return;
        }

        if (ev.key === "Tab") {
          const enfocables = Array.from(
            sidebar.querySelectorAll(
              'button:not([disabled]), a[href], summary, input:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter(function (el) {
            return !el.hidden && el.offsetParent !== null;
          });

          if (enfocables.length === 0) {
            return;
          }
          const primero = enfocables[0];
          const ultimo = enfocables[enfocables.length - 1];

          if (ev.shiftKey && document.activeElement === primero) {
            ev.preventDefault();
            ultimo.focus();
          } else if (!ev.shiftKey && document.activeElement === ultimo) {
            ev.preventDefault();
            primero.focus();
          }
        }
      };

      document.addEventListener("keydown", manejadorTecladoDrawer);
    }
  }

  // ===========================================================================
  // Navegación SPA entre clases (history.pushState + popstate)
  // ===========================================================================

  function irAClase(nuevoModuloId, nuevaClaseId, opciones) {
    const opts = opciones || {};
    const encontrado = RUTA.modulos.find(function (m) {
      return m.id === nuevoModuloId;
    });
    if (!encontrado) {
      pintarModuloNoEncontrado(nuevoModuloId);
      return;
    }

    const cambioDeModulo = !moduloActual || moduloActual.id !== encontrado.id;
    moduloActual = encontrado;
    claseActualId = nuevaClaseId || null;
    pestanaActiva = "resumen";
    drawerAbierto = false;

    if (opts.actualizarHistorial !== false && window.history && typeof window.history.pushState === "function") {
      const datosProgreso = APP.obtenerEstadoProgreso();
      const claseResuelta =
        CLASES.buscarClasePorId(encontrado.id, claseActualId, RUTA_CLASES) ||
        CLASES.obtenerPrimeraClaseNoVista(encontrado.id, datosProgreso, RUTA_CLASES);
      const idFinalClase = claseResuelta ? claseResuelta.id : "";
      claseActualId = idFinalClase;

      const nuevaUrl =
        "modulo.html?id=" +
        encodeURIComponent(encontrado.id) +
        (idFinalClase ? "&clase=" + encodeURIComponent(idFinalClase) : "");

      try {
        window.history.pushState({ id: encontrado.id, clase: idFinalClase }, "", nuevaUrl);
      } catch (error) {
        // En entornos restringidos (ej. file:// en algunos navegadores), ignoramos pushState.
      }
    }

    if (cambioDeModulo) {
      entregaRemotaModulo = null;
      evaluacionesMentorModulo = {};
      ultimoUidRemotoCargado = null;
      cargarDatosRemotosDelModulo();
    }

    renderizarSegunAcceso({ moverFocoTitulo: opts.moverFocoTitulo !== false });
  }

  // ===========================================================================
  // Conexión de eventos de toda la vista
  // ===========================================================================

  function conectarEventos(modulo, clase) {
    const datosProgreso = APP.obtenerEstadoProgreso();
    const estado = PROGRESO.obtenerModulo(datosProgreso, modulo.id);

    // Drawer móvil
    const botonAbrir = document.getElementById("boton-abrir-clases");
    if (botonAbrir) {
      botonAbrir.addEventListener("click", function () {
        abrirOCerrarDrawer(!drawerAbierto);
      });
    }
    const botonCerrarDrawer = document.getElementById("boton-cerrar-drawer");
    if (botonCerrarDrawer) {
      botonCerrarDrawer.addEventListener("click", function () {
        abrirOCerrarDrawer(false);
        if (botonAbrir && typeof botonAbrir.focus === "function") {
          botonAbrir.focus();
        }
      });
    }
    const backdrop = document.getElementById("curso-backdrop");
    if (backdrop) {
      backdrop.addEventListener("click", function () {
        abrirOCerrarDrawer(false);
        if (botonAbrir && typeof botonAbrir.focus === "function") {
          botonAbrir.focus();
        }
      });
    }

    // Enlaces del temario lateral (pushState sin recargar)
    contenedorPrincipal.querySelectorAll("[data-ir-clase]").forEach(function (enlace) {
      enlace.addEventListener("click", function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) {
          return;
        }
        ev.preventDefault();
        irAClase(
          enlace.getAttribute("data-ir-modulo"),
          enlace.getAttribute("data-ir-clase"),
          { actualizarHistorial: true, moverFocoTitulo: true }
        );
      });
    });

    // Barra de acciones: Anterior, Marcar como vista, Siguiente
    const botonAnt = document.getElementById("boton-clase-anterior");
    if (botonAnt) {
      botonAnt.addEventListener("click", function () {
        irAClase(
          botonAnt.getAttribute("data-nav-modulo"),
          botonAnt.getAttribute("data-nav-clase"),
          { actualizarHistorial: true, moverFocoTitulo: true }
        );
      });
    }

    const botonSig = document.getElementById("boton-clase-siguiente");
    if (botonSig) {
      botonSig.addEventListener("click", function () {
        irAClase(
          botonSig.getAttribute("data-nav-modulo"),
          botonSig.getAttribute("data-nav-clase"),
          { actualizarHistorial: true, moverFocoTitulo: true }
        );
      });
    }

    const botonAtajoM0 = document.getElementById("boton-atajo-m0-iniciales");
    if (botonAtajoM0) {
      botonAtajoM0.addEventListener("click", function () {
        marcarClasesInicialesM0();
      });
    }

    const botonToggleMentor = document.getElementById("boton-toggle-vista-estudiante-modulo");
    if (botonToggleMentor) {
      botonToggleMentor.addEventListener("click", function () {
        verComoEstudianteMentor = !verComoEstudianteMentor;
        dibujarModulo();
      });
    }

    const botonMarcar = document.getElementById("boton-marcar-clase");
    if (botonMarcar) {
      botonMarcar.addEventListener("click", function () {
        if (ACCESO && !ACCESO.puedeGuardarProgreso()) {
          return;
        }
        if (window.PROGRESION && !window.PROGRESION.claseDisponible(clase.id, datosProgreso, RUTA_CLASES)) {
          return;
        }
        const actualmenteVista = CLASES.estaClaseVista(modulo.id, clase.id, datosProgreso);
        const nuevoValor = !actualmenteVista;

        if (!nuevoValor) {
          // Desmarcado manual: no volver a auto-marcar esta clase en la presente visita.
          clasesDesmarcadasEnVisita.add(clase.id);
          if (estadoVisualizacionActual) {
            estadoVisualizacionActual.desmarcadoManualmente = true;
          }
        } else {
          clasesDesmarcadasEnVisita.delete(clase.id);
        }

        actualizarCasillaYComprobarCien(
          modulo,
          function () {
            PROGRESO.registrarClaseVista(datosProgreso, modulo.id, clase.id, nuevoValor);
          },
          "#boton-marcar-clase"
        );
        if (nuevoValor && window.TOASTS) {
          window.TOASTS.mostrar({ tipo: "exito", mensaje: "Clase marcada como vista" });
        }
        APP.anunciar(
          nuevoValor
            ? "Clase marcada como vista: " + clase.titulo
            : "Clase marcada como pendiente: " + clase.titulo
        );
      });
    }

    // Pestañas accesibles (click + flechas izquierda/derecha/Home/End)
    const botonesTabs = Array.from(contenedorPrincipal.querySelectorAll('[role="tab"]'));
    function activarTab(idTab, enfocar) {
      pestanaActiva = idTab;
      botonesTabs.forEach(function (btn) {
        const activa = btn.getAttribute("data-tab-id") === idTab;
        btn.setAttribute("aria-selected", activa ? "true" : "false");
        btn.setAttribute("tabindex", activa ? "0" : "-1");
        btn.classList.toggle("pestana-boton-activa", activa);
        const panel = document.getElementById("panel-" + btn.getAttribute("data-tab-id"));
        if (panel) {
          panel.hidden = !activa;
        }
        if (activa && enfocar && typeof btn.focus === "function") {
          btn.focus();
        }
      });
    }

    botonesTabs.forEach(function (btn, indice) {
      btn.addEventListener("click", function () {
        activarTab(btn.getAttribute("data-tab-id"), false);
      });

      btn.addEventListener("keydown", function (ev) {
        let nuevoIndice = indice;
        if (ev.key === "ArrowRight") {
          nuevoIndice = (indice + 1) % botonesTabs.length;
        } else if (ev.key === "ArrowLeft") {
          nuevoIndice = (indice - 1 + botonesTabs.length) % botonesTabs.length;
        } else if (ev.key === "Home") {
          nuevoIndice = 0;
        } else if (ev.key === "End") {
          nuevoIndice = botonesTabs.length - 1;
        } else {
          return;
        }
        ev.preventDefault();
        activarTab(botonesTabs[nuevoIndice].getAttribute("data-tab-id"), true);
      });
    });

    // Error de carga en el iframe de video: mostrar enlace directo al segundo exacto en YouTube
    const iframeVideo = document.getElementById("iframe-video-clase");
    if (iframeVideo) {
      iframeVideo.addEventListener("error", function () {
        const avisoErr = document.getElementById("aviso-video-error");
        if (avisoErr) {
          avisoErr.hidden = false;
        }
      });
    }

    // Notas de la clase (clave nota:{idClase}, debounce 800 ms + Supabase)
    const areaNotaClase = contenedorPrincipal.querySelector("[data-nota-clase]");
    if (areaNotaClase) {
      areaNotaClase.addEventListener("input", function () {
        const idClaseNota = areaNotaClase.getAttribute("data-nota-clase");
        const ok = PROGRESO.registrarNotaClase(datosProgreso, modulo.id, idClaseNota, areaNotaClase.value);
        mostrarAvisoGuardado("guardado-nota-clase", ok);
      });
    }

    // Eventos de las secciones reutilizadas (Reto, Practica, Construye, Reflexiona, Evalua)
    const campoReto = contenedorPrincipal.querySelector("[data-campo-reto]");
    if (campoReto) {
      campoReto.addEventListener("input", function () {
        const ok = PROGRESO.registrarRespuesta(datosProgreso, modulo.id, "notaReto", "", campoReto.value);
        mostrarAvisoGuardado("guardado-reto", ok);
      });
    }

    const checkReto = contenedorPrincipal.querySelector("[data-check-reto]");
    if (checkReto) {
      checkReto.addEventListener("change", function () {
        PROGRESO.registrarCasilla(datosProgreso, modulo.id, "retoListo", "", checkReto.checked);
        APP.actualizarCabeceraProgreso();
        dibujarModulo();
        restaurarFoco("[data-check-reto]");
      });
    }

    contenedorPrincipal.querySelectorAll("[data-check-practica]").forEach(function (input) {
      input.addEventListener("change", function () {
        const idEj = input.getAttribute("data-check-practica");
        actualizarCasillaYComprobarCien(
          modulo,
          function () {
            PROGRESO.registrarCasilla(datosProgreso, modulo.id, "practica", idEj, input.checked);
          },
          '[data-check-practica="' + idEj + '"]'
        );
      });
    });

    contenedorPrincipal.querySelectorAll("[data-check-construye]").forEach(function (input) {
      input.addEventListener("change", function () {
        const claveReq = input.getAttribute("data-check-construye");
        actualizarCasillaYComprobarCien(
          modulo,
          function () {
            PROGRESO.registrarCasilla(datosProgreso, modulo.id, "construye", claveReq, input.checked);
          },
          '[data-check-construye="' + claveReq + '"]'
        );
      });
    });

    contenedorPrincipal.querySelectorAll("[data-check-extra]").forEach(function (input) {
      input.addEventListener("change", function () {
        const claveExtra = input.getAttribute("data-check-extra");
        PROGRESO.registrarCasilla(datosProgreso, modulo.id, "extras", claveExtra, input.checked);
        APP.actualizarCabeceraProgreso();
        dibujarModulo();
        restaurarFoco('[data-check-extra="' + claveExtra + '"]');
      });
    });

    const formEntrega = document.getElementById("formulario-entrega-modulo");
    if (formEntrega) {
      formEntrega.addEventListener("submit", async function (evento) {
        evento.preventDefault();
        const inputPr = document.getElementById("entrega-url-pr");
        const inputDemo = document.getElementById("entrega-url-demo");
        const estadoEl = document.getElementById("estado-formulario-entrega");
        const botonEnviar = document.getElementById("boton-enviar-entrega");

        const urlPr = inputPr ? inputPr.value.trim() : "";
        const urlDemo = inputDemo ? inputDemo.value.trim() : "";

        if (!esUrlPullRequestValida(urlPr)) {
          if (estadoEl) {
            estadoEl.textContent =
              "El enlace del Pull Request es obligatorio, debe empezar por https://github.com/ y contener /pull/.";
          }
          if (inputPr) {
            inputPr.focus();
          }
          return;
        }

        if (!esUrlDemoValida(urlDemo)) {
          if (estadoEl) {
            estadoEl.textContent = "Si agregas enlace de demo, debe empezar por https://";
          }
          if (inputDemo) {
            inputDemo.focus();
          }
          return;
        }

        if (botonEnviar) {
          botonEnviar.disabled = true;
        }
        if (estadoEl) {
          estadoEl.textContent = "Enviando entrega a tu mentor…";
        }

        const res = await APP.guardarEntregaModulo(modulo.id, urlPr, urlDemo);
        if (botonEnviar) {
          botonEnviar.disabled = false;
        }

        if (res.error) {
          if (estadoEl) {
            estadoEl.textContent = "No pudimos guardar tu entrega. Revisa tu conexión e intenta de nuevo.";
          }
          return;
        }

        entregaRemotaModulo = res.data;
        estado.enlacePR = urlPr;
        APP.guardarEstadoProgreso();
        dibujarModulo();

        const nuevoEstadoEl = document.getElementById("estado-formulario-entrega");
        if (nuevoEstadoEl) {
          nuevoEstadoEl.textContent = "¡Entrega guardada! Tu mentor ya puede verla en su panel.";
        }
        APP.anunciar("Entrega del proyecto guardada correctamente.");
      });
    }

    contenedorPrincipal.querySelectorAll("[data-campo-reflexion]").forEach(function (area) {
      area.addEventListener("input", function () {
        const claveRef = area.getAttribute("data-campo-reflexion");
        const ok = PROGRESO.registrarRespuesta(datosProgreso, modulo.id, "reflexiona", claveRef, area.value);
        mostrarAvisoGuardado("guardado-reflexion-" + claveRef, ok);
      });
    });

    const botonCopiarPlantilla = document.getElementById("boton-copiar-plantilla-bitacora");
    if (botonCopiarPlantilla) {
      botonCopiarPlantilla.addEventListener("click", function () {
        const markdown = construirPlantillaBitacoraMarkdown(modulo, estado);
        const estadoEl = document.getElementById("estado-copiar-bitacora");
        APP.copiarAlPortapapeles(
          markdown,
          function () {
            if (estadoEl) {
              estadoEl.textContent = "Plantilla copiada con la fecha de hoy. Pégala en tu repo de bitácora.";
            }
            if (window.TOASTS) {
              window.TOASTS.mostrar({ tipo: "exito", mensaje: "Plantilla de bitácora copiada al portapapeles" });
            }
            APP.anunciar("Plantilla de bitácora copiada al portapapeles.");
          },
          function () {
            if (estadoEl) {
              estadoEl.textContent = "No se pudo copiar automáticamente en este navegador.";
            }
          }
        );
      });
    }

    contenedorPrincipal.querySelectorAll("[data-rubrica-criterio]").forEach(function (radio) {
      radio.addEventListener("change", function () {
        const claveRub = radio.getAttribute("data-rubrica-criterio");
        const valor = radio.value;
        PROGRESO.registrarAutoevaluacion(datosProgreso, modulo.id, claveRub, valor);
        APP.actualizarCabeceraProgreso();
        dibujarModulo();
        restaurarFoco('[data-rubrica-criterio="' + claveRub + '"][value="' + valor + '"]');
      });
    });

    const botonResumenPr = document.getElementById("boton-generar-resumen-pr");
    if (botonResumenPr) {
      botonResumenPr.addEventListener("click", function () {
        const resumenMd = construirResumenPullRequestMarkdown(modulo, estado);
        const estadoEl = document.getElementById("estado-resumen-pr");
        const cajaVista = document.getElementById("contenedor-vista-resumen-pr");
        const codigoVista = document.getElementById("codigo-resumen-pr");

        if (codigoVista) {
          codigoVista.textContent = resumenMd;
        }
        if (cajaVista) {
          cajaVista.hidden = false;
        }

        APP.copiarAlPortapapeles(
          resumenMd,
          function () {
            if (estadoEl) {
              estadoEl.textContent = "Resumen copiado al portapapeles. Pégalo en la descripción de tu Pull Request.";
            }
            if (window.TOASTS) {
              window.TOASTS.mostrar({ tipo: "exito", mensaje: "Resumen de Pull Request copiado al portapapeles" });
            }
            APP.anunciar("Resumen para tu Pull Request generado y copiado al portapapeles.");
          },
          function () {
            if (estadoEl) {
              estadoEl.textContent = "Resumen generado abajo (puedes seleccionarlo y copiarlo manualmente).";
            }
          }
        );
      });
    }
  }

  // ===========================================================================
  // Control de acceso, carga remota y arranque
  // ===========================================================================

  function renderizarSegunAcceso(opciones) {
    if (!moduloActual) {
      return;
    }

    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const permitido = ACCESO ? ACCESO.puedeVerModulo(moduloActual.id, estadoSesion) : true;

    if (!permitido) {
      destruirReproductorYT();
      if (estadoSesion && estadoSesion.cargando) {
        contenedorPrincipal.innerHTML =
          '<section class="tarjeta" aria-live="polite"><h1>Verificando acceso…</h1><p style="margin-bottom:0;color:var(--color-texto-secundario);">Un momento mientras comprobamos tu sesión.</p></section>';
        return;
      }
      contenedorPrincipal.innerHTML = ACCESO.construirPantallaModuloBloqueado(moduloActual, estadoSesion);
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
      return;
    }

    dibujarModulo(opciones);
  }

  async function cargarDatosRemotosDelModulo() {
    if (!moduloActual || !window.SESION) {
      return;
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!estadoSesion || !estadoSesion.sesion || !estadoSesion.perfil) {
      entregaRemotaModulo = null;
      evaluacionesMentorModulo = {};
      ultimoUidRemotoCargado = null;
      return;
    }
    const rol = estadoSesion.perfil.rol;
    if (rol !== "estudiante" && rol !== "mentor") {
      return;
    }

    const uid = estadoSesion.sesion.user.id;
    if (ultimoUidRemotoCargado === uid + ":" + moduloActual.id) {
      return;
    }
    ultimoUidRemotoCargado = uid + ":" + moduloActual.id;

    const resEntregas = await APP.cargarEntregasUsuario();
    if (!resEntregas.error && resEntregas.data) {
      entregaRemotaModulo = resEntregas.data[moduloActual.id] || null;
    }

    renderizarSegunAcceso();
  }

  function iniciar() {
    if (!RUTA || !Array.isArray(RUTA.modulos)) {
      return;
    }

    const params = leerParametrosUrl();
    const encontrado = RUTA.modulos.find(function (m) {
      return m.id === params.id;
    });

    if (!encontrado) {
      document.title = "Módulo no encontrado — " + RUTA.meta.titulo;
      pintarModuloNoEncontrado(params.id);
      return;
    }

    moduloActual = encontrado;
    claseActualId = params.clase || null;

    renderizarSegunAcceso({ moverFocoTitulo: false });
    cargarDatosRemotosDelModulo();

    // Escuchar botón "Atrás" y "Adelante" del navegador
    window.addEventListener("popstate", function () {
      const nuevos = leerParametrosUrl();
      irAClase(nuevos.id, nuevos.clase, { actualizarHistorial: false, moverFocoTitulo: true });
    });

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function (estado) {
        if (!estado || !estado.sesion) {
          entregaRemotaModulo = null;
          evaluacionesMentorModulo = {};
          ultimoUidRemotoCargado = null;
          renderizarSegunAcceso();
        } else {
          renderizarSegunAcceso();
          cargarDatosRemotosDelModulo();
        }
      });
    }

    if (PROGRESO && typeof PROGRESO.suscribirseSincronizacion === "function") {
      PROGRESO.suscribirseSincronizacion(function () {
        renderizarSegunAcceso();
      });
    }
  }

  window.RENDER_MODULO = {
    iniciar: iniciar,
    irAClase: irAClase,
    comprobarTickReproductor: comprobarTickReproductor,
    marcarClasesInicialesM0: marcarClasesInicialesM0,
    esUrlPullRequestValida: esUrlPullRequestValida,
    esUrlDemoValida: esUrlDemoValida
  };

  iniciar();
})();
