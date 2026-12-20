/**
 * Renderizado completo de modulo.html a partir de window.RUTA y el parámetro ?id=.
 *
 * Orden de secciones del módulo:
 * 1. Cabecera (semana, título, objetivo, horas estimadas y competencias)
 * 2. RETO (tarjeta destacada, aviso pedagógico y pista oculta en <details>)
 * 3. EXPLORA (recursos con ícono por tipo, casilla "Visto" y soporte PENDIENTE)
 * 4. DESCARGAS (tabla responsive si el módulo incluye herramientas)
 * 5. PRACTICA (ordenada por nivel 1-3 estrellas, casilla "Hecho" y pista; NUNCA muestra solucionMentor)
 * 6. CONSTRUYE (requisitos, extras opcionales, repo sugerido y entrega por PR)
 * 7. USO DE IA (dos columnas: "Puedes pedirle a la IA…" y "Todavía no le pidas…")
 * 8. REFLEXIONA (preguntas de bitácora y botón "Copiar plantilla" con fecha de hoy)
 * 9. EVALÚA (rúbrica de 4 niveles)
 */

(function () {
  const RUTA = window.RUTA;
  const PROGRESO = window.PROGRESO;
  const APP = window.APP;
  const ACCESO = window.ACCESO;

  const contenedorPrincipal = document.getElementById("contenido-principal");

  let moduloActual = null;
  let faseResaltada = "reto";
  let indiceMovilAbierto = false;
  let temporizadorCelebracion = null;
  let entregaRemotaModulo = null;
  let evaluacionesMentorModulo = {};
  let ultimoUidRemotoCargado = null;

  // ===========================================================================
  // Helpers locales cortos y claros
  // ===========================================================================

  function leerIdDesdeUrl() {
    // URLSearchParams funciona tanto en GitHub Pages como en file:///.../modulo.html?id=m0
    const parametros = new URLSearchParams(window.location.search);
    return (parametros.get("id") || "m0").trim();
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

  /**
   * Mantiene el foco de teclado en el control interactuado después de actualizar la UI.
   */
  function restaurarFoco(selector) {
    const elemento = contenedorPrincipal.querySelector(selector);
    if (elemento && typeof elemento.focus === "function") {
      elemento.focus();
    }
  }

  // ===========================================================================
  // Vistas especiales: módulo no encontrado o en preparación
  // ===========================================================================

  function pintarModuloNoEncontrado(idBuscado) {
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

  function construirNavegacionEntreModulos(modulo) {
    const indice = RUTA.modulos.findIndex(function (m) {
      return m.id === modulo.id;
    });
    const anterior = indice > 0 ? RUTA.modulos[indice - 1] : null;
    const siguiente = indice < RUTA.modulos.length - 1 ? RUTA.modulos[indice + 1] : null;

    const tarjetaAnterior = anterior
      ? `
        <a class="tarjeta-nav-modulo" href="modulo.html?id=${encodeURIComponent(anterior.id)}">
          <span class="tarjeta-nav-etiqueta">← Módulo anterior</span>
          <span class="tarjeta-nav-titulo">Semana ${APP.escaparHtml(anterior.semana)} · ${APP.escaparHtml(anterior.titulo)}</span>
        </a>
      `
      : `
        <a class="tarjeta-nav-modulo" href="index.html">
          <span class="tarjeta-nav-etiqueta">← Inicio de la ruta</span>
          <span class="tarjeta-nav-titulo">Volver al mapa de las 8 etapas</span>
        </a>
      `;

    const tarjetaSiguiente = siguiente
      ? `
        <a class="tarjeta-nav-modulo tarjeta-nav-modulo-siguiente" href="modulo.html?id=${encodeURIComponent(siguiente.id)}">
          <span class="tarjeta-nav-etiqueta">Módulo siguiente →</span>
          <span class="tarjeta-nav-titulo">Semana ${APP.escaparHtml(siguiente.semana)} · ${APP.escaparHtml(siguiente.titulo)}</span>
        </a>
      `
      : `
        <a class="tarjeta-nav-modulo tarjeta-nav-modulo-siguiente" href="competencias.html">
          <span class="tarjeta-nav-etiqueta">Cierre de la ruta →</span>
          <span class="tarjeta-nav-titulo">Revisar todas las competencias</span>
        </a>
      `;

    return `
      <nav class="nav-entre-modulos" aria-label="Navegación entre módulos">
        ${tarjetaAnterior}
        ${tarjetaSiguiente}
      </nav>
    `;
  }

  function pintarModuloEnPreparacion(modulo) {
    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver al mapa de ruta</a>
        <span class="etiqueta etiqueta-pendiente">En preparación</span>
      </div>

      <section class="encabezado-modulo" aria-labelledby="titulo-modulo">
        <div class="encabezado-modulo-top">
          <span class="modulo-semana">Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}</span>
        </div>
        <h1 id="titulo-modulo">
          <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
          ${APP.escaparHtml(modulo.titulo)}
        </h1>
        <p>${APP.escaparHtml(modulo.objetivo)}</p>
      </section>

      <section class="tarjeta">
        <h2>Las actividades de esta semana todavía se están preparando</h2>
        <p>
          Por ahora ya puedes ver su objetivo dentro del mapa de la ruta. Mientras se completan sus secciones
          en <code>data/ruta.js</code>, puedes trabajar en la
          <a class="enlace-accion" href="modulo.html?id=m0">Semana 0 · Bienvenida y entorno</a>.
        </p>
      </section>

      ${construirNavegacionEntreModulos(modulo)}
    `;
  }

  // ===========================================================================
  // Construcción de las 9 secciones en orden exacto
  // ===========================================================================

  // 1. Cabecera del módulo
  function construirSeccionCabecera(modulo, avance) {
    const chipsCompetencias = (modulo.competencias || [])
      .map(function (idComp) {
        return `
          <a class="etiqueta etiqueta-primaria" style="text-decoration: none;" href="competencias.html#${encodeURIComponent(idComp)}">
            ${APP.escaparHtml(APP.obtenerNombreCompetencia(idComp))}
          </a>
        `;
      })
      .join("");

    return `
      <section class="encabezado-modulo" aria-labelledby="titulo-modulo">
        <div class="encabezado-modulo-top">
          <span class="modulo-semana">Semana ${APP.escaparHtml(modulo.semana)} · ${APP.escaparHtml(modulo.id)}</span>
          <span class="etiqueta etiqueta-neutra">${modulo.duracionHoras} horas estimadas</span>
          <span class="etiqueta ${avance.terminado ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${avance.casillasMarcadas} de ${avance.casillasTotales} casillas (${avance.porcentaje}%)
          </span>
        </div>
        <h1 id="titulo-modulo">
          <span aria-hidden="true">${APP.escaparHtml(modulo.emoji)}</span>
          ${APP.escaparHtml(modulo.titulo)}
        </h1>
        <p>${APP.formatearTextoSeguro(modulo.objetivo)}</p>

        ${
          chipsCompetencias
            ? `<div class="lista-chips-competencias" aria-label="Competencias que trabaja este módulo">${chipsCompetencias}</div>`
            : ""
        }

        <div
          class="barra-progreso"
          role="progressbar"
          aria-label="Progreso de este módulo"
          aria-valuenow="${avance.porcentaje}"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="barra-progreso-relleno" style="width: ${avance.porcentaje}%;"></div>
        </div>
      </section>
    `;
  }

  // 2. RETO
  function construirSeccionReto(modulo, estado, completa) {
    const info = obtenerInfoFase("reto");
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
          <span class="campo-ayuda">Anota tu primera idea antes de bajar a Explora. Se guarda automáticamente.</span>
          <textarea
            id="nota-reto"
            class="campo-area"
            data-campo-reto="true"
            placeholder="Escribe aquí cómo lo abordarías con lo que sabes hoy..."
          >${APP.escaparHtml(estado.notaReto)}</textarea>
          <div class="estado-guardado" id="guardado-reto" aria-live="polite"></div>
        </div>

        <div class="item-checklist${estado.retoListo ? " item-checklist-marcado" : ""}">
          <label class="etiqueta-checkbox">
            <input type="checkbox" data-check-reto="true" ${estado.retoListo ? "checked" : ""}>
            <span class="texto-checklist">
              <strong>Ya intenté el reto antes de pasar a los videos</strong>
              <p>Marca esta casilla para registrar tu avance en la fase Reto.</p>
            </span>
          </label>
        </div>
      </section>
    `;
  }

  // 3. EXPLORA
  function construirSeccionExplora(modulo, estado, completa) {
    const info = obtenerInfoFase("explora");
    const recursos = Array.isArray(modulo.explora) ? modulo.explora : [];

    const hayConfirmados = recursos.some(function (rec) {
      return APP.esUrlWebValida(rec.url);
    });

    const listaRecursosHtml = recursos
      .map(function (rec, indice) {
        const clave = String(indice);
        const confirmado = APP.esUrlWebValida(rec.url);
        const tipoInfo = obtenerIconoTipoRecurso(rec.tipo);
        const visto = Boolean(estado.exploraVistos[clave]);

        const badgeOpcional = rec.opcional
          ? `<span class="etiqueta etiqueta-neutra">Opcional</span>`
          : `<span class="etiqueta etiqueta-primaria">Esencial</span>`;

        if (!confirmado) {
          return `
            <li class="tarjeta-recurso tarjeta-recurso-pendiente" aria-disabled="true">
              <div class="recurso-cabecera">
                <strong>
                  <span aria-hidden="true">${tipoInfo.icono}</span>
                  ${APP.formatearTextoSeguro(rec.titulo)}
                </strong>
                <div class="grupo-acciones" style="gap: 0.4rem;">
                  ${badgeOpcional}
                  <span class="etiqueta etiqueta-pendiente">Recurso por confirmar</span>
                </div>
              </div>
              <p class="recurso-meta">
                ${APP.escaparHtml(tipoInfo.etiqueta)} · Autor: ${APP.escaparHtml(rec.autor)} ·
                Duración: ${APP.escaparHtml(rec.duracion)} · Idioma: ${APP.escaparHtml(rec.idioma)}
              </p>
              <div class="recurso-pie">
                <span class="recurso-nota-pendiente">Enlace pendiente por confirmar en <code>data/ruta.js</code>.</span>
                <label class="check-inline check-inline-deshabilitado">
                  <input type="checkbox" disabled>
                  <span>Visto</span>
                </label>
              </div>
            </li>
          `;
        }

        const badgeVerificado =
          rec.verificado === false
            ? `<span class="etiqueta etiqueta-pendiente">Enlace por verificar</span>`
            : "";

        return `
          <li class="tarjeta-recurso${visto ? " item-checklist-marcado" : ""}">
            <div class="recurso-cabecera">
              <strong>
                <span aria-hidden="true">${tipoInfo.icono}</span>
                ${APP.formatearTextoSeguro(rec.titulo)}
              </strong>
              <div class="grupo-acciones" style="gap: 0.4rem;">
                ${badgeOpcional}
                <span class="etiqueta etiqueta-neutra">${APP.escaparHtml(tipoInfo.etiqueta)}</span>
                ${badgeVerificado}
              </div>
            </div>
            <p class="recurso-meta">
              Autor: ${APP.escaparHtml(rec.autor)} · Duración: ${APP.escaparHtml(rec.duracion)} ·
              Idioma: ${APP.escaparHtml(rec.idioma)}
            </p>
            <div class="recurso-pie">
              <a class="enlace-accion" href="${APP.escaparHtml(rec.url.trim())}" target="_blank" rel="noopener noreferrer">
                Abrir recurso <span class="solo-lectores">(abre en una pestaña nueva)</span>
              </a>
              <label class="check-inline">
                <input type="checkbox" data-check-explora-recurso="${clave}" ${visto ? "checked" : ""}>
                <span>Visto</span>
              </label>
            </div>
          </li>
        `;
      })
      .join("");

    // Si aún todos los enlaces están en PENDIENTE, permitimos marcar manualmente la fase revisada.
    const cierrePendienteHtml = !hayConfirmados
      ? `
        <div class="item-checklist${estado.exploraListo ? " item-checklist-marcado" : ""}">
          <label class="etiqueta-checkbox">
            <input type="checkbox" data-check-explora="true" ${estado.exploraListo ? "checked" : ""}>
            <span class="texto-checklist">
              <strong>Ya revisé los temas de esta sección (mientras se confirman los enlaces)</strong>
              <p>Cuando se agreguen las URLs confirmadas en <code>data/ruta.js</code>, podrás marcar "Visto" en cada recurso.</p>
            </span>
          </label>
        </div>
      `
      : "";

    return `
      <section id="sec-explora" class="panel-fase" data-fase-tema="explora" aria-labelledby="titulo-sec-explora">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-fase"><span aria-hidden="true">${info.icono}</span> 2 · Explora</span>
            <h2 id="titulo-sec-explora">Recursos para estudiar el tema</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Completada" : "Pendiente"}
          </span>
        </div>

        <ul class="lista-recursos">${listaRecursosHtml}</ul>
        ${cierrePendienteHtml}
      </section>
    `;
  }

  // 4. DESCARGAS (solo si el módulo tiene descargas)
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
                 Descargar <span class="solo-lectores">(abre en una pestaña nueva)</span>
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

  // 5. PRACTICA (ordenada por nivel 1..3 estrellas; NUNCA muestra solucionMentor)
  function construirSeccionPractica(modulo, estado, completa) {
    const info = obtenerInfoFase("practica");
    const ordenados = (Array.isArray(modulo.practica) ? modulo.practica : [])
      .slice()
      .sort(function (a, b) {
        return (a.nivel || 1) - (b.nivel || 1);
      });

    const ejerciciosHtml = ordenados
      .map(function (ej) {
        const hecho = Boolean(estado.practica[ej.id]);
        return `
          <li class="item-checklist${hecho ? " item-checklist-marcado" : ""}">
            <div class="texto-checklist-cabecera">
              <strong>${APP.escaparHtml(ej.titulo)}</strong>
              ${construirEstrellasNivel(ej.nivel)}
            </div>
            <p style="margin-bottom: 0.75rem;">${APP.formatearTextoSeguro(ej.enunciado)}</p>

            <div class="recurso-pie" style="margin-top: 0;">
              <label class="check-inline">
                <input type="checkbox" data-check-practica="${APP.escaparHtml(ej.id)}" ${hecho ? "checked" : ""}>
                <span>Hecho</span>
              </label>
            </div>

            ${
              ej.pista
                ? `<details class="detalles-desplegable">
                     <summary>Ver pista</summary>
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
            <h2 id="titulo-sec-practica">Ejercicios guiados por nivel</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Completada" : "Pendiente"}
          </span>
        </div>

        <p>Avanza desde 1 estrella hasta 3 estrellas antes de arrancar el proyecto. Marca <strong>Hecho</strong> cuando compruebes que te funcionó.</p>
        <ul class="lista-checklist">${ejerciciosHtml}</ul>
      </section>
    `;
  }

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

  function construirBloqueEntregaNube(modulo, estado) {
    // El formulario de entrega a Supabase aplica desde m1 hasta m7.
    if (modulo.id === "m0") {
      return "";
    }

    const sesionEstado = window.SESION ? window.SESION.obtenerEstado() : null;
    const puedeEntregar =
      sesionEstado &&
      sesionEstado.sesion &&
      sesionEstado.perfil &&
      (sesionEstado.perfil.rol === "estudiante" || sesionEstado.perfil.rol === "mentor");

    const entrega = entregaRemotaModulo;
    const urlPrActual = (entrega && entrega.url_pr) || estado.enlacePR || "";
    const urlDemoActual = (entrega && entrega.url_demo) || "";

    let bloqueEstadoHtml = "";
    if (entrega) {
      const infoEstado = APP.obtenerEstadoEntregaInfo(entrega.estado);
      bloqueEstadoHtml = `
        <div class="caja-estado-entrega">
          <div class="recurso-cabecera" style="margin-bottom: 0.35rem;">
            <strong>Estado de tu entrega:</strong>
            <span class="etiqueta ${infoEstado.clase}">${APP.escaparHtml(infoEstado.texto)}</span>
          </div>
          ${
            entrega.comentario_mentor
              ? `<p class="comentario-mentor-entrega">
                   <strong>Comentario de tu mentor:</strong> ${APP.formatearTextoSeguro(entrega.comentario_mentor)}
                 </p>`
              : `<p style="margin-bottom: 0; font-size: 0.88rem; color: var(--color-texto-secundario);">
                   Tu mentor revisará el Pull Request y dejará aquí su comentario.
                 </p>`
          }
        </div>
      `;
    }

    const textoBoton =
      entrega && entrega.estado === "cambios"
        ? "Reenviar entrega"
        : entrega
          ? "Actualizar entrega"
          : "Entregar proyecto";

    if (!puedeEntregar) {
      return `
        <div class="tarjeta" style="margin-top: 1rem;">
          <h3>Entregar proyecto</h3>
          <p style="margin-bottom: 0; color: var(--color-texto-secundario);">
            Inicia sesión con tu cuenta de GitHub aprobada para registrar aquí el enlace de tu Pull Request y tu demo.
          </p>
        </div>
      `;
    }

    return `
      <form id="formulario-entrega-modulo" class="tarjeta formulario-entrega" novalidate>
        <h3>Entregar proyecto</h3>
        <p style="font-size: 0.9rem; color: var(--color-texto-secundario);">
          Cuando abras tu Pull Request en GitHub, pega aquí los enlaces para que tu mentor reciba la entrega en su panel.
        </p>

        ${bloqueEstadoHtml}

        <div class="campo-grupo">
          <label class="campo-etiqueta" for="entrega-url-pr">
            Enlace al Pull Request (obligatorio)
          </label>
          <span class="campo-ayuda">Debe empezar por <code>https://github.com/</code> y contener <code>/pull/</code>.</span>
          <input
            id="entrega-url-pr"
            name="url_pr"
            type="url"
            class="campo-texto"
            required
            value="${APP.escaparHtml(urlPrActual)}"
            placeholder="https://github.com/tu-usuario/tu-repo/pull/1"
          >
        </div>

        <div class="campo-grupo">
          <label class="campo-etiqueta" for="entrega-url-demo">
            Enlace a la demo en GitHub Pages (opcional)
          </label>
          <span class="campo-ayuda">Si publicaste tu proyecto, pega la URL que empieza por <code>https://</code>.</span>
          <input
            id="entrega-url-demo"
            name="url_demo"
            type="url"
            class="campo-texto"
            value="${APP.escaparHtml(urlDemoActual)}"
            placeholder="https://tu-usuario.github.io/tu-repo/"
          >
        </div>

        <div class="grupo-acciones">
          <button type="submit" class="boton boton-primario" id="boton-enviar-entrega">
            ${APP.escaparHtml(textoBoton)}
          </button>
        </div>
        <div id="estado-formulario-entrega" class="estado-guardado" aria-live="polite"></div>
      </form>
    `;
  }

  // 6. CONSTRUYE
  function construirSeccionConstruye(modulo, estado, completa) {
    const info = obtenerInfoFase("construye");
    const proyecto = modulo.construye;

    const requisitosHtml = (proyecto.requisitos || [])
      .map(function (req, indice) {
        const clave = String(indice);
        const marcado = Boolean(estado.construye[clave]);
        return `
          <li class="item-checklist${marcado ? " item-checklist-marcado" : ""}">
            <label class="etiqueta-checkbox">
              <input type="checkbox" data-check-construye="${clave}" ${marcado ? "checked" : ""}>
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
                      <input type="checkbox" data-check-extra="${clave}" ${marcado ? "checked" : ""}>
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

    const entregaHtml = construirBloqueEntregaNube(modulo, estado);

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

        ${entregaHtml}
      </section>
    `;
  }

  // 7. USO DE IA EN ESTE MÓDULO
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

  // 8. REFLEXIONA
  function construirSeccionReflexiona(modulo, estado, completa) {
    const info = obtenerInfoFase("reflexiona");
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
          Al terminar tu entrega, guarda tus respuestas en tu repositorio de bitácora. Puedes redactarlas aquí
          y luego copiar la plantilla en Markdown con la fecha de hoy ya lista.
        </p>

        ${preguntasHtml}

        <div class="grupo-acciones">
          <button type="button" class="boton boton-primario" id="boton-copiar-plantilla-bitacora">
            Copiar plantilla
          </button>
          <a class="boton boton-sutil" href="bitacora.html">Ver guía de bitácora</a>
        </div>
        <div class="estado-guardado" id="estado-copiar-bitacora" aria-live="polite"></div>
      </section>
    `;
  }

  // 9. EVALÚA (rúbrica en tabla en escritorio y tarjetas apiladas en celular + resumen de PR)
  function construirSeccionEvalua(modulo, estado, completa) {
    const info = obtenerInfoFase("evalua");

    const filasRubricaHtml = (modulo.rubrica || [])
      .map(function (item, indice) {
        const claveCrit = String(indice);
        const seleccionado = estado.rubrica[claveCrit] || "";
        const nombreActual = APP.obtenerNombreNivel(seleccionado);

        const celdasNivelesHtml = APP.NIVELES_RUBRICA.map(function (nivel) {
          const activo = seleccionado === nivel.clave;
          return `
            <td class="rubrica-celda-nivel">
              <label class="celda-nivel${activo ? " celda-nivel-seleccionada" : ""}">
                <span class="celda-nivel-cabecera">
                  <input
                    type="radio"
                    name="rubrica-${claveCrit}"
                    value="${nivel.clave}"
                    data-rubrica-criterio="${claveCrit}"
                    ${activo ? "checked" : ""}
                  >
                  <span class="celda-nivel-nombre">${APP.escaparHtml(nivel.nombre)}</span>
                  <span class="celda-nivel-marca">${activo ? "✓ Elegido" : "Elegir"}</span>
                </span>
                <span class="celda-nivel-desc">${APP.formatearTextoSeguro(item.niveles[nivel.clave] || "")}</span>
              </label>
            </td>
          `;
        }).join("");

        const evalMentor = evaluacionesMentorModulo[claveCrit];
        let bloqueEvalMentorHtml = "";
        if (evalMentor && evalMentor.nivel) {
          const nombreNivelMentor = APP.obtenerNombreNivel(evalMentor.nivel);
          const comentarioTexto = evalMentor.comentario
            ? ' — "' + APP.escaparHtml(evalMentor.comentario) + '"'
            : "";
          const hayDiferencia = Boolean(seleccionado && seleccionado !== evalMentor.nivel);
          bloqueEvalMentorHtml = `
            <div class="eval-mentor-criterio">
              <span class="eval-mentor-texto">
                <strong>Tu mentor:</strong> ${APP.escaparHtml(nombreNivelMentor)}${comentarioTexto}
              </span>
              ${
                hayDiferencia
                  ? `<span class="eval-mentor-diferencia">Comparen esto en la próxima revisión</span>`
                  : ""
              }
            </div>
          `;
        }

        return `
          <tr class="rubrica-fila">
            <th scope="row" class="rubrica-celda-criterio">
              <span class="rubrica-criterio-titulo">${APP.escaparHtml(item.criterio)}</span>
              <a class="etiqueta etiqueta-primaria" style="text-decoration: none; margin-top: 0.35rem;" href="competencias.html#${encodeURIComponent(item.competencia)}">
                ${APP.escaparHtml(item.competencia.toUpperCase())}
              </a>
              <span class="rubrica-estado-actual">
                Tu nivel: <strong>${APP.escaparHtml(nombreActual)}</strong>
              </span>
              ${bloqueEvalMentorHtml}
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
            <h2 id="titulo-sec-evalua">Rúbrica por competencias</h2>
          </div>
          <span class="etiqueta ${completa ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${completa ? "Rúbrica completa" : "Pendiente"}
          </span>
        </div>

        <p>
          Haz clic en el nivel que mejor describe tus evidencias reales (commits, código, despliegue y bitácora).
          Tu elección se guarda automáticamente y actualiza tus barras en
          <a class="enlace-accion" href="competencias.html">Competencias</a>.
        </p>

        <div class="tabla-responsive">
          <table class="tabla-rubrica">
            <caption class="solo-lectores">Rúbrica de evaluación con 4 niveles por criterio</caption>
            <thead>
              <tr>
                <th scope="col">Criterio</th>
                <th scope="col">Inicial</th>
                <th scope="col">En desarrollo</th>
                <th scope="col">Logrado</th>
                <th scope="col">Destacado</th>
              </tr>
            </thead>
            <tbody>${filasRubricaHtml}</tbody>
          </table>
        </div>

        <div class="resumen-rubrica">
          <h3>Listo para entregar en GitHub</h3>
          <p style="margin-bottom: 0.85rem; font-size: 0.92rem; color: var(--color-texto-secundario);">
            Genera un bloque Markdown con tu autoevaluación y cópialo directo en la descripción de tu Pull Request.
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
  // Render principal con índice pegajoso (escritorio) / plegable (celular)
  // ===========================================================================

  function dibujarModulo() {
    const modulo = moduloActual;
    const datosProgreso = APP.obtenerEstadoProgreso();
    const estado = PROGRESO.obtenerModulo(datosProgreso, modulo.id);
    const avance = PROGRESO.calcularAvanceModulo(modulo, datosProgreso);
    const faseInfoActual = obtenerInfoFase(faseResaltada);

    const itemsIndiceHtml = APP.CICLO_FASES.map(function (fase, indice) {
      const completa = avance.estadoFases[fase.id];
      const activa = fase.id === faseResaltada;
      const clases = [
        "boton-fase",
        activa ? "boton-fase-activa" : "",
        completa ? "boton-fase-completa" : ""
      ]
        .filter(Boolean)
        .join(" ");

      return `
        <li>
          <a
            href="#sec-${fase.id}"
            class="${clases}"
            data-enlace-fase="${fase.id}"
            data-fase-tema="${fase.id}"
            aria-current="${activa ? "location" : "false"}"
          >
            <span class="boton-fase-izq">
              <span aria-hidden="true">${fase.icono}</span>
              <span>${indice + 1}. ${APP.escaparHtml(fase.nombre)}</span>
            </span>
            <span aria-hidden="true">${completa ? "✓" : ""}</span>
            <span class="solo-lectores">${completa ? "(completada)" : "(pendiente)"}</span>
          </a>
        </li>
      `;
    }).join("");

    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const bloqueDesbloqueoM0 =
      modulo.id === "m0" && ACCESO ? ACCESO.construirBloqueDesbloqueoM0(estadoSesion) : "";

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver al mapa de ruta</a>
      </div>

      ${construirSeccionCabecera(modulo, avance)}

      <div class="modulo-layout">
        <aside class="indice-fases-caja" aria-label="Índice de las 6 fases del módulo">
          <button
            type="button"
            class="indice-toggle-movil"
            id="boton-toggle-indice"
            data-fase-tema="${faseInfoActual.id}"
            aria-expanded="${indiceMovilAbierto ? "true" : "false"}"
            aria-controls="lista-indice-fases"
          >
            <span class="indice-toggle-resumen">
              <span aria-hidden="true">${faseInfoActual.icono}</span>
              <span>Ir a una fase (${avance.completadas}/${avance.total})</span>
            </span>
            <span aria-hidden="true">${indiceMovilAbierto ? "Ocultar ▴" : "Abrir ▾"}</span>
          </button>

          <div class="indice-titulo-escritorio">
            <h2>Fases del módulo</h2>
            <p>${avance.completadas} de ${avance.total} completadas</p>
          </div>

          <nav id="lista-indice-fases" class="indice-lista-contenedor" aria-label="Saltar a una fase" ${indiceMovilAbierto ? "" : "hidden"}>
            <ol class="indice-fases-lista">${itemsIndiceHtml}</ol>
          </nav>
        </aside>

        <div class="modulo-columna-contenido">
          ${construirSeccionReto(modulo, estado, avance.estadoFases.reto)}
          ${construirSeccionExplora(modulo, estado, avance.estadoFases.explora)}
          ${construirSeccionDescargas(modulo)}
          ${construirSeccionPractica(modulo, estado, avance.estadoFases.practica)}
          ${construirSeccionConstruye(modulo, estado, avance.estadoFases.construye)}
          ${construirSeccionUsoIA(modulo)}
          ${construirSeccionReflexiona(modulo, estado, avance.estadoFases.reflexiona)}
          ${construirSeccionEvalua(modulo, estado, avance.estadoFases.evalua)}
          ${bloqueDesbloqueoM0}
          ${construirNavegacionEntreModulos(modulo)}
        </div>
      </div>
    `;

    conectarEventos(modulo);
    if (ACCESO) {
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
    }
  }

  // ===========================================================================
  // Generador de plantilla Markdown de bitácora (sección 8: REFLEXIONA)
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

  /**
   * Genera el bloque Markdown listo para pegar en la descripción del Pull Request.
   */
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

  // ===========================================================================
  // Eventos interactivos
  // ===========================================================================

  /**
   * Muestra una celebración breve cuando el estudiante alcanza el 100 % de las casillas del módulo.
   * Las animaciones visuales se desactivan automáticamente si prefers-reduced-motion está activo.
   */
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
          <p>Buen trabajo. Revisa tu bitácora, la rúbrica y abre tu Pull Request para el mentor.</p>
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
  }

  function guardarConAviso(idElemento) {
    const ok = APP.guardarEstadoProgreso();
    mostrarAvisoGuardado(idElemento, ok);
  }

  function conectarEventos(modulo) {
    const datosProgreso = APP.obtenerEstadoProgreso();
    const estado = PROGRESO.obtenerModulo(datosProgreso, modulo.id);

    // Toggle del índice plegable en celular/tablet
    const botonToggle = document.getElementById("boton-toggle-indice");
    if (botonToggle) {
      botonToggle.addEventListener("click", function () {
        indiceMovilAbierto = !indiceMovilAbierto;
        dibujarModulo();
        restaurarFoco("#boton-toggle-indice");
      });
    }

    // Enlaces del índice: actualizan fase resaltada y cierran menú en celular
    contenedorPrincipal.querySelectorAll("[data-enlace-fase]").forEach(function (enlace) {
      enlace.addEventListener("click", function () {
        faseResaltada = enlace.getAttribute("data-enlace-fase");
        indiceMovilAbierto = false;
        const lista = document.getElementById("lista-indice-fases");
        const toggle = document.getElementById("boton-toggle-indice");
        if (lista && window.innerWidth < 920) {
          lista.hidden = true;
        }
        if (toggle) {
          toggle.setAttribute("aria-expanded", "false");
        }
        contenedorPrincipal.querySelectorAll("[data-enlace-fase]").forEach(function (item) {
          const coincide = item.getAttribute("data-enlace-fase") === faseResaltada;
          item.classList.toggle("boton-fase-activa", coincide);
          item.setAttribute("aria-current", coincide ? "location" : "false");
        });
      });
    });

    // Notas y casilla de RETO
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

    // Casillas "Visto" por recurso en EXPLORA
    contenedorPrincipal.querySelectorAll("[data-check-explora-recurso]").forEach(function (input) {
      input.addEventListener("change", function () {
        const clave = input.getAttribute("data-check-explora-recurso");
        actualizarCasillaYComprobarCien(
          modulo,
          function () {
            PROGRESO.registrarCasilla(datosProgreso, modulo.id, "exploraVistos", clave, input.checked);
          },
          '[data-check-explora-recurso="' + clave + '"]'
        );
      });
    });

    const checkExploraFallback = contenedorPrincipal.querySelector("[data-check-explora]");
    if (checkExploraFallback) {
      checkExploraFallback.addEventListener("change", function () {
        PROGRESO.registrarCasilla(datosProgreso, modulo.id, "exploraListo", "", checkExploraFallback.checked);
        APP.actualizarCabeceraProgreso();
        dibujarModulo();
        restaurarFoco("[data-check-explora]");
      });
    }

    // Casillas "Hecho" en PRACTICA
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

    // Requisitos y extras en CONSTRUYE
    contenedorPrincipal.querySelectorAll("[data-check-construye]").forEach(function (input) {
      input.addEventListener("change", function () {
        const clave = input.getAttribute("data-check-construye");
        actualizarCasillaYComprobarCien(
          modulo,
          function () {
            PROGRESO.registrarCasilla(datosProgreso, modulo.id, "construye", clave, input.checked);
          },
          '[data-check-construye="' + clave + '"]'
        );
      });
    });

    contenedorPrincipal.querySelectorAll("[data-check-extra]").forEach(function (input) {
      input.addEventListener("change", function () {
        const clave = input.getAttribute("data-check-extra");
        PROGRESO.registrarCasilla(datosProgreso, modulo.id, "extras", clave, input.checked);
        APP.actualizarCabeceraProgreso();
        dibujarModulo();
        restaurarFoco('[data-check-extra="' + clave + '"]');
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

    // Reflexiona + botón "Copiar plantilla"
    contenedorPrincipal.querySelectorAll("[data-campo-reflexion]").forEach(function (area) {
      area.addEventListener("input", function () {
        const clave = area.getAttribute("data-campo-reflexion");
        const ok = PROGRESO.registrarRespuesta(datosProgreso, modulo.id, "reflexiona", clave, area.value);
        mostrarAvisoGuardado("guardado-reflexion-" + clave, ok);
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

    // Evalúa: rúbrica de 4 niveles + generador de resumen para PR
    contenedorPrincipal.querySelectorAll("[data-rubrica-criterio]").forEach(function (radio) {
      radio.addEventListener("change", function () {
        const clave = radio.getAttribute("data-rubrica-criterio");
        const valor = radio.value;
        PROGRESO.registrarAutoevaluacion(datosProgreso, modulo.id, clave, valor);
        APP.actualizarCabeceraProgreso();
        dibujarModulo();
        restaurarFoco('[data-rubrica-criterio="' + clave + '"][value="' + valor + '"]');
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
  // Arranque
  // ===========================================================================

  function renderizarSegunAcceso() {
    if (!moduloActual) {
      return;
    }

    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const permitido = ACCESO ? ACCESO.puedeVerModulo(moduloActual.id, estadoSesion) : true;

    if (!permitido) {
      if (estadoSesion && estadoSesion.cargando) {
        contenedorPrincipal.innerHTML =
          '<section class="tarjeta" aria-live="polite"><h1>Verificando acceso…</h1><p style="margin-bottom:0;color:var(--color-texto-secundario);">Un momento mientras comprobamos tu sesión.</p></section>';
        return;
      }
      contenedorPrincipal.innerHTML = ACCESO.construirPantallaModuloBloqueado(moduloActual, estadoSesion);
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
      return;
    }

    if (!PROGRESO.moduloTieneContenido(moduloActual)) {
      pintarModuloEnPreparacion(moduloActual);
      return;
    }

    dibujarModulo();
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

    const [resEntregas, resEvals] = await Promise.all([
      APP.cargarEntregasUsuario(),
      APP.cargarEvaluacionesMentorModulo(moduloActual.id)
    ]);

    if (!resEntregas.error && resEntregas.data) {
      entregaRemotaModulo = resEntregas.data[moduloActual.id] || null;
    }
    if (!resEvals.error && resEvals.data) {
      evaluacionesMentorModulo = resEvals.data;
    }

    renderizarSegunAcceso();
  }

  function iniciar() {
    if (!RUTA || !Array.isArray(RUTA.modulos)) {
      return;
    }

    const idBuscado = leerIdDesdeUrl();
    const encontrado = RUTA.modulos.find(function (m) {
      return m.id === idBuscado;
    });

    if (!encontrado) {
      document.title = "Módulo no encontrado — " + RUTA.meta.titulo;
      pintarModuloNoEncontrado(idBuscado);
      return;
    }

    moduloActual = encontrado;
    document.title = "Semana " + encontrado.semana + " · " + encontrado.titulo + " — " + RUTA.meta.titulo;
    faseResaltada = "reto";

    renderizarSegunAcceso();
    cargarDatosRemotosDelModulo();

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
    iniciar: iniciar
  };

  iniciar();
})();
