/*
 * =====================================================================
 *  RUTA FRONTEND · De Git a React
 *  Contenido completo de la guía (data/ruta.js)
 * =====================================================================
 *
 *  Este archivo es SOLO CONTENIDO. La interfaz lo lee desde window.RUTA.
 *  Para editar la guía no hace falta tocar el código: cambia aquí los
 *  textos, enlaces o ejercicios y recarga la página.
 *
 *  ¿Por qué `window.RUTA = {...}` y no un .json?
 *  Porque así la guía funciona también abriendo index.html con doble
 *  clic (file://), sin servidor. Un fetch() a un .json no funcionaría ahí.
 *
 *  Convenciones:
 *  - Los recursos con `verificado: true` se comprobaron en diciembre de 2026.
 *  - `tipo` de recurso: "video" | "curso" | "documentacion" | "lectura" | "juego"
 *  - `nivel` de ejercicio: 1 (básico), 2 (intermedio), 3 (reto)
 *  - Las guías de revisión y las soluciones de referencia viven en Supabase
 *    (tabla `contenido_mentor`, protegida por RLS solo para el rol mentor).
 *  - Los enlaces de YouTube apuntan a la página del curso o al canal,
 *    no a un video suelto, porque los IDs de los videos a veces cambian.
 * =====================================================================
 */

