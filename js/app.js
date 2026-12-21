/**
 * Arranque común, utilidades compartidas y vistas de portada, competencias,
 * panel del mentor y bitácora.
 *
 * ¿Por qué no usamos módulos ES (`import` / `export`)?
 * Para mantener compatibilidad total al abrir los archivos HTML directo
 * desde el disco (`file://`) y en GitHub Pages sin compilación.
 */

(function () {
  const RUTA = window.RUTA;
  const PROGRESO = window.PROGRESO;
  const ACCESO = window.ACCESO;

  const CICLO_FASES = [
    {
      id: "reto",
      nombre: "Reto",
      icono: "🧭",
      resumen: "Empiezas enfrentando un problema real antes de ver teoría."
    },
    {
      id: "explora",
      nombre: "Explora",
      icono: "🗺️",
      resumen: "Revisas recursos confirmados, descargas y reglas de uso de IA."
    },
    {
      id: "practica",
      nombre: "Practica",
      icono: "⚙️",
      resumen: "Resuelves ejercicios guiados por nivel para soltar la mano."
    },
    {
      id: "construye",
      nombre: "Construye",
      icono: "🏗️",
      resumen: "Armas un proyecto real en GitHub y lo entregas por Pull Request."
    },
    {
      id: "reflexiona",
      nombre: "Reflexiona",
      icono: "📓",
      resumen: "Escribes en tu bitácora qué aprendiste y qué te destrabó."
    },
    {
      id: "evalua",
      nombre: "Evalúa",
      icono: "🏁",
      resumen: "Ubicas tu nivel en la rúbrica según evidencias concretas."
    }
  ];

  const NIVELES_RUBRICA = [
    { clave: "inicial", nombre: "Inicial" },
    { clave: "enDesarrollo", nombre: "En desarrollo" },
    { clave: "logrado", nombre: "Logrado" },
    { clave: "destacado", nombre: "Destacado" }
  ];

  const ESTADOS_ENTREGA = {
    sin_entregar: { texto: "⚪ Sin entregar", clase: "etiqueta-neutra" },
    enviada: { texto: "📤 Enviada", clase: "etiqueta-neutra" },
    en_revision: { texto: "👀 En revisión", clase: "etiqueta-pendiente" },
    cambios: { texto: "🔧 Cambios pedidos", clase: "etiqueta-pendiente" },
    aprobada: { texto: "✅ Aprobada", clase: "etiqueta-primaria" }
  };

  let entregasUsuarioMapa = {};
  let validacionesUsuarioLista = [];
  let mensajesNoLeidosPortada = { total: 0, primerModuloId: null };
  let resumenMentorPortada = {
    cargado: false,
    porRevisar: 0,
    pendientes: 0,
    inactivos: 0,
    totalEstudiantes: 0
  };

  // Plantilla semanal lista para copiar desde bitacora.html (coincide con plantillas/bitacora-semana.md).
  const PLANTILLA_BITACORA_TEXTO = `# Bitácora — Semana [N]: [Nombre del módulo]

- **Fecha:** YYYY-MM-DD
- **Módulo:** [m0 / m1 / m2 / ...]
- **Horas dedicadas:** [ej. 6 horas en total]
- **Pull Request de la semana:** [pega aquí el enlace a tu PR en GitHub]

## Objetivos de la semana
- [ ] Objetivo 1
- [ ] Objetivo 2
- [ ] Entregar el proyecto por Pull Request al mentor

## Qué aprendí
Explica con tus propias palabras los 2 o 3 conceptos o habilidades más importantes que te quedaron claros esta semana.

-
-

## Qué me costó
Anota el error, concepto o bloqueo que más tiempo te tomó y cómo lograste resolverlo (qué viste en la consola, en la terminal o en la documentación).

- **Bloqueo:**
- **Cómo lo resolví:**

## Prompts que usé con la IA y si la respuesta era correcta
Registra de forma honesta cómo usaste la IA como copiloto esta semana:

1. **Prompt que escribí:**
   - **¿La respuesta era correcta? (Sí / Parcialmente / No):**
   - **Qué cambié, verifiqué o descarté por mi cuenta:**

2. **Prompt que escribí:**
   - **¿La respuesta era correcta? (Sí / Parcialmente / No):**
   - **Qué cambié, verifiqué o descarté por mi cuenta:**

## Reflexión y pregunta para mi mentor
- **Lo que mejor me salió esta semana:**
- **Una duda concreta para la revisión del PR:**
`;

  let datosProgreso = PROGRESO.cargar();

  const contenedorPrincipal = document.getElementById("contenido-principal");
  const resumenAvanceCabecera = document.getElementById("resumen-avance-cabecera");
  const barraAvanceCabecera = document.getElementById("barra-avance-cabecera");
  const avisoAlmacenamiento = document.getElementById("aviso-almacenamiento");
  const anuncioAccesible = document.getElementById("anuncio-accesible");

  // ===========================================================================
  // Utilidades compartidas (expuestas en window.APP para render-modulo.js)
  // ===========================================================================

  function escaparHtml(texto) {
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Escapa HTML primero (evita XSS) y luego convierte marcas simples de
   * `codigo` (evitando romper secuencias literales de triple comilla invertida)
   * y saltos de línea para que las explicaciones sean más legibles.
   */
  function formatearTextoSeguro(texto) {
    return escaparHtml(texto)
      .replace(/```/g, "&#96;&#96;&#96;")
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\n/g, "<br>");
  }

  function esUrlWebValida(url) {
    if (typeof url !== "string") {
      return false;
    }
    return /^https?:\/\/.+/i.test(url.trim());
  }

  function anunciar(mensaje) {
    if (!anuncioAccesible) {
      return;
    }
    anuncioAccesible.textContent = "";
    window.setTimeout(function () {
      anuncioAccesible.textContent = mensaje;
    }, 30);
  }

  /**
   * Muestra un toast amable ante un error inesperado de Supabase, registrando
   * el detalle técnico solo en consola. Si es 401/JWT vencido, marca la sesión
   * como caducada para ofrecer "Volver a entrar".
   */
  function notificarErrorSupabase(errorTecnico, mensajeAmable) {
    if (errorTecnico) {
      console.warn("[Supabase] Error inesperado:", errorTecnico);
    }
    const textoErr = errorTecnico && (errorTecnico.message || String(errorTecnico));
    if (
      (errorTecnico && (errorTecnico.status === 401 || errorTecnico.code === "PGRST301")) ||
      /jwt expired|invalid jwt|401/i.test(textoErr || "")
    ) {
      if (window.SESION && typeof window.SESION.marcarSesionCaducada === "function") {
        window.SESION.marcarSesionCaducada();
      }
      return;
    }
    if (window.TOASTS && typeof window.TOASTS.mostrar === "function") {
      window.TOASTS.mostrar({
        tipo: "error",
        mensaje: mensajeAmable || "Ocurrió un inconveniente al conectar con el servidor. Intenta de nuevo."
      });
    }
  }

  /**
   * Pinta las alertas globales de toda la aplicación en `#zona-alertas-globales`:
   * - Banner sin conexión (mientras navigator.onLine sea false)
   * - Aviso si se abrió con file://
   * - Sesión caducada (con botón "Volver a entrar")
   * - Cuenta recién aprobada (cerrable con clave "bienvenida-aprobada")
   */
  function pintarAlertasGlobales() {
    const zona = document.getElementById("zona-alertas-globales");
    if (!zona || !window.ALERTAS) {
      return;
    }
    zona.textContent = "";

    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const rolActual = ACCESO ? ACCESO.obtenerRol(estadoSesion) : "sin_sesion";

    // 1. Sin conexión
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      const alertaOff = window.ALERTAS.crear({
        id: "alerta-sin-conexion",
        tipo: "aviso",
        titulo: "Sin conexión",
        mensaje: "Estás sin conexión: lo que hagas se guardará al reconectar"
      });
      if (alertaOff) {
        alertaOff.classList.add("alerta-banner-offline");
        zona.appendChild(alertaOff);
      }
    }

    // 2. Abierto con file://
    if (estadoSesion && estadoSesion.esFile) {
      const alertaFile = window.ALERTAS.crear({
        id: "alerta-protocolo-file",
        tipo: "info",
        titulo: "Archivo local detectado",
        mensaje: "Para iniciar sesión abre la guía con Live Server o desde GitHub Pages"
      });
      if (alertaFile) {
        zona.appendChild(alertaFile);
      }
    }

    // 3. Sesión caducada
    if (estadoSesion && estadoSesion.sesionCaducada) {
      const alertaCaducada = window.ALERTAS.crear({
        id: "alerta-sesion-caducada",
        tipo: "aviso",
        titulo: "Tu sesión caducó",
        mensaje: "Vuelve a iniciar sesión para seguir guardando tu progreso y entregas.",
        accion: {
          texto: "Volver a entrar",
          alHacerClic: function () {
            if (window.SESION && typeof window.SESION.entrarConGitHub === "function") {
              window.SESION.entrarConGitHub();
            }
          }
        }
      });
      if (alertaCaducada) {
        zona.appendChild(alertaCaducada);
      }
    }

    // 4. Cuenta recién aprobada (primera vez como estudiante, cerrable)
    if (rolActual === "estudiante") {
      const alertaBienvenida = window.ALERTAS.crear({
        id: "alerta-bienvenida-aprobada",
        tipo: "exito",
        titulo: "¡Tu cuenta fue aprobada!",
        mensaje: "Ya tienes acceso a toda la ruta y tu avance se guarda en la nube.",
        accion: {
          texto: "Empieza por Prepara tu computador →",
          href: "modulo.html?id=m0e"
        },
        cerrable: true,
        clave: "bienvenida-aprobada"
      });
      if (alertaBienvenida) {
        zona.appendChild(alertaBienvenida);
      }
    }
  }

  function obtenerNombreCompetencia(idCompetencia) {
    if (!RUTA || !Array.isArray(RUTA.competencias)) {
      return idCompetencia;
    }
    const comp = RUTA.competencias.find(function (item) {
      return item.id === idCompetencia;
    });
    return comp ? comp.id.toUpperCase() + " · " + comp.nombre : idCompetencia;
  }

  function obtenerNombreNivel(claveNivel) {
    const nivel = NIVELES_RUBRICA.find(function (item) {
      return item.clave === claveNivel;
    });
    return nivel ? nivel.nombre : "Sin evaluar";
  }

  function actualizarCabeceraProgreso() {
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    const mostrarProgreso = ACCESO ? ACCESO.puedeGuardarProgreso(estadoSesion) : false;
    const bloqueCabecera = document.getElementById("bloque-progreso-cabecera");
    if (bloqueCabecera) {
      bloqueCabecera.hidden = !mostrarProgreso;
    }
    if (window.CABECERA && typeof window.CABECERA.actualizarBarraProgresoFina === "function") {
      window.CABECERA.actualizarBarraProgresoFina();
    }
    if (!mostrarProgreso || !RUTA || !Array.isArray(RUTA.modulos)) {
      return;
    }
    const global = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datosProgreso);
    if (resumenAvanceCabecera) {
      resumenAvanceCabecera.textContent = global.porcentaje + "% completado";
    }
    if (barraAvanceCabecera) {
      barraAvanceCabecera.style.width = global.porcentaje + "%";
    }
  }

  function copiarAlPortapapeles(texto, alExito, alError) {
    function respaldo() {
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
        if (typeof alExito === "function") {
          alExito();
        }
      } catch (error) {
        if (typeof alError === "function") {
          alError();
        }
      }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(texto).then(
        function () {
          if (typeof alExito === "function") {
            alExito();
          }
        },
        respaldo
      );
    } else {
      respaldo();
    }
  }

  function obtenerEstadoEntregaInfo(estado) {
    return ESTADOS_ENTREGA[estado] || ESTADOS_ENTREGA.enviada;
  }

  async function cargarEntregasUsuario() {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      entregasUsuarioMapa = {};
      return { data: entregasUsuarioMapa, error: null };
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!estadoSesion || !estadoSesion.sesion || !estadoSesion.perfil) {
      entregasUsuarioMapa = {};
      return { data: entregasUsuarioMapa, error: null };
    }
    const rol = estadoSesion.perfil.rol;
    if (rol !== "estudiante" && rol !== "mentor") {
      entregasUsuarioMapa = {};
      return { data: entregasUsuarioMapa, error: null };
    }

    const cliente = window.SESION.obtenerCliente();
    const res = await cliente
      .from("entregas")
      .select("modulo_id, url_pr, url_demo, estado, comentario_mentor, actualizado_en")
      .eq("estudiante_id", estadoSesion.sesion.user.id);

    if (res.error) {
      return { data: entregasUsuarioMapa, error: res.error };
    }

    const nuevoMapa = {};
    (res.data || []).forEach(function (fila) {
      nuevoMapa[fila.modulo_id] = fila;
    });
    entregasUsuarioMapa = nuevoMapa;

    // También contamos mensajes sin leer del estudiante para el aviso en portada.
    if (rol === "estudiante" && window.PROYECTOS) {
      const uid = estadoSesion.sesion.user.id;
      const [resMsgs, resLects] = await Promise.all([
        cliente
          .from("mensajes_entrega")
          .select("id, modulo_id, autor_id, creado_en")
          .eq("estudiante_id", uid),
        cliente
          .from("lecturas_entrega")
          .select("modulo_id, leido_hasta")
          .eq("usuario_id", uid)
          .eq("estudiante_id", uid)
      ]);
      if (!resMsgs.error && Array.isArray(resMsgs.data)) {
        const porMod = {};
        resMsgs.data.forEach(function (m) {
          if (!porMod[m.modulo_id]) porMod[m.modulo_id] = [];
          porMod[m.modulo_id].push(m);
        });
        const lects = {};
        if (!resLects.error && Array.isArray(resLects.data)) {
          resLects.data.forEach(function (l) {
            lects[l.modulo_id] = l.leido_hasta;
          });
        }
        let total = 0;
        let primerMod = null;
        Object.keys(porMod).forEach(function (modId) {
          const n = window.PROYECTOS.contarNoLeidos(porMod[modId], lects[modId] || null, uid);
          if (n > 0) {
            total += n;
            if (!primerMod) primerMod = modId;
          }
        });
        mensajesNoLeidosPortada = { total: total, primerModuloId: primerMod };
      }
    }

    return { data: entregasUsuarioMapa, error: null };
  }

  async function cargarResumenMentorPortada() {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      return;
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!ACCESO || !ACCESO.esMentor(estadoSesion)) {
      return;
    }
    const cliente = window.SESION.obtenerCliente();
    const [resPerfiles, resCasillas, resEntregas, resMensajes] = await Promise.all([
      cliente.from("perfiles").select("id, rol"),
      cliente.from("casillas").select("estudiante_id, actualizado_en"),
      cliente.from("entregas").select("estudiante_id, modulo_id, estado, enviada_en, actualizado_en"),
      cliente.from("mensajes_entrega").select("estudiante_id, creado_en")
    ]);

    if (resPerfiles.error || resEntregas.error) {
      return;
    }

    const perfiles = resPerfiles.data || [];
    const estudiantes = perfiles.filter(function (p) { return p.rol === "estudiante"; });
    const pendientes = perfiles.filter(function (p) { return p.rol === "pendiente"; }).length;
    const entregas = resEntregas.data || [];
    const porRevisar = entregas.filter(function (e) { return e.estado === "enviada"; }).length;

    let inactivos = 0;
    if (window.MENTOR_DATOS) {
      const casPorEst = {};
      (resCasillas.data || []).forEach(function (c) {
        if (!casPorEst[c.estudiante_id]) casPorEst[c.estudiante_id] = [];
        casPorEst[c.estudiante_id].push(c);
      });
      const entPorEst = {};
      entregas.forEach(function (e) {
        if (!entPorEst[e.estudiante_id]) entPorEst[e.estudiante_id] = [];
        entPorEst[e.estudiante_id].push(e);
      });
      const msgPorEst = {};
      (resMensajes.data || []).forEach(function (m) {
        if (!msgPorEst[m.estudiante_id]) msgPorEst[m.estudiante_id] = [];
        msgPorEst[m.estudiante_id].push(m);
      });
      estudiantes.forEach(function (est) {
        const act = window.MENTOR_DATOS.ultimaActividad(
          casPorEst[est.id] || [],
          [],
          entPorEst[est.id] || [],
          msgPorEst[est.id] || []
        );
        if (act.inactivoMasDe3Dias) {
          inactivos += 1;
        }
      });
    }

    resumenMentorPortada = {
      cargado: true,
      porRevisar: porRevisar,
      pendientes: pendientes,
      inactivos: inactivos,
      totalEstudiantes: estudiantes.length
    };
  }

  async function guardarEntregaModulo(moduloId, urlPr, urlDemo) {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      return { data: null, error: { message: "Debes iniciar sesión con GitHub para enviar tu entrega." } };
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!estadoSesion || !estadoSesion.sesion || !estadoSesion.user && !estadoSesion.sesion.user) {
      return { data: null, error: { message: "Tu sesión no está activa. Vuelve a entrar con GitHub." } };
    }

    const cliente = window.SESION.obtenerCliente();
    const uid = estadoSesion.sesion.user.id;

    // Nunca enviamos estado ni comentario_mentor: los controla el trigger proteger_entrega().
    const payload = {
      estudiante_id: uid,
      modulo_id: moduloId,
      url_pr: urlPr,
      url_demo: urlDemo || null
    };

    const res = await cliente
      .from("entregas")
      .upsert(payload, { onConflict: "estudiante_id,modulo_id" })
      .select("modulo_id, url_pr, url_demo, estado, comentario_mentor, actualizado_en")
      .single();

    if (!res.error && res.data) {
      entregasUsuarioMapa[moduloId] = res.data;
    }

    return res;
  }

  async function cargarValidacionesUsuario() {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      validacionesUsuarioLista = [];
      return { data: [], error: null };
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!estadoSesion || !estadoSesion.sesion || !estadoSesion.perfil) {
      validacionesUsuarioLista = [];
      return { data: [], error: null };
    }
    const cliente = window.SESION.obtenerCliente();
    const res = await cliente
      .from("validaciones_competencia")
      .select("modulo_id, competencia_id, nivel, validada, comentario, actualizado_en")
      .eq("estudiante_id", estadoSesion.sesion.user.id);

    if (!res.error && Array.isArray(res.data)) {
      validacionesUsuarioLista = res.data;
    }
    return res;
  }

  async function cargarEvaluacionesMentorModulo(moduloId) {
    if (!window.SESION || !window.SESION.obtenerCliente()) {
      return { data: {}, error: null };
    }
    const estadoSesion = window.SESION.obtenerEstado();
    if (!estadoSesion || !estadoSesion.sesion) {
      return { data: {}, error: null };
    }

    const cliente = window.SESION.obtenerCliente();
    const res = await cliente
      .from("evaluaciones_mentor")
      .select("criterio, nivel, comentario, actualizado_en")
      .eq("estudiante_id", estadoSesion.sesion.user.id)
      .eq("modulo_id", moduloId);

    if (res.error) {
      return { data: {}, error: res.error };
    }

    const mapa = {};
    (res.data || []).forEach(function (fila) {
      mapa[String(fila.criterio)] = fila;
    });
    return { data: mapa, error: null };
  }

  function obtenerEstadoProgreso() {
    return datosProgreso;
  }

  function guardarEstadoProgreso() {
    const ok = PROGRESO.guardar(datosProgreso);
    actualizarCabeceraProgreso();
    return ok;
  }

  // ===========================================================================
  // Selector interactivo de modo claro / modo oscuro
  // ===========================================================================

  function detectarTemaActivo() {
    const atributo = document.documentElement.getAttribute("data-tema");
    if (atributo === "claro" || atributo === "oscuro") {
      return atributo;
    }
    const guardado = PROGRESO.obtenerTema();
    if (guardado === "claro" || guardado === "oscuro") {
      return guardado;
    }
    const sistemaOscuro =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    return sistemaOscuro ? "oscuro" : "claro";
  }

  function aplicarTema(tema) {
    document.documentElement.setAttribute("data-tema", tema);
    actualizarBotonTema(tema);
  }

  function actualizarBotonTema(tema) {
    const botonTema = document.getElementById("boton-tema");
    if (!botonTema) {
      return;
    }
    const esOscuro = tema === "oscuro";
    botonTema.setAttribute("aria-pressed", esOscuro ? "true" : "false");
    botonTema.setAttribute(
      "aria-label",
      esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
    );
    botonTema.innerHTML = esOscuro
      ? '<span aria-hidden="true">☀️</span><span>Claro</span>'
      : '<span aria-hidden="true">🌙</span><span>Oscuro</span>';
  }

  function iniciarSelectorTema() {
    if (window.CABECERA && typeof window.CABECERA.obtenerPreferenciaTema === "function") {
      return;
    }
    const temaInicial = detectarTemaActivo();
    aplicarTema(temaInicial);

    const botonTema = document.getElementById("boton-tema");
    if (!botonTema) {
      return;
    }

    botonTema.addEventListener("click", function () {
      const actual = detectarTemaActivo();
      const siguiente = actual === "oscuro" ? "claro" : "oscuro";
      aplicarTema(siguiente);
      PROGRESO.guardarTema(siguiente);
      anunciar(siguiente === "oscuro" ? "Modo oscuro activado." : "Modo claro activado.");
    });
  }

  // ===========================================================================
  // Página 1: Portada (index.html)
  // ===========================================================================

  function construirAnilloProgreso(porcentaje, etiquetaAccesible) {
    const radio = 22;
    const circunferencia = 2 * Math.PI * radio;
    const progresoSeguro = Math.max(0, Math.min(100, porcentaje));
    const desplazamiento = circunferencia - (progresoSeguro / 100) * circunferencia;

    return `
      <div class="anillo-progreso" role="img" aria-label="${escaparHtml(etiquetaAccesible)}">
        <svg class="anillo-svg" viewBox="0 0 56 56" aria-hidden="true">
          <circle class="anillo-pista" cx="28" cy="28" r="${radio}"></circle>
          <circle
            class="anillo-relleno"
            cx="28"
            cy="28"
            r="${radio}"
            stroke-dasharray="${circunferencia.toFixed(2)}"
            stroke-dashoffset="${desplazamiento.toFixed(2)}"
          ></circle>
        </svg>
        <span class="anillo-porcentaje" aria-hidden="true">${progresoSeguro}%</span>
      </div>
    `;
  }

  function pintarPortadaMentor() {
    const r = resumenMentorPortada;
    const modulosLinksHtml = RUTA.modulos
      .map(function (m) {
        return `<a class="etiqueta etiqueta-primaria" style="text-decoration:none;" href="modulo.html?id=${encodeURIComponent(m.id)}">${escaparHtml(m.emoji)} ${escaparHtml(m.id)} · ${escaparHtml(m.titulo)}</a>`;
      })
      .join("");

    const alertasMentorHtml = [
      r.porRevisar > 0
        ? `<div class="alerta alerta-aviso" role="status"><span class="alerta-icono" aria-hidden="true">📥</span><div class="alerta-cuerpo"><p class="alerta-titulo">${r.porRevisar === 1 ? "1 entrega por revisar" : r.porRevisar + " entregas por revisar"}</p><div class="alerta-acciones"><a class="boton boton-secundario" href="mentor.html">Ir a la bandeja →</a></div></div></div>`
        : "",
      r.pendientes > 0
        ? `<div class="alerta alerta-info" role="status"><span class="alerta-icono" aria-hidden="true">👤</span><div class="alerta-cuerpo"><p class="alerta-titulo">${r.pendientes === 1 ? "1 estudiante espera aprobación" : r.pendientes + " estudiantes esperan aprobación"}</p><div class="alerta-acciones"><a class="boton boton-secundario" href="mentor.html">Revisar pendientes →</a></div></div></div>`
        : "",
      r.inactivos > 0
        ? `<div class="alerta alerta-aviso" role="status"><span class="alerta-icono" aria-hidden="true">⚠️</span><div class="alerta-cuerpo"><p class="alerta-titulo">${r.inactivos === 1 ? "1 estudiante lleva más de 3 días sin actividad" : r.inactivos + " estudiantes llevan más de 3 días sin actividad"}</p><div class="alerta-acciones"><a class="boton boton-secundario" href="mentor.html">Ver estudiantes →</a></div></div></div>`
        : ""
    ]
      .filter(Boolean)
      .join("");

    contenedorPrincipal.innerHTML = `
      <section class="hero" aria-labelledby="titulo-portada">
        <span class="etiqueta etiqueta-acento">🧑‍🏫 Vista de mentor</span>
        <h1 id="titulo-portada" style="margin-top: 0.55rem;">Resumen de tus estudiantes</h1>
        <p style="margin-bottom: 1rem;">
          Tienes ${r.totalEstudiantes} ${r.totalEstudiantes === 1 ? "estudiante activo" : "estudiantes activos"} en la ruta. Desde aquí ves qué necesita tu atención hoy.
        </p>
        <div class="grupo-acciones">
          <a class="boton boton-primario" href="mentor.html">Abrir panel del mentor →</a>
          <a class="boton boton-secundario" href="proyectos.html">Ver proyectos</a>
        </div>
      </section>

      ${
        alertasMentorHtml
          ? `<section class="seccion-bloque" aria-label="Avisos del mentor" style="display:grid; gap:0.75rem;">${alertasMentorHtml}</section>`
          : ""
      }

      <section class="seccion-bloque" aria-label="Resumen de pendientes del mentor">
        <div class="resumen-metricas">
          <a class="metrica" style="text-decoration:none;" href="mentor.html">
            <span class="metrica-valor">📥 ${r.porRevisar}</span>
            <span class="metrica-etiqueta">${r.porRevisar === 1 ? "1 entrega por revisar" : r.porRevisar + " entregas por revisar"}</span>
          </a>
          <a class="metrica" style="text-decoration:none;" href="mentor.html">
            <span class="metrica-valor">👤 ${r.pendientes}</span>
            <span class="metrica-etiqueta">${r.pendientes === 1 ? "1 estudiante espera aprobación" : r.pendientes + " estudiantes esperan aprobación"}</span>
          </a>
          <a class="metrica" style="text-decoration:none;" href="mentor.html">
            <span class="metrica-valor">⚠️ ${r.inactivos}</span>
            <span class="metrica-etiqueta">${r.inactivos === 1 ? "1 estudiante > 3 días sin actividad" : r.inactivos + " estudiantes > 3 días sin actividad"}</span>
          </a>
        </div>
      </section>

      <section class="seccion-bloque tarjeta" aria-labelledby="titulo-consulta-modulos">
        <h2 id="titulo-consulta-modulos">Consultar módulos de la guía</h2>
        <p style="color: var(--color-texto-secundario);">Como mentor puedes entrar a cualquier módulo y clase sin bloqueo de progresión.</p>
        <div class="lista-chips-competencias">${modulosLinksHtml}</div>
      </section>
    `;
  }

  function pintarPortada() {
    const estadoSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (ACCESO && ACCESO.esMentor(estadoSesion)) {
      pintarPortadaMentor();
      return;
    }

    const rolActual = ACCESO ? ACCESO.obtenerRol(estadoSesion) : "sin_sesion";
    const esEstudiante = rolActual === "estudiante";
    const global = PROGRESO.calcularAvanceGlobal(RUTA.modulos, datosProgreso);
    const recomendada = encontrarModuloRecomendado(estadoSesion);

    const bloquePendienteHtml =
      ACCESO && rolActual === "pendiente" && estadoSesion && estadoSesion.perfil
        ? ACCESO.construirPantallaPendiente(estadoSesion.perfil)
        : "";

    const cicloHtml = CICLO_FASES.map(function (fase, indice) {
      return `
        <li class="item-ciclo-portada" data-fase-tema="${fase.id}">
          <div class="ciclo-portada-cabecera">
            <span class="ciclo-icono-insignia" aria-hidden="true">${fase.icono}</span>
            <strong>${indice + 1}. ${escaparHtml(fase.nombre)}</strong>
          </div>
          <p>${escaparHtml(fase.resumen)}</p>
        </li>
      `;
    }).join("");

    const reglasHtml = RUTA.reglas
      .map(function (regla) {
        return `<li>${formatearTextoSeguro(regla)}</li>`;
      })
      .join("");

    const etapasMapaHtml = RUTA.modulos
      .map(function (modulo) {
        const avance = PROGRESO.calcularAvanceModulo(modulo, datosProgreso);
        const esActivo = avance.listoParaCursar;
        const permitidoPorRol = ACCESO ? ACCESO.puedeVerModulo(modulo.id, estadoSesion) : true;
        const bloqueoProgresion =
          esEstudiante && permitidoPorRol && window.PROGRESION
            ? window.PROGRESION.detalleBloqueoModulo(modulo.id, datosProgreso, entregasUsuarioMapa)
            : { bloqueado: false };
        const desbloqueado = permitidoPorRol && !bloqueoProgresion.bloqueado;
        const esRecomendada = esEstudiante && desbloqueado && recomendada && recomendada.id === modulo.id;

        const clasesItem = [
          "etapa-mapa",
          !desbloqueado ? "etapa-mapa-bloqueada" : "",
          esRecomendada ? "etapa-mapa-recomendada" : "",
          esEstudiante && desbloqueado && avance.terminado ? "etapa-mapa-completada" : "",
          desbloqueado && !esActivo ? "etapa-mapa-borrador" : ""
        ]
          .filter(Boolean)
          .join(" ");

        let badgeEstado = "";
        if (!permitidoPorRol) {
          badgeEstado = `<span class="etiqueta etiqueta-pendiente">🔒 Bloqueado</span>`;
        } else if (bloqueoProgresion.bloqueado) {
          badgeEstado = `<span class="etiqueta etiqueta-pendiente">🔒 Completa el módulo anterior</span>`;
        } else if (esRecomendada) {
          badgeEstado = `<span class="etiqueta etiqueta-acento">Recomendada ahora</span>`;
        } else if (esEstudiante && avance.terminado) {
          badgeEstado = `<span class="etiqueta etiqueta-primaria">Completada</span>`;
        } else if (!esActivo) {
          badgeEstado = `<span class="etiqueta etiqueta-pendiente">En preparación</span>`;
        } else {
          badgeEstado = `<span class="etiqueta etiqueta-neutra">${modulo.duracionHoras} h aprox.</span>`;
        }

        const textoAccion = !permitidoPorRol
          ? `<span class="etapa-nota-bloqueo"><span aria-hidden="true">🔒</span> Se desbloquea al completar el reto de GitHub</span>`
          : bloqueoProgresion.bloqueado
            ? `<span class="etapa-nota-bloqueo">${escaparHtml(bloqueoProgresion.mensaje)}</span>`
            : `<span class="etapa-accion">${
                !esActivo
                  ? "Abrir vista previa →"
                  : !esEstudiante || avance.completadas === 0
                    ? "Empezar por el Reto →"
                    : avance.terminado
                      ? "Repasar etapa →"
                      : "Continuar etapa →"
              }</span>`;

        // Sin sesión o pendiente: NO se muestran anillos de progreso.
        const anilloHtml = esEstudiante
          ? construirAnilloProgreso(
              avance.porcentaje,
              "Progreso de " + modulo.titulo + ": " + avance.porcentaje + " por ciento"
            )
          : "";

        const hitoIcono = desbloqueado ? escaparHtml(modulo.emoji) : "🔒";

        const entregaModulo = esEstudiante ? entregasUsuarioMapa[modulo.id] : null;
        const badgeEntregaMapa =
          desbloqueado && entregaModulo
            ? `<span class="etiqueta ${obtenerEstadoEntregaInfo(entregaModulo.estado).clase} mini-estado-entrega">${escaparHtml(obtenerEstadoEntregaInfo(entregaModulo.estado).texto)}</span>`
            : "";

        return `
          <li class="${clasesItem}">
            <div class="etapa-hito" aria-hidden="true">${hitoIcono}</div>
            <a class="tarjeta-etapa" href="modulo.html?id=${encodeURIComponent(modulo.id)}">
              <div class="etapa-cuerpo">
                <div class="etapa-info">
                  <div class="etapa-etiquetas">
                    <span class="modulo-semana">Semana ${escaparHtml(modulo.semana)}</span>
                    ${badgeEstado}
                    ${badgeEntregaMapa}
                  </div>
                  <h3 class="etapa-titulo">
                    <span aria-hidden="true">${escaparHtml(modulo.emoji)}</span>
                    <span>${escaparHtml(modulo.titulo)}</span>
                  </h3>
                  <p class="etapa-objetivo">${escaparHtml(modulo.objetivo)}</p>
                  ${textoAccion}
                </div>
                ${anilloHtml}
              </div>
            </a>
          </li>
        `;
      })
      .join("");

    const continuar =
      esEstudiante && window.CLASES && window.RUTA_CLASES
        ? window.CLASES.obtenerClaseParaContinuar(
            RUTA.modulos,
            window.RUTA_CLASES,
            datosProgreso,
            ACCESO
          )
        : null;

    const hrefContinuar = continuar
      ? "modulo.html?id=" +
        encodeURIComponent(continuar.moduloId) +
        "&clase=" +
        encodeURIComponent(continuar.clase.id)
      : "modulo.html?id=" + encodeURIComponent(recomendada.id);

    const textoContinuar = continuar
      ? "▶ Continuar: " + continuar.clase.titulo
      : "Seguir en Semana " + recomendada.semana;

    const bloqueHeroHtml = esEstudiante
      ? `
        <section class="hero portada-continuar-compacta" aria-labelledby="titulo-portada">
          <div class="portada-continuar-fila">
            <div>
              <h1 id="titulo-portada" style="font-size: clamp(1.25rem, 2.5vw, 1.65rem); margin-bottom: 0.2rem;">
                ${escaparHtml(RUTA.meta.titulo)} · ${global.porcentaje}% global
              </h1>
              <p style="margin: 0; color: var(--color-texto-secundario); font-size: 0.92rem;">
                Retoma exactamente donde quedaste o consulta tu bitácora y competencias.
              </p>
            </div>
            <div class="grupo-acciones">
              <a class="boton boton-primario" id="boton-continuar-clase" href="${hrefContinuar}">
                ${escaparHtml(textoContinuar)}
              </a>
              <a class="boton boton-secundario" href="bitacora.html">Bitácora</a>
              <a class="boton boton-sutil" href="competencias.html">Competencias</a>
            </div>
          </div>
        </section>
      `
      : `
        <section class="hero portada-visitante" aria-labelledby="titulo-portada">
          <div class="hero-meta-fila">
            <span class="etiqueta etiqueta-primaria">${RUTA.meta.semanas} semanas + Semana 0</span>
            <span class="etiqueta etiqueta-acento">${escaparHtml(RUTA.meta.horasPorDia)}</span>
          </div>
          <h1 id="titulo-portada">Aprende a crear páginas y aplicaciones web desde cero</h1>
          <p class="hero-subtitulo">
            Tu cuaderno de ruta interactivo de Git a React, diseñado para aprender construyendo proyectos reales.
          </p>

          <div class="portada-pilares">
            <article class="tarjeta-pilar">
              <span class="pilar-icono" aria-hidden="true">🗺️</span>
              <h2>8 semanas, de Git a React</h2>
              <p>Avanzas paso a paso: terminal, GitHub, HTML semántico, CSS responsive, JavaScript, IA con criterio y React.</p>
            </article>
            <article class="tarjeta-pilar">
              <span class="pilar-icono" aria-hidden="true">🏗️</span>
              <h2>Aprendes construyendo proyectos reales</h2>
              <p>Cada módulo arranca con un reto práctico y cierra con un proyecto publicado en tu portafolio de GitHub.</p>
            </article>
            <article class="tarjeta-pilar">
              <span class="pilar-icono" aria-hidden="true">🤝</span>
              <h2>Con un mentor que revisa tu trabajo</h2>
              <p>Entregas por Pull Request, recibes comentarios línea por línea y avanzas por competencias, sin exámenes.</p>
            </article>
          </div>

          <div class="grupo-acciones">
            <a class="boton boton-primario" id="boton-conoce-como-funciona" href="modulo.html?id=m0&clase=m0-c00">
              Conoce cómo funciona
            </a>
            <button type="button" class="boton-github" data-entrar-github="true">
              Entrar con GitHub
            </button>
          </div>
        </section>
      `;

    const seccionProgresoGlobalHtml = esEstudiante
      ? `
        <section class="seccion-bloque" aria-labelledby="titulo-progreso-global">
          <div class="seccion-cabecera">
            <h2 id="titulo-progreso-global">Tu progreso en el viaje</h2>
            <p>Se calcula según las casillas completadas en los módulos habilitados (${global.modulosActivos} de ${global.totalModulos}).</p>
          </div>

          <div class="tarjeta" style="margin-bottom: 1rem;">
            <div class="modulo-progreso-fila" style="margin-bottom: 0.5rem;">
              <strong>Avance global de la ruta</strong>
              <span><strong>${global.porcentaje}%</strong> (${global.casillasMarcadas} de ${global.casillasTotales} casillas)</span>
            </div>
            <div
              class="barra-progreso barra-progreso-grande"
              role="progressbar"
              aria-label="Progreso global de la ruta"
              aria-valuenow="${global.porcentaje}"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div class="barra-progreso-relleno" style="width: ${global.porcentaje}%;"></div>
            </div>
          </div>

          <div class="resumen-metricas">
            <div class="metrica">
              <span class="metrica-valor">${global.porcentaje}%</span>
              <span class="metrica-etiqueta">Progreso global</span>
            </div>
            <div class="metrica">
              <span class="metrica-valor">${global.casillasMarcadas} / ${global.casillasTotales}</span>
              <span class="metrica-etiqueta">Casillas completadas</span>
            </div>
            <div class="metrica">
              <span class="metrica-valor">${global.modulosCompletados} / ${global.modulosActivos}</span>
              <span class="metrica-etiqueta">Módulos al 100 %</span>
            </div>
          </div>
        </section>
      `
      : "";

    const seccionGestionProgresoHtml = esEstudiante
      ? `
        <section class="seccion-bloque tarjeta" aria-labelledby="titulo-gestion-progreso">
          <h2 id="titulo-gestion-progreso">Guardar, mover o reiniciar tu progreso</h2>
          <p>
            Tu avance se guarda en la nube y en tu caché personal. Si quieres una copia de respaldo,
            expórtalo como archivo <code>.json</code> e impórtalo cuando lo necesites.
          </p>

          <div class="grupo-acciones">
            <button type="button" class="boton boton-secundario" id="boton-exportar-progreso">
              Exportar mi progreso
            </button>
            <button type="button" class="boton boton-sutil" id="boton-importar-progreso">
              Importar progreso
            </button>
            <input
              type="file"
              id="input-importar-progreso"
              accept=".json,application/json"
              class="solo-lectores"
              aria-label="Seleccionar archivo JSON de progreso para importar"
            >
            <button type="button" class="boton boton-peligro" id="boton-pedir-reinicio">
              Reiniciar progreso
            </button>
          </div>

          <div id="estado-gestion-progreso" class="estado-guardado" aria-live="polite"></div>

          <div id="caja-confirmar-reinicio" class="confirmacion-reinicio" hidden>
            <p><strong>¿Seguro que quieres borrar todo tu progreso guardado?</strong> Se eliminarán las casillas, notas y autoevaluaciones locales (no afecta nada en GitHub).</p>
            <div class="grupo-acciones">
              <button type="button" class="boton boton-peligro" id="boton-confirmar-reinicio">Sí, reiniciar todo</button>
              <button type="button" class="boton boton-sutil" id="boton-cancelar-reinicio">Cancelar</button>
            </div>
          </div>
        </section>
      `
      : "";

    // Avisos contextuales de la portada del estudiante (cambios pedidos, mensajes nuevos, proyecto listo)
    let avisosEstudianteHtml = "";
    if (esEstudiante) {
      const listaAvisosEst = [];
      const cambiosMods = RUTA.modulos
        .filter(function (m) {
          return entregasUsuarioMapa[m.id] && entregasUsuarioMapa[m.id].estado === "cambios";
        })
        .slice(0, 3);

      cambiosMods.forEach(function (m) {
        const com = entregasUsuarioMapa[m.id].comentario_mentor || "";
        listaAvisosEst.push(`
          <div class="alerta alerta-aviso" role="status">
            <span class="alerta-icono" aria-hidden="true">🔧</span>
            <div class="alerta-cuerpo">
              <p class="alerta-titulo">Tu mentor te pidió cambios en ${escaparHtml(m.construye ? m.construye.titulo : m.titulo)}</p>
              ${com ? `<p class="alerta-mensaje">${escaparHtml(com)}</p>` : ""}
              <div class="alerta-acciones">
                <a class="boton boton-secundario" href="proyecto.html?id=${encodeURIComponent(m.id)}">Ver entrega y corregir →</a>
              </div>
            </div>
          </div>
        `);
      });

      if (mensajesNoLeidosPortada.total > 0) {
        const hrefMsg = mensajesNoLeidosPortada.primerModuloId
          ? "proyecto.html?id=" + encodeURIComponent(mensajesNoLeidosPortada.primerModuloId)
          : "proyectos.html";
        const nMsg = mensajesNoLeidosPortada.total;
        listaAvisosEst.push(`
          <div class="alerta alerta-info" role="status">
            <span class="alerta-icono" aria-hidden="true">💬</span>
            <div class="alerta-cuerpo">
              <p class="alerta-titulo">Tienes ${nMsg} ${nMsg === 1 ? "mensaje nuevo" : "mensajes nuevos"} de tu mentor</p>
              <div class="alerta-acciones">
                <a class="boton boton-secundario" href="${hrefMsg}">Leer conversación →</a>
              </div>
            </div>
          </div>
        `);
      }

      if (window.PROYECTOS && window.PROGRESION) {
        const listo = RUTA.modulos.find(function (m) {
          const ent = entregasUsuarioMapa[m.id];
          if (ent && ent.estado && ent.estado !== "sin_entregar") return false;
          if (!window.PROGRESION.moduloDesbloqueado(m.id, datosProgreso, entregasUsuarioMapa)) return false;
          const modEst = PROGRESO.obtenerModulo(datosProgreso, m.id);
          return window.PROYECTOS.faltantesParaEntregar(m.id, modEst.clasesVistas).length === 0;
        });
        if (listo) {
          listaAvisosEst.push(`
            <div class="alerta alerta-info" role="status">
              <span class="alerta-icono" aria-hidden="true">🟢</span>
              <div class="alerta-cuerpo">
                <p class="alerta-titulo">Listo para entregar: ${escaparHtml(listo.construye ? listo.construye.titulo : listo.titulo)}</p>
                <p class="alerta-mensaje">Ya viste todas las clases requeridas de ${escaparHtml(listo.id)}. Puedes enviar tu entrega a tu mentor.</p>
                <div class="alerta-acciones">
                  <a class="boton boton-primario" href="proyecto.html?id=${encodeURIComponent(listo.id)}">Ir a entregar →</a>
                </div>
              </div>
            </div>
          `);
        }
      }

      if (listaAvisosEst.length > 0) {
        avisosEstudianteHtml = `<section class="seccion-bloque" aria-label="Tus avisos" style="display:grid; gap:0.75rem;">${listaAvisosEst.join("")}</section>`;
      }
    }

    contenedorPrincipal.innerHTML = `
      ${bloquePendienteHtml}
      ${bloqueHeroHtml}
      ${avisosEstudianteHtml}
      ${seccionProgresoGlobalHtml}

      <section class="seccion-bloque" aria-labelledby="titulo-mapa">
        <div class="seccion-cabecera">
          <h2 id="titulo-mapa">Mapa de la ruta (${RUTA.modulos.length} etapas)</h2>
          <p>${esEstudiante ? "Avanza etapa por etapa: completa las clases y entrega el proyecto de cada módulo para abrir el siguiente." : "Explora el recorrido de 8 semanas. Inicia sesión con GitHub para activar tu avance."}</p>
        </div>
        <ol class="mapa-ruta">
          ${etapasMapaHtml}
        </ol>
      </section>

      <section class="seccion-bloque" aria-labelledby="titulo-ciclo">
        <div class="seccion-cabecera">
          <h2 id="titulo-ciclo">El ciclo de cada etapa</h2>
          <p>Cada fase tiene su propio color e ícono en toda la guía para que sepas de un vistazo en qué momento estás.</p>
        </div>
        <ol class="lista-ciclo-portada">
          ${cicloHtml}
        </ol>
      </section>

      <section class="seccion-bloque tarjeta" aria-labelledby="titulo-reglas">
        <h2 id="titulo-reglas">Reglas del cuaderno de ruta</h2>
        <ul class="lista-reglas">
          ${reglasHtml}
        </ul>
      </section>

      ${seccionGestionProgresoHtml}
    `;

    if (esEstudiante) {
      conectarGestionProgreso();
    }
    if (ACCESO) {
      ACCESO.conectarAccionesAcceso(contenedorPrincipal);
    }
  }

  function encontrarModuloRecomendado(estadoSesion) {
    // La primera etapa desbloqueada que aún no está terminada es la recomendada.
    const primeraSinTerminar = RUTA.modulos.find(function (modulo) {
      const desbloqueado = ACCESO ? ACCESO.puedeVerModulo(modulo.id, estadoSesion) : true;
      if (!desbloqueado) {
        return false;
      }
      const avance = PROGRESO.calcularAvanceModulo(modulo, datosProgreso);
      return !avance.terminado;
    });
    return primeraSinTerminar || RUTA.modulos[0];
  }

  function conectarGestionProgreso() {
    const botonExportar = document.getElementById("boton-exportar-progreso");
    const botonImportar = document.getElementById("boton-importar-progreso");
    const inputImportar = document.getElementById("input-importar-progreso");
    const estadoGestion = document.getElementById("estado-gestion-progreso");
    const botonPedir = document.getElementById("boton-pedir-reinicio");
    const caja = document.getElementById("caja-confirmar-reinicio");
    const botonConfirmar = document.getElementById("boton-confirmar-reinicio");
    const botonCancelar = document.getElementById("boton-cancelar-reinicio");

    if (botonExportar) {
      botonExportar.addEventListener("click", function () {
        const res = PROGRESO.exportarArchivo(datosProgreso);
        if (estadoGestion) {
          estadoGestion.textContent = res.ok
            ? "Archivo descargado: " + res.nombreArchivo
            : res.mensaje;
        }
        if (res.ok) {
          anunciar("Progreso exportado como archivo JSON.");
        }
      });
    }

    if (botonImportar && inputImportar) {
      botonImportar.addEventListener("click", function () {
        inputImportar.value = "";
        inputImportar.click();
      });

      inputImportar.addEventListener("change", function () {
        const archivo = inputImportar.files && inputImportar.files[0];
        if (!archivo) {
          return;
        }
        PROGRESO.importarDesdeArchivo(archivo, function (res) {
          if (res.ok) {
            datosProgreso = res.datos;
            actualizarCabeceraProgreso();
            pintarPortada();
            const nuevoEstado = document.getElementById("estado-gestion-progreso");
            if (nuevoEstado) {
              nuevoEstado.textContent = "Progreso importado correctamente desde " + archivo.name + ".";
            }
            anunciar("Progreso importado correctamente.");
          } else if (estadoGestion) {
            estadoGestion.textContent = res.mensaje;
          }
        });
      });
    }

    if (!botonPedir || !caja || !botonConfirmar || !botonCancelar) {
      return;
    }

    botonPedir.addEventListener("click", function () {
      caja.hidden = false;
      botonCancelar.focus();
    });

    botonCancelar.addEventListener("click", function () {
      caja.hidden = true;
      botonPedir.focus();
    });

    botonConfirmar.addEventListener("click", function () {
      datosProgreso = PROGRESO.reiniciar();
      actualizarCabeceraProgreso();
      pintarPortada();
      anunciar("Tu progreso local fue reiniciado.");
    });
  }

  // ===========================================================================
  // Página 2: Competencias y sus 4 niveles (competencias.html)
  // ===========================================================================

  function pintarCompetencias() {
    const balance =
      window.PROYECTOS && window.RUTA_PROYECTOS
        ? window.PROYECTOS.balanceCompetencias(
            validacionesUsuarioLista,
            window.RUTA_PROYECTOS,
            RUTA.competencias,
            entregasUsuarioMapa
          )
        : [];
    const hayValidaciones = balance.some(function (item) {
      return item.proyectosValidados.length > 0 || item.proyectosSinValidar.length > 0;
    });

    const barrasHtml = balance
      .map(function (item) {
        const textoNivel = item.nivelMasAltoValidado
          ? "Nivel validado: " + item.nivelNombre
          : "Sin validar aún";

        const chipsValidados = item.proyectosValidados
          .map(function (p) {
            return `<a class="etiqueta etiqueta-primaria" style="text-decoration:none;" href="proyecto.html?id=${encodeURIComponent(p.moduloId)}">✅ ${escaparHtml(p.moduloId)} (${escaparHtml(obtenerNombreNivel(p.nivel))})</a>`;
          })
          .join("");

        const chipsSinValidar = item.proyectosSinValidar
          .map(function (p) {
            return `<a class="etiqueta etiqueta-pendiente" style="text-decoration:none;" href="proyecto.html?id=${encodeURIComponent(p.moduloId)}">⏳ ${escaparHtml(p.moduloId)} (${escaparHtml(obtenerNombreNivel(p.nivel))})</a>`;
          })
          .join("");

        return `
          <li class="barra-competencia-item">
            <div class="barra-competencia-cabecera">
              <a class="barra-competencia-enlace" href="#${escaparHtml(item.id)}">
                <strong>${escaparHtml(item.id.toUpperCase())}</strong> · ${escaparHtml(item.nombre)}
              </a>
              <span class="etiqueta ${item.nivelMasAltoValidado ? "etiqueta-primaria" : "etiqueta-neutra"}">
                ${escaparHtml(textoNivel)}
              </span>
            </div>
            <div
              class="barra-competencia-pista"
              role="progressbar"
              aria-label="${escaparHtml(item.nombre)}: ${escaparHtml(textoNivel)}"
              aria-valuenow="${item.indiceNivel}"
              aria-valuemin="0"
              aria-valuemax="4"
            >
              <div class="barra-competencia-relleno" style="width: ${item.porcentaje}%;"></div>
            </div>
            ${
              chipsValidados || chipsSinValidar
                ? `<div class="lista-chips-competencias" style="margin-top: 0.45rem;">${chipsValidados}${chipsSinValidar}</div>`
                : ""
            }
          </li>
        `;
      })
      .join("");

    const tarjetasHtml = RUTA.competencias
      .map(function (comp) {
        const resumenComp = balance.find(function (r) {
          return r.id === comp.id;
        });

        const modulosRelacionados = RUTA.modulos.filter(function (modulo) {
          return Array.isArray(modulo.competencias) && modulo.competencias.indexOf(comp.id) !== -1;
        });

        const enlacesModulos =
          modulosRelacionados.length > 0
            ? modulosRelacionados
                .map(function (m) {
                  return `<a class="etiqueta etiqueta-primaria" style="text-decoration:none;" href="modulo.html?id=${encodeURIComponent(m.id)}">Semana ${escaparHtml(m.semana)} · ${escaparHtml(m.titulo)}</a>`;
                })
                .join("")
            : `<span class="etiqueta etiqueta-neutra">Se trabajará en próximas semanas</span>`;

        const nivelesHtml = NIVELES_RUBRICA.map(function (nivel) {
          return `
            <div class="tarjeta-nivel-estatico">
              <strong>${escaparHtml(nivel.nombre)}</strong>
              <p>${formatearTextoSeguro(comp.niveles[nivel.clave] || "")}</p>
            </div>
          `;
        }).join("");

        return `
          <article class="tarjeta-competencia" id="${escaparHtml(comp.id)}">
            <div class="encabezado-modulo-top">
              <span class="etiqueta etiqueta-primaria">${escaparHtml(comp.id.toUpperCase())}</span>
              <h2 style="margin-bottom: 0;">${escaparHtml(comp.nombre)}</h2>
              ${
                resumenComp && resumenComp.nivelMasAltoValidado
                  ? `<span class="etiqueta etiqueta-acento">Validada: ${escaparHtml(resumenComp.nivelNombre)}</span>`
                  : ""
              }
            </div>
            <p>${formatearTextoSeguro(comp.descripcion)}</p>

            <div class="lista-chips-competencias" aria-label="Módulos donde se trabaja esta competencia">
              ${enlacesModulos}
            </div>

            <div class="niveles-grid">
              ${nivelesHtml}
            </div>
          </article>
        `;
      })
      .join("");

    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver al inicio</a>
      </div>

      <section class="seccion-bloque" aria-labelledby="titulo-competencias">
        <h1 id="titulo-competencias">Mi balance de competencias</h1>
        <p>
          En esta ruta no presentas exámenes de memoria. Cada competencia se valida con evidencias reales en tus
          proyectos (<strong>Inicial</strong>, <strong>En desarrollo</strong>, <strong>Logrado</strong> y
          <strong>Destacado</strong>).
        </p>

        <section class="tarjeta" style="margin-bottom: 1.5rem;" aria-labelledby="titulo-resumen-competencias">
          <h2 id="titulo-resumen-competencias">Nivel más alto validado por tu mentor</h2>
          ${
            hayValidaciones
              ? `<p style="color: var(--color-texto-secundario);">Este balance se actualiza con las competencias que tu mentor ha evaluado en tus proyectos revisados.</p>`
              : `<div class="alerta alerta-info" role="status" style="margin-bottom: 1rem;">
                   <span class="alerta-icono" aria-hidden="true">ℹ️</span>
                   <div class="alerta-cuerpo">
                     <p class="alerta-titulo">Tus competencias se validan cuando tu mentor revisa tus proyectos</p>
                     <p class="alerta-mensaje">Entrega tu primer proyecto para empezar a validar competencias reales en tu balance.</p>
                     <div class="alerta-acciones">
                       <a class="boton boton-primario" href="proyectos.html">Ir a Proyectos →</a>
                     </div>
                   </div>
                 </div>`
          }
          <ul class="lista-barras-competencias">
            ${barrasHtml}
          </ul>
          <div class="escala-barras-leyenda" aria-hidden="true">
            <span>1 · Inicial</span>
            <span>2 · En desarrollo</span>
            <span>3 · Logrado</span>
            <span>4 · Destacado</span>
          </div>
          <div class="grupo-acciones" style="margin-top: 1rem;">
            <a class="boton boton-primario" href="proyectos.html">Ir a Proyectos →</a>
          </div>
        </section>

        ${tarjetasHtml}
      </section>
    `;
  }

  // ===========================================================================
  // Página 3: Guía y plantilla de Bitácora (bitacora.html)
  // (El panel del mentor conectado a Supabase vive en js/mentor.js)
  // ===========================================================================

  function pintarBitacora() {
    contenedorPrincipal.innerHTML = `
      <div class="miga-pan">
        <a class="enlace-volver" href="index.html">← Volver al inicio</a>
      </div>

      <section class="seccion-bloque" aria-labelledby="titulo-bitacora">
        <h1 id="titulo-bitacora">Bitácora de aprendizaje y plantillas</h1>
        <p>
          En programación no aprende más quien escribe más rápido, sino quien entiende qué hizo, qué falló y cómo
          lo resolvió. Tu bitácora es un cuaderno corto en Markdown dentro de GitHub que te acompaña las 8 semanas.
        </p>

        <section class="tarjeta" style="margin-bottom: 1.4rem;" aria-labelledby="titulo-por-que-bitacora">
          <h2 id="titulo-por-que-bitacora">¿Por qué llevar una bitácora?</h2>
          <ul class="lista-reglas">
            <li><strong>Fija lo que aprendes:</strong> explicar un concepto con tus propias palabras revela de inmediato qué entendiste bien y qué te falta repasar.</li>
            <li><strong>Construye tu biblioteca personal de soluciones:</strong> cuando en 10.º grado te salga el mismo error en Git, CSS o JavaScript, lo resuelves en 30 segundos mirando tu bitácora.</li>
            <li><strong>Registra tu criterio frente a la IA:</strong> anotar qué preguntaste y si la respuesta era correcta te entrena para programar con criterio propio.</li>
            <li><strong>Es evidencia real:</strong> demuestra tu proceso semana a semana, no solo el archivo final.</li>
          </ul>
        </section>

        <section class="tarjeta" style="margin-bottom: 1.4rem;" aria-labelledby="titulo-crear-repo-bitacora">
          <h2 id="titulo-crear-repo-bitacora">Cómo crear tu repositorio <code>mi-bitacora</code></h2>
          <ol class="lista-reglas">
            <li>Entra a tu cuenta de GitHub y crea un repositorio nuevo llamado exactamente <code>mi-bitacora</code> (público, marcando la casilla <em>Add a README file</em>).</li>
            <li>Clónalo en tu carpeta de vacaciones desde la terminal de VS Code: <code>git clone [URL-de-tu-repo]</code>.</li>
            <li>Cada semana, crea un archivo nuevo usando la plantilla semanal: <code>semana-0.md</code>, <code>semana-1.md</code>, <code>semana-2.md</code>, etc.</li>
            <li>Al terminar tu entrada, guarda el avance con <code>git add .</code>, <code>git commit -m "agrega bitacora semana 0"</code> y <code>git push</code>.</li>
          </ol>
        </section>

        <section class="tarjeta" style="margin-bottom: 1.4rem;" aria-labelledby="titulo-github-template">
          <h2 id="titulo-github-template">Cómo poner <code>pull_request_template.md</code> en <code>.github/</code> de cada repo</h2>
          <p>
            Si guardas la plantilla de Pull Request dentro de una carpeta oculta llamada <code>.github</code> en la raíz de
            cada repositorio de tus proyectos, <strong>GitHub rellenará automáticamente la descripción</strong> cada vez que abras un Pull Request.
          </p>
          <ol class="lista-reglas" style="margin-bottom: 1rem;">
            <li>Descarga <a class="enlace-accion" href="plantillas/pull_request_template.md" download>pull_request_template.md</a>.</li>
            <li>En la raíz del repositorio de tu proyecto (en VS Code), crea una carpeta llamada <code>.github</code> (con el punto al inicio).</li>
            <li>Copia dentro el archivo respetando exactamente el nombre: <code>.github/pull_request_template.md</code>.</li>
            <li>Haz commit y push de ese archivo a <code>main</code>. Desde ese momento, cada PR nuevo abrirá ya con la plantilla lista.</li>
          </ol>
          <div class="bloque-codigo" style="margin-bottom: 0;">
            <div class="bloque-codigo-titulo">Estructura esperada en cada repositorio de proyecto</div>
            <pre><code>mi-proyecto/
├── .github/
│   └── pull_request_template.md   ← GitHub la detecta automáticamente
├── index.html
├── css/
└── README.md</code></pre>
          </div>
        </section>

        <section class="tarjeta" style="margin-bottom: 1.5rem;" aria-labelledby="titulo-plantilla-copiar">
          <h2 id="titulo-plantilla-copiar">Plantilla semanal lista para copiar</h2>
          <p>Usa esta estructura para crear <code>semana-0.md</code>, <code>semana-1.md</code>, etc. dentro de <code>mi-bitacora</code>.</p>

          <div class="grupo-acciones" style="margin-bottom: 0.75rem;">
            <button type="button" class="boton boton-primario" id="boton-copiar-bitacora">
              Copiar plantilla semanal
            </button>
            <a class="boton boton-secundario" href="plantillas/bitacora-semana.md" download>
              Descargar bitacora-semana.md
            </a>
          </div>
          <div id="estado-copiado-bitacora" class="estado-guardado" aria-live="polite"></div>

          <div class="bloque-codigo">
            <div class="bloque-codigo-titulo">plantillas/bitacora-semana.md</div>
            <pre><code>${escaparHtml(PLANTILLA_BITACORA_TEXTO)}</code></pre>
          </div>
        </section>

        <section aria-labelledby="titulo-otras-plantillas">
          <h2 id="titulo-otras-plantillas">Plantillas descargables (<code>/plantillas/</code>)</h2>
          <div class="cuadricula-plantillas">
            <article class="tarjeta">
              <h3><code>pull_request_template.md</code></h3>
              <p>Qué hice, cómo probarlo, capturas, autoevaluación y dudas para el mentor. Guárdala en <code>.github/</code>.</p>
              <a class="boton boton-secundario" href="plantillas/pull_request_template.md" download>Descargar plantilla de PR</a>
            </article>
            <article class="tarjeta">
              <h3><code>bitacora-semana.md</code></h3>
              <p>Objetivos, qué aprendí, qué me costó, prompts usados con la IA (y si acertó) y horas dedicadas.</p>
              <a class="boton boton-secundario" href="plantillas/bitacora-semana.md" download>Descargar plantilla semanal</a>
            </article>
            <article class="tarjeta">
              <h3><code>README-proyecto.md</code></h3>
              <p>Modelo de README para cada proyecto de vacaciones: descripción, demo, tecnologías y qué aprendí.</p>
              <a class="boton boton-secundario" href="plantillas/README-proyecto.md" download>Descargar README base</a>
            </article>
          </div>
        </section>
      </section>
    `;

    const botonCopiar = document.getElementById("boton-copiar-bitacora");
    const estadoCopiado = document.getElementById("estado-copiado-bitacora");

    if (botonCopiar) {
      botonCopiar.addEventListener("click", function () {
        copiarAlPortapapeles(
          PLANTILLA_BITACORA_TEXTO,
          function () {
            if (estadoCopiado) {
              estadoCopiado.textContent = "Plantilla copiada. Pégala en semana-X.md dentro de tu repo mi-bitacora.";
            }
            if (window.TOASTS) {
              window.TOASTS.mostrar({ tipo: "exito", mensaje: "Plantilla semanal copiada al portapapeles" });
            }
            anunciar("Plantilla semanal de bitácora copiada al portapapeles.");
          },
          function () {
            if (estadoCopiado) {
              estadoCopiado.textContent = "No se pudo copiar automáticamente; puedes seleccionarla del bloque o descargar el archivo.";
            }
          }
        );
      });
    }
  }

  // ===========================================================================
  // Arranque según la página abierta
  // ===========================================================================

  function iniciar() {
    iniciarSelectorTema();

    if (!RUTA || !Array.isArray(RUTA.modulos)) {
      if (contenedorPrincipal) {
        contenedorPrincipal.innerHTML =
          "<section class='tarjeta'><h1>No se cargó data/ruta.js</h1><p>Verifica que el archivo exista en la carpeta <code>data/</code>.</p></section>";
      }
      return;
    }

    if (!PROGRESO.estaDisponible()) {
      PROGRESO.mostrarAvisoSinStorageUnaVez();
    }

    actualizarCabeceraProgreso();
    pintarAlertasGlobales();

    window.addEventListener("offline", function () {
      pintarAlertasGlobales();
    });
    window.addEventListener("online", function () {
      pintarAlertasGlobales();
      if (window.TOASTS && typeof window.TOASTS.mostrar === "function") {
        window.TOASTS.mostrar({ tipo: "exito", mensaje: "Conexión recuperada" });
      }
    });

    const pagina = contenedorPrincipal ? contenedorPrincipal.getAttribute("data-pagina") : "";

    function pintarPaginaActual() {
      if (pagina === "inicio") {
        pintarPortada();
      } else if (pagina === "competencias") {
        pintarCompetencias();
      } else if (pagina === "bitacora") {
        pintarBitacora();
      }
      // mentor.html delega a js/mentor.js y modulo.html a js/render-modulo.js.
    }

    pintarPaginaActual();

    // Si la sesión ya estaba resuelta al iniciar app.js, disparamos la carga de datos de portada/competencias.
    const estadoInicialSesion = window.SESION ? window.SESION.obtenerEstado() : null;
    if (estadoInicialSesion && estadoInicialSesion.sesion && !estadoInicialSesion.cargando) {
      if (ACCESO && ACCESO.esMentor(estadoInicialSesion) && pagina === "inicio") {
        cargarResumenMentorPortada().then(function () {
          pintarPaginaActual();
        });
      } else if (pagina === "inicio" || pagina === "competencias") {
        Promise.all([cargarEntregasUsuario(), cargarValidacionesUsuario()]).then(function () {
          pintarPaginaActual();
        });
      }
    }

    // Al cambiar la sesión o cargarse el rol desde Supabase, refrescamos las vistas dependientes de rol.
    if (window.SESION && typeof window.SESION.suscribirse === "function") {
      window.SESION.suscribirse(function (estado) {
        datosProgreso = PROGRESO.cargar();
        actualizarCabeceraProgreso();
        pintarAlertasGlobales();
        if (pagina === "inicio" || pagina === "competencias") {
          if (estado && estado.sesion && !estado.cargando) {
            if (ACCESO && ACCESO.esMentor(estado) && pagina === "inicio") {
              cargarResumenMentorPortada().then(function () {
                pintarPaginaActual();
              });
            } else {
              Promise.all([cargarEntregasUsuario(), cargarValidacionesUsuario()]).then(function () {
                pintarPaginaActual();
              });
            }
          } else {
            entregasUsuarioMapa = {};
            validacionesUsuarioLista = [];
            pintarPaginaActual();
          }
        }
      });
    }

    // Al hidratar datos desde Supabase, actualizamos el progreso en memoria y redibujamos.
    if (PROGRESO && typeof PROGRESO.suscribirseSincronizacion === "function") {
      PROGRESO.suscribirseSincronizacion(function (nuevosDatos) {
        datosProgreso = nuevosDatos;
        actualizarCabeceraProgreso();
        if (pagina === "inicio" || pagina === "competencias") {
          pintarPaginaActual();
        }
      });
    }
    // Si pagina === "modulo", js/render-modulo.js toma el relevo al cargar.
  }

  window.APP = {
    CICLO_FASES: CICLO_FASES,
    NIVELES_RUBRICA: NIVELES_RUBRICA,
    ESTADOS_ENTREGA: ESTADOS_ENTREGA,
    obtenerEstadoEntregaInfo: obtenerEstadoEntregaInfo,
    cargarEntregasUsuario: cargarEntregasUsuario,
    guardarEntregaModulo: guardarEntregaModulo,
    cargarEvaluacionesMentorModulo: cargarEvaluacionesMentorModulo,
    escaparHtml: escaparHtml,
    formatearTextoSeguro: formatearTextoSeguro,
    esUrlWebValida: esUrlWebValida,
    anunciar: anunciar,
    notificarErrorSupabase: notificarErrorSupabase,
    pintarAlertasGlobales: pintarAlertasGlobales,
    obtenerNombreCompetencia: obtenerNombreCompetencia,
    obtenerNombreNivel: obtenerNombreNivel,
    actualizarCabeceraProgreso: actualizarCabeceraProgreso,
    copiarAlPortapapeles: copiarAlPortapapeles,
    obtenerEstadoProgreso: obtenerEstadoProgreso,
    guardarEstadoProgreso: guardarEstadoProgreso,
    obtenerEntregasUsuarioMapa: function () {
      return entregasUsuarioMapa;
    }
  };

  iniciar();
})();
