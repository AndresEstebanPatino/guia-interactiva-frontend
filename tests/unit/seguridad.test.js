const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { crearEntorno, RAIZ_PROYECTO } = require("../helpers/entorno");

describe("Seguridad XSS — escape de HTML y uso seguro con datos de usuario", () => {
  it("formatearTextoSeguro escapa <script>, etiquetas HTML y comillas de atributos", async () => {
    const { window } = await crearEntorno({ rol: null });
    const { formatearTextoSeguro } = window.APP;

    const payloadScript = '<script>alert("xss")</script>';
    const salidaScript = formatearTextoSeguro(payloadScript);
    assert.doesNotMatch(salidaScript, /<script/i);
    assert.ok(salidaScript.includes("&lt;script&gt;"));
    assert.ok(salidaScript.includes("&quot;xss&quot;"));

    const payloadAttr = `" onmouseover="alert('xss')" <img src=x onerror=alert(1)>`;
    const salidaAttr = formatearTextoSeguro(payloadAttr);
    assert.doesNotMatch(salidaAttr, /<img/i);
    assert.ok(salidaAttr.includes("&quot;"));
    assert.ok(salidaAttr.includes("&#39;"));
    assert.ok(salidaAttr.includes("&lt;img"));

    // Conserva el formato seguro de código inline y saltos de línea
    const conCodigo = "Usa `<section>`\ny cierra `</section>`";
    const salidaCodigo = formatearTextoSeguro(conCodigo);
    assert.equal(salidaCodigo, "Usa <code>&lt;section&gt;</code><br>y cierra <code>&lt;/section&gt;</code>");
  });

  it("la cabecera de sesión escapa un usuario_github malicioso y no inyecta etiquetas", async () => {
    const { window } = await crearEntorno({
      rol: "estudiante",
      usuarioGithub: 'malicioso"><script>alert(1)</script>'
    });

    const htmlCabecera = window.document.getElementById("contenedor-sesion").innerHTML;
    assert.doesNotMatch(htmlCabecera, /<script/i);
    assert.ok(htmlCabecera.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  });

  it("la interfaz usa textContent para mensajes dinámicos y resumen de PR con datos del usuario", () => {
    const archivos = ["js/sesion.js", "js/app.js", "js/render-modulo.js", "js/mentor.js"];

    for (const rel of archivos) {
      const codigo = fs.readFileSync(path.join(RAIZ_PROYECTO, rel), "utf8");
      assert.ok(
        codigo.includes(".textContent"),
        `${rel} debe usar textContent para asignar textos planos de forma segura`
      );
    }

    // Comprobamos que render-modulo.js escribe el resumen del PR con textContent (no innerHTML)
    const renderModulo = fs.readFileSync(path.join(RAIZ_PROYECTO, "js/render-modulo.js"), "utf8");
    assert.match(renderModulo, /codigoVista\.textContent\s*=\s*resumenMd/);
  });
});
