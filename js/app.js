/**
 * Lógica principal de la Ruta Frontend de Vacaciones.
 *
 * Decisiones clave para que este código sirva de ejemplo a un principiante:
 * 1. Sin frameworks ni build: todo es JavaScript vanilla legible.
 * 2. Navegación con hash (#inicio, #modulo-1-git-github) para que funcione
 *    tanto en GitHub Pages como abriendo index.html directo (file://).
 * 3. Funciones cortas y nombres en español con una responsabilidad clara.
 */

(function () {
  const RUTA = window.RUTA;
  const ALMACENAMIENTO = window.ALMACENAMIENTO;

  // Referencias a zonas fijas del HTML.
  const contenedorPrincipal = document.getElementById("contenido-principal");
  const resumenAvanceCabecera = document.getElementById("resumen-avance-cabecera");
  const barraAvanceCabecera = document.getElementById("barra-avance-cabecera");
  const avisoAlmacenamiento = document.getElementById("aviso-almacenamiento");
  const anuncioAccesible = document.getElementById("anuncio-accesible");

  // Estado actual de la aplicación en memoria.
  let progreso = ALMACENAMIENTO.cargarProgreso();
  let faseActivaPorModulo = {};
  let verTodoEnModulo = false;

  // ===========================================================================
  // Utilidades de texto seguro y accesibilidad
  // ===========================================================================

  /**
   * Escapa caracteres especiales de HTML antes de insertar texto en plantillas.
   * ¿Por qué? Para evitar que caracteres como < o > rompan la página o
   * permitan inyección de código si el estudiante escribe etiquetas en sus notas.
   */
  function escaparHtml(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Convierte texto plano con marcas suaves (`codigo` y saltos de línea)
   * en HTML seguro ya escapado.
   */
  function formatearTextoSeguro(texto) {
    const seguro = escaparHtml(texto);
    return seguro
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\n/g, "<br>");
  }

  function esUrlWebValida(url) {
    if (typeof url !== "string") {
      return false;
    }
    const limpia = url.trim();
    return /^https?:\/\/.+/i.test(limpia);
  }

  function anunciar(mensaje) {
    if (!anuncioAccesible) {
      return;
    }
    // Limpiar y reescribir fuerza al lector de pantalla a anunciar mensajes repetidos.
    anuncioAccesible.textContent = "";
    window.setTimeout(function () {
      anuncioAccesible.textContent = mensaje;
    }, 30);
  }

  // ===========================================================================
  // Cálculo de avance por fase, por módulo y global
  // ===========================================================================

  function obtenerEstadoFases(modulo) {
    const datos = ALMACENAMIENTO.obtenerDatosModulo(progreso, modulo.id);

    const practicaLista = modulo.practica.ejercicios.every(function (ej) {
      return Boolean(datos.practica[ej.id]);
    });

    const construyeListo = modulo.construye.requisitos.every(function (req) {
      return Boolean(datos.construye[req.id]);
    });

    const reflexionaLista = modulo.reflexiona.preguntas.every(function (preg) {
      const respuesta = datos.reflexiones[preg.id] || "";
      return respuesta.trim().length > 0;
    });

    const evaluaLista = modulo.evalua.criterios.every(function (crit) {
      return Boolean(datos.rubrica[crit.id]);
    });

    return {
      reto: Boolean(datos.retoListo),
      explora: Boolean(datos.exploraListo),
      practica: practicaLista,
      construye: construyeListo,
      reflexiona: reflexionaLista,
      evalua: evaluaLista
    };
  }

  function calcularAvanceModulo(modulo) {
    const estadoFases = obtenerEstadoFases(modulo);
    const idsFases = Object.keys(estadoFases);
    const completadas = idsFases.filter(function (id) {
      return estadoFases[id];
    }).length;

    const porcentaje = Math.round((completadas / idsFases.length) * 100);

    return {
      estadoFases: estadoFases,
      completadas: completadas,
      total: idsFases.length,
      porcentaje: porcentaje,
      terminado: completadas === idsFases.length
    };
  }

  function calcularAvanceGlobal() {
    let fasesCompletadas = 0;
    let fasesTotales = 0;
    let modulosCompletados = 0;

    RUTA.modulos.forEach(function (modulo) {
      const avance = calcularAvanceModulo(modulo);
      fasesCompletadas += avance.completadas;
      fasesTotales += avance.total;
      if (avance.terminado) {
        modulosCompletados += 1;
      }
    });

    const porcentaje = fasesTotales > 0 ? Math.round((fasesCompletadas / fasesTotales) * 100) : 0;

    return {
      fasesCompletadas: fasesCompletadas,
      fasesTotales: fasesTotales,
      modulosCompletados: modulosCompletados,
      totalModulos: RUTA.modulos.length,
      porcentaje: porcentaje
    };
  }

  function actualizarBarraCabecera() {
    const global = calcularAvanceGlobal();
    resumenAvanceCabecera.textContent = global.porcentaje + "% completado";
    barraAvanceCabecera.style.width = global.porcentaje + "%";
  }

  function obtenerNombreNivel(nivelId) {
    const encontrado = RUTA.nivelesRubrica.find(function (nivel) {
      return nivel.id === nivelId;
    });
    return encontrado ? encontrado.nombre : "Sin evaluar";
  }

  // ===========================================================================
  // Enrutamiento con hash (#inicio, #flujo-pr, #progreso, #modulo-...)
  // ===========================================================================

  function leerRutaActual() {
    const hash = window.location.hash.replace(/^#/, "").trim();
    if (!hash || hash === "inicio") {
      return { vista: "inicio" };
    }
    if (hash === "flujo-pr") {
      return { vista: "flujo-pr" };
    }
    if (hash === "progreso") {
      return { vista: "progreso" };
    }

    const modulo = RUTA.modulos.find(function (item) {
      return item.id === hash;
    });
    if (modulo) {
      return { vista: "modulo", modulo: modulo };
    }

    return { vista: "inicio" };
  }

  function actualizarNavegacionActiva(vistaActual) {
    const enlaces = document.querySelectorAll(".nav-enlace");
    enlaces.forEach(function (enlace) {
      const destino = enlace.getAttribute("data-nav");
      if (destino === vistaActual) {
        enlace.setAttribute("aria-current", "page");
      } else {
        enlace.removeAttribute("aria-current");
      }
    });
  }

  function renderizarRutaActual(moverFoco) {
    const ruta = leerRutaActual();
    actualizarBarraCabecera();
    actualizarNavegacionActiva(ruta.vista === "modulo" ? "inicio" : ruta.vista);

    if (ruta.vista === "flujo-pr") {
      dibujarVistaFlujoPR();
    } else if (ruta.vista === "progreso") {
      dibujarVistaProgreso();
    } else if (ruta.vista === "modulo") {
      dibujarVistaModulo(ruta.modulo);
    } else {
      dibujarVistaInicio();
    }

    if (moverFoco) {
      window.scrollTo(0, 0);
      contenedorPrincipal.focus();
    }
  }

  // ===========================================================================
  // Vista 1: Portada / Mapa de ruta
  // ===========================================================================

  function dibujarVistaInicio() {
    const global = calcularAvanceGlobal();
    const siguienteModulo = encontrarSiguienteModuloPendiente();

    const tarjetasModulosHtml = RUTA.modulos
      .map(function (modulo) {
        const avance = calcularAvanceModulo(modulo);
        const claseCompletado = avance.terminado ? " tarjeta-modulo-completado" : "";
        const textoBoton = avance.completadas === 0
          ? "Empezar por el Reto"
          : avance.terminado
            ? "Revisar módulo"
            : "Continuar módulo";

        return `
          <article class="tarjeta-modulo${claseCompletado}">
            <div>
              <div class="modulo-meta">
                <span class="modulo-numero">Módulo ${modulo.numero}</span>
                <span class="etiqueta ${avance.terminado ? "etiqueta-primaria" : "etiqueta-neutra"}">
                  ${avance.terminado ? "Completado" : escaparHtml(modulo.duracionEstimada)}
                </span>
              </div>
              <h3>${escaparHtml(modulo.titulo)}</h3>
              <p class="modulo-lema">${escaparHtml(modulo.lema)}</p>
              <p class="modulo-resumen">${escaparHtml(modulo.resumen)}</p>
              <p class="modulo-proyecto-linea">
                <strong>Proyecto en GitHub:</strong> ${escaparHtml(modulo.etiquetaProyecto)}
              </p>
            </div>

            <div class="modulo-pie">
              <div>
                <div class="modulo-progreso-fila">
                  <span>Avance del ciclo</span>
                  <span>${avance.completadas} de ${avance.total} fases (${avance.porcentaje}%)</span>
                </div>
                <div class="barra-progreso" aria-hidden="true">
                  <div class="barra-progreso-relleno" style="width: ${avance.porcentaje}%;"></div>
                </div>
              </div>
              <a class="boton ${avance.terminado ? "boton-secundario" : "boton-primario"}" href="#${modulo.id}">
                ${textoBoton}
              </a>
            </div>
          </article>
        `;
      })
      .join("");

    const cicloHtml = RUTA.cicloPedagogico
      .map(function (fase, indice) {
        return `
          <li class="item-ciclo-portada">
            <strong>${indice + 1}. ${escaparHtml(fase.nombre)}</strong>
            <p>${escaparHtml(fase.resumen)}</p>
          </li>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <section class="hero" aria-labelledby="titulo-hero">
        <span class="etiqueta etiqueta-primaria">${escaparHtml(RUTA.publico)}</span>
        <h1 id="titulo-hero">${escaparHtml(RUTA.titulo)}</h1>
        <p class="hero-subtitulo">${escaparHtml(RUTA.subtitulo)}</p>
        <p class="hero-descripcion">${escaparHtml(RUTA.descripcion)}</p>

        <div class="grupo-acciones">
          <a class="boton boton-primario" href="#${siguienteModulo.id}">
            ${global.fasesCompletadas === 0 ? "Arrancar Módulo 1 (Reto)" : "Seguir en Módulo " + siguienteModulo.numero}
          </a>
          <a class="boton boton-secundario" href="#flujo-pr">
            Ver cómo entregar por Pull Request
          </a>
        </div>
      </section>

      <section class="seccion-inicio" aria-labelledby="titulo-ciclo">
        <div class="seccion-cabecera">
          <h2 id="titulo-ciclo">Cómo funciona cada módulo</h2>
          <p>Aquí no arrancas leyendo teoría infinita: primero enfrentas un reto real y cierras publicando tu proyecto en GitHub.</p>
        </div>
        <ol class="lista-ciclo-portada">
          ${cicloHtml}
        </ol>
      </section>

      <section class="seccion-inicio" aria-labelledby="titulo-modulos">
        <div class="seccion-cabecera">
          <h2 id="titulo-modulos">Los 6 módulos de tus vacaciones</h2>
          <p>Llevas ${global.modulosCompletados} de ${global.totalModulos} módulos completados (${global.fasesCompletadas} de ${global.fasesTotales} fases).</p>
        </div>
        <div class="cuadricula-modulos">
          ${tarjetasModulosHtml}
        </div>
      </section>
    `;
  }

  function encontrarSiguienteModuloPendiente() {
    const pendiente = RUTA.modulos.find(function (modulo) {
      return !calcularAvanceModulo(modulo).terminado;
    });
    return pendiente || RUTA.modulos[0];
  }

  // ===========================================================================
  // Vista 2: Detalle de un Módulo (ciclo activo de 6 fases)
  // ===========================================================================

  function dibujarVistaModulo(modulo) {
    // Cada módulo arranca por defecto en la fase "reto" (pedagogía activa).
    if (!faseActivaPorModulo[modulo.id]) {
      faseActivaPorModulo[modulo.id] = "reto";
    }

    const faseActiva = faseActivaPorModulo[modulo.id];
    const avance = calcularAvanceModulo(modulo);
    const datos = ALMACENAMIENTO.obtenerDatosModulo(progreso, modulo.id);

    const botonesFasesHtml = RUTA.cicloPedagogico
      .map(function (fase, indice) {
        const esActiva = !verTodoEnModulo && fase.id === faseActiva;
        const estaCompleta = avance.estadoFases[fase.id];
        const clases = [
          "boton-fase",
          esActiva ? "boton-fase-activa" : "",
          estaCompleta ? "boton-fase-completa" : ""
        ]
          .filter(Boolean)
          .join(" ");

        return `
          <button
            type="button"
            class="${clases}"
            data-fase="${fase.id}"
            aria-current="${esActiva ? "step" : "false"}"
          >
            <span>${indice + 1}. ${escaparHtml(fase.nombre)}</span>
            <span class="fase-estado-icono" aria-hidden="true">${estaCompleta ? "✓" : ""}</span>
            <span class="solo-lectores">${estaCompleta ? "(completada)" : "(pendiente)"}</span>
          </button>
        `;
      })
      .join("");

    const contenidoFasesHtml = verTodoEnModulo
      ? RUTA.cicloPedagogico
          .map(function (fase) {
            return construirPanelFase(modulo, fase.id, datos, avance.estadoFases[fase.id]);
          })
          .join("")
      : construirPanelFase(modulo, faseActiva, datos, avance.estadoFases[faseActiva]);

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="#inicio">← Volver al mapa de la ruta</a>
        <span class="etiqueta ${avance.terminado ? "etiqueta-primaria" : "etiqueta-neutra"}">
          ${avance.completadas} de ${avance.total} fases completadas (${avance.porcentaje}%)
        </span>
      </div>

      <section class="encabezado-modulo" aria-labelledby="titulo-modulo">
        <div class="encabezado-modulo-top">
          <span class="modulo-numero">Módulo ${modulo.numero} de ${RUTA.modulos.length}</span>
          <span class="etiqueta etiqueta-neutra">${escaparHtml(modulo.duracionEstimada)}</span>
          <span class="etiqueta etiqueta-primaria">${escaparHtml(modulo.etiquetaProyecto)}</span>
        </div>
        <h1 id="titulo-modulo">${escaparHtml(modulo.titulo)}</h1>
        <p class="modulo-lema">${escaparHtml(modulo.lema)}</p>
        <div class="barra-progreso" aria-hidden="true">
          <div class="barra-progreso-relleno" style="width: ${avance.porcentaje}%;"></div>
        </div>
      </section>

      <nav class="ciclo-nav" aria-label="Etapas del módulo ${modulo.numero}">
        <div class="ciclo-botones">
          ${botonesFasesHtml}
        </div>
      </nav>

      <div class="barra-modo-vista">
        <span>Empieza por <strong>Reto</strong> antes de leer teoría. Tu avance se guarda automáticamente.</span>
        <button type="button" class="boton boton-sutil" id="boton-alternar-vista">
          ${verTodoEnModulo ? "Ver una fase a la vez" : "Ver las 6 fases juntas"}
        </button>
      </div>

      <div id="zona-panel-fase">
        ${contenidoFasesHtml}
      </div>
    `;

    conectarEventosModulo(modulo);
  }

  function construirPanelFase(modulo, faseId, datos, estaCompleta) {
    if (faseId === "reto") {
      return construirFaseReto(modulo, datos, estaCompleta);
    }
    if (faseId === "explora") {
      return construirFaseExplora(modulo, datos, estaCompleta);
    }
    if (faseId === "practica") {
      return construirFasePractica(modulo, datos, estaCompleta);
    }
    if (faseId === "construye") {
      return construirFaseConstruye(modulo, datos, estaCompleta);
    }
    if (faseId === "reflexiona") {
      return construirFaseReflexiona(modulo, datos, estaCompleta);
    }
    return construirFaseEvalua(modulo, datos, estaCompleta);
  }

  function construirPieNavegacionFase(modulo, faseId) {
    if (verTodoEnModulo) {
      return "";
    }

    const indice = RUTA.cicloPedagogico.findIndex(function (f) {
      return f.id === faseId;
    });

    const anterior = indice > 0 ? RUTA.cicloPedagogico[indice - 1] : null;
    const siguiente = indice < RUTA.cicloPedagogico.length - 1 ? RUTA.cicloPedagogico[indice + 1] : null;
    const moduloSiguiente = RUTA.modulos.find(function (m) {
      return m.numero === modulo.numero + 1;
    });

    const botonAnterior = anterior
      ? `<button type="button" class="boton boton-sutil" data-ir-fase="${anterior.id}">← Volver a ${escaparHtml(anterior.nombre)}</button>`
      : `<a class="boton boton-sutil" href="#inicio">← Volver a la ruta</a>`;

    const botonSiguiente = siguiente
      ? `<button type="button" class="boton boton-primario" data-ir-fase="${siguiente.id}">Seguir a ${escaparHtml(siguiente.nombre)} →</button>`
      : moduloSiguiente
        ? `<a class="boton boton-primario" href="#${moduloSiguiente.id}">Ir al Módulo ${moduloSiguiente.numero}: ${escaparHtml(moduloSiguiente.titulo)} →</a>`
        : `<a class="boton boton-primario" href="#progreso">Ver resumen final de tu ruta →</a>`;

    return `
      <div class="navegacion-fases">
        ${botonAnterior}
        ${botonSiguiente}
      </div>
    `;
  }

  function construirFaseReto(modulo, datos, estaCompleta) {
    const reto = modulo.reto;
    return `
      <section class="panel-fase panel-fase-reto" aria-labelledby="titulo-fase-reto-${modulo.numero}">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-reto">Fase 1 · Reto antes de la teoría</span>
            <h2 id="titulo-fase-reto-${modulo.numero}">${formatearTextoSeguro(reto.titulo)}</h2>
          </div>
          <span class="etiqueta ${estaCompleta ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${estaCompleta ? "Fase completada" : "Pendiente"}
          </span>
        </div>

        <div class="caja-reto-escenario">
          <h3>El problema que vas a resolver</h3>
          <p>${formatearTextoSeguro(reto.escenario)}</p>
          <p><strong>Tu reto ahora:</strong> ${formatearTextoSeguro(reto.preguntaGuia)}</p>
        </div>

        <div class="caja-pista">
          <strong>Pista:</strong> ${formatearTextoSeguro(reto.pista)}
        </div>

        <div class="campo-grupo">
          <label class="campo-etiqueta" for="nota-reto-${modulo.id}">
            Tus ideas iniciales antes de ver la teoría
          </label>
          <span class="campo-ayuda">
            Se guarda en tu navegador automáticamente. Luego podrás comparar esto con lo que aprendas.
          </span>
          <textarea
            id="nota-reto-${modulo.id}"
            class="campo-area"
            data-campo-reto="true"
            placeholder="Escribe aquí cómo lo resolverías hoy con lo que sabes..."
          >${escaparHtml(datos.notaReto)}</textarea>
          <div class="estado-guardado" id="guardado-reto-${modulo.id}" aria-live="polite"></div>
        </div>

        <div class="item-checklist${datos.retoListo ? " item-checklist-marcado" : ""}">
          <label class="etiqueta-checkbox">
            <input type="checkbox" data-check-reto="true" ${datos.retoListo ? "checked" : ""}>
            <span class="texto-checklist">
              <strong>Ya pensé y anoté mi primer enfoque para el reto</strong>
              <span>Cuando marques esta casilla, pasa a la fase Explora para contrastar tu idea.</span>
            </span>
          </label>
        </div>

        ${construirPieNavegacionFase(modulo, "reto")}
      </section>
    `;
  }

  function construirFaseExplora(modulo, datos, estaCompleta) {
    const explora = modulo.explora;

    const conceptosHtml = explora.conceptos
      .map(function (concepto) {
        return `
          <article class="tarjeta-concepto">
            <h3>${formatearTextoSeguro(concepto.titulo)}</h3>
            <p>${formatearTextoSeguro(concepto.explicacion)}</p>
          </article>
        `;
      })
      .join("");

    const recursosHtml = explora.recursos
      .map(function (recurso) {
        const esConfirmado = esUrlWebValida(recurso.url);

        if (!esConfirmado) {
          return `
            <li class="tarjeta-recurso tarjeta-recurso-pendiente">
              <div class="recurso-cabecera">
                <strong>${formatearTextoSeguro(recurso.titulo)}</strong>
                <span class="etiqueta etiqueta-pendiente">Recurso por confirmar</span>
              </div>
              <p>${formatearTextoSeguro(recurso.descripcion)}</p>
              <p class="recurso-nota-pendiente">
                Tipo: ${escaparHtml(recurso.tipo)} · Enlace pendiente de confirmar por tu mentor en <code>data/ruta.js</code>.
              </p>
            </li>
          `;
        }

        return `
          <li class="tarjeta-recurso">
            <div class="recurso-cabecera">
              <strong>${formatearTextoSeguro(recurso.titulo)}</strong>
              <span class="etiqueta etiqueta-primaria">${escaparHtml(recurso.tipo)}</span>
            </div>
            <p>${formatearTextoSeguro(recurso.descripcion)}</p>
            <a class="recurso-enlace" href="${escaparHtml(recurso.url)}" target="_blank" rel="noopener noreferrer">
              Abrir recurso <span class="solo-lectores">(abre en una pestaña nueva)</span>
            </a>
          </li>
        `;
      })
      .join("");

    return `
      <section class="panel-fase" aria-labelledby="titulo-fase-explora-${modulo.numero}">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-neutra">Fase 2 · Explora</span>
            <h2 id="titulo-fase-explora-${modulo.numero}">Ideas clave para resolver el reto</h2>
          </div>
          <span class="etiqueta ${estaCompleta ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${estaCompleta ? "Fase completada" : "Pendiente"}
          </span>
        </div>

        <p>${formatearTextoSeguro(explora.introduccion)}</p>

        <div class="lista-conceptos">
          ${conceptosHtml}
        </div>

        <div class="bloque-codigo">
          <div class="bloque-codigo-titulo">${escaparHtml(explora.codigoEjemplo.titulo)}</div>
          <pre><code>${escaparHtml(explora.codigoEjemplo.codigo)}</code></pre>
        </div>

        <h3>Recursos recomendados</h3>
        <ul class="lista-recursos">
          ${recursosHtml}
        </ul>

        <div class="item-checklist${datos.exploraListo ? " item-checklist-marcado" : ""}" style="margin-top: 1.25rem;">
          <label class="etiqueta-checkbox">
            <input type="checkbox" data-check-explora="true" ${datos.exploraListo ? "checked" : ""}>
            <span class="texto-checklist">
              <strong>Ya revisé los conceptos clave y el ejemplo de código</strong>
              <span>Ahora sí, pasa a ensuciarte las manos en Practica.</span>
            </span>
          </label>
        </div>

        ${construirPieNavegacionFase(modulo, "explora")}
      </section>
    `;
  }

  function construirFasePractica(modulo, datos, estaCompleta) {
    const ejerciciosHtml = modulo.practica.ejercicios
      .map(function (ej, indice) {
        const marcado = Boolean(datos.practica[ej.id]);
        return `
          <li class="item-checklist${marcado ? " item-checklist-marcado" : ""}">
            <label class="etiqueta-checkbox">
              <input type="checkbox" data-check-practica="${ej.id}" ${marcado ? "checked" : ""}>
              <span class="texto-checklist">
                <strong>Ejercicio ${indice + 1}: ${formatearTextoSeguro(ej.titulo)}</strong>
                <span>${formatearTextoSeguro(ej.detalle)}</span>
              </span>
            </label>
          </li>
        `;
      })
      .join("");

    return `
      <section class="panel-fase" aria-labelledby="titulo-fase-practica-${modulo.numero}">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-neutra">Fase 3 · Practica</span>
            <h2 id="titulo-fase-practica-${modulo.numero}">Ejercicios cortos antes del proyecto</h2>
          </div>
          <span class="etiqueta ${estaCompleta ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${estaCompleta ? "Fase completada" : "Pendiente"}
          </span>
        </div>

        <p>${formatearTextoSeguro(modulo.practica.introduccion)}</p>

        <ul class="lista-checklist">
          ${ejerciciosHtml}
        </ul>

        ${construirPieNavegacionFase(modulo, "practica")}
      </section>
    `;
  }

  function construirFaseConstruye(modulo, datos, estaCompleta) {
    const proyecto = modulo.construye;

    const requisitosHtml = proyecto.requisitos
      .map(function (req) {
        const marcado = Boolean(datos.construye[req.id]);
        return `
          <li class="item-checklist${marcado ? " item-checklist-marcado" : ""}">
            <label class="etiqueta-checkbox">
              <input type="checkbox" data-check-construye="${req.id}" ${marcado ? "checked" : ""}>
              <span class="texto-checklist">
                <span>${formatearTextoSeguro(req.texto)}</span>
              </span>
            </label>
          </li>
        `;
      })
      .join("");

    const pasosPrResumen = RUTA.flujoPR.pasos
      .map(function (paso) {
        return `<li><strong>${escaparHtml(paso.titulo)}:</strong> ${formatearTextoSeguro(paso.detalle)}</li>`;
      })
      .join("");

    const enlacePrSeguro = esUrlWebValida(datos.enlacePR)
      ? `<p style="margin-top: 0.5rem; margin-bottom: 0;"><a class="recurso-enlace" href="${escaparHtml(datos.enlacePR.trim())}" target="_blank" rel="noopener noreferrer">Abrir tu Pull Request guardado <span class="solo-lectores">(abre en una pestaña nueva)</span></a></p>`
      : "";

    return `
      <section class="panel-fase" aria-labelledby="titulo-fase-construye-${modulo.numero}">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-primaria">Fase 4 · Construye</span>
            <h2 id="titulo-fase-construye-${modulo.numero}">${escaparHtml(proyecto.titulo)}</h2>
          </div>
          <span class="etiqueta ${estaCompleta ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${estaCompleta ? "Requisitos listos" : "En progreso"}
          </span>
        </div>

        <p>${formatearTextoSeguro(proyecto.descripcion)}</p>

        <div class="caja-entregable">
          <h3>Qué entregas a tu mentor</h3>
          <p style="margin-bottom: 0;">${formatearTextoSeguro(proyecto.entregable)}</p>
        </div>

        <h3>Lista de verificación antes de abrir el Pull Request</h3>
        <ul class="lista-checklist">
          ${requisitosHtml}
        </ul>

        <div class="campo-grupo">
          <label class="campo-etiqueta" for="enlace-pr-${modulo.id}">
            Enlace a tu Pull Request en GitHub (opcional para tu registro)
          </label>
          <span class="campo-ayuda">
            Cuando abras tu PR en GitHub, pega aquí la URL para tener todas tus entregas a la mano.
          </span>
          <input
            id="enlace-pr-${modulo.id}"
            type="url"
            class="campo-texto"
            data-campo-pr="true"
            value="${escaparHtml(datos.enlacePR)}"
            placeholder="https://github.com/tu-usuario/tu-repositorio/pull/1"
          >
          <div class="estado-guardado" id="guardado-pr-${modulo.id}" aria-live="polite"></div>
          ${enlacePrSeguro}
        </div>

        <details class="detalles-pr">
          <summary>Recordatorio rápido: cómo entregar este proyecto por Pull Request</summary>
          <ol style="margin-top: 0.75rem; padding-left: 1.25rem;">
            ${pasosPrResumen}
          </ol>
        </details>

        ${construirPieNavegacionFase(modulo, "construye")}
      </section>
    `;
  }

  function construirFaseReflexiona(modulo, datos, estaCompleta) {
    const preguntasHtml = modulo.reflexiona.preguntas
      .map(function (preg, indice) {
        const valor = datos.reflexiones[preg.id] || "";
        return `
          <div class="campo-grupo">
            <label class="campo-etiqueta" for="reflexion-${preg.id}">
              ${indice + 1}. ${formatearTextoSeguro(preg.texto)}
            </label>
            <textarea
              id="reflexion-${preg.id}"
              class="campo-area"
              data-campo-reflexion="${preg.id}"
              placeholder="Escribe tu reflexión con tus propias palabras..."
            >${escaparHtml(valor)}</textarea>
            <div class="estado-guardado" id="guardado-reflexion-${preg.id}" aria-live="polite"></div>
          </div>
        `;
      })
      .join("");

    return `
      <section class="panel-fase" aria-labelledby="titulo-fase-reflexiona-${modulo.numero}">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-neutra">Fase 5 · Reflexiona</span>
            <h2 id="titulo-fase-reflexiona-${modulo.numero}">Consolida lo que aprendiste</h2>
          </div>
          <span class="etiqueta ${estaCompleta ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${estaCompleta ? "Fase completada" : "Pendiente"}
          </span>
        </div>

        <p>
          Escribir lo que te costó y cómo lo resolviste te ayuda a fijar el aprendizaje y te sirve para
          redactar una excelente descripción en tu Pull Request.
        </p>

        ${preguntasHtml}

        ${construirPieNavegacionFase(modulo, "reflexiona")}
      </section>
    `;
  }

  function construirFaseEvalua(modulo, datos, estaCompleta) {
    const criteriosHtml = modulo.evalua.criterios
      .map(function (criterio) {
        const seleccionado = datos.rubrica[criterio.id] || "";

        const opcionesHtml = RUTA.nivelesRubrica
          .map(function (nivel) {
            const activo = seleccionado === nivel.id;
            const descripcion = criterio.niveles[nivel.id];
            return `
              <label class="opcion-nivel${activo ? " opcion-nivel-seleccionada" : ""}">
                <input
                  type="radio"
                  name="rubrica-${criterio.id}"
                  value="${nivel.id}"
                  data-rubrica-criterio="${criterio.id}"
                  ${activo ? "checked" : ""}
                >
                <span>
                  <span class="opcion-nivel-titulo">${escaparHtml(nivel.nombre)}</span>
                  <span class="opcion-nivel-desc">${formatearTextoSeguro(descripcion)}</span>
                </span>
              </label>
            `;
          })
          .join("");

        return `
          <fieldset class="criterio-rubrica">
            <legend>${escaparHtml(criterio.nombre)}</legend>
            <p class="criterio-evidencia">
              <strong>Evidencia a revisar:</strong> ${formatearTextoSeguro(criterio.evidencia)}
            </p>
            <div class="niveles-grid">
              ${opcionesHtml}
            </div>
          </fieldset>
        `;
      })
      .join("");

    const resumenSeleccion = modulo.evalua.criterios
      .map(function (criterio) {
        const nivel = obtenerNombreNivel(datos.rubrica[criterio.id]);
        return `<li><strong>${escaparHtml(criterio.nombre)}:</strong> ${escaparHtml(nivel)}</li>`;
      })
      .join("");

    return `
      <section class="panel-fase" aria-labelledby="titulo-fase-evalua-${modulo.numero}">
        <div class="fase-encabezado">
          <div>
            <span class="etiqueta etiqueta-primaria">Fase 6 · Evalúa</span>
            <h2 id="titulo-fase-evalua-${modulo.numero}">Rúbrica por competencias (basada en evidencias)</h2>
          </div>
          <span class="etiqueta ${estaCompleta ? "etiqueta-primaria" : "etiqueta-neutra"}">
            ${estaCompleta ? "Rúbrica completa" : "Faltan criterios"}
          </span>
        </div>

        <p>${formatearTextoSeguro(modulo.evalua.introduccion)}</p>

        ${criteriosHtml}

        <div class="resumen-rubrica">
          <h3>Resumen listo para pegar en tu Pull Request</h3>
          <ul style="margin-top: 0.5rem; margin-bottom: 1rem;">
            ${resumenSeleccion}
          </ul>
          <div class="grupo-acciones">
            <button type="button" class="boton boton-secundario" id="boton-copiar-pr-${modulo.id}" data-copiar-resumen="true">
              Copiar resumen en Markdown para mi PR
            </button>
            <span class="estado-guardado" id="estado-copiado-${modulo.id}" aria-live="polite"></span>
          </div>
        </div>

        ${construirPieNavegacionFase(modulo, "evalua")}
      </section>
    `;
  }

  // ===========================================================================
  // Eventos interactivos dentro de un módulo
  // ===========================================================================

  function conectarEventosModulo(modulo) {
    const datos = ALMACENAMIENTO.obtenerDatosModulo(progreso, modulo.id);

    // 1. Cambio de fase desde la barra superior o botones Anterior/Siguiente.
    contenedorPrincipal.querySelectorAll("[data-fase], [data-ir-fase]").forEach(function (boton) {
      boton.addEventListener("click", function () {
        const desdeBarra = boton.hasAttribute("data-fase");
        const nuevaFase = boton.getAttribute("data-fase") || boton.getAttribute("data-ir-fase");
        verTodoEnModulo = false;
        faseActivaPorModulo[modulo.id] = nuevaFase;
        dibujarVistaModulo(modulo);

        const faseInfo = RUTA.cicloPedagogico.find(function (f) {
          return f.id === nuevaFase;
        });
        anunciar("Cambiaste a la fase " + (faseInfo ? faseInfo.nombre : nuevaFase));

        if (desdeBarra) {
          restaurarFoco('[data-fase="' + nuevaFase + '"]');
        } else {
          const zonaPanel = document.getElementById("zona-panel-fase");
          if (zonaPanel) {
            zonaPanel.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          restaurarFoco('[data-fase="' + nuevaFase + '"]');
        }
      });
    });

    // 2. Alternar entre una fase a la vez y las 6 fases juntas.
    const botonAlternar = document.getElementById("boton-alternar-vista");
    if (botonAlternar) {
      botonAlternar.addEventListener("click", function () {
        verTodoEnModulo = !verTodoEnModulo;
        dibujarVistaModulo(modulo);
        restaurarFoco("#boton-alternar-vista");
        anunciar(verTodoEnModulo ? "Mostrando las 6 fases juntas" : "Mostrando una fase a la vez");
      });
    }

    // 3. Notas y checkbox del Reto.
    const campoReto = contenedorPrincipal.querySelector("[data-campo-reto]");
    if (campoReto) {
      campoReto.addEventListener("input", function () {
        datos.notaReto = campoReto.value;
        guardarYMostrarEstado("guardado-reto-" + modulo.id);
      });
    }

    const checkReto = contenedorPrincipal.querySelector("[data-check-reto]");
    if (checkReto) {
      checkReto.addEventListener("change", function () {
        datos.retoListo = checkReto.checked;
        ALMACENAMIENTO.guardarProgreso(progreso);
        actualizarBarraCabecera();
        dibujarVistaModulo(modulo);
        restaurarFoco("[data-check-reto]");
      });
    }

    // 4. Checkbox de Explora.
    const checkExplora = contenedorPrincipal.querySelector("[data-check-explora]");
    if (checkExplora) {
      checkExplora.addEventListener("change", function () {
        datos.exploraListo = checkExplora.checked;
        ALMACENAMIENTO.guardarProgreso(progreso);
        actualizarBarraCabecera();
        dibujarVistaModulo(modulo);
        restaurarFoco("[data-check-explora]");
      });
    }

    // 5. Checkboxes de Practica.
    contenedorPrincipal.querySelectorAll("[data-check-practica]").forEach(function (input) {
      input.addEventListener("change", function () {
        const id = input.getAttribute("data-check-practica");
        datos.practica[id] = input.checked;
        ALMACENAMIENTO.guardarProgreso(progreso);
        actualizarBarraCabecera();
        dibujarVistaModulo(modulo);
        restaurarFoco('[data-check-practica="' + id + '"]');
      });
    });

    // 6. Checkboxes de Construye + campo de URL del Pull Request.
    contenedorPrincipal.querySelectorAll("[data-check-construye]").forEach(function (input) {
      input.addEventListener("change", function () {
        const id = input.getAttribute("data-check-construye");
        datos.construye[id] = input.checked;
        ALMACENAMIENTO.guardarProgreso(progreso);
        actualizarBarraCabecera();
        dibujarVistaModulo(modulo);
        restaurarFoco('[data-check-construye="' + id + '"]');
      });
    });

    const campoPR = contenedorPrincipal.querySelector("[data-campo-pr]");
    if (campoPR) {
      campoPR.addEventListener("input", function () {
        datos.enlacePR = campoPR.value;
        guardarYMostrarEstado("guardado-pr-" + modulo.id);
      });
    }

    // 7. Textareas de Reflexiona.
    contenedorPrincipal.querySelectorAll("[data-campo-reflexion]").forEach(function (area) {
      area.addEventListener("input", function () {
        const id = area.getAttribute("data-campo-reflexion");
        datos.reflexiones[id] = area.value;
        guardarYMostrarEstado("guardado-reflexion-" + id);
        actualizarBarraCabecera();
      });
    });

    // 8. Radio buttons de la Rúbrica de 4 niveles.
    contenedorPrincipal.querySelectorAll("[data-rubrica-criterio]").forEach(function (radio) {
      radio.addEventListener("change", function () {
        const criterioId = radio.getAttribute("data-rubrica-criterio");
        const valorNivel = radio.value;
        datos.rubrica[criterioId] = valorNivel;
        ALMACENAMIENTO.guardarProgreso(progreso);
        actualizarBarraCabecera();
        dibujarVistaModulo(modulo);
        restaurarFoco('[data-rubrica-criterio="' + criterioId + '"][value="' + valorNivel + '"]');
      });
    });

    // 9. Botón para copiar el resumen en Markdown para pegar en el PR de GitHub.
    const botonCopiar = contenedorPrincipal.querySelector("[data-copiar-resumen]");
    if (botonCopiar) {
      botonCopiar.addEventListener("click", function () {
        const resumenMd = generarResumenMarkdownPR(modulo, datos);
        copiarTextoAlPortapapeles(resumenMd, "estado-copiado-" + modulo.id);
      });
    }
  }

  /**
   * Devuelve el foco de teclado al control que activó un redibujado del DOM.
   * ¿Por qué? Para que quien navega con teclado no pierda su lugar en la página.
   */
  function restaurarFoco(selector) {
    const elemento = contenedorPrincipal.querySelector(selector);
    if (elemento && typeof elemento.focus === "function") {
      elemento.focus();
    }
  }

  function guardarYMostrarEstado(idElementoEstado) {
    const guardado = ALMACENAMIENTO.guardarProgreso(progreso);
    const elemento = document.getElementById(idElementoEstado);
    if (elemento) {
      elemento.textContent = guardado ? "Guardado en tu navegador" : "Guardado solo durante esta sesión";
    }
  }

  function generarResumenMarkdownPR(modulo, datos) {
    const lineas = [];
    lineas.push("## Entrega: Módulo " + modulo.numero + " — " + modulo.titulo);
    lineas.push("");
    lineas.push("**Proyecto:** " + modulo.construye.titulo);
    lineas.push("");
    lineas.push("### Requisitos verificados");

    modulo.construye.requisitos.forEach(function (req) {
      const marca = datos.construye[req.id] ? "x" : " ";
      lineas.push("- [" + marca + "] " + req.texto);
    });

    lineas.push("");
    lineas.push("### Mi reflexión");
    modulo.reflexiona.preguntas.forEach(function (preg) {
      const resp = (datos.reflexiones[preg.id] || "").trim() || "(Por completar)";
      lineas.push("- **" + preg.texto + "** " + resp);
    });

    lineas.push("");
    lineas.push("### Autoevaluación según rúbrica");
    modulo.evalua.criterios.forEach(function (crit) {
      lineas.push("- **" + crit.nombre + ":** " + obtenerNombreNivel(datos.rubrica[crit.id]));
    });

    return lineas.join("\n");
  }

  /**
   * Copia texto intentando primero la API moderna y, si falla (común en file://),
   * usa un textarea temporal como respaldo para que nunca deje de funcionar.
   */
  function copiarTextoAlPortapapeles(texto, idEstado) {
    const elementoEstado = document.getElementById(idEstado);

    function avisarExito() {
      if (elementoEstado) {
        elementoEstado.textContent = "Resumen copiado. Pégalo directo en tu Pull Request de GitHub.";
      }
      anunciar("Resumen copiado al portapapeles");
    }

    function copiarConRespaldo() {
      try {
        const temporal = document.createElement("textarea");
        temporal.value = texto;
        temporal.setAttribute("readonly", "");
        temporal.style.position = "absolute";
        temporal.style.left = "-9999px";
        document.body.appendChild(temporal);
        temporal.select();
        document.execCommand("copy");
        document.body.removeChild(temporal);
        avisarExito();
      } catch (error) {
        if (elementoEstado) {
          elementoEstado.textContent = "No se pudo copiar automáticamente en este navegador.";
        }
      }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(texto).then(avisarExito).catch(copiarConRespaldo);
    } else {
      copiarConRespaldo();
    }
  }

  // ===========================================================================
  // Vista 3: Guía de entregas por Pull Request
  // ===========================================================================

  function dibujarVistaFlujoPR() {
    const pasosHtml = RUTA.flujoPR.pasos
      .map(function (paso) {
        return `
          <li class="paso-pr">
            <h2>${escaparHtml(paso.titulo)}</h2>
            <p>${formatearTextoSeguro(paso.detalle)}</p>
          </li>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="#inicio">← Volver al mapa de la ruta</a>
      </div>

      <section class="tarjeta" aria-labelledby="titulo-pr">
        <span class="etiqueta etiqueta-primaria">Flujo profesional de trabajo</span>
        <h1 id="titulo-pr" style="margin-top: 0.6rem;">${escaparHtml(RUTA.flujoPR.titulo)}</h1>
        <p>${formatearTextoSeguro(RUTA.flujoPR.introduccion)}</p>

        <ol class="lista-pasos-pr">
          ${pasosHtml}
        </ol>

        <div class="bloque-codigo" style="margin-top: 1.5rem;">
          <div class="bloque-codigo-titulo">Plantilla sugerida para describir tu Pull Request</div>
          <pre><code>## ¿Qué construí en este módulo?
Describe en 2 o 3 líneas el proyecto y qué problema resuelve.

## Enlace en vivo (GitHub Pages)
Pega aquí el enlace publicado (si aplica en este módulo).

## ¿Qué aprendí o qué me costó más?
Puedes usar el botón "Copiar resumen en Markdown" en la fase Evalúa de cada módulo.

## Dudas para mi mentor
¿Hay alguna parte del código que quieras que revise con más detalle?</code></pre>
        </div>
      </section>
    `;
  }

  // ===========================================================================
  // Vista 4: Mi progreso global y reinicio seguro
  // ===========================================================================

  function dibujarVistaProgreso() {
    const global = calcularAvanceGlobal();

    const filasModulosHtml = RUTA.modulos
      .map(function (modulo) {
        const avance = calcularAvanceModulo(modulo);
        const datos = ALMACENAMIENTO.obtenerDatosModulo(progreso, modulo.id);
        const nivelesResumen = modulo.evalua.criterios
          .map(function (crit) {
            return crit.nombre + ": " + obtenerNombreNivel(datos.rubrica[crit.id]);
          })
          .join(" · ");

        const prHtml = esUrlWebValida(datos.enlacePR)
          ? `<a class="recurso-enlace" href="${escaparHtml(datos.enlacePR.trim())}" target="_blank" rel="noopener noreferrer">Ver PR guardado</a>`
          : `<span>Sin enlace de PR guardado aún</span>`;

        return `
          <article class="fila-progreso-modulo">
            <div>
              <h3>Módulo ${modulo.numero}: ${escaparHtml(modulo.titulo)}</h3>
              <p style="margin-bottom: 0.35rem; font-size: 0.9rem; color: var(--color-texto-secundario);">
                ${avance.completadas} de ${avance.total} fases (${avance.porcentaje}%) · ${prHtml}
              </p>
              <p style="margin-bottom: 0; font-size: 0.85rem; color: var(--color-texto-secundario);">
                ${escaparHtml(nivelesResumen)}
              </p>
            </div>
            <a class="boton boton-secundario" href="#${modulo.id}">Abrir módulo</a>
          </article>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="#inicio">← Volver al mapa de la ruta</a>
      </div>

      <section aria-labelledby="titulo-progreso">
        <h1 id="titulo-progreso">Mi progreso en la ruta</h1>
        <p>
          Todo tu avance se guarda localmente en este navegador. Aquí ves tu panorama completo antes de
          conversar con tu mentor.
        </p>

        <div class="resumen-metricas">
          <div class="metrica">
            <span class="metrica-valor">${global.porcentaje}%</span>
            <span class="metrica-etiqueta">Avance total de la guía</span>
          </div>
          <div class="metrica">
            <span class="metrica-valor">${global.modulosCompletados} / ${global.totalModulos}</span>
            <span class="metrica-etiqueta">Módulos completados</span>
          </div>
          <div class="metrica">
            <span class="metrica-valor">${global.fasesCompletadas} / ${global.fasesTotales}</span>
            <span class="metrica-etiqueta">Fases completadas</span>
          </div>
        </div>

        <div class="tabla-progreso-lista">
          ${filasModulosHtml}
        </div>

        <section class="tarjeta" aria-labelledby="titulo-zona-reinicio">
          <h2 id="titulo-zona-reinicio">Reiniciar avance en este navegador</h2>
          <p>
            Si quieres empezar la ruta desde cero en este computador o celular, puedes borrar las casillas,
            notas y autoevaluaciones guardadas localmente (esto no borra nada de tu cuenta de GitHub).
          </p>
          <button type="button" class="boton boton-peligro" id="boton-pedir-reinicio">
            Borrar mi progreso guardado
          </button>

          <div id="caja-confirmar-reinicio" class="confirmacion-reinicio" hidden>
            <p><strong>¿Seguro que quieres borrar todo tu progreso guardado?</strong> Esta acción no se puede deshacer.</p>
            <div class="grupo-acciones">
              <button type="button" class="boton boton-peligro" id="boton-confirmar-reinicio">
                Sí, borrar todo
              </button>
              <button type="button" class="boton boton-sutil" id="boton-cancelar-reinicio">
                Cancelar
              </button>
            </div>
          </div>
        </section>
      </section>
    `;

    conectarEventosProgreso();
  }

  function conectarEventosProgreso() {
    const botonPedir = document.getElementById("boton-pedir-reinicio");
    const cajaConfirmar = document.getElementById("caja-confirmar-reinicio");
    const botonConfirmar = document.getElementById("boton-confirmar-reinicio");
    const botonCancelar = document.getElementById("boton-cancelar-reinicio");

    if (botonPedir && cajaConfirmar) {
      botonPedir.addEventListener("click", function () {
        cajaConfirmar.hidden = false;
        botonCancelar.focus();
      });
    }

    if (botonCancelar && cajaConfirmar && botonPedir) {
      botonCancelar.addEventListener("click", function () {
        cajaConfirmar.hidden = true;
        botonPedir.focus();
      });
    }

    if (botonConfirmar) {
      botonConfirmar.addEventListener("click", function () {
        progreso = ALMACENAMIENTO.reiniciarProgreso();
        faseActivaPorModulo = {};
        actualizarBarraCabecera();
        dibujarVistaProgreso();
        anunciar("Tu progreso guardado fue reiniciado.");
      });
    }
  }

  // ===========================================================================
  // Arranque de la aplicación
  // ===========================================================================

  function iniciarAplicacion() {
    if (!RUTA || !Array.isArray(RUTA.modulos)) {
      contenedorPrincipal.innerHTML =
        "<section class='tarjeta'><h1>No se pudo cargar la ruta</h1><p>Verifica que el archivo <code>data/ruta.js</code> esté en su carpeta.</p></section>";
      return;
    }

    if (!ALMACENAMIENTO.estaDisponible() && avisoAlmacenamiento) {
      avisoAlmacenamiento.hidden = false;
    }

    window.addEventListener("hashchange", function () {
      renderizarRutaActual(true);
    });

    renderizarRutaActual(false);
  }

  iniciarAplicacion();
})();