window.RUTA = {
  "meta": {
    "titulo": "Ruta Frontend",
    "subtitulo": "De Git a React en 8 semanas",
    "semanas": 8,
    "horasPorDia": "2 a 3 horas, de lunes a viernes",
    "sistemaOperativo": "Windows (las instrucciones de instalación asumen Windows)",
    "idioma": "Todo en español. Los recursos en inglés aparecen marcados como opcionales.",
    "mentor": "Esteban",
    "actualizado": "2026-12-20",
    "nota": "Si te quedan menos semanas de vacaciones, junta m3 en una sola semana y deja m7 (React) como reto opcional."
  },
  "reglas": [
    "Primero intento, después miro: cada módulo empieza con un reto. Equivocarte es parte del proceso.",
    "Regla de los 20 minutos: si te atascas, intenta 20 minutos por tu cuenta (documentación, Google, probar cosas) antes de pedir ayuda a una persona o a la IA.",
    "Todo vive en GitHub: cada ejercicio y proyecto se sube a un repositorio. Si no está en GitHub, no existe.",
    "Commits pequeños y con mensaje claro: mejor 10 commits que expliquen lo que hiciste que 1 commit llamado 'cambios'.",
    "Entregas por Pull Request: cada proyecto se entrega como PR para que el mentor lo revise línea por línea.",
    "Bitácora semanal: cada viernes escribes qué aprendiste, qué te costó y qué le preguntaste a la IA.",
    "Descansa: 50 minutos de trabajo, 10 de pausa. Aprender cansado rinde la mitad."
  ],
  "competencias": [
    {
      "id": "c1",
      "nombre": "Control de versiones y colaboración",
      "descripcion": "Usa Git y GitHub para guardar el historial de su trabajo, trabajar con ramas y colaborar mediante Pull Requests.",
      "niveles": {
        "inicial": "Sube archivos a GitHub desde la web o con ayuda. Los commits son grandes y con mensajes poco claros.",
        "enDesarrollo": "Usa add, commit y push desde la terminal. Crea ramas cuando se le indica.",
        "logrado": "Trabaja en ramas, abre PR con buena descripción, responde a los comentarios de la revisión y hace merge.",
        "destacado": "Resuelve conflictos por su cuenta, mantiene un historial limpio y revisa el código de otras personas con criterio."
      }
    },
    {
      "id": "c2",
      "nombre": "Estructura y semántica web",
      "descripcion": "Construye páginas con HTML semántico y accesible.",
      "niveles": {
        "inicial": "Usa sobre todo div y br. La estructura funciona, pero no comunica el significado del contenido.",
        "enDesarrollo": "Usa header, main, footer y encabezados, aunque a veces salta niveles o le faltan atributos alt.",
        "logrado": "Estructura semántica correcta, jerarquía de encabezados lógica, formularios con label e imágenes con alt descriptivo.",
        "destacado": "Piensa en lectores de pantalla y en la navegación con teclado, y valida su HTML sin errores."
      }
    },
    {
      "id": "c3",
      "nombre": "Diseño visual y responsive",
      "descripcion": "Da estilo a las páginas con CSS moderno y las adapta a cualquier pantalla.",
      "niveles": {
        "inicial": "Aplica colores y tamaños, pero el diseño se rompe en el celular.",
        "enDesarrollo": "Usa Flexbox para alinear y alguna media query, aunque con valores fijos que dan problemas.",
        "logrado": "Diseño mobile-first con Flexbox y Grid, variables CSS y unidades relativas. Se ve bien a 360, 768 y 1280 px.",
        "destacado": "Diseño coherente y con intención (paleta, tipografía, espaciado), con contraste accesible y CSS ordenado y reutilizable."
      }
    },
    {
      "id": "c4",
      "nombre": "Lógica y programación",
      "descripcion": "Resuelve problemas con JavaScript: variables, condicionales, bucles, funciones, arrays y objetos.",
      "niveles": {
        "inicial": "Copia y adapta ejemplos, pero le cuesta explicar qué hace cada línea.",
        "enDesarrollo": "Resuelve ejercicios guiados y escribe funciones simples. Le cuesta dividir un problema grande.",
        "logrado": "Divide los problemas en funciones pequeñas con buenos nombres, usa métodos de arrays y explica su código.",
        "destacado": "Considera casos límite, refactoriza para que el código sea legible y busca más de una solución."
      }
    },
    {
      "id": "c5",
      "nombre": "Interactividad y datos en el navegador",
      "descripcion": "Manipula el DOM, responde a eventos, guarda datos y consume APIs.",
      "niveles": {
        "inicial": "Cambia textos del DOM siguiendo un ejemplo.",
        "enDesarrollo": "Crea elementos y maneja eventos de click. Guarda datos en localStorage con ayuda.",
        "logrado": "Construye una app que reacciona al usuario, persiste datos y consume una API con fetch, manejando la carga y los errores.",
        "destacado": "Separa la lógica de la presentación, maneja todos los estados (cargando, vacío, error) y cuida la experiencia de usuario."
      }
    },
    {
      "id": "c6",
      "nombre": "Uso crítico y responsable de la IA",
      "descripcion": "Usa la IA para aprender y producir mejor, verificando lo que responde y siendo honesto sobre su uso.",
      "niveles": {
        "inicial": "Copia respuestas de la IA sin entenderlas ni comprobarlas.",
        "enDesarrollo": "Pide explicaciones a la IA y a veces comprueba lo que dice. Sus prompts son vagos.",
        "logrado": "Escribe prompts con contexto y restricciones, verifica las respuestas (prueba el código, contrasta con MDN) y documenta su uso.",
        "destacado": "Detecta errores y alucinaciones de la IA, sabe cuándo NO usarla y explica con criterio qué aportó y qué no."
      }
    },
    {
      "id": "c7",
      "nombre": "Autonomía y aprendizaje autodirigido",
      "descripcion": "Gestiona su tiempo, busca información por su cuenta y reflexiona sobre su aprendizaje.",
      "niveles": {
        "inicial": "Necesita que le recuerden las tareas. La bitácora está vacía o es muy superficial.",
        "enDesarrollo": "Cumple el ritmo la mayoría de semanas y busca en Google antes de preguntar.",
        "logrado": "Lleva la bitácora al día, aplica la regla de los 20 minutos y sabe explicar qué le cuesta y por qué.",
        "destacado": "Se pone retos extra, encuentra recursos por su cuenta y ajusta su forma de estudiar según lo que le funciona."
      }
    },
    {
      "id": "c8",
      "nombre": "Comunicación técnica",
      "descripcion": "Explica su trabajo por escrito y de forma oral: README, descripción de PR y demo.",
      "niveles": {
        "inicial": "Sin README, o con uno que solo tiene el título. Los PR no tienen descripción.",
        "enDesarrollo": "README básico y PR con una descripción corta.",
        "logrado": "README con descripción, enlace a la demo, tecnologías y aprendizajes. PR que explican qué se hizo y cómo probarlo.",
        "destacado": "Documentación clara para alguien que no conoce el proyecto, con capturas. Presenta su demo con seguridad."
      }
    }
  ],
  "modulos": [
    {
      "id": "m0",
      "semana": "0",
      "titulo": "Tu cuenta de GitHub",
      "emoji": "🪪",
      "objetivo": "Entender qué son Git y GitHub, para qué los usan los programadores, y crear tu cuenta de GitHub de forma segura. Solo necesitas un navegador.",
      "duracionHoras": 4,
      "competencias": [
        "c1",
        "c7",
        "c8"
      ],
      "reto": {
        "titulo": "Espía a los programadores",
        "enunciado": "Antes de aprender nada, vas a curiosear. Sin crear cuenta, entra a github.com/midudev y a github.com/mouredev: son las páginas de dos programadores que vas a ver en los videos de esta ruta. Mira con calma y anota en tu cuaderno: 1) tres cosas que entiendes, 2) tres palabras que no conoces (por ejemplo «repositories» o «commits») y 3) ¿qué crees que significa el cuadro lleno de cuadritos verdes? Guarda tu lista: al terminar este módulo la vas a volver a mirar y vas a poder explicar casi todo.",
        "pista": "GitHub está en inglés. Si no entiendes algo, haz clic derecho en la página y elige «Traducir al español»."
      },
      "explora": [
        {
          "tipo": "documentacion",
          "titulo": "Escribir en Markdown: sintaxis básica",
          "autor": "GitHub Docs",
          "url": "https://docs.github.com/es/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax",
          "duracion": "20 min de lectura",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Introduction to GitHub (curso interactivo dentro de GitHub)",
          "autor": "GitHub Skills",
          "url": "https://github.com/skills/introduction-to-github",
          "duracion": "Menos de 1 h",
          "idioma": "inglés",
          "opcional": true,
          "verificado": true
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m0-p1",
          "titulo": "Crea tu cuenta de GitHub",
          "nivel": 1,
          "enunciado": "Sigue la clase «Crea tu cuenta de GitHub paso a paso». Elige un nombre de usuario que no te dé pena mostrar dentro de unos años y activa la verificación en dos pasos.",
          "pista": "Hazlo con un adulto de tu casa al lado. Si te bloqueas en algún paso, toma una captura de pantalla y mándasela a tu mentor."
        },
        {
          "id": "m0-p2",
          "titulo": "Arregla tu perfil",
          "nivel": 1,
          "enunciado": "En tu perfil de GitHub: pon una foto o un avatar, escribe una bio corta (una frase sobre lo que te gusta) y sigue a tu mentor y a midudev y mouredev. Después, entra a github.com/mouredev/hello-git y dale una estrella ⭐.",
          "pista": "Para editar tu perfil: haz clic en tu foto (arriba a la derecha) → «Your profile» → «Edit profile». Nada de edad, colegio, dirección ni teléfono."
        },
        {
          "id": "m0-p3",
          "titulo": "Markdown sin instalar nada",
          "nivel": 2,
          "enunciado": "En GitHub, crea un repositorio público llamado «prueba-markdown» marcando la casilla «Add a README file». Edita el README con el lápiz ✏️ y escribe: un título, un subtítulo, una lista de 3 cosas que te gustan, una palabra en negrita y un enlace. Usa la pestaña «Preview» para ver cómo queda antes de guardar.",
          "pista": "# Título, ## Subtítulo, - elemento de lista, **negrita**, [texto](https://enlace.com). Para guardar: botón verde «Commit changes» (¡acabas de hacer tu primer commit!)."
        },
        {
          "id": "m0-p4",
          "titulo": "Curso interactivo de GitHub (opcional)",
          "nivel": 3,
          "enunciado": "Si te sobra tiempo, haz el curso «Introduction to GitHub» de GitHub Skills. Está en inglés: usa el traductor del navegador. Al final habrás hecho tu primera rama y tu primer Pull Request.",
          "pista": "El curso lo guía un bot que te deja instrucciones en tu propio repositorio. Después de cada paso espera unos segundos y recarga la página."
        }
      ],
      "construye": {
        "titulo": "Tu perfil de programador",
        "descripcion": "Vas a crear un repositorio especial de GitHub: si se llama EXACTAMENTE igual que tu nombre de usuario, su README aparece en la portada de tu perfil. Todo se hace desde la página de GitHub, sin instalar nada.",
        "requisitos": [
          "Repositorio público con el mismo nombre que tu usuario (GitHub te muestra un mensaje especial cuando lo escribes bien) y con la casilla «Add a README file» marcada.",
          "Un título con tu nombre o tu apodo de programador.",
          "Sección «Sobre mí» con 2 o 3 frases: qué te gusta y por qué quieres aprender a programar. Sin edad, colegio, dirección ni teléfono.",
          "Sección «Estoy aprendiendo» con una lista: Git, GitHub, HTML, CSS, JavaScript y React.",
          "Sección «Mi ruta» con un enlace a esta plataforma.",
          "Usa al menos: un título, una lista, una negrita y un enlace en Markdown."
        ],
        "extras": [
          "Añade emojis o un GIF que te represente.",
          "Añade una sección «Datos curiosos» sobre tus hobbies o sobre Pereira."
        ],
        "nombreRepo": "TU-USUARIO (exactamente igual que tu nombre de usuario)",
        "comoEntregar": "Esta semana no hay Pull Request todavía. Entra a esta plataforma con «Entrar con GitHub» y mándale a tu mentor el enlace a tu perfil (github.com/TU-USUARIO). Así él aprueba tu cuenta y revisa tu perfil al mismo tiempo."
      },
      "reflexiona": [
        "Explícale a un amigo, con tus palabras, la diferencia entre Git y GitHub (puedes usar una comparación con algo de la vida diaria).",
        "Vuelve a tu lista del reto: ¿qué palabras ya entiendes ahora? ¿Cuáles todavía no?",
        "¿Qué fue lo más difícil de crear tu cuenta? ¿Cómo lo resolviste?",
        "¿Qué te gustaría poder construir al terminar la ruta?"
      ],
      "rubrica": [
        {
          "criterio": "Comprensión de Git y GitHub",
          "competencia": "c8",
          "niveles": {
            "inicial": "Confunde Git con GitHub.",
            "enDesarrollo": "Sabe que son distintos, pero no explica para qué sirve cada uno.",
            "logrado": "Explica con sus palabras qué hace Git, qué hace GitHub y para qué los usan los programadores.",
            "destacado": "Lo explica con una comparación propia y conoce las palabras repositorio, commit y Pull Request."
          }
        },
        {
          "criterio": "Cuenta y perfil seguros",
          "competencia": "c1",
          "niveles": {
            "inicial": "Cuenta creada, sin verificación en dos pasos o con datos privados en el perfil.",
            "enDesarrollo": "Cuenta con 2FA, pero el perfil está vacío.",
            "logrado": "Cuenta con 2FA, nombre de usuario presentable, foto o avatar y bio, sin datos privados.",
            "destacado": "Además sigue a otros programadores y explica por qué cuida su privacidad."
          }
        },
        {
          "criterio": "README de perfil en Markdown",
          "competencia": "c8",
          "niveles": {
            "inicial": "No creó el README de perfil.",
            "enDesarrollo": "README creado, pero con muy poco contenido o sin formato.",
            "logrado": "README con todas las secciones pedidas y Markdown correcto.",
            "destacado": "README con personalidad, bien organizado y con extras."
          }
        }
      ],
      "usoIA": {
        "permitido": "Pedirle que te explique otra vez, con otras palabras o con un ejemplo, qué es Git, qué es GitHub o qué significa una palabra en inglés que no entiendes.",
        "prohibido": "Pedirle que te escriba el README de tu perfil: tiene que sonar a ti. Y nunca le des tu contraseña ni tus códigos de GitHub."
      }
    },
    {
      "id": "m0e",
      "semana": "0",
      "titulo": "Prepara tu computador",
      "emoji": "🧰",
      "objetivo": "Instalar y configurar las herramientas que usa un desarrollador web (Visual Studio Code, Git, Node.js y Chrome) y perderle el miedo a la terminal.",
      "duracionHoras": 5,
      "competencias": [
        "c7",
        "c1"
      ],
      "reto": {
        "titulo": "¿Qué hay en la caja de herramientas?",
        "enunciado": "Un carpintero necesita martillo, serrucho y metro. ¿Qué herramientas crees que necesita alguien que hace páginas web? Antes de ver nada, escribe en tu cuaderno una lista con los programas que crees que vas a necesitar y para qué sirve cada uno. Al terminar el módulo, compara tu lista con lo que instalaste.",
        "pista": "Piensa en el recorrido: ¿dónde escribes el código?, ¿dónde ves cómo queda?, ¿dónde guardas la historia de tu proyecto?"
      },
      "explora": [
        {
          "tipo": "documentacion",
          "titulo": "Documentación de Visual Studio Code",
          "autor": "Microsoft",
          "url": "https://code.visualstudio.com/docs",
          "duracion": "Consulta",
          "idioma": "inglés",
          "opcional": true,
          "verificado": false
        }
      ],
      "descargas": [
        {
          "nombre": "Visual Studio Code",
          "url": "https://code.visualstudio.com/",
          "para": "El editor donde vas a escribir todo tu código.",
          "nota": "Descarga el instalador para Windows. Durante la instalación marca «Agregar a PATH» y las dos opciones de «Abrir con Code»."
        },
        {
          "nombre": "Git para Windows",
          "url": "https://git-scm.com/downloads",
          "para": "El programa que guarda la historia de tus proyectos. Trae Git Bash, una terminal.",
          "nota": "Deja todo como viene, salvo dos cosas: el editor (elige Visual Studio Code) y el nombre de la rama inicial (elige «main»)."
        },
        {
          "nombre": "Node.js (versión LTS)",
          "url": "https://nodejs.org/",
          "para": "Lo vas a necesitar en la semana 8 para React. Instálalo ya y te olvidas.",
          "nota": "Elige siempre la versión LTS (la estable), no la «Current»."
        },
        {
          "nombre": "Google Chrome",
          "url": "https://www.google.com/chrome/",
          "para": "Sus herramientas de desarrollador (tecla F12) son tu lupa para ver el código de cualquier página.",
          "nota": "Si ya lo tienes, sáltate este paso."
        },
        {
          "nombre": "Extensiones de VS Code",
          "url": "https://marketplace.visualstudio.com/vscode",
          "para": "Se instalan desde el propio VS Code (icono de cuadritos de la barra izquierda).",
          "nota": "Busca e instala: «Spanish Language Pack», «Live Server», «Prettier - Code formatter» y «Error Lens»."
        }
      ],
      "practica": [
        {
          "id": "m0e-p1",
          "titulo": "Comprueba tus instalaciones",
          "nivel": 1,
          "enunciado": "Abre Git Bash y escribe estos tres comandos, uno por uno, pulsando Enter después de cada uno: git --version, node --version y code --version. Toma una captura de pantalla con las tres respuestas.",
          "pista": "Si alguno responde «command not found», cierra Git Bash, ábrelo otra vez y repite. Si sigue fallando, reinstala ese programa."
        },
        {
          "id": "m0e-p2",
          "titulo": "Preséntate ante Git",
          "nivel": 1,
          "enunciado": "Dile a Git quién eres: configura tu nombre y tu correo. Usa EXACTAMENTE el mismo correo de tu cuenta de GitHub. Después comprueba que quedó bien guardado.",
          "pista": "Los comandos empiezan por git config --global user.name y git config --global user.email. Para ver lo que guardaste: git config --list (sal de la lista con la tecla q)."
        },
        {
          "id": "m0e-p3",
          "titulo": "Tu primera página en tu computador",
          "nivel": 2,
          "enunciado": "Crea una carpeta «proyectos» en Documentos y, dentro, otra llamada «hola-pereira». Ábrela en VS Code, crea un archivo index.html que diga «Hola, Pereira 👋» en un título grande y ábrelo con Live Server (clic derecho → «Open with Live Server»). Cambia el texto, guarda con Ctrl+S y mira cómo se actualiza solo en el navegador.",
          "pista": "En VS Code: Archivo → Abrir carpeta. Para el título grande usa <h1>Hola, Pereira 👋</h1>. Si no ves «Open with Live Server», revisa que la extensión esté instalada."
        },
        {
          "id": "m0e-p4",
          "titulo": "Mira el código de cualquier página",
          "nivel": 2,
          "enunciado": "Abre en Chrome la página que quieras, pulsa F12 y haz clic en el icono de la flechita (arriba a la izquierda del panel). Pasa el mouse por la página: ¿qué pasa en el panel? Haz una captura señalando el código del título principal.",
          "pista": "Lo que ves en el panel es el HTML de la página. Puedes cambiar textos ahí y solo cambian en tu pantalla: se arregla al recargar."
        }
      ],
      "construye": {
        "titulo": "Tu entorno de trabajo, listo",
        "descripcion": "Deja tu computador preparado como el de un desarrollador profesional y demuéstralo en una videollamada corta con tu mentor.",
        "requisitos": [
          "Visual Studio Code, Git, Node.js y Chrome instalados (las tres versiones se ven en Git Bash).",
          "Las 4 extensiones de VS Code instaladas.",
          "Git configurado con tu nombre y el mismo correo de GitHub.",
          "Carpeta Documentos/proyectos creada, con tu primera página «hola-pereira» funcionando con Live Server."
        ],
        "extras": [
          "Elige un tema de colores para VS Code que te guste (Archivo → Preferencias → Tema).",
          "Descubre para qué sirve la combinación Ctrl+Shift+P en VS Code."
        ],
        "nombreRepo": "(Esta semana no hay repositorio)",
        "comoEntregar": "Agenda una videollamada de 10 minutos con tu mentor y comparte tu pantalla: le muestras las versiones en Git Bash, tu configuración de Git y tu página con Live Server. Si no se puede hacer la llamada, mándale las capturas de la práctica."
      },
      "reflexiona": [
        "Compara tu lista del reto con lo que instalaste: ¿qué acertaste? ¿Qué no esperabas?",
        "Explica con tus palabras para qué sirve cada programa que instalaste.",
        "¿Qué sentiste la primera vez que escribiste un comando en la terminal?",
        "¿Qué instalación te costó más y cómo lo resolviste?"
      ],
      "rubrica": [
        {
          "criterio": "Entorno instalado",
          "competencia": "c7",
          "niveles": {
            "inicial": "Faltan programas por instalar.",
            "enDesarrollo": "Todo instalado, pero sin las extensiones o con algún programa que no responde en la terminal.",
            "logrado": "Los 4 programas responden con su versión en Git Bash y las extensiones están instaladas.",
            "destacado": "Además explica para qué sirve cada herramienta y resolvió solo algún problema de instalación."
          }
        },
        {
          "criterio": "Configuración de Git",
          "competencia": "c1",
          "niveles": {
            "inicial": "Git sin configurar.",
            "enDesarrollo": "Configurado, pero con un correo distinto al de GitHub.",
            "logrado": "Nombre y correo configurados y el correo coincide con el de GitHub.",
            "destacado": "Además sabe comprobar la configuración y explicar por qué el correo tiene que coincidir."
          }
        },
        {
          "criterio": "Organización y primera página",
          "competencia": "c7",
          "niveles": {
            "inicial": "Archivos sueltos en el escritorio o en Descargas.",
            "enDesarrollo": "Carpeta de proyectos creada, pero la página no abre con Live Server.",
            "logrado": "Carpeta proyectos ordenada y la página funciona con Live Server.",
            "destacado": "Usa atajos de VS Code y explica cómo Live Server actualiza la página sola."
          }
        }
      ],
      "usoIA": {
        "permitido": "Pegarle un mensaje de error de una instalación para que te explique qué significa (copia solo el mensaje: nunca contraseñas ni datos personales).",
        "prohibido": "Ejecutar en la terminal comandos que te dé la IA sin entender qué hacen."
      }
    },
    {
      "id": "m1",
      "semana": "1",
      "titulo": "Git y GitHub",
      "emoji": "🌿",
      "objetivo": "Usar la terminal y Git con soltura: commits, ramas, Pull Requests y publicar una página en GitHub Pages.",
      "duracionHoras": 12,
      "competencias": [
        "c1",
        "c7",
        "c8"
      ],
      "reto": {
        "titulo": "La máquina del tiempo",
        "enunciado": "Escribe un archivo cuento.txt con 3 versiones distintas de un cuento corto (cambia el final cada vez). Después, sin usar Ctrl+Z ni copias del archivo, tienes que poder volver a la versión 1, ver la versión 2 y quedarte con la 3. ¿Cómo lo harías?",
        "pista": "Haz un commit después de cada versión. Luego investiga qué hacen git log y git checkout <id-del-commit>."
      },
      "explora": [
        {
          "tipo": "curso",
          "titulo": "Curso de Git y GitHub desde cero (5 h, 45 lecciones)",
          "autor": "MoureDev (Brais Moure)",
          "url": "https://mouredev.com/git-github",
          "duracion": "Unas 5 h: reparte las lecciones en la semana",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "lectura",
          "titulo": "Repositorio del curso hello-git (índice de lecciones con enlaces a cada video)",
          "autor": "MoureDev",
          "url": "https://github.com/mouredev/hello-git",
          "duracion": "Consulta",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Aprende Git y GitHub: curso desde cero (artículo + curso en video de 5 h)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/news/aprende-git-y-github-curso-desde-cero/",
          "duracion": "Alternativa si prefieres otro profe",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "juego",
          "titulo": "Learn Git Branching: aprende las ramas jugando",
          "autor": "Peter Cottle (proyecto de código abierto)",
          "url": "https://learngitbranching.js.org/",
          "duracion": "Haz los niveles de 'Introducción' (cambia el idioma a español en el menú del juego)",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        },
        {
          "tipo": "documentacion",
          "titulo": "Crear un sitio con GitHub Pages",
          "autor": "GitHub Docs",
          "url": "https://docs.github.com/es/pages/getting-started-with-github-pages/creating-a-github-pages-site",
          "duracion": "15 min",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m1-p1",
          "titulo": "Supervivencia en la terminal",
          "nivel": 1,
          "enunciado": "Sin usar el mouse, desde Git Bash: crea una carpeta 'practicas-git', entra en ella, crea un archivo hola.txt, lista el contenido de la carpeta, vuelve a la carpeta anterior y muestra en qué ruta estás.",
          "pista": "Comandos: mkdir, cd, touch, ls, cd .. y pwd."
        },
        {
          "id": "m1-p2",
          "titulo": "Tus primeros 5 commits",
          "nivel": 1,
          "enunciado": "En la carpeta 'practicas-git', inicia un repositorio y haz 5 commits: en cada uno añade una línea a hola.txt. Los mensajes tienen que describir el cambio. Termina mostrando el historial en una línea por commit.",
          "pista": "git init, git add, git commit -m \"...\" y git log --oneline."
        },
        {
          "id": "m1-p3",
          "titulo": "Resuelve el reto de la máquina del tiempo",
          "nivel": 2,
          "enunciado": "Resuelve el reto del módulo y anota en tu bitácora los comandos que usaste para viajar entre versiones y para volver al presente.",
          "pista": "Para volver al presente después de un checkout a un commit antiguo: git switch main (o git checkout main)."
        },
        {
          "id": "m1-p4",
          "titulo": "Ramas: universo paralelo",
          "nivel": 2,
          "enunciado": "Crea una rama 'final-alternativo', cambia el final del cuento, haz commit, vuelve a main y comprueba que allí el final original sigue intacto. Después, fusiona la rama en main.",
          "pista": "git switch -c final-alternativo crea la rama y te mueve a ella. Para fusionar: desde main, git merge final-alternativo."
        },
        {
          "id": "m1-p5",
          "titulo": "Provoca y resuelve un conflicto",
          "nivel": 3,
          "enunciado": "Crea dos ramas que modifiquen LA MISMA línea de cuento.txt de forma distinta. Fusiona las dos en main y resuelve el conflicto que aparece. Explica en la bitácora qué significan <<<<<<<, ======= y >>>>>>>.",
          "pista": "VS Code te muestra botones para 'Aceptar cambio actual', 'Aceptar cambio entrante' o 'Aceptar ambos'. Después de resolverlo: git add y git commit."
        },
        {
          "id": "m1-p6",
          "titulo": "Learn Git Branching",
          "nivel": 2,
          "enunciado": "Completa los niveles de la sección 'Introducción' del juego Learn Git Branching y haz una captura del mapa de niveles con los que superaste.",
          "pista": "Si no entiendes un nivel, escribe 'hint' en la consola del juego."
        }
      ],
      "construye": {
        "titulo": "Repositorio 'mi-bitacora' y tu primer Pull Request",
        "descripcion": "Crea el repositorio donde vas a llevar tu bitácora toda la ruta y publícalo como página web con GitHub Pages. Tu primera entrega es un Pull Request al mentor.",
        "requisitos": [
          "Repositorio público 'mi-bitacora' creado desde GitHub y clonado en tu computador con git clone.",
          "Un README.md que explique para qué es el repo.",
          "Una carpeta 'semanas' con el archivo semana-00.md (bitácora de la semana 0).",
          "El trabajo de esta semana hecho en una rama 'semana-01', con al menos 3 commits.",
          "Un Pull Request de 'semana-01' hacia 'main' con descripción (usa la plantilla de PR de la guía).",
          "El mentor añadido como colaborador (Settings → Collaborators) para que pueda revisar.",
          "GitHub Pages activado: la bitácora se puede ver en USUARIO.github.io/mi-bitacora."
        ],
        "extras": [
          "Añade la plantilla de PR en .github/pull_request_template.md.",
          "Añade un archivo index.html muy simple que enlace a cada semana."
        ],
        "nombreRepo": "mi-bitacora",
        "comoEntregar": "Abre el PR y pega el enlace al mentor. No hagas merge hasta que te apruebe. Si te pide cambios, haz nuevos commits en la misma rama: el PR se actualiza solo."
      },
      "reflexiona": [
        "Explica con tus palabras qué es un commit y qué es una rama, como si se lo contaras a un amigo que no programa.",
        "¿Qué sentiste cuando apareció el conflicto? ¿Cómo lo resolviste?",
        "¿Qué comando usaste más esta semana y para qué?",
        "¿Para qué crees que sirve que otra persona revise tu código antes de hacer merge?"
      ],
      "rubrica": [
        {
          "criterio": "Uso de Git en la terminal",
          "competencia": "c1",
          "niveles": {
            "inicial": "Sube los archivos desde la web de GitHub.",
            "enDesarrollo": "Usa add, commit y push, pero con commits grandes.",
            "logrado": "Commits pequeños con mensajes descriptivos, desde la terminal.",
            "destacado": "Además usa status, log y diff para revisar antes de cada commit."
          }
        },
        {
          "criterio": "Ramas y Pull Request",
          "competencia": "c1",
          "niveles": {
            "inicial": "Trabaja directamente en main.",
            "enDesarrollo": "Crea la rama y el PR, pero sin descripción.",
            "logrado": "Rama con nombre claro, PR con plantilla completa y responde a los comentarios.",
            "destacado": "Resuelve conflictos por su cuenta y explica cómo lo hizo."
          }
        },
        {
          "criterio": "Publicación",
          "competencia": "c1",
          "niveles": {
            "inicial": "No activó GitHub Pages.",
            "enDesarrollo": "Pages activado, pero la página no carga bien.",
            "logrado": "La bitácora se ve en USUARIO.github.io/mi-bitacora.",
            "destacado": "Además tiene un índice navegable entre semanas."
          }
        },
        {
          "criterio": "Bitácora",
          "competencia": "c7",
          "niveles": {
            "inicial": "Vacía o con una sola línea.",
            "enDesarrollo": "Responde a las preguntas de forma muy breve.",
            "logrado": "Responde a todas las preguntas con ejemplos concretos.",
            "destacado": "Reflexiona sobre cómo aprende y qué va a cambiar la próxima semana."
          }
        }
      ],
      "usoIA": {
        "permitido": "Preguntarle qué significa un mensaje de error de Git y pedirle que te explique un comando ANTES de ejecutarlo.",
        "prohibido": "Ejecutar comandos que te dé la IA sin entender qué hacen (sobre todo los que llevan --force, reset --hard o rm -rf)."
      }
    },
    {
      "id": "m2",
      "semana": "2",
      "titulo": "HTML semántico",
      "emoji": "🧱",
      "objetivo": "Construir páginas web con HTML que comunique el significado del contenido y que pueda usar cualquier persona.",
      "duracionHoras": 12,
      "competencias": [
        "c2",
        "c1",
        "c8"
      ],
      "reto": {
        "titulo": "Detective de páginas",
        "enunciado": "Abre la página web de tu colegio (o cualquier página que uses mucho), presiona F12 y explora la pestaña 'Elements'. Encuentra: el título principal, el menú de navegación, un formulario o botón y una imagen. ¿Qué etiquetas usaron? ¿Crees que están bien elegidas? Dibuja en papel el 'esqueleto' de la página con cajas.",
        "pista": "Haz clic derecho sobre cualquier parte de la página y elige 'Inspeccionar': el navegador te lleva directo a ese trozo de HTML."
      },
      "explora": [
        {
          "tipo": "curso",
          "titulo": "Aprende HTML y CSS: curso desde cero (artículo + curso en video de más de 5 h; esta semana solo la parte de HTML)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/news/aprende-html-y-css-curso-desde-cero/",
          "duracion": "Parte de HTML, unas 2-3 h",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "video",
          "titulo": "Canal de midudev: busca su 'Curso de HTML desde cero'",
          "autor": "midudev (Miguel Ángel Durán)",
          "url": "https://www.youtube.com/@midudev",
          "duracion": "Alternativa con más énfasis en semántica",
          "idioma": "español",
          "opcional": true,
          "verificado": false
        },
        {
          "tipo": "documentacion",
          "titulo": "Aprende HTML: guía de MDN en español",
          "autor": "MDN Web Docs (Mozilla)",
          "url": "https://developer.mozilla.org/es/learn/html",
          "duracion": "Consulta: tu diccionario de HTML",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Currículo interactivo de freeCodeCamp (diseño web responsivo)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/learn/",
          "duracion": "Haz los primeros proyectos guiados de HTML",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "Validador de HTML del W3C",
          "autor": "W3C",
          "url": "https://validator.w3.org/",
          "duracion": "Úsalo con cada proyecto",
          "idioma": "inglés",
          "opcional": false,
          "verificado": false
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m2-p1",
          "titulo": "El esqueleto mínimo",
          "nivel": 1,
          "enunciado": "Crea index.html con la estructura mínima de un documento HTML5: doctype, html con lang='es', head con meta charset, meta viewport y title, y un body con un h1. Ábrelo con Live Server.",
          "pista": "En VS Code, escribe ! y presiona Tab: genera el esqueleto. Pero primero intenta escribirlo tú a mano una vez para entender cada línea."
        },
        {
          "id": "m2-p2",
          "titulo": "Texto con significado",
          "nivel": 1,
          "enunciado": "Escribe una receta (por ejemplo, de arepas o de un plato típico del Eje Cafetero) con: título h1, secciones h2 para 'Ingredientes' y 'Preparación', una lista desordenada para los ingredientes, una lista ordenada para los pasos y un consejo final dentro de <strong>.",
          "pista": "ul = lista sin orden (viñetas), ol = lista con orden (números), li = cada elemento."
        },
        {
          "id": "m2-p3",
          "titulo": "Enlaces e imágenes",
          "nivel": 1,
          "enunciado": "Añade a la receta: una imagen con un texto alt que describa lo que se ve, un enlace externo que se abra en otra pestaña y un enlace interno que lleve a la sección 'Preparación' de la misma página.",
          "pista": "Para el enlace interno: pon id='preparacion' al h2 y usa href='#preparacion'. Para abrir en otra pestaña: target='_blank' y rel='noopener'."
        },
        {
          "id": "m2-p4",
          "titulo": "Una página con estructura semántica",
          "nivel": 2,
          "enunciado": "Maqueta una página con header (logo y nav con 3 enlaces), main (con 2 section y un article) y footer (con © y tu nombre). Sin CSS: solo estructura.",
          "pista": "Pregúntate en cada caja: ¿esto es la cabecera?, ¿es contenido principal?, ¿es una pieza independiente (article)?, ¿es un grupo temático (section)?"
        },
        {
          "id": "m2-p5",
          "titulo": "Formulario de inscripción",
          "nivel": 2,
          "enunciado": "Crea un formulario para inscribirse a un torneo de microfútbol del barrio: nombre, edad (número), correo, posición (select con 4 opciones), si tiene uniforme (radio sí/no), comentarios (textarea) y botón de enviar. Todos los campos con su label.",
          "pista": "El for del label tiene que coincidir con el id del input. Prueba los atributos required, min y max."
        },
        {
          "id": "m2-p6",
          "titulo": "Tabla de posiciones",
          "nivel": 2,
          "enunciado": "Haz una tabla con la clasificación de 5 equipos de fútbol colombiano (inventa los datos si quieres): posición, equipo, partidos jugados y puntos. Usa thead, tbody y caption.",
          "pista": "th para los encabezados, td para los datos, caption para el título de la tabla."
        },
        {
          "id": "m2-p7",
          "titulo": "Valida tu HTML",
          "nivel": 3,
          "enunciado": "Pasa todas tus prácticas por el validador del W3C y corrige los errores hasta que salga sin ninguno. Anota en la bitácora los 2 errores que más te sorprendieron.",
          "pista": "Usa la opción 'Validate by File Upload' o 'Validate by Direct Input'."
        }
      ],
      "construye": {
        "titulo": "Página 'Todo sobre…'",
        "descripcion": "Una página web sobre algo que te apasione (un videojuego, un equipo, un deporte, un anime, música…). Solo HTML: esta semana no se usa CSS. La semana que viene la vas a decorar.",
        "requisitos": [
          "Estructura semántica: header con nav, main con al menos 3 section, footer.",
          "Un único h1 y jerarquía correcta de encabezados (no saltar de h2 a h4).",
          "Al menos 2 imágenes con alt descriptivo.",
          "Al menos una lista y una tabla con datos sobre el tema.",
          "Un formulario de contacto o encuesta con 4 campos, todos con label.",
          "Enlaces internos del nav a cada sección y al menos 2 enlaces externos.",
          "Cero errores en el validador del W3C.",
          "Publicada en GitHub Pages y con README (usa la plantilla)."
        ],
        "extras": [
          "Usa figure y figcaption para las imágenes.",
          "Incrusta un video de YouTube relacionado con un iframe con title.",
          "Añade la meta description para buscadores."
        ],
        "nombreRepo": "todo-sobre-TU-TEMA",
        "comoEntregar": "Trabaja en la rama 'desarrollo', abre un PR hacia main con la plantilla y pega en la descripción el enlace de GitHub Pages."
      },
      "reflexiona": [
        "¿Cuál es la diferencia entre usar un div y usar una etiqueta semántica? ¿A quién ayuda la semántica?",
        "¿Qué error del validador te enseñó algo nuevo?",
        "¿Qué parte de tu página quieres que se vea mejor la próxima semana con CSS?"
      ],
      "rubrica": [
        {
          "criterio": "Estructura semántica",
          "competencia": "c2",
          "niveles": {
            "inicial": "Todo con div.",
            "enDesarrollo": "Usa header/main/footer, pero mal anidados o con saltos de encabezados.",
            "logrado": "Estructura semántica correcta y jerarquía de encabezados lógica.",
            "destacado": "Elige cada etiqueta con criterio y lo justifica (article vs. section, figure, etc.)."
          }
        },
        {
          "criterio": "Accesibilidad básica",
          "competencia": "c2",
          "niveles": {
            "inicial": "Imágenes sin alt y formularios sin label.",
            "enDesarrollo": "Alt presente, pero genérico ('imagen').",
            "logrado": "Alt descriptivos, todos los campos con label, lang='es'.",
            "destacado": "Navega su página solo con el teclado y lo comprueba."
          }
        },
        {
          "criterio": "Calidad del código",
          "competencia": "c2",
          "niveles": {
            "inicial": "Con errores de validación y sin indentación.",
            "enDesarrollo": "Pocos errores; indentación irregular.",
            "logrado": "Sin errores de validación e indentación consistente.",
            "destacado": "Código limpio, con comentarios donde ayudan y nombres de archivo ordenados."
          }
        },
        {
          "criterio": "Entrega",
          "competencia": "c8",
          "niveles": {
            "inicial": "Sin PR ni README.",
            "enDesarrollo": "PR sin plantilla o README mínimo.",
            "logrado": "PR con plantilla, README completo y enlace a GitHub Pages.",
            "destacado": "README con capturas y lo que aprendió."
          }
        }
      ],
      "usoIA": {
        "permitido": "Pedirle que te explique para qué sirve una etiqueta o la diferencia entre dos (por ejemplo, section y article), y pedirle que revise tu HTML y te diga qué etiquetas mejorarías SIN reescribirlo.",
        "prohibido": "Pedirle que genere el HTML de tu proyecto. Esta semana todo se escribe a mano: así se aprende."
      }
    },
    {
      "id": "m3",
      "semana": "3-4",
      "titulo": "CSS: diseño y responsive",
      "emoji": "🎨",
      "objetivo": "Dar estilo a las páginas con CSS moderno (modelo de caja, Flexbox, Grid y variables) y hacer que se vean bien en cualquier pantalla.",
      "duracionHoras": 24,
      "competencias": [
        "c3",
        "c2",
        "c1"
      ],
      "reto": {
        "titulo": "Copia un diseño que te guste",
        "enunciado": "Elige una tarjeta de cualquier app o web que uses (un post de Instagram, una tarjeta de producto, un perfil de Spotify…). Hazle una captura e intenta recrearla con HTML y CSS ANTES de ver los videos. Guarda tu intento: al final del módulo lo vas a rehacer y comparar.",
        "pista": "Piensa en cajas: cada cosa que ves es una caja dentro de otra caja. Empieza por la caja de afuera."
      },
      "explora": [
        {
          "tipo": "curso",
          "titulo": "Curso de CSS desde cero: Flexbox, Grid, animaciones (unas 8 h)",
          "autor": "midudev (Miguel Ángel Durán)",
          "url": "https://midu.link/css",
          "duracion": "8 h: reparte entre las 2 semanas",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Aprende HTML y CSS: curso desde cero (parte de CSS)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/news/aprende-html-y-css-curso-desde-cero/",
          "duracion": "Alternativa: parte de CSS, unas 3 h",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "Aprende CSS (curso escrito, por temas)",
          "autor": "web.dev (Google)",
          "url": "https://web.dev/learn/css?hl=es",
          "duracion": "Consulta por temas",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "juego",
          "titulo": "Flexbox Froggy: 24 niveles para dominar Flexbox",
          "autor": "Codepip (Thomas Park)",
          "url": "https://flexboxfroggy.com/#es",
          "duracion": "1 h",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "juego",
          "titulo": "Grid Garden: 28 niveles para dominar CSS Grid",
          "autor": "Codepip (Thomas Park)",
          "url": "https://cssgridgarden.com/#es",
          "duracion": "1 h",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "juego",
          "titulo": "CSS Diner: aprende selectores",
          "autor": "Proyecto de código abierto",
          "url": "https://flukeout.github.io/",
          "duracion": "45 min",
          "idioma": "inglés",
          "opcional": true,
          "verificado": false
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m3-p1",
          "titulo": "Conecta y selecciona",
          "nivel": 1,
          "enunciado": "Conecta un archivo estilos.css a tu receta de la semana pasada. Cambia la tipografía del body, el color del h1, el color de los enlaces al pasar el mouse (:hover) y el fondo solo de la lista de ingredientes (usa una clase).",
          "pista": "<link rel='stylesheet' href='estilos.css'> va dentro del head. Las clases se seleccionan con punto: .ingredientes { }."
        },
        {
          "id": "m3-p2",
          "titulo": "El modelo de caja",
          "nivel": 1,
          "enunciado": "Crea 3 tarjetas iguales con width de 300px, padding, border y margin. Con F12 → Computed, mira el diagrama de la caja. Después añade box-sizing: border-box a todo (*) y explica en la bitácora qué cambió en el tamaño.",
          "pista": "Sin border-box: ancho real = width + padding + border. Con border-box: el ancho real es el width."
        },
        {
          "id": "m3-p3",
          "titulo": "Flexbox Froggy y Grid Garden",
          "nivel": 1,
          "enunciado": "Termina los 24 niveles de Flexbox Froggy y los 28 de Grid Garden. Haz captura del último nivel de cada uno.",
          "pista": "Si te atascas en un nivel, lee bien la explicación de la izquierda: casi siempre está ahí la propiedad que necesitas."
        },
        {
          "id": "m3-p4",
          "titulo": "Una barra de navegación con Flexbox",
          "nivel": 2,
          "enunciado": "Haz un header con el logo a la izquierda y 4 enlaces a la derecha, todo centrado verticalmente. En pantallas de menos de 600px los enlaces bajan debajo del logo.",
          "pista": "display: flex; justify-content: space-between; align-items: center; y una media query que cambie flex-direction."
        },
        {
          "id": "m3-p5",
          "titulo": "Galería con Grid",
          "nivel": 2,
          "enunciado": "Haz una galería de 9 imágenes: 1 columna en el celular, 2 en tablet y 3 en escritorio. Bonus: hazlo SIN media queries.",
          "pista": "Bonus: grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));"
        },
        {
          "id": "m3-p6",
          "titulo": "Variables CSS y modo oscuro",
          "nivel": 3,
          "enunciado": "Define tu paleta de colores en variables dentro de :root (fondo, texto, primario, acento) y úsalas en todo el CSS. Después crea un modo oscuro que se active solo según la preferencia del sistema operativo.",
          "pista": "--color-fondo: #fff; y luego background: var(--color-fondo);. Para el modo oscuro: @media (prefers-color-scheme: dark) { :root { ... } }."
        },
        {
          "id": "m3-p7",
          "titulo": "Rehaz el reto",
          "nivel": 3,
          "enunciado": "Vuelve a hacer la tarjeta del reto inicial con todo lo aprendido. Pon las dos versiones lado a lado (antes y después) en tu bitácora y explica qué cambió en tu forma de pensar el CSS.",
          "pista": "Fíjate en el espaciado (padding/gap), los tamaños relativos (rem, %) y la alineación con Flexbox."
        }
      ],
      "construye": {
        "titulo": "Landing de un negocio real de Pereira",
        "descripcion": "Elige un negocio pequeño de tu barrio o de Pereira (una panadería, un taller de motos, una tienda, una peluquería, un puesto de empanadas…) que no tenga página web, y hazle una landing page. Si puedes, pregúntale al dueño qué le gustaría mostrar: así trabajas como un profesional con un cliente real.",
        "requisitos": [
          "HTML semántico: header con nav, sección principal (hero), sección de servicios o productos, sección 'Dónde estamos' (horario y dirección) y footer.",
          "Diseño mobile-first: primero para el celular y después media queries con min-width.",
          "Flexbox en al menos un componente (por ejemplo, el nav) y Grid en al menos otro (por ejemplo, los productos).",
          "Paleta de colores en variables CSS en :root.",
          "Unidades relativas (rem, %, vw): nada de anchos fijos en px para el layout.",
          "Se ve bien a 360px, 768px y 1280px (compruébalo con F12 → modo dispositivo).",
          "Contraste de colores suficiente (compruébalo con la herramienta de contraste de Chrome).",
          "Publicada en GitHub Pages, con README que incluya capturas en celular y escritorio."
        ],
        "extras": [
          "Botón de WhatsApp que abra un chat (enlace https://wa.me/57NUMERO).",
          "Mapa de Google Maps incrustado.",
          "Una animación sutil al pasar el mouse por las tarjetas (transition).",
          "Modo oscuro con prefers-color-scheme."
        ],
        "nombreRepo": "landing-NOMBRE-DEL-NEGOCIO",
        "comoEntregar": "Haz un PR al final de la semana 3 con lo que lleves (aunque no esté terminado: así recibes feedback a tiempo) y otro PR final al terminar la semana 4."
      },
      "reflexiona": [
        "¿Qué fue más difícil: Flexbox o Grid? ¿Cuándo usarías cada uno?",
        "¿Qué aprendiste al diseñar para un cliente real (o pensando en uno)?",
        "Compara tu reto inicial con tu versión final: ¿qué cambió en tu forma de pensar el diseño?",
        "¿Qué te gustaría que hiciera tu página que todavía no sabes hacer? (Pista: la respuesta probablemente sea JavaScript)."
      ],
      "rubrica": [
        {
          "criterio": "Layout con Flexbox y Grid",
          "competencia": "c3",
          "niveles": {
            "inicial": "Posiciona con margin o position y valores fijos.",
            "enDesarrollo": "Usa Flexbox, aunque con propiedades que no entiende del todo.",
            "logrado": "Flexbox y Grid usados donde corresponde, con gap y alineación correctas.",
            "destacado": "Explica por qué eligió Flexbox o Grid en cada caso y usa auto-fit/minmax."
          }
        },
        {
          "criterio": "Responsive",
          "competencia": "c3",
          "niveles": {
            "inicial": "Se rompe en el celular (scroll horizontal, texto diminuto).",
            "enDesarrollo": "Funciona en el celular, pero con algún desajuste.",
            "logrado": "Mobile-first, sin scroll horizontal y bien a 360/768/1280 px.",
            "destacado": "Imágenes optimizadas, tipografía fluida y detalles cuidados en cada tamaño."
          }
        },
        {
          "criterio": "Diseño visual",
          "competencia": "c3",
          "niveles": {
            "inicial": "Colores al azar y sin jerarquía visual.",
            "enDesarrollo": "Paleta definida, pero con espaciado irregular.",
            "logrado": "Paleta en variables, espaciado consistente y buen contraste.",
            "destacado": "Diseño con identidad, coherente con el negocio y accesible."
          }
        },
        {
          "criterio": "Organización del CSS",
          "competencia": "c3",
          "niveles": {
            "inicial": "Estilos en línea o reglas duplicadas.",
            "enDesarrollo": "Archivo externo, pero desordenado.",
            "logrado": "CSS ordenado por secciones, con clases con nombres claros y sin duplicados.",
            "destacado": "Usa comentarios por secciones y reutiliza clases (componentes)."
          }
        }
      ],
      "usoIA": {
        "permitido": "Pedirle que te explique una propiedad CSS con un ejemplo mínimo, y preguntarle por qué tu layout se rompe pegando SOLO el fragmento de CSS que falla (después de aplicar la regla de los 20 minutos).",
        "prohibido": "Pedirle que diseñe o escriba el CSS de la landing. Pedirle paletas de colores sí vale, pero decides tú."
      }
    },
    {
      "id": "m4",
      "semana": "5",
      "titulo": "JavaScript: fundamentos",
      "emoji": "🧠",
      "objetivo": "Pensar como programador: resolver problemas paso a paso con variables, condicionales, bucles, funciones, arrays y objetos.",
      "duracionHoras": 13,
      "competencias": [
        "c4",
        "c6",
        "c7"
      ],
      "reto": {
        "titulo": "Programa sin computador",
        "enunciado": "Escribe en papel, en español y paso a paso, las instrucciones para que un robot que solo entiende órdenes muy simples prepare un tinto (o un milo). Después, pídele a alguien de tu casa que siga tus instrucciones AL PIE DE LA LETRA, sin interpretar nada. ¿Qué falló? Eso que acabas de escribir se llama algoritmo.",
        "pista": "Piensa en las decisiones ('si no hay agua, entonces…') y en lo que se repite ('remover hasta que se disuelva'). Eso son los condicionales y los bucles."
      },
      "explora": [
        {
          "tipo": "curso",
          "titulo": "Curso de JavaScript desde cero: +120 lecciones, 14 h de video y 220 ejercicios (repositorio con los enlaces a cada clase)",
          "autor": "MoureDev (Brais Moure)",
          "url": "https://github.com/mouredev/hello-javascript",
          "duracion": "Esta semana: fundamentos (variables a objetos)",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Aprende JavaScript: curso completo desde cero (9 h)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/news/aprende-javascript-curso-completo-desde-cero/",
          "duracion": "Alternativa: elige UN curso principal y usa el otro de apoyo",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Curso de JavaScript desde cero hasta conceptos avanzados",
          "autor": "Carlos Azaustre (en el canal de freeCodeCamp en Español)",
          "url": "https://www.freecodecamp.org/espanol/news/curso-de-javascript-desde-cero-aprende-javascript/",
          "duracion": "Para profundizar después de la ruta",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "video",
          "titulo": "Canal de Jon Mircha: curso de JavaScript por temas (videos cortos)",
          "autor": "Jon Mircha",
          "url": "https://www.youtube.com/@jonmircha",
          "duracion": "Para repasar un tema concreto",
          "idioma": "español",
          "opcional": true,
          "verificado": false
        },
        {
          "tipo": "documentacion",
          "titulo": "Guía de JavaScript de MDN",
          "autor": "MDN Web Docs (Mozilla)",
          "url": "https://developer.mozilla.org/es/docs/Web/JavaScript/Guide",
          "duracion": "Consulta",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m4-p1",
          "titulo": "Variables y tipos",
          "nivel": 1,
          "enunciado": "En la consola del navegador (F12 → Console): crea constantes con tu nombre, tu edad y si te gusta el fútbol (true/false). Muestra con typeof el tipo de cada una. Después escribe un mensaje con template literals: 'Me llamo X, tengo Y años'.",
          "pista": "const nombre = 'Ana'; typeof nombre; y para el mensaje usa comillas invertidas: `Me llamo ${nombre}`."
        },
        {
          "id": "m4-p2",
          "titulo": "¿Puedo entrar?",
          "nivel": 1,
          "enunciado": "Escribe una función puedeEntrar(edad, tieneBoleta) que devuelva un texto: 'Bienvenido' si tiene 14 años o más y boleta; 'Necesitas boleta' si tiene la edad pero no la boleta; y 'Lo siento, eres muy joven' en otro caso.",
          "pista": "if / else if / else y el operador &&. Prueba la función con 4 combinaciones distintas."
        },
        {
          "id": "m4-p3",
          "titulo": "Tabla de multiplicar",
          "nivel": 1,
          "enunciado": "Escribe una función tablaDe(n) que muestre en consola la tabla de multiplicar de n del 1 al 10 con el formato '7 x 3 = 21'.",
          "pista": "Un bucle for que va de 1 a 10."
        },
        {
          "id": "m4-p4",
          "titulo": "FizzBuzz (versión cafetera)",
          "nivel": 2,
          "enunciado": "Muestra los números del 1 al 100. Pero si el número es múltiplo de 3, muestra 'Café'; si es múltiplo de 5, 'Pereira'; y si es múltiplo de los dos, 'Café Pereira'.",
          "pista": "El operador % devuelve el resto de una división: 9 % 3 es 0. Ojo con el orden de los if."
        },
        {
          "id": "m4-p5",
          "titulo": "La lista del mercado (arrays)",
          "nivel": 2,
          "enunciado": "Crea un array con 5 productos de la tienda. Añade uno al final, quita el primero, comprueba si incluye 'panela' y muestra cuántos productos hay. Después recórrelo y muestra cada producto en mayúsculas.",
          "pista": "push, shift, includes, length y toUpperCase. Para recorrerlo: for...of o forEach."
        },
        {
          "id": "m4-p6",
          "titulo": "Equipos (objetos y arrays de objetos)",
          "nivel": 2,
          "enunciado": "Crea un array con 5 objetos equipo { nombre, ciudad, puntos }. Escribe funciones que: (1) devuelvan solo los equipos con más de 20 puntos, (2) devuelvan un array solo con los nombres y (3) sumen los puntos totales.",
          "pista": "filter, map y reduce. Si reduce te cuesta, hazlo primero con un for y después intenta pasarlo a reduce."
        },
        {
          "id": "m4-p7",
          "titulo": "Palíndromos",
          "nivel": 3,
          "enunciado": "Escribe una función esPalindromo(texto) que devuelva true si la frase se lee igual al derecho y al revés, ignorando espacios, mayúsculas y tildes. Prueba con 'Anita lava la tina' y con 'Pereira'.",
          "pista": "Pasa a minúsculas, quita los espacios con replaceAll y compara con el texto invertido (split, reverse, join). Las tildes son el reto extra: investiga normalize('NFD')."
        }
      ],
      "construye": {
        "titulo": "Katas + juego 'Adivina el número'",
        "descripcion": "Un repositorio con tus ejercicios resueltos, cada uno en su archivo, y un juego en el que el computador piensa un número del 1 al 100 y el jugador lo adivina con pistas de 'más alto' o 'más bajo'.",
        "requisitos": [
          "Repositorio 'katas-js' con una carpeta por ejercicio y un README que los enumere.",
          "Cada ejercicio de práctica resuelto en su propio archivo .js, con un comentario arriba que explique el enunciado.",
          "Juego 'Adivina el número' en una página HTML que use prompt() y alert() (o la consola).",
          "El número secreto se genera al azar con Math.random().",
          "Pistas de 'más alto' o 'más bajo' y un contador de intentos.",
          "Validación: si el usuario escribe algo que no es un número del 1 al 100, se le avisa y no cuenta como intento.",
          "Al acertar: mensaje con el número de intentos y opción de jugar otra vez.",
          "El código dividido en funciones con nombres claros (generarNumero, pedirIntento, compararIntento…)."
        ],
        "extras": [
          "Niveles de dificultad (fácil 1-50, difícil 1-1000).",
          "Límite de intentos según el nivel.",
          "Guardar el récord de menos intentos (la semana que viene verás localStorage, pero puedes adelantarte)."
        ],
        "nombreRepo": "katas-js",
        "comoEntregar": "PR con los ejercicios y el juego. En la descripción del PR, indica en qué ejercicio usaste la regla de los 20 minutos y qué hiciste."
      },
      "reflexiona": [
        "¿Cómo se parece el reto del tinto a programar?",
        "¿Qué ejercicio te hizo pensar más y por qué?",
        "¿Cuándo le preguntaste a la IA y cuándo resolviste solo? ¿Qué aprendiste más?",
        "¿Qué método de array te parece más útil y para qué lo usarías?"
      ],
      "rubrica": [
        {
          "criterio": "Resolución de problemas",
          "competencia": "c4",
          "niveles": {
            "inicial": "Resuelve solo los ejercicios de nivel 1.",
            "enDesarrollo": "Resuelve los de nivel 1 y 2 con ayuda.",
            "logrado": "Resuelve todos los de nivel 1 y 2 por su cuenta y al menos uno de nivel 3.",
            "destacado": "Resuelve todos y propone soluciones alternativas."
          }
        },
        {
          "criterio": "Funciones y legibilidad",
          "competencia": "c4",
          "niveles": {
            "inicial": "Todo el código en un solo bloque.",
            "enDesarrollo": "Usa funciones, pero con nombres poco claros (a, x, hacerCosa).",
            "logrado": "Funciones pequeñas con nombres descriptivos que hacen una sola cosa.",
            "destacado": "Código que se lee casi como un texto en español."
          }
        },
        {
          "criterio": "Casos límite",
          "competencia": "c4",
          "niveles": {
            "inicial": "El juego se rompe con entradas raras.",
            "enDesarrollo": "Valida algunos casos.",
            "logrado": "Valida textos, vacíos y números fuera de rango.",
            "destacado": "Prueba sistemáticamente los casos límite y los documenta."
          }
        },
        {
          "criterio": "Uso de la IA",
          "competencia": "c6",
          "niveles": {
            "inicial": "No sabe explicar el código que entregó.",
            "enDesarrollo": "Usó la IA, pero no lo documentó.",
            "logrado": "Documenta en el PR qué preguntó y aplicó la regla de los 20 minutos.",
            "destacado": "Detectó algo incorrecto o mejorable en una respuesta de la IA."
          }
        }
      ],
      "usoIA": {
        "permitido": "Después de 20 minutos atascado: pedirle una PISTA (no la solución), pedirle que te explique un concepto con otro ejemplo o que te diga qué está mal en tu código, sin reescribirlo.",
        "prohibido": "Pegar el enunciado de un ejercicio y copiar la solución. Si lo haces, no estás aprendiendo a programar, estás aprendiendo a copiar."
      }
    },
    {
      "id": "m5",
      "semana": "6",
      "titulo": "JavaScript en el navegador",
      "emoji": "⚡",
      "objetivo": "Hacer páginas que reaccionan al usuario: manipular el DOM, escuchar eventos, guardar datos en el navegador y consumir datos de internet con fetch.",
      "duracionHoras": 13,
      "competencias": [
        "c5",
        "c4",
        "c6"
      ],
      "reto": {
        "titulo": "Hackea la página (sin romper nada)",
        "enunciado": "Entra a una página de noticias, abre la consola (F12) y, solo con JavaScript, cambia el titular principal por 'Pereira campeón' y pon el fondo de la página de color verde. Haz una captura. (No te preocupes: solo cambia en tu pantalla y se arregla al recargar).",
        "pista": "document.querySelector('h1') te da el primer h1. Investiga las propiedades textContent y style."
      },
      "explora": [
        {
          "tipo": "curso",
          "titulo": "JavaScript para manipulación del DOM: curso con proyectos (5,5 h)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/news/aprende-javascript-para-manipulacion-del-dom-curso-con-proyectos/",
          "duracion": "5,5 h: reparte en la semana",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Curso de JavaScript de MoureDev: lecciones de DOM, eventos y asincronía",
          "autor": "MoureDev (Brais Moure)",
          "url": "https://github.com/mouredev/hello-javascript",
          "duracion": "Sigue donde lo dejaste",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "Introducción al DOM",
          "autor": "MDN Web Docs (Mozilla)",
          "url": "https://developer.mozilla.org/es/docs/Web/API/Document_Object_Model/Introduction",
          "duracion": "Consulta",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        },
        {
          "tipo": "documentacion",
          "titulo": "Uso de Fetch",
          "autor": "MDN Web Docs (Mozilla)",
          "url": "https://developer.mozilla.org/es/docs/Web/API/Fetch_API/Using_Fetch",
          "duracion": "Consulta",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        },
        {
          "tipo": "documentacion",
          "titulo": "Open-Meteo: API del clima gratis y sin clave",
          "autor": "Open-Meteo",
          "url": "https://open-meteo.com/",
          "duracion": "Para el proyecto",
          "idioma": "inglés",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "PokéAPI: datos de Pokémon gratis y sin clave",
          "autor": "PokéAPI",
          "url": "https://pokeapi.co/",
          "duracion": "Para el proyecto (alternativa)",
          "idioma": "inglés",
          "opcional": true,
          "verificado": false
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m5-p1",
          "titulo": "Contador",
          "nivel": 1,
          "enunciado": "Una página con un número y tres botones: +1, −1 y Reiniciar. El número se pone rojo si es negativo y verde si es positivo.",
          "pista": "querySelector, addEventListener('click', ...), textContent y classList.toggle."
        },
        {
          "id": "m5-p2",
          "titulo": "Saludo en vivo",
          "nivel": 1,
          "enunciado": "Un input de texto y un párrafo. Mientras escribes tu nombre, el párrafo dice 'Hola, [nombre]' en tiempo real. Si el input está vacío, dice 'Hola, desconocido'.",
          "pista": "Evento 'input' y la propiedad value."
        },
        {
          "id": "m5-p3",
          "titulo": "Lista dinámica",
          "nivel": 2,
          "enunciado": "Un formulario para añadir películas a una lista. Al enviar, se crea un li nuevo con un botón 'Borrar' que elimina solo ese elemento. El formulario no debe recargar la página.",
          "pista": "event.preventDefault() en el submit, document.createElement, append y element.remove()."
        },
        {
          "id": "m5-p4",
          "titulo": "Que no se olvide (localStorage)",
          "nivel": 2,
          "enunciado": "Haz que la lista de películas se guarde en localStorage y siga ahí al recargar la página.",
          "pista": "localStorage solo guarda texto: JSON.stringify para guardar el array y JSON.parse para leerlo."
        },
        {
          "id": "m5-p5",
          "titulo": "Tu primer fetch",
          "nivel": 2,
          "enunciado": "Pide a Open-Meteo la temperatura actual en Pereira (latitud 4.81, longitud -75.69) y muéstrala en la página. Mientras carga, muestra 'Cargando…'; si falla, un mensaje de error amable.",
          "pista": "URL: https://api.open-meteo.com/v1/forecast?latitude=4.81&longitude=-75.69&current=temperature_2m. Usa async/await con try/catch."
        },
        {
          "id": "m5-p6",
          "titulo": "Modo oscuro con memoria",
          "nivel": 3,
          "enunciado": "Un botón que alterna entre modo claro y oscuro (cambiando una clase en el body) y recuerda la elección del usuario al volver a la página.",
          "pista": "document.body.classList.toggle('oscuro') + localStorage. Al cargar la página, lee la preferencia guardada."
        }
      ],
      "construye": {
        "titulo": "App que consume una API",
        "descripcion": "Una aplicación web que pide datos a una API pública y los muestra de forma útil. Elige una: (A) 'El clima en el Eje Cafetero' con Open-Meteo: el clima actual y de los próximos días en Pereira, Manizales, Armenia y otra ciudad que elijas; o (B) 'Pokédex' con PokéAPI: buscador de Pokémon por nombre o número con su imagen, tipos y estadísticas.",
        "requisitos": [
          "HTML semántico y CSS responsive (aplica todo lo de las semanas anteriores).",
          "Datos obtenidos con fetch y async/await.",
          "Los 3 estados bien resueltos: cargando, error y datos.",
          "Interacción del usuario: elegir una ciudad o buscar un Pokémon (con un formulario o botones).",
          "Uso de localStorage: recordar la última ciudad o búsqueda, o guardar favoritos.",
          "Los elementos se crean con createElement/textContent (o template literals sin datos del usuario).",
          "Código JavaScript organizado en funciones: obtenerDatos, pintarDatos, mostrarError…",
          "Publicada en GitHub Pages con README (incluye qué API usaste y un enlace a su documentación)."
        ],
        "extras": [
          "Iconos según el clima (sol, lluvia, nubes) o colores según el tipo de Pokémon.",
          "Lista de favoritos guardada.",
          "Botón 'Pokémon aleatorio' o 'ciudad aleatoria'."
        ],
        "nombreRepo": "app-clima-cafetero o pokedex",
        "comoEntregar": "PR con la plantilla. Incluye en la descripción un GIF o capturas de los 3 estados (cargando, error y datos). Para forzar el error, desconecta el wifi."
      },
      "reflexiona": [
        "Explica con tus palabras qué es el DOM y qué es una API.",
        "¿Qué fue lo más difícil de trabajar con datos que vienen de internet?",
        "¿Para qué sirve mostrar 'cargando' y 'error'? ¿Qué pasaría si no lo hicieras?",
        "¿Qué app de tu celular crees que funciona de forma parecida a la tuya?"
      ],
      "rubrica": [
        {
          "criterio": "Manipulación del DOM y eventos",
          "competencia": "c5",
          "niveles": {
            "inicial": "Cambia textos fijos.",
            "enDesarrollo": "Crea elementos y responde a clics.",
            "logrado": "Interfaz que reacciona a formularios y botones, sin recargar la página.",
            "destacado": "Separa el estado de la presentación (una función que pinta todo a partir de los datos)."
          }
        },
        {
          "criterio": "Consumo de API",
          "competencia": "c5",
          "niveles": {
            "inicial": "No logra traer los datos.",
            "enDesarrollo": "Trae datos, pero sin manejar la carga ni los errores.",
            "logrado": "fetch con async/await y los 3 estados bien resueltos.",
            "destacado": "Valida la respuesta (res.ok), maneja el caso 'no encontrado' y avisa con mensajes claros."
          }
        },
        {
          "criterio": "Persistencia",
          "competencia": "c5",
          "niveles": {
            "inicial": "No usa localStorage.",
            "enDesarrollo": "Guarda, pero no recupera bien al recargar.",
            "logrado": "Guarda y recupera correctamente con JSON.",
            "destacado": "Maneja el caso de que no haya nada guardado o de que lo guardado esté corrupto."
          }
        },
        {
          "criterio": "Organización del código",
          "competencia": "c4",
          "niveles": {
            "inicial": "Todo en un solo bloque.",
            "enDesarrollo": "Algunas funciones, con repeticiones.",
            "logrado": "Funciones con una responsabilidad clara.",
            "destacado": "Código fácil de ampliar con una nueva ciudad o función."
          }
        }
      ],
      "usoIA": {
        "permitido": "Pedirle que te explique la estructura del JSON que devuelve la API, pedirle ayuda para entender un error de la consola y pedirle ideas de funcionalidades extra.",
        "prohibido": "Pedirle la app completa. Si te da código, escríbelo tú (no copies y pegues) y comenta cada línea con lo que hace."
      }
    },
    {
      "id": "m6",
      "semana": "7",
      "titulo": "IA como copiloto",
      "emoji": "🤖",
      "objetivo": "Entender qué es (y qué no es) la inteligencia artificial generativa y aprender a usarla para programar mejor, verificando siempre y sin dejar de aprender.",
      "duracionHoras": 12,
      "competencias": [
        "c6",
        "c4",
        "c8"
      ],
      "reto": {
        "titulo": "Pilla a la IA en un error",
        "enunciado": "Haz 5 preguntas a un asistente de IA (ChatGPT, Gemini, Claude o Copilot) sobre cosas que TÚ ya sabes muy bien: datos de tu colegio, de tu barrio, de Pereira, de tu equipo o del código que escribiste estas semanas. Tu misión: encontrar al menos una respuesta que suene muy segura pero que sea falsa o inexacta. Anota la pregunta, la respuesta y por qué está mal.",
        "pista": "Las IA suelen fallar con datos muy locales, muy recientes o muy específicos. Prueba también a pedirle algo sobre tu propio código y comprueba si funciona de verdad."
      },
      "explora": [
        {
          "tipo": "lectura",
          "titulo": "¿Qué es un LLM? Cómo funciona, explicado paso a paso",
          "autor": "Platzi (blog)",
          "url": "https://platzi.com/blog/que-es-un-llm/",
          "duracion": "20 min",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "video",
          "titulo": "Canal de DotCSV: divulgación sobre inteligencia artificial",
          "autor": "DotCSV (Carlos Santana)",
          "url": "https://www.youtube.com/@DotCSV",
          "duracion": "Busca sus videos que explican cómo funciona ChatGPT",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        },
        {
          "tipo": "curso",
          "titulo": "Elements of AI: introducción a la IA (tiene versión en español)",
          "autor": "Universidad de Helsinki y MinnaLearn",
          "url": "https://www.elementsofai.com/",
          "duracion": "Haz los capítulos 1 y 2",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "Ingeniería de prompts: guía de buenas prácticas",
          "autor": "Anthropic (documentación de Claude)",
          "url": "https://platform.claude.com/docs/es/build-with-claude/prompt-engineering/overview",
          "duracion": "30 min (lectura técnica: quédate con las ideas principales)",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        }
      ],
      "descargas": [],
      "practica": [
        {
          "id": "m6-p1",
          "titulo": "¿Cómo 'piensa' una IA?",
          "nivel": 1,
          "enunciado": "Después de la lectura, explica en tu bitácora, con tus palabras y en menos de 10 líneas: qué es un modelo de lenguaje, por qué puede 'alucinar' (inventar cosas que suenan reales) y por qué no 'sabe' cosas como las sabe una persona.",
          "pista": "La idea clave: un modelo de lenguaje predice qué texto es más probable que venga después. No consulta una base de datos de verdades."
        },
        {
          "id": "m6-p2",
          "titulo": "Mal prompt vs. buen prompt",
          "nivel": 1,
          "enunciado": "Pide a la IA la misma tarea dos veces. Prompt malo: 'haz un botón'. Prompt bueno: con contexto (quién eres y qué proyecto haces), objetivo, restricciones (HTML y CSS sin frameworks, accesible, con los colores de tu landing) y formato de respuesta. Compara los resultados en la bitácora.",
          "pista": "Fórmula: Contexto + Objetivo + Restricciones + Formato + (Ejemplo). Ejemplo de restricción: 'explícame cada línea porque estoy aprendiendo'."
        },
        {
          "id": "m6-p3",
          "titulo": "La IA como profe, no como esclava",
          "nivel": 2,
          "enunciado": "Elige un concepto que todavía te cueste (por ejemplo, reduce, async/await o Grid). Pídele a la IA que te lo explique 'como a alguien de 15 años', luego que te ponga un ejercicio SIN darte la solución, resuélvelo tú y pídele que te corrija.",
          "pista": "Prompt de ejemplo: 'Actúa como mi profesor de JavaScript. Explícame X con un ejemplo de fútbol. Luego ponme un ejercicio y NO me des la solución hasta que yo te mande mi intento'."
        },
        {
          "id": "m6-p4",
          "titulo": "Verifica, siempre",
          "nivel": 2,
          "enunciado": "Pide a la IA una función JavaScript que valide si un correo electrónico es válido. Después escribe al menos 6 casos de prueba (3 válidos y 3 inválidos, incluyendo casos raros) y comprueba si la función de la IA los pasa todos. Documenta qué falló.",
          "pista": "Casos raros: 'a@b', 'correo@dominio.co', 'con espacio@gmail.com', '@gmail.com', 'nombre.apellido+etiqueta@gmail.com'."
        },
        {
          "id": "m6-p5",
          "titulo": "Privacidad y honestidad",
          "nivel": 1,
          "enunciado": "Haz una lista de 5 cosas que NUNCA deberías pegar en una IA (pista: contraseñas, datos personales…) y escribe tus propias 3 reglas para usar la IA en las tareas del colegio de forma honesta.",
          "pista": "Piensa: ¿qué pasa con lo que escribes en la IA? ¿Qué diría tu profesor si supiera exactamente cómo la usaste?"
        }
      ],
      "construye": {
        "titulo": "Refactorización asistida y documentada",
        "descripcion": "Elige uno de tus proyectos anteriores (la landing, el juego o la app) y mejóralo con la IA como copiloto. Lo importante no es el resultado sino el proceso: cada cambio tiene que estar entendido, probado y documentado.",
        "requisitos": [
          "Trabajo en una rama 'refactor-con-ia' del proyecto elegido.",
          "Al menos 4 mejoras concretas (por ejemplo: accesibilidad, legibilidad del código, rendimiento, una funcionalidad nueva pequeña).",
          "Un archivo USO-IA.md con una tabla: prompt usado | qué respondió la IA (resumen) | qué aceptaste, qué cambiaste y qué rechazaste | cómo lo verificaste.",
          "Al menos una sugerencia de la IA RECHAZADA, explicando por qué.",
          "Commits separados por mejora, con mensajes claros.",
          "Un PR que explique el antes y el después."
        ],
        "extras": [
          "Pasa Lighthouse antes y después y compara las puntuaciones.",
          "Pide a la IA que revise tu PR como si fuera un desarrollador senior y comenta qué sugerencias tienen sentido."
        ],
        "nombreRepo": "El mismo repo del proyecto elegido (rama 'refactor-con-ia')",
        "comoEntregar": "PR de 'refactor-con-ia' hacia main. El USO-IA.md es tan importante como el código."
      },
      "reflexiona": [
        "¿En qué te ayudó de verdad la IA esta semana? ¿En qué te hizo perder tiempo?",
        "¿Encontraste a la IA en un error en el reto? ¿Cómo te diste cuenta?",
        "Si un día la IA escribe la mayoría del código, ¿qué crees que tendrá que saber hacer un buen programador?",
        "¿Cuáles son tus 3 reglas personales para usar la IA?"
      ],
      "rubrica": [
        {
          "criterio": "Comprensión de la IA",
          "competencia": "c6",
          "niveles": {
            "inicial": "Cree que la IA 'sabe' y siempre tiene razón.",
            "enDesarrollo": "Sabe que puede equivocarse, pero no explica por qué.",
            "logrado": "Explica qué es un LLM y por qué alucina, con un ejemplo propio.",
            "destacado": "Explica cuándo conviene usarla y cuándo no, con argumentos."
          }
        },
        {
          "criterio": "Calidad de los prompts",
          "competencia": "c6",
          "niveles": {
            "inicial": "Prompts de una línea, sin contexto.",
            "enDesarrollo": "Añade algo de contexto.",
            "logrado": "Prompts con contexto, objetivo, restricciones y formato.",
            "destacado": "Itera los prompts y usa la IA como tutor (pide pistas, no soluciones)."
          }
        },
        {
          "criterio": "Verificación",
          "competencia": "c6",
          "niveles": {
            "inicial": "Copia y pega sin probar.",
            "enDesarrollo": "Prueba que 'funcione', pero sin casos límite.",
            "logrado": "Prueba con casos concretos y contrasta con MDN.",
            "destacado": "Encuentra y corrige errores de la IA y lo documenta."
          }
        },
        {
          "criterio": "Documentación y honestidad",
          "competencia": "c8",
          "niveles": {
            "inicial": "No documenta el uso de la IA.",
            "enDesarrollo": "USO-IA.md incompleto.",
            "logrado": "USO-IA.md completo, con al menos una sugerencia rechazada y justificada.",
            "destacado": "Reflexión crítica sobre lo que la IA aportó y lo que no."
          }
        }
      ],
      "usoIA": {
        "permitido": "Esta semana la IA es protagonista: úsala como tutor, como revisor de código y como ayuda para mejorar tus proyectos, siempre documentando y verificando. Usa los asistentes con la cuenta y los permisos que te autorice un adulto responsable.",
        "prohibido": "Pegar contraseñas, datos personales o código que no es tuyo. Entregar algo que no sabes explicar."
      }
    },
    {
      "id": "m7",
      "semana": "8",
      "titulo": "Introducción a React y proyecto final",
      "emoji": "⚛️",
      "objetivo": "Dar el salto a React: crear un proyecto con Vite, pensar en componentes, pasar datos con props y manejar el estado con useState. Cerrar la ruta con un proyecto desplegado y una demo.",
      "duracionHoras": 15,
      "competencias": [
        "c4",
        "c5",
        "c8",
        "c1"
      ],
      "reto": {
        "titulo": "Piensa en piezas de Lego",
        "enunciado": "Abre una app que uses mucho (YouTube, Instagram, Spotify) y haz una captura. Imprímela o ábrela en Paint y encierra en recuadros cada 'pieza' que se repite o que podría reutilizarse (una tarjeta de video, un botón, la barra de búsqueda…). Ponle un nombre a cada pieza. Acabas de pensar como un desarrollador de React.",
        "pista": "Si una pieza aparece muchas veces con distintos datos (por ejemplo, cada video con su título y miniatura), es un componente que recibe props."
      },
      "explora": [
        {
          "tipo": "curso",
          "titulo": "Curso de React desde cero (curso completo, gratis)",
          "autor": "midudev (Miguel Ángel Durán)",
          "url": "https://cursoreact.dev/",
          "duracion": "Esta semana: solo las primeras clases (componentes, props y estado)",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "curso",
          "titulo": "Aprende React desde cero: curso de React con proyectos (8 h)",
          "autor": "freeCodeCamp en Español",
          "url": "https://www.freecodecamp.org/espanol/news/aprende-react-desde-cero-curso-de-react-con-proyectos/",
          "duracion": "Alternativa",
          "idioma": "español",
          "opcional": true,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "Inicio rápido: documentación oficial de React en español",
          "autor": "React (Meta)",
          "url": "https://es.react.dev/learn",
          "duracion": "1 h: léela entera, es muy buena",
          "idioma": "español",
          "opcional": false,
          "verificado": false
        },
        {
          "tipo": "documentacion",
          "titulo": "Pensar en React",
          "autor": "React (Meta)",
          "url": "https://es.react.dev/learn/thinking-in-react",
          "duracion": "30 min",
          "idioma": "español",
          "opcional": false,
          "verificado": true
        },
        {
          "tipo": "documentacion",
          "titulo": "Empezar con Vite",
          "autor": "Vite",
          "url": "https://vite.dev/guide/",
          "duracion": "15 min",
          "idioma": "inglés",
          "opcional": true,
          "verificado": false
        }
      ],
      "descargas": [
        {
          "nombre": "React Developer Tools (extensión de Chrome)",
          "url": "https://chromewebstore.google.com/",
          "para": "Ver tus componentes, sus props y su estado desde el navegador.",
          "nota": "Búscala en la Chrome Web Store como 'React Developer Tools' (editor: Meta)."
        }
      ],
      "practica": [
        {
          "id": "m7-p1",
          "titulo": "Tu primer proyecto con Vite",
          "nivel": 1,
          "enunciado": "Crea un proyecto de React con Vite, arráncalo y cambia el texto de App.jsx por 'Hola desde Pereira'. Mira cómo se actualiza solo en el navegador.",
          "pista": "En la terminal: npm create vite@latest mi-primer-react -- --template react, luego cd mi-primer-react, npm install y npm run dev."
        },
        {
          "id": "m7-p2",
          "titulo": "Componentes y props",
          "nivel": 1,
          "enunciado": "Crea un componente TarjetaJugador que reciba por props nombre, posición y número, y úsalo 3 veces en App con jugadores distintos.",
          "pista": "function TarjetaJugador({ nombre, posicion, numero }) { return (...) } y en App: <TarjetaJugador nombre='...' />."
        },
        {
          "id": "m7-p3",
          "titulo": "Listas con map",
          "nivel": 2,
          "enunciado": "Crea un array de 5 jugadores en App y pinta las tarjetas con .map() en vez de escribirlas a mano. Usa una key adecuada.",
          "pista": "{jugadores.map(j => <TarjetaJugador key={j.numero} {...j} />)}. La key debe ser única y estable (no uses el índice si los elementos pueden cambiar)."
        },
        {
          "id": "m7-p4",
          "titulo": "Estado con useState",
          "nivel": 2,
          "enunciado": "Rehaz el contador del módulo 5 en React con useState. Compara en tu bitácora: ¿cuántas líneas necesitaste en vanilla JS y cuántas en React? ¿Qué cambió en tu forma de pensar?",
          "pista": "const [cuenta, setCuenta] = useState(0); y onClick={() => setCuenta(cuenta + 1)}."
        },
        {
          "id": "m7-p5",
          "titulo": "Formulario controlado",
          "nivel": 3,
          "enunciado": "Rehaz la lista de películas del módulo 5 en React: un input controlado, añadir y borrar películas y un contador de cuántas hay.",
          "pista": "value={texto} y onChange={e => setTexto(e.target.value)}. Para añadir: setPeliculas([...peliculas, nueva]). Nunca modifiques el array directamente con push."
        }
      ],
      "construye": {
        "titulo": "Proyecto final: tu app del módulo 5, ahora en React",
        "descripcion": "Rehaz tu app del clima o tu Pokédex en React con Vite, despliégala y presenta una demo al mentor. Es el cierre de la ruta: demuestra todo lo que aprendiste en 8 semanas.",
        "requisitos": [
          "Proyecto creado con Vite y React, en un repositorio nuevo.",
          "Al menos 4 componentes con responsabilidades claras (por ejemplo: Buscador, Tarjeta, Lista, MensajeEstado).",
          "Datos pasados por props y estado manejado con useState.",
          "fetch de la API con los 3 estados (cargando, error y datos). Puedes usar useEffect para la carga inicial (siguiendo la documentación oficial).",
          "Estilos con CSS responsive (reutiliza tu paleta en variables).",
          "Desplegada y accesible por URL (GitHub Pages con Vite, o Vercel/Netlify con la cuenta de GitHub).",
          "README completo: descripción, enlace a la demo, capturas, tecnologías y '¿Qué aprendí en esta ruta?'.",
          "Demo en vivo de 5 minutos al mentor (por videollamada): qué hace, cómo está hecha y qué fue lo más difícil."
        ],
        "extras": [
          "Favoritos guardados en localStorage (con useEffect).",
          "Componente de carga animado.",
          "Añade el proyecto, con captura y enlace, al README de tu perfil de GitHub del módulo 0."
        ],
        "nombreRepo": "app-clima-react o pokedex-react",
        "comoEntregar": "PR final + enlace a la demo desplegada + videollamada de demo. Tras la demo, actualiza tu README de perfil: ¡ya tienes portafolio!"
      },
      "reflexiona": [
        "¿Qué ventajas notaste al pasar de JavaScript vanilla a React? ¿Y qué desventajas?",
        "Mira tu README de perfil del módulo 0. ¿Qué le cambiarías ahora?",
        "¿Qué competencia crees que más creció en estas 8 semanas? Da una evidencia concreta.",
        "¿Qué quieres aprender después de esta ruta?"
      ],
      "rubrica": [
        {
          "criterio": "Componentes y props",
          "competencia": "c4",
          "niveles": {
            "inicial": "Todo dentro de App.",
            "enDesarrollo": "Algunos componentes, pero muy grandes o con responsabilidades mezcladas.",
            "logrado": "4 o más componentes con responsabilidad clara y props bien nombradas.",
            "destacado": "Componentes reutilizables y una estructura de carpetas ordenada."
          }
        },
        {
          "criterio": "Estado y datos",
          "competencia": "c5",
          "niveles": {
            "inicial": "No logra conectar el estado con la interfaz.",
            "enDesarrollo": "useState funciona, con algún error (mutar el estado).",
            "logrado": "Estado inmutable, fetch con los 3 estados y formulario controlado.",
            "destacado": "Estado bien ubicado (en el componente que lo necesita) y useEffect usado correctamente."
          }
        },
        {
          "criterio": "Despliegue",
          "competencia": "c1",
          "niveles": {
            "inicial": "Solo funciona en local.",
            "enDesarrollo": "Desplegada, pero con rutas o recursos rotos.",
            "logrado": "Desplegada y funcionando, con la URL en el README.",
            "destacado": "Despliegue automático al hacer push (Vercel/Netlify o GitHub Actions)."
          }
        },
        {
          "criterio": "Demo y comunicación",
          "competencia": "c8",
          "niveles": {
            "inicial": "No presenta la demo o la lee.",
            "enDesarrollo": "Muestra la app, pero no explica cómo está hecha.",
            "logrado": "Demo clara: qué hace, cómo está hecha y qué fue lo difícil.",
            "destacado": "Responde a preguntas técnicas con seguridad y reconoce lo que mejoraría."
          }
        }
      ],
      "usoIA": {
        "permitido": "Usarla como copiloto con las reglas del módulo 6: explicar errores de React, revisar tus componentes y ayudarte con la configuración del despliegue. Documenta su uso en el PR.",
        "prohibido": "Generar la app completa. En la demo vas a tener que explicar cada componente."
      }
    }
  ]
};
