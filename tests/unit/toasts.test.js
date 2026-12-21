const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/toasts.js — mensajes breves accesibles (máximo 3 y pausa en hover/foco)", () => {
  it("muestra como máximo 3 toasts a la vez y el 4.º desplaza al más antiguo", async () => {
    const { window, document } = await crearEntorno();
    const { TOASTS } = window;
    assert.ok(TOASTS && typeof TOASTS.mostrar === "function", "window.TOASTS.mostrar debe existir");

    TOASTS.mostrar({ tipo: "info", mensaje: "Primero", duracion: 60000 });
    TOASTS.mostrar({ tipo: "exito", mensaje: "Segundo", duracion: 60000 });
    TOASTS.mostrar({ tipo: "aviso", mensaje: "Tercero", duracion: 60000 });
    TOASTS.mostrar({ tipo: "error", mensaje: "Cuarto", duracion: 60000 });

    const contenedor = document.getElementById("contenedor-toasts");
    assert.ok(contenedor, "Debe existir un único contenedor #contenedor-toasts");
    assert.equal(contenedor.getAttribute("aria-live"), "polite");

    const activos = contenedor.querySelectorAll(".toast-item");
    assert.equal(activos.length, 3, "Nunca debe haber más de 3 toasts simultáneos");
    const textos = activos.map((el) => el.textContent);
    assert.equal(textos.some((t) => t.includes("Primero")), false, "El toast más antiguo debe ser desplazado");
    assert.ok(textos.some((t) => t.includes("Segundo")));
    assert.ok(textos.some((t) => t.includes("Tercero")));
    assert.ok(textos.some((t) => t.includes("Cuarto")));

    // El toast de error debe usar role="alert" y aria-live="assertive"
    const toastError = activos.find((el) => el.textContent.includes("Cuarto"));
    assert.equal(toastError.getAttribute("role"), "alert");
    assert.equal(toastError.getAttribute("aria-live"), "assertive");

    // Limpieza para no dejar timers colgados en el test
    TOASTS.limpiarTodos();
    assert.equal(contenedor.querySelectorAll(".toast-item").length, 0);
  });
});
