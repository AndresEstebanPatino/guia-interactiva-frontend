/**
 * ============================================================================
 * PANEL DEL MENTOR: BANDEJA, ESTUDIANTES Y FICHA COMPLETA (js/mentor.js)
 * ============================================================================
 *
 * Solo accesible para usuarios con rol "mentor" (protegido por RLS en Supabase).
 *
 * Rendimiento (sin problema N+1):
 * - Al cargar el panel (bandeja y lista de estudiantes) hace exactamente 6
 *   consultas en paralelo: perfiles, casillas, entregas, mensajes_entrega
 *   (solo columnas de conteo), lecturas_entrega y validaciones_competencia.
 * - Las respuestas (reflexiones y notas), el texto completo de mensajes para
 *   la línea de tiempo, autoevaluaciones y contenido_mentor se cargan bajo
 *   demanda al abrir la ficha de un estudiante o el detalle de una entrega.
 *
 * Rutas soportadas en mentor.html:
 * - mentor.html                          → Bandeja de entregas o lista de estudiantes
 * - mentor.html?proyecto=m2              → Bandeja filtrada por el proyecto m2
 * - mentor.html?estudiante=<uuid>        → Ficha del estudiante (5 pestañas)
 * - mentor.html?estudiante=<uuid>&proyecto=m2 → Revisión de entrega + chat + competencias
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

  let datosPanel = {
    cargandoDatos: false,
    errorCarga: null,
    perfiles: [],
    perfilesPorId: {},
    casillasPorEst: {},
    respuestasPorEst: {},
    autoPorEst: {},
    entregas: [],
    entregasPorEst: {},
    validacionesPorEst: {},
    mensajesPorHilo: {},
    mensajesPorEst: {},
    mensajesCompletosPorEst: {},
    lecturasMentor: {},
    contenidoMentor: {},
    fichaCargada: {},
    entregaExtraCargada: {}
  };

  let ocultosPendientes = {};
  let pestanaPrincipal = "entregas"; // "entregas" | "estudiantes" | "mensajes"
  let filtroBandeja = "enviada"; // "enviada" | "en_revision" | "cambios" | "aprobada" | "todas"
  let filtroProyecto = null; // ej. "m2" cuando viene de mentor.html?proyecto=m2
  let entregaActiva = null; // { estudianteId, moduloId } | null
  let fichaEstudianteId = null; // uuid | null (mentor.html?estudiante=<uuid>)
  let pestanaFicha = "resumen"; // "resumen" | "proyectos" | "competencias" | "actividad" | "bitacora"
  let moduloBitacoraId = "m0";
  let yaCargoConUid = null;
  let instanciaChatMentor = null;
  let entregaRecienEnRevision = null; // "estId::modId" cuando acaba de pasar de enviada → en_revision

  // Estado de la bandeja unificada de mensajes del mentor (pestaña Mensajes)
  const LIMITE_BANDEJA_MENSAJES = 500;
  let mensajesBandeja = [];
  let lecturasBandejaLista = [];
  let bandejaMensajesCargada = false;
  let cargandoMasMensajes = false;
  let ultimoCreadoEnBandeja = null;
  let hayMasMensajesBandeja = false;
  let filtroMensajes = "todas"; // "todas" | "directos" | "proyectos" | "sin_leer"
  let busquedaMensajes = "";
  let conversacionActivaMentor = null; // { estudianteId, hilo } | null
  let selectorNuevoMensajeAbierto = false;
  let vistaMovilChatMentor = false;

  function formatearFechaCorta(iso) {
    if (!iso) {
      return "Sin actividad aún";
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

  function formatearFechaDia(iso) {
    if (!iso) {
      return "Sin fecha";
    }
    try {
      return new Date(iso).toLocaleDateString("es-CO", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    } catch (error) {
      return String(iso).slice(0, 10);
    }
  }

  function desmontarChatMentor() {
    if (instanciaChatMentor && typeof instanciaChatMentor.desmontar === "function") {
      instanciaChatMentor.desmontar();
    }
    instanciaChatMentor = null;
  }

  function leerParametrosMentorUrl() {
    const params = new URLSearchParams(window.location.search);
    const est = (params.get("estudiante") || "").trim();
    const proy = (params.get("proyecto") || "").trim();
    const chat = (params.get("chat") || "").trim();
    const pestana = (params.get("pestana") || "").trim();
    return {
      estudianteId: est || null,
      moduloId: proy || null,
      chat: chat || null,
      pestana: pestana || null
    };
  }

  function actualizarUrlMentor(estId, modId, chatHilo) {
    if (!window.history || typeof window.history.pushState !== "function") {
      return;
    }
    let url = "mentor.html";
    if (estId && chatHilo) {
      url =
        "mentor.html?estudiante=" +
        encodeURIComponent(estId) +
        "&chat=" +
        encodeURIComponent(chatHilo);
    } else if (estId && modId) {
      url =
        "mentor.html?estudiante=" +
        encodeURIComponent(estId) +
        "&proyecto=" +
        encodeURIComponent(modId);
    } else if (estId) {
      url = "mentor.html?estudiante=" + encodeURIComponent(estId);
    } else if (modId) {
      url = "mentor.html?proyecto=" + encodeURIComponent(modId);
    } else if (pestanaPrincipal === "mensajes") {
      url = "mentor.html?pestana=mensajes";
    }
    try {
      window.history.pushState(
        { estudianteId: estId || null, moduloId: modId || null, chat: chatHilo || null },
        "",
        url
      );
    } catch (error) {
      // Ignoramos en entornos restringidos.
    }
  }

  function obtenerHandlePerfil(perfil) {
    // En vistas del mentor usamos únicamente usuario_github o nombre, nunca el correo.
    if (window.SESION && typeof window.SESION.obtenerAliasPerfil === "function") {
      return window.SESION.obtenerAliasPerfil(perfil);
    }
    const p = perfil || {};
    if (typeof p.usuario_github === "string" && p.usuario_github.trim()) {
      return p.usuario_github.trim();
    }
    if (typeof p.nombre === "string" && p.nombre.trim()) {
      return p.nombre.trim();
    }
    return "Estudiante";
  }

  function construirAvatar(perfil, grande) {
    const alias = obtenerHandlePerfil(perfil);
    const inicial = ((alias || "?").trim().charAt(0) || "?").toUpperCase();
    const tieneUrl = /^https?:\/\/.+/i.test((perfil && perfil.avatar_url) || "");
    const claseImg = grande ? "sesion-avatar avatar-mentor-48" : "sesion-avatar";
    const claseIni = grande ? "sesion-avatar-inicial avatar-mentor-48" : "sesion-avatar-inicial";
    const tam = grande ? 48 : 32;
    if (!tieneUrl) {
      return `<span class="${claseIni}" aria-hidden="true">${APP.escaparHtml(inicial)}</span>`;
    }
    return `<img class="${claseImg}" src="${APP.escaparHtml(perfil.avatar_url)}" alt="Avatar de @${APP.escaparHtml(alias)}" width="${tam}" height="${tam}" referrerpolicy="no-referrer" data-inicial="${APP.escaparHtml(inicial)}" data-grande="${grande ? "1" : "0"}">`;
  }

  function construirEnlaceGithub(perfil) {
    const alias = obtenerHandlePerfil(perfil);
    if (perfil && typeof perfil.usuario_github === "string" && perfil.usuario_github.trim()) {
      const user = perfil.usuario_github.trim();
      const url = "https://github.com/" + encodeURIComponent(user);
      return `<a class="enlace-github-mentor" href="${url}" target="_blank" rel="noopener noreferrer">@${APP.escaparHtml(user)} ↗</a>`;
    }
    return `<span class="campo-ayuda">@${APP.escaparHtml(alias)}</span>`;
  }

  function obtenerCompetenciaPorId(compId) {
    return (
      (RUTA.competencias || []).find(function (c) {
        return c.id === compId;
      }) || null
    );
  }

  function construirProgresoLocalDeEstudiante(estudianteId) {
    const datos = {
      version: 1,
      modulos: {},
      fechas: { casillas: {}, respuestas: {}, autoevaluaciones: {} }
    };

    const filasCasillas = datosPanel.casillasPorEst[estudianteId] || [];
    filasCasillas.forEach(function (fila) {
      const clave = fila.clave;
      const val = Boolean(fila.marcada);
      let m;
      if ((m = /^clase:((m\d+[a-z]*)-c\d+)$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[2]).clasesVistas[m[1]] = val;
      } else if ((m = /^(m\d+[a-z]*)-p\d+$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).practica[clave] = val;
      } else if ((m = /^(m\d+[a-z]*)-e(\d+)$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).exploraVistos[m[2]] = val;
      } else if ((m = /^(m\d+[a-z]*)-r(\d+)$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).construye[m[2]] = val;
      } else if ((m = /^(m\d+[a-z]*)-x(\d+)$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).extras[m[2]] = val;
      } else if ((m = /^(m\d+[a-z]*)-reto$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).retoListo = val;
      } else if ((m = /^(m\d+[a-z]*)-explora$/.exec(clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).exploraListo = val;
      }
    });

    const filasResp = datosPanel.respuestasPorEst[estudianteId] || [];
    filasResp.forEach(function (fila) {
      let m;
      if ((m = /^nota:((m\d+[a-z]*)-c\d+)$/.exec(fila.clave))) {
        PROGRESO.obtenerModulo(datos, m[2]).notasClases[m[1]] = fila.texto || "";
      } else if ((m = /^(m\d+[a-z]*)-nota-reto$/.exec(fila.clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).notaReto = fila.texto || "";
      } else if ((m = /^(m\d+[a-z]*)-ref-(\d+)$/.exec(fila.clave))) {
        PROGRESO.obtenerModulo(datos, m[1]).reflexiona[m[2]] = fila.texto || "";
      }
    });

    const filasAuto = datosPanel.autoPorEst[estudianteId] || [];
    filasAuto.forEach(function (fila) {
      PROGRESO.obtenerModulo(datos, fila.modulo_id).rubrica[String(fila.criterio)] = fila.nivel;
    });

    return datos;
  }

  function agruparPorEstudiante(filas) {
    const mapa = {};
    (filas || []).forEach(function (fila) {
      const id = fila.estudiante_id;
      if (!mapa[id]) {
        mapa[id] = [];
      }
      mapa[id].push(fila);
    });
    return mapa;
  }

  function contarNoLeidosDeEstudiante(estId, miUid) {
    let total = 0;
    const modulosVistos = {};
    (datosPanel.mensajesPorEst[estId] || []).forEach(function (m) {
      if (m && m.modulo_id) {
        modulosVistos[m.modulo_id] = true;
      }
    });
    Object.keys(modulosVistos).forEach(function (modId) {
      const key = estId + "::" + modId;
      total += PROYECTOS.contarNoLeidos(
        datosPanel.mensajesPorHilo[key] || [],
        datosPanel.lecturasMentor[key] || null,
        miUid
      );
    });
    return total;
  }

  // ===========================================================================
  // Carga inicial desde Supabase: MÁXIMO 6 CONSULTAS (sin N+1)
  // ===========================================================================

  async function cargarDatosDelPanel() {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const miUid = estadoSesion && estadoSesion.sesion ? estadoSesion.sesion.user.id : null;
    if (!cliente || !miUid) {
      return;
    }

    datosPanel.cargandoDatos = true;
    datosPanel.errorCarga = null;
    pintarPanel();

    try {
      // Exactamente 6 consultas en paralelo: una por tabla esencial de la vista general.
      // Respuestas, autoevaluaciones y contenido_mentor se cargan bajo demanda.
      const [
        resPerfiles,
        resCasillas,
        resEntregas,
        resMensajes,
        resLecturas,
        resValidaciones
      ] = await Promise.all([
        cliente
          .from("perfiles")
          .select("id, usuario_github, nombre, avatar_url, rol, creado_en")
          .order("creado_en", { ascending: true }),
        cliente.from("casillas").select("estudiante_id, clave, marcada, actualizado_en"),
        cliente
          .from("entregas")
          .select("estudiante_id, modulo_id, url_repo, url_demo, url_pr, mensaje, version, enviada_en, estado, comentario_mentor, actualizado_en")
          .order("enviada_en", { ascending: true }),
        cliente
          .from("mensajes_entrega")
          .select("id, estudiante_id, modulo_id, autor_id, creado_en")
          .order("creado_en", { ascending: true }),
        cliente
          .from("lecturas_entrega")
          .select("estudiante_id, modulo_id, leido_hasta")
          .eq("usuario_id", miUid),
        cliente
          .from("validaciones_competencia")
          .select("estudiante_id, modulo_id, competencia_id, nivel, validada, comentario, actualizado_en")
      ]);

      const errorPrimero =
        resPerfiles.error ||
        resCasillas.error ||
        resEntregas.error ||
        resMensajes.error ||
        resLecturas.error ||
        resValidaciones.error;

      if (errorPrimero) {
        datosPanel.errorCarga =
          "No pudimos cargar todos los datos del panel del mentor. Revisa tu conexión e intenta recargar.";
        console.warn("[Mentor] Error cargando panel:", errorPrimero);
      }

      datosPanel.perfiles = resPerfiles.data || [];
      const perfilesPorId = {};
      datosPanel.perfiles.forEach(function (p) {
        perfilesPorId[p.id] = p;
      });
      datosPanel.perfilesPorId = perfilesPorId;

      datosPanel.casillasPorEst = agruparPorEstudiante(resCasillas.data);
      datosPanel.validacionesPorEst = agruparPorEstudiante(resValidaciones.data);

      datosPanel.entregas = (resEntregas.data || []).slice().sort(function (a, b) {
        return Date.parse(a.enviada_en || a.actualizado_en || 0) - Date.parse(b.enviada_en || b.actualizado_en || 0);
      });

      const entPorEst = {};
      datosPanel.entregas.forEach(function (ent) {
        if (!entPorEst[ent.estudiante_id]) {
          entPorEst[ent.estudiante_id] = {};
        }
        entPorEst[ent.estudiante_id][ent.modulo_id] = ent;
      });
      datosPanel.entregasPorEst = entPorEst;

      const msgPorHilo = {};
      const msgPorEst = {};
      (resMensajes.data || []).forEach(function (m) {
        const k = m.estudiante_id + "::" + m.modulo_id;
        if (!msgPorHilo[k]) msgPorHilo[k] = [];
        msgPorHilo[k].push(m);

        if (!msgPorEst[m.estudiante_id]) msgPorEst[m.estudiante_id] = [];
        msgPorEst[m.estudiante_id].push(m);
      });
      datosPanel.mensajesPorHilo = msgPorHilo;
      datosPanel.mensajesPorEst = msgPorEst;

      const lects = {};
      (resLecturas.data || []).forEach(function (l) {
        lects[l.estudiante_id + "::" + l.modulo_id] = l.leido_hasta;
      });
      datosPanel.lecturasMentor = lects;

      // Resolver vista inicial desde la URL
      const desdeUrl = leerParametrosMentorUrl();
      if (desdeUrl.estudianteId && desdeUrl.chat) {
        pestanaPrincipal = "mensajes";
        entregaActiva = null;
        fichaEstudianteId = null;
        conversacionActivaMentor = { estudianteId: desdeUrl.estudianteId, hilo: desdeUrl.chat };
        vistaMovilChatMentor = true;
        await cargarBandejaMensajesMentor();
      } else if (desdeUrl.pestana === "mensajes") {
        pestanaPrincipal = "mensajes";
        entregaActiva = null;
        fichaEstudianteId = null;
        await cargarBandejaMensajesMentor();
      } else if (desdeUrl.estudianteId && desdeUrl.moduloId) {
        entregaActiva = { estudianteId: desdeUrl.estudianteId, moduloId: desdeUrl.moduloId };
        fichaEstudianteId = null;
        pestanaPrincipal = "entregas";
        await marcarEnRevisionSiAplica(desdeUrl.estudianteId, desdeUrl.moduloId);
        await cargarDetalleEntregaExtra(desdeUrl.estudianteId, desdeUrl.moduloId);
      } else if (desdeUrl.estudianteId) {
        fichaEstudianteId = desdeUrl.estudianteId;
        entregaActiva = null;
        pestanaPrincipal = "estudiantes";
        await cargarDetalleFichaEstudiante(desdeUrl.estudianteId);
      } else if (desdeUrl.moduloId) {
        filtroProyecto = desdeUrl.moduloId;
        filtroBandeja = "todas";
        pestanaPrincipal = "entregas";
        entregaActiva = null;
        fichaEstudianteId = null;
      }
    } catch (error) {
      datosPanel.errorCarga = "Ocurrió un error inesperado al consultar Supabase.";
      console.warn("[Mentor] Excepción cargando panel:", error);
    } finally {
      datosPanel.cargandoDatos = false;
      pintarPanel();
    }
  }

  /**
   * Carga la bandeja unificada de mensajes del mentor con máximo 2 consultas:
   * 1) `mensajes_entrega` ordenado por `creado_en desc` con límite 500 (o
   *    paginado con `.lt("creado_en", antesDe)` para "Cargar conversaciones anteriores").
   * 2) `lecturas_entrega` del mentor (solo en la carga inicial).
   */
  async function cargarBandejaMensajesMentor(opciones) {
    const opts = opciones || {};
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const miUid = estadoSesion && estadoSesion.sesion && estadoSesion.sesion.user
      ? estadoSesion.sesion.user.id
      : null;
    if (!cliente || !miUid) {
      return { mensajesNuevos: [], ultimoCreadoEn: null, hayMas: false };
    }

    const limite = typeof opts.limite === "number" && opts.limite > 0 ? opts.limite : LIMITE_BANDEJA_MENSAJES;
    const antesDe = opts.antesDe || null;

    let consultaMsg = cliente
      .from("mensajes_entrega")
      .select("id, estudiante_id, modulo_id, autor_id, texto, creado_en");

    if (antesDe) {
      consultaMsg = consultaMsg.lt("creado_en", antesDe);
    }
    consultaMsg = consultaMsg.order("creado_en", { ascending: false }).limit(limite);

    cargandoMasMensajes = true;
    try {
      let resMsg;
      let resLec = null;
      if (!antesDe) {
        const resultados = await Promise.all([
          consultaMsg,
          cliente
            .from("lecturas_entrega")
            .select("usuario_id, estudiante_id, modulo_id, leido_hasta")
            .eq("usuario_id", miUid)
        ]);
        resMsg = resultados[0];
        resLec = resultados[1];
      } else {
        resMsg = await consultaMsg;
      }

      const nuevos = !resMsg.error && Array.isArray(resMsg.data) ? resMsg.data : [];
      if (!antesDe) {
        mensajesBandeja = nuevos.slice();
        if (resLec && !resLec.error && Array.isArray(resLec.data)) {
          lecturasBandejaLista = resLec.data.slice();
          resLec.data.forEach(function (l) {
            datosPanel.lecturasMentor[l.estudiante_id + "::" + l.modulo_id] = l.leido_hasta;
          });
        }
      } else {
        const idsExistentes = new Set(
          mensajesBandeja.map(function (m) {
            return m.id;
          })
        );
        nuevos.forEach(function (m) {
          if (!idsExistentes.has(m.id)) {
            mensajesBandeja.push(m);
            idsExistentes.add(m.id);
          }
        });
      }

      bandejaMensajesCargada = true;
      hayMasMensajesBandeja = nuevos.length >= limite;
      if (nuevos.length > 0) {
        ultimoCreadoEnBandeja = nuevos[nuevos.length - 1].creado_en || ultimoCreadoEnBandeja;
      }

      return {
        mensajesNuevos: nuevos,
        ultimoCreadoEn: ultimoCreadoEnBandeja,
        hayMas: hayMasMensajesBandeja
      };
    } finally {
      cargandoMasMensajes = false;
    }
  }

  /**
   * Carga bajo demanda las respuestas (reflexiones y notas) y el texto completo
   * de los mensajes al abrir la ficha de un estudiante concreto.
   */
  async function cargarDetalleFichaEstudiante(estId) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente || !estId || datosPanel.fichaCargada[estId]) {
      return;
    }

    const [resResp, resMsgs] = await Promise.all([
      cliente
        .from("respuestas")
        .select("estudiante_id, clave, texto, actualizado_en")
        .eq("estudiante_id", estId),
      cliente
        .from("mensajes_entrega")
        .select("id, estudiante_id, modulo_id, autor_id, texto, creado_en")
        .eq("estudiante_id", estId)
        .order("creado_en", { ascending: true })
    ]);

    if (!resResp.error && Array.isArray(resResp.data)) {
      datosPanel.respuestasPorEst[estId] = resResp.data;
    }
    if (!resMsgs.error && Array.isArray(resMsgs.data)) {
      datosPanel.mensajesCompletosPorEst[estId] = resMsgs.data;
    }
    datosPanel.fichaCargada[estId] = true;
  }

  /**
   * Carga bajo demanda autoevaluaciones y guía del mentor al abrir una entrega.
   */
  async function cargarDetalleEntregaExtra(estId, modId) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const clave = estId + "::" + modId;
    if (!cliente || !estId || !modId) {
      return;
    }

    const promesas = [];
    if (!datosPanel.entregaExtraCargada[clave]) {
      promesas.push(
        cliente
          .from("autoevaluaciones")
          .select("estudiante_id, modulo_id, criterio, nivel, actualizado_en")
          .eq("estudiante_id", estId)
          .eq("modulo_id", modId)
          .then(function (res) {
            if (!res.error && Array.isArray(res.data)) {
              const prev = (datosPanel.autoPorEst[estId] || []).filter(function (a) {
                return a.modulo_id !== modId;
              });
              datosPanel.autoPorEst[estId] = prev.concat(res.data);
            }
            datosPanel.entregaExtraCargada[clave] = true;
          })
      );
    }

    if (!Object.prototype.hasOwnProperty.call(datosPanel.contenidoMentor, modId)) {
      promesas.push(
        cliente
          .from("contenido_mentor")
          .select("modulo_id, datos")
          .eq("modulo_id", modId)
          .then(function (res) {
            if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
              datosPanel.contenidoMentor[modId] = res.data[0].datos;
            } else {
              datosPanel.contenidoMentor[modId] = null;
            }
          })
      );
    }

    if (promesas.length > 0) {
      await Promise.all(promesas);
    }
  }

  /**
   * Al abrir una entrega en estado 'enviada', pasa a 'en_revision'.
   * NUNCA cambia el estado si el mentor está abriendo su propia entrega de prueba
   * (estudiante_id === miUid).
   */
  async function marcarEnRevisionSiAplica(estudianteId, moduloId) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const miUid = estadoSesion && estadoSesion.sesion ? estadoSesion.sesion.user.id : null;
    if (!cliente || !miUid || estudianteId === miUid) {
      return;
    }

    const entrega = datosPanel.entregasPorEst[estudianteId] && datosPanel.entregasPorEst[estudianteId][moduloId];
    if (!entrega || entrega.estado !== "enviada") {
      return;
    }

    const res = await cliente
      .from("entregas")
      .update({ estado: "en_revision" })
      .eq("estudiante_id", estudianteId)
      .eq("modulo_id", moduloId);

    if (!res.error) {
      entrega.estado = "en_revision";
      entregaRecienEnRevision = estudianteId + "::" + moduloId;
    }
  }

  // ===========================================================================
  // Render 1: Bandeja de entregas (pestaña principal 1)
  // ===========================================================================

  function construirBandejaEntregas(miUid) {
    const baseEntregas = filtroProyecto
      ? datosPanel.entregas.filter(function (e) {
          return e.modulo_id === filtroProyecto;
        })
      : datosPanel.entregas;

    const filtros = [
      { id: "enviada", etiqueta: "Por revisar" },
      { id: "en_revision", etiqueta: "En revisión" },
      { id: "cambios", etiqueta: "Cambios pedidos" },
      { id: "aprobada", etiqueta: "Aprobadas" },
      { id: "todas", etiqueta: "Todas" }
    ];

    const conteos = { todas: baseEntregas.length, enviada: 0, en_revision: 0, cambios: 0, aprobada: 0 };
    baseEntregas.forEach(function (e) {
      if (conteos[e.estado] !== undefined) {
        conteos[e.estado] += 1;
      }
    });

    const botonesFiltroHtml = filtros
      .map(function (f) {
        const activo = filtroBandeja === f.id;
        return `
          <button
            type="button"
            class="pestana-modulo-mentor${activo ? " pestana-modulo-activa" : ""}"
            data-filtro-bandeja="${f.id}"
            aria-pressed="${activo ? "true" : "false"}"
          >
            ${f.etiqueta} (${conteos[f.id] || 0})
          </button>
        `;
      })
      .join("");

    const filtradas = baseEntregas.filter(function (e) {
      return filtroBandeja === "todas" ? true : e.estado === filtroBandeja;
    });

    const listaHtml =
      filtradas.length === 0
        ? `<p style="margin-bottom: 0; color: var(--color-texto-secundario);">No hay entregas en este filtro.</p>`
        : `
          <ul class="lista-entregas-pendientes">
            ${filtradas
              .map(function (ent) {
                const perfil = datosPanel.perfilesPorId[ent.estudiante_id] || { usuario_github: "estudiante" };
                const mod = RUTA.modulos.find(function (m) {
                  return m.id === ent.modulo_id;
                });
                const infoEstado = PROYECTOS.obtenerInfoEstadoProyecto(ent);
                const hiloKey = ent.estudiante_id + "::" + ent.modulo_id;
                const noLeidos = PROYECTOS.contarNoLeidos(
                  datosPanel.mensajesPorHilo[hiloKey] || [],
                  datosPanel.lecturasMentor[hiloKey] || null,
                  miUid
                );
                const haceCuanto = PROYECTOS.formatearHaceCuanto(ent.enviada_en || ent.actualizado_en);

                return `
                  <li class="item-entrega-pendiente">
                    <div class="fila-persona-mentor">
                      ${construirAvatar(perfil, false)}
                      <div>
                        <strong>@${APP.escaparHtml(obtenerHandlePerfil(perfil))}</strong>
                        · ${APP.escaparHtml(ent.modulo_id)} (${APP.escaparHtml(mod ? mod.construye.titulo : ent.modulo_id)})
                        <div class="campo-ayuda" style="margin-top: 0.15rem;">
                          v${ent.version || 1} · ${APP.escaparHtml(haceCuanto || formatearFechaCorta(ent.enviada_en || ent.actualizado_en))}
                        </div>
                      </div>
                    </div>
                    <div class="grupo-acciones">
                      <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
                      ${
                        noLeidos > 0
                          ? `<span class="etiqueta etiqueta-acento">💬 ${noLeidos} ${noLeidos === 1 ? "nuevo" : "nuevos"}</span>`
                          : ""
                      }
                      <button
                        type="button"
                        class="boton boton-primario"
                        data-abrir-entrega-est="${APP.escaparHtml(ent.estudiante_id)}"
                        data-abrir-entrega-mod="${APP.escaparHtml(ent.modulo_id)}"
                      >
                        Revisar →
                      </button>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>
        `;

    const chipProyectoHtml = filtroProyecto
      ? `
        <div class="filtro-proyecto-activo">
          <span class="etiqueta etiqueta-acento">Filtrando por proyecto: ${APP.escaparHtml(filtroProyecto)}</span>
          <button type="button" class="boton boton-sutil" id="boton-quitar-filtro-proyecto">Quitar filtro</button>
        </div>
      `
      : "";

    return `
      <section class="tarjeta" aria-labelledby="titulo-bandeja-entregas">
        <div class="recurso-cabecera" style="margin-bottom: 0.75rem;">
          <h2 id="titulo-bandeja-entregas" style="margin-bottom: 0;">📥 Bandeja de entregas</h2>
          <button type="button" class="boton boton-sutil" id="boton-recargar-panel-mentor">↻ Actualizar</button>
        </div>
        ${chipProyectoHtml}
        <div class="barra-pestanas-mentor" role="group" aria-label="Filtrar entregas por estado" style="margin-bottom: 1rem;">
          ${botonesFiltroHtml}
        </div>
        ${listaHtml}
      </section>
    `;
  }

  // ===========================================================================
  // Render 2: Detalle de entrega (evaluación por competencias + chat + guía)
  // ===========================================================================

  function construirBloqueGuiaDesdeSupabase(modulo, guiaRemota) {
    if (!guiaRemota || !guiaRemota.mentor) {
      return `
        <details class="detalles-desplegable">
          <summary>Guía del mentor y soluciones (${APP.escaparHtml(modulo.id)})</summary>
          <p style="margin-top: 0.65rem; color: var(--color-texto-secundario);">
            Todavía no hay datos en <code>contenido_mentor</code> para <code>${APP.escaparHtml(modulo.id)}</code>.
          </p>
        </details>
      `;
    }

    const revisar = (guiaRemota.mentor.revisar || [])
      .map(function (it) {
        return `<li><label class="check-mentor-item"><input type="checkbox"><span>${APP.formatearTextoSeguro(it)}</span></label></li>`;
      })
      .join("");

    const errores = (guiaRemota.mentor.erroresComunes || [])
      .map(function (it) {
        return `<li>${APP.formatearTextoSeguro(it)}</li>`;
      })
      .join("");

    const preguntas = (guiaRemota.mentor.preguntasParaLaRevision || [])
      .map(function (it) {
        return `<li>${APP.formatearTextoSeguro(it)}</li>`;
      })
      .join("");

    const mapaSoluciones = guiaRemota.soluciones || {};
    const soluciones = (modulo.practica || [])
      .map(function (ej, idx) {
        const sol = mapaSoluciones[ej.id];
        if (!sol) {
          return "";
        }
        return `
          <div class="solucion-mentor-item">
            <h4>${idx + 1}. ${APP.escaparHtml(ej.id)} · ${APP.escaparHtml(ej.titulo)}</h4>
            <pre><code>${APP.escaparHtml(sol)}</code></pre>
          </div>
        `;
      })
      .join("");

    return `
      <details class="detalles-desplegable">
        <summary>Guía del mentor y soluciones (${APP.escaparHtml(modulo.id)})</summary>
        <div class="cuerpo-guia-mentor">
          <div class="bloque-mentor">
            <h4>Qué revisar</h4>
            <ul class="lista-checks-mentor">${revisar}</ul>
          </div>
          <div class="bloque-mentor">
            <h4>Errores comunes a vigilar</h4>
            <ul class="lista-reglas">${errores}</ul>
          </div>
          <div class="bloque-mentor">
            <h4>Preguntas para hacerle en la revisión</h4>
            <ul class="lista-reglas">${preguntas}</ul>
          </div>
          <details class="detalles-desplegable detalles-soluciones">
            <summary>Ver soluciones de referencia (${APP.escaparHtml(modulo.id)})</summary>
            <div style="margin-top: 0.85rem;">${soluciones || "<p>Sin soluciones cargadas.</p>"}</div>
          </details>
        </div>
      </details>
    `;
  }

  function construirDetalleEntregaMentor() {
    const estId = entregaActiva.estudianteId;
    const modId = entregaActiva.moduloId;
    const perfil = datosPanel.perfilesPorId[estId] || { id: estId, usuario_github: "estudiante", nombre: "Estudiante" };
    const modulo = RUTA.modulos.find(function (m) {
      return m.id === modId;
    });
    const defProyecto = RUTA_PROYECTOS[modId];
    const entrega = datosPanel.entregasPorEst[estId] && datosPanel.entregasPorEst[estId][modId];

    if (!modulo || !defProyecto) {
      return `<section class="tarjeta"><p>Proyecto no encontrado.</p><button type="button" class="boton boton-sutil" id="boton-volver-bandeja">← Volver a la bandeja</button></section>`;
    }

    const infoEstado = PROYECTOS.obtenerInfoEstadoProyecto(entrega);
    const datosEst = construirProgresoLocalDeEstudiante(estId);
    const modEstado = PROGRESO.obtenerModulo(datosEst, modId);
    const validacionesEst = datosPanel.validacionesPorEst[estId] || [];
    const mapaVal = {};
    validacionesEst.forEach(function (v) {
      if (v.modulo_id === modId) {
        mapaVal[v.competencia_id] = v;
      }
    });

    const enlacesHtml = entrega
      ? [
          { col: "url_repo", texto: "Abrir repositorio ↗" },
          { col: "url_demo", texto: "Abrir demo ↗" },
          { col: "url_pr", texto: "Abrir Pull Request ↗" }
        ]
          .filter(function (i) {
            return APP.esUrlWebValida(entrega[i.col]);
          })
          .map(function (i) {
            return `<a class="boton boton-secundario" href="${APP.escaparHtml(entrega[i.col])}" target="_blank" rel="noopener noreferrer">${i.texto}</a>`;
          })
          .join("")
      : "";

    const filasCompetenciasHtml = (defProyecto.competencias || [])
      .map(function (cDef) {
        const compInfo = obtenerCompetenciaPorId(cDef.id);
        const val = mapaVal[cDef.id] || { nivel: "", validada: false, comentario: "" };
        const esperadoTxt = PROYECTOS.NOMBRES_NIVEL[cDef.nivelEsperado] || cDef.nivelEsperado;
        const descNivelActual =
          val.nivel && compInfo && compInfo.niveles ? compInfo.niveles[val.nivel] || "" : "";

        const opcionesSelect = ['<option value="">— Seleccionar nivel —</option>']
          .concat(
            APP.NIVELES_RUBRICA.map(function (n) {
              return `<option value="${n.clave}" ${val.nivel === n.clave ? "selected" : ""}>${APP.escaparHtml(n.nombre)}</option>`;
            })
          )
          .join("");

        const indicadoresHtml = (modulo.rubrica || [])
          .map(function (crit, idx) {
            if (crit.competencia !== cDef.id) {
              return "";
            }
            const auto = modEstado.rubrica[String(idx)] || "";
            return `<li><strong>${APP.escaparHtml(crit.criterio)}:</strong> autoevaluación del estudiante = <em>${APP.escaparHtml(APP.obtenerNombreNivel(auto))}</em></li>`;
          })
          .filter(Boolean)
          .join("");

        return `
          <div class="fila-rubrica-mentor" data-bloque-comp="${APP.escaparHtml(cDef.id)}">
            <div class="recurso-cabecera" style="margin-bottom: 0.45rem;">
              <strong>${APP.escaparHtml(cDef.id.toUpperCase())} · ${APP.escaparHtml(compInfo ? compInfo.nombre : cDef.id)}</strong>
              <span class="etiqueta etiqueta-primaria">Esperado: ${APP.escaparHtml(esperadoTxt)}</span>
            </div>

            <div class="controles-comp-mentor">
              <div>
                <label class="campo-ayuda" for="comp-nivel-${cDef.id}">Nivel alcanzado</label>
                <select
                  id="comp-nivel-${cDef.id}"
                  class="campo-texto"
                  data-comp-nivel="${APP.escaparHtml(cDef.id)}"
                  data-comp-esperado="${APP.escaparHtml(cDef.nivelEsperado)}"
                >${opcionesSelect}</select>
              </div>
              <label class="check-validada-mentor">
                <input type="checkbox" id="comp-validada-${cDef.id}" data-comp-validada="${APP.escaparHtml(cDef.id)}" ${val.validada ? "checked" : ""}>
                <span>Validada</span>
              </label>
              <div>
                <label class="campo-ayuda" for="comp-comentario-${cDef.id}">Comentario</label>
                <input
                  id="comp-comentario-${cDef.id}"
                  type="text"
                  class="campo-texto"
                  data-comp-comentario="${APP.escaparHtml(cDef.id)}"
                  value="${APP.escaparHtml(val.comentario || "")}"
                  placeholder="Observación breve para el estudiante"
                >
              </div>
              <button type="button" class="boton boton-secundario" data-guardar-comp="${APP.escaparHtml(cDef.id)}">Guardar</button>
            </div>

            <p id="comp-desc-${cDef.id}" class="campo-ayuda" style="margin: 0.4rem 0 0;">
              ${APP.escaparHtml(descNivelActual)}
            </p>
            <div id="estado-comp-${cDef.id}" class="estado-guardado" aria-live="polite"></div>

            ${
              indicadoresHtml
                ? `<div class="proyecto-indicadores" style="margin-top: 0.55rem;">
                     <strong style="font-size: 0.84rem;">Indicadores de la rúbrica:</strong>
                     <ul class="bienvenida-lista" style="font-size: 0.85rem;">${indicadoresHtml}</ul>
                   </div>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    const listoParaAprobar = PROYECTOS.puedeAprobar(validacionesEst, modId);
    const guiaRemota = datosPanel.contenidoMentor[modId];
    const avisoPasoARevisionHtml =
      entregaRecienEnRevision === estId + "::" + modId
        ? `<div class="alerta alerta-info" role="status" style="margin-bottom: 1rem;">
             <span class="alerta-icono" aria-hidden="true">ℹ️</span>
             <div class="alerta-cuerpo">
               <p class="alerta-mensaje">La entrega pasó a En revisión: el estudiante ya lo sabe</p>
             </div>
           </div>`
        : "";

    return `
      <div class="miga-pan">
        <button type="button" class="boton boton-sutil" id="boton-volver-bandeja">← Volver a la bandeja</button>
        <button type="button" class="boton boton-sutil" data-abrir-ficha-estudiante="${APP.escaparHtml(estId)}">Ver ficha del estudiante</button>
      </div>

      ${avisoPasoARevisionHtml}

      <section class="tarjeta" style="margin-bottom: 1.25rem;">
        <div class="recurso-cabecera" style="margin-bottom: 0.6rem;">
          <div class="fila-persona-mentor">
            ${construirAvatar(perfil, false)}
            <div>
              <h2 style="margin: 0;">@${APP.escaparHtml(obtenerHandlePerfil(perfil))} · ${APP.escaparHtml(modulo.construye.titulo)}</h2>
              <span class="campo-ayuda">
                ${APP.escaparHtml(modId)} (Semana ${APP.escaparHtml(modulo.semana)})
                ${entrega ? " · Versión " + (entrega.version || 1) + " · Enviada " + APP.escaparHtml(formatearFechaCorta(entrega.enviada_en || entrega.actualizado_en)) : " · Sin entrega aún"}
              </span>
            </div>
          </div>
          <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
        </div>

        ${enlacesHtml ? `<div class="grupo-acciones" style="margin-bottom: 0.85rem;">${enlacesHtml}</div>` : ""}
        ${
          entrega && entrega.mensaje
            ? `<div class="respuesta-mentor-caja"><strong>Mensaje del estudiante:</strong><p>${APP.formatearTextoSeguro(entrega.mensaje)}</p></div>`
            : ""
        }
      </section>

      <div class="mentor-detalle-grid">
        <div class="mentor-detalle-izq">
          <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-eval-comp">
            <h3 id="titulo-eval-comp">Evaluación por competencias</h3>
            <p class="campo-ayuda" style="margin-bottom: 0.9rem;">
              El estudiante solo verá estas validaciones cuando pidas cambios o apruebes el proyecto.
            </p>
            <div class="lista-rubrica-mentor">${filasCompetenciasHtml}</div>

            <div class="caja-decision-mentor">
              <div class="campo-grupo">
                <label class="campo-etiqueta" for="mentor-comentario-final">Comentario general (opcional)</label>
                <textarea id="mentor-comentario-final" class="campo-area" rows="2" placeholder="Resumen o indicaciones si pides cambios…">${APP.escaparHtml((entrega && entrega.comentario_mentor) || "")}</textarea>
              </div>
              <div class="grupo-acciones">
                <button type="button" class="boton boton-secundario" id="boton-pedir-cambios" ${entrega ? "" : "disabled"}>
                  🔧 Pedir cambios
                </button>
                <button type="button" class="boton boton-primario" id="boton-aprobar-proyecto" ${entrega && listoParaAprobar ? "" : "disabled"}>
                  ✅ Aprobar proyecto
                </button>
              </div>
              ${
                !listoParaAprobar
                  ? `<p class="campo-ayuda" style="margin-top: 0.45rem;">Asigna nivel a todas las competencias del proyecto para habilitar "✅ Aprobar proyecto".</p>`
                  : ""
              }
              <div id="estado-decision-mentor" class="estado-guardado" aria-live="polite"></div>
            </div>
          </section>

          <div id="contenedor-chat-mentor"></div>
        </div>

        <aside class="mentor-detalle-der">
          <div class="tarjeta">
            ${construirBloqueGuiaDesdeSupabase(modulo, guiaRemota)}
          </div>
        </aside>
      </div>
    `;
  }

  // ===========================================================================
  // Render 3: Pendientes de aprobar + Lista de estudiantes ordenada por atención
  // ===========================================================================

  function construirSeccionPendientes() {
    const pendientes = datosPanel.perfiles.filter(function (p) {
      return p.rol === "pendiente" && !ocultosPendientes[p.id];
    });

    if (pendientes.length === 0) {
      return `
        <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-pendientes-aprobar">
          <h2 id="titulo-pendientes-aprobar">Pendientes de aprobar</h2>
          <p style="margin-bottom: 0; color: var(--color-texto-secundario);">No hay cuentas pendientes por aprobar.</p>
        </section>
      `;
    }

    const itemsHtml = pendientes
      .map(function (p) {
        const nombreMostrar = (p.nombre && p.nombre.trim()) || obtenerHandlePerfil(p);
        const haceRegistro = PROYECTOS.formatearHaceCuanto(p.creado_en);
        const textoRegistro = haceRegistro ? "Se registró " + haceRegistro : "Registro reciente";
        return `
          <li class="item-pendiente-aprobar">
            <div class="pendiente-info">
              ${construirAvatar(p, true)}
              <div class="pendiente-datos">
                <strong class="pendiente-nombre">${APP.escaparHtml(nombreMostrar)}</strong>
                <div class="pendiente-meta">
                  ${construirEnlaceGithub(p)}
                  <span aria-hidden="true">·</span>
                  <span>${APP.escaparHtml(textoRegistro)}</span>
                </div>
              </div>
            </div>
            <div class="pendiente-acciones">
              <button type="button" class="boton boton-primario" data-aprobar-usuario="${APP.escaparHtml(p.id)}">Aprobar como estudiante</button>
              <button type="button" class="boton boton-sutil" data-ocultar-usuario="${APP.escaparHtml(p.id)}">Ocultar</button>
            </div>
          </li>
        `;
      })
      .join("");

    return `
      <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-pendientes-aprobar">
        <h2 id="titulo-pendientes-aprobar">Pendientes de aprobar (${pendientes.length})</h2>
        <ul class="lista-pendientes-aprobar">${itemsHtml}</ul>
        <div id="estado-aprobacion-mentor" class="estado-guardado" aria-live="polite"></div>
      </section>
    `;
  }

  function construirVistaEstudiantes(miUid) {
    const estudiantes = datosPanel.perfiles.filter(function (p) {
      return p.rol === "estudiante";
    });

    const resumenes = estudiantes
      .map(function (est) {
        const datosEst = construirProgresoLocalDeEstudiante(est.id);
        const avanceGlobal = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datosEst);
        const modActual = MENTOR_DATOS.moduloActual(RUTA.modulos, datosEst, PROGRESO);
        const entregasEstMap = datosPanel.entregasPorEst[est.id] || {};
        const entregasEstLista = Object.keys(entregasEstMap).map(function (k) {
          return entregasEstMap[k];
        });
        const porRevisar = entregasEstLista.filter(function (e) {
          return e.estado === "enviada";
        }).length;
        const noLeidos = contarNoLeidosDeEstudiante(est.id, miUid);
        const balance = PROYECTOS.balanceCompetencias(
          datosPanel.validacionesPorEst[est.id] || [],
          RUTA_PROYECTOS,
          RUTA.competencias
        );
        const compValidadas = balance.filter(function (b) {
          return b.nivelMasAltoValidado !== null;
        }).length;
        const actividad = MENTOR_DATOS.ultimaActividad(
          datosPanel.casillasPorEst[est.id] || [],
          [],
          entregasEstLista,
          datosPanel.mensajesPorEst[est.id] || []
        );

        return {
          est: est,
          avanceGlobal: avanceGlobal,
          modActual: modActual,
          porRevisar: porRevisar,
          noLeidos: noLeidos,
          compValidadas: compValidadas,
          actividad: actividad,
          ultimaMs: actividad.ms
        };
      })
      .sort(MENTOR_DATOS.necesitaAtencion);

    const listaHtml =
      resumenes.length === 0
        ? `<p style="margin-bottom: 0; color: var(--color-texto-secundario);">Todavía no hay estudiantes aprobados.</p>`
        : `
          <ul class="lista-estudiantes-tarjetas">
            ${resumenes
              .map(function (item) {
                const est = item.est;
                const nombreMostrar = (est.nombre && est.nombre.trim()) || obtenerHandlePerfil(est);
                const alias = obtenerHandlePerfil(est);
                const textoActividad = item.actividad.iso
                  ? PROYECTOS.formatearHaceCuanto(item.actividad.iso)
                  : "Sin actividad";
                const urlFicha = "mentor.html?estudiante=" + encodeURIComponent(est.id);

                return `
                  <li class="tarjeta-estudiante-resumen">
                    <div class="estudiante-resumen-cabecera">
                      <div class="pendiente-info">
                        ${construirAvatar(est, true)}
                        <div class="pendiente-datos">
                          <strong class="pendiente-nombre">${APP.escaparHtml(nombreMostrar)}</strong>
                          <span class="campo-ayuda">@${APP.escaparHtml(alias)}</span>
                        </div>
                      </div>
                      <a
                        class="boton boton-primario"
                        href="${urlFicha}"
                        data-abrir-ficha-estudiante="${APP.escaparHtml(est.id)}"
                      >
                        Abrir ficha →
                      </a>
                    </div>

                    <div class="estudiante-resumen-progreso">
                      <div class="recurso-cabecera" style="margin-bottom: 0.3rem;">
                        <span class="campo-ayuda">
                          Módulo actual: <strong>${APP.escaparHtml(item.modActual ? item.modActual.id + " · " + item.modActual.titulo : "Completado")}</strong>
                        </span>
                        <strong>${item.avanceGlobal.porcentaje}%</strong>
                      </div>
                      <div class="barra-progreso" role="progressbar" aria-valuenow="${item.avanceGlobal.porcentaje}" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso global de ${APP.escaparHtml(nombreMostrar)}">
                        <div class="barra-progreso-relleno" style="width: ${item.avanceGlobal.porcentaje}%;"></div>
                      </div>
                    </div>

                    <div class="lista-chips-competencias" aria-label="Resumen de actividad">
                      <span class="etiqueta ${item.porRevisar > 0 ? "etiqueta-acento" : "etiqueta-neutra"}">📥 ${item.porRevisar} por revisar</span>
                      <span class="etiqueta ${item.noLeidos > 0 ? "etiqueta-acento" : "etiqueta-neutra"}">💬 ${item.noLeidos} ${item.noLeidos === 1 ? "mensaje nuevo" : "mensajes nuevos"}</span>
                      <span class="etiqueta etiqueta-primaria">🏁 ${item.compValidadas}/${RUTA.competencias.length} competencias validadas</span>
                      <span class="etiqueta ${item.actividad.inactivoMasDe3Dias ? "alerta-inactividad" : "etiqueta-neutra"}">
                        ${item.actividad.inactivoMasDe3Dias ? "⚠️ " : ""}Última actividad: ${APP.escaparHtml(textoActividad)}
                      </span>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>
        `;

    return `
      ${construirSeccionPendientes()}
      <section class="tarjeta" aria-labelledby="titulo-lista-estudiantes">
        <div class="recurso-cabecera" style="margin-bottom: 0.85rem;">
          <h2 id="titulo-lista-estudiantes" style="margin-bottom: 0;">Estudiantes (${resumenes.length})</h2>
          <button type="button" class="boton boton-sutil" id="boton-recargar-panel-mentor">↻ Actualizar</button>
        </div>
        ${listaHtml}
      </section>
    `;
  }

  // ===========================================================================
  // Render 4: Ficha del estudiante (mentor.html?estudiante=<uuid>) · 5 pestañas
  // ===========================================================================

  function construirFichaEstudiante() {
    const est = datosPanel.perfilesPorId[fichaEstudianteId];
    if (!est) {
      return `
        <div class="miga-pan">
          <button type="button" class="boton boton-sutil" id="boton-volver-estudiantes">← Volver a Estudiantes</button>
        </div>
        <section class="tarjeta">
          <h2>Estudiante no encontrado</h2>
          <p>No encontramos el perfil solicitado en tu lista de estudiantes.</p>
        </section>
      `;
    }

    const nombreMostrar = (est.nombre && est.nombre.trim()) || obtenerHandlePerfil(est);
    const datosEst = construirProgresoLocalDeEstudiante(est.id);
    const avanceGlobal = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datosEst);
    const modActual = MENTOR_DATOS.moduloActual(RUTA.modulos, datosEst, PROGRESO);
    const entregasEstMap = datosPanel.entregasPorEst[est.id] || {};
    const entregasEstLista = Object.keys(entregasEstMap).map(function (k) {
      return entregasEstMap[k];
    });
    const proyectosAprobados = entregasEstLista.filter(function (e) {
      return e.estado === "aprobada";
    }).length;
    const validacionesEst = datosPanel.validacionesPorEst[est.id] || [];
    const balance = PROYECTOS.balanceCompetencias(validacionesEst, RUTA_PROYECTOS, RUTA.competencias);
    const compValidadas = balance.filter(function (b) {
      return b.nivelMasAltoValidado !== null;
    }).length;

    const mensajesParaActividad =
      datosPanel.mensajesCompletosPorEst[est.id] || datosPanel.mensajesPorEst[est.id] || [];
    const actividad = MENTOR_DATOS.ultimaActividad(
      datosPanel.casillasPorEst[est.id] || [],
      datosPanel.respuestasPorEst[est.id] || [],
      entregasEstLista,
      mensajesParaActividad
    );
    const textoUltimaAct = actividad.iso ? PROYECTOS.formatearHaceCuanto(actividad.iso) : "Sin actividad aún";

    const pestanas = [
      { id: "resumen", texto: "Resumen" },
      { id: "proyectos", texto: "Proyectos" },
      { id: "competencias", texto: "Competencias" },
      { id: "actividad", texto: "Actividad" },
      { id: "bitacora", texto: "Bitácora y notas" }
    ];

    const barraPestanasHtml = pestanas
      .map(function (p) {
        const activa = pestanaFicha === p.id;
        return `
          <button
            type="button"
            role="tab"
            class="pestana-modulo-mentor${activa ? " pestana-modulo-activa" : ""}"
            data-ficha-tab="${p.id}"
            aria-selected="${activa ? "true" : "false"}"
          >
            ${p.texto}
          </button>
        `;
      })
      .join("");

    let cuerpoTabHtml = "";

    if (pestanaFicha === "resumen") {
      const proximo = MENTOR_DATOS.proximoPasoEstudiante(
        RUTA.modulos,
        window.RUTA_CLASES || {},
        datosEst,
        entregasEstMap,
        PROGRESO
      );

      const barrasModulosHtml = RUTA.modulos
        .map(function (m) {
          const av = PROGRESO.calcularAvanceModulo(m, datosEst);
          return `
            <li class="barra-competencia-item">
              <div class="barra-competencia-cabecera">
                <span><strong>${APP.escaparHtml(m.id)}</strong> · ${APP.escaparHtml(m.titulo)}</span>
                <span class="campo-ayuda">${av.casillasMarcadas}/${av.casillasTotales} (${av.porcentaje}%)</span>
              </div>
              <div class="barra-competencia-pista" role="progressbar" aria-valuenow="${av.porcentaje}" aria-valuemin="0" aria-valuemax="100" aria-label="Avance en ${APP.escaparHtml(m.id)}">
                <div class="barra-competencia-relleno" style="width: ${av.porcentaje}%;"></div>
              </div>
            </li>
          `;
        })
        .join("");

      cuerpoTabHtml = `
        <div class="ficha-metricas-grid">
          <div class="ficha-metrica-card">
            <span class="campo-ayuda">Avance de la ruta</span>
            <strong class="ficha-metrica-valor">${avanceGlobal.porcentaje}%</strong>
          </div>
          <div class="ficha-metrica-card">
            <span class="campo-ayuda">Módulo actual</span>
            <strong class="ficha-metrica-valor">${APP.escaparHtml(modActual ? modActual.id : "—")}</strong>
            <span class="campo-ayuda">${APP.escaparHtml(modActual ? modActual.titulo : "Completado")}</span>
          </div>
          <div class="ficha-metrica-card">
            <span class="campo-ayuda">Proyectos aprobados</span>
            <strong class="ficha-metrica-valor">${proyectosAprobados}/${RUTA.modulos.length}</strong>
          </div>
          <div class="ficha-metrica-card">
            <span class="campo-ayuda">Competencias validadas</span>
            <strong class="ficha-metrica-valor">${compValidadas}/${RUTA.competencias.length}</strong>
          </div>
        </div>

        <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-proximo-paso">
          <h3 id="titulo-proximo-paso">Próximo paso</h3>
          <p style="margin-bottom: 0.25rem;"><strong>${APP.escaparHtml(proximo.titulo)}</strong></p>
          <p class="campo-ayuda" style="margin-bottom: 0;">${APP.escaparHtml(proximo.detalle)}</p>
        </section>

        <section class="tarjeta" aria-labelledby="titulo-avance-modulos-ficha">
          <h3 id="titulo-avance-modulos-ficha">Avance por módulo</h3>
          <ul class="lista-barras-competencias">${barrasModulosHtml}</ul>
        </section>
      `;
    } else if (pestanaFicha === "proyectos") {
      const filasProysHtml = RUTA.modulos
        .map(function (m) {
          const ent = entregasEstMap[m.id] || null;
          const info = PROYECTOS.obtenerInfoEstadoProyecto(ent);
          const detalleEnt = ent
            ? "v" + (ent.version || 1) + " · " + formatearFechaCorta(ent.enviada_en || ent.actualizado_en)
            : "Sin entregar";
          return `
            <li class="item-proyecto-est-mentor">
              <div>
                <strong>${APP.escaparHtml(m.id)}</strong> · ${APP.escaparHtml(m.construye.titulo)}
                <span class="campo-ayuda" style="display: block;">${APP.escaparHtml(detalleEnt)}</span>
              </div>
              <div class="grupo-acciones">
                <span class="etiqueta ${info.clase}">${APP.escaparHtml(info.texto)}</span>
                <button type="button" class="boton boton-primario" data-abrir-entrega-est="${APP.escaparHtml(est.id)}" data-abrir-entrega-mod="${APP.escaparHtml(m.id)}">Revisar →</button>
              </div>
            </li>
          `;
        })
        .join("");

      cuerpoTabHtml = `
        <section class="tarjeta" aria-labelledby="titulo-ficha-proyectos">
          <h3 id="titulo-ficha-proyectos">Proyectos (${RUTA.modulos.length})</h3>
          <ul class="lista-proyectos-est-mentor">${filasProysHtml}</ul>
        </section>
      `;
    } else if (pestanaFicha === "competencias") {
      const mapaVal = {};
      validacionesEst.forEach(function (v) {
        if (v && v.modulo_id && v.competencia_id) {
          mapaVal[v.competencia_id + "::" + v.modulo_id] = v;
        }
      });

      const encabezadosMod = RUTA.modulos
        .map(function (m) {
          return `<th scope="col">${APP.escaparHtml(m.id)}</th>`;
        })
        .join("");

      const filasMatriz = balance
        .map(function (b) {
          const celdas = RUTA.modulos
            .map(function (m) {
              const defP = RUTA_PROYECTOS[m.id];
              const aplica =
                defP &&
                (defP.competencias || []).some(function (c) {
                  return c.id === b.id;
                });
              if (!aplica) {
                return `<td class="celda-matriz-na" aria-label="No evaluada en ${APP.escaparHtml(m.id)}">·</td>`;
              }
              const val = mapaVal[b.id + "::" + m.id];
              if (!val || !val.nivel) {
                return `<td class="celda-matriz-pend">—</td>`;
              }
              const nombreN = PROYECTOS.NOMBRES_NIVEL[val.nivel] || val.nivel;
              return `<td class="${val.validada ? "celda-matriz-ok" : "celda-matriz-eval"}">${APP.escaparHtml(nombreN)}${val.validada ? " ✅" : ""}</td>`;
            })
            .join("");

          return `
            <tr>
              <th scope="row"><strong>${APP.escaparHtml(b.id.toUpperCase())}</strong> · ${APP.escaparHtml(b.nombre)}</th>
              <td><span class="etiqueta ${b.nivelMasAltoValidado ? "etiqueta-primaria" : "etiqueta-neutra"}">${APP.escaparHtml(b.nivelNombre)}</span></td>
              ${celdas}
            </tr>
          `;
        })
        .join("");

      cuerpoTabHtml = `
        <section class="tarjeta" aria-labelledby="titulo-ficha-comp">
          <h3 id="titulo-ficha-comp">Matriz de competencias × proyectos</h3>
          <p class="campo-ayuda" style="margin-bottom: 0.9rem;">
            Nivel más alto validado por competencia y detalle por cada proyecto de la ruta.
          </p>
          <div class="tabla-responsive">
            <table class="tabla-descargas matriz-competencias">
              <caption class="solo-lectores">Matriz de competencias evaluadas por proyecto</caption>
              <thead>
                <tr>
                  <th scope="col">Competencia</th>
                  <th scope="col">Nivel más alto</th>
                  ${encabezadosMod}
                </tr>
              </thead>
              <tbody>${filasMatriz}</tbody>
            </table>
          </div>
        </section>
      `;
    } else if (pestanaFicha === "actividad") {
      const linea = MENTOR_DATOS.construirLineaDeTiempo({
        casillas: datosPanel.casillasPorEst[est.id] || [],
        entregas: entregasEstLista,
        mensajes: mensajesParaActividad,
        validaciones: validacionesEst,
        limite: 30,
        rutaClases: window.RUTA_CLASES || {}
      });

      const itemsLineaHtml =
        linea.length === 0
          ? `<p style="margin-bottom: 0; color: var(--color-texto-secundario);">Todavía no hay actividad registrada.</p>`
          : `
            <ul class="lista-actividad-timeline">
              ${linea
                .map(function (ev) {
                  return `
                    <li class="item-actividad-timeline">
                      <span class="actividad-icono" aria-hidden="true">${APP.escaparHtml(ev.icono)}</span>
                      <div class="actividad-cuerpo">
                        <strong>${APP.escaparHtml(ev.titulo)}</strong>
                        ${ev.detalle ? `<p class="actividad-detalle">${APP.escaparHtml(ev.detalle)}</p>` : ""}
                      </div>
                      <span class="campo-ayuda actividad-fecha">${APP.escaparHtml(formatearFechaCorta(ev.fecha))}</span>
                    </li>
                  `;
                })
                .join("")}
            </ul>
          `;

      cuerpoTabHtml = `
        <section class="tarjeta" aria-labelledby="titulo-ficha-actividad">
          <h3 id="titulo-ficha-actividad">Actividad reciente (últimas 30 acciones)</h3>
          ${itemsLineaHtml}
        </section>
      `;
    } else if (pestanaFicha === "bitacora") {
      const modulo =
        RUTA.modulos.find(function (m) {
          return m.id === moduloBitacoraId;
        }) || RUTA.modulos[0];
      const modEstado = PROGRESO.obtenerModulo(datosEst, modulo.id);
      const avanceMod = PROGRESO.calcularAvanceModulo(modulo, datosEst);

      const pestanasModHtml = RUTA.modulos
        .map(function (m) {
          const act = m.id === modulo.id;
          return `
            <button type="button" role="tab" class="pestana-modulo-mentor${act ? " pestana-modulo-activa" : ""}" data-pestana-modulo="${APP.escaparHtml(m.id)}" aria-selected="${act ? "true" : "false"}">
              ${APP.escaparHtml(m.id)} · S${APP.escaparHtml(m.semana)}
            </button>
          `;
        })
        .join("");

      const fechasCasillasEst = {};
      (datosPanel.casillasPorEst[est.id] || []).forEach(function (fila) {
        if (fila && fila.clave && fila.actualizado_en) {
          fechasCasillasEst[fila.clave] = fila.actualizado_en;
        }
      });

      const clasesMod =
        window.CLASES && window.RUTA_CLASES
          ? window.CLASES.obtenerClasesModulo(modulo.id, window.RUTA_CLASES)
          : [];

      const clasesItems = clasesMod
        .map(function (c) {
          const ok = Boolean(modEstado.clasesVistas && modEstado.clasesVistas[c.id]);
          const f = fechasCasillasEst["clase:" + c.id];
          const fechaHtml = ok && f ? `<span class="clase-mentor-fecha">(${APP.escaparHtml(formatearFechaCorta(f))})</span>` : "";
          return `<li class="${ok ? "casilla-mentor-ok" : "casilla-mentor-pendiente"}">${ok ? "✓" : "✗"} <strong>${APP.escaparHtml(c.id)}</strong> · ${APP.escaparHtml(c.titulo)}${fechaHtml}</li>`;
        })
        .join("");

      const notasClasesHtml = clasesMod
        .filter(function (c) {
          return Boolean(modEstado.notasClases && (modEstado.notasClases[c.id] || "").trim());
        })
        .map(function (c) {
          return `<div class="respuesta-mentor-caja"><strong>Nota en ${APP.escaparHtml(c.id)} · ${APP.escaparHtml(c.titulo)}:</strong><p>${APP.formatearTextoSeguro(modEstado.notasClases[c.id])}</p></div>`;
        })
        .join("");

      const reflexionesHtml = (modulo.reflexiona || [])
        .map(function (preg, idx) {
          const resp = (modEstado.reflexiona[String(idx)] || "").trim();
          return `<div class="respuesta-mentor-caja"><strong>${idx + 1}. ${APP.formatearTextoSeguro(preg)}</strong><p>${resp ? APP.formatearTextoSeguro(resp) : "<em>Sin respuesta aún.</em>"}</p></div>`;
        })
        .join("");

      cuerpoTabHtml = `
        <section class="tarjeta" aria-labelledby="titulo-ficha-bitacora">
          <div class="recurso-cabecera" style="margin-bottom: 0.7rem;">
            <h3 id="titulo-ficha-bitacora" style="margin-bottom: 0;">Bitácora, notas y clases por módulo</h3>
            <span class="etiqueta etiqueta-primaria">${APP.escaparHtml(modulo.id)}: ${avanceMod.casillasMarcadas}/${avanceMod.casillasTotales} (${avanceMod.porcentaje}%)</span>
          </div>
          <div class="barra-pestanas-mentor" role="tablist" style="margin-bottom: 1rem;">${pestanasModHtml}</div>
          <div class="cuadricula-mentor">
            <div>
              <h4>Notas de clases</h4>
              ${notasClasesHtml || '<p class="campo-ayuda">Sin notas en las clases de este módulo.</p>'}
              <h4 style="margin-top: 1rem;">Reflexiones de bitácora</h4>
              ${reflexionesHtml}
            </div>
            <div>
              <h4>Clases del módulo</h4>
              <ul class="lista-casillas-mentor lista-clases-mentor">${clasesItems}</ul>
            </div>
          </div>
        </section>
      `;
    }

    // Si tiene alguna entrega en "cambios" desde hace más de 5 días sin nueva versión → aviso
    const CINCO_DIAS_MS = 5 * 24 * 60 * 60 * 1000;
    const cambiosAntiguos = entregasEstLista.filter(function (e) {
      if (!e || e.estado !== "cambios") return false;
      const ms = Date.parse(e.actualizado_en || e.enviada_en || "");
      return !Number.isNaN(ms) && Date.now() - ms > CINCO_DIAS_MS;
    });
    const avisoCambiosAntiguosHtml = cambiosAntiguos
      .map(function (e) {
        return `
          <div class="alerta alerta-aviso" role="status" style="margin-bottom: 1rem;">
            <span class="alerta-icono" aria-hidden="true">⚠️</span>
            <div class="alerta-cuerpo">
              <p class="alerta-titulo">Entrega en cambios hace más de 5 días (${APP.escaparHtml(e.modulo_id)})</p>
              <p class="alerta-mensaje">Este estudiante tiene cambios pedidos desde ${APP.escaparHtml(PROYECTOS.formatearHaceCuanto(e.actualizado_en || e.enviada_en))} sin enviar nueva versión.</p>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="miga-pan">
        <button type="button" class="boton boton-sutil" id="boton-volver-estudiantes">← Volver a Estudiantes</button>
      </div>

      ${avisoCambiosAntiguosHtml}

      <section class="tarjeta ficha-estudiante-cabecera" aria-labelledby="titulo-ficha-estudiante">
        <div class="ficha-cabecera-fila">
          <div class="pendiente-info">
            ${construirAvatar(est, true)}
            <div class="pendiente-datos">
              <h2 id="titulo-ficha-estudiante" style="margin: 0;">${APP.escaparHtml(nombreMostrar)}</h2>
              <div class="pendiente-meta">
                ${construirEnlaceGithub(est)}
                <span aria-hidden="true">·</span>
                <span>Alta: ${APP.escaparHtml(formatearFechaDia(est.creado_en))}</span>
                <span aria-hidden="true">·</span>
                <span class="${actividad.inactivoMasDe3Dias ? "texto-alerta-inactividad" : ""}">
                  ${actividad.inactivoMasDe3Dias ? "⚠️ " : ""}Última actividad: ${APP.escaparHtml(textoUltimaAct)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            class="boton boton-primario boton-sm"
            id="boton-ficha-mensaje-directo"
            data-mensaje-directo-est="${APP.escaparHtml(est.id)}"
          >
            <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#mensaje"></use></svg>
            <span>Enviar mensaje directo</span>
          </button>
        </div>

        <div class="barra-pestanas-mentor" role="tablist" aria-label="Secciones de la ficha del estudiante" style="margin-top: 1rem;">
          ${barraPestanasHtml}
        </div>
      </section>

      ${cuerpoTabHtml}
    `;
  }

  // ===========================================================================
  // Render 5: Bandeja unificada de conversaciones del mentor (Directos + Proyectos)
  // ===========================================================================

  function contarNoLeidosTotalesMentor(miUid) {
    if (bandejaMensajesCargada && CHAT && typeof CHAT.agruparConversaciones === "function") {
      return CHAT.agruparConversaciones(mensajesBandeja, lecturasBandejaLista, miUid).reduce(function (acc, c) {
        return acc + (c.noLeidos || 0);
      }, 0);
    }
    let total = 0;
    Object.keys(datosPanel.mensajesPorHilo || {}).forEach(function (clave) {
      const lista = datosPanel.mensajesPorHilo[clave] || [];
      const leido = datosPanel.lecturasMentor[clave] || null;
      total += PROYECTOS.contarNoLeidos(lista, leido, miUid);
    });
    return total;
  }

  function recortarPreview(texto, max) {
    const limpio = String(texto || "").replace(/\s+/g, " ").trim();
    if (!limpio) return "Sin mensajes todavía";
    return limpio.length > max ? limpio.slice(0, max - 1) + "…" : limpio;
  }

  function construirVistaMensajesMentor(miUid) {
    const estudiantesAprobados = (datosPanel.perfiles || []).filter(function (p) {
      return p && p.rol === "estudiante";
    });

    const todasConv =
      CHAT && typeof CHAT.agruparConversaciones === "function"
        ? CHAT.agruparConversaciones(mensajesBandeja, lecturasBandejaLista, miUid)
        : [];

    // Si el mentor abrió un hilo nuevo vacío ("Nuevo mensaje" o desde ficha), lo mostramos arriba.
    const listaBase = todasConv.slice();
    if (
      conversacionActivaMentor &&
      !listaBase.some(function (c) {
        return (
          c.estudianteId === conversacionActivaMentor.estudianteId &&
          c.hilo === conversacionActivaMentor.hilo
        );
      })
    ) {
      listaBase.unshift({
        clave: conversacionActivaMentor.estudianteId + "::" + conversacionActivaMentor.hilo,
        estudianteId: conversacionActivaMentor.estudianteId,
        hilo: conversacionActivaMentor.hilo,
        esDirecto: conversacionActivaMentor.hilo === "directo",
        ultimoMensaje: "",
        ultimaFecha: null,
        noLeidos: 0,
        totalMensajes: 0
      });
    }

    const consultaBusq = busquedaMensajes.trim().toLowerCase();
    const filtradas = listaBase.filter(function (c) {
      if (filtroMensajes === "directos" && !c.esDirecto) return false;
      if (filtroMensajes === "proyectos" && c.esDirecto) return false;
      if (filtroMensajes === "sin_leer" && !(c.noLeidos > 0)) return false;
      if (consultaBusq) {
        const p = datosPanel.perfilesPorId[c.estudianteId] || {};
        const textoBusq = ((p.nombre || "") + " " + obtenerHandlePerfil(p)).toLowerCase();
        if (textoBusq.indexOf(consultaBusq) === -1) return false;
      }
      return true;
    });

    const filtrosHtml = [
      { id: "todas", texto: "Todas" },
      { id: "directos", texto: "Directos" },
      { id: "proyectos", texto: "Proyectos" },
      { id: "sin_leer", texto: "Sin leer" }
    ]
      .map(function (f) {
        const act = filtroMensajes === f.id;
        return `<button type="button" class="filtro-chip${act ? " filtro-chip-activo" : ""}" data-filtro-msg="${f.id}" aria-pressed="${act ? "true" : "false"}">${f.texto}</button>`;
      })
      .join("");

    const selectorNuevoHtml = selectorNuevoMensajeAbierto
      ? `
        <div class="nuevo-mensaje-popover">
          <label class="campo-ayuda" for="select-estudiante-nuevo-msg">Elige un estudiante aprobado:</label>
          <div class="nuevo-mensaje-fila">
            <select id="select-estudiante-nuevo-msg" class="campo-texto">
              <option value="">Selecciona…</option>
              ${estudiantesAprobados
                .map(function (e) {
                  const nom = (e.nombre && e.nombre.trim()) || obtenerHandlePerfil(e);
                  return `<option value="${APP.escaparHtml(e.id)}">${APP.escaparHtml(nom)} (@${APP.escaparHtml(obtenerHandlePerfil(e))})</option>`;
                })
                .join("")}
            </select>
            <button type="button" class="boton boton-primario boton-sm" id="btn-confirmar-nuevo-msg">Abrir</button>
          </div>
        </div>
      `
      : "";

    const itemsHtml =
      filtradas.length === 0
        ? `
          <div class="estado-vacio" style="padding: var(--esp-6) var(--esp-4);">
            <span class="estado-vacio-icono" aria-hidden="true">
              <svg class="icono" width="20" height="20" aria-hidden="true"><use href="img/iconos.svg#mensaje"></use></svg>
            </span>
            <h3>Sin conversaciones</h3>
            <p>No hay conversaciones que coincidan con este filtro.</p>
          </div>
        `
        : `<ul class="conv-lista">
            ${filtradas
              .map(function (c) {
                const est = datosPanel.perfilesPorId[c.estudianteId] || {};
                const nombre = (est.nombre && est.nombre.trim()) || obtenerHandlePerfil(est);
                const activa =
                  conversacionActivaMentor &&
                  conversacionActivaMentor.estudianteId === c.estudianteId &&
                  conversacionActivaMentor.hilo === c.hilo;
                const etiquetaTipo = c.esDirecto ? "Directo" : "Proyecto " + c.hilo;
                const claseEtiqueta = c.esDirecto ? "etiqueta-primaria" : "etiqueta-neutra";
                const hace = c.ultimaFecha ? PROYECTOS.formatearHaceCuanto(c.ultimaFecha) : "";
                const insHtml =
                  c.noLeidos > 0
                    ? `<span class="nav-insignia" aria-label="${c.noLeidos} sin leer">${c.noLeidos > 9 ? "9+" : c.noLeidos}</span>`
                    : "";

                return `
                  <li>
                    <button
                      type="button"
                      class="conv-item${activa ? " conv-item-activa" : ""}"
                      data-mentor-conv-est="${APP.escaparHtml(c.estudianteId)}"
                      data-mentor-conv-hilo="${APP.escaparHtml(c.hilo)}"
                      aria-current="${activa ? "true" : "false"}"
                    >
                      <span class="conv-item-avatar">${construirAvatar(est, false)}</span>
                      <span class="conv-item-cuerpo">
                        <span class="conv-item-fila-sup">
                          <strong class="conv-item-titulo">${APP.escaparHtml(nombre)}</strong>
                          <span class="conv-item-hora">${APP.escaparHtml(hace)}</span>
                        </span>
                        <span class="conv-item-fila-media">
                          <span class="etiqueta ${claseEtiqueta} conv-etiqueta-hilo">${APP.escaparHtml(etiquetaTipo)}</span>
                        </span>
                        <span class="conv-item-fila-inf">
                          <span class="conv-item-preview">${APP.escaparHtml(recortarPreview(c.ultimoMensaje, 58))}</span>
                          ${insHtml}
                        </span>
                      </span>
                    </button>
                  </li>
                `;
              })
              .join("")}
          </ul>`;

    const botonCargarMasHtml = hayMasMensajesBandeja
      ? `<div class="conv-cargar-mas">
          <button type="button" class="boton boton-secundario boton-sm" id="btn-cargar-conv-anteriores"${cargandoMasMensajes ? " disabled" : ""}>
            ${cargandoMasMensajes ? "Cargando…" : "Cargar conversaciones anteriores"}
          </button>
        </div>`
      : "";

    let zonaDerechaHtml = `
      <div class="estado-vacio" style="min-height: 320px;">
        <span class="estado-vacio-icono" aria-hidden="true">
          <svg class="icono" width="24" height="24" aria-hidden="true"><use href="img/iconos.svg#mensaje"></use></svg>
        </span>
        <h3>Selecciona una conversación</h3>
        <p>Elige un hilo de la lista o inicia un mensaje directo con cualquier estudiante aprobado.</p>
      </div>
    `;

    let panelContextoHtml = "";

    if (conversacionActivaMentor) {
      const estAct = datosPanel.perfilesPorId[conversacionActivaMentor.estudianteId] || {};
      const nombreAct = (estAct.nombre && estAct.nombre.trim()) || obtenerHandlePerfil(estAct);
      const esDir = conversacionActivaMentor.hilo === "directo";
      const subHilo = esDir ? "Mensaje directo" : "Proyecto " + conversacionActivaMentor.hilo;

      zonaDerechaHtml = `
        <div class="mensajes-cabecera-hilo">
          <button type="button" class="boton-fantasma solo-movil-chat" id="btn-volver-bandeja-msg">
            <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#flecha-izquierda"></use></svg>
            <span>Volver</span>
          </button>
          <div class="mensajes-cabecera-identidad">
            ${construirAvatar(estAct, false)}
            <div>
              <h2 class="mensajes-hilo-titulo">${APP.escaparHtml(nombreAct)}</h2>
              <p class="mensajes-expectativa">${APP.escaparHtml(subHilo)}</p>
            </div>
          </div>
          ${
            !esDir
              ? `<button type="button" class="boton boton-secundario boton-sm" data-abrir-entrega-est="${APP.escaparHtml(conversacionActivaMentor.estudianteId)}" data-abrir-entrega-mod="${APP.escaparHtml(conversacionActivaMentor.hilo)}">Revisar entrega</button>`
              : ""
          }
        </div>
        <div id="mentor-bandeja-chat-contenedor"></div>
      `;

      // Panel lateral de contexto del estudiante (escritorio)
      const datosEstCtx = construirProgresoLocalDeEstudiante(conversacionActivaMentor.estudianteId);
      const avanceCtx = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datosEstCtx);
      const modCtx = MENTOR_DATOS.moduloActual(RUTA.modulos, datosEstCtx, PROGRESO);
      const entMapCtx = datosPanel.entregasPorEst[conversacionActivaMentor.estudianteId] || {};
      const pendientesCtx = Object.keys(entMapCtx).filter(function (k) {
        return entMapCtx[k] && (entMapCtx[k].estado === "enviada" || entMapCtx[k].estado === "en_revision");
      }).length;

      panelContextoHtml = `
        <aside class="mentor-msg-contexto" aria-label="Contexto del estudiante">
          <div class="mentor-ctx-perfil">
            ${construirAvatar(estAct, true)}
            <strong>${APP.escaparHtml(nombreAct)}</strong>
            ${construirEnlaceGithub(estAct)}
          </div>
          <dl class="mentor-ctx-datos">
            <div>
              <dt>Módulo actual</dt>
              <dd>${APP.escaparHtml(modCtx ? modCtx.id + " · " + modCtx.titulo : "Ruta completada")}</dd>
            </div>
            <div>
              <dt>Progreso</dt>
              <dd>${avanceCtx.porcentaje} %</dd>
            </div>
            <div>
              <dt>Entregas pendientes</dt>
              <dd>${pendientesCtx}</dd>
            </div>
          </dl>
          <button
            type="button"
            class="boton boton-secundario boton-sm"
            style="width: 100%;"
            data-abrir-ficha-est="${APP.escaparHtml(conversacionActivaMentor.estudianteId)}"
          >Abrir ficha</button>
        </aside>
      `;
    }

    return `
      <section class="mentor-mensajes-layout${vistaMovilChatMentor ? " mensajes-movil-en-chat" : ""}" aria-label="Bandeja de conversaciones">
        <aside class="mensajes-lista-panel" aria-label="Lista de conversaciones del mentor">
          <div class="mentor-msg-toolbar">
            <div class="mentor-msg-toolbar-fila">
              <h2 style="margin:0; font-size: var(--texto-md);">Conversaciones</h2>
              <button type="button" class="boton boton-primario boton-sm" id="btn-nuevo-mensaje-mentor">
                <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#editar"></use></svg>
                <span>Nuevo mensaje</span>
              </button>
            </div>
            ${selectorNuevoHtml}
            <label class="solo-lectores" for="input-buscar-conv-mentor">Buscar estudiante por nombre</label>
            <input
              id="input-buscar-conv-mentor"
              type="search"
              class="campo-texto"
              placeholder="Buscar por nombre…"
              value="${APP.escaparHtml(busquedaMensajes)}"
            >
            <div class="mentor-msg-filtros" role="group" aria-label="Filtrar conversaciones">${filtrosHtml}</div>
          </div>
          ${itemsHtml}
          ${botonCargarMasHtml}
        </aside>

        <div class="mensajes-chat-panel">
          ${zonaDerechaHtml}
        </div>

        ${panelContextoHtml}
      </section>
    `;
  }

  // ===========================================================================
  // Render general y eventos
  // ===========================================================================

  function pintarPanel() {
    desmontarChatMentor();
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;

    if (!estadoSesion || estadoSesion.cargando) {
      contenedorPrincipal.innerHTML = ACCESO.construirBloqueoMentor(true);
      return;
    }

    if (!ACCESO.esMentor(estadoSesion)) {
      contenedorPrincipal.innerHTML = ACCESO.construirBloqueoMentor(false);
      return;
    }

    if (datosPanel.cargandoDatos && datosPanel.perfiles.length === 0) {
      contenedorPrincipal.innerHTML = `<section class="tarjeta" aria-live="polite"><h1>Panel del mentor</h1><p>Cargando entregas, competencias y estudiantes…</p></section>`;
      return;
    }

    const miUid = estadoSesion.sesion ? estadoSesion.sesion.user.id : null;
    const pendientesConteo = datosPanel.entregas.filter(function (e) {
      return e.estado === "enviada";
    }).length;
    const pendientesAprobarConteo = datosPanel.perfiles.filter(function (p) {
      return p.rol === "pendiente" && !ocultosPendientes[p.id];
    }).length;
    const inactivosConteo = datosPanel.perfiles
      .filter(function (p) { return p.rol === "estudiante"; })
      .filter(function (est) {
        const entMap = datosPanel.entregasPorEst[est.id] || {};
        const entLista = Object.keys(entMap).map(function (k) { return entMap[k]; });
        const act = MENTOR_DATOS.ultimaActividad(
          datosPanel.casillasPorEst[est.id] || [],
          [],
          entLista,
          datosPanel.mensajesPorEst[est.id] || []
        );
        return act.inactivoMasDe3Dias;
      }).length;

    const alertasResumenMentorHtml =
      !entregaActiva && !fichaEstudianteId
        ? [
            pendientesConteo > 0
              ? `<div class="alerta alerta-aviso alerta-compacta" role="status"><span class="alerta-icono" aria-hidden="true">📥</span><div class="alerta-cuerpo"><p class="alerta-mensaje"><strong>${pendientesConteo}</strong> ${pendientesConteo === 1 ? "entrega por revisar" : "entregas por revisar"}</p></div></div>`
              : "",
            pendientesAprobarConteo > 0
              ? `<div class="alerta alerta-info alerta-compacta" role="status"><span class="alerta-icono" aria-hidden="true">👤</span><div class="alerta-cuerpo"><p class="alerta-mensaje"><strong>${pendientesAprobarConteo}</strong> ${pendientesAprobarConteo === 1 ? "estudiante espera aprobación" : "estudiantes esperan aprobación"}</p></div></div>`
              : "",
            inactivosConteo > 0
              ? `<div class="alerta alerta-aviso alerta-compacta" role="status"><span class="alerta-icono" aria-hidden="true">⚠️</span><div class="alerta-cuerpo"><p class="alerta-mensaje"><strong>${inactivosConteo}</strong> ${inactivosConteo === 1 ? "estudiante lleva" : "estudiantes llevan"} más de 3 días sin actividad</p></div></div>`
              : ""
          ]
            .filter(Boolean)
            .join("")
        : "";

    let cuerpoHtml = "";
    if (entregaActiva) {
      cuerpoHtml = construirDetalleEntregaMentor();
    } else if (fichaEstudianteId) {
      cuerpoHtml = construirFichaEstudiante();
    } else if (pestanaPrincipal === "entregas") {
      cuerpoHtml = construirBandejaEntregas(miUid);
    } else if (pestanaPrincipal === "mensajes") {
      cuerpoHtml = construirVistaMensajesMentor(miUid);
    } else {
      cuerpoHtml = construirVistaEstudiantes(miUid);
    }

    const totalNoLeidosMentor = contarNoLeidosTotalesMentor(miUid);
    const insigniaMsgMentorHtml =
      totalNoLeidosMentor > 0
        ? `<span class="nav-insignia" aria-label="${totalNoLeidosMentor} sin leer">${totalNoLeidosMentor > 9 ? "9+" : totalNoLeidosMentor}</span>`
        : "";

    contenedorPrincipal.innerHTML = `
      <section class="hero" style="padding: 1.35rem 1.5rem;" aria-labelledby="titulo-panel-mentor">
        <span class="etiqueta etiqueta-acento">Panel privado del mentor</span>
        <h1 id="titulo-panel-mentor" style="margin-top: 0.55rem;">Revisión de entregas y competencias</h1>
        <p style="margin-bottom: 0.85rem;">
          Bandeja de proyectos, validación por competencias y seguimiento en vivo de cada estudiante.
        </p>
        <div class="barra-pestanas-mentor" role="tablist" aria-label="Secciones del panel del mentor">
          <button type="button" role="tab" class="pestana-modulo-mentor${pestanaPrincipal === "entregas" && !entregaActiva && !fichaEstudianteId ? " pestana-modulo-activa" : ""}" data-tab-principal="entregas" aria-selected="${pestanaPrincipal === "entregas" ? "true" : "false"}">
            <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#bandeja"></use></svg>
            <span>Entregas (${pendientesConteo})</span>
          </button>
          <button type="button" role="tab" class="pestana-modulo-mentor${pestanaPrincipal === "estudiantes" && !entregaActiva ? " pestana-modulo-activa" : ""}" data-tab-principal="estudiantes" aria-selected="${pestanaPrincipal === "estudiantes" ? "true" : "false"}">
            <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#usuarios"></use></svg>
            <span>Estudiantes</span>
          </button>
          <button type="button" role="tab" class="pestana-modulo-mentor${pestanaPrincipal === "mensajes" && !entregaActiva && !fichaEstudianteId ? " pestana-modulo-activa" : ""}" data-tab-principal="mensajes" aria-selected="${pestanaPrincipal === "mensajes" ? "true" : "false"}">
            <svg class="icono icono-sm" width="16" height="16" aria-hidden="true"><use href="img/iconos.svg#mensaje"></use></svg>
            <span>Mensajes</span>${insigniaMsgMentorHtml}
          </button>
        </div>
      </section>

      ${
        datosPanel.errorCarga
          ? `<div class="tarjeta aviso-error-sesion" role="alert" style="margin-bottom: 1rem;"><p style="margin:0;">${APP.escaparHtml(datosPanel.errorCarga)}</p></div>`
          : ""
      }

      ${
        alertasResumenMentorHtml
          ? `<section aria-label="Resumen de avisos" style="display:grid; gap:0.6rem; margin-bottom:1rem;">${alertasResumenMentorHtml}</section>`
          : ""
      }

      ${cuerpoHtml}
    `;

    conectarEventosPanel(miUid);
  }

  async function abrirFichaEstudiante(estId, pestanaInicial) {
    fichaEstudianteId = estId;
    entregaActiva = null;
    pestanaPrincipal = "estudiantes";
    if (pestanaInicial) {
      pestanaFicha = pestanaInicial;
    } else {
      pestanaFicha = "resumen";
    }
    actualizarUrlMentor(estId, null);
    await cargarDetalleFichaEstudiante(estId);
    pintarPanel();
  }

  function conectarEventosPanel(miUid) {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;

    // Respaldo de avatares
    contenedorPrincipal.querySelectorAll(".sesion-avatar[data-inicial]").forEach(function (img) {
      img.addEventListener("error", function () {
        const span = document.createElement("span");
        span.className =
          img.getAttribute("data-grande") === "1"
            ? "sesion-avatar-inicial avatar-mentor-48"
            : "sesion-avatar-inicial";
        span.setAttribute("aria-hidden", "true");
        span.textContent = img.getAttribute("data-inicial") || "?";
        if (img.parentNode) {
          img.parentNode.replaceChild(span, img);
        }
      });
    });

    // Pestañas principales (Entregas / Estudiantes / Mensajes)
    contenedorPrincipal.querySelectorAll("[data-tab-principal]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        pestanaPrincipal = btn.getAttribute("data-tab-principal");
        entregaActiva = null;
        fichaEstudianteId = null;
        if (pestanaPrincipal === "mensajes") {
          actualizarUrlMentor(null, null, null);
          if (!bandejaMensajesCargada) {
            await cargarBandejaMensajesMentor();
          }
          pintarPanel();
          return;
        }
        actualizarUrlMentor(null, filtroProyecto && pestanaPrincipal === "entregas" ? filtroProyecto : null);
        pintarPanel();
      });
    });

    // Botón "Enviar mensaje directo" desde la ficha del estudiante
    const btnDirectoFicha = document.getElementById("boton-ficha-mensaje-directo");
    if (btnDirectoFicha) {
      btnDirectoFicha.addEventListener("click", async function () {
        const estId = btnDirectoFicha.getAttribute("data-mensaje-directo-est");
        if (!estId) return;
        pestanaPrincipal = "mensajes";
        fichaEstudianteId = null;
        entregaActiva = null;
        conversacionActivaMentor = { estudianteId: estId, hilo: "directo" };
        vistaMovilChatMentor = true;
        actualizarUrlMentor(estId, null, "directo");
        if (!bandejaMensajesCargada) {
          await cargarBandejaMensajesMentor();
        }
        pintarPanel();
      });
    }

    // Eventos de la bandeja unificada de mensajes del mentor
    if (pestanaPrincipal === "mensajes" && !entregaActiva && !fichaEstudianteId) {
      const btnNuevo = document.getElementById("btn-nuevo-mensaje-mentor");
      if (btnNuevo) {
        btnNuevo.addEventListener("click", function () {
          selectorNuevoMensajeAbierto = !selectorNuevoMensajeAbierto;
          pintarPanel();
        });
      }

      const btnConfNuevo = document.getElementById("btn-confirmar-nuevo-msg");
      if (btnConfNuevo) {
        btnConfNuevo.addEventListener("click", function () {
          const sel = document.getElementById("select-estudiante-nuevo-msg");
          const estId = sel ? sel.value : "";
          if (!estId) return;
          selectorNuevoMensajeAbierto = false;
          conversacionActivaMentor = { estudianteId: estId, hilo: "directo" };
          vistaMovilChatMentor = true;
          actualizarUrlMentor(estId, null, "directo");
          pintarPanel();
        });
      }

      const inputBusq = document.getElementById("input-buscar-conv-mentor");
      if (inputBusq) {
        inputBusq.addEventListener("input", function () {
          busquedaMensajes = inputBusq.value || "";
          pintarPanel();
          const re = document.getElementById("input-buscar-conv-mentor");
          if (re && typeof re.focus === "function") {
            re.focus();
            if (typeof re.setSelectionRange === "function") {
              const len = re.value.length;
              re.setSelectionRange(len, len);
            }
          }
        });
      }

      contenedorPrincipal.querySelectorAll("[data-filtro-msg]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          filtroMensajes = btn.getAttribute("data-filtro-msg") || "todas";
          pintarPanel();
        });
      });

      contenedorPrincipal.querySelectorAll("[data-mentor-conv-est]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const estId = btn.getAttribute("data-mentor-conv-est");
          const hilo = btn.getAttribute("data-mentor-conv-hilo") || "directo";
          conversacionActivaMentor = { estudianteId: estId, hilo: hilo };
          vistaMovilChatMentor = true;
          actualizarUrlMentor(estId, hilo === "directo" ? null : null, hilo === "directo" ? "directo" : null);
          pintarPanel();
        });
      });

      const btnVolverMsg = document.getElementById("btn-volver-bandeja-msg");
      if (btnVolverMsg) {
        btnVolverMsg.addEventListener("click", function () {
          vistaMovilChatMentor = false;
          const layout = contenedorPrincipal.querySelector(".mentor-mensajes-layout");
          if (layout) layout.classList.remove("mensajes-movil-en-chat");
        });
      }

      const btnCargarMas = document.getElementById("btn-cargar-conv-anteriores");
      if (btnCargarMas) {
        btnCargarMas.addEventListener("click", async function () {
          if (!ultimoCreadoEnBandeja || cargandoMasMensajes) return;
          await cargarBandejaMensajesMentor({ antesDe: ultimoCreadoEnBandeja });
          pintarPanel();
        });
      }

      const contChatBandeja = document.getElementById("mentor-bandeja-chat-contenedor");
      if (contChatBandeja && conversacionActivaMentor && CHAT) {
        const estPerfil = datosPanel.perfilesPorId[conversacionActivaMentor.estudianteId];
        instanciaChatMentor = CHAT.montarChat(contChatBandeja, {
          estudianteId: conversacionActivaMentor.estudianteId,
          hilo: conversacionActivaMentor.hilo,
          miId: miUid,
          rol: "mentor",
          puedeEscribir: true,
          perfilesMapa: datosPanel.perfilesPorId,
          aliasEstudiante: obtenerHandlePerfil(estPerfil),
          ocultarCabecera: true,
          alLeer: function (eId, h) {
            const ahoraIso = new Date().toISOString();
            datosPanel.lecturasMentor[eId + "::" + h] = ahoraIso;
            lecturasBandejaLista.push({
              usuario_id: miUid,
              estudiante_id: eId,
              modulo_id: h,
              leido_hasta: ahoraIso
            });
            if (window.NOTIFICACIONES && typeof window.NOTIFICACIONES.marcarLeidasPorPaginaActual === "function") {
              window.NOTIFICACIONES.marcarLeidasPorPaginaActual();
            }
          },
          alEnviar: function (texto) {
            mensajesBandeja.unshift({
              id: "local-" + Date.now(),
              estudiante_id: conversacionActivaMentor.estudianteId,
              modulo_id: conversacionActivaMentor.hilo,
              autor_id: miUid,
              texto: texto,
              creado_en: new Date().toISOString()
            });
          }
        });
      }
    }

    const btnRecargar = document.getElementById("boton-recargar-panel-mentor");
    if (btnRecargar) {
      btnRecargar.addEventListener("click", function () {
        datosPanel.fichaCargada = {};
        datosPanel.entregaExtraCargada = {};
        cargarDatosDelPanel();
      });
    }

    const btnQuitarProy = document.getElementById("boton-quitar-filtro-proyecto");
    if (btnQuitarProy) {
      btnQuitarProy.addEventListener("click", function () {
        filtroProyecto = null;
        actualizarUrlMentor(null, null);
        pintarPanel();
      });
    }

    // Filtros de bandeja
    contenedorPrincipal.querySelectorAll("[data-filtro-bandeja]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filtroBandeja = btn.getAttribute("data-filtro-bandeja");
        pintarPanel();
      });
    });

    // Abrir detalle de entrega
    contenedorPrincipal.querySelectorAll("[data-abrir-entrega-est]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const estId = btn.getAttribute("data-abrir-entrega-est");
        const modId = btn.getAttribute("data-abrir-entrega-mod");
        entregaActiva = { estudianteId: estId, moduloId: modId };
        fichaEstudianteId = null;
        actualizarUrlMentor(estId, modId);
        await marcarEnRevisionSiAplica(estId, modId);
        await cargarDetalleEntregaExtra(estId, modId);
        pintarPanel();
      });
    });

    // Abrir ficha del estudiante
    contenedorPrincipal.querySelectorAll("[data-abrir-ficha-estudiante]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        const estId = el.getAttribute("data-abrir-ficha-estudiante");
        abrirFichaEstudiante(estId);
      });
    });

    const btnVolverBandeja = document.getElementById("boton-volver-bandeja");
    if (btnVolverBandeja) {
      btnVolverBandeja.addEventListener("click", function () {
        entregaActiva = null;
        pestanaPrincipal = "entregas";
        actualizarUrlMentor(null, filtroProyecto);
        pintarPanel();
      });
    }

    const btnVolverEst = document.getElementById("boton-volver-estudiantes");
    if (btnVolverEst) {
      btnVolverEst.addEventListener("click", function () {
        fichaEstudianteId = null;
        pestanaPrincipal = "estudiantes";
        actualizarUrlMentor(null, null);
        pintarPanel();
      });
    }

    // Pestañas dentro de la ficha del estudiante
    contenedorPrincipal.querySelectorAll("[data-ficha-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pestanaFicha = btn.getAttribute("data-ficha-tab");
        pintarPanel();
      });
    });

    contenedorPrincipal.querySelectorAll("[data-pestana-modulo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        moduloBitacoraId = btn.getAttribute("data-pestana-modulo");
        pintarPanel();
      });
    });

    // Pendientes de aprobar
    contenedorPrincipal.querySelectorAll("[data-aprobar-usuario]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const id = btn.getAttribute("data-aprobar-usuario");
        btn.disabled = true;
        const res = await cliente.from("perfiles").update({ rol: "estudiante" }).eq("id", id);
        if (!res.error) {
          const p = datosPanel.perfilesPorId[id];
          if (p) p.rol = "estudiante";
          pintarPanel();
        } else {
          btn.disabled = false;
        }
      });
    });

    contenedorPrincipal.querySelectorAll("[data-ocultar-usuario]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ocultosPendientes[btn.getAttribute("data-ocultar-usuario")] = true;
        pintarPanel();
      });
    });

    // Eventos del detalle de entrega (evaluación por competencias + decisiones + chat)
    if (entregaActiva) {
      const estId = entregaActiva.estudianteId;
      const modId = entregaActiva.moduloId;

      contenedorPrincipal.querySelectorAll("[data-comp-nivel]").forEach(function (sel) {
        sel.addEventListener("change", function () {
          const compId = sel.getAttribute("data-comp-nivel");
          const esperado = sel.getAttribute("data-comp-esperado");
          const nivel = sel.value;
          const compInfo = obtenerCompetenciaPorId(compId);
          const descEl = document.getElementById("comp-desc-" + compId);
          if (descEl) {
            descEl.textContent = nivel && compInfo && compInfo.niveles ? compInfo.niveles[nivel] || "" : "";
          }
          const check = document.getElementById("comp-validada-" + compId);
          if (check && nivel) {
            check.checked = PROYECTOS.validadaPorDefecto(nivel, esperado);
          }
        });
      });

      contenedorPrincipal.querySelectorAll("[data-guardar-comp]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          const compId = btn.getAttribute("data-guardar-comp");
          const sel = document.getElementById("comp-nivel-" + compId);
          const check = document.getElementById("comp-validada-" + compId);
          const inputCom = document.getElementById("comp-comentario-" + compId);
          const estadoEl = document.getElementById("estado-comp-" + compId);

          const nivel = sel ? sel.value : "";
          if (!nivel) {
            if (estadoEl) estadoEl.textContent = "Elige un nivel antes de guardar.";
            return;
          }

          const payload = {
            estudiante_id: estId,
            modulo_id: modId,
            competencia_id: compId,
            nivel: nivel,
            validada: Boolean(check && check.checked),
            comentario: inputCom ? inputCom.value.trim() || null : null
          };

          btn.disabled = true;
          const res = await cliente
            .from("validaciones_competencia")
            .upsert(payload, { onConflict: "estudiante_id,modulo_id,competencia_id" });
          btn.disabled = false;

          if (res.error) {
            if (estadoEl) estadoEl.textContent = "No se pudo guardar esta competencia.";
            return;
          }

          if (!datosPanel.validacionesPorEst[estId]) {
            datosPanel.validacionesPorEst[estId] = [];
          }
          const lista = datosPanel.validacionesPorEst[estId];
          const idx = lista.findIndex(function (v) {
            return v.modulo_id === modId && v.competencia_id === compId;
          });
          if (idx >= 0) {
            lista[idx] = payload;
          } else {
            lista.push(payload);
          }

          if (estadoEl) estadoEl.textContent = "Competencia guardada.";
          if (window.TOASTS) {
            window.TOASTS.mostrar({ tipo: "exito", mensaje: "Competencia guardada" });
          }
          const btnAprobar = document.getElementById("boton-aprobar-proyecto");
          if (btnAprobar) {
            btnAprobar.disabled = !PROYECTOS.puedeAprobar(lista, modId);
          }
        });
      });

      const chatHost = document.getElementById("contenedor-chat-mentor");
      if (chatHost && CHAT && miUid) {
        instanciaChatMentor = CHAT.montarChat(chatHost, {
          estudianteId: estId,
          moduloId: modId,
          miId: miUid,
          perfilesMapa: datosPanel.perfilesPorId,
          puedeEscribir: true
        });
      }

      function pedirConfirmacionDialogo(tituloTexto, mensajeTexto) {
        return new Promise(function (resolve) {
          const previo = document.getElementById("dialogo-confirmacion-mentor");
          if (previo && previo.parentNode) previo.parentNode.removeChild(previo);

          const dialogo = document.createElement("dialog");
          dialogo.id = "dialogo-confirmacion-mentor";
          dialogo.className = "dialogo-confirmacion";
          dialogo.setAttribute("aria-labelledby", "titulo-dialogo-mentor");

          const h2 = document.createElement("h2");
          h2.id = "titulo-dialogo-mentor";
          h2.textContent = tituloTexto;

          const p = document.createElement("p");
          p.textContent = mensajeTexto;

          const acciones = document.createElement("div");
          acciones.className = "grupo-acciones";

          const btnCancelar = document.createElement("button");
          btnCancelar.setAttribute("type", "button");
          btnCancelar.className = "boton boton-sutil";
          btnCancelar.textContent = "Cancelar";

          const btnConfirmar = document.createElement("button");
          btnConfirmar.setAttribute("type", "button");
          btnConfirmar.className = "boton boton-primario";
          btnConfirmar.textContent = "Sí, aprobar así";

          function cerrarCon(val) {
            if (typeof dialogo.close === "function" && dialogo.open) dialogo.close();
            if (dialogo.parentNode) dialogo.parentNode.removeChild(dialogo);
            resolve(val);
          }

          btnCancelar.addEventListener("click", function () { cerrarCon(false); });
          btnConfirmar.addEventListener("click", function () { cerrarCon(true); });
          dialogo.addEventListener("cancel", function (ev) {
            if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
            cerrarCon(false);
          });

          acciones.appendChild(btnCancelar);
          acciones.appendChild(btnConfirmar);
          dialogo.appendChild(h2);
          dialogo.appendChild(p);
          dialogo.appendChild(acciones);
          if (document.body) document.body.appendChild(dialogo);
          if (typeof dialogo.showModal === "function") {
            dialogo.showModal();
          } else {
            dialogo.setAttribute("open", "true");
          }
          if (typeof btnCancelar.focus === "function") btnCancelar.focus();
        });
      }

      async function aplicarDecision(nuevoEstado) {
        const comEl = document.getElementById("mentor-comentario-final");
        const estadoEl = document.getElementById("estado-decision-mentor");
        const comentario = comEl ? comEl.value.trim() : "";

        if (nuevoEstado === "aprobada") {
          const vals = (datosPanel.validacionesPorEst[estId] || []).filter(function (v) {
            return v.modulo_id === modId;
          });
          if (!PROYECTOS.puedeAprobar(vals, modId)) {
            if (estadoEl) estadoEl.textContent = "Primero asigna nivel a todas las competencias del proyecto.";
            return;
          }
          const algunaSinValidar = vals.some(function (v) {
            return !v.validada;
          });
          if (algunaSinValidar) {
            const confirmado = await pedirConfirmacionDialogo(
              "Aprobar con competencias sin validar",
              "Hay competencias sin validar en este proyecto. ¿Seguro que quieres aprobarlo así?"
            );
            if (!confirmado) {
              return;
            }
          }
        }

        const res = await cliente
          .from("entregas")
          .update({ estado: nuevoEstado, comentario_mentor: comentario || null })
          .eq("estudiante_id", estId)
          .eq("modulo_id", modId);

        if (res.error) {
          if (estadoEl) estadoEl.textContent = "No pudimos actualizar el estado de la entrega.";
          return;
        }

        const ent = datosPanel.entregasPorEst[estId] && datosPanel.entregasPorEst[estId][modId];
        if (ent) {
          ent.estado = nuevoEstado;
          ent.comentario_mentor = comentario || null;
        }

        if (instanciaChatMentor && typeof instanciaChatMentor.enviarMensajeAutomatico === "function") {
          const textoAuto =
            nuevoEstado === "aprobada"
              ? "Tu mentor aprobó el proyecto" + (comentario ? ": " + comentario : ".")
              : "Tu mentor pidió cambios" + (comentario ? ": " + comentario : ".");
          await instanciaChatMentor.enviarMensajeAutomatico(textoAuto);
        }

        const perfilEst = datosPanel.perfilesPorId[estId];
        const aliasEst = obtenerHandlePerfil(perfilEst);
        if (window.TOASTS) {
          window.TOASTS.mostrar({ tipo: "exito", mensaje: "Le avisamos a " + aliasEst });
        }

        if (estadoEl) {
          estadoEl.textContent =
            nuevoEstado === "aprobada" ? "✅ Proyecto aprobado." : "🔧 Cambios pedidos y notificados en el chat.";
        }
        pintarPanel();
      }

      const btnCambios = document.getElementById("boton-pedir-cambios");
      if (btnCambios) {
        btnCambios.addEventListener("click", function () {
          aplicarDecision("cambios");
        });
      }

      const btnAprobar = document.getElementById("boton-aprobar-proyecto");
      if (btnAprobar) {
        btnAprobar.addEventListener("click", function () {
          aplicarDecision("aprobada");
        });
      }
    }
  }

  // ===========================================================================
  // Arranque
  // ===========================================================================

  function sincronizarConEstadoSesion() {
    const estado = window.SESION ? window.SESION.obtenerEstado() : null;
    if (!estado || estado.cargando) {
      pintarPanel();
      return;
    }

    if (!ACCESO || !ACCESO.esMentor(estado)) {
      yaCargoConUid = null;
      pintarPanel();
      return;
    }

    const uid = estado.sesion && estado.sesion.user ? estado.sesion.user.id : "mentor";
    if (yaCargoConUid !== uid) {
      yaCargoConUid = uid;
      cargarDatosDelPanel();
    } else {
      pintarPanel();
    }
  }

  function iniciar() {
    if (!contenedorPrincipal || contenedorPrincipal.getAttribute("data-pagina") !== "mentor") {
      return;
    }
    sincronizarConEstadoSesion();

    window.addEventListener("popstate", async function () {
      const p = leerParametrosMentorUrl();
      if (p.estudianteId && p.chat) {
        pestanaPrincipal = "mensajes";
        entregaActiva = null;
        fichaEstudianteId = null;
        conversacionActivaMentor = { estudianteId: p.estudianteId, hilo: p.chat };
        vistaMovilChatMentor = true;
        if (!bandejaMensajesCargada) {
          await cargarBandejaMensajesMentor();
        }
      } else if (p.pestana === "mensajes") {
        pestanaPrincipal = "mensajes";
        entregaActiva = null;
        fichaEstudianteId = null;
        if (!bandejaMensajesCargada) {
          await cargarBandejaMensajesMentor();
        }
      } else if (p.estudianteId && p.moduloId) {
        entregaActiva = { estudianteId: p.estudianteId, moduloId: p.moduloId };
        fichaEstudianteId = null;
        await cargarDetalleEntregaExtra(p.estudianteId, p.moduloId);
      } else if (p.estudianteId) {
        fichaEstudianteId = p.estudianteId;
        entregaActiva = null;
        await cargarDetalleFichaEstudiante(p.estudianteId);
      } else {
        entregaActiva = null;
        fichaEstudianteId = null;
        filtroProyecto = p.moduloId || null;
      }
      pintarPanel();
    });

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function () {
        sincronizarConEstadoSesion();
      });
    }
  }

  const apiMentor = {
    iniciar: iniciar,
    cargarDatosDelPanel: cargarDatosDelPanel,
    cargarBandejaMensajes: cargarBandejaMensajesMentor,
    abrirFichaEstudiante: abrirFichaEstudiante,
    cambiarPestanaPrincipal: async function (nombre) {
      if (nombre === "entregas" || nombre === "estudiantes" || nombre === "mensajes") {
        pestanaPrincipal = nombre;
        entregaActiva = null;
        fichaEstudianteId = null;
        if (nombre === "mensajes" && !bandejaMensajesCargada) {
          await cargarBandejaMensajesMentor();
        }
        pintarPanel();
      }
    }
  };

  window.PANEL_MENTOR = apiMentor;
  window.MENTOR_PANEL = apiMentor;

  iniciar();
})();
