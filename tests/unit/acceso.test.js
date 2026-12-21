const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

const MODULOS_BLOQUEABLES = ["m0e", "m1", "m2", "m3", "m4", "m5", "m6", "m7"];

describe("js/acceso.js — control de acceso por rol y mentor.html", () => {
  it("sin sesión: m0 es accesible, m1..m7 están bloqueados y mentor.html bloqueado", async () => {
    const { window } = await crearEntorno({ rol: null, pagina: "mentor", incluirMentor: true });
    const { ACCESO, document } = window;

    assert.equal(ACCESO.obtenerRol(), "sin_sesion");
    assert.equal(ACCESO.puedeVerModulo("m0"), true);
    for (const id of MODULOS_BLOQUEABLES) {
      assert.equal(ACCESO.puedeVerModulo(id), false, `Sin sesión no debe poder ver ${id}`);
    }
    assert.equal(ACCESO.esMentor(), false);

    const htmlMentor = document.getElementById("contenido-principal").innerHTML;
    assert.match(htmlMentor, /Esta sección es solo para mentores/);
  });

  it("rol pendiente: m0 es accesible, m1..m7 bloqueados y mentor.html bloqueado", async () => {
    const { window } = await crearEntorno({
      rol: "pendiente",
      usuarioGithub: "salomon-nuevo",
      pagina: "mentor",
      incluirMentor: true
    });
    const { ACCESO, document } = window;

    assert.equal(ACCESO.obtenerRol(), "pendiente");
    assert.equal(ACCESO.puedeVerModulo("m0"), true);
    for (const id of MODULOS_BLOQUEABLES) {
      assert.equal(ACCESO.puedeVerModulo(id), false, `Pendiente no debe poder ver ${id}`);
    }
    assert.equal(ACCESO.esMentor(), false);

    const pantallaPendiente = ACCESO.construirPantallaPendiente(window.SESION.obtenerEstado().perfil);
    assert.match(pantallaPendiente, /Tu mentor tiene que aprobar tu cuenta/);
    assert.match(pantallaPendiente, /@salomon-nuevo/);

    const htmlMentor = document.getElementById("contenido-principal").innerHTML;
    assert.match(htmlMentor, /Esta sección es solo para mentores/);
  });

  it("rol estudiante: acceso a m0..m7, pero mentor.html bloqueado", async () => {
    const { window } = await crearEntorno({
      rol: "estudiante",
      pagina: "mentor",
      incluirMentor: true
    });
    const { ACCESO, document } = window;

    assert.equal(ACCESO.obtenerRol(), "estudiante");
    assert.equal(ACCESO.puedeVerModulo("m0"), true);
    for (const id of MODULOS_BLOQUEABLES) {
      assert.equal(ACCESO.puedeVerModulo(id), true, `Estudiante debe poder ver ${id}`);
    }
    assert.equal(ACCESO.esMentor(), false);

    const htmlMentor = document.getElementById("contenido-principal").innerHTML;
    assert.match(htmlMentor, /Esta sección es solo para mentores/);
  });

  it("rol mentor: acceso completo a m0..m7 y acceso permitido en mentor.html", async () => {
    const { window } = await crearEntorno({
      rol: "mentor",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      incluirMentor: true
    });
    const { ACCESO, document } = window;

    assert.equal(ACCESO.obtenerRol(), "mentor");
    assert.equal(ACCESO.puedeVerModulo("m0"), true);
    for (const id of MODULOS_BLOQUEABLES) {
      assert.equal(ACCESO.puedeVerModulo(id), true, `Mentor debe poder ver ${id}`);
    }
    assert.equal(ACCESO.esMentor(), true);

    const htmlMentor = document.getElementById("contenido-principal").innerHTML;
    assert.doesNotMatch(htmlMentor, /Esta sección es solo para mentores/);
  });

  it("puedeGuardarProgreso: solo true para rol estudiante (false sin sesión, pendiente o mentor)", async () => {
    const { window } = await crearEntorno({ rol: null });
    const { puedeGuardarProgreso } = window.ACCESO;

    assert.equal(typeof puedeGuardarProgreso, "function", "ACCESO.puedeGuardarProgreso debe existir");
    assert.equal(puedeGuardarProgreso(null), false, "null debe devolver false");
    assert.equal(puedeGuardarProgreso({ sesion: null, perfil: null }), false, "sin sesión → false");
    assert.equal(
      puedeGuardarProgreso({ sesion: { user: { id: "u1" } }, perfil: { rol: "pendiente" } }),
      false,
      "pendiente → false"
    );
    assert.equal(
      puedeGuardarProgreso({ sesion: { user: { id: "u1" } }, perfil: { rol: "estudiante" } }),
      true,
      "estudiante → true"
    );
    assert.equal(
      puedeGuardarProgreso({ sesion: { user: { id: "u1" } }, perfil: { rol: "mentor" } }),
      false,
      "mentor → false (el mentor no hace la ruta)"
    );
  });
});
