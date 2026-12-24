const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("Chat directo — componente generalizado, helpers puros, seguridad y bandeja mentor", () => {
  it("hilo 'directo': no se bloquea por progresión para estudiante, y SÍ se bloquea para rol pendiente", async () => {
    // 1. Estudiante sin ningún progreso (m0 sin completar): aun así puede escribir en hilo "directo"
    const entEst = await crearEntorno({
      rol: "estudiante",
      uid: "est-nuevo",
      incluirChat: true
    });

    const contEst = entEst.document.createElement("div");
    entEst.document.body.appendChild(contEst);
    const chatEst = entEst.window.CHAT_ENTREGA.montarChat(contEst, {
      estudianteId: "est-nuevo",
      hilo: "directo",
      miId: "est-nuevo",
      rol: "estudiante",
      puedeEscribir: true
    });
    assert.ok(
      contEst.innerHTML.includes("chat-formulario"),
      "Estudiante debe ver el formulario en el hilo directo sin depender de progresión"
    );
    const resEnvio = await chatEst.enviarTexto("Hola mentor, tengo una duda inicial");
    assert.equal(resEnvio.error, null, "El envío en hilo directo no debe bloquearse por progresión");
    const inserts = entEst.supabaseFalso.llamadas.filter(
      (c) => c.tabla === "mensajes_entrega" && c.operacion === "insert"
    );
    assert.equal(inserts.length, 1);
    assert.equal(inserts[0].datos.modulo_id, "directo");
    chatEst.desmontar();

    // 2. Usuario con rol pendiente: no tiene formulario y ve el aviso esperado
    const entPend = await crearEntorno({
      rol: "pendiente",
      uid: "pend-1",
      incluirChat: true
    });
    const contPend = entPend.document.createElement("div");
    entPend.document.body.appendChild(contPend);
    const chatPend = entPend.window.CHAT_ENTREGA.montarChat(contPend, {
      estudianteId: "pend-1",
      hilo: "directo",
      miId: "pend-1",
      rol: "pendiente",
      puedeEscribir: false
    });
    assert.equal(
      contPend.innerHTML.includes('id="chat-formulario"'),
      false,
      "Un usuario pendiente no debe ver el formulario de chat directo"
    );
    assert.ok(
      (contPend.textContent + contPend.innerHTML).includes(
        "Podrás escribirle a tu mentor cuando apruebe tu cuenta"
      ),
      "Un usuario pendiente debe ver el aviso de espera de aprobación"
    );
    const resPend = await chatPend.enviarTexto("Intento escribir");
    assert.ok(resPend.error, "Un usuario pendiente no puede enviar mensajes");
    chatPend.desmontar();
  });

  it("agruparConversaciones: agrupa por (estudiante, hilo), cuenta no leídos y fija directo primero para estudiante", async () => {
    const { window } = await crearEntorno({ rol: "estudiante", uid: "est-1", incluirChat: true });
    const { agruparConversaciones } = window.CHAT_ENTREGA;
    assert.equal(typeof agruparConversaciones, "function", "Debe exportar agruparConversaciones");

    const mensajes = [
      {
        id: 1,
        estudiante_id: "est-1",
        modulo_id: "m2",
        autor_id: "mentor-1",
        texto: "Revisa el header semántico",
        creado_en: "2026-12-24T12:00:00Z"
      },
      {
        id: 2,
        estudiante_id: "est-1",
        modulo_id: "m2",
        autor_id: "mentor-1",
        texto: "También agrega alt a las imágenes",
        creado_en: "2026-12-24T13:00:00Z"
      },
      {
        id: 3,
        estudiante_id: "est-1",
        modulo_id: "directo",
        autor_id: "est-1",
        texto: "Hola mentor, ya empecé",
        creado_en: "2026-12-23T10:00:00Z"
      },
      {
        id: 4,
        estudiante_id: "est-2",
        modulo_id: "directo",
        autor_id: "est-2",
        texto: "Tengo una pregunta de Git",
        creado_en: "2026-12-24T14:00:00Z"
      }
    ];

    const lecturas = [
      { usuario_id: "est-1", estudiante_id: "est-1", modulo_id: "m2", leido_hasta: "2026-12-24T12:30:00Z" }
    ];

    // Vista estudiante: directo siempre primero aunque m2 sea más reciente
    const paraEst = agruparConversaciones(
      mensajes.filter((m) => m.estudiante_id === "est-1"),
      lecturas,
      "est-1",
      { fijarDirectoParaEstudianteId: "est-1" }
    );
    assert.equal(paraEst.length, 2);
    assert.equal(paraEst[0].hilo, "directo", "Para el estudiante, el hilo directo debe ir siempre primero");
    assert.equal(paraEst[0].noLeidos, 0, "Sus propios mensajes no cuentan como no leídos");
    assert.equal(paraEst[1].hilo, "m2");
    assert.equal(paraEst[1].ultimoMensaje, "También agrega alt a las imágenes");
    assert.equal(paraEst[1].noLeidos, 1, "Solo 1 mensaje del mentor es posterior a leido_hasta");

    // Vista estudiante sin ningún mensaje aún: igual incluye directo fijado vacío
    const vacioEst = agruparConversaciones([], [], "est-1", { fijarDirectoParaEstudianteId: "est-1" });
    assert.equal(vacioEst.length, 1);
    assert.equal(vacioEst[0].hilo, "directo");

    // Vista mentor: ordenado por última fecha descendente
    const paraMentor = agruparConversaciones(mensajes, [], "mentor-1");
    assert.equal(paraMentor.length, 3);
    assert.equal(paraMentor[0].estudianteId, "est-2");
    assert.equal(paraMentor[0].hilo, "directo");
    assert.equal(paraMentor[0].noLeidos, 1);
    assert.equal(paraMentor[1].hilo, "m2");
    assert.equal(paraMentor[1].noLeidos, 0, "Mensajes enviados por el propio mentor no son no leídos para él");
  });

  it("separadoresDeDia y agruparConsecutivos: 'Hoy', 'Ayer', fecha y avatar solo en el primero", async () => {
    const { window } = await crearEntorno({ rol: "estudiante", incluirChat: true });
    const { separadoresDeDia, agruparConsecutivos } = window.CHAT_ENTREGA;
    assert.equal(typeof separadoresDeDia, "function");
    assert.equal(typeof agruparConsecutivos, "function");

    const ref = new Date("2026-12-24T15:00:00Z");
    const msgs = [
      { id: 1, autor_id: "m1", texto: "Viejo", creado_en: "2026-12-21T14:00:00Z" },
      { id: 2, autor_id: "m1", texto: "Ayer 1", creado_en: "2026-12-23T14:00:00Z" },
      { id: 3, autor_id: "m1", texto: "Ayer 2", creado_en: "2026-12-23T14:05:00Z" },
      { id: 4, autor_id: "e1", texto: "Hoy 1", creado_en: "2026-12-24T10:00:00Z" },
      { id: 5, autor_id: "e1", texto: "Hoy 2", creado_en: "2026-12-24T10:02:00Z" }
    ];

    const conDias = separadoresDeDia(msgs, ref);
    assert.equal(conDias[0].etiquetaDia.toLowerCase().includes("21"), true);
    assert.equal(conDias[1].etiquetaDia, "Ayer");
    assert.equal(conDias[2].etiquetaDia, null, "Segundo mensaje del mismo día no repite separador");
    assert.equal(conDias[3].etiquetaDia, "Hoy");
    assert.equal(conDias[4].etiquetaDia, null);

    const agrupados = agruparConsecutivos(conDias);
    assert.equal(agrupados[0].esPrimeroDeGrupo, true);
    assert.equal(agrupados[1].esPrimeroDeGrupo, true, "Cambio de día inicia nuevo grupo");
    assert.equal(agrupados[2].esPrimeroDeGrupo, false, "Mismo autor y mismo día se agrupa sin repetir avatar");
    assert.equal(agrupados[3].esPrimeroDeGrupo, true, "Cambio de autor inicia nuevo grupo");
    assert.equal(agrupados[4].esPrimeroDeGrupo, false);
  });

  it("enlazarTexto: convierte solo https:// con createElement y deja http, javascript: y <script> literales", async () => {
    const { window, document } = await crearEntorno({ rol: "estudiante", incluirChat: true });
    const { enlazarTexto } = window.CHAT_ENTREGA;
    assert.equal(typeof enlazarTexto, "function");

    const texto =
      'Mira https://developer.mozilla.org/es/docs y http://inseguro.test o javascript:alert(1) <script>alert(1)</script>';
    const contenedor = document.createElement("p");
    contenedor.appendChild(enlazarTexto(texto, document));

    const enlaces = contenedor.querySelectorAll("a");
    assert.equal(enlaces.length, 1, "Solo debe crear enlace para https://");
    assert.equal(enlaces[0].getAttribute("href"), "https://developer.mozilla.org/es/docs");
    assert.equal(enlaces[0].getAttribute("target"), "_blank");
    assert.equal(enlaces[0].getAttribute("rel"), "noopener noreferrer");

    assert.equal(contenedor.querySelector("script"), null, "Nunca debe crear nodos <script>");
    assert.ok(contenedor.textContent.includes("javascript:alert(1)"), "javascript: queda como texto plano");
    assert.ok(contenedor.textContent.includes("<script>alert(1)</script>"), "<script> queda literal");
    assert.doesNotMatch(contenedor.innerHTML, /<script/i, "HTML serializado nunca contiene <script> sin escapar");
  });

  it("esEnlaceInternoSeguro acepta mensajes.html y mentor.html?estudiante=...&chat=directo, y existe TEXTO_TIEMPO_RESPUESTA", async () => {
    const { window } = await crearEntorno({ rol: "estudiante" });
    const { esEnlaceInternoSeguro } = window.NOTIFICACIONES;
    assert.equal(esEnlaceInternoSeguro("mensajes.html"), true);
    assert.equal(esEnlaceInternoSeguro("mentor.html?estudiante=u-123&chat=directo"), true);
    assert.equal(esEnlaceInternoSeguro("https://evil.test/mensajes.html"), false);
    assert.equal(
      typeof window.TEXTO_TIEMPO_RESPUESTA,
      "string",
      "js/config.js debe definir TEXTO_TIEMPO_RESPUESTA"
    );
    assert.ok(window.TEXTO_TIEMPO_RESPUESTA.length > 0);
  });

  it("bandeja de mensajes del mentor: hace máx. 2 consultas (límite 500) y la segunda página usa .lt('creado_en', ultimo)", async () => {
    const tablas = {
      perfiles: [
        { id: "mentor-1", usuario_github: "profe", nombre: "Esteban", rol: "mentor", creado_en: "2026-12-01T10:00:00Z" },
        { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: "2026-12-02T10:00:00Z" }
      ],
      mensajes_entrega: [
        { id: 10, estudiante_id: "est-1", modulo_id: "directo", autor_id: "est-1", texto: "Más reciente", creado_en: "2026-12-24T12:00:00Z" },
        { id: 9, estudiante_id: "est-1", modulo_id: "m1", autor_id: "est-1", texto: "Anterior", creado_en: "2026-12-20T10:00:00Z" },
        { id: 8, estudiante_id: "est-1", modulo_id: "m0", autor_id: "est-1", texto: "Antiguo", creado_en: "2026-12-10T08:00:00Z" }
      ],
      lecturas_entrega: []
    };

    const { window, supabaseFalso } = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "profe",
      pagina: "mentor",
      incluirMentor: true,
      tablas
    });

    assert.ok(window.MENTOR_PANEL && typeof window.MENTOR_PANEL.cargarBandejaMensajes === "function");

    // Limpiamos historial previo al abrir explícitamente la bandeja de mensajes
    supabaseFalso.llamadas.length = 0;

    const pagina1 = await window.MENTOR_PANEL.cargarBandejaMensajes({ limite: 2 });
    assert.ok(
      supabaseFalso.llamadas.length <= 2,
      `La bandeja debe hacer como máximo 2 consultas, hizo ${supabaseFalso.llamadas.length}`
    );
    const llamadaMsg1 = supabaseFalso.llamadas.find((c) => c.tabla === "mensajes_entrega");
    assert.ok(llamadaMsg1, "Debe consultar mensajes_entrega");
    assert.equal(llamadaMsg1.limite, 2);
    assert.equal(pagina1.ultimoCreadoEn, "2026-12-20T10:00:00Z");

    // Segunda página: "Cargar conversaciones anteriores" debe pedir creado_en < ultimoCreadoEn
    supabaseFalso.llamadas.length = 0;
    const pagina2 = await window.MENTOR_PANEL.cargarBandejaMensajes({
      antesDe: pagina1.ultimoCreadoEn,
      limite: 2
    });
    const llamadaMsg2 = supabaseFalso.llamadas.find((c) => c.tabla === "mensajes_entrega");
    assert.ok(llamadaMsg2, "La segunda página debe consultar mensajes_entrega");
    const filtroLt = (llamadaMsg2.filtros || []).find(
      (f) => f.tipo === "lt" && f.columna === "creado_en" && f.valor === "2026-12-20T10:00:00Z"
    );
    assert.ok(filtroLt, "La segunda página debe filtrar con .lt('creado_en', ultimoCreadoEn)");
    assert.equal(pagina2.mensajesNuevos.length, 1);
    assert.equal(pagina2.mensajesNuevos[0].id, 8);
  });

  it("vista del estudiante (mensajes.html) muestra mentores reales con 'Tus mentores' si hay más de uno", async () => {
    const tablas = {
      perfiles: [
        { id: "est-1", usuario_github: "salomon", nombre: "Salomón", rol: "estudiante", creado_en: "2026-12-01T10:00:00Z" },
        { id: "m-1", usuario_github: "profe1", nombre: "Esteban", avatar_url: "https://example.com/a.png", rol: "mentor", creado_en: "2026-12-01T10:00:00Z" },
        { id: "m-2", usuario_github: "profe2", nombre: "Camila", avatar_url: "https://example.com/b.png", rol: "mentor", creado_en: "2026-12-01T10:00:00Z" }
      ],
      mensajes_entrega: [],
      lecturas_entrega: []
    };

    const { window, document } = await crearEntorno({
      rol: "estudiante",
      uid: "est-1",
      usuarioGithub: "salomon",
      pagina: "mensajes",
      pathname: "/ruta-frontend/mensajes.html",
      incluirVistaMensajes: true,
      tablas
    });

    await new Promise((r) => setTimeout(r, 40));
    const contenido = document.getElementById("contenido-principal").innerHTML;
    assert.ok(contenido.includes("Tus mentores"), "Con >1 mentor debe mostrar 'Tus mentores' en cabecera");
    assert.ok(contenido.includes("avatares-apilados"), "Con >1 mentor debe apilar sus avatares");
    assert.ok(contenido.includes(window.TEXTO_TIEMPO_RESPUESTA), "Debe mostrar TEXTO_TIEMPO_RESPUESTA");
  });
});
