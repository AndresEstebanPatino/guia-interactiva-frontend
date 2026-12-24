/**
 * Cliente falso de Supabase para tests unitarios (cero llamadas a la red real).
 *
 * Imita `supabase.createClient()`, `auth.getSession()`, `auth.onAuthStateChange()`,
 * `auth.signInWithOAuth()`, `auth.signOut()` y la cadena `from(tabla).select/upsert/update/delete`.
 * Registra cada operación (tabla, operación, datos, onConflict, filtros) para hacer
 * aserciones precisas en los tests, y permite simular errores (red caída o RLS 42501).
 */

function clonar(valor) {
  if (valor === undefined || valor === null) {
    return valor;
  }
  return JSON.parse(JSON.stringify(valor));
}

function crearSupabaseFalso(config = {}) {
  const estado = {
    sesion: config.sesion !== undefined ? clonar(config.sesion) : null,
    perfil: config.perfil !== undefined ? clonar(config.perfil) : null,
    tablas: Object.assign(
      {
        perfiles: [],
        casillas: [],
        respuestas: [],
        autoevaluaciones: [],
        entregas: [],
        evaluaciones_mentor: [],
        contenido_mentor: [],
        mensajes_entrega: [],
        validaciones_competencia: [],
        lecturas_entrega: [],
        notificaciones: []
      },
      clonar(config.tablas || {})
    ),
    erroresPorTabla: Object.assign({}, config.erroresPorTabla || {}),
    errorGlobal: config.errorGlobal || null,
    errorAuth: config.errorAuth || null
  };

  // Si se pasó un perfil directo y no está en tablas.perfiles, lo agregamos para que
  // `from("perfiles").select(...).eq("id", ...).maybeSingle()` lo encuentre automáticamente.
  if (estado.perfil && estado.perfil.id) {
    const yaEsta = estado.tablas.perfiles.some((p) => p.id === estado.perfil.id);
    if (!yaEsta) {
      estado.tablas.perfiles.push(clonar(estado.perfil));
    }
  }

  const llamadas = [];
  const llamadasAuth = [];
  const oyentesAuth = [];
  const canales = [];

  function resolverError(tabla, operacion) {
    const especifico = estado.erroresPorTabla[tabla];
    const candidato = especifico !== undefined ? especifico : estado.errorGlobal;
    if (typeof candidato === "function") {
      return candidato({ tabla, operacion });
    }
    return candidato || null;
  }

  function filtrarFilas(filas, filtros) {
    return (filas || []).filter((fila) =>
      filtros.every((f) => {
        if (!fila) return false;
        if (f.tipo === "is") {
          return fila[f.columna] === f.valor;
        }
        if (f.tipo === "not_is") {
          return fila[f.columna] !== f.valor;
        }
        if (f.tipo === "in") {
          return Array.isArray(f.valor) && f.valor.includes(fila[f.columna]);
        }
        if (f.tipo === "lt") {
          return fila[f.columna] !== undefined && fila[f.columna] !== null && fila[f.columna] < f.valor;
        }
        if (f.tipo === "gt") {
          return fila[f.columna] !== undefined && fila[f.columna] !== null && fila[f.columna] > f.valor;
        }
        return fila[f.columna] === f.valor;
      })
    );
  }

  function crearConstructorConsulta(tabla) {
    const consulta = {
      tabla,
      operacion: "select",
      columnas: "*",
      datos: null,
      opciones: null,
      filtros: [],
      orden: null,
      limite: null,
      modoFilaUnica: null // "single" | "maybeSingle" | null
    };

    const ejecutor = {
      select(columnas = "*") {
        // Si ya veníamos de upsert/update, conservamos esa operación principal
        // pero guardamos las columnas solicitadas en el retorno.
        if (consulta.operacion === "select") {
          consulta.operacion = "select";
        }
        consulta.columnas = columnas;
        return ejecutor;
      },
      upsert(datos, opciones = {}) {
        consulta.operacion = "upsert";
        consulta.datos = clonar(datos);
        consulta.opciones = clonar(opciones);
        return ejecutor;
      },
      insert(datos) {
        consulta.operacion = "insert";
        consulta.datos = clonar(datos);
        return ejecutor;
      },
      update(datos) {
        consulta.operacion = "update";
        consulta.datos = clonar(datos);
        return ejecutor;
      },
      delete() {
        consulta.operacion = "delete";
        return ejecutor;
      },
      eq(columna, valor) {
        consulta.filtros.push({ tipo: "eq", columna, valor });
        return ejecutor;
      },
      is(columna, valor) {
        consulta.filtros.push({ tipo: "is", columna, valor });
        return ejecutor;
      },
      not(columna, op, valor) {
        if (op === "is") {
          consulta.filtros.push({ tipo: "not_is", columna, valor });
        }
        return ejecutor;
      },
      in(columna, lista) {
        consulta.filtros.push({ tipo: "in", columna, valor: clonar(lista) });
        return ejecutor;
      },
      lt(columna, valor) {
        consulta.filtros.push({ tipo: "lt", columna, valor });
        return ejecutor;
      },
      gt(columna, valor) {
        consulta.filtros.push({ tipo: "gt", columna, valor });
        return ejecutor;
      },
      order(columna, opciones = {}) {
        consulta.orden = { columna, opciones };
        return ejecutor;
      },
      limit(n) {
        consulta.limite = n;
        return ejecutor;
      },
      single() {
        consulta.modoFilaUnica = "single";
        return ejecutor;
      },
      maybeSingle() {
        consulta.modoFilaUnica = "maybeSingle";
        return ejecutor;
      },
      async _ejecutar() {
        llamadas.push({
          tabla: consulta.tabla,
          operacion: consulta.operacion,
          columnas: consulta.columnas,
          datos: clonar(consulta.datos),
          opciones: clonar(consulta.opciones),
          onConflict: consulta.opciones ? consulta.opciones.onConflict : undefined,
          filtros: clonar(consulta.filtros),
          limite: consulta.limite,
          orden: clonar(consulta.orden)
        });

        const err = resolverError(consulta.tabla, consulta.operacion);
        if (err) {
          if (err.__lanzarExcepcion) {
            throw err.error || new Error(err.message || "Error de red simulado");
          }
          return { data: null, error: clonar(err) };
        }

        if (consulta.operacion === "select") {
          let filas = filtrarFilas(estado.tablas[consulta.tabla] || [], consulta.filtros);
          if (consulta.orden && consulta.orden.columna) {
            const col = consulta.orden.columna;
            const asc = consulta.orden.opciones && consulta.orden.opciones.ascending !== false;
            filas = filas.slice().sort((a, b) => {
              const va = a ? a[col] : "";
              const vb = b ? b[col] : "";
              if (va === vb) return 0;
              return (va > vb ? 1 : -1) * (asc ? 1 : -1);
            });
          }
          if (typeof consulta.limite === "number") {
            filas = filas.slice(0, consulta.limite);
          }
          if (consulta.modoFilaUnica === "single") {
            return { data: filas.length > 0 ? clonar(filas[0]) : null, error: null };
          }
          if (consulta.modoFilaUnica === "maybeSingle") {
            return { data: filas.length > 0 ? clonar(filas[0]) : null, error: null };
          }
          return { data: clonar(filas), error: null };
        }

        if (consulta.operacion === "delete") {
          const actuales = estado.tablas[consulta.tabla] || [];
          const coincidentes = filtrarFilas(actuales, consulta.filtros);
          estado.tablas[consulta.tabla] = actuales.filter((f) => !coincidentes.includes(f));
          return { data: clonar(coincidentes), error: null };
        }

        if (consulta.operacion === "insert") {
          const fila = Array.isArray(consulta.datos) ? clonar(consulta.datos[0]) : clonar(consulta.datos);
          if (fila && fila.id === undefined) {
            fila.id = (estado.tablas[consulta.tabla] || []).length + 1;
          }
          if (fila && !fila.creado_en) {
            fila.creado_en = new Date().toISOString();
          }
          if (!estado.tablas[consulta.tabla]) {
            estado.tablas[consulta.tabla] = [];
          }
          estado.tablas[consulta.tabla].push(clonar(fila));
          return { data: consulta.modoFilaUnica ? fila : [fila], error: null };
        }

        if (consulta.operacion === "upsert" || consulta.operacion === "update") {
          if (consulta.operacion === "update" && consulta.datos && typeof consulta.datos === "object") {
            const tablaArr = estado.tablas[consulta.tabla] || [];
            const coincidentes = filtrarFilas(tablaArr, consulta.filtros);
            coincidentes.forEach((f) => Object.assign(f, clonar(consulta.datos)));
          }
          const retorno = Array.isArray(consulta.datos)
            ? consulta.modoFilaUnica
              ? consulta.datos[0] || null
              : consulta.datos
            : consulta.datos;
          return { data: clonar(retorno), error: null };
        }

        return { data: null, error: null };
      },
      then(resolve, reject) {
        return ejecutor._ejecutar().then(resolve, reject);
      },
      catch(reject) {
        return ejecutor._ejecutar().catch(reject);
      }
    };

    return ejecutor;
  }

  const cliente = {
    auth: {
      async getSession() {
        llamadasAuth.push({ metodo: "getSession" });
        if (estado.errorAuth) {
          return { data: { session: null }, error: clonar(estado.errorAuth) };
        }
        return { data: { session: clonar(estado.sesion) }, error: null };
      },
      onAuthStateChange(callback) {
        llamadasAuth.push({ metodo: "onAuthStateChange" });
        if (typeof callback === "function") {
          oyentesAuth.push(callback);
        }
        return {
          data: {
            subscription: {
              unsubscribe() {
                const idx = oyentesAuth.indexOf(callback);
                if (idx >= 0) {
                  oyentesAuth.splice(idx, 1);
                }
              }
            }
          }
        };
      },
      async signInWithOAuth(opciones) {
        llamadasAuth.push({ metodo: "signInWithOAuth", opciones: clonar(opciones) });
        if (estado.errorAuth) {
          return { data: null, error: clonar(estado.errorAuth) };
        }
        return { data: { provider: opciones && opciones.provider }, error: null };
      },
      async signInWithPassword(credenciales) {
        llamadasAuth.push({
          metodo: "signInWithPassword",
          email: credenciales ? credenciales.email : undefined
        });
        if (estado.errorAuth) {
          return { data: { user: null, session: null }, error: clonar(estado.errorAuth) };
        }
        const email = credenciales && credenciales.email ? credenciales.email : "prueba@ejemplo.com";
        const nuevaSesion = estado.sesion || {
          user: { id: "usr-prueba-email", email, user_metadata: {} }
        };
        estado.sesion = clonar(nuevaSesion);
        return { data: { user: nuevaSesion.user, session: clonar(nuevaSesion) }, error: null };
      },
      async signOut() {
        llamadasAuth.push({ metodo: "signOut" });
        estado.sesion = null;
        return { error: null };
      }
    },
    from(tabla) {
      return crearConstructorConsulta(tabla);
    },
    channel(nombre) {
      const registro = {
        nombre,
        suscripciones: [],
        estadoCallback: null,
        removido: false
      };
      const canal = {
        on(evento, filtro, callback) {
          registro.suscripciones.push({ evento, filtro, callback });
          return canal;
        },
        subscribe(cb) {
          registro.estadoCallback = cb || null;
          if (typeof cb === "function") {
            cb(config.estadoRealtimeInicial || "SUBSCRIBED");
          }
          return canal;
        }
      };
      canales.push(registro);
      return canal;
    },
    removeChannel(canal) {
      canales.forEach((c) => {
        c.removido = true;
      });
      return Promise.resolve("ok");
    }
  };

  return {
    cliente,
    llamadas,
    llamadasAuth,
    canales,
    crearGlobalSupabase() {
      return {
        createClient() {
          return cliente;
        }
      };
    },
    limpiarLlamadas() {
      llamadas.length = 0;
    },
    configurarTabla(tabla, filas) {
      estado.tablas[tabla] = clonar(filas || []);
    },
    configurarError(tabla, error) {
      if (error === null) {
        delete estado.erroresPorTabla[tabla];
      } else {
        estado.erroresPorTabla[tabla] = error;
      }
    },
    configurarErrorGlobal(error) {
      estado.errorGlobal = error;
    },
    simularErrorRed(tabla) {
      const errorRed = { __lanzarExcepcion: true, error: new TypeError("Failed to fetch") };
      if (tabla) {
        estado.erroresPorTabla[tabla] = errorRed;
      } else {
        estado.errorGlobal = errorRed;
      }
    },
    simularErrorRLS(tabla, mensaje = "new row violates row-level security policy") {
      const err = { code: "42501", message: mensaje };
      if (tabla) {
        estado.erroresPorTabla[tabla] = err;
      } else {
        estado.errorGlobal = err;
      }
    },
    limpiarErrores() {
      estado.erroresPorTabla = {};
      estado.errorGlobal = null;
      estado.errorAuth = null;
    },
    cambiarSesion(nuevaSesion, nuevoPerfil) {
      estado.sesion = clonar(nuevaSesion);
      if (nuevoPerfil !== undefined) {
        estado.perfil = clonar(nuevoPerfil);
        if (nuevoPerfil && nuevoPerfil.id) {
          estado.tablas.perfiles = estado.tablas.perfiles.filter((p) => p.id !== nuevoPerfil.id);
          estado.tablas.perfiles.push(clonar(nuevoPerfil));
        }
      }
    },
    dispararCambioAuth(evento, nuevaSesion) {
      estado.sesion = clonar(nuevaSesion);
      oyentesAuth.forEach((cb) => cb(evento, clonar(nuevaSesion)));
    },
    emitirRealtime(tabla, nuevoRegistro) {
      canales.forEach((c) => {
        if (c.removido) return;
        c.suscripciones.forEach((s) => {
          if (s.evento === "postgres_changes" && s.filtro && s.filtro.table === tabla) {
            s.callback({ new: clonar(nuevoRegistro) });
          }
        });
      });
    }
  };
}

module.exports = {
  crearSupabaseFalso
};
