/*
 * =====================================================================
 *  RUTA FRONTEND · Proyectos y evaluación por competencias (data/proyectos.js)
 * =====================================================================
 *  Complementa a data/ruta.js (el enunciado de cada proyecto ya está en
 *  RUTA.modulos[i].construye). Aquí se define, por proyecto:
 *
 *  - competencias: qué competencias se evalúan y el nivel ESPERADO.
 *    El mentor asigna el nivel alcanzado; la competencia queda "validada"
 *    en ese proyecto si alcanza o supera el nivel esperado (el mentor
 *    puede corregirlo a mano).
 *    Orden de niveles: inicial < enDesarrollo < logrado < destacado.
 *
 *  - campos: lo que el estudiante entrega. Cada campo se guarda en una
 *    columna de la tabla "entregas" (url_repo, url_demo, url_pr, mensaje).
 *    patron: expresión regular (texto) que valida el campo en el navegador.
 *
 *  Se carga después de data/ruta.js y data/clases.js.
 * =====================================================================
 */

window.RUTA_PROYECTOS = {
    m0: {
        competencias: [
            { id: "c1", nivelEsperado: "enDesarrollo" },
            { id: "c7", nivelEsperado: "enDesarrollo" },
            { id: "c8", nivelEsperado: "enDesarrollo" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Enlace a tu perfil de GitHub", ayuda: "Por ejemplo: https://github.com/tu-usuario", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/?$" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿Qué fue lo más difícil? ¿Tienes alguna duda?", obligatorio: false }
        ]
    },
    m0e: {
        competencias: [
            { id: "c7", nivelEsperado: "logrado" },
            { id: "c1", nivelEsperado: "enDesarrollo" }
        ],
        campos: [
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "Cuéntale que ya tienes todo instalado y propón día y hora para la videollamada de 10 minutos.", obligatorio: true }
        ]
    },
    m1: {
        competencias: [
            { id: "c1", nivelEsperado: "logrado" },
            { id: "c7", nivelEsperado: "enDesarrollo" },
            { id: "c8", nivelEsperado: "enDesarrollo" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio «mi-bitacora»", ayuda: "https://github.com/tu-usuario/mi-bitacora", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_demo", etiqueta: "Tu bitácora publicada en GitHub Pages", ayuda: "https://tu-usuario.github.io/mi-bitacora/", obligatorio: true, patron: "^https://[A-Za-z0-9-]+\\.github\\.io/" },
            { columna: "url_pr", etiqueta: "Tu primer Pull Request", ayuda: "https://github.com/tu-usuario/mi-bitacora/pull/1", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/pull/[0-9]+/?$" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿Qué comando te costó más? ¿Te salió algún conflicto?", obligatorio: false }
        ]
    },
    m2: {
        competencias: [
            { id: "c2", nivelEsperado: "logrado" },
            { id: "c1", nivelEsperado: "enDesarrollo" },
            { id: "c8", nivelEsperado: "enDesarrollo" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio del proyecto", ayuda: "https://github.com/tu-usuario/todo-sobre-tu-tema", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_demo", etiqueta: "Página publicada (GitHub Pages)", ayuda: "https://tu-usuario.github.io/todo-sobre-tu-tema/", obligatorio: true, patron: "^https://[A-Za-z0-9-]+\\.github\\.io/" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿Pasó el validador del W3C sin errores? ¿Qué etiqueta te costó elegir?", obligatorio: false }
        ]
    },
    m3: {
        competencias: [
            { id: "c3", nivelEsperado: "logrado" },
            { id: "c2", nivelEsperado: "logrado" },
            { id: "c1", nivelEsperado: "logrado" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio de la landing", ayuda: "https://github.com/tu-usuario/landing-nombre-del-negocio", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_demo", etiqueta: "Landing publicada (GitHub Pages)", ayuda: "https://tu-usuario.github.io/landing-nombre-del-negocio/", obligatorio: true, patron: "^https://[A-Za-z0-9-]+\\.github\\.io/" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿Para qué negocio la hiciste? ¿Hablaste con el dueño?", obligatorio: false }
        ]
    },
    m4: {
        competencias: [
            { id: "c4", nivelEsperado: "logrado" },
            { id: "c7", nivelEsperado: "logrado" },
            { id: "c6", nivelEsperado: "enDesarrollo" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio «katas-js»", ayuda: "https://github.com/tu-usuario/katas-js", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_demo", etiqueta: "Juego publicado (opcional)", ayuda: "https://tu-usuario.github.io/katas-js/", obligatorio: false, patron: "^https://[A-Za-z0-9-]+\\.github\\.io/" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿En qué ejercicio aplicaste la regla de los 20 minutos? ¿Qué le preguntaste a la IA?", obligatorio: false }
        ]
    },
    m5: {
        competencias: [
            { id: "c5", nivelEsperado: "logrado" },
            { id: "c4", nivelEsperado: "logrado" },
            { id: "c6", nivelEsperado: "enDesarrollo" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio de la app", ayuda: "https://github.com/tu-usuario/app-clima-cafetero", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_demo", etiqueta: "App publicada (GitHub Pages)", ayuda: "https://tu-usuario.github.io/app-clima-cafetero/", obligatorio: true, patron: "^https://[A-Za-z0-9-]+\\.github\\.io/" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿Qué API usaste? ¿Cómo probaste el estado de error?", obligatorio: false }
        ]
    },
    m6: {
        competencias: [
            { id: "c6", nivelEsperado: "logrado" },
            { id: "c4", nivelEsperado: "logrado" },
            { id: "c8", nivelEsperado: "logrado" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio del proyecto que mejoraste", ayuda: "https://github.com/tu-usuario/nombre-del-proyecto", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_pr", etiqueta: "Pull Request de la rama «refactor-con-ia» (opcional)", ayuda: "https://github.com/tu-usuario/nombre-del-proyecto/pull/3", obligatorio: false, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/pull/[0-9]+/?$" },
            { columna: "url_demo", etiqueta: "Versión publicada (opcional)", ayuda: "https://tu-usuario.github.io/nombre-del-proyecto/", obligatorio: false, patron: "^https://[A-Za-z0-9-]+\\.github\\.io/" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "¿Qué sugerencia de la IA rechazaste y por qué? Tu USO-IA.md tiene que estar en el repositorio.", obligatorio: true }
        ]
    },
    m7: {
        competencias: [
            { id: "c4", nivelEsperado: "logrado" },
            { id: "c5", nivelEsperado: "logrado" },
            { id: "c1", nivelEsperado: "logrado" },
            { id: "c8", nivelEsperado: "logrado" }
        ],
        campos: [
            { columna: "url_repo", etiqueta: "Repositorio del proyecto final", ayuda: "https://github.com/tu-usuario/app-clima-react", obligatorio: true, patron: "^https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$" },
            { columna: "url_demo", etiqueta: "Proyecto publicado", ayuda: "GitHub Pages, Vercel o Netlify (https://…)", obligatorio: true, patron: "^https://" },
            { columna: "mensaje", etiqueta: "Mensaje para tu mentor", ayuda: "Propón día y hora para tu demo de 5 minutos.", obligatorio: true }
        ]
    }
};
