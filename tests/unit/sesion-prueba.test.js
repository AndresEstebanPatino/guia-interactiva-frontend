const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { crearEntorno } = require("../helpers/entorno");

describe("js/sesion.js — modo de prueba correo/contraseña solo en desarrollo local", () => {
  it("en GitHub Pages (otro hostname) NO crea el enlace ni el formulario de usuario de prueba", async () => {
    const { window, supabaseFalso } = await crearEntorno({
      rol: null,
      origin: "https://andresestebanpatino.github.io",
      hostname: "andresestebanpatino.github.io"
    });

    const html = window.document.getElementById("contenedor-sesion").innerHTML;
    assert.equal(
      html.includes("Entrar con usuario de prueba"),
      false,
      "En GitHub Pages no debe existir el enlace de usuario de prueba"
    );
    assert.equal(
      html.includes("formulario-login-prueba"),
      false,
      "En GitHub Pages no debe existir el formulario de prueba"
    );

    const res = await window.SESION.entrarComoPrueba("salomon@prueba.co", "ClaveSecreta123!");
    assert.ok(res.error, "entrarComoPrueba debe rechazarse fuera de localhost/127.0.0.1");
    assert.equal(
      supabaseFalso.llamadasAuth.some((c) => c.metodo === "signInWithPassword"),
      false,
      "No debe llamar a signInWithPassword en producción"
    );
  });

  it("en 127.0.0.1 y localhost crea el enlace discreto y autentica con signInWithPassword sin guardar ni loggear la contraseña", async () => {
    for (const host of ["127.0.0.1", "localhost"]) {
      const logs = [];
      const { window, localStorage, supabaseFalso } = await crearEntorno({
        rol: null,
        protocol: "http:",
        origin: `http://${host}:5500`,
        hostname: host,
        silenciarConsola: false
      });

      // Interceptamos la consola para comprobar que la contraseña jamás se imprime
      const secreto = "MiClaveSuperSecreta987!";
      ["log", "warn", "error", "info"].forEach((m) => {
        window.console[m] = (...args) => logs.push(args.join(" "));
      });

      const html = window.document.getElementById("contenedor-sesion").innerHTML;
      assert.ok(
        html.includes("🧪 Entrar con usuario de prueba"),
        `En ${host} debe existir el enlace discreto de usuario de prueba`
      );
      assert.ok(
        html.includes('id="formulario-login-prueba"'),
        `En ${host} debe existir el formulario pequeño de prueba`
      );

      const res = await window.SESION.entrarComoPrueba("salomon.prueba@correo.co", secreto);
      assert.equal(res.error, null, `signInWithPassword debe funcionar en ${host}`);
      assert.ok(
        supabaseFalso.llamadasAuth.some(
          (c) => c.metodo === "signInWithPassword" && c.email === "salomon.prueba@correo.co"
        ),
        "Debe invocar supabase.auth.signInWithPassword con el correo"
      );

      // Nunca se guarda ni imprime la contraseña
      const todoStorage = JSON.stringify(localStorage._dump());
      assert.equal(todoStorage.includes(secreto), false, "La contraseña jamás debe guardarse en localStorage");
      assert.equal(logs.join("\n").includes(secreto), false, "La contraseña jamás debe salir por consola");
    }
  });

  it("usuarios de prueba sin usuario_github usan el prefijo del correo y avatar con inicial en cabecera, chat y mentor", async () => {
    // 1. Cabecera con sesión de usuario de prueba (sin usuario_github, sin avatar_url)
    const entCab = await crearEntorno({
      protocol: "http:",
      origin: "http://127.0.0.1:5500",
      hostname: "127.0.0.1",
      sesion: {
        user: {
          id: "usr-correo-1",
          email: "salomon.prueba@ejemplo.co",
          user_metadata: {}
        }
      },
      perfil: {
        id: "usr-correo-1",
        usuario_github: null,
        nombre: null,
        avatar_url: null,
        rol: "estudiante"
      }
    });

    const htmlCab = entCab.document.getElementById("contenedor-sesion").innerHTML;
    assert.ok(htmlCab.includes("@salomon.prueba"), "Cabecera debe usar el prefijo del correo antes de la @");
    assert.ok(
      htmlCab.includes('class="sesion-avatar-inicial"') && htmlCab.includes(">S<"),
      "Cabecera debe mostrar avatar circular con la inicial S"
    );

    // 2. Chat con perfil sin usuario_github y con nombre "estudiante" (migración 003)
    const entChat = await crearEntorno({ rol: "estudiante", incluirChat: true });
    const fila = entChat.window.CHAT_ENTREGA.crearBurbujaMensaje(
      { id: 1, autor_id: "usr-correo-1", texto: "Hola mentor", creado_en: "2026-12-21T10:00:00Z" },
      "mentor-1",
      { id: "usr-correo-1", usuario_github: null, nombre: "estudiante", avatar_url: null }
    );
    const avatarEl = fila.children[0];
    const autorEl = fila.children[1].children[0].children[0];
    assert.equal(autorEl.textContent, "estudiante", 'El chat debe mostrar nombre "estudiante"');
    assert.equal(avatarEl.textContent, "E", "El chat debe mostrar avatar con inicial E");

    // 3. Orden exacto de obtenerAliasPerfil: usuario_github → nombre → prefijo correo propio → "Estudiante"
    const { obtenerAliasPerfil } = entCab.window.SESION;
    assert.equal(
      obtenerAliasPerfil({ usuario_github: "salo-dev", nombre: "Salomón" }, "otro@correo.co"),
      "salo-dev"
    );
    assert.equal(
      obtenerAliasPerfil({ usuario_github: null, nombre: "estudiante", email: "no-usar@correo.co" }),
      "estudiante",
      'Debe preferir nombre ("estudiante") sobre correo'
    );
    assert.equal(
      obtenerAliasPerfil({ usuario_github: null, nombre: null }, "propio.test@correo.co"),
      "propio.test",
      "Debe usar el prefijo del correo solo cuando se pasa explícitamente (propia sesión)"
    );
    assert.equal(
      obtenerAliasPerfil({ usuario_github: null, nombre: null, email: "ajeno@correo.co" }),
      "Estudiante",
      'Sin usuario_github, sin nombre y sin correo propio debe devolver "Estudiante" (nunca leer email ajeno)'
    );

    // 4. Panel del mentor (bandeja, detalle, pendientes y lista de estudiantes) con perfil sin usuario_github y nombre "estudiante"
    const entMentor = await crearEntorno({
      rol: "mentor",
      uid: "mentor-1",
      usuarioGithub: "AndresEstebanPatino",
      pagina: "mentor",
      incluirMentor: true,
      tablas: {
        perfiles: [
          { id: "mentor-1", usuario_github: "AndresEstebanPatino", nombre: "Esteban", rol: "mentor" },
          { id: "usr-correo-1", usuario_github: null, nombre: "estudiante", avatar_url: null, rol: "estudiante" },
          { id: "usr-pend-1", usuario_github: null, nombre: "nuevo_est", avatar_url: null, rol: "pendiente" }
        ],
        entregas: [
          {
            estudiante_id: "usr-correo-1",
            modulo_id: "m0",
            url_repo: "https://github.com/salomon",
            estado: "enviada",
            version: 1,
            enviada_en: "2026-12-21T10:00:00Z"
          }
        ]
      }
    });
    await entMentor.esperarMicrotareas(60);

    const htmlBandeja = entMentor.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlBandeja.includes("@estudiante"), "Bandeja del mentor debe mostrar @estudiante");
    assert.ok(htmlBandeja.includes(">E<"), "Bandeja del mentor debe mostrar avatar inicial E");

    entMentor.window.PANEL_MENTOR.cambiarPestanaPrincipal("estudiantes");
    const htmlEst = entMentor.document.getElementById("contenido-principal").innerHTML;
    assert.ok(htmlEst.includes("@estudiante"), "Lista de estudiantes debe mostrar @estudiante");
    assert.ok(htmlEst.includes("@nuevo_est"), "Pendientes de aprobar debe mostrar @nuevo_est");
  });
});
