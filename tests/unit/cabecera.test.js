const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { crearEntorno, RAIZ_PROYECTO } = require("../helpers/entorno");

describe("Rediseño Entrega 1 — Bug #0, tokens, iconos SVG y cabecera por rol", () => {
  it("Bug #0 y sistema de diseño: css/tokens.css existe con [hidden] !important y sin sesión la cabecera no muestra ningún % ni texto de guardado", async () => {
    const tokensPath = path.join(RAIZ_PROYECTO, "css", "tokens.css");
    assert.ok(fs.existsSync(tokensPath), "Debe existir css/tokens.css");
    const tokensCss = fs.readFileSync(tokensPath, "utf8");
    assert.match(tokensCss, /\[hidden\]\s*\{[^}]*display:\s*none\s*!important/, "tokens.css debe incluir [hidden] { display: none !important }");
    assert.ok(tokensCss.includes("#FAF7F2") && tokensCss.includes("#121110"), "tokens.css debe definir paleta clara y oscura");

    // Verificar en los 7 HTML que no traen estáticamente "0% completado" ni "Inicia sesión para guardar"
    for (const htmlFile of ["index.html", "modulo.html", "proyectos.html", "proyecto.html", "competencias.html", "bitacora.html", "mentor.html"]) {
      const src = fs.readFileSync(path.join(RAIZ_PROYECTO, htmlFile), "utf8");
      assert.equal(src.includes("0% completado"), false, `${htmlFile} no debe traer texto estático '0% completado'`);
      assert.equal(src.includes("Inicia sesión para guardar"), false, `${htmlFile} no debe traer texto estático 'Inicia sesión para guardar'`);
      assert.ok(src.indexOf('css/tokens.css') !== -1 && src.indexOf('css/tokens.css') < src.indexOf('css/estilos.css'), `${htmlFile} debe cargar tokens.css antes de estilos.css`);
    }

    // Sin sesión en el DOM: ningún porcentaje ni barra de progreso en la cabecera
    const ent = await crearEntorno({ rol: null, pagina: "inicio" });
    const cab = ent.document.getElementById("cabecera-sitio");
    assert.equal(cab.textContent.includes("%"), false, "Sin sesión la cabecera no debe contener ningún porcentaje");
    assert.equal(cab.textContent.includes("Guardado"), false, "Sin sesión la cabecera no debe mostrar texto de guardado");
    assert.equal(ent.document.getElementById("barra-progreso-cabecera-fino").hidden, true);
  });

  it("img/iconos.svg incluye nota de licencia ISC y todos los símbolos requeridos", () => {
    const svgPath = path.join(RAIZ_PROYECTO, "img", "iconos.svg");
    assert.ok(fs.existsSync(svgPath), "Debe existir img/iconos.svg");
    const svg = fs.readFileSync(svgPath, "utf8");
    assert.match(svg, /ISC/i, "img/iconos.svg debe incluir la nota de licencia ISC en un comentario");

    const requeridos = [
      "inicio", "libro", "play", "gamepad", "birrete", "brujula", "llave-inglesa",
      "martillo", "bot", "cuaderno", "bandera", "candado", "check-circle", "circulo",
      "campana", "sol", "luna", "salir", "menu", "x", "chevron-down", "external-link",
      "mensaje", "bandeja", "usuarios", "alerta", "info"
    ];
    for (const id of requeridos) {
      assert.ok(svg.includes(`id="${id}"`), `img/iconos.svg debe contener <symbol id="${id}">`);
    }
  });

  it("navegación por rol en los 4 estados: Mentor/Panel nunca aparece para quien no es mentor", async () => {
    const { window } = await crearEntorno({ rol: null });
    const { enlacesPorRol } = window.CABECERA;
    assert.equal(typeof enlacesPorRol, "function");

    const navAnon = Array.from(enlacesPorRol("sin_sesion", "inicio"), (e) => e.texto);
    assert.deepEqual(navAnon, ["Inicio", "Cómo funciona"]);
    assert.equal(navAnon.includes("Mentor") || navAnon.includes("Panel"), false);

    const navPend = Array.from(enlacesPorRol("pendiente", "inicio"), (e) => e.texto);
    assert.deepEqual(navPend, ["Inicio", "Cómo funciona"]);
    assert.equal(navPend.includes("Mentor") || navPend.includes("Panel"), false);

    const navEst = Array.from(enlacesPorRol("estudiante", "proyectos"), (e) => e.texto);
    assert.deepEqual(navEst, ["Inicio", "Clases", "Proyectos", "Mensajes", "Competencias", "Bitácora"]);
    assert.equal(navEst.includes("Mentor") || navEst.includes("Panel"), false);

    const navMentor = Array.from(enlacesPorRol("mentor", "mentor", 3), (e) => e.texto);
    assert.deepEqual(navMentor, ["Inicio", "Panel", "Proyectos", "Clases"]);

    // Comprobar en el DOM que estudiante NO tiene enlace a mentor.html
    const entEst = await crearEntorno({ rol: "estudiante", uid: "est-1", pagina: "inicio" });
    const navHtmlEst = entEst.document.getElementById("nav-principal-lista").innerHTML + entEst.document.getElementById("nav-principal-lista").textContent;
    assert.equal(navHtmlEst.includes("mentor.html"), false, "El estudiante no debe ver enlace a mentor.html");
    assert.equal(navHtmlEst.includes("Mentor"), false);
  });

  it("menú de usuario abre y cierra con teclado, actualiza aria-expanded, y botones de icono llevan aria-label", async () => {
    const ent = await crearEntorno({ rol: "estudiante", uid: "est-1", usuarioGithub: "salomon", pagina: "inicio" });
    const btnMenu = ent.document.getElementById("boton-menu-usuario");
    assert.ok(btnMenu, "Con sesión debe existir el botón #boton-menu-usuario");
    assert.equal(btnMenu.getAttribute("aria-expanded"), "false");

    // Abrir con clic
    btnMenu.click();
    assert.equal(btnMenu.getAttribute("aria-expanded"), "true");
    const panel = ent.document.getElementById("desplegable-usuario");
    assert.ok(panel && !panel.hidden, "Al abrir el menú de usuario debe mostrarse #desplegable-usuario");
    assert.ok(panel.textContent.includes("Tu progreso:"), "Estudiante debe ver su progreso dentro del menú de usuario");
    assert.ok(panel.textContent.includes("Claro") && panel.textContent.includes("Oscuro") && panel.textContent.includes("Según el sistema"));

    // Cerrar con tecla Escape
    ent.document.dispatchEvent({ type: "keydown", key: "Escape", preventDefault() {} });
    assert.equal(btnMenu.getAttribute("aria-expanded"), "false");
    assert.equal(panel.hidden, true);

    // Sin sesión: botones de solo icono llevan aria-label
    const entAnon = await crearEntorno({ rol: null, origin: "http://127.0.0.1:5500", hostname: "127.0.0.1", pagina: "inicio" });
    const btnTema = entAnon.document.getElementById("boton-tema-icono");
    assert.ok(btnTema && btnTema.getAttribute("aria-label"), "El botón de icono de tema debe tener aria-label");
    const btnMasLocal = entAnon.document.getElementById("boton-menu-local");
    assert.ok(btnMasLocal && btnMasLocal.getAttribute("aria-label"), "El botón '⋯' local debe tener aria-label");
  });
});
