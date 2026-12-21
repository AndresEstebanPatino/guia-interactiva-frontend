/**
 * ============================================================================
 * VISTAS DE PROYECTOS: proyectos.html y proyecto.html?id=mX (js/vista-proyectos.js)
 * ============================================================================
 *
 * Vista del estudiante:
 * - proyectos.html: tarjetas de los 9 proyectos con competencias, estado,
 *   indicador de clases faltantes ("📚 Faltan N clases" / "🟢 Listo para entregar")
 *   y aviso de mensajes nuevos.
 * - proyecto.html?id=...: Enunciado, bloque "Antes de entregar" (clases previas
 *   obligatorias + casilla de confirmación por envío), formulario dinámico,
 *   Conversación en tiempo real y Resultado (visible cuando puedeVerResultado).
 *
 * Vista del mentor:
 * - proyectos.html: resumen de entregas por proyecto (por revisar, cambios,
 *   aprobados, sin entregar) con accesos a "Ver entregas" y "Ver enunciado".
 * - proyecto.html?id=...: banner de mentor, enunciado completo, lista de
 *   "Entregas de tus estudiantes" con botón "Revisar →", e interruptor
 *   "👁 Ver como estudiante" en modo solo lectura. El mentor nunca entrega.
 */

(function () {
  const RUTA = window.RUTA;
  const RUTA_PROYECTOS = window.RUTA_PROYECTOS || {};
  const PROYECTOS = window.PROYECTOS;
  const MENTOR_DATOS = window.MENTOR_DATOS;
  const PROGRESO = window.PROGRESO;
  const APP = window.APP;
  const ACCESO = window.ACCESO;
  const CHAT = window.CHAT_ENTREGA;

  const contenedorPrincipal = document.getElementById("contenido-principal");
  const tipoPagina = contenedorPrincipal ? contenedorPrincipal.getAttribute("data-pagina") : "";

  let entregasMapa = {};
  let validacionesLista = [];
  let mensajesPorModulo = {};
  let lecturasMapa = {};
  let perfilesMapa = {};

  // Datos exclusivos cuando quien entra tiene rol mentor
  let estudiantesMentor = [];
  let entregasMentor = [];
  let verComoEstudiante = false;

  // Confirmación en memoria (NO se guarda en localStorage ni Supabase: se pide en cada envío)
  let confirmacionEntrega = false;
  let proyectoConfirmacionId = null;

  let pestanaMovilActiva = "enunciado";
  let instanciaChat = null;
  let ultimoUidCargado = null;

  function leerIdProyectoUrl() {
    const params = new URLSearchParams(window.location.search);
    return (params.get("id") || "m0").trim();
  }

  function formatearFechaCorta(iso) {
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

  function obtenerCompetenciaPorId(compId) {
    return (
      (RUTA.competencias || []).find(function (c) {
        return c.id === compId;
      }) || null
    );
  }

  function obtenerAliasSeguro(perfil) {
    if (window.SESION && typeof window.SESION.obtenerAliasPerfil === "function") {
      return window.SESION.obtenerAliasPerfil(perfil);
    }
    const p = perfil || {};
    return (p.usuario_github || p.nombre || "Estudiante").trim();
  }

  function construirAvatarSimple(perfil) {
    const alias = obtenerAliasSeguro(perfil);
    const inicial = ((alias || "?").trim().charAt(0) || "?").toUpperCase();
    const tieneUrl = /^https?:\/\/.+/i.test((perfil && perfil.avatar_url) || "");
    if (!tieneUrl) {
      return `<span class="sesion-avatar-inicial" aria-hidden="true">${APP.escaparHtml(inicial)}</span>`;
    }
    return `<img class="sesion-avatar" src="${APP.escaparHtml(perfil.avatar_url)}" alt="Avatar de @${APP.escaparHtml(alias)}" width="32" height="32" referrerpolicy="no-referrer" data-inicial="${APP.escaparHtml(inicial)}">`;
  }

  function desmontarChatActivo() {
    if (instanciaChat && typeof instanciaChat.desmontar === "function") {
      instanciaChat.desmontar();
    }
    instanciaChat = null;
  }

  function textoClasesFaltantes(cantidad) {
    return cantidad === 1 ? "🔒 Falta 1 clase" : "🔒 Faltan " + cantidad + " clases";
  }

  function textoTeFaltanClases(cantidad) {
    return cantidad === 1
      ? "📚 Te falta 1 clase para poder entregar"
      : "📚 Te faltan " + cantidad + " clases para poder entregar";
  }

  // ===========================================================================
  // Carga de datos remotos según el rol (estudiante o mentor)
  // ===========================================================================

  async function cargarDatosRemotos() {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      return;
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!estadoSesion || !estadoSesion.sesion || !estadoSesion.perfil) {
      entregasMapa = {};
      validacionesLista = [];
      mensajesPorModulo = {};
      lecturasMapa = {};
      perfilesMapa = {};
      estudiantesMentor = [];
      entregasMentor = [];
      ultimoUidCargado = null;
      return;
    }

    const uid = estadoSesion.sesion.user.id;
    const rol = estadoSesion.perfil.rol;
    perfilesMapa[uid] = estadoSesion.perfil;

    const esMentor = ACCESO && ACCESO.esMentor(estadoSesion);
    if (!esMentor && (!ACCESO || !ACCESO.puedeGuardarProgreso(estadoSesion))) {
      return;
    }

    if (ultimoUidCargado === uid + ":" + rol) {
      return;
    }
    ultimoUidCargado = uid + ":" + rol;

    const cliente = window.SESION.obtenerCliente();

    // Si es mentor, cargamos la lista de estudiantes y todas las entregas en 2 consultas
    if (ACCESO.esMentor(estadoSesion)) {
      const [resPerfiles, resEntregas] = await Promise.all([
        cliente
          .from("perfiles")
          .select("id, usuario_github, nombre, avatar_url, rol, creado_en")
          .eq("rol", "estudiante"),
        cliente
          .from("entregas")
          .select("estudiante_id, modulo_id, version, enviada_en, estado, actualizado_en")
      ]);

      if (!resPerfiles.error && Array.isArray(resPerfiles.data)) {
        estudiantesMentor = resPerfiles.data.filter(function (p) {
          return p && p.rol === "estudiante";
        });
      }
      if (!resEntregas.error && Array.isArray(resEntregas.data)) {
        entregasMentor = resEntregas.data;
      }
      pintar();
      return;
    }

    // Vista del estudiante: sus entregas, validaciones, mensajes y lecturas
    const [resEntregas, resVal, resMensajes, resLecturas] = await Promise.all([
      cliente
        .from("entregas")
        .select("estudiante_id, modulo_id, url_repo, url_demo, url_pr, mensaje, version, enviada_en, estado, comentario_mentor, actualizado_en")
        .eq("estudiante_id", uid),
      cliente
        .from("validaciones_competencia")
        .select("modulo_id, competencia_id, nivel, validada, comentario, actualizado_en")
        .eq("estudiante_id", uid),
      cliente
        .from("mensajes_entrega")
        .select("id, modulo_id, autor_id, texto, creado_en")
        .eq("estudiante_id", uid)
        .order("creado_en", { ascending: true }),
      cliente
        .from("lecturas_entrega")
        .select("modulo_id, leido_hasta")
        .eq("usuario_id", uid)
        .eq("estudiante_id", uid)
    ]);

    if (!resEntregas.error && Array.isArray(resEntregas.data)) {
      const mapa = {};
      resEntregas.data.forEach(function (e) {
        mapa[e.modulo_id] = e;
      });
      entregasMapa = mapa;
    }

    if (!resVal.error && Array.isArray(resVal.data)) {
      validacionesLista = resVal.data;
    }

    if (!resMensajes.error && Array.isArray(resMensajes.data)) {
      const porMod = {};
      resMensajes.data.forEach(function (m) {
        if (!porMod[m.modulo_id]) {
          porMod[m.modulo_id] = [];
        }
        porMod[m.modulo_id].push(m);
      });
      mensajesPorModulo = porMod;
    }

    if (!resLecturas.error && Array.isArray(resLecturas.data)) {
      const lects = {};
      resLecturas.data.forEach(function (l) {
        lects[l.modulo_id] = l.leido_hasta;
      });
      lecturasMapa = lects;
    }

    pintar();
  }

  // ===========================================================================
  // Vista 1: proyectos.html (tarjetas de los 9 proyectos: estudiante o mentor)
  // ===========================================================================

  function pintarListadoProyectosMentor() {
    const tarjetasHtml = RUTA.modulos
      .map(function (modulo) {
        const def = RUTA_PROYECTOS[modulo.id];
        if (!def) {
          return "";
        }
        const resumen =
          MENTOR_DATOS && typeof MENTOR_DATOS.resumenEntregasPorProyecto === "function"
            ? MENTOR_DATOS.resumenEntregasPorProyecto(modulo.id, estudiantesMentor, entregasMentor)
            : { porRevisar: 0, cambios: 0, aprobados: 0, sinEntregar: 0 };

        const badgesCompHtml = (def.competencias || [])
          .map(function (c) {
            const nombreNivel = PROYECTOS.NOMBRES_NIVEL[c.nivelEsperado] || c.nivelEsperado;
            return `<span class="etiqueta etiqueta-primaria">${APP.escaparHtml(c.id.toUpperCase())} · ${APP.escaparHtml(nombreNivel)}</span>`;
          })
          .join("");

        return `
          <article class="tarjeta tarjeta-proyecto">
            <div class="recurso-cabecera" style="margin-bottom: 0.45rem;">
              <span class="modulo-semana">
                <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
                Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}
              </span>
              <span class="etiqueta etiqueta-acento">Vista mentor</span>
            </div>
            <h2 class="proyecto-tarjeta-titulo">${APP.escaparHtml(modulo.construye.titulo)}</h2>
            <p class="resumen-entregas-mentor-card" aria-label="Resumen de entregas de estudiantes">
              📥 ${resumen.porRevisar} por revisar · 🔧 ${resumen.cambios} con cambios · ✅ ${resumen.aprobados} aprobados · ⚪ ${resumen.sinEntregar} sin entregar
            </p>
            <div class="lista-chips-competencias" aria-label="Competencias evaluadas">
              ${badgesCompHtml}
            </div>
            <div class="grupo-acciones" style="margin-top: 0.85rem;">
              <a class="boton boton-primario" href="mentor.html?proyecto=${encodeURIComponent(modulo.id)}">
                Ver entregas
              </a>
              <a class="boton boton-sutil" href="proyecto.html?id=${encodeURIComponent(modulo.id)}">
                Ver enunciado
              </a>
            </div>
          </article>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <section class="hero" style="padding: 1.35rem 1.5rem;" aria-labelledby="titulo-proyectos">
        <span class="etiqueta etiqueta-acento">🧑‍🏫 Vista de mentor</span>
        <h1 id="titulo-proyectos" style="margin-top: 0.55rem;">Proyectos de la ruta</h1>
        <p style="margin-bottom: 0;">
          Resumen del estado de tus estudiantes en cada proyecto. Abre la bandeja filtrada para revisar entregas o consulta el enunciado.
        </p>
      </section>

      <section class="cuadricula-proyectos" aria-label="Lista de proyectos">
        ${tarjetasHtml}
      </section>
    `;
  }

  function pintarListadoProyectos() {
    desmontarChatActivo();
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (ACCESO && ACCESO.esMentor(estadoSesion)) {
      pintarListadoProyectosMentor();
      return;
    }

    const miId = estadoSesion && estadoSesion.sesion ? estadoSesion.sesion.user.id : null;
    const esEstudiante = ACCESO ? ACCESO.esEstudiante(estadoSesion) : false;
    const datosProgreso = APP.obtenerEstadoProgreso();

    const tarjetasHtml = RUTA.modulos
      .map(function (modulo) {
        const def = RUTA_PROYECTOS[modulo.id];
        if (!def) {
          return "";
        }
        const permitidoPorRol = ACCESO ? ACCESO.puedeVerModulo(modulo.id, estadoSesion) : true;
        const bloqueoProg =
          esEstudiante && permitidoPorRol && window.PROGRESION
            ? window.PROGRESION.detalleBloqueoModulo(modulo.id, datosProgreso, entregasMapa)
            : { bloqueado: false };
        const desbloqueado = permitidoPorRol && !bloqueoProg.bloqueado;
        const entrega = entregasMapa[modulo.id] || null;
        const estadoClave = PROYECTOS.estadoProyecto(entrega);
        const infoEstado = PROYECTOS.obtenerInfoEstadoProyecto(entrega);
        const noLeidos = miId
          ? PROYECTOS.contarNoLeidos(mensajesPorModulo[modulo.id] || [], lecturasMapa[modulo.id] || null, miId)
          : 0;

        const estadoMod = PROGRESO.obtenerModulo(datosProgreso, modulo.id);
        const faltantes = PROYECTOS.faltantesParaEntregar(modulo.id, estadoMod.clasesVistas);

        const badgesCompHtml = (def.competencias || [])
          .map(function (c) {
            const nombreNivel = PROYECTOS.NOMBRES_NIVEL[c.nivelEsperado] || c.nivelEsperado;
            return `<span class="etiqueta etiqueta-primaria">${APP.escaparHtml(c.id.toUpperCase())} · ${APP.escaparHtml(nombreNivel)}</span>`;
          })
          .join("");

        const badgeNoLeidosHtml =
          desbloqueado && noLeidos > 0
            ? `<span class="etiqueta etiqueta-acento">💬 ${noLeidos} ${noLeidos === 1 ? "mensaje nuevo" : "mensajes nuevos"}</span>`
            : "";

        let badgePreparacionHtml = "";
        if (desbloqueado && esEstudiante && estadoClave === "sin_entregar") {
          badgePreparacionHtml =
            faltantes.length > 0
              ? `<span class="etiqueta etiqueta-pendiente">${APP.escaparHtml(textoClasesFaltantes(faltantes.length))}</span>`
              : `<span class="etiqueta etiqueta-primaria">🟢 Listo para entregar</span>`;
        }

        if (!permitidoPorRol) {
          return `
            <article class="tarjeta tarjeta-proyecto tarjeta-proyecto-bloqueada" aria-disabled="true">
              <div class="recurso-cabecera" style="margin-bottom: 0.45rem;">
                <span class="modulo-semana">🔒 Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}</span>
                <span class="etiqueta etiqueta-pendiente">Bloqueado</span>
              </div>
              <h2 class="proyecto-tarjeta-titulo">${APP.escaparHtml(modulo.construye.titulo)}</h2>
              <p style="font-size: 0.9rem; color: var(--color-texto-secundario);">
                Se desbloquea cuando tu mentor apruebe tu cuenta de GitHub.
              </p>
              <div class="lista-chips-competencias">${badgesCompHtml}</div>
            </article>
          `;
        }

        if (bloqueoProg.bloqueado) {
          return `
            <article class="tarjeta tarjeta-proyecto tarjeta-proyecto-bloqueada">
              <div class="recurso-cabecera" style="margin-bottom: 0.45rem;">
                <span class="modulo-semana">🔒 Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}</span>
                <span class="etiqueta etiqueta-pendiente">Bloqueado por progresión</span>
              </div>
              <h2 class="proyecto-tarjeta-titulo">${APP.escaparHtml(modulo.construye.titulo)}</h2>
              <p style="font-size: 0.9rem; color: var(--color-texto-secundario);">
                ${APP.escaparHtml(bloqueoProg.mensaje)}
              </p>
              <div class="lista-chips-competencias">${badgesCompHtml}</div>
              <div class="grupo-acciones" style="margin-top: 0.85rem;">
                <a class="boton boton-sutil" href="proyecto.html?id=${encodeURIComponent(modulo.id)}">Ver enunciado</a>
                <a class="boton boton-primario" href="${APP.escaparHtml(bloqueoProg.enlaceAccion)}">${APP.escaparHtml(bloqueoProg.textoAccion)}</a>
              </div>
            </article>
          `;
        }

        return `
          <article class="tarjeta tarjeta-proyecto">
            <div class="recurso-cabecera" style="margin-bottom: 0.45rem;">
              <span class="modulo-semana">
                <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
                Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}
              </span>
              <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
            </div>
            <h2 class="proyecto-tarjeta-titulo">${APP.escaparHtml(modulo.construye.titulo)}</h2>
            <p style="font-size: 0.9rem; color: var(--color-texto-secundario);">
              ${APP.formatearTextoSeguro(modulo.construye.descripcion)}
            </p>
            <div class="lista-chips-competencias" aria-label="Competencias evaluadas y estado de preparación">
              ${badgePreparacionHtml}
              ${badgesCompHtml}
              ${badgeNoLeidosHtml}
            </div>
            <div class="grupo-acciones" style="margin-top: 0.85rem;">
              <a class="boton boton-primario" href="proyecto.html?id=${encodeURIComponent(modulo.id)}">
                Abrir proyecto →
              </a>
              <a class="boton boton-sutil" href="modulo.html?id=${encodeURIComponent(modulo.id)}">
                Ver clases
              </a>
            </div>
          </article>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <section class="hero" style="padding: 1.35rem 1.5rem;" aria-labelledby="titulo-proyectos">
        <span class="etiqueta etiqueta-primaria">🏗️ Entregas y evaluación</span>
        <h1 id="titulo-proyectos" style="margin-top: 0.55rem;">Proyectos de la ruta</h1>
        <p style="margin-bottom: 0;">
          Cada módulo termina con un proyecto real. Aquí ves los requisitos, envías tu entrega, conversas con tu mentor y revisas tus competencias validadas.
        </p>
      </section>

      <section class="cuadricula-proyectos" aria-label="Lista de proyectos">
        ${tarjetasHtml}
      </section>
    `;
  }

  // ===========================================================================
  // Vista 2: proyecto.html?id=mX (Enunciado, Antes de entregar, Entrega, Chat, Resultado)
  // ===========================================================================

  function construirZonaEnunciado(modulo, def, estadoMod, puedeMarcarRequisitos) {
    const attrsBloqueo = puedeMarcarRequisitos ? "" : 'disabled aria-disabled="true"';
    const proyecto = modulo.construye;

    const requisitosHtml = (proyecto.requisitos || [])
      .map(function (req, idx) {
        const clave = String(idx);
        const marcado = Boolean(estadoMod.construye[clave]);
        return `
          <li class="item-checklist${marcado ? " item-checklist-marcado" : ""}">
            <label class="etiqueta-checkbox">
              <input type="checkbox" data-proy-req="${clave}" ${marcado ? "checked" : ""} ${attrsBloqueo}>
              <span class="texto-checklist"><p>${APP.formatearTextoSeguro(req)}</p></span>
            </label>
          </li>
        `;
      })
      .join("");

    const extrasHtml =
      Array.isArray(proyecto.extras) && proyecto.extras.length > 0
        ? `
          <h3>Extras opcionales</h3>
          <ul class="bienvenida-lista">
            ${proyecto.extras
              .map(function (ex) {
                return `<li>${APP.formatearTextoSeguro(ex)}</li>`;
              })
              .join("")}
          </ul>
        `
        : "";

    const competenciasEvalHtml = (def.competencias || [])
      .map(function (cDef) {
        const compInfo = obtenerCompetenciaPorId(cDef.id);
        const nombreComp = compInfo ? compInfo.nombre : cDef.id;
        const descNivel =
          compInfo && compInfo.niveles ? compInfo.niveles[cDef.nivelEsperado] || "" : "";
        const nombreNivel = PROYECTOS.NOMBRES_NIVEL[cDef.nivelEsperado] || cDef.nivelEsperado;

        const indicadores = (modulo.rubrica || []).filter(function (crit) {
          return crit.competencia === cDef.id;
        });

        const indicadoresHtml =
          indicadores.length > 0
            ? `
              <div class="proyecto-indicadores">
                <strong>Indicadores que revisará tu mentor:</strong>
                <ul class="bienvenida-lista">
                  ${indicadores
                    .map(function (ind) {
                      const textoInd =
                        (ind.niveles && ind.niveles[cDef.nivelEsperado]) || ind.criterio;
                      return `<li><strong>${APP.escaparHtml(ind.criterio)}:</strong> ${APP.formatearTextoSeguro(textoInd)}</li>`;
                    })
                    .join("")}
                </ul>
              </div>
            `
            : "";

        return `
          <article class="tarjeta-competencia-proyecto">
            <div class="recurso-cabecera" style="margin-bottom: 0.35rem;">
              <strong>${APP.escaparHtml(cDef.id.toUpperCase())} · ${APP.escaparHtml(nombreComp)}</strong>
              <span class="etiqueta etiqueta-primaria">Nivel esperado: ${APP.escaparHtml(nombreNivel)}</span>
            </div>
            <p style="margin-bottom: 0.5rem; font-size: 0.9rem;">${APP.formatearTextoSeguro(descNivel)}</p>
            ${indicadoresHtml}
          </article>
        `;
      })
      .join("");

    return `
      <section class="tarjeta" aria-labelledby="titulo-zona-enunciado">
        <h2 id="titulo-zona-enunciado">Enunciado del proyecto</h2>
        <p>${APP.formatearTextoSeguro(proyecto.descripcion)}</p>
        ${
          proyecto.nombreRepo
            ? `<p><strong>Repositorio sugerido:</strong> <code>${APP.escaparHtml(proyecto.nombreRepo)}</code></p>`
            : ""
        }

        <h3>Lista de comprobación (requisitos)</h3>
        <ul class="lista-checklist">${requisitosHtml}</ul>

        ${extrasHtml}

        <h3>Competencias que se evalúan</h3>
        <div class="lista-competencias-proyecto">${competenciasEvalHtml}</div>
      </section>
    `;
  }

  /**
   * Construye el bloque "Antes de entregar" encima del formulario de entrega.
   * Muestra cuántas clases previas faltan (con enlace directo a cada una) o
   * la casilla de confirmación obligatoria cuando ya las vio todas.
   */
  function construirBloqueAntesDeEntregar(modulo, estadoMod, entrega, modoSoloLectura) {
    const estadoClave = PROYECTOS.estadoProyecto(entrega);
    if (estadoClave === "aprobada") {
      return { html: "", faltantes: [] };
    }

    const requeridas = PROYECTOS.clasesRequeridasProyecto(modulo.id);
    const faltantes = PROYECTOS.faltantesParaEntregar(modulo.id, estadoMod.clasesVistas);
    const total = requeridas.length;
    const vistas = Math.max(0, total - faltantes.length);
    const pct = total > 0 ? Math.round((vistas / total) * 100) : 100;

    if (estadoClave === "cambios") {
      return {
        faltantes: faltantes,
        html: `
          <div class="bloque-antes-entregar bloque-antes-entregar-listo" id="bloque-antes-entregar">
            <h3>Antes de entregar</h3>
            <p id="razon-bloqueo-entrega" style="margin-bottom: 0;">
              🔧 Tu mentor pidió cambios en esta entrega. Puedes enviar tu nueva versión apenas los tengas listos.
            </p>
          </div>
        `
      };
    }

    if (faltantes.length > 0) {
      const listaHtml = faltantes
        .map(function (c) {
          const urlClase = "modulo.html?id=" + encodeURIComponent(modulo.id) + "&clase=" + encodeURIComponent(c.id);
          return `<li><a href="${APP.escaparHtml(urlClase)}">${APP.escaparHtml(c.titulo)}</a></li>`;
        })
        .join("");

      return {
        faltantes: faltantes,
        html: `
          <div class="bloque-antes-entregar bloque-antes-entregar-faltan" id="bloque-antes-entregar">
            <h3>Antes de entregar</h3>
            <p id="razon-bloqueo-entrega" class="antes-entregar-mensaje">
              ${APP.escaparHtml(textoTeFaltanClases(faltantes.length))}
            </p>
            <div class="antes-entregar-avance">
              <span>${vistas} de ${total} clases vistas</span>
              <div class="barra-progreso" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de clases previas para entregar">
                <div class="barra-progreso-relleno" style="width: ${pct}%;"></div>
              </div>
            </div>
            <ul class="lista-clases-faltantes">${listaHtml}</ul>
          </div>
        `
      };
    }

    const attrsCheck = modoSoloLectura ? 'disabled aria-disabled="true"' : "";
    return {
      faltantes: [],
      html: `
        <div class="bloque-antes-entregar bloque-antes-entregar-listo" id="bloque-antes-entregar">
          <h3>Antes de entregar</h3>
          <p class="antes-entregar-mensaje">✅ Viste todas las clases de este proyecto</p>
          <div class="antes-entregar-avance">
            <span>${total} de ${total} clases vistas</span>
            <div class="barra-progreso" role="progressbar" aria-valuenow="100" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de clases previas para entregar">
              <div class="barra-progreso-relleno" style="width: 100%;"></div>
            </div>
          </div>
          <label class="etiqueta-checkbox check-confirmacion-entrega">
            <input type="checkbox" id="check-confirmar-entrega" ${confirmacionEntrega && !modoSoloLectura ? "checked" : ""} ${attrsCheck}>
            <span>Confirmo que vi todas las clases y que mi proyecto cumple la lista de comprobación</span>
          </label>
          <p id="razon-bloqueo-entrega" class="campo-ayuda" style="margin: 0.35rem 0 0;">
            ${confirmacionEntrega ? "Listo para enviar tu entrega." : "Marca la casilla de confirmación para habilitar el botón de envío."}
          </p>
        </div>
      `
    };
  }

  function construirAvisoEstadoEntrega(entrega) {
    const estadoClave = PROYECTOS.estadoProyecto(entrega);
    if (estadoClave === "sin_entregar") {
      return "";
    }
    if (estadoClave === "enviada") {
      return `
        <div class="alerta alerta-info" role="status" style="margin-bottom: 1rem;">
          <span class="alerta-icono" aria-hidden="true">📤</span>
          <div class="alerta-cuerpo">
            <p class="alerta-titulo">Entrega enviada (versión ${entrega.version || 1})</p>
            <p class="alerta-mensaje">Tu mentor la revisará pronto.</p>
          </div>
        </div>
      `;
    }
    if (estadoClave === "en_revision") {
      return `
        <div class="alerta alerta-info" role="status" style="margin-bottom: 1rem;">
          <span class="alerta-icono" aria-hidden="true">👀</span>
          <div class="alerta-cuerpo">
            <p class="alerta-titulo">En revisión</p>
            <p class="alerta-mensaje">Tu mentor está revisando tu entrega en este momento.</p>
          </div>
        </div>
      `;
    }
    if (estadoClave === "cambios") {
      return `
        <div class="alerta alerta-aviso" role="status" style="margin-bottom: 1rem;">
          <span class="alerta-icono" aria-hidden="true">🔧</span>
          <div class="alerta-cuerpo">
            <p class="alerta-titulo">Cambios pedidos por tu mentor</p>
            <p class="alerta-mensaje">${
              entrega && entrega.comentario_mentor
                ? APP.escaparHtml(entrega.comentario_mentor) + " — "
                : ""
            }Corrige y envía una nueva versión.</p>
          </div>
        </div>
      `;
    }
    if (estadoClave === "aprobada") {
      return `
        <div class="alerta alerta-exito" role="status" style="margin-bottom: 1rem;">
          <span class="alerta-icono" aria-hidden="true">✅</span>
          <div class="alerta-cuerpo">
            <p class="alerta-titulo">✅ Proyecto aprobado</p>
            <p class="alerta-mensaje">Tu entrega quedó aprobada y registrada en solo lectura.</p>
          </div>
        </div>
      `;
    }
    return "";
  }

  function construirZonaEntrega(modulo, def, entrega, estadoMod, puedeGuardar, estadoSesion, modoPreviewMentor) {
    const estadoClave = PROYECTOS.estadoProyecto(entrega);
    const infoEstado = PROYECTOS.obtenerInfoEstadoProyecto(entrega);
    const aprobada = estadoClave === "aprobada";
    const rolActual = estadoSesion && estadoSesion.perfil ? estadoSesion.perfil.rol : null;
    const soloLecturaFormulario = Boolean(modoPreviewMentor) || !puedeGuardar || aprobada;
    const avisoPermiso =
      !modoPreviewMentor && !puedeGuardar && ACCESO ? ACCESO.construirAvisoSoloLectura(estadoSesion) : "";

    const antesInfo = construirBloqueAntesDeEntregar(modulo, estadoMod, entrega, soloLecturaFormulario);
    const faltanClasesBloqueo =
      !modoPreviewMentor &&
      rolActual === "estudiante" &&
      estadoClave !== "cambios" &&
      estadoClave !== "aprobada" &&
      antesInfo.faltantes.length > 0;

    // Cuando faltan clases requeridas, NO se pinta el formulario: solo la tarjeta 🔒 con las clases enlazadas.
    if (faltanClasesBloqueo) {
      const requeridas = PROYECTOS.clasesRequeridasProyecto(modulo.id);
      const total = requeridas.length;
      const vistas = Math.max(0, total - antesInfo.faltantes.length);
      const listaHtml = antesInfo.faltantes
        .map(function (c) {
          const urlClase = "modulo.html?id=" + encodeURIComponent(modulo.id) + "&clase=" + encodeURIComponent(c.id);
          return `<li><a href="${APP.escaparHtml(urlClase)}">${APP.escaparHtml(c.titulo)}</a></li>`;
        })
        .join("");

      return `
        <section class="tarjeta" aria-labelledby="titulo-zona-entrega">
          <div class="recurso-cabecera" style="margin-bottom: 0.65rem;">
            <h2 id="titulo-zona-entrega" style="margin-bottom: 0;">Mi entrega</h2>
            <span class="etiqueta etiqueta-pendiente">${APP.escaparHtml(textoClasesFaltantes(antesInfo.faltantes.length))}</span>
          </div>
          <div class="alerta alerta-bloqueo" role="status">
            <span class="alerta-icono" aria-hidden="true">🔒</span>
            <div class="alerta-cuerpo">
              <p class="alerta-titulo">Todavía no puedes entregar este proyecto</p>
              <p class="alerta-mensaje">Primero termina las clases del módulo: llevas ${vistas} de ${total}.</p>
              <ul class="lista-clases-faltantes" style="margin-top: 0.65rem;">${listaHtml}</ul>
            </div>
          </div>
        </section>
      `;
    }

    const habilitarEnvio =
      !modoPreviewMentor &&
      PROYECTOS.puedeEntregar({
        rol: rolActual,
        entrega: entrega,
        faltantes: antesInfo.faltantes,
        confirmado: confirmacionEntrega
      });

    const camposHtml = (def.campos || [])
      .map(function (campo) {
        const idInput = "campo-entrega-" + campo.columna;
        const idAyuda = "ayuda-entrega-" + campo.columna;
        const idError = "error-entrega-" + campo.columna;
        const valorActual = entrega && typeof entrega[campo.columna] === "string" ? entrega[campo.columna] : "";
        const esUrl = campo.columna.indexOf("url_") === 0;
        const attrsDisabled = soloLecturaFormulario ? 'disabled aria-disabled="true"' : "";

        const controlHtml = esUrl
          ? `<input
               id="${idInput}"
               name="${APP.escaparHtml(campo.columna)}"
               type="url"
               class="campo-texto"
               value="${APP.escaparHtml(valorActual)}"
               placeholder="${APP.escaparHtml(campo.ayuda || "https://...")}"
               aria-describedby="${idAyuda} ${idError}"
               aria-invalid="false"
               ${campo.obligatorio ? "required" : ""}
               ${attrsDisabled}
             >`
          : `<textarea
               id="${idInput}"
               name="${APP.escaparHtml(campo.columna)}"
               class="campo-area"
               rows="3"
               aria-describedby="${idAyuda} ${idError}"
               aria-invalid="false"
               placeholder="${APP.escaparHtml(campo.ayuda || "")}"
               ${campo.obligatorio ? "required" : ""}
               ${attrsDisabled}
             >${APP.escaparHtml(valorActual)}</textarea>`;

        return `
          <div class="campo-grupo">
            <label class="campo-etiqueta" for="${idInput}">
              ${APP.escaparHtml(campo.etiqueta)} ${campo.obligatorio ? "(obligatorio)" : "(opcional)"}
            </label>
            <span id="${idAyuda}" class="campo-ayuda">${APP.escaparHtml(campo.ayuda || "")}</span>
            ${controlHtml}
            <div id="${idError}" class="error-campo-inline" role="alert" aria-live="polite"></div>
          </div>
        `;
      })
      .join("");

    let resumenEnviadoHtml = "";
    if (entrega && !modoPreviewMentor) {
      const enlacesBtns = [
        { col: "url_repo", texto: "Abrir repositorio ↗" },
        { col: "url_demo", texto: "Abrir demo ↗" },
        { col: "url_pr", texto: "Abrir Pull Request ↗" }
      ]
        .filter(function (item) {
          return APP.esUrlWebValida(entrega[item.col]);
        })
        .map(function (item) {
          return `<a class="boton boton-sutil" href="${APP.escaparHtml(entrega[item.col])}" target="_blank" rel="noopener noreferrer">${item.texto}</a>`;
        })
        .join("");

      resumenEnviadoHtml = `
        <div class="caja-estado-entrega" style="margin-top: 1rem;">
          <div class="recurso-cabecera" style="margin-bottom: 0.4rem;">
            <strong>Versión ${entrega.version || 1}</strong>
            <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
          </div>
          <p style="margin-bottom: 0.5rem; font-size: 0.85rem; color: var(--color-texto-secundario);">
            Enviada: ${APP.escaparHtml(formatearFechaCorta(entrega.enviada_en || entrega.actualizado_en))}
          </p>
          ${enlacesBtns ? `<div class="grupo-acciones">${enlacesBtns}</div>` : ""}
        </div>
      `;
    }

    const textoBoton = entrega ? "Enviar nueva versión" : "Enviar entrega";
    const attrsBotonEnvio = habilitarEnvio
      ? ""
      : 'disabled aria-disabled="true" aria-describedby="razon-bloqueo-entrega"';

    return `
      <section class="tarjeta" aria-labelledby="titulo-zona-entrega">
        <div class="recurso-cabecera" style="margin-bottom: 0.65rem;">
          <h2 id="titulo-zona-entrega" style="margin-bottom: 0;">Mi entrega</h2>
          <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
        </div>

        ${
          modoPreviewMentor
            ? `<div class="aviso-en-revision" role="status" style="margin-bottom: 0.85rem;">👁 Vista previa de solo lectura: así ve un estudiante el bloqueo de clases y el formulario.</div>`
            : ""
        }
        ${avisoPermiso}
        ${!modoPreviewMentor ? construirAvisoEstadoEntrega(entrega) : ""}

        ${antesInfo.html}

        <div id="resumen-errores-entrega"></div>

        <form id="formulario-proyecto-entrega" novalidate>
          ${camposHtml}
          ${
            !aprobada
              ? `<div class="grupo-acciones">
                   <button type="submit" class="boton boton-primario" id="boton-enviar-proyecto" ${attrsBotonEnvio}>
                     ${APP.escaparHtml(textoBoton)}
                   </button>
                 </div>`
              : ""
          }
          <div id="estado-envio-proyecto" class="estado-guardado" aria-live="polite"></div>
        </form>

        ${resumenEnviadoHtml}
      </section>
    `;
  }

  function construirZonaEntregasEstudiantesMentor(modulo) {
    const mapaEnt = {};
    entregasMentor.forEach(function (e) {
      if (e.modulo_id === modulo.id) {
        mapaEnt[e.estudiante_id] = e;
      }
    });

    const ordenEstado = { enviada: 0, en_revision: 1, cambios: 2, aprobada: 3, sin_entregar: 4 };
    const filas = estudiantesMentor
      .map(function (est) {
        const ent = mapaEnt[est.id] || null;
        return { est: est, ent: ent, estado: PROYECTOS.estadoProyecto(ent) };
      })
      .sort(function (a, b) {
        return (ordenEstado[a.estado] ?? 9) - (ordenEstado[b.estado] ?? 9);
      });

    const listaHtml =
      filas.length === 0
        ? `<p style="margin-bottom: 0; color: var(--color-texto-secundario);">Todavía no tienes estudiantes aprobados.</p>`
        : `
          <ul class="lista-entregas-estudiantes-mentor">
            ${filas
              .map(function (item) {
                const info = PROYECTOS.obtenerInfoEstadoProyecto(item.ent);
                const alias = obtenerAliasSeguro(item.est);
                const subtexto = item.ent
                  ? "v" + (item.ent.version || 1) + " · " + (PROYECTOS.formatearHaceCuanto(item.ent.enviada_en || item.ent.actualizado_en) || formatearFechaCorta(item.ent.enviada_en || item.ent.actualizado_en))
                  : "Sin entrega todavía";
                const urlRevisar =
                  "mentor.html?estudiante=" +
                  encodeURIComponent(item.est.id) +
                  "&proyecto=" +
                  encodeURIComponent(modulo.id);

                return `
                  <li class="item-entrega-estudiante-mentor">
                    <div class="fila-persona-mentor">
                      ${construirAvatarSimple(item.est)}
                      <div>
                        <strong>@${APP.escaparHtml(alias)}</strong>
                        <span class="campo-ayuda" style="display: block;">${APP.escaparHtml(subtexto)}</span>
                      </div>
                    </div>
                    <div class="grupo-acciones">
                      <span class="etiqueta ${info.clase}">${APP.escaparHtml(info.texto)}</span>
                      <a class="boton boton-primario" href="${APP.escaparHtml(urlRevisar)}">Revisar →</a>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>
        `;

    return `
      <section class="tarjeta" aria-labelledby="titulo-entregas-estudiantes">
        <div class="recurso-cabecera" style="margin-bottom: 0.75rem;">
          <h2 id="titulo-entregas-estudiantes" style="margin-bottom: 0;">Entregas de tus estudiantes</h2>
          <a class="boton boton-sutil" href="mentor.html?proyecto=${encodeURIComponent(modulo.id)}">Ver en bandeja</a>
        </div>
        ${listaHtml}
      </section>
    `;
  }

  function construirZonaResultado(modulo, def, entrega) {
    const estadoClave = PROYECTOS.estadoProyecto(entrega);

    if (estadoClave === "sin_entregar") {
      return "";
    }

    if (!PROYECTOS.puedeVerResultado(entrega)) {
      return `
        <section class="tarjeta" aria-labelledby="titulo-zona-resultado">
          <h2 id="titulo-zona-resultado">Resultado de competencias</h2>
          <p class="aviso-en-revision" style="margin-bottom: 0;">
            👀 Tu mentor está revisando tu entrega. Cuando termine, verás aquí tus competencias evaluadas.
          </p>
        </section>
      `;
    }

    const valsModulo = validacionesLista.filter(function (v) {
      return v.modulo_id === modulo.id;
    });
    if (valsModulo.length === 0) {
      return "";
    }

    const mapaVal = {};
    valsModulo.forEach(function (v) {
      mapaVal[v.competencia_id] = v;
    });

    const filasHtml = (def.competencias || [])
      .map(function (cDef) {
        const compInfo = obtenerCompetenciaPorId(cDef.id);
        const val = mapaVal[cDef.id];
        const esperadoTxt = PROYECTOS.NOMBRES_NIVEL[cDef.nivelEsperado] || cDef.nivelEsperado;
        const alcanzadoTxt = val ? PROYECTOS.NOMBRES_NIVEL[val.nivel] || val.nivel : "Sin evaluar";
        const estadoBadge = val
          ? val.validada
            ? '<span class="etiqueta etiqueta-primaria">✅ Validada</span>'
            : '<span class="etiqueta etiqueta-pendiente">⏳ Aún no validada</span>'
          : '<span class="etiqueta etiqueta-neutra">Pendiente</span>';

        return `
          <tr>
            <td data-columna="Competencia"><strong>${APP.escaparHtml(cDef.id.toUpperCase())}</strong> · ${APP.escaparHtml(compInfo ? compInfo.nombre : cDef.id)}</td>
            <td data-columna="Esperado">${APP.escaparHtml(esperadoTxt)}</td>
            <td data-columna="Alcanzado">${APP.escaparHtml(alcanzadoTxt)}</td>
            <td data-columna="Estado">${estadoBadge}</td>
            <td data-columna="Comentario">${val && val.comentario ? APP.formatearTextoSeguro(val.comentario) : "—"}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <section class="tarjeta" aria-labelledby="titulo-zona-resultado">
        <h2 id="titulo-zona-resultado">Resultado de competencias</h2>
        <div class="tabla-responsive">
          <table class="tabla-descargas">
            <caption class="solo-lectores">Evaluación por competencias del proyecto</caption>
            <thead>
              <tr>
                <th scope="col">Competencia</th>
                <th scope="col">Nivel esperado</th>
                <th scope="col">Nivel alcanzado</th>
                <th scope="col">Estado</th>
                <th scope="col">Comentario del mentor</th>
              </tr>
            </thead>
            <tbody>${filasHtml}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  function pintarDetalleProyectoMentor(modulo, def, estadoSesion) {
    const estadoVacio = { clasesVistas: {}, construye: {} };
    const zonaEnunciado = construirZonaEnunciado(modulo, def, estadoVacio, false);
    const zonaLateral = verComoEstudiante
      ? construirZonaEntrega(modulo, def, null, estadoVacio, false, estadoSesion, true)
      : construirZonaEntregasEstudiantesMentor(modulo);

    document.title = modulo.construye.titulo + " — Proyectos · " + RUTA.meta.titulo;

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="proyectos.html">← Volver a Proyectos</a>
        <a class="enlace-accion" href="modulo.html?id=${encodeURIComponent(modulo.id)}">Ir a las clases del módulo</a>
      </div>

      <div class="banner-vista-mentor" role="status">
        <span>🧑‍🏫 Estás viendo este proyecto como mentor</span>
        <button
          type="button"
          id="boton-toggle-vista-estudiante"
          class="boton boton-sutil"
          aria-pressed="${verComoEstudiante ? "true" : "false"}"
        >
          ${verComoEstudiante ? "👁 Ver como estudiante (activo · volver)" : "👁 Ver como estudiante"}
        </button>
      </div>

      <header class="encabezado-modulo" aria-labelledby="titulo-proyecto-detalle">
        <div class="encabezado-modulo-top">
          <span class="modulo-semana">
            <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
            Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}
          </span>
          <span class="etiqueta etiqueta-acento">Vista mentor</span>
        </div>
        <h1 id="titulo-proyecto-detalle">${APP.escaparHtml(modulo.construye.titulo)}</h1>
      </header>

      <div class="proyecto-layout">
        <div class="proyecto-col-principal proyecto-zona-activa">
          ${zonaEnunciado}
        </div>
        <div class="proyecto-col-lateral">
          <div class="proyecto-zona-panel proyecto-zona-activa">
            ${zonaLateral}
          </div>
        </div>
      </div>
    `;

    const btnToggle = document.getElementById("boton-toggle-vista-estudiante");
    if (btnToggle) {
      btnToggle.addEventListener("click", function () {
        verComoEstudiante = !verComoEstudiante;
        pintarDetalleProyecto();
      });
    }
  }

  function pintarDetalleProyecto() {
    desmontarChatActivo();
    const idProyecto = leerIdProyectoUrl();
    if (proyectoConfirmacionId !== idProyecto) {
      proyectoConfirmacionId = idProyecto;
      confirmacionEntrega = false;
    }

    const modulo = RUTA.modulos.find(function (m) {
      return m.id === idProyecto;
    });
    const def = RUTA_PROYECTOS[idProyecto];

    if (!modulo || !def) {
      contenedorPrincipal.innerHTML = `
        <div class="miga-pan"><a class="enlace-volver" href="proyectos.html">← Volver a Proyectos</a></div>
        <section class="tarjeta">
          <h1>No encontramos el proyecto "${APP.escaparHtml(idProyecto)}"</h1>
          <a class="boton boton-primario" href="proyectos.html">Ver todos los proyectos</a>
        </section>
      `;
      return;
    }

    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (ACCESO && !ACCESO.puedeVerModulo(modulo.id, estadoSesion)) {
      if (estadoSesion && estadoSesion.cargando) {
        contenedorPrincipal.innerHTML = '<section class="tarjeta"><h1>Verificando acceso…</h1></section>';
        return;
      }
      contenedorPrincipal.innerHTML = ACCESO.construirPantallaModuloBloqueado(modulo, estadoSesion);
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
      return;
    }

    if (ACCESO && ACCESO.esMentor(estadoSesion)) {
      pintarDetalleProyectoMentor(modulo, def, estadoSesion);
      return;
    }

    const puedeGuardar = ACCESO ? ACCESO.puedeGuardarProgreso(estadoSesion) : false;
    const rolActual = estadoSesion && estadoSesion.perfil ? estadoSesion.perfil.rol : null;
    const esEstudiante = rolActual === "estudiante";
    const datosProgreso = APP.obtenerEstadoProgreso();
    const estadoMod = PROGRESO.obtenerModulo(datosProgreso, modulo.id);
    const entrega = entregasMapa[modulo.id] || null;
    const infoEstado = PROYECTOS.obtenerInfoEstadoProyecto(entrega);

    // Progresión obligatoria: si el módulo no está desbloqueado para el estudiante,
    // se muestra el enunciado (en solo lectura) pero NO el formulario ni el chat.
    const bloqueoProg =
      esEstudiante && window.PROGRESION
        ? window.PROGRESION.detalleBloqueoModulo(modulo.id, datosProgreso, entregasMapa)
        : { bloqueado: false };

    document.title = modulo.construye.titulo + " — Proyectos · " + RUTA.meta.titulo;

    if (bloqueoProg.bloqueado) {
      const zonaEnunciadoSoloLectura = construirZonaEnunciado(modulo, def, estadoMod, false);
      contenedorPrincipal.innerHTML = `
        <div class="miga-pan">
          <a class="enlace-volver" href="proyectos.html">← Volver a Proyectos</a>
        </div>

        <header class="encabezado-modulo" aria-labelledby="titulo-proyecto-detalle">
          <div class="encabezado-modulo-top">
            <span class="modulo-semana">
              <span aria-hidden="true">🔒</span>
              Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}
            </span>
            <span class="etiqueta etiqueta-pendiente">Bloqueado por progresión</span>
          </div>
          <h1 id="titulo-proyecto-detalle">${APP.escaparHtml(modulo.construye.titulo)}</h1>
        </header>

        <div class="alerta alerta-bloqueo" role="status" style="margin-bottom: 1.25rem;">
          <span class="alerta-icono" aria-hidden="true">🔒</span>
          <div class="alerta-cuerpo">
            <p class="alerta-titulo">Podrás escribirle a tu mentor y entregar este proyecto cuando llegues a este módulo</p>
            <p class="alerta-mensaje">${APP.escaparHtml(bloqueoProg.mensaje)}</p>
            <div class="alerta-acciones">
              <a class="boton boton-primario" href="${APP.escaparHtml(bloqueoProg.enlaceAccion)}">
                ${APP.escaparHtml(bloqueoProg.textoAccion)}
              </a>
            </div>
          </div>
        </div>

        ${zonaEnunciadoSoloLectura}
      `;
      return;
    }

    const requeridasTop = PROYECTOS.clasesRequeridasProyecto(modulo.id);
    const faltantesTop = PROYECTOS.faltantesParaEntregar(modulo.id, estadoMod.clasesVistas);
    const estadoClaveTop = PROYECTOS.estadoProyecto(entrega);
    const mostrarBloqueoSuperior =
      esEstudiante &&
      estadoClaveTop !== "cambios" &&
      estadoClaveTop !== "aprobada" &&
      faltantesTop.length > 0;

    let avisoBloqueoSuperiorHtml = "";
    if (mostrarBloqueoSuperior) {
      const totalReq = requeridasTop.length;
      const vistasReq = Math.max(0, totalReq - faltantesTop.length);
      const pctReq = totalReq > 0 ? Math.round((vistasReq / totalReq) * 100) : 0;
      const primeraFaltante = faltantesTop[0];
      const urlSiguiente =
        "modulo.html?id=" +
        encodeURIComponent(modulo.id) +
        "&clase=" +
        encodeURIComponent(primeraFaltante.id);

      avisoBloqueoSuperiorHtml = `
        <div class="alerta alerta-bloqueo" role="status" id="alerta-bloqueo-entrega-superior" style="margin-bottom: 1.25rem;">
          <span class="alerta-icono" aria-hidden="true">🔒</span>
          <div class="alerta-cuerpo">
            <p class="alerta-titulo">🔒 Todavía no puedes entregar este proyecto. Primero termina las clases del módulo: llevas ${vistasReq} de ${totalReq}.</p>
            <div class="antes-entregar-avance" style="margin-top: 0.45rem;">
              <div class="barra-progreso" role="progressbar" aria-valuenow="${pctReq}" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de clases requeridas">
                <div class="barra-progreso-relleno" style="width: ${pctReq}%;"></div>
              </div>
            </div>
            <div class="alerta-acciones">
              <a class="boton boton-primario" href="${APP.escaparHtml(urlSiguiente)}">
                Ir a la siguiente clase pendiente →
              </a>
            </div>
          </div>
        </div>
      `;
    }

    const zonaEnunciado = construirZonaEnunciado(modulo, def, estadoMod, puedeGuardar);
    const zonaEntrega = construirZonaEntrega(modulo, def, entrega, estadoMod, puedeGuardar, estadoSesion, false);
    const zonaResultado = construirZonaResultado(modulo, def, entrega);

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="proyectos.html">← Volver a Proyectos</a>
        <a class="enlace-accion" href="modulo.html?id=${encodeURIComponent(modulo.id)}">Ir a las clases del módulo</a>
      </div>

      <header class="encabezado-modulo" aria-labelledby="titulo-proyecto-detalle">
        <div class="encabezado-modulo-top">
          <span class="modulo-semana">
            <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
            Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}
          </span>
          <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
        </div>
        <h1 id="titulo-proyecto-detalle">${APP.escaparHtml(modulo.construye.titulo)}</h1>
      </header>

      ${avisoBloqueoSuperiorHtml}

      <div class="proyecto-pestanas-movil" role="tablist" aria-label="Secciones del proyecto">
        <button type="button" role="tab" class="pestana-boton${pestanaMovilActiva === "enunciado" ? " pestana-boton-activa" : ""}" data-proy-tab="enunciado" aria-selected="${pestanaMovilActiva === "enunciado" ? "true" : "false"}">Enunciado</button>
        <button type="button" role="tab" class="pestana-boton${pestanaMovilActiva === "entrega" ? " pestana-boton-activa" : ""}" data-proy-tab="entrega" aria-selected="${pestanaMovilActiva === "entrega" ? "true" : "false"}">Mi entrega</button>
        <button type="button" role="tab" class="pestana-boton${pestanaMovilActiva === "chat" ? " pestana-boton-activa" : ""}" data-proy-tab="chat" aria-selected="${pestanaMovilActiva === "chat" ? "true" : "false"}">Conversación</button>
      </div>

      <div class="proyecto-layout">
        <div class="proyecto-col-principal${pestanaMovilActiva === "enunciado" ? " proyecto-zona-activa" : ""}" data-proy-zona="enunciado">
          ${zonaEnunciado}
          ${zonaResultado}
        </div>
        <div class="proyecto-col-lateral">
          <div class="proyecto-zona-panel${pestanaMovilActiva === "entrega" ? " proyecto-zona-activa" : ""}" data-proy-zona="entrega">
            ${zonaEntrega}
          </div>
          <div class="proyecto-zona-panel${pestanaMovilActiva === "chat" ? " proyecto-zona-activa" : ""}" data-proy-zona="chat" id="contenedor-chat-proyecto"></div>
        </div>
      </div>
    `;

    // Conectar pestañas en móvil
    contenedorPrincipal.querySelectorAll("[data-proy-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pestanaMovilActiva = btn.getAttribute("data-proy-tab");
        contenedorPrincipal.querySelectorAll("[data-proy-tab]").forEach(function (b) {
          const act = b.getAttribute("data-proy-tab") === pestanaMovilActiva;
          b.classList.toggle("pestana-boton-activa", act);
          b.setAttribute("aria-selected", act ? "true" : "false");
        });
        contenedorPrincipal.querySelectorAll("[data-proy-zona]").forEach(function (z) {
          z.classList.toggle("proyecto-zona-activa", z.getAttribute("data-proy-zona") === pestanaMovilActiva);
        });
      });
    });

    // Conectar checklist de requisitos
    contenedorPrincipal.querySelectorAll("[data-proy-req]").forEach(function (input) {
      input.addEventListener("change", function () {
        if (!puedeGuardar) {
          return;
        }
        const clave = input.getAttribute("data-proy-req");
        PROGRESO.registrarCasilla(datosProgreso, modulo.id, "construye", clave, input.checked);
        APP.actualizarCabeceraProgreso();
      });
    });

    // Conectar casilla de confirmación de entrega (no se guarda en localStorage ni Supabase)
    const checkConf = document.getElementById("check-confirmar-entrega");
    const btnEnviar = document.getElementById("boton-enviar-proyecto");
    const razonEl = document.getElementById("razon-bloqueo-entrega");
    if (checkConf && btnEnviar) {
      checkConf.addEventListener("change", function () {
        confirmacionEntrega = Boolean(checkConf.checked);
        const faltantesActuales = PROYECTOS.faltantesParaEntregar(modulo.id, estadoMod.clasesVistas);
        const habilitado = PROYECTOS.puedeEntregar({
          rol: rolActual,
          entrega: entrega,
          faltantes: faltantesActuales,
          confirmado: confirmacionEntrega
        });
        btnEnviar.disabled = !habilitado;
        if (habilitado) {
          btnEnviar.removeAttribute("aria-disabled");
          btnEnviar.removeAttribute("aria-describedby");
          if (razonEl) razonEl.textContent = "Listo para enviar tu entrega.";
        } else {
          btnEnviar.setAttribute("aria-disabled", "true");
          btnEnviar.setAttribute("aria-describedby", "razon-bloqueo-entrega");
          if (razonEl) razonEl.textContent = "Marca la casilla de confirmación para habilitar el botón de envío.";
        }
      });
    }

    // Conectar formulario de entrega
    const form = document.getElementById("formulario-proyecto-entrega");
    if (form) {
      form.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        const faltantesActuales = PROYECTOS.faltantesParaEntregar(modulo.id, estadoMod.clasesVistas);
        const permitido = PROYECTOS.puedeEntregar({
          rol: rolActual,
          entrega: entrega,
          faltantes: faltantesActuales,
          confirmado: confirmacionEntrega
        });
        const estadoEnvio = document.getElementById("estado-envio-proyecto");
        if (!puedeGuardar || !permitido) {
          if (estadoEnvio) {
            estadoEnvio.textContent = "Completa las clases requeridas y confirma antes de entregar.";
          }
          return;
        }

        const valores = {};
        (def.campos || []).forEach(function (campo) {
          const el = document.getElementById("campo-entrega-" + campo.columna);
          valores[campo.columna] = el ? el.value : "";
        });

        const validacion = PROYECTOS.validarEntrega(modulo.id, valores);
        let primerInvalido = null;

        (def.campos || []).forEach(function (campo) {
          const el = document.getElementById("campo-entrega-" + campo.columna);
          const errEl = document.getElementById("error-entrega-" + campo.columna);
          const msg = validacion.errores[campo.columna] || "";
          if (el) {
            el.setAttribute("aria-invalid", msg ? "true" : "false");
            if (msg && !primerInvalido) {
              primerInvalido = el;
            }
          }
          if (errEl) {
            errEl.textContent = msg;
          }
        });

        const resumenErrEl = document.getElementById("resumen-errores-entrega");
        if (resumenErrEl) {
          resumenErrEl.textContent = "";
        }

        if (!validacion.valida) {
          if (resumenErrEl && window.ALERTAS) {
            const listaEnlaces = document.createElement("ul");
            listaEnlaces.className = "lista-clases-faltantes";
            (def.campos || []).forEach(function (campo) {
              const msg = validacion.errores[campo.columna];
              if (!msg) return;
              const li = document.createElement("li");
              const a = document.createElement("a");
              a.setAttribute("href", "#campo-entrega-" + campo.columna);
              a.textContent = campo.etiqueta + ": " + msg;
              li.appendChild(a);
              listaEnlaces.appendChild(li);
            });
            const alertaErr = window.ALERTAS.crear({
              tipo: "error",
              titulo: "Revisa los campos marcados",
              contenidoExtra: listaEnlaces
            });
            if (alertaErr) {
              resumenErrEl.appendChild(alertaErr);
            }
          }
          if (estadoEnvio) {
            estadoEnvio.textContent = "Corrige los campos señalados antes de enviar.";
          }
          if (primerInvalido && typeof primerInvalido.focus === "function") {
            primerInvalido.focus();
          }
          return;
        }

        if (btnEnviar) btnEnviar.disabled = true;
        if (estadoEnvio) estadoEnvio.textContent = "Enviando tu entrega…";

        const res = await PROYECTOS.enviarEntregaProyecto(modulo.id, validacion.valoresLimpios);
        if (btnEnviar) btnEnviar.disabled = false;

        if (res.error) {
          if (estadoEnvio) {
            estadoEnvio.textContent =
              res.error.message || "No pudimos enviar tu entrega. Revisa tu conexión e intenta de nuevo.";
          }
          return;
        }

        entregasMapa[modulo.id] = res.data;
        confirmacionEntrega = false;
        if (window.TOASTS) {
          window.TOASTS.mostrar({
            tipo: "exito",
            mensaje: "Entrega enviada (versión " + ((res.data && res.data.version) || 1) + ")"
          });
        }
        APP.anunciar("Entrega enviada correctamente.");
        pintarDetalleProyecto();
      });
    }

    // Montar conversación en tiempo real
    const chatHost = document.getElementById("contenedor-chat-proyecto");
    if (chatHost && CHAT && estadoSesion && estadoSesion.sesion && estadoSesion.sesion.user) {
      instanciaChat = CHAT.montarChat(chatHost, {
        estudianteId: estadoSesion.sesion.user.id,
        moduloId: modulo.id,
        miId: estadoSesion.sesion.user.id,
        perfilesMapa: perfilesMapa,
        puedeEscribir: puedeGuardar,
        avisoSoloLecturaHtml: ACCESO ? ACCESO.construirAvisoSoloLectura(estadoSesion) : ""
      });
    } else if (chatHost) {
      chatHost.innerHTML = `
        <section class="tarjeta">
          <h2>Conversación con tu mentor</h2>
          ${ACCESO ? ACCESO.construirAvisoSoloLectura(estadoSesion) : ""}
        </section>
      `;
    }

    if (ACCESO) {
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
    }
  }

  function pintar() {
    if (tipoPagina === "proyectos") {
      pintarListadoProyectos();
    } else if (tipoPagina === "proyecto") {
      pintarDetalleProyecto();
    }
  }

  function iniciar() {
    if (tipoPagina !== "proyectos" && tipoPagina !== "proyecto") {
      return;
    }
    pintar();
    cargarDatosRemotos();

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function () {
        ultimoUidCargado = null;
        pintar();
        cargarDatosRemotos();
      });
    }
  }

  window.VISTA_PROYECTOS = {
    iniciar: iniciar
  };

  iniciar();
})();
