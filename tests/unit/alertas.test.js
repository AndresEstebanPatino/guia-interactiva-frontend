const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/alertas.js — componente ALERTAS.crear (accesibilidad, cierre persistente y XSS)", () => {
  it("asigna role=alert a error y role=status a info, exito, aviso y bloqueo con icono + texto", async () => {
    const { window } = await crearEntorno();
    const { ALERTAS } = window;
    assert.ok(ALERTAS && typeof ALERTAS.crear === "function", "window.ALERTAS.crear debe existir");

    const casos = [
      { tipo: "info", rol: "status", iconoId: "info" },
      { tipo: "exito", rol: "status", iconoId: "check-circle" },
      { tipo: "aviso", rol: "status", iconoId: "alerta" },
      { tipo: "bloqueo", rol: "status", iconoId: "candado" },
      { tipo: "error", rol: "alert", iconoId: "alerta" }
    ];

    for (const c of casos) {
      const nodo = ALERTAS.crear({
        tipo: c.tipo,
        titulo: "Título " + c.tipo,
        mensaje: "Detalle del aviso " + c.tipo
      });
      assert.ok(nodo, `Debe devolver un nodo para tipo ${c.tipo}`);
      assert.equal(nodo.getAttribute("role"), c.rol, `Tipo ${c.tipo} debe tener role=${c.rol}`);
      const uso = nodo.querySelector("use");
      assert.ok(uso && uso.getAttribute("href") === `img/iconos.svg#${c.iconoId}`, `Tipo ${c.tipo} debe usar icono SVG #${c.iconoId}`);
      assert.ok(nodo.textContent.includes("Título " + c.tipo), "Debe incluir el título");
      assert.ok(nodo.textContent.includes("Detalle del aviso " + c.tipo), "Debe incluir el mensaje");
    }
  });

  it("nunca permite cerrar alertas de tipo bloqueo o error, y persiste el cierre con clave en localStorage", async () => {
    const { window, localStorage } = await crearEntorno();
    const { ALERTAS } = window;

    const bloqueo = ALERTAS.crear({
      tipo: "bloqueo",
      titulo: "Bloqueado",
      mensaje: "No cerrable",
      cerrable: true,
      clave: "no-debe-cerrarse"
    });
    assert.equal(bloqueo.querySelector(".alerta-boton-cerrar"), null, "bloqueo no debe tener botón cerrar");

    const err = ALERTAS.crear({
      tipo: "error",
      titulo: "Error",
      mensaje: "No cerrable",
      cerrable: true,
      clave: "error-no-cerrable"
    });
    assert.equal(err.querySelector(".alerta-boton-cerrar"), null, "error no debe tener botón cerrar");

    // Alerta info cerrable con clave
    const padre = window.document.createElement("div");
    const info = ALERTAS.crear({
      tipo: "exito",
      titulo: "Cuenta aprobada",
      mensaje: "Bienvenida",
      cerrable: true,
      clave: "bienvenida-aprobada"
    });
    padre.appendChild(info);
    const btnCerrar = info.querySelector(".alerta-boton-cerrar");
    assert.ok(btnCerrar, "exito cerrable debe incluir botón cerrar");
    assert.ok(btnCerrar.getAttribute("aria-label"), "El botón cerrar debe tener aria-label");

    btnCerrar.click();
    assert.equal(localStorage.getItem("alerta-cerrada:bienvenida-aprobada"), "1");
    assert.equal(padre.children.length, 0, "Al cerrar debe removerse del DOM");

    // Al volver a crear con la misma clave ya cerrada, devuelve null
    const repetida = ALERTAS.crear({
      tipo: "exito",
      titulo: "Cuenta aprobada",
      mensaje: "Bienvenida",
      cerrable: true,
      clave: "bienvenida-aprobada"
    });
    assert.equal(repetida, null, "Una alerta cerrada con clave en localStorage no debe volver a mostrarse");
  });

  it("usa textContent para todo texto: un payload <script> aparece literal sin inyectar etiquetas", async () => {
    const { window } = await crearEntorno();
    const payload = '<script>alert("xss")</script>';
    const nodo = window.ALERTAS.crear({
      tipo: "info",
      titulo: payload,
      mensaje: "Contenido " + payload,
      accion: { texto: "Ir " + payload, href: "index.html" }
    });

    assert.ok(nodo.textContent.includes(payload), "El texto con <script> debe aparecer literal");
    assert.equal(nodo.querySelector("script"), null, "Nunca debe crear nodos <script>");
    assert.doesNotMatch(nodo.innerHTML, /<script/i, "El HTML serializado nunca debe contener etiquetas <script> sin escapar");
    assert.ok(nodo.innerHTML.includes("&lt;script&gt;"), "El texto debe quedar escapado al serializarse");
  });
});
