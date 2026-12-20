/**
 * Datos completos de la guía interactiva de desarrollo frontend.
 *
 * ¿Por qué usamos `window.RUTA` en lugar de `fetch()` o `import`?
 * Porque esta guía debe funcionar incluso abriendo `index.html` directo
 * desde el computador (`file://`), donde los navegadores bloquean `fetch`
 * y los módulos ES por seguridad (CORS). Con un `<script>` tradicional
 * garantizamos que cargue siempre, con o sin servidor.
 *
 * Regla de recursos:
 * Cualquier recurso externo sin enlace verificado lleva `url: "PENDIENTE"`.
 * La interfaz lo mostrará automáticamente como "Recurso por confirmar".
 */

window.RUTA = {
  titulo: "Ruta Frontend de Vacaciones",
  subtitulo: "De cero a tus primeros proyectos reales en GitHub antes de arrancar 10.º grado",
  descripcion:
    "Una guía práctica para aprender Git, GitHub, HTML, CSS, JavaScript, IA como copiloto e introducción a React construyendo proyectos reales y recibiendo revisión de código por Pull Request.",
  publico: "Estudiante de 10.º grado · Especialidad en Desarrollo de Software",
  version: "1.0",

  // Explicación corta del ciclo pedagógico que se repite en cada módulo.
  cicloPedagogico: [
    {
      id: "reto",
      nombre: "Reto",
      resumen: "Empiezas enfrentando un problema real antes de leer teoría."
    },
    {
      id: "explora",
      nombre: "Explora",
      resumen: "Revisas las ideas clave y recursos confirmados para resolver el reto."
    },
    {
      id: "practica",
      nombre: "Practica",
      resumen: "Haces ejercicios cortos y guiados para soltar la mano con el código."
    },
    {
      id: "construye",
      nombre: "Construye",
      resumen: "Creas un proyecto real, lo publicas en GitHub y abres tu Pull Request."
    },
    {
      id: "reflexiona",
      nombre: "Reflexiona",
      resumen: "Anotas qué aprendiste, qué te trabó y cómo lo solucionaste."
    },
    {
      id: "evalua",
      nombre: "Evalúa",
      resumen: "Revisas tu nivel en la rúbrica según evidencias reales, no exámenes."
    }
  ],

  // Niveles oficiales de evaluación por competencias (4 niveles).
  nivelesRubrica: [
    { id: "inicial", nombre: "Inicial" },
    { id: "en_desarrollo", nombre: "En desarrollo" },
    { id: "logrado", nombre: "Logrado" },
    { id: "destacado", nombre: "Destacado" }
  ],

  // Flujo estándar de entrega al mentor en GitHub.
  flujoPR: {
    titulo: "Cómo entregas cada proyecto a tu mentor (Pull Request)",
    introduccion:
      "En los equipos reales de software nadie manda una carpeta comprimida por chat. Cada módulo lo entregas como un Pull Request (PR) en GitHub para que tu mentor lea tu código, te deje comentarios puntuales y apruebe tus cambios.",
    pasos: [
      {
        titulo: "1. Crea una rama nueva para el módulo",
        detalle:
          "Nunca trabajes directo sobre `main` cuando estés construyendo un entregable. Crea una rama con nombre claro, por ejemplo: `git checkout -b modulo-2-html`."
      },
      {
        titulo: "2. Haz commits pequeños y con sentido",
        detalle:
          "Guarda avances concretos en lugar de un solo commit gigante al final. Ejemplo: `agrega estructura semantica del catalogo`."
      },
      {
        titulo: "3. Sube tu rama a GitHub",
        detalle:
          "Publica tu rama con `git push -u origin nombre-de-tu-rama` y verifica que el repositorio muestre los archivos actualizados."
      },
      {
        titulo: "4. Abre el Pull Request con evidencias",
        detalle:
          "En GitHub, abre un Pull Request hacia `main`. Explica qué construiste, pega el enlace desplegado en GitHub Pages (cuando aplique) y agrega tus notas de reflexión."
      },
      {
        titulo: "5. Lee la revisión de tu mentor y ajusta",
        detalle:
          "Recibir comentarios no es perder nota: es aprender más rápido. Haz los ajustes en la misma rama, sube nuevos commits y responde a los comentarios antes de hacer merge."
      }
    ]
  },

  // Los 6 módulos de la ruta de vacaciones.
  modulos: [
    // =========================================================================
    // MÓDULO 1: GIT Y GITHUB
    // =========================================================================
    {
      id: "modulo-1-git-github",
      numero: 1,
      titulo: "Git y GitHub",
      lema: "Tu historial profesional desde el día uno",
      duracionEstimada: "3 a 4 días",
      etiquetaProyecto: "Bitácora técnica + primer PR",
      resumen:
        "Aprende a guardar versiones de tu trabajo sin miedo a dañar nada, trabajar con ramas y entregar código mediante Pull Requests en GitHub.",

      reto: {
        titulo: "El desastre de `proyecto_final_v4_definitivo.html`",
        escenario:
          "Imagina que estás haciendo la página de una feria de tecnología en tu colegio en Pereira. Son las 9:30 p. m., haces un cambio rápido, dañas todo lo que ya funcionaba y cierras el editor sin darte cuenta. Además, tu compañero quiere revisar exactamente qué líneas cambiaste desde ayer.",
        preguntaGuia:
          "Antes de leer una sola línea de teoría, piensa y anota: ¿cómo organizarías tus copias de seguridad para poder volver a una versión buena de ayer y mostrarle a otra persona solo los cambios nuevos sin enviarle un archivo `.zip` por WhatsApp?",
        pista:
          "No busques la respuesta perfecta en internet todavía. Escribe tu propia idea: equivocarse al inicio ayuda a entender por qué existe Git."
      },

      explora: {
        introduccion:
          "Git es una máquina del tiempo para tus archivos y GitHub es el lugar en la nube donde guardas ese historial y colaboras con otras personas (en este caso, con tu mentor).",
        conceptos: [
          {
            titulo: "Repositorio y commits",
            explicacion:
              "Un repositorio es una carpeta vigilada por Git. Cada commit es una foto guardada en el tiempo con un mensaje corto que explica qué cambiaste y por qué."
          },
          {
            titulo: "Área de preparación (`git add`)",
            explicacion:
              "Antes de tomar la foto (`git commit`), eliges qué archivos entran en ella con `git add`. Así separas cambios distintos en commits ordenados."
          },
          {
            titulo: "Ramas (`branches`)",
            explicacion:
              "Una rama es una línea paralela de trabajo. Mantienes `main` limpia y estable mientras pruebas ideas o construyes un módulo en tu propia rama."
          },
          {
            titulo: "Pull Request (PR)",
            explicacion:
              "Es una solicitud en GitHub para unir tu rama con `main`. Permite ver línea por línea qué cambió, conversar sobre el código y mejorar antes de mezclar."
          }
        ],
        codigoEjemplo: {
          titulo: "Flujo mínimo que usarás en toda la guía",
          codigo: `# 1. Revisar qué cambió en tu carpeta
git status

# 2. Crear y pasarte a una rama nueva
git checkout -b modulo-1-bitacora

# 3. Preparar archivos y guardar un commit claro
git add README.md
git commit -m "agrega presentacion inicial y meta de vacaciones"

# 4. Subir tu rama a GitHub para abrir el Pull Request
git push -u origin modulo-1-bitacora`
        },
        recursos: [
          {
            titulo: "Guía visual de los comandos básicos de Git (init, status, add, commit)",
            tipo: "Lectura",
            descripcion: "Recorrido claro por el ciclo de vida de un archivo en Git.",
            url: "PENDIENTE"
          },
          {
            titulo: "Cómo crear ramas y abrir tu primer Pull Request en GitHub",
            tipo: "Video",
            descripcion: "Demostración paso a paso desde la terminal hasta la revisión en GitHub.",
            url: "PENDIENTE"
          }
        ]
      },

      practica: {
        introduccion:
          "Antes del proyecto del módulo, haz estos ejercicios rápidos en una carpeta de pruebas para perderle el miedo a la terminal.",
        ejercicios: [
          {
            id: "m1-p1",
            titulo: "Configura tu identidad en Git",
            detalle:
              "Verifica que Git esté instalado (`git --version`) y configura tu nombre y correo con `git config --global user.name` y `user.email`."
          },
          {
            id: "m1-p2",
            titulo: "Haz 3 commits pequeños en local",
            detalle:
              "Crea una carpeta `practica-git`, inicia con `git init`, crea un archivo `notas.txt` y haz 3 commits separados agregando una línea nueva en cada uno. Revisa tu historial con `git log --oneline`."
          },
          {
            id: "m1-p3",
            titulo: "Crea una rama y compara cambios",
            detalle:
              "Crea la rama `prueba-rama`, edita `notas.txt`, haz commit y vuelve a `main`. Comprueba que en `main` el archivo volvió al estado anterior."
          }
        ]
      },

      construye: {
        titulo: "Proyecto 1: Tu Bitácora de Vacaciones en GitHub",
        descripcion:
          "Vas a crear el repositorio público que servirá como tu cuaderno de viaje de estas vacaciones. En `main` dejarás la base inicial, y en una rama aparte construirás tu perfil y plan de trabajo para entregarlo como tu primer Pull Request al mentor.",
        requisitos: [
          {
            id: "m1-c1",
            texto: "Crea un repositorio público en GitHub (por ejemplo, `vacaciones-frontend`) con un `README.md` inicial en `main`."
          },
          {
            id: "m1-c2",
            texto: "Crea una rama nueva (`modulo-1-bitacora`) y escribe en `README.md` quién eres, por qué te interesa el desarrollo de software y qué quieres lograr antes de entrar a 10.º."
          },
          {
            id: "m1-c3",
            texto: "Agrega un archivo `bitacora.md` con una primera entrada explicando con tus palabras qué problema resuelve Git."
          },
          {
            id: "m1-c4",
            texto: "Registra al menos 3 commits pequeños con mensajes claros en español (sin mensajes como `cambios` o `asdf`)."
          },
          {
            id: "m1-c5",
            texto: "Sube tu rama a GitHub, abre un Pull Request hacia `main` con descripción clara y asigna o comparte el enlace con tu mentor."
          }
        ],
        entregable: "Enlace al Pull Request abierto en GitHub con al menos 3 commits claros y archivos Markdown bien formateados."
      },

      reflexiona: {
        preguntas: [
          {
            id: "m1-r1",
            texto: "¿Qué diferencia notas entre guardar archivos con nombres distintos (`v1`, `v2`) y usar commits en Git?"
          },
          {
            id: "m1-r2",
            texto: "¿Qué parte del flujo (terminal, ramas o Pull Request) te resultó más confusa al inicio y cómo la destrabaste?"
          }
        ]
      },

      evalua: {
        introduccion:
          "Revisa tu Pull Request y tu historial real en GitHub. Selecciona el nivel que mejor describe tu evidencia actual en cada criterio.",
        criterios: [
          {
            id: "m1-e1",
            nombre: "Historial de commits",
            evidencia: "Salida de `git log` y pestaña Commits del Pull Request.",
            niveles: {
              inicial: "Solo hay un commit con todo mezclado o mensajes vagos como 'listo' o 'subida'.",
              en_desarrollo: "Hay varios commits, pero algunos agrupan cambios sin relación o tienen mensajes poco claros.",
              logrado: "Hay al menos 3 commits atómicos con mensajes claros que describen qué cambio se hizo.",
              destacado: "Cada commit es pequeño, coherente y tiene un mensaje tan claro que alguien externo entiende la evolución sin abrir todos los archivos."
            }
          },
          {
            id: "m1-e2",
            nombre: "Uso de ramas y Pull Request",
            evidencia: "Rama creada aparte de `main` y Pull Request abierto en GitHub.",
            niveles: {
              inicial: "Todos los cambios se subieron directo a `main` sin abrir Pull Request.",
              en_desarrollo: "Se creó una rama y un PR, pero sin descripción o con archivos innecesarios mezclados.",
              logrado: "El trabajo está en una rama con nombre claro y el PR explica qué contiene y qué revisar.",
              destacado: "Además de una rama limpia y PR bien descrito, respondiste a la revisión del mentor con commits de ajuste ordenados."
            }
          },
          {
            id: "m1-e3",
            nombre: "Claridad de la bitácora y documentación",
            evidencia: "Archivos `README.md` y `bitacora.md` en el repositorio.",
            niveles: {
              inicial: "Los archivos están casi vacíos o sin estructura básica de Markdown.",
              en_desarrollo: "Incluye la presentación y la bitácora, pero faltan detalles o el formato dificulta la lectura.",
              logrado: "El README y la bitácora usan títulos, listas y explican con tus palabras el propósito de Git y tu meta.",
              destacado: "La documentación está tan bien organizada que sirve como portada real de tu portafolio de vacaciones."
            }
          }
        ]
      }
    },

    // =========================================================================
    // MÓDULO 2: HTML SEMÁNTICO
    // =========================================================================
    {
      id: "modulo-2-html",
      numero: 2,
      titulo: "HTML Semántico",
      lema: "La estructura que entienden personas y navegadores",
      duracionEstimada: "4 a 5 días",
      etiquetaProyecto: "Sitio de negocio de barrio en GitHub Pages",
      resumen:
        "Domina la estructura real de una página web con etiquetas semánticas, accesibilidad desde el inicio y publicación en vivo con GitHub Pages.",

      reto: {
        titulo: "Una página sin colores todavía debe entenderse",
        escenario:
          "Piensa en un negocio real o inventado de tu barrio en Pereira o el Eje Cafetero: una tienda de café especial, una panadería de pandebonos, una barbería o un vivero. Si alguien entra a su página web con una conexión lentísima donde no carga el diseño visual —o usando un lector de pantalla— ¿cómo sabría cuál es el título principal, el menú de productos, los horarios y el formulario de contacto?",
        preguntaGuia:
          "Antes de ver etiquetas HTML, haz un esquema rápido en texto de las secciones que tendría la página de ese negocio y ordénalas de lo más importante a lo menos importante.",
        pista:
          "Piensa como cliente que entra con afán desde el celular: ¿qué es lo primero que quiere encontrar?"
      },

      explora: {
        introduccion:
          "HTML no sirve para 'poner bonito' un sitio; sirve para darle significado y estructura al contenido. Elegir la etiqueta correcta mejora la accesibilidad, el posicionamiento y hace tu código mucho más fácil de mantener.",
        conceptos: [
          {
            titulo: "Regiones semánticas de la página",
            explicacion:
              "En lugar de llenar todo de `<div>`, usa `<header>` para la cabecera, `<nav>` para la navegación, `<main>` para el contenido principal, `<section>`/`<article>` para bloques con sentido y `<footer>` para el cierre."
          },
          {
            titulo: "Jerarquía de encabezados (`h1` a `h3`)",
            explicacion:
              "Usa un solo `<h1>` para el tema principal y baja en orden (`h2`, `h3`) sin saltarte niveles solo por tamaño visual. Eso se ajusta después con CSS."
          },
          {
            titulo: "Imágenes con `alt` que aporte valor",
            explicacion:
              "El atributo `alt` describe la imagen cuando no carga o cuando un lector de pantalla la anuncia. Si la imagen es puramente decorativa, se usa `alt=\"\"`."
          },
          {
            titulo: "Formularios accesibles y botones reales",
            explicacion:
              "Cada `<input>` debe ir conectado a un `<label for=\"...\">`. Y para acciones usa `<button>`, nunca un `<div>` con clic."
          }
        ],
        codigoEjemplo: {
          titulo: "Estructura semántica para un negocio local",
          codigo: `<header>
  <h1>Café Mirador de Dosquebradas</h1>
  <nav aria-label="Secciones del sitio">
    <ul>
      <li><a href="#menu">Carta de café</a></li>
      <li><a href="#horarios">Horarios</a></li>
      <li><a href="#pedidos">Pedidos</a></li>
    </ul>
  </nav>
</header>

<main>
  <section id="menu">
    <h2>Nuestra carta</h2>
    <article>
      <h3>Tinto campesino en prensa francesa</h3>
      <p>Café de finca del Eje Cafetero molido al instante.</p>
    </article>
  </section>
</main>`
        },
        recursos: [
          {
            titulo: "Guía de etiquetas semánticas de HTML5 y cuándo usar cada una",
            tipo: "Lectura",
            descripcion: "Comparación práctica entre contenedores genéricos y etiquetas semánticas.",
            url: "PENDIENTE"
          },
          {
            titulo: "Accesibilidad básica en HTML: encabezados, textos alternativos y formularios",
            tipo: "Lectura",
            descripcion: "Lista práctica para que cualquier persona navegue tu sitio con teclado.",
            url: "PENDIENTE"
          },
          {
            titulo: "Cómo publicar un sitio estático gratis con GitHub Pages",
            tipo: "Guía",
            descripcion: "Configuración paso a paso desde la pestaña Settings de tu repositorio.",
            url: "PENDIENTE"
          }
        ]
      },

      practica: {
        introduccion:
          "Antes de armar el sitio completo, entrena el ojo para detectar HTML mal estructurado.",
        ejercicios: [
          {
            id: "m2-p1",
            titulo: "Limpia una 'sopa de divs'",
            detalle:
              "Crea un archivo `practica-semantica.html` con cabecera, menú de 3 enlaces internos, 2 artículos y pie de página usando cero `<div>`."
          },
          {
            id: "m2-p2",
            titulo: "Prueba navegar solo con el teclado",
            detalle:
              "Abre tu archivo en el navegador y recorre todos los enlaces y campos presionando únicamente `Tab` y `Shift + Tab`. Verifica que el orden tenga lógica."
          },
          {
            id: "m2-p3",
            titulo: "Construye un formulario de pedido accesible",
            detalle:
              "Crea un formulario con nombre, producto deseado y cantidad, asegurándote de que al hacer clic sobre cada etiqueta `<label>` se enfoque su campo correspondiente."
          }
        ]
      },

      construye: {
        titulo: "Proyecto 2: Sitio informativo de un negocio de tu barrio",
        descripcion:
          "Construye la página web completa en HTML puro (todavía sin CSS complejo) de un negocio local de Pereira, el Eje Cafetero o tu barrio. Debe quedar publicada en vivo con GitHub Pages y entregada como Pull Request.",
        requisitos: [
          {
            id: "m2-c1",
            texto: "Usa estructura HTML5 válida con `lang=\"es\"`, `<meta name=\"viewport\">`, `<header>`, `<nav>`, `<main>`, al menos 3 `<section>` y `<footer>`."
          },
          {
            id: "m2-c2",
            texto: "Incluye un menú de navegación interna con anclas (`#seccion`) que salte a catálogo/productos, historia del negocio, horarios y contacto."
          },
          {
            id: "m2-c3",
            texto: "Agrega al menos 2 imágenes locales (en una carpeta `img/`) con atributos `alt` claros y descriptivos."
          },
          {
            id: "m2-c4",
            texto: "Incluye un formulario de contacto o reserva con `<label>` enlazado a cada campo y un `<button type=\"submit\">`."
          },
          {
            id: "m2-c5",
            texto: "Publica el sitio en GitHub Pages y abre un Pull Request a tu mentor incluyendo el enlace público funcionando."
          }
        ],
        entregable: "Pull Request con el código HTML semántico + enlace en vivo de GitHub Pages."
      },

      reflexiona: {
        preguntas: [
          {
            id: "m2-r1",
            texto: "¿Qué problema descubriste al probar tu página usando solo la tecla Tab?"
          },
          {
            id: "m2-r2",
            texto: "¿Por qué elegiste usar ciertas etiquetas (`article`, `section`, `nav`) en lugar de resolverlo todo con `div`?"
          }
        ]
      },

      evalua: {
        introduccion:
          "Evalúa tu repositorio y la página publicada en GitHub Pages con base en evidencias concretas.",
        criterios: [
          {
            id: "m2-e1",
            nombre: "HTML semántico y jerarquía",
            evidencia: "Archivo `index.html` revisado en el Pull Request.",
            niveles: {
              inicial: "La página usa casi solo `<div>` y `<span>`, o tiene varios `<h1>` sin jerarquía.",
              en_desarrollo: "Usa algunas etiquetas semánticas, pero aún mezcla niveles de títulos o deja secciones sin estructura clara.",
              logrado: "Usa correctamente `header`, `nav`, `main`, `section`/`article`, `footer` y una jerarquía ordenada de encabezados.",
              destacado: "Además de HTML semántico limpio, el código está bien indentado, sin etiquetas rotas y con comentarios útiles sobre su estructura."
            }
          },
          {
            id: "m2-e2",
            nombre: "Accesibilidad base",
            evidencia: "Navegación por teclado y atributos en imágenes y formularios.",
            niveles: {
              inicial: "Faltan `alt` en imágenes o los campos del formulario no tienen `<label>`.",
              en_desarrollo: "Tiene algunos `alt` y etiquetas, pero hay textos poco descriptivos ('imagen1') o controles sin conexión clara.",
              logrado: "Todas las imágenes tienen `alt` con sentido, los formularios usan `<label for>` y los enlaces funcionan con teclado.",
              destacado: "Incluye `lang=\"es\"`, `aria-label` donde ayuda a diferenciar navegaciones y se recorre por completo con teclado sin bloqueos."
            }
          },
          {
            id: "m2-e3",
            nombre: "Despliegue en GitHub Pages y Pull Request",
            evidencia: "URL pública funcionando y PR abierto en GitHub.",
            niveles: {
              inicial: "El código está en el computador o en GitHub pero no se publicó ni se abrió PR.",
              en_desarrollo: "Está publicado en GitHub Pages, pero hay rutas de imágenes rotas o el PR no explica los cambios.",
              logrado: "El sitio carga bien en GitHub Pages sin recursos rotos y el PR incluye enlace y commits ordenados.",
              destacado: "Sitio desplegado impecable, README con instrucciones y enlace en vivo, y PR bien documentado listo para revisión."
            }
          }
        ]
      }
    },

    // =========================================================================
    // MÓDULO 3: CSS Y DISEÑO RESPONSIVE
    // =========================================================================
    {
      id: "modulo-3-css",
      numero: 3,
      titulo: "CSS y Diseño Responsive",
      lema: "Del celular a la pantalla grande sin romper el diseño",
      duracionEstimada: "5 a 6 días",
      etiquetaProyecto: "Sitio responsive con contraste AA",
      resumen:
        "Transforma tu estructura HTML en una interfaz clara, adaptable a celulares y computadores usando Flexbox, CSS Grid, variables y buen contraste.",

      reto: {
        titulo: "Abre tu página del Módulo 2 en el celular",
        escenario:
          "La mayoría de las personas que vean tus proyectos los van a abrir desde el celular. Abre tu sitio de GitHub Pages del Módulo 2 en un teléfono (o activa la vista de celular en DevTools de tu navegador a 360px de ancho).",
        preguntaGuia:
          "Antes de escribir CSS, anota los 3 problemas más molestos que ves al leer tu sitio en pantalla pequeña: ¿el texto queda muy pegado a los bordes? ¿Las imágenes se salen de la pantalla? ¿El menú ocupa media pantalla?",
        pista:
          "Diseñar primero para celular (mobile-first) evita tener que 'achicar a la fuerza' un sitio enorme al final."
      },

      explora: {
        introduccion:
          "CSS controla la presentación visual, el espacio y cómo se acomodan los bloques según el tamaño de la pantalla. Con pocas reglas bien pensadas puedes lograr un diseño limpio y profesional.",
        conceptos: [
          {
            titulo: "Modelo de caja (`box-sizing: border-box`)",
            explicacion:
              "Todo elemento en CSS es una caja con contenido, `padding` (aire interno), `border` y `margin` (aire externo). Usar `box-sizing: border-box` hace que los anchos sean predecibles."
          },
          {
            titulo: "Variables CSS (`:root`)",
            explicacion:
              "Guardar tu paleta de colores y espacios en variables (`--color-primario`) te permite mantener consistencia y cambiar el estilo completo desde un solo lugar."
          },
          {
            titulo: "Flexbox y CSS Grid",
            explicacion:
              "Usa Flexbox para alinear elementos en una dirección (una barra de menú o botones en fila) y CSS Grid para cuadrículas en dos dimensiones (tarjetas de productos o calendario de partidos)."
          },
          {
            titulo: "Mobile-first, contraste AA y `:focus-visible`",
            explicacion:
              "Escribe primero los estilos para celular y agrega `@media (min-width: 768px)` para pantallas más grandes. Asegura contraste suficiente entre texto y fondo, y nunca borres el contorno de foco al navegar con teclado."
          }
        ],
        codigoEjemplo: {
          titulo: "Cuadrícula mobile-first que crece en escritorio",
          codigo: `:root {
  --color-fondo: #faf8f5;
  --color-texto: #1c1917;
  --color-acento: #0f6b4b;
}

/* En celular: 1 columna cómoda de leer */
.lista-productos {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

/* Desde tablet/escritorio: pasa a 3 columnas */
@media (min-width: 768px) {
  .lista-productos {
    grid-template-columns: repeat(3, 1fr);
  }
}`
        },
        recursos: [
          {
            titulo: "Guía práctica de Flexbox y CSS Grid con ejemplos visuales",
            tipo: "Lectura",
            descripcion: "Cuándo elegir Flexbox y cuándo elegir Grid en interfaces reales.",
            url: "PENDIENTE"
          },
          {
            titulo: "Diseño responsive mobile-first y uso de media queries",
            tipo: "Video",
            descripcion: "Cómo probar tu diseño desde 360px hasta monitores de escritorio.",
            url: "PENDIENTE"
          },
          {
            titulo: "Verificador de contraste de colores WCAG AA",
            tipo: "Herramienta",
            descripcion: "Comprueba si tus combinaciones de texto y fondo son legibles para todos.",
            url: "PENDIENTE"
          }
        ]
      },

      practica: {
        introduccion:
          "Practica layouts reales antes de vestir el proyecto completo.",
        ejercicios: [
          {
            id: "m3-p1",
            titulo: "Tarjeta de partido del fútbol colombiano",
            detalle:
              "Diseña una tarjeta con el marcador de un partido (por ejemplo, Deportivo Pereira vs. Once Caldas), estadio, fecha y etiqueta de estado usando Flexbox para alinear los equipos."
          },
          {
            id: "m3-p2",
            titulo: "Pasa de 1 a 3 columnas sin scroll horizontal",
            detalle:
              "Duplica la tarjeta 3 veces y usa CSS Grid para mostrar 1 columna en celular (360px) y 3 columnas en escritorio (1024px). Confirma que nunca aparezca barra de desplazamiento horizontal."
          },
          {
            id: "m3-p3",
            titulo: "Cuida el foco de teclado",
            detalle:
              "Agrega estilos claros con `:focus-visible` a tus enlaces y botones, y pruébalos navegando con `Tab`."
          }
        ]
      },

      construye: {
        titulo: "Proyecto 3: Rediseño responsive del sitio de tu negocio",
        descripcion:
          "Toma tu sitio HTML del Módulo 2 y dale una identidad visual propia, clara y responsive en una nueva rama (`modulo-3-css`). Debe verse igual de bien en un celular que en un portátil.",
        requisitos: [
          {
            id: "m3-c1",
            texto: "Define una paleta en `:root` (fondo, superficie, texto principal, texto secundario y color de acento) verificando contraste WCAG AA."
          },
          {
            id: "m3-c2",
            texto: "Construye el diseño con enfoque mobile-first: sin scroll horizontal en 360px y con adaptación real en pantallas medianas/grandes mediante `@media`."
          },
          {
            id: "m3-c3",
            texto: "Usa Flexbox (por ejemplo, en el menú o cabecera) y CSS Grid (por ejemplo, en las tarjetas del catálogo o galería)."
          },
          {
            id: "m3-c4",
            texto: "Asegura imágenes fluidas (`max-width: 100%; height: auto;`) y foco visible claro (`:focus-visible`) en enlaces, botones y campos."
          },
          {
            id: "m3-c5",
            texto: "Actualiza GitHub Pages y abre un Pull Request a tu mentor adjuntando capturas en vista móvil y escritorio."
          }
        ],
        entregable: "Pull Request con el CSS organizado + enlace de GitHub Pages + capturas móvil y escritorio en la descripción del PR."
      },

      reflexiona: {
        preguntas: [
          {
            id: "m3-r1",
            texto: "¿Qué parte del diseño te dio más pelea al pasar de celular a escritorio y cómo la resolviste?"
          },
          {
            id: "m3-r2",
            texto: "¿Por qué decidiste usar Flexbox en unas zonas y CSS Grid en otras?"
          }
        ]
      },

      evalua: {
        introduccion:
          "Prueba tu sitio desplegado en dos anchos distintos (360px y 1200px) y evalúa con honestidad según lo que se ve y el código del PR.",
        criterios: [
          {
            id: "m3-e1",
            nombre: "Diseño responsive mobile-first",
            evidencia: "Sitio en GitHub Pages probado en móvil (360px) y escritorio.",
            niveles: {
              inicial: "En celular el texto se desborda, hay scroll horizontal o los bloques quedan amontonados.",
              en_desarrollo: "Se puede leer en celular, pero algunos elementos (menú o tarjetas) no se adaptan bien al cambiar de ancho.",
              logrado: "El sitio funciona sin scroll horizontal en 360px y reorganiza sus bloques limpiamente en pantallas grandes.",
              destacado: "La experiencia se siente diseñada a medida en celular, tablet y escritorio, con espacios respirables y jerarquía visual clara."
            }
          },
          {
            id: "m3-e2",
            nombre: "Contraste y accesibilidad visual",
            evidencia: "Paleta en `estilos.css`, foco con teclado y legibilidad del sitio.",
            niveles: {
              inicial: "Hay texto difícil de leer por bajo contraste o se eliminó el indicador de foco (`outline: none`).",
              en_desarrollo: "La mayoría del texto se lee bien, pero faltan estilos claros en estados `:hover` o `:focus-visible`.",
              logrado: "El contraste cumple WCAG AA en textos y botones, y el foco con teclado es claramente visible.",
              destacado: "Además de cumplir AA y foco visible, contempla preferencias de accesibilidad como tamaños legibles y movimiento reducido."
            }
          },
          {
            id: "m3-e3",
            nombre: "Organización del CSS y entrega en PR",
            evidencia: "Archivo CSS y descripción del Pull Request.",
            niveles: {
              inicial: "Estilos mezclados en línea dentro del HTML o repetidos sin orden.",
              en_desarrollo: "Usa un archivo CSS externo, pero repite colores a mano y tiene reglas difíciles de seguir.",
              logrado: "Usa variables en `:root`, clases con nombres claros en español y entrega en PR con capturas y enlace.",
              destacado: "CSS modularizado por secciones, comentado donde importa el porqué, con commits limpios y capturas antes/después en el PR."
            }
          }
        ]
      }
    },

    // =========================================================================
    // MÓDULO 4: JAVASCRIPT INTERACTIVO
    // =========================================================================
    {
      id: "modulo-4-javascript",
      numero: 4,
      titulo: "JavaScript",
      lema: "Hacer que la página piense, responda y recuerde",
      duracionEstimada: "6 a 7 días",
      etiquetaProyecto: "App interactiva con localStorage",
      resumen:
        "Agrega interactividad real a tus páginas: escucha eventos del usuario, manipula el DOM con funciones claras y guarda datos en el navegador.",

      reto: {
        titulo: "De volante impreso a aplicación interactiva",
        escenario:
          "Tu sitio del negocio ya se ve muy bien, pero sigue siendo estático como un folleto impreso. Imagina que un cliente quiere armar un pedido de 2 bolsas de café molido y 3 arepas, ver el total en pesos colombianos al instante y no perder su lista si recarga la página sin querer.",
        preguntaGuia:
          "Antes de escribir JavaScript, describe en 5 o 6 pasos en español normal (como una receta) qué debe ocurrir desde que el usuario hace clic en 'Agregar' hasta que ve el total actualizado en pantalla.",
        pista:
          "Si puedes explicar la lógica en español paso a paso, traducirla a JavaScript se vuelve mucho más sencillo."
      },

      explora: {
        introduccion:
          "JavaScript es el lenguaje que corre dentro del navegador. Te permite leer lo que hace el usuario, tomar decisiones con datos y actualizar la pantalla sin recargar toda la página.",
        conceptos: [
          {
            titulo: "Datos con `const`, `let`, arreglos y objetos",
            explicacion:
              "Usa `const` por defecto y `let` solo cuando el valor cambie. Agrupa listas con arreglos (`[]`) y representa cada producto o partido con un objeto (`{ nombre, precio }`)."
          },
          {
            titulo: "Funciones cortas con una sola tarea",
            explicacion:
              "Divide tu lógica en funciones pequeñas con nombres claros en español: `calcularTotal()`, `dibujarPedido()`, `guardarPedido()`. Así encuentras errores en segundos."
          },
          {
            titulo: "DOM y eventos (`addEventListener`)",
            explicacion:
              "El DOM es la representación de tu HTML que JavaScript puede leer y cambiar. Con `addEventListener('click', ...)` o `'submit'` reaccionas a las acciones del usuario."
          },
          {
            titulo: "Guardar estado con `localStorage` y `try/catch`",
            explicacion:
              "`localStorage` guarda texto en el navegador para que el usuario no pierda su progreso al recargar. Envuelve siempre su uso en `try/catch` por si el navegador bloquea el almacenamiento."
          }
        ],
        codigoEjemplo: {
          titulo: "Guardar y leer datos de forma segura",
          codigo: `const CLAVE_PEDIDO = "pedido_cafe_pereira";

function guardarPedido(listaProductos) {
  // try/catch evita que la app se rompa si localStorage está bloqueado
  try {
    const texto = JSON.stringify(listaProductos);
    localStorage.setItem(CLAVE_PEDIDO, texto);
  } catch (error) {
    console.warn("No se pudo guardar el pedido:", error);
  }
}

function calcularTotal(listaProductos) {
  let total = 0;
  for (const item of listaProductos) {
    total += item.precio * item.cantidad;
  }
  return total;
}`
        },
        recursos: [
          {
            titulo: "Fundamentos de JavaScript moderno: variables, funciones, arreglos y objetos",
            tipo: "Lectura",
            descripcion: "Base práctica del lenguaje con ejemplos cortos para principiantes.",
            url: "PENDIENTE"
          },
          {
            titulo: "Manipulación del DOM y eventos en JavaScript vanilla",
            tipo: "Video",
            descripcion: "Cómo conectar botones, formularios y listas con el código JavaScript.",
            url: "PENDIENTE"
          },
          {
            titulo: "Cómo usar las DevTools (Consola y Depurador) para encontrar errores",
            tipo: "Guía",
            descripcion: "Aprende a leer mensajes de error reales en lugar de adivinar.",
            url: "PENDIENTE"
          }
        ]
      },

      practica: {
        introduccion:
          "Antes del proyecto principal, construye estos dos mini-ejercicios para afianzar eventos y DOM.",
        ejercicios: [
          {
            id: "m4-p1",
            titulo: "Marcador en vivo del Deportivo Pereira",
            detalle:
              "Crea una mini página con botones `+1 Gol Local`, `+1 Gol Visitante` y `Reiniciar`. Muestra el marcador actualizado en pantalla y avisa quién va ganando."
          },
          {
            id: "m4-p2",
            titulo: "Que el marcador no se borre al recargar",
            detalle:
              "Guarda el marcador del ejercicio anterior en `localStorage` dentro de `try/catch` y recárgalo automáticamente al abrir la página."
          },
          {
            id: "m4-p3",
            titulo: "Formatea precios en pesos colombianos",
            detalle:
              "Escribe una función `formatearPesos(valor)` que convierta `18500` en `$18.500` para mostrar precios claros en tus interfaces."
          }
        ]
      },

      construye: {
        titulo: "Proyecto 4: App interactiva con estado persistente",
        descripcion:
          "Elige una de estas dos opciones y constrúyela en HTML, CSS y JavaScript vanilla (sin frameworks), publicada en GitHub Pages y entregada como Pull Request:\n• Opción A: Calculadora de pedidos / carrito sencillo para el negocio de tu barrio.\n• Opción B: Simulador de tabla de posiciones de un cuadrangular de fútbol colombiano (ingresar marcadores y calcular puntos y diferencia de gol).",
        requisitos: [
          {
            id: "m4-c1",
            texto: "Permite agregar, modificar o quitar datos desde la interfaz sin recargar la página (manejo real del DOM y eventos)."
          },
          {
            id: "m4-c2",
            texto: "Calcula y actualiza un resumen automático en pantalla (total en pesos colombianos o tabla de puntos ordenada)."
          },
          {
            id: "m4-c3",
            texto: "Guarda el estado en `localStorage` siempre dentro de `try/catch` e incluye un botón para reiniciar o vaciar."
          },
          {
            id: "m4-c4",
            texto: "Valida entradas del usuario (por ejemplo, evitar cantidades negativas o campos vacíos) con mensajes claros y accesibles."
          },
          {
            id: "m4-c5",
            texto: "Código limpio en funciones cortas, publicado en GitHub Pages y entregado como Pull Request a tu mentor."
          }
        ],
        entregable: "Pull Request con el código JS limpio + enlace funcionando en GitHub Pages."
      },

      reflexiona: {
        preguntas: [
          {
            id: "m4-r1",
            texto: "¿Cuál fue el error (bug) que más te costó encontrar y qué pista de la consola te ayudó a resolverlo?"
          },
          {
            id: "m4-r2",
            texto: "Si abres tu archivo JavaScript dentro de un mes, ¿qué función te parece más clara y cuál podrías simplificar todavía más?"
          }
        ]
      },

      evalua: {
        introduccion:
          "Prueba tu aplicación haciendo casos raros (recargar, dejar campos vacíos, reiniciar) y ubica tu nivel según las evidencias.",
        criterios: [
          {
            id: "m4-e1",
            nombre: "Interactividad y manejo del DOM",
            evidencia: "Aplicación funcionando en GitHub Pages sin errores en consola.",
            niveles: {
              inicial: "Los botones no responden como se espera o la consola muestra errores al interactuar.",
              en_desarrollo: "La acción principal funciona, pero falla en casos límite (campos vacíos, eliminar elementos o recalcular).",
              logrado: "Todas las interacciones funcionan de forma fluida, valida datos básicos y no genera errores en consola.",
              destacado: "Además de funcionar sin fallos, da retroalimentación accesible (mensajes claros, estados vacíos bien pensados y soporte de teclado)."
            }
          },
          {
            id: "m4-e2",
            nombre: "Persistencia y manejo seguro de errores",
            evidencia: "Uso de `localStorage` dentro de `try/catch` en el código del PR.",
            niveles: {
              inicial: "Al recargar la página se pierden todos los datos.",
              en_desarrollo: "Guarda en `localStorage`, pero sin `try/catch` o falla cuando todavía no hay datos guardados.",
              logrado: "Guarda, restaura y reinicia el estado correctamente dentro de `try/catch`.",
              destacado: "Maneja datos ausentes o corruptos con valores por defecto seguros y funciones dedicadas de almacenamiento."
            }
          },
          {
            id: "m4-e3",
            nombre: "Legibilidad del código y entrega",
            evidencia: "Archivos `.js`, historial de commits y Pull Request.",
            niveles: {
              inicial: "Todo el código está en un bloque enorme con nombres genéricos (`x`, `dato1`, `func`).",
              en_desarrollo: "Hay funciones separadas, pero algunas son muy largas o mezclan cálculos con cambios visuales.",
              logrado: "Funciones cortas con nombres claros en español, comentarios que explican el porqué y PR completo.",
              destacado: "Código modular, fácil de leer como ejemplo para otro estudiante, con commits limpios y pruebas manuales descritas en el PR."
            }
          }
        ]
      }
    },

    // =========================================================================
    // MÓDULO 5: IA COMO COPILOTO
    // =========================================================================
    {
      id: "modulo-5-ia-copiloto",
      numero: 5,
      titulo: "IA como Copiloto",
      lema: "Pensar mejor con IA, nunca copiar a ciegas",
      duracionEstimada: "3 a 4 días",
      etiquetaProyecto: "Nueva función + bitácora crítica de IA",
      resumen:
        "Aprende a usar herramientas de inteligencia artificial como apoyo técnico real: pedir explicaciones, depurar, detectar fallos de accesibilidad y revisar cada línea antes de hacer commit.",

      reto: {
        titulo: "La trampa del copiar y pegar",
        escenario:
          "Imagina que le pides a una IA: 'hazme un buscador para mi tienda' y te responde con 90 líneas de código que ni leíste. Lo pegas, parece funcionar y abres el Pull Request. Tu mentor mira el código y te pregunta: '¿Por qué usaste `innerHTML` sin escapar texto aquí y por qué metiste una librería externa si el proyecto es vanilla?'",
        preguntaGuia:
          "Antes de ver estrategias de prompting, escribe 3 señales que delatan cuando alguien pegó código generado por IA sin entenderlo, y qué riesgos trae eso para su aprendizaje.",
        pista:
          "Recuerda: en un equipo real (y en el colegio técnico) el responsable del código que entra al repositorio eres tú, no la IA."
      },

      explora: {
        introduccion:
          "La IA es un copiloto increíble si tú mantienes las manos en el volante. Sirve para desbloquearte, comparar enfoques y revisar tu código, pero también puede inventar funciones que no existen o escribir soluciones innecesariamente complicadas.",
        conceptos: [
          {
            titulo: "Regla de oro del Pull Request",
            explicacion:
              "Si no puedes explicar con tus palabras qué hace una línea de código y por qué está ahí, esa línea todavía no entra en tu commit."
          },
          {
            titulo: "Prompts con contexto real",
            explicacion:
              "Un buen prompt dice qué estás construyendo, qué restricciones tienes (ej. 'solo JS vanilla, sin librerías, accesible'), muestra tu código actual y pide explicación paso a paso en lugar de 'házmelo todo'."
          },
          {
            titulo: "Usos de alto valor para aprender",
            explicacion:
              "Úsala para: 1) explicar un mensaje de error de consola, 2) pedirte pistas sin darte la solución completa, 3) proponerte casos borde para probar tu app, y 4) revisar accesibilidad y legibilidad."
          },
          {
            titulo: "Verificación crítica",
            explicacion:
              "Revisa siempre si la IA introdujo código muerto, perdió atributos de accesibilidad (`label`, `aria`), complicó algo sencillo o inventó métodos que tu proyecto no necesita."
          }
        ],
        codigoEjemplo: {
          titulo: "Comparación: prompt flojo vs. prompt de desarrollador",
          codigo: `// ❌ Prompt flojo (te quita el aprendizaje y suele dar código inflado)
"Hazme un filtro de productos en JavaScript"

// ✅ Prompt de desarrollador (claro, acotado y enfocado en aprender)
"Estoy haciendo una calculadora de pedidos de una tienda de café en
HTML, CSS y JS vanilla (sin librerías, funcionando en file://).
Aquí está mi función actual dibujarCatalogo().
Quiero agregar un filtro por categoría ('café', 'panadería', 'todos').
Propón 2 formas sencillas de hacerlo, explícame ventajas y desventajas
de cada una, y señala qué cuidados de accesibilidad debo tener."`
        },
        recursos: [
          {
            titulo: "Guía de buenas prácticas para programar con asistentes de IA sin perder criterio",
            tipo: "Lectura",
            descripcion: "Estrategias para depurar, revisar código y pedir explicaciones útiles.",
            url: "PENDIENTE"
          },
          {
            titulo: "Checklist para auditar código sugerido por IA antes de hacer commit",
            tipo: "Guía",
            descripcion: "Seguridad básica, simplicidad, accesibilidad y pruebas manuales.",
            url: "PENDIENTE"
          }
        ]
      },

      practica: {
        introduccion:
          "Entrena tu criterio técnico usando IA sobre código que ya conoces bien: el tuyo del Módulo 4.",
        ejercicios: [
          {
            id: "m5-p1",
            titulo: "Pide una revisión de código a la IA",
            detalle:
              "Muéstrale una función de tu Módulo 4 y pídele que señale 3 posibles mejoras de legibilidad o accesibilidad. Decide con cuáles estás de acuerdo y descarta al menos una sugerencia innecesaria justificando por qué."
          },
          {
            id: "m5-p2",
            titulo: "Genera una lista de pruebas manuales",
            detalle:
              "Pídele a la IA 5 escenarios raros para intentar 'romper' tu app del Módulo 4 (ej. texto muy largo, doble clic rápido, teclado) y pruébalos tú mismo en el navegador."
          },
          {
            id: "m5-p3",
            titulo: "Reescribe con tu estilo",
            detalle:
              "Cuando la IA te sugiera un fragmento útil, no lo pegues tal cual: renombra variables al español de tu proyecto, simplifica lo que sobre y agrega un comentario explicando el porqué."
          }
        ]
      },

      construye: {
        titulo: "Proyecto 5: Mejora guiada + Bitácora crítica de IA",
        descripcion:
          "Toma tu app interactiva del Módulo 4 y, en una rama nueva (`modulo-5-ia`), agrega una mejora útil apoyándote en IA como copiloto (por ejemplo: buscador/filtro en tiempo real, selector de tema alto contraste o resumen exportable del pedido). Además, documenta tu proceso real en un archivo `BITACORA-IA.md`.",
        requisitos: [
          {
            id: "m5-c1",
            texto: "Agrega al menos una funcionalidad nueva y útil a tu proyecto del Módulo 4 manteniendo el código 100% vanilla, legible y accesible."
          },
          {
            id: "m5-c2",
            texto: "Corrige al menos 1 bug o mejora de accesibilidad encontrada al probar los casos borde."
          },
          {
            id: "m5-c3",
            texto: "Crea `BITACORA-IA.md` documentando: qué prompts usaste, qué sugerencia aceptaste y adaptaste, y al menos una sugerencia de la IA que corregiste o rechazaste explicando por qué."
          },
          {
            id: "m5-c4",
            texto: "En la descripción del Pull Request, explica con tus propias palabras cómo funciona el código nuevo (sin copiar la explicación de la IA)."
          }
        ],
        entregable: "Pull Request con la nueva funcionalidad, despliegue actualizado en GitHub Pages y `BITACORA-IA.md`."
      },

      reflexiona: {
        preguntas: [
          {
            id: "m5-r1",
            texto: "¿En qué tarea concreta la IA te ayudó a avanzar más rápido sin dejar de entender el código?"
          },
          {
            id: "m5-r2",
            texto: "¿Detectaste algún error, exceso de complejidad o detalle de accesibilidad que la IA pasó por alto?"
          }
        ]
      },

      evalua: {
        introduccion:
          "Aquí no se evalúa qué tan larga fue la respuesta de la IA, sino tu criterio como desarrollador al integrarla.",
        criterios: [
          {
            id: "m5-e1",
            nombre: "Criterio técnico frente a la IA",
            evidencia: "Archivo `BITACORA-IA.md` y explicación en el Pull Request.",
            niveles: {
              inicial: "No hay bitácora o el código refleja copia directa sin adaptación ni explicación.",
              en_desarrollo: "Documenta qué preguntó a la IA, pero aceptó las respuestas sin cuestionar ni probar casos límite.",
              logrado: "Muestra prompts con contexto, qué adaptó a su proyecto y qué corrigió o descartó con argumentos claros.",
              destacado: "Demuestra criterio sólido: usa la IA para explorar alternativas y pruebas, rechaza soluciones infladas y defiende cada decisión técnica en el PR."
            }
          },
          {
            id: "m5-e2",
            nombre: "Calidad e integración de la mejora",
            evidencia: "Diff del Pull Request y app actualizada en GitHub Pages.",
            niveles: {
              inicial: "La nueva función rompe partes anteriores o introduce código muerto y estilos inconsistentes.",
              en_desarrollo: "La función nueva sirve en el caso feliz, pero tiene detalles de accesibilidad o código poco coherente con el resto.",
              logrado: "La mejora funciona sin romper lo anterior, mantiene el estilo en español y respeta la accesibilidad.",
              destacado: "La integración es limpia, minimalista, probada en casos borde y eleva notablemente la utilidad de la app."
            }
          },
          {
            id: "m5-e3",
            nombre: "Dominio y capacidad de explicación",
            evidencia: "Descripción del PR y respuestas a preguntas del mentor.",
            niveles: {
              inicial: "No logra explicar qué hacen las funciones agregadas.",
              en_desarrollo: "Explica la idea general, pero tiene vacíos al describir líneas clave.",
              logrado: "Explica claramente cómo fluyen los datos y eventos en su nueva funcionalidad.",
              destacado: "Explica tanto el cómo como el porqué de las decisiones y propone mejoras futuras razonables."
            }
          }
        ]
      }
    },

    // =========================================================================
    // MÓDULO 6: INTRODUCCIÓN A REACT
    // =========================================================================
    {
      id: "modulo-6-react",
      numero: 6,
      titulo: "Introducción a React",
      lema: "Pensar en componentes y estado para proyectos más grandes",
      duracionEstimada: "6 a 7 días",
      etiquetaProyecto: "Mini app en React con componentes",
      resumen:
        "Da el salto desde JavaScript vanilla hacia React entendiendo el porqué: divide interfaces en componentes reutilizables, pasa datos con props y maneja estado con useState.",

      reto: {
        titulo: "¿Cuándo empieza a doler actualizar el DOM a mano?",
        escenario:
          "Vuelve a mirar tu app del Módulo 4 y 5. Ahora imagina que esa misma app crece y tiene 20 productos, un buscador, un filtro por categoría, un contador en la cabecera, un carrito lateral y etiquetas de 'agotado' que deben actualizarse al mismo tiempo cada vez que cambia un solo número.",
        preguntaGuia:
          "Antes de ver sintaxis de React, toma una hoja o tus notas y divide la pantalla de esa app en 'piezas repetibles' (bloques que tienen la misma estructura y solo cambian sus datos). ¿Cuáles piezas ves y qué dato cambiaría cada una?",
        pista:
          "Acabas de practicar la habilidad más importante de React: pensar en componentes antes de escribir código."
      },

      explora: {
        introduccion:
          "React no reemplaza a HTML, CSS ni JavaScript: se apoya en todo lo que ya aprendiste. Su idea central es simple: tú describes cómo debe verse la interfaz según el estado actual, y React se encarga de actualizar el DOM por ti.",
        conceptos: [
          {
            titulo: "Componentes y JSX",
            explicacion:
              "Un componente es una función de JavaScript que devuelve una pieza de interfaz usando JSX (una sintaxis parecida a HTML dentro de JS). Por convención, los nombres de componentes empiezan en Mayúscula."
          },
          {
            titulo: "Props (datos de entrada)",
            explicacion:
              "Las `props` son como los parámetros de una función: permiten reutilizar la misma `TarjetaProducto` con distintos nombres, precios o fotos."
          },
          {
            titulo: "Estado con `useState`",
            explicacion:
              "Cuando un dato cambia por interacción del usuario (un contador, un filtro, una lista de tareas), lo guardas en estado con `useState`. Al actualizarlo, React vuelve a dibujar solo lo necesario."
          },
          {
            titulo: "Listas con `key` y cuándo NO usar React",
            explicacion:
              "Al renderizar arreglos con `.map()`, cada elemento necesita una `key` estable (como un `id`). Y recuerda: para una página informativa sencilla, HTML/CSS/JS vanilla suele ser más rápido y liviano que React."
          }
        ],
        codigoEjemplo: {
          titulo: "Un componente reutilizable con props y estado",
          codigo: `function TarjetaCafe({ nombre, precio, alAgregar }) {
  return (
    <article className="tarjeta-cafe">
      <h3>{nombre}</h3>
      <p>Precio: \${precio.toLocaleString("es-CO")}</p>
      <button type="button" onClick={() => alAgregar(nombre)}>
        Agregar al pedido
      </button>
    </article>
  );
}

function CatalogoCafetero({ productos }) {
  const [seleccionados, setSeleccionados] = React.useState([]);

  function agregarProducto(nombre) {
    setSeleccionados([...seleccionados, nombre]);
  }

  return (
    <section>
      <h2>Productos elegidos: {seleccionados.length}</h2>
      {productos.map((item) => (
        <TarjetaCafe
          key={item.id}
          nombre={item.nombre}
          precio={item.precio}
          alAgregar={agregarProducto}
        />
      ))}
    </section>
  );
}`
        },
        recursos: [
          {
            titulo: "Documentación oficial: Pensando en React (componentes, props y estado)",
            tipo: "Lectura",
            descripcion: "El mapa mental oficial para pasar de un diseño a componentes en React.",
            url: "PENDIENTE"
          },
          {
            titulo: "Introducción práctica a `useState` y manejo de eventos en React",
            tipo: "Video",
            descripcion: "Cómo actualizar listas y contadores sin mutar el estado directamente.",
            url: "PENDIENTE"
          },
          {
            titulo: "Cómo iniciar y publicar un proyecto sencillo de React en GitHub",
            tipo: "Guía",
            descripcion: "Pasos confirmados por tu mentor para el entorno local de React.",
            url: "PENDIENTE"
          }
        ]
      },

      practica: {
        introduccion:
          "Antes de construir tu mini app, practica el cambio de mentalidad de DOM manual a componentes y estado.",
        ejercicios: [
          {
            id: "m6-p1",
            titulo: "Mapa de componentes en papel",
            detalle:
              "Dibuja la interfaz de tu proyecto final (catálogo cafetero o agenda de partidos de la liga colombiana) y encierra en cajas qué será cada componente, qué `props` recibe y dónde vive el estado."
          },
          {
            id: "m6-p2",
            titulo: "Tu primer componente con `props`",
            detalle:
              "Crea un componente `TarjetaItem` y úsalo 3 veces con datos distintos desde un arreglo usando `.map()` y una `key` única."
          },
          {
            id: "m6-p3",
            titulo: "Agrega estado interactivo con `useState`",
            detalle:
              "Conecta un botón de favorito o filtro que actualice un estado con `useState` y cambie lo que se muestra en pantalla sin usar `document.querySelector`."
          }
        ]
      },

      construye: {
        titulo: "Proyecto 6: Mini aplicación en React por componentes",
        descripcion:
          "Construye una mini aplicación enfocada en React —por ejemplo, una versión por componentes de tu catálogo de negocio de barrio en Pereira o un tablero de seguimiento de equipos y partidos del fútbol colombiano— y entrégala como tu Pull Request final de vacaciones.",
        requisitos: [
          {
            id: "m6-c1",
            texto: "Divide la interfaz en al menos 3 componentes reutilizables con responsabilidades claras (por ejemplo: `Encabezado`, `Filtro`, `Tarjeta`)."
          },
          {
            id: "m6-c2",
            texto: "Pasa datos entre componentes mediante `props` y renderiza al menos una lista usando `.map()` con `key` única (evitando usar el índice si hay un `id`)."
          },
          {
            id: "m6-c3",
            texto: "Usa `useState` para manejar al menos dos interacciones reales (por ejemplo: filtrar/buscar y marcar favoritos o sumar a un pedido)."
          },
          {
            id: "m6-c4",
            texto: "Mantén HTML semántico, accesibilidad (botones reales, `label`, foco visible) y diseño responsive."
          },
          {
            id: "m6-c5",
            texto: "Incluye un `README.md` claro (cómo correrlo o enlace desplegado) y abre tu Pull Request final a tu mentor."
          }
        ],
        entregable: "Pull Request final con la app en React, `README.md` claro y enlace desplegado o capturas/demo verificable."
      },

      reflexiona: {
        preguntas: [
          {
            id: "m6-r1",
            texto: "Comparando el Módulo 4 (JS vanilla) con el Módulo 6 (React), ¿qué te pareció más fácil en React y qué te pareció más sencillo en JS vanilla?"
          },
          {
            id: "m6-r2",
            texto: "Mirando todo lo que construiste en estas vacaciones, ¿de cuál proyecto te sientes más orgulloso y qué quieres profundizar al entrar a 10.º?"
          }
        ]
      },

      evalua: {
        introduccion:
          "Revisa tu proyecto final en React y evalúa tu cierre de vacaciones con evidencias concretas.",
        criterios: [
          {
            id: "m6-e1",
            nombre: "Descomposición en componentes y props",
            evidencia: "Archivos de componentes revisados en el Pull Request.",
            niveles: {
              inicial: "Toda la aplicación está metida en un solo componente gigante sin reutilización.",
              en_desarrollo: "Crea componentes separados, pero algunos reciben demasiadas responsabilidades o no reutilizan datos vía `props`.",
              logrado: "Usa al menos 3 componentes bien separados, con `props` claras y listas renderizadas con `.map()` y `key` estable.",
              destacado: "La arquitectura de componentes es limpia, fácil de leer y cada componente tiene un propósito único y reutilizable."
            }
          },
          {
            id: "m6-e2",
            nombre: "Manejo de estado con `useState`",
            evidencia: "Interacciones funcionando en la app y código sin mutación directa.",
            niveles: {
              inicial: "Intenta modificar el DOM manualmente con `querySelector` o muta el estado directamente sin que actualice bien.",
              en_desarrollo: "Usa `useState` para una interacción, pero duplica estado innecesario o presenta fallos al actualizar listas.",
              logrado: "Maneja correctamente el estado con `useState` sin mutarlo directamente y la interfaz responde con precisión.",
              destacado: "Separa bien estado mínimo vs. valores derivados (como totales o filtros) y cubre estados vacíos con claridad."
            }
          },
          {
            id: "m6-e3",
            nombre: "Accesibilidad, documentación y PR final",
            evidencia: "Interfaz ejecutable, `README.md` y Pull Request en GitHub.",
            niveles: {
              inicial: "El proyecto no indica cómo abrirse o se entregó sin Pull Request.",
              en_desarrollo: "El proyecto funciona, pero descuida semántica/responsive o el README es incompleto.",
              logrado: "Mantiene semántica, diseño responsive, README con instrucciones/enlace y Pull Request completo para el mentor.",
              destacado: "Cierre de portafolio sobresaliente: despliegue o demo impecable, reflexión madura en el PR y código listo para mostrar en 10.º."
            }
          }
        ]
      }
    }
  ]
};
