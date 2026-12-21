/**
 * Panel del mentor conectado a Supabase (mentor.html · solo rol "mentor").
 *
 * Funcionalidades:
 * 1. Resumen superior de entregas pendientes de revisar (estado 'enviada'),
 *    ordenadas de la más antigua a la más reciente.
 * 2. Sección "Pendientes de aprobar" con "Aprobar como estudiante" y "Ocultar".
 * 3. Lista de estudiantes con % global de progreso y fecha de última actividad.
 * 4. Vista por estudiante con pestañas m0 a m7:
 *    - Progreso y casillas con nombres legibles desde data/ruta.js
 *    - Reflexiones (tabla respuestas)
 *    - Entrega (PR, demo, estado y comentario -> update en entregas)
 *    - Rúbrica (autoevaluación vs. nivel y comentario del mentor -> upsert en evaluaciones_mentor)
 *    - "Guía del mentor" plegable leída desde la tabla contenido_mentor (código en <pre><code>)
 */

(function () {
  const RUTA = window.RUTA;
  const PROGRESO = window.PROGRESO;
  const APP = window.APP;
  const ACCESO = window.ACCESO;

  const contenedorPrincipal = document.getElementById("contenido-principal");

  let datosPanel = {
    cargandoDatos: false,
    errorCarga: null,
    perfiles: [],
    casillasPorEst: {},
    respuestasPorEst: {},
    autoPorEst: {},
    entregas: [],
    entregasPorEst: {},
    evalMentorPorEst: {},
    contenidoMentor: {}
  };

  let ocultosPendientes = {};
  let estudianteSeleccionadoId = null;
  let moduloPestanaId = "m0";
  let yaCargoConUid = null;

  // ===========================================================================
  // Helpers de formato y reconstrucción de progreso por estudiante
  // ===========================================================================

  function formatearFechaCorta(iso) {
    if (!iso) {
      return "Sin actividad aún";
    }
    try {
      const fecha = new Date(iso);
      return fecha.toLocaleString("es-CO", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (error) {
      return iso.slice(0, 16).replace("T", " ");
    }
  }

  function construirAvatarPequeno(perfil) {
    const inicial = ((perfil.nombre || perfil.usuario_github || "?").trim().charAt(0) || "?").toUpperCase();
    const tieneUrl = /^https?:\/\/.+/i.test(perfil.avatar_url || "");
    if (!tieneUrl) {
      return `<span class="sesion-avatar-inicial" aria-hidden="true">${APP.escaparHtml(inicial)}</span>`;
    }
    return `<img class="sesion-avatar" src="${APP.escaparHtml(perfil.avatar_url)}" alt="Avatar de @${APP.escaparHtml(perfil.usuario_github || "usuario")}" width="36" height="36" referrerpolicy="no-referrer" data-inicial="${APP.escaparHtml(inicial)}">`;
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

  function obtenerUltimaActividad(estudianteId) {
    let maxIso = null;
    let maxMs = 0;

    function revisar(lista) {
      (lista || []).forEach(function (item) {
        if (!item.actualizado_en) {
          return;
        }
        const ms = Date.parse(item.actualizado_en);
        if (!Number.isNaN(ms) && ms > maxMs) {
          maxMs = ms;
          maxIso = item.actualizado_en;
        }
      });
    }

    revisar(datosPanel.casillasPorEst[estudianteId]);
    revisar(datosPanel.respuestasPorEst[estudianteId]);
    return maxIso;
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

  // ===========================================================================
  // Carga de datos desde Supabase (solo para rol mentor)
  // ===========================================================================

  async function cargarDatosDelPanel() {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;
    if (!cliente) {
      return;
    }

    datosPanel.cargandoDatos = true;
    datosPanel.errorCarga = null;
    pintarPanel();

    try {
      const [resPerfiles, resCasillas, resRespuestas, resAuto, resEntregas, resEval, resContenido] =
        await Promise.all([
          cliente
            .from("perfiles")
            .select("id, usuario_github, nombre, avatar_url, rol, creado_en")
            .order("creado_en", { ascending: true }),
          cliente.from("casillas").select("estudiante_id, clave, marcada, actualizado_en"),
          cliente.from("respuestas").select("estudiante_id, clave, texto, actualizado_en"),
          cliente.from("autoevaluaciones").select("estudiante_id, modulo_id, criterio, nivel, actualizado_en"),
          cliente
            .from("entregas")
            .select("estudiante_id, modulo_id, url_pr, url_demo, estado, comentario_mentor, actualizado_en")
            .order("actualizado_en", { ascending: true }),
          cliente
            .from("evaluaciones_mentor")
            .select("estudiante_id, modulo_id, criterio, nivel, comentario, actualizado_en"),
          cliente.from("contenido_mentor").select("modulo_id, datos")
        ]);

      const errorPrimero =
        resPerfiles.error ||
        resCasillas.error ||
        resRespuestas.error ||
        resAuto.error ||
        resEntregas.error ||
        resEval.error ||
        resContenido.error;

      if (errorPrimero) {
        datosPanel.errorCarga =
          "No pudimos cargar todos los datos del panel del mentor. Revisa tu conexión e intenta recargar.";
        console.warn("[Mentor] Error cargando panel:", errorPrimero);
      }

      datosPanel.perfiles = resPerfiles.data || [];
      datosPanel.casillasPorEst = agruparPorEstudiante(resCasillas.data);
      datosPanel.respuestasPorEst = agruparPorEstudiante(resRespuestas.data);
      datosPanel.autoPorEst = agruparPorEstudiante(resAuto.data);
      datosPanel.entregas = resEntregas.data || [];

      const entPorEst = {};
      datosPanel.entregas.forEach(function (ent) {
        if (!entPorEst[ent.estudiante_id]) {
          entPorEst[ent.estudiante_id] = {};
        }
        entPorEst[ent.estudiante_id][ent.modulo_id] = ent;
      });
      datosPanel.entregasPorEst = entPorEst;

      const evalPorEst = {};
      (resEval.data || []).forEach(function (ev) {
        if (!evalPorEst[ev.estudiante_id]) {
          evalPorEst[ev.estudiante_id] = {};
        }
        if (!evalPorEst[ev.estudiante_id][ev.modulo_id]) {
          evalPorEst[ev.estudiante_id][ev.modulo_id] = {};
        }
        evalPorEst[ev.estudiante_id][ev.modulo_id][String(ev.criterio)] = ev;
      });
      datosPanel.evalMentorPorEst = evalPorEst;

      const mapaContenido = {};
      (resContenido.data || []).forEach(function (fila) {
        mapaContenido[fila.modulo_id] = fila.datos;
      });
      datosPanel.contenidoMentor = mapaContenido;

      // Seleccionamos por defecto al primer estudiante aprobado si aún no hay uno seleccionado.
      const estudiantes = datosPanel.perfiles.filter(function (p) {
        return p.rol === "estudiante";
      });
      if (!estudianteSeleccionadoId && estudiantes.length > 0) {
        estudianteSeleccionadoId = estudiantes[0].id;
      }
    } catch (error) {
      datosPanel.errorCarga = "Ocurrió un error al consultar Supabase. Intenta recargar la página.";
    } finally {
      datosPanel.cargandoDatos = false;
      pintarPanel();
    }
  }

  // ===========================================================================
  // Render de las secciones del panel del mentor
  // ===========================================================================

  function construirResumenEntregasPendientes() {
    const pendientes = datosPanel.entregas
      .filter(function (ent) {
        return ent.estado === "enviada";
      })
      .sort(function (a, b) {
        return Date.parse(a.actualizado_en || 0) - Date.parse(b.actualizado_en || 0);
      });

    if (pendientes.length === 0) {
      return `
        <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-pendientes-revisar">
          <h2 id="titulo-pendientes-revisar">Entregas pendientes de revisar (0)</h2>
          <p style="margin-bottom: 0; color: var(--color-texto-secundario);">
            ¡Al día! No hay entregas con estado <strong>Enviada</strong> esperando revisión.
          </p>
        </section>
      `;
    }

    const itemsHtml = pendientes
      .map(function (ent) {
        const perfil = datosPanel.perfiles.find(function (p) {
          return p.id === ent.estudiante_id;
        });
        const modulo = RUTA.modulos.find(function (m) {
          return m.id === ent.modulo_id;
        });
        const usuario = perfil ? "@" + perfil.usuario_github : "Estudiante";
        const tituloMod = modulo
          ? "Semana " + modulo.semana + " · " + modulo.titulo
          : ent.modulo_id;

        return `
          <li class="item-cola-revision">
            <div>
              <strong>${APP.escaparHtml(usuario)}</strong> · ${APP.escaparHtml(tituloMod)}
              <div style="font-size: 0.84rem; color: var(--color-texto-secundario);">
                Enviada: ${APP.escaparHtml(formatearFechaCorta(ent.actualizado_en))}
              </div>
            </div>
            <div class="grupo-acciones">
              ${
                APP.esUrlWebValida(ent.url_pr)
                  ? `<a class="boton boton-sutil" href="${APP.escaparHtml(ent.url_pr)}" target="_blank" rel="noopener noreferrer">Abrir PR</a>`
                  : ""
              }
              <button
                type="button"
                class="boton boton-primario"
                data-revisar-estudiante="${APP.escaparHtml(ent.estudiante_id)}"
                data-revisar-modulo="${APP.escaparHtml(ent.modulo_id)}"
              >
                Revisar
              </button>
            </div>
          </li>
        `;
      })
      .join("");

    return `
      <section class="tarjeta tarjeta-resumen-entregas" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-pendientes-revisar">
        <h2 id="titulo-pendientes-revisar">Entregas pendientes de revisar (${pendientes.length})</h2>
        <p style="font-size: 0.9rem; color: var(--color-texto-secundario);">
          Ordenadas de la más antigua a la más reciente.
        </p>
        <ul class="lista-cola-revision">${itemsHtml}</ul>
      </section>
    `;
  }

  function construirSeccionPendientesAprobar() {
    const todosPendientes = datosPanel.perfiles.filter(function (p) {
      return p.rol === "pendiente";
    });
    const visibles = todosPendientes.filter(function (p) {
      return !ocultosPendientes[p.id];
    });
    const cantidadOcultos = todosPendientes.length - visibles.length;

    if (todosPendientes.length === 0) {
      return "";
    }

    const listaHtml =
      visibles.length > 0
        ? `<ul class="lista-personas-mentor">
            ${visibles
              .map(function (p) {
                return `
                  <li class="fila-persona-mentor">
                    <div class="persona-info">
                      <span class="sesion-avatar-marco">${construirAvatarPequeno(p)}</span>
                      <div>
                        <strong>@${APP.escaparHtml(p.usuario_github || "sin-usuario")}</strong>
                        <div style="font-size: 0.85rem; color: var(--color-texto-secundario);">
                          ${APP.escaparHtml(p.nombre || "Sin nombre")} · Solicitó acceso ${APP.escaparHtml(formatearFechaCorta(p.creado_en))}
                        </div>
                      </div>
                    </div>
                    <div class="grupo-acciones">
                      <button type="button" class="boton boton-primario" data-aprobar-usuario="${APP.escaparHtml(p.id)}">
                        Aprobar como estudiante
                      </button>
                      <button type="button" class="boton boton-sutil" data-ocultar-usuario="${APP.escaparHtml(p.id)}">
                        Ocultar
                      </button>
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ul>`
        : `<p style="margin-bottom: 0; color: var(--color-texto-secundario);">No hay solicitudes visibles ahora mismo.</p>`;

    return `
      <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-pendientes-aprobar">
        <div class="recurso-cabecera">
          <h2 id="titulo-pendientes-aprobar" style="margin-bottom: 0;">Pendientes de aprobar (${visibles.length})</h2>
          ${
            cantidadOcultos > 0
              ? `<button type="button" class="boton boton-sutil" id="boton-mostrar-ocultos">Mostrar ocultos (${cantidadOcultos})</button>`
              : ""
          }
        </div>
        ${listaHtml}
        <div id="estado-aprobacion-mentor" class="estado-guardado" aria-live="polite"></div>
      </section>
    `;
  }

  function construirListaEstudiantes() {
    const estudiantes = datosPanel.perfiles.filter(function (p) {
      return p.rol === "estudiante";
    });

    if (estudiantes.length === 0) {
      return `
        <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-lista-estudiantes">
          <h2 id="titulo-lista-estudiantes">Estudiantes</h2>
          <p style="margin-bottom: 0; color: var(--color-texto-secundario);">
            Todavía no hay estudiantes aprobados. Cuando Salomón entre con GitHub, aparecerá arriba en "Pendientes de aprobar".
          </p>
        </section>
      `;
    }

    const tarjetasHtml = estudiantes
      .map(function (est) {
        const datosLocalesEst = construirProgresoLocalDeEstudiante(est.id);
        const global = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datosLocalesEst);
        const ultimaActividad = obtenerUltimaActividad(est.id);
        const activo = est.id === estudianteSeleccionadoId;

        return `
          <li>
            <button
              type="button"
              class="tarjeta-estudiante-selector${activo ? " tarjeta-estudiante-activa" : ""}"
              data-seleccionar-estudiante="${APP.escaparHtml(est.id)}"
              aria-pressed="${activo ? "true" : "false"}"
            >
              <span class="persona-info">
                <span class="sesion-avatar-marco">${construirAvatarPequeno(est)}</span>
                <span style="text-align: left;">
                  <strong>@${APP.escaparHtml(est.usuario_github || "estudiante")}</strong>
                  <span style="display: block; font-size: 0.84rem; color: var(--color-texto-secundario);">
                    Última actividad: ${APP.escaparHtml(formatearFechaCorta(ultimaActividad))}
                  </span>
                </span>
              </span>
              <span class="etiqueta etiqueta-primaria">${global.porcentaje}% global</span>
            </button>
          </li>
        `;
      })
      .join("");

    return `
      <section class="tarjeta" style="margin-bottom: 1.25rem;" aria-labelledby="titulo-lista-estudiantes">
        <h2 id="titulo-lista-estudiantes">Estudiantes (${estudiantes.length})</h2>
        <ul class="lista-estudiantes-selector">${tarjetasHtml}</ul>
      </section>
    `;
  }

  function construirDetalleEstudiante() {
    const est = datosPanel.perfiles.find(function (p) {
      return p.id === estudianteSeleccionadoId;
    });
    if (!est) {
      return "";
    }

    const modulo =
      RUTA.modulos.find(function (m) {
        return m.id === moduloPestanaId;
      }) || RUTA.modulos[0];

    const datosEst = construirProgresoLocalDeEstudiante(est.id);
    const modEstado = PROGRESO.obtenerModulo(datosEst, modulo.id);
    const avanceMod = PROGRESO.calcularAvanceModulo(modulo, datosEst);

    const pestanasHtml = RUTA.modulos
      .map(function (m) {
        const activa = m.id === modulo.id;
        const entMod = datosPanel.entregasPorEst[est.id] && datosPanel.entregasPorEst[est.id][m.id];
        const indicadorEnt = entMod ? " · " + APP.obtenerEstadoEntregaInfo(entMod.estado).texto.slice(0, 2) : "";
        return `
          <button
            type="button"
            role="tab"
            class="pestana-modulo-mentor${activa ? " pestana-modulo-activa" : ""}"
            data-pestana-modulo="${APP.escaparHtml(m.id)}"
            aria-selected="${activa ? "true" : "false"}"
          >
            ${APP.escaparHtml(m.id)} · S${APP.escaparHtml(m.semana)}${indicadorEnt}
          </button>
        `;
      })
      .join("");

    // Mapa de fechas de actualización por clave de casilla (para mostrar cuándo marcó cada clase)
    const fechasCasillasEst = {};
    (datosPanel.casillasPorEst[est.id] || []).forEach(function (fila) {
      if (fila && fila.clave && fila.actualizado_en) {
        fechasCasillasEst[fila.clave] = fila.actualizado_en;
      }
    });

    // 1. Clases y casillas legibles desde data/clases.js y data/ruta.js
    const clasesModulo =
      window.CLASES && window.RUTA_CLASES
        ? window.CLASES.obtenerClasesModulo(modulo.id, window.RUTA_CLASES)
        : [];

    const clasesItems = clasesModulo
      .map(function (clase) {
        const ok = Boolean(modEstado.clasesVistas && modEstado.clasesVistas[clase.id]);
        const fechaIso = fechasCasillasEst["clase:" + clase.id];
        const fechaHtml =
          ok && fechaIso
            ? `<span class="clase-mentor-fecha">(${APP.escaparHtml(formatearFechaCorta(fechaIso))})</span>`
            : "";
        const opcionalHtml = clase.opcional ? ` <span class="etiqueta etiqueta-neutra">Opcional</span>` : "";
        return `<li class="${ok ? "casilla-mentor-ok" : "casilla-mentor-pendiente"}">${ok ? "✓" : "✗"} <strong>${APP.escaparHtml(clase.id)}</strong> · ${APP.escaparHtml(clase.titulo)}${opcionalHtml}${fechaHtml}</li>`;
      })
      .join("");

    const notasClasesHtml = clasesModulo
      .filter(function (clase) {
        return Boolean(
          modEstado.notasClases &&
            typeof modEstado.notasClases[clase.id] === "string" &&
            modEstado.notasClases[clase.id].trim().length > 0
        );
      })
      .map(function (clase) {
        return `
          <div class="respuesta-mentor-caja">
            <strong>Nota en ${APP.escaparHtml(clase.id)} · ${APP.escaparHtml(clase.titulo)}:</strong>
            <p>${APP.formatearTextoSeguro(modEstado.notasClases[clase.id])}</p>
          </div>
        `;
      })
      .join("");

    const practicaItems = (modulo.practica || [])
      .map(function (ej) {
        const ok = Boolean(modEstado.practica[ej.id]);
        return `<li class="${ok ? "casilla-mentor-ok" : "casilla-mentor-pendiente"}">${ok ? "✓" : "○"} <strong>${APP.escaparHtml(ej.id)}</strong> · ${APP.escaparHtml(ej.titulo)}</li>`;
      })
      .join("");

    const reqItems = ((modulo.construye && modulo.construye.requisitos) || [])
      .map(function (req, idx) {
        const ok = Boolean(modEstado.construye[String(idx)]);
        return `<li class="${ok ? "casilla-mentor-ok" : "casilla-mentor-pendiente"}">${ok ? "✓" : "○"} ${APP.formatearTextoSeguro(req)}</li>`;
      })
      .join("");

    // 2. Reflexiones desde tabla respuestas
    const notaRetoHtml = modEstado.notaReto.trim()
      ? `<div class="respuesta-mentor-caja"><strong>Nota inicial del Reto:</strong><p>${APP.formatearTextoSeguro(modEstado.notaReto)}</p></div>`
      : "";

    const reflexionesHtml = (modulo.reflexiona || [])
      .map(function (preg, idx) {
        const resp = (modEstado.reflexiona[String(idx)] || "").trim();
        return `
          <div class="respuesta-mentor-caja">
            <strong>${idx + 1}. ${APP.formatearTextoSeguro(preg)}</strong>
            <p>${resp ? APP.formatearTextoSeguro(resp) : "<em>Sin respuesta registrada aún.</em>"}</p>
          </div>
        `;
      })
      .join("");

    // 3. Entrega del módulo
    const entrega = datosPanel.entregasPorEst[est.id] && datosPanel.entregasPorEst[est.id][modulo.id];
    const bloqueEntregaHtml = entrega
      ? `
        <form id="form-revision-entrega" class="bloque-mentor">
          <div class="recurso-cabecera">
            <h3 style="margin-bottom: 0;">Entrega del proyecto</h3>
            <span class="etiqueta ${APP.obtenerEstadoEntregaInfo(entrega.estado).clase}">
              ${APP.escaparHtml(APP.obtenerEstadoEntregaInfo(entrega.estado).texto)}
            </span>
          </div>
          <div class="grupo-acciones" style="margin: 0.65rem 0 0.9rem;">
            ${
              APP.esUrlWebValida(entrega.url_pr)
                ? `<a class="boton boton-secundario" href="${APP.escaparHtml(entrega.url_pr)}" target="_blank" rel="noopener noreferrer">Abrir Pull Request</a>`
                : `<span class="etiqueta etiqueta-neutra">Sin enlace de PR</span>`
            }
            ${
              APP.esUrlWebValida(entrega.url_demo)
                ? `<a class="boton boton-sutil" href="${APP.escaparHtml(entrega.url_demo)}" target="_blank" rel="noopener noreferrer">Abrir demo</a>`
                : ""
            }
          </div>

          <div class="campo-grupo">
            <label class="campo-etiqueta" for="mentor-estado-entrega">Estado de la entrega</label>
            <select id="mentor-estado-entrega" class="campo-texto">
              <option value="enviada" ${entrega.estado === "enviada" ? "selected" : ""}>📤 Enviada</option>
              <option value="cambios" ${entrega.estado === "cambios" ? "selected" : ""}>🔧 Cambios pedidos</option>
              <option value="aprobada" ${entrega.estado === "aprobada" ? "selected" : ""}>✅ Aprobada</option>
            </select>
          </div>

          <div class="campo-grupo">
            <label class="campo-etiqueta" for="mentor-comentario-entrega">Comentario para el estudiante</label>
            <textarea id="mentor-comentario-entrega" class="campo-area" placeholder="Deja retroalimentación clara sobre el PR...">${APP.escaparHtml(entrega.comentario_mentor || "")}</textarea>
          </div>

          <button type="submit" class="boton boton-primario">Guardar revisión de entrega</button>
          <div id="estado-guardar-entrega-mentor" class="estado-guardado" aria-live="polite"></div>
        </form>
      `
      : `
        <div class="bloque-mentor">
          <h3>Entrega del proyecto</h3>
          <p style="margin-bottom: 0; color: var(--color-texto-secundario);">
            Este estudiante todavía no ha registrado una entrega en <code>${APP.escaparHtml(modulo.id)}</code>.
          </p>
        </div>
      `;

    // 4. Rúbrica: autoevaluación vs. evaluación del mentor
    const evalsMod =
      (datosPanel.evalMentorPorEst[est.id] && datosPanel.evalMentorPorEst[est.id][modulo.id]) || {};

    const filasRubricaMentor = (modulo.rubrica || [])
      .map(function (crit, idx) {
        const clave = String(idx);
        const autoNivel = modEstado.rubrica[clave] || "";
        const evalActual = evalsMod[clave] || { nivel: "", comentario: "" };

        const opcionesSelect = [
          `<option value="">— Seleccionar nivel —</option>`
        ]
          .concat(
            APP.NIVELES_RUBRICA.map(function (n) {
              return `<option value="${n.clave}" ${evalActual.nivel === n.clave ? "selected" : ""}>${APP.escaparHtml(n.nombre)}</option>`;
            })
          )
          .join("");

        return `
          <div class="fila-rubrica-mentor">
            <div class="recurso-cabecera">
              <strong>${APP.escaparHtml(crit.criterio)} (${APP.escaparHtml(crit.competencia.toUpperCase())})</strong>
              <span class="etiqueta etiqueta-neutra">Autoevaluación: ${APP.escaparHtml(APP.obtenerNombreNivel(autoNivel))}</span>
            </div>
            <div class="controles-rubrica-mentor">
              <div>
                <label class="campo-ayuda" for="eval-nivel-${clave}">Tu nivel como mentor</label>
                <select id="eval-nivel-${clave}" class="campo-texto" data-eval-nivel="${clave}">
                  ${opcionesSelect}
                </select>
              </div>
              <div>
                <label class="campo-ayuda" for="eval-comentario-${clave}">Comentario breve</label>
                <input
                  id="eval-comentario-${clave}"
                  type="text"
                  class="campo-texto"
                  data-eval-comentario="${clave}"
                  value="${APP.escaparHtml(evalActual.comentario || "")}"
                  placeholder="Ej. Muy buenos commits atómicos"
                >
              </div>
              <button type="button" class="boton boton-secundario" data-guardar-criterio="${clave}">
                Guardar
              </button>
            </div>
            <div id="estado-criterio-${clave}" class="estado-guardado" aria-live="polite"></div>
          </div>
        `;
      })
      .join("");

    // 5. Guía del mentor desde tabla contenido_mentor (Supabase)
    const guiaRemota = datosPanel.contenidoMentor[modulo.id];
    const bloqueGuiaMentorHtml = construirBloqueGuiaDesdeSupabase(modulo, guiaRemota);

    return `
      <section class="tarjeta" aria-labelledby="titulo-detalle-estudiante">
        <div class="recurso-cabecera" style="margin-bottom: 0.75rem;">
          <h2 id="titulo-detalle-estudiante" style="margin-bottom: 0;">
            Revisión de @${APP.escaparHtml(est.usuario_github || "estudiante")}
          </h2>
          <span class="etiqueta etiqueta-primaria">
            ${APP.escaparHtml(modulo.id)}: ${avanceMod.casillasMarcadas}/${avanceMod.casillasTotales} casillas (${avanceMod.porcentaje}%)
          </span>
        </div>

        <div class="barra-pestanas-mentor" role="tablist" aria-label="Módulos del estudiante">
          ${pestanasHtml}
        </div>

        <div class="barra-progreso" style="margin: 0.85rem 0 1.25rem;" aria-hidden="true">
          <div class="barra-progreso-relleno" style="width: ${avanceMod.porcentaje}%;"></div>
        </div>

        <div class="seccion-bloque">
          ${bloqueEntregaHtml}
        </div>

        <div class="seccion-bloque bloque-mentor">
          <h3>Rúbrica y evaluación del mentor</h3>
          <p style="font-size: 0.88rem; color: var(--color-texto-secundario);">
            Lo que guardes aquí le aparecerá al estudiante junto a su autoevaluación en la fase Evalúa.
          </p>
          <div class="lista-rubrica-mentor">${filasRubricaMentor}</div>
        </div>

        <div class="seccion-bloque bloque-mentor">
          <h3>Clases y casillas en ${APP.escaparHtml(modulo.titulo)}</h3>
          <div class="cuadricula-mentor">
            <div>
              <h4>Clases del módulo</h4>
              <ul class="lista-casillas-mentor lista-clases-mentor">${clasesItems || '<li class="casilla-mentor-pendiente">Sin clases definidas</li>'}</ul>
            </div>
            <div>
              <h4>Ejercicios (Practica)</h4>
              <ul class="lista-casillas-mentor">${practicaItems}</ul>
            </div>
            <div>
              <h4>Requisitos (Construye)</h4>
              <ul class="lista-casillas-mentor">${reqItems}</ul>
            </div>
          </div>
        </div>

        <div class="seccion-bloque bloque-mentor">
          <h3>Reflexiones y notas por clase</h3>
          ${notaRetoHtml}
          ${notasClasesHtml}
          ${reflexionesHtml}
        </div>

        ${bloqueGuiaMentorHtml}
      </section>
    `;
  }

  function construirBloqueGuiaDesdeSupabase(modulo, guiaRemota) {
    if (!guiaRemota || !guiaRemota.mentor) {
      return `
        <details class="detalles-desplegable">
          <summary>Guía del mentor y soluciones (${APP.escaparHtml(modulo.id)})</summary>
          <p style="margin-top: 0.65rem; color: var(--color-texto-secundario);">
            Todavía no hay datos en la tabla <code>contenido_mentor</code> de Supabase para <code>${APP.escaparHtml(modulo.id)}</code>.
            Ejecuta <code>supabase/seed-contenido-mentor.sql</code> en el SQL Editor de Supabase para cargar las guías y soluciones.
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
    const solucionesHtml = (modulo.practica || [])
      .map(function (ej) {
        const sol = String(mapaSoluciones[ej.id] || "");
        if (!sol) {
          return "";
        }
        const esCodigo = sol.indexOf("\n") !== -1;
        const cuerpo = esCodigo
          ? `<div class="bloque-codigo" style="margin: 0.5rem 0 0;"><pre><code>${APP.escaparHtml(sol)}</code></pre></div>`
          : `<p>${APP.formatearTextoSeguro(sol)}</p>`;
        return `
          <li class="item-solucion-mentor">
            <strong>${APP.escaparHtml(ej.id)} · ${APP.escaparHtml(ej.titulo)} (Nivel ${ej.nivel})</strong>
            ${cuerpo}
          </li>
        `;
      })
      .join("");

    return `
      <details class="detalles-desplegable">
        <summary>Guía del mentor para ${APP.escaparHtml(modulo.id)} · ${APP.escaparHtml(modulo.titulo)}</summary>
        <div class="cuadricula-mentor" style="margin-top: 0.85rem;">
          <section class="bloque-mentor">
            <h4>Qué revisar</h4>
            <ul class="lista-check-mentor">${revisar}</ul>
          </section>
          <section class="bloque-mentor">
            <h4>Errores comunes</h4>
            <ul>${errores}</ul>
          </section>
          <section class="bloque-mentor">
            <h4>Preguntas para la revisión</h4>
            <ul>${preguntas}</ul>
          </section>
        </div>

        <details class="detalles-desplegable" style="margin-top: 0.85rem;">
          <summary>Soluciones de referencia de los ejercicios</summary>
          <ul class="lista-soluciones-mentor">${solucionesHtml}</ul>
        </details>
      </details>
    `;
  }

  // ===========================================================================
  // Render principal del panel del mentor y eventos
  // ===========================================================================

  function pintarPanel() {
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;

    if (ACCESO) {
      if (estadoSesion && estadoSesion.cargando) {
        contenedorPrincipal.innerHTML = ACCESO.construirBloqueoMentor(true);
        return;
      }
      if (!ACCESO.esMentor(estadoSesion)) {
        contenedorPrincipal.innerHTML = ACCESO.construirBloqueoMentor(false);
        return;
      }
    }

    if (datosPanel.cargandoDatos) {
      contenedorPrincipal.innerHTML = `
        <div class="miga-pan"><a class="enlace-volver" href="index.html">← Volver al inicio</a></div>
        <section class="tarjeta" aria-live="polite">
          <h1>Panel del Mentor</h1>
          <p style="margin-bottom: 0;">Cargando estudiantes, entregas y soluciones desde Supabase…</p>
        </section>
      `;
      return;
    }

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver al inicio</a>
        <button type="button" class="boton boton-sutil" id="boton-recargar-panel-mentor">Actualizar datos</button>
      </div>

      <section class="seccion-bloque" aria-labelledby="titulo-mentor">
        <h1 id="titulo-mentor">Panel del Mentor</h1>
        ${
          datosPanel.errorCarga
            ? `<div class="aviso-acuerdo-mentor" role="alert">${APP.escaparHtml(datosPanel.errorCarga)}</div>`
            : ""
        }

        ${construirResumenEntregasPendientes()}
        ${construirSeccionPendientesAprobar()}
        ${construirListaEstudiantes()}
        ${construirDetalleEstudiante()}

        <details class="detalles-desplegable" style="margin-top: 1.25rem;">
          <summary>Recordatorio rápido: cómo revisar un PR en GitHub</summary>
          <ol class="lista-reglas" style="margin-top: 0.75rem;">
            <li><strong>Comentar una línea:</strong> en <em>Files changed</em>, haz clic en <code>+</code> sobre la línea y elige <strong>Start a review</strong>.</li>
            <li><strong>Sugerir un cambio:</strong> usa el ícono de sugerencia (<code>±</code> o <code>&#96;&#96;&#96;suggestion</code>) para proponer una mejora exacta.</li>
            <li><strong>Aprobar o pedir cambios:</strong> en <strong>Finish your review</strong> elige <strong>Approve</strong> o <strong>Request changes</strong>.</li>
          </ol>
        </details>
      </section>
    `;

    conectarEventosPanel();
  }

  function conectarEventosPanel() {
    const cliente = window.SESION ? window.SESION.obtenerCliente() : null;

    // Respaldo circular si falla algún avatar
    contenedorPrincipal.querySelectorAll(".sesion-avatar[data-inicial]").forEach(function (img) {
      img.addEventListener("error", function () {
        const inicial = img.getAttribute("data-inicial") || "?";
        const marco = img.parentNode;
        if (marco) {
          marco.innerHTML = '<span class="sesion-avatar-inicial" aria-hidden="true">' + APP.escaparHtml(inicial) + "</span>";
        }
      });
    });

    const btnRecargar = document.getElementById("boton-recargar-panel-mentor");
    if (btnRecargar) {
      btnRecargar.addEventListener("click", function () {
        cargarDatosDelPanel();
      });
    }

    // Revisar entrega desde la cola superior
    contenedorPrincipal.querySelectorAll("[data-revisar-estudiante]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        estudianteSeleccionadoId = btn.getAttribute("data-revisar-estudiante");
        moduloPestanaId = btn.getAttribute("data-revisar-modulo") || "m0";
        pintarPanel();
        const detalle = document.getElementById("titulo-detalle-estudiante");
        if (detalle) {
          detalle.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    // Aprobar pendiente como estudiante
    contenedorPrincipal.querySelectorAll("[data-aprobar-usuario]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!cliente) {
          return;
        }
        const uid = btn.getAttribute("data-aprobar-usuario");
        btn.disabled = true;
        const res = await cliente.from("perfiles").update({ rol: "estudiante" }).eq("id", uid);
        const estadoEl = document.getElementById("estado-aprobacion-mentor");
        if (res.error) {
          btn.disabled = false;
          if (estadoEl) {
            estadoEl.textContent = "No se pudo aprobar la cuenta. Intenta de nuevo.";
          }
          return;
        }
        estudianteSeleccionadoId = uid;
        await cargarDatosDelPanel();
        APP.anunciar("Cuenta aprobada como estudiante.");
      });
    });

    // Ocultar pendiente solo visualmente (no borra nada en Supabase)
    contenedorPrincipal.querySelectorAll("[data-ocultar-usuario]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ocultosPendientes[btn.getAttribute("data-ocultar-usuario")] = true;
        pintarPanel();
      });
    });

    const btnMostrarOcultos = document.getElementById("boton-mostrar-ocultos");
    if (btnMostrarOcultos) {
      btnMostrarOcultos.addEventListener("click", function () {
        ocultosPendientes = {};
        pintarPanel();
      });
    }

    // Seleccionar estudiante
    contenedorPrincipal.querySelectorAll("[data-seleccionar-estudiante]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        estudianteSeleccionadoId = btn.getAttribute("data-seleccionar-estudiante");
        pintarPanel();
      });
    });

    // Cambiar pestaña de módulo m0..m7
    contenedorPrincipal.querySelectorAll("[data-pestana-modulo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        moduloPestanaId = btn.getAttribute("data-pestana-modulo");
        pintarPanel();
      });
    });

    // Guardar revisión de entrega (update en entregas)
    const formEntrega = document.getElementById("form-revision-entrega");
    if (formEntrega && cliente && estudianteSeleccionadoId) {
      formEntrega.addEventListener("submit", async function (evento) {
        evento.preventDefault();
        const estadoNuevo = document.getElementById("mentor-estado-entrega").value;
        const comentario = document.getElementById("mentor-comentario-entrega").value.trim();
        const estadoEl = document.getElementById("estado-guardar-entrega-mentor");

        if (estadoEl) {
          estadoEl.textContent = "Guardando revisión…";
        }

        const res = await cliente
          .from("entregas")
          .update({ estado: estadoNuevo, comentario_mentor: comentario || null })
          .eq("estudiante_id", estudianteSeleccionadoId)
          .eq("modulo_id", moduloPestanaId);

        if (res.error) {
          if (estadoEl) {
            estadoEl.textContent = "No pudimos guardar la revisión de la entrega. Intenta de nuevo.";
          }
          return;
        }

        await cargarDatosDelPanel();
        const nuevoEstadoEl = document.getElementById("estado-guardar-entrega-mentor");
        if (nuevoEstadoEl) {
          nuevoEstadoEl.textContent = "Revisión guardada correctamente.";
        }
        APP.anunciar("Revisión de entrega guardada.");
      });
    }

    // Guardar evaluación por criterio (upsert en evaluaciones_mentor)
    contenedorPrincipal.querySelectorAll("[data-guardar-criterio]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!cliente || !estudianteSeleccionadoId) {
          return;
        }
        const clave = btn.getAttribute("data-guardar-criterio");
        const selNivel = document.getElementById("eval-nivel-" + clave);
        const inpCom = document.getElementById("eval-comentario-" + clave);
        const estadoEl = document.getElementById("estado-criterio-" + clave);

        const nivel = selNivel ? selNivel.value : "";
        const comentario = inpCom ? inpCom.value.trim() : "";

        if (!nivel) {
          if (estadoEl) {
            estadoEl.textContent = "Elige un nivel antes de guardar.";
          }
          return;
        }

        if (estadoEl) {
          estadoEl.textContent = "Guardando evaluación…";
        }

        const res = await cliente
          .from("evaluaciones_mentor")
          .upsert(
            {
              estudiante_id: estudianteSeleccionadoId,
              modulo_id: moduloPestanaId,
              criterio: Number(clave),
              nivel: nivel,
              comentario: comentario || null
            },
            { onConflict: "estudiante_id,modulo_id,criterio" }
          );

        if (res.error) {
          if (estadoEl) {
            estadoEl.textContent = "No se pudo guardar esta evaluación. Intenta de nuevo.";
          }
          return;
        }

        if (!datosPanel.evalMentorPorEst[estudianteSeleccionadoId]) {
          datosPanel.evalMentorPorEst[estudianteSeleccionadoId] = {};
        }
        if (!datosPanel.evalMentorPorEst[estudianteSeleccionadoId][moduloPestanaId]) {
          datosPanel.evalMentorPorEst[estudianteSeleccionadoId][moduloPestanaId] = {};
        }
        datosPanel.evalMentorPorEst[estudianteSeleccionadoId][moduloPestanaId][clave] = {
          criterio: Number(clave),
          nivel: nivel,
          comentario: comentario || null
        };

        if (estadoEl) {
          estadoEl.textContent = "Evaluación guardada.";
        }
        APP.anunciar("Evaluación de criterio guardada.");
      });
    });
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

    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function () {
        sincronizarConEstadoSesion();
      });
    }
  }

  window.PANEL_MENTOR = {
    iniciar: iniciar,
    cargarDatosDelPanel: cargarDatosDelPanel
  };

  iniciar();
})();
