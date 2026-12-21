const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/notificaciones.js — funciones puras, seguridad de enlaces, Realtime y alertas globales", () => {
  it("esEnlaceInternoSeguro valida lista blanca de páginas de la guía y rechaza esquemas/dominios peligrosos", async () => {
    const { window } = await crearEntorno();
    const { esEnlaceInternoSeguro } = window.NOTIFICACIONES;
    assert.equal(typeof esEnlaceInternoSeguro, "function");

    // Rutas permitidas
    assert.equal(esEnlaceInternoSeguro("index.html"), true);
    assert.equal(esEnlaceInternoSeguro("modulo.html?id=m0e"), true);
    assert.equal(esEnlaceInternoSeguro("proyecto.html?id=m2"), true);
    assert.equal(esEnlaceInternoSeguro("proyectos.html"), true);
    assert.equal(esEnlaceInternoSeguro("competencias.html#c1"), true);
    assert.equal(esEnlaceInternoSeguro("bitacora.html"), true);
    assert.equal(esEnlaceInternoSeguro("mentor.html?estudiante=abc-123&proyecto=m2"), true);

    // Rutas rechazadas
    assert.equal(esEnlaceInternoSeguro("https://evil.com/phish"), false);
    assert.equal(esEnlaceInternoSeguro("http://github.com/u/r"), false);
    assert.equal(esEnlaceInternoSeguro("//evil.com/proyecto.html"), false);
    assert.equal(esEnlaceInternoSeguro("javascript:alert(1)"), false);
    assert.equal(esEnlaceInternoSeguro("data:text/html,<script>alert(1)</script>"), false);
    assert.equal(esEnlaceInternoSeguro("otra-pagina.html?id=1"), false);
    assert.equal(esEnlaceInternoSeguro("/proyecto.html?id=m2"), false);
    assert.equal(esEnlaceInternoSeguro(""), false);
    assert.equal(esEnlaceInternoSeguro(null), false);
  });

  it("funciones puras: agruparNotificaciones, contarNoLeidas, textoContador, iconoNotificacion y debeMarcarseAlAbrir", async () => {
    const { window } = await crearEntorno();
    const N = window.NOTIFICACIONES;

    assert.equal(N.textoContador(0), "");
    assert.equal(N.textoContador(5), "5");
    assert.equal(N.textoContador(9), "9");
    assert.equal(N.textoContador(10), "9+");
    assert.equal(N.textoContador(42), "9+");

    assert.equal(N.iconoNotificacion("cuenta_aprobada"), "🔓");
    assert.equal(N.iconoNotificacion("entrega_cambios"), "🔧");
    assert.equal(N.iconoNotificacion("entrega_aprobada"), "✅");
    assert.equal(N.iconoNotificacion("mensaje_nuevo"), "💬");

    // Agrupación: mismo enlace + tipos relacionados en < 2 minutos → una sola entrada con el título más importante
    const t0 = "2026-12-21T10:00:00.000Z";
    const t30s = "2026-12-21T10:00:30.000Z";
    const t10m = "2026-12-21T10:10:00.000Z";
    const lista = [
      { id: 2, tipo: "mensaje_nuevo", titulo: "Tu mentor te escribió", mensaje: "Tu mentor pidió cambios: falta responsive", enlace: "proyecto.html?id=m3", creado_en: t30s, leida_en: null },
      { id: 1, tipo: "entrega_cambios", titulo: "Tu mentor te pidió cambios", mensaje: "Falta responsive", enlace: "proyecto.html?id=m3", creado_en: t0, leida_en: null },
      { id: 3, tipo: "mensaje_nuevo", titulo: "Tu mentor te escribió", mensaje: "Otro mensaje más tarde", enlace: "proyecto.html?id=m3", creado_en: t10m, leida_en: "2026-12-21T10:11:00.000Z" }
    ];

    assert.equal(N.contarNoLeidas(lista), 2);
    const agrupadas = N.agruparNotificaciones(lista);
    assert.equal(agrupadas.length, 2, "Los 2 eventos en < 2 min con el mismo enlace deben agruparse en 1");
    assert.equal(agrupadas[0].tipo, "mensaje_nuevo", "El más reciente (10 min después) queda separado");
    assert.equal(agrupadas[1].tipo, "entrega_cambios", "Dentro del grupo gana el título más importante (entrega_cambios sobre mensaje_nuevo)");
    assert.deepEqual(Array.from(agrupadas[1].idsAgrupados).sort(), [1, 2]);

    // debeMarcarseAlAbrir
    assert.equal(N.debeMarcarseAlAbrir("proyecto.html?id=m2", "https://u.github.io/ruta-frontend/proyecto.html?id=m2"), true);
    assert.equal(N.debeMarcarseAlAbrir("proyecto.html?id=m2", "https://u.github.io/ruta-frontend/proyecto.html?id=m3"), false);
    assert.equal(
      N.debeMarcarseAlAbrir(
        "mentor.html?estudiante=est-1&proyecto=m2",
        "https://u.github.io/ruta-frontend/mentor.html?estudiante=est-1&proyecto=m2"
      ),
      true
    );
    assert.equal(N.debeMarcarseAlAbrir("https://evil.com/proyecto.html?id=m2", "https://u.github.io/proyecto.html?id=m2"), false);
  });

  it("campana 🔔: nunca inserta en notificaciones, solo actualiza leida_en, reacciona a Realtime y rechaza enlaces inseguros", async () => {
    const ent = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      pagina: "inicio",
      pathname: "/ruta-frontend/index.html",
      tablas: {
        notificaciones: [
          {
            id: 10,
            usuario_id: "est-1",
            tipo: "entrega_cambios",
            titulo: "Tu mentor te pidió cambios",
            mensaje: "Revisa el contraste en m2",
            enlace: "proyecto.html?id=m2",
            modulo_id: "m2",
            creado_en: "2026-12-21T09:00:00.000Z",
            leida_en: null
          },
          {
            id: 11,
            usuario_id: "est-1",
            tipo: "mensaje_nuevo",
            titulo: "Enlace sospechoso",
            mensaje: "Intento externo",
            enlace: "https://evil.com/phish",
            modulo_id: "m2",
            creado_en: "2026-12-21T08:00:00.000Z",
            leida_en: null
          }
        ]
      }
    });
    await ent.esperarMicrotareas(50);

    // 1. Campana visible con contador "2" y aria-label correcto
    const campana = ent.document.getElementById("boton-campana-notificaciones");
    assert.ok(campana, "Debe renderizarse la campana con sesión");
    assert.equal(campana.getAttribute("aria-label"), "Notificaciones: 2 sin leer");

    // 2. Realtime INSERT sube el contador a 3 y dispara un TOAST con el título
    ent.supabaseFalso.emitirRealtime("notificaciones", {
      id: 12,
      usuario_id: "est-1",
      tipo: "entrega_aprobada",
      titulo: "¡Tu proyecto fue aprobado! 🎉",
      mensaje: "Proyecto m2",
      enlace: "proyecto.html?id=m2",
      modulo_id: "m2",
      creado_en: "2026-12-21T10:00:00.000Z",
      leida_en: null
    });
    await ent.esperarMicrotareas(20);
    const campanaActualizada = ent.document.getElementById("boton-campana-notificaciones");
    assert.equal(campanaActualizada.getAttribute("aria-label"), "Notificaciones: 3 sin leer");
    const contenedorToasts = ent.document.getElementById("contenedor-toasts");
    assert.ok(
      contenedorToasts && contenedorToasts.textContent.includes("¡Tu proyecto fue aprobado!"),
      "Al llegar una notificación por Realtime debe mostrar un toast con su título"
    );

    // 3. Navegar a un enlace inseguro NO navega y deja aviso en consola
    const urlAntes = ent.window.location.href;
    const navego = ent.window.NOTIFICACIONES.navegarSeguro("https://evil.com/phish");
    assert.equal(navego, false);
    assert.equal(ent.window.location.href, urlAntes);
    assert.ok(ent.consolaMensajes.warn.length > 0, "Debe registrar aviso en consola ante enlace inseguro");

    // 4. Marcar todas como leídas solo actualiza leida_en y NUNCA hace insert en notificaciones
    await ent.window.NOTIFICACIONES.marcarTodasComoLeidas();
    const opsNotif = ent.supabaseFalso.llamadas.filter((c) => c.tabla === "notificaciones");
    assert.equal(
      opsNotif.some((c) => c.operacion === "insert" || c.operacion === "upsert"),
      false,
      "El cliente jamás debe insertar en la tabla notificaciones"
    );
    const upd = opsNotif.find((c) => c.operacion === "update");
    assert.ok(upd, "Debe hacer update al marcar leídas");
    assert.deepEqual(Object.keys(upd.datos), ["leida_en"], "Solo puede actualizar la columna leida_en");

    ent.window.TOASTS.limpiarTodos();
  });

  it("alertas globales: banner sin conexión, toast al reconectar, file:// con ALERTAS y bienvenida-aprobada cerrable", async () => {
    // 1. Offline → banner de aviso; al volver online → toast de éxito "Conexión recuperada"
    const ent = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      online: false,
      pagina: "inicio"
    });
    const zonaGlobal = ent.document.getElementById("zona-alertas-globales");
    assert.ok(
      zonaGlobal.textContent.includes("Estás sin conexión: lo que hagas se guardará al reconectar"),
      "Debe mostrar banner fijo de sin conexión"
    );
    assert.ok(
      zonaGlobal.textContent.includes("Empieza por Prepara tu computador"),
      "La primera vez como estudiante aprobado debe mostrar el aviso cerrable bienvenida-aprobada"
    );

    ent.establecerOnline(true);
    ent.window.dispatchEvent(new ent.window.Event("online"));
    const toasts = ent.document.getElementById("contenedor-toasts");
    assert.ok(toasts && toasts.textContent.includes("Conexión recuperada"));
    ent.window.TOASTS.limpiarTodos();

    // 2. Protocolo file:// usa ALERTAS
    const entFile = await crearEntorno({
      rol: null,
      protocol: "file:",
      origin: "file://",
      pagina: "inicio"
    });
    const zonaFile = entFile.document.getElementById("zona-alertas-globales");
    assert.ok(
      zonaFile.textContent.includes("Para iniciar sesión abre la guía con Live Server o desde GitHub Pages"),
      "El aviso de file:// debe pintarse con ALERTAS en zona-alertas-globales"
    );
  });
});
