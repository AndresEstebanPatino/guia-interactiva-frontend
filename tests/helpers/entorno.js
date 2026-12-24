/**
 * Entorno mínimo de navegador sobre `node:vm` para cargar los scripts reales de la guía
 * (`js/` y `data/`) en el mismo orden que las páginas HTML, sin navegador ni build.
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { crearSupabaseFalso } = require("./supabase-falso");

const RAIZ_PROYECTO = path.resolve(__dirname, "..", "..");

const SCRIPTS_BASE = [
  "js/config.js",
  "js/alertas.js",
  "js/toasts.js",
  "js/sesion.js",
  "js/acceso.js",
  "data/ruta.js",
  "data/clases.js",
  "data/proyectos.js",
  "js/clases.js",
  "js/proyectos.js",
  "js/progresion.js",
  "js/mentor-datos.js",
  "js/progreso.js",
  "js/cabecera.js",
  "js/app.js",
  "js/notificaciones.js"
];

function coincideSelectorSimple(nodo, selector) {
  if (!nodo || !selector) return false;
  const sel = selector.trim();
  if (sel.startsWith("#")) {
    return nodo.id === sel.slice(1);
  }
  if (sel.startsWith(".")) {
    return nodo.classList && nodo.classList.contains(sel.slice(1));
  }
  const attrMatch = /^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(sel);
  if (attrMatch) {
    const val = nodo.getAttribute(attrMatch[1]);
    return attrMatch[2] !== undefined ? val === attrMatch[2] : val !== null;
  }
  const tagAttrMatch = /^([a-zA-Z0-9]+)\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(sel);
  if (tagAttrMatch) {
    if (nodo.tagName !== tagAttrMatch[1].toUpperCase()) return false;
    const val = nodo.getAttribute(tagAttrMatch[2]);
    return tagAttrMatch[3] !== undefined ? val === tagAttrMatch[3] : val !== null;
  }
  if (/^[a-zA-Z0-9]+$/.test(sel)) {
    return nodo.tagName === sel.toUpperCase();
  }
  return false;
}

function buscarEnArbol(raiz, selector, primero) {
  const encontrados = [];
  function recorrer(nodo) {
    if (!nodo || !Array.isArray(nodo.children)) return;
    for (const hijo of nodo.children) {
      if (coincideSelectorSimple(hijo, selector)) {
        encontrados.push(hijo);
        if (primero) return;
      }
      recorrer(hijo);
      if (primero && encontrados.length > 0) return;
    }
  }
  recorrer(raiz);
  return primero ? encontrados[0] || null : encontrados;
}

function textoRecursivo(nodo) {
  if (!nodo) return "";
  if (nodo.nodeType === 3) return nodo.nodeValue || "";
  if (Array.isArray(nodo.children) && nodo.children.length > 0) {
    return (nodo._textoPropio || "") + nodo.children.map(textoRecursivo).join("");
  }
  return nodo._textoPropio || "";
}

function serializarNodoHtml(nodo) {
  if (!nodo) return "";
  const escaparTxt = (t) =>
    String(t)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  if (nodo.nodeType === 3) {
    return escaparTxt(nodo.nodeValue || "");
  }
  if (nodo.nodeType === 11) {
    return (nodo.children || []).map(serializarNodoHtml).join("");
  }
  const escaparAttr = (t) => escaparTxt(t).replace(/"/g, "&quot;");
  const tag = String(nodo.tagName || "div").toLowerCase();
  const partes = [];
  if (nodo.id) partes.push(`id="${escaparAttr(nodo.id)}"`);
  if (nodo.className) partes.push(`class="${escaparAttr(nodo.className)}"`);
  if (nodo._attrs) {
    Object.keys(nodo._attrs).forEach((k) => {
      if (k === "id" || k === "class") return;
      partes.push(`${k}="${escaparAttr(nodo._attrs[k])}"`);
    });
  }
  if (nodo.hidden) partes.push("hidden");
  if (nodo.disabled) partes.push("disabled");
  const attrStr = partes.length ? " " + partes.join(" ") : "";
  const interno =
    nodo.children && nodo.children.length > 0
      ? nodo.children.map(serializarNodoHtml).join("")
      : nodo._innerHTML
        ? nodo._innerHTML
        : escaparTxt(nodo._textoPropio || "");
  return `<${tag}${attrStr}>${interno}</${tag}>`;
}

function crearElementoMinimo(tag = "div", id = "") {
  const attrs = {};
  const listeners = {};
  let clases = [];

  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    _attrs: attrs,
    _innerHTML: "",
    get innerHTML() {
      if (el.children && el.children.length > 0) {
        return el.children.map(serializarNodoHtml).join("");
      }
      return el._innerHTML;
    },
    set innerHTML(v) {
      el._innerHTML = v === null || v === undefined ? "" : String(v);
      el.children = [];
      el._textoPropio = "";
    },
    _textoPropio: "",
    get textContent() {
      return textoRecursivo(el);
    },
    set textContent(v) {
      el._textoPropio = v === null || v === undefined ? "" : String(v);
      el._innerHTML = "";
      el.children = [];
    },
    value: "",
    checked: false,
    disabled: false,
    hidden: false,
    style: {},
    dataset: {},
    children: [],
    parentNode: null,
    get firstChild() {
      return el.children[0] || null;
    },
    get className() {
      return clases.join(" ");
    },
    set className(valor) {
      clases = String(valor || "")
        .split(/\s+/)
        .filter(Boolean);
    },
    classList: {
      add(...nuevas) {
        nuevas.forEach((c) => {
          if (c && !clases.includes(c)) {
            clases.push(c);
          }
        });
      },
      remove(...quitar) {
        clases = clases.filter((c) => !quitar.includes(c));
      },
      contains(c) {
        return clases.includes(c);
      },
      toggle(c, forzar) {
        if (forzar === true) {
          this.add(c);
          return true;
        }
        if (forzar === false) {
          this.remove(c);
          return false;
        }
        if (this.contains(c)) {
          this.remove(c);
          return false;
        }
        this.add(c);
        return true;
      }
    },
    setAttribute(nombre, valor) {
      attrs[nombre] = String(valor);
      if (nombre === "id") {
        el.id = String(valor);
      }
      if (nombre === "class") {
        el.className = String(valor);
      }
    },
    getAttribute(nombre) {
      if (nombre === "id") return el.id || null;
      if (nombre === "class") return el.className || null;
      return Object.prototype.hasOwnProperty.call(attrs, nombre) ? attrs[nombre] : null;
    },
    hasAttribute(nombre) {
      return el.getAttribute(nombre) !== null;
    },
    removeAttribute(nombre) {
      delete attrs[nombre];
    },
    appendChild(hijo) {
      if (hijo) {
        if (hijo.nodeType === 11 && Array.isArray(hijo.children)) {
          const items = hijo.children.slice();
          hijo.children = [];
          items.forEach((h) => el.appendChild(h));
          return hijo;
        }
        if (hijo.parentNode && typeof hijo.parentNode.removeChild === "function") {
          hijo.parentNode.removeChild(hijo);
        }
        hijo.parentNode = el;
        el.children.push(hijo);
      }
      return hijo;
    },
    insertBefore(nuevo, referencia) {
      if (!nuevo) return nuevo;
      if (nuevo.parentNode && typeof nuevo.parentNode.removeChild === "function") {
        nuevo.parentNode.removeChild(nuevo);
      }
      const idx = referencia ? el.children.indexOf(referencia) : -1;
      nuevo.parentNode = el;
      if (idx >= 0) {
        el.children.splice(idx, 0, nuevo);
      } else {
        el.children.push(nuevo);
      }
      return nuevo;
    },
    removeChild(hijo) {
      const idx = el.children.indexOf(hijo);
      if (idx >= 0) {
        el.children.splice(idx, 1);
        hijo.parentNode = null;
      }
      return hijo;
    },
    remove() {
      if (el.parentNode && typeof el.parentNode.removeChild === "function") {
        el.parentNode.removeChild(el);
      }
    },
    contains(otro) {
      if (otro === el) return true;
      return el.children.some((h) => h === otro || (typeof h.contains === "function" && h.contains(otro)));
    },
    querySelector(sel) {
      return buscarEnArbol(el, sel, true);
    },
    querySelectorAll(sel) {
      return buscarEnArbol(el, sel, false);
    },
    addEventListener(tipo, fn) {
      if (!listeners[tipo]) listeners[tipo] = [];
      listeners[tipo].push(fn);
    },
    removeEventListener(tipo, fn) {
      if (!listeners[tipo]) return;
      listeners[tipo] = listeners[tipo].filter((f) => f !== fn);
    },
    dispatchEvent(evento) {
      const lista = listeners[evento.type] || [];
      lista.forEach((fn) => fn(evento));
      return true;
    },
    click() {
      el.dispatchEvent({ type: "click", target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} });
    },
    focus() {},
    select() {}
  };

  return el;
}

function crearLocalStorageMemoria(inicial = {}) {
  const mapa = new Map();
  Object.keys(inicial).forEach((k) => {
    mapa.set(k, String(inicial[k]));
  });

  return {
    get length() {
      return mapa.size;
    },
    key(i) {
      return Array.from(mapa.keys())[i] || null;
    },
    getItem(clave) {
      return mapa.has(clave) ? mapa.get(clave) : null;
    },
    setItem(clave, valor) {
      mapa.set(clave, String(valor));
    },
    removeItem(clave) {
      mapa.delete(clave);
    },
    clear() {
      mapa.clear();
    },
    _dump() {
      const obj = {};
      mapa.forEach((v, k) => {
        obj[k] = v;
      });
      return obj;
    }
  };
}

function crearSesionPerfil(rol, uid = "usr-prueba-1", usuarioGithub = "salomon-dev") {
  if (!rol || rol === "sin_sesion") {
    return { sesion: null, perfil: null };
  }
  return {
    sesion: {
      user: {
        id: uid,
        user_metadata: {
          user_name: usuarioGithub,
          full_name: usuarioGithub,
          avatar_url: "https://avatars.githubusercontent.com/u/12345"
        }
      }
    },
    perfil: {
      id: uid,
      usuario_github: usuarioGithub,
      nombre: usuarioGithub,
      avatar_url: "https://avatars.githubusercontent.com/u/12345",
      rol
    }
  };
}

async function crearEntorno(opciones = {}) {
  const {
    rol = null,
    uid = "usr-prueba-1",
    usuarioGithub = "salomon-dev",
    online = true,
    pagina = "portada",
    pathname = "/ruta-frontend/index.html",
    search = "",
    protocol = "https:",
    origin = "https://andresestebanpatino.github.io",
    hostname = null,
    localStorageInicial = {},
    tablas = {},
    erroresPorTabla = {},
    errorGlobal = null,
    incluirRenderModulo = false,
    incluirMentor = false,
    incluirChat = false,
    incluirVistaProyectos = false,
    incluirVistaMensajes = false,
    scripts = null,
    silenciarConsola = true
  } = opciones;

  const { sesion, perfil } = crearSesionPerfil(rol, uid, usuarioGithub);
  const supabaseFalso = crearSupabaseFalso({
    sesion: opciones.sesion !== undefined ? opciones.sesion : sesion,
    perfil: opciones.perfil !== undefined ? opciones.perfil : perfil,
    tablas,
    erroresPorTabla,
    errorGlobal
  });

  const localStorage = crearLocalStorageMemoria(localStorageInicial);
  const listenersWindow = {};
  const elementosPorId = {};

  const idsEstandar = [
    "cabecera-sitio",
    "nav-principal-lista",
    "contenido-principal",
    "contenedor-sesion",
    "contenedor-notificaciones",
    "indicador-sync-discreto",
    "barra-progreso-cabecera-fino",
    "zona-alertas-globales",
    "bloque-progreso-cabecera",
    "indicador-sincronizacion",
    "resumen-avance-cabecera",
    "barra-avance-cabecera",
    "aviso-almacenamiento",
    "aviso-file-protocolo",
    "aviso-sesion",
    "anuncio-accesible",
    "boton-tema"
  ];
  idsEstandar.forEach((id) => {
    elementosPorId[id] = crearElementoMinimo("div", id);
  });
  elementosPorId["cabecera-sitio"].appendChild(elementosPorId["nav-principal-lista"]);
  elementosPorId["cabecera-sitio"].appendChild(elementosPorId["indicador-sync-discreto"]);
  elementosPorId["cabecera-sitio"].appendChild(elementosPorId["contenedor-notificaciones"]);
  elementosPorId["cabecera-sitio"].appendChild(elementosPorId["contenedor-sesion"]);
  elementosPorId["cabecera-sitio"].appendChild(elementosPorId["barra-progreso-cabecera-fino"]);
  elementosPorId["bloque-progreso-cabecera"].className = "progreso-cabecera";
  elementosPorId["bloque-progreso-cabecera"].appendChild(elementosPorId["resumen-avance-cabecera"]);
  elementosPorId["bloque-progreso-cabecera"].appendChild(elementosPorId["barra-avance-cabecera"]);
  elementosPorId["bloque-progreso-cabecera"].appendChild(elementosPorId["indicador-sincronizacion"]);
  elementosPorId["contenido-principal"].setAttribute("data-pagina", pagina);
  elementosPorId["contenido-principal"].dataset.pagina = pagina;

  const body = crearElementoMinimo("body");
  body.setAttribute("data-pagina", pagina);
  body.dataset.pagina = pagina;
  idsEstandar.forEach((id) => {
    if (
      id !== "nav-principal-lista" &&
      id !== "indicador-sync-discreto" &&
      id !== "contenedor-notificaciones" &&
      id !== "contenedor-sesion" &&
      id !== "barra-progreso-cabecera-fino" &&
      id !== "resumen-avance-cabecera" &&
      id !== "barra-avance-cabecera" &&
      id !== "indicador-sincronizacion"
    ) {
      body.appendChild(elementosPorId[id]);
    }
  });
  const documentElement = crearElementoMinimo("html");

  const listenersDocument = {};
  const document = {
    readyState: "complete",
    hidden: false,
    visibilityState: "visible",
    title: "",
    body,
    documentElement,
    getElementById(id) {
      return elementosPorId[id] || buscarEnArbol(body, "#" + id, true);
    },
    querySelector(sel) {
      return buscarEnArbol(body, sel, true);
    },
    querySelectorAll(sel) {
      return buscarEnArbol(body, sel, false);
    },
    createElement(tag) {
      return crearElementoMinimo(tag);
    },
    createTextNode(texto) {
      return {
        nodeType: 3,
        tagName: "#TEXT",
        nodeValue: texto === null || texto === undefined ? "" : String(texto),
        get textContent() {
          return this.nodeValue;
        },
        set textContent(v) {
          this.nodeValue = v === null || v === undefined ? "" : String(v);
        },
        parentNode: null,
        children: []
      };
    },
    createDocumentFragment() {
      const frag = {
        nodeType: 11,
        tagName: "#FRAGMENT",
        children: [],
        get childNodes() {
          return frag.children;
        },
        appendChild(hijo) {
          if (hijo) {
            hijo.parentNode = frag;
            frag.children.push(hijo);
          }
          return hijo;
        },
        querySelector(sel) {
          return buscarEnArbol(frag, sel, true);
        },
        querySelectorAll(sel) {
          return buscarEnArbol(frag, sel, false);
        },
        get textContent() {
          return textoRecursivo(frag);
        }
      };
      return frag;
    },
    addEventListener(tipo, fn) {
      if (tipo === "DOMContentLoaded") {
        fn();
        return;
      }
      if (!listenersDocument[tipo]) listenersDocument[tipo] = [];
      listenersDocument[tipo].push(fn);
    },
    removeEventListener(tipo, fn) {
      if (!listenersDocument[tipo]) return;
      listenersDocument[tipo] = listenersDocument[tipo].filter((f) => f !== fn);
    },
    dispatchEvent(ev) {
      (listenersDocument[ev.type] || []).forEach((fn) => fn(ev));
      return true;
    },
    execCommand() {
      return true;
    }
  };

  let estadoOnline = online;
  const navigator = {
    get onLine() {
      return estadoOnline;
    },
    clipboard: {
      async writeText() {}
    }
  };

  const consolaMensajes = { warn: [], error: [] };
  const consolaSilenciosa = {
    log: silenciarConsola ? () => {} : console.log.bind(console),
    warn: (...args) => {
      consolaMensajes.warn.push(args.join(" "));
      if (!silenciarConsola) console.warn(...args);
    },
    error: (...args) => {
      consolaMensajes.error.push(args.join(" "));
      if (!silenciarConsola) console.error(...args);
    },
    info: silenciarConsola ? () => {} : console.info.bind(console)
  };

  const sandbox = {
    console: consolaSilenciosa,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    URL,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    TypeError,
    Promise,
    encodeURIComponent,
    decodeURIComponent,
    document,
    navigator,
    localStorage,
    supabase: supabaseFalso.crearGlobalSupabase(),
    location: {
      protocol,
      origin,
      hostname: hostname || (function () { try { return new URL(origin).hostname; } catch (e) { return ""; } })(),
      pathname,
      search,
      hash: "",
      href: origin + pathname + search
    },
    history: {
      replaceState() {}
    },
    matchMedia() {
      return { matches: false, addEventListener() {}, removeEventListener() {} };
    },
    CustomEvent: function CustomEvent(type, opts) {
      this.type = type;
      this.detail = opts ? opts.detail : null;
    },
    Event: function Event(type) {
      this.type = type;
    },
    addEventListener(tipo, fn) {
      if (!listenersWindow[tipo]) listenersWindow[tipo] = [];
      listenersWindow[tipo].push(fn);
    },
    removeEventListener(tipo, fn) {
      if (!listenersWindow[tipo]) return;
      listenersWindow[tipo] = listenersWindow[tipo].filter((f) => f !== fn);
    },
    dispatchEvent(evento) {
      const lista = listenersWindow[evento.type] || [];
      lista.forEach((fn) => fn(evento));
      return true;
    }
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const contexto = vm.createContext(sandbox);

  const listaScripts = scripts ? scripts.slice() : SCRIPTS_BASE.slice();
  if (!scripts && incluirChat) {
    listaScripts.push("js/chat-entrega.js");
  }
  if (!scripts && incluirRenderModulo) {
    listaScripts.push("js/render-modulo.js");
  }
  if (!scripts && incluirVistaProyectos) {
    if (!incluirChat) {
      listaScripts.push("js/chat-entrega.js");
    }
    listaScripts.push("js/vista-proyectos.js");
  }
  if (!scripts && incluirVistaMensajes) {
    if (!incluirChat && !incluirVistaProyectos) {
      listaScripts.push("js/chat-entrega.js");
    }
    listaScripts.push("js/vista-mensajes.js");
  }
  if (!scripts && incluirMentor) {
    if (!incluirChat) {
      listaScripts.push("js/chat-entrega.js");
    }
    listaScripts.push("js/mentor.js");
  }

  for (const rel of listaScripts) {
    const abs = path.join(RAIZ_PROYECTO, rel);
    const codigo = fs.readFileSync(abs, "utf8");
    vm.runInContext(codigo, contexto, { filename: rel });
  }

  async function esperarMicrotareas(ms = 30) {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Esperamos a que sesion.js termine su arranque asíncrono (getSession + obtenerPerfil)
  // y que progreso.js complete la hidratación inicial si corresponde.
  await esperarMicrotareas(35);

  return {
    window: sandbox,
    contexto,
    document,
    localStorage,
    supabaseFalso,
    consolaMensajes,
    establecerOnline(valor) {
      estadoOnline = Boolean(valor);
    },
    esperarMicrotareas
  };
}

module.exports = {
  RAIZ_PROYECTO,
  SCRIPTS_BASE,
  crearEntorno,
  crearSesionPerfil
};
