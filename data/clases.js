/*
 * =====================================================================
 *  RUTA FRONTEND · Clases tipo Platzi (data/clases.js)
 * =====================================================================
 *  Orden de las clases de cada módulo, tal como aparecen en la barra
 *  lateral. Se carga DESPUÉS de data/ruta.js y no lo modifica.
 *
 *  Tipos de clase:
 *  - "video":        video de YouTube incrustado. inicio y fin en SEGUNDOS
 *                    (fin: null = hasta el final del video). "fuente" es el
 *                    índice oficial del curso, para dar crédito al creador.
 *  - "seccion":      pinta una sección que ya existe en RUTA.modulos[i]
 *                    (reto, practica, construye, usoIA, reflexiona, evalua).
 *  - "lectura" | "documentacion" | "curso" | "juego" | "video-enlace":
 *                    recurso externo que se abre en otra pestaña.
 *  - "opcional": true → no cuenta para el % de progreso del módulo.
 *
 *  Minutos verificados en diciembre de 2026 con los índices oficiales:
 *  - Git y GitHub (MoureDev): github.com/mouredev/hello-git
 *  - JavaScript desde cero e intermedio (MoureDev): github.com/mouredev/hello-javascript
 *  - HTML y CSS (freeCodeCamp en Español): el CSS empieza en 2:09:22 (7762 s)
 *  - React (midudev): cursoreact.dev, clases 1 y 2
 * =====================================================================
 */

window.RUTA_CLASES = {
    "m0": [
        {
            "id": "m0-c00",
            "tipo": "bienvenida",
            "titulo": "Bienvenido a la Ruta Frontend",
            "duracionMin": 8,
            "descripcion": "Qué es esta plataforma, cómo vas a aprender y qué esperamos de ti.",
            "videoMentor": null,
            "contenido": [
                {
                    "titulo": "👋 Hola, qué bueno tenerte aquí",
                    "texto": "Durante las próximas 8 semanas vas a aprender a crear páginas y aplicaciones web desde cero: las mismas tecnologías que usan los desarrolladores frontend profesionales. No necesitas saber nada de programación para empezar. Solo necesitas curiosidad, constancia y ganas de equivocarte un montón (en serio: equivocarse es como se aprende a programar)."
                },
                {
                    "titulo": "🗺️ Lo que vas a construir",
                    "lista": [
                        "Tu perfil profesional de GitHub, como el de cualquier desarrollador.",
                        "Una página web sobre algo que te apasione.",
                        "La página web de un negocio real de Pereira, que se vea bien en el celular.",
                        "Un juego en JavaScript.",
                        "Una app que trae datos reales de internet (el clima del Eje Cafetero o una Pokédex).",
                        "Tu proyecto final en React, publicado en internet para que cualquiera lo use."
                    ],
                    "nota": "Todo lo que hagas queda publicado en GitHub: al final de la ruta vas a tener un portafolio de verdad."
                },
                {
                    "titulo": "🧭 Cómo se aprende aquí",
                    "texto": "Aquí no empiezas con teoría: empiezas con un problema. Cada módulo sigue siempre el mismo ciclo:",
                    "lista": [
                        "🧭 Reto: un problema que todavía no sabes resolver. Inténtalo antes de ver nada.",
                        "▶️ Clases: videos cortos y lecturas para entender cómo resolverlo.",
                        "⚙️ Práctica: ejercicios de menos a más dificultad.",
                        "🏗️ Proyecto: construyes algo real y lo publicas.",
                        "📓 Bitácora: escribes qué aprendiste y qué te costó.",
                        "🏁 Evaluación: te autoevalúas y tu mentor te da su evaluación."
                    ]
                },
                {
                    "titulo": "🤝 Tu mentor",
                    "texto": "No estás solo. Tu mentor revisa cada proyecto que entregas en GitHub, te deja comentarios línea por línea (como en un equipo de desarrollo real), evalúa tu avance y está para resolver dudas. Cuando te atasques, primero intenta 20 minutos por tu cuenta; si sigues atascado, pregúntale sin pena: preguntar también es una habilidad de programador."
                },
                {
                    "titulo": "🏁 Cómo te evaluamos",
                    "texto": "Aquí no hay exámenes. Evaluamos 8 competencias (por ejemplo: usar Git, diseñar páginas, programar con lógica o usar la IA con criterio) en 4 niveles: Inicial, En desarrollo, Logrado y Destacado. Lo que cuenta son tus evidencias: tus commits, tus proyectos publicados y cómo explicas lo que hiciste. Empezar en 'Inicial' es lo normal: lo importante es avanzar."
                },
                {
                    "titulo": "📅 Tu semana típica",
                    "lista": [
                        "De lunes a viernes, 2 a 3 horas al día (con pausas: 50 minutos de trabajo, 10 de descanso).",
                        "Durante la semana: clases, práctica y proyecto.",
                        "El viernes: escribes tu bitácora y entregas el proyecto a tu mentor con un Pull Request."
                    ]
                },
                {
                    "titulo": "🤖 La inteligencia artificial",
                    "texto": "La IA es una herramienta increíble, pero si le pides que haga todo por ti, no aprendes. En cada módulo verás qué puedes pedirle y qué todavía no. Al principio la usarás solo para que te explique cosas; más adelante, como copiloto. En la semana 7 tienes un módulo entero para aprender a usarla bien."
                },
                {
                    "titulo": "💾 Tu progreso",
                    "texto": "Para guardar tu progreso tienes que entrar con tu cuenta de GitHub, que crearás en esta primera semana (es tu primer reto). Cuando entres por primera vez, tu mentor aprobará tu cuenta y se desbloqueará toda la ruta. Desde ahí, todo lo que hagas se guarda en la nube y lo puedes seguir desde cualquier computador o celular."
                },
                {
                    "titulo": "✅ Antes de empezar, asegúrate de tener",
                    "lista": [
                        "Un computador con internet (Windows está perfecto).",
                        "Un cuaderno para anotar ideas y dudas.",
                        "Un horario fijo cada día para estudiar.",
                        "Ganas de construir cosas 🚀"
                    ]
                }
            ]
        },
        {
            "id": "m0-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial: espía a los programadores",
            "descripcion": "Curiosea el GitHub de dos programadores antes de aprender nada."
        },
        {
            "id": "m0-c02",
            "tipo": "articulo",
            "titulo": "¿Qué es Git? (explicado sin código)",
            "duracionMin": 6,
            "descripcion": "La idea de Git con ejemplos de la vida diaria.",
            "contenido": [
                {
                    "titulo": "😩 Un problema que seguro conoces",
                    "texto": "¿Alguna vez guardaste un trabajo del colegio como «trabajo.docx», después «trabajo_final.docx» y al final «trabajo_final_AHORA_SÍ.docx»? Y luego no sabes cuál es el bueno, o borraste algo que sí servía y ya no lo puedes recuperar. A los programadores les pasaba lo mismo… pero con miles de archivos."
                },
                {
                    "titulo": "💾 La solución: Git",
                    "texto": "Git es un programa que guarda la historia de tu proyecto. Cada vez que terminas una parte, le dices a Git: «guarda este momento». Es como los puntos de guardado de un videojuego: si algo sale mal, vuelves al último punto donde todo funcionaba. Y puedes ver todos los puntos anteriores, uno por uno."
                },
                {
                    "titulo": "📖 Tus primeras palabras de programador",
                    "lista": [
                        "Repositorio (o «repo»): la carpeta de tu proyecto con toda su historia guardada.",
                        "Commit: un punto de guardado. Siempre lleva un mensaje corto que explica qué cambiaste, por ejemplo «Agrega el menú de la página».",
                        "Rama: una copia paralela del proyecto para probar una idea sin dañar lo que ya funciona. Como jugar una partida alternativa: si sale bien, la unes a la principal; si sale mal, la borras."
                    ]
                },
                {
                    "titulo": "🤔 ¿Por qué lo usan todos los programadores?",
                    "lista": [
                        "No pierden su trabajo nunca.",
                        "Pueden trabajar muchas personas en el mismo proyecto sin pisarse.",
                        "Saben quién cambió qué, cuándo y por qué."
                    ]
                },
                {
                    "nota": "Esta semana todavía no vas a instalar Git: primero entiende la idea. La instalación viene en el siguiente módulo, «Prepara tu computador»."
                }
            ]
        },
        {
            "id": "m0-c03",
            "tipo": "video",
            "titulo": "Video: ¿qué es Git y de dónde viene?",
            "duracionMin": 11,
            "descripcion": "Brais Moure te cuenta qué es Git y su historia. Si alguna palabra no la entiendes, anótala y búscala en la clase anterior.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 196,
                "fin": 876,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            }
        },
        {
            "id": "m0-c04",
            "tipo": "articulo",
            "titulo": "¿Qué es GitHub y para qué te sirve?",
            "duracionMin": 6,
            "descripcion": "La diferencia entre Git y GitHub, y por qué GitHub es tu futuro portafolio.",
            "contenido": [
                {
                    "titulo": "☁️ Git y GitHub no son lo mismo",
                    "texto": "Git es el programa que guarda la historia de tu proyecto en TU computador. GitHub es una página web donde subes esos proyectos a internet. Piénsalo así: Git son las fotos que guardas en tu celular y GitHub es como Google Fotos: una copia en la nube que no se pierde si se te daña el celular y que puedes compartir con quien quieras."
                },
                {
                    "titulo": "💼 GitHub es tu hoja de vida de programador",
                    "texto": "Las empresas miran el GitHub de los programadores para ver qué saben hacer, igual que un entrenador mira los videos de un jugador antes de ficharlo. Todo lo que construyas en esta ruta va a quedar en tu GitHub. Cuando termines, vas a tener un portafolio real."
                },
                {
                    "titulo": "👥 También es una red social de programadores",
                    "texto": "En GitHub puedes seguir a otros programadores, ver el código de sus proyectos (como hiciste en el reto), darles una estrella ⭐ a los que te gustan y aprender de cómo trabajan."
                },
                {
                    "titulo": "📖 Más palabras nuevas",
                    "lista": [
                        "Perfil: tu página en GitHub (github.com/tu-usuario).",
                        "README: el archivo que explica de qué trata un proyecto. Es lo primero que ve la gente.",
                        "Pull Request (PR): una forma de decir «revisa mis cambios antes de unirlos al proyecto». Así le vas a entregar tus proyectos a tu mentor: él los revisa línea por línea, como en un equipo de desarrollo de verdad."
                    ]
                },
                {
                    "nota": "A esta plataforma entras con tu cuenta de GitHub. Por eso crearla es tu primer gran paso."
                }
            ]
        },
        {
            "id": "m0-c05",
            "tipo": "video",
            "titulo": "Video: introducción a GitHub",
            "duracionMin": 8,
            "descripcion": "Un recorrido por GitHub para que lo reconozcas cuando crees tu cuenta.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 8547,
                "fin": 9039,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            }
        },
        {
            "id": "m0-c06",
            "tipo": "articulo",
            "titulo": "Crea tu cuenta de GitHub paso a paso",
            "duracionMin": 15,
            "descripcion": "Todo el proceso, con consejos para elegir tu usuario y proteger tu cuenta.",
            "contenido": [
                {
                    "titulo": "✋ Antes de empezar",
                    "lista": [
                        "Necesitas un correo electrónico tuyo, que revises a menudo.",
                        "GitHub exige tener al menos 13 años para crear una cuenta.",
                        "Si es tu primera cuenta en una página así, hazlo con un adulto de tu casa al lado."
                    ]
                },
                {
                    "titulo": "🏷️ Elige bien tu nombre de usuario",
                    "texto": "Va a ser tu nombre público de programador y vas a usarlo durante años: piénsalo bien. Algunas ideas: tu nombre y apellido juntos (juanperez), tu nombre con «dev» (juan-dev) o un apodo que no te dé pena mostrarle a una empresa. Evita años de nacimiento, palabras feas y cosas como «xXjuanchoXx».",
                    "lista": [
                        "✅ Bien: salomon-dev, salomongomez, salo-codes",
                        "❌ Mal: salomon2011, elmasduro_xd, asdfgh123"
                    ]
                },
                {
                    "titulo": "🪜 Paso a paso",
                    "pasos": [
                        "Entra a github.com y haz clic en «Sign up» (registrarse).",
                        "Escribe tu correo y haz clic en «Continue».",
                        "Crea una contraseña larga que NO uses en ninguna otra página. GitHub te avisa si no es lo bastante segura.",
                        "Escribe tu nombre de usuario. Si sale en rojo, ya está ocupado: prueba otra variante.",
                        "Resuelve el pequeño juego de verificación (sirve para comprobar que eres una persona y no un robot).",
                        "Revisa tu correo: te llega un código. Cópialo en GitHub.",
                        "Si te hace preguntas sobre cómo vas a usar GitHub, puedes saltarlas. Elige siempre el plan «Free» (gratis)."
                    ]
                },
                {
                    "titulo": "🔐 Protege tu cuenta",
                    "lista": [
                        "Activa la verificación en dos pasos (2FA): Settings → Password and authentication. Así, aunque alguien adivine tu contraseña, no puede entrar sin tu celular.",
                        "Guarda los códigos de recuperación (recovery codes) en un lugar seguro, con ayuda de un adulto. Sirven si pierdes el celular.",
                        "Nunca compartas tu contraseña ni tus códigos con nadie: ni con amigos, ni con tu mentor, ni con una IA."
                    ]
                },
                {
                    "titulo": "🙈 Cuida tu privacidad",
                    "texto": "Tu perfil de GitHub es público: lo puede ver cualquier persona en internet. No pongas tu edad, el nombre de tu colegio, tu dirección ni tu número de teléfono. Puedes usar un avatar o un dibujo en vez de tu foto. Tu nombre y tu ciudad están bien si quieres ponerlos."
                },
                {
                    "titulo": "🔓 Último paso: entra a la plataforma",
                    "texto": "Vuelve a esta página, haz clic en «Entrar con GitHub» (arriba) y acepta. Después avísale a tu mentor para que apruebe tu cuenta: en cuanto lo haga, se desbloquea toda la ruta."
                }
            ]
        },
        {
            "id": "m0-c07",
            "tipo": "video",
            "titulo": "Video: escribir en Markdown",
            "duracionMin": 4,
            "descripcion": "El «idioma» con el que vas a escribir tu README de perfil.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 14214,
                "fin": 14437,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            }
        },
        {
            "id": "m0-c08",
            "tipo": "curso",
            "titulo": "Curso interactivo: Introduction to GitHub",
            "enlace": "https://github.com/skills/introduction-to-github",
            "autor": "GitHub Skills",
            "duracionMin": 60,
            "descripcion": "Tu primera rama, commit y Pull Request, guiados por un bot (en inglés).",
            "opcional": true
        },
        {
            "id": "m0-c09",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Cuenta, perfil y Markdown, todo desde el navegador."
        },
        {
            "id": "m0-c10",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto: tu perfil de programador",
            "descripcion": "Tu README de perfil, hecho desde la web de GitHub."
        },
        {
            "id": "m0-c11",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m0-c12",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m0-c13",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m0e": [
        {
            "id": "m0e-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial: la caja de herramientas",
            "descripcion": "¿Qué programas crees que necesita un programador web?"
        },
        {
            "id": "m0e-c02",
            "tipo": "articulo",
            "titulo": "Tu caja de herramientas de programador",
            "duracionMin": 6,
            "descripcion": "Qué vas a instalar y para qué sirve cada cosa.",
            "contenido": [
                {
                    "texto": "Para hacer páginas web vas a usar cuatro herramientas. Todas son gratis y las usan los programadores profesionales."
                },
                {
                    "titulo": "🧰 Las cuatro herramientas",
                    "lista": [
                        "Visual Studio Code (VS Code): el editor donde escribes el código. Es como Word, pero para programar: te pinta el código de colores y te avisa cuando algo está mal.",
                        "Git: el programa de los puntos de guardado que conociste en el módulo anterior. Ahora lo vas a tener en tu computador.",
                        "Node.js: un «motor» para ejecutar JavaScript fuera del navegador. Lo vas a necesitar al final de la ruta, con React.",
                        "Google Chrome: el navegador donde ves tus páginas. Tiene una lupa secreta (la tecla F12) para ver y probar el código de cualquier página."
                    ]
                },
                {
                    "titulo": "⌨️ ¿Y qué es la terminal?",
                    "texto": "La terminal es una ventana donde le das órdenes al computador escribiendo, en vez de hacer clic. Al principio da un poco de miedo, pero es solo texto: escribes una orden, pulsas Enter y el computador responde. Con Git viene una terminal llamada Git Bash, y es la que vas a usar."
                },
                {
                    "nota": "Instala las cosas en el orden de las clases. Si algo falla, no te frustres: los errores de instalación le pasan a todo el mundo. Toma una captura y pregúntale a tu mentor."
                }
            ]
        },
        {
            "id": "m0e-c03",
            "tipo": "articulo",
            "titulo": "Instala Visual Studio Code",
            "duracionMin": 15,
            "descripcion": "La instalación y las extensiones que vas a usar toda la ruta.",
            "contenido": [
                {
                    "titulo": "🪜 Paso a paso",
                    "pasos": [
                        "Entra a code.visualstudio.com y descarga la versión para Windows.",
                        "Abre el instalador y acepta el acuerdo de licencia.",
                        "En la pantalla «Seleccione las tareas adicionales», marca TODAS las casillas, sobre todo «Agregar a PATH» y las dos de «Abrir con Code».",
                        "Termina la instalación y abre VS Code."
                    ]
                },
                {
                    "titulo": "🧩 Instala las extensiones",
                    "texto": "Las extensiones son como apps dentro de VS Code. Haz clic en el icono de los cuatro cuadritos (barra de la izquierda), busca cada una por su nombre y pulsa «Install»:",
                    "lista": [
                        "Spanish Language Pack: pone VS Code en español (después te pide reiniciarlo).",
                        "Live Server: abre tu página en el navegador y la actualiza sola cada vez que guardas.",
                        "Prettier - Code formatter: ordena tu código para que se vea limpio.",
                        "Error Lens: te muestra los errores al lado de la línea donde están."
                    ]
                },
                {
                    "nota": "Instala solo extensiones con muchas descargas y de autores conocidos. Una extensión puede leer tus archivos, así que no instales cualquier cosa."
                }
            ]
        },
        {
            "id": "m0e-c04",
            "tipo": "video",
            "titulo": "Video: instalar Git",
            "duracionMin": 9,
            "descripcion": "Brais lo instala en varios sistemas: tú fíjate en la parte de Windows. Antes de empezar, lee las opciones importantes de la siguiente clase.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 876,
                "fin": 1441,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            }
        },
        {
            "id": "m0e-c05",
            "tipo": "articulo",
            "titulo": "Git en Windows: las opciones que importan",
            "duracionMin": 5,
            "descripcion": "El instalador de Git hace muchas preguntas. Solo dos importan.",
            "contenido": [
                {
                    "texto": "Descarga Git desde git-scm.com. El instalador te va a mostrar muchas pantallas con opciones raras. Tranquilo: deja todo como viene y solo cambia estas dos:"
                },
                {
                    "titulo": "⚙️ Las dos opciones",
                    "pasos": [
                        "«Choosing the default editor used by Git»: elige «Use Visual Studio Code as Git's default editor». Si dejas el que viene (Vim), te puedes quedar atrapado en una pantalla negra de la que es difícil salir.",
                        "«Adjusting the name of the initial branch»: elige «Override the default branch name» y escribe main. Es el nombre que usa GitHub para la rama principal."
                    ]
                },
                {
                    "titulo": "🧪 Comprueba que quedó instalado",
                    "texto": "Busca «Git Bash» en el menú de inicio de Windows y ábrelo. Escribe git --version y pulsa Enter. Si responde algo como «git version 2.x.x», ¡listo!"
                },
                {
                    "nota": "¿Te quedaste atrapado en Vim (pantalla negra con ~ a la izquierda)? Pulsa Esc, escribe :q! y pulsa Enter."
                }
            ]
        },
        {
            "id": "m0e-c06",
            "tipo": "video",
            "titulo": "Video: configurar Git",
            "duracionMin": 7,
            "descripcion": "Le dices a Git tu nombre y tu correo. Usa el MISMO correo de tu cuenta de GitHub.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 1814,
                "fin": 2208,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            }
        },
        {
            "id": "m0e-c07",
            "tipo": "articulo",
            "titulo": "Instala Node.js y prepara Chrome",
            "duracionMin": 10,
            "descripcion": "Las dos últimas herramientas.",
            "contenido": [
                {
                    "titulo": "🟢 Node.js",
                    "pasos": [
                        "Entra a nodejs.org.",
                        "Descarga la versión que dice LTS (es la estable). No descargues la «Current».",
                        "Instálala dejando todas las opciones como vienen.",
                        "Cierra Git Bash, ábrelo otra vez y escribe node --version para comprobarlo."
                    ]
                },
                {
                    "titulo": "🔎 Chrome y su lupa secreta",
                    "texto": "Si no tienes Chrome, descárgalo desde google.com/chrome. Después abre cualquier página y pulsa F12: se abre un panel con el código de la página. Se llaman «herramientas de desarrollador» (DevTools) y las vas a usar todos los días. No te preocupes si ahora no entiendes nada de lo que ves."
                }
            ]
        },
        {
            "id": "m0e-c08",
            "tipo": "articulo",
            "titulo": "La terminal sin miedo",
            "duracionMin": 8,
            "descripcion": "Tus primeros comandos y cómo no perderte.",
            "contenido": [
                {
                    "texto": "Abre Git Bash. Vas a ver una línea con tu usuario y el símbolo $. Ahí escribes las órdenes (comandos) y pulsas Enter."
                },
                {
                    "titulo": "⌨️ Tus primeros comandos",
                    "lista": [
                        "git --version → ¿qué versión de Git tengo?",
                        "node --version → ¿qué versión de Node.js tengo?",
                        "code --version → ¿qué versión de VS Code tengo?",
                        "pwd → ¿en qué carpeta estoy ahora?",
                        "ls → ¿qué hay en esta carpeta?",
                        "cd Documents → entra a la carpeta Documentos."
                    ]
                },
                {
                    "titulo": "💡 Trucos que te van a salvar",
                    "lista": [
                        "Para pegar texto en Git Bash: clic derecho → Paste, o Shift+Insert. (Ctrl+V no siempre funciona.)",
                        "Con la flecha ↑ del teclado repites el último comando.",
                        "La tecla Tab completa los nombres de carpetas y archivos.",
                        "Si algo se queda «pegado», pulsa Ctrl+C para cancelarlo.",
                        "Si sale una lista larga con «:» abajo, pulsa q para salir."
                    ]
                },
                {
                    "nota": "Nunca ejecutes un comando que no entiendes, aunque te lo dé una IA o lo veas en internet."
                }
            ]
        },
        {
            "id": "m0e-c09",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Comprueba que todo funciona y crea tu primera página."
        },
        {
            "id": "m0e-c10",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto: tu entorno listo",
            "descripcion": "Demuéstrale a tu mentor que tu computador está listo."
        },
        {
            "id": "m0e-c11",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m0e-c12",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m0e-c13",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m1": [
        {
            "id": "m1-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m1-c02",
            "tipo": "video",
            "titulo": "La terminal: comandos básicos",
            "descripcion": "cd, ls, mkdir… lo justo para moverte sin el mouse.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 1441,
                "fin": 1814,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 6
        },
        {
            "id": "m1-c03",
            "tipo": "video",
            "titulo": "git init, ramas, git add y git commit",
            "descripcion": "Crear un repositorio y guardar tus primeros cambios.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 2208,
                "fin": 3207,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 17
        },
        {
            "id": "m1-c04",
            "tipo": "video",
            "titulo": "git log y git status",
            "descripcion": "Ver el historial y el estado de tus archivos.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 3207,
                "fin": 3468,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 4
        },
        {
            "id": "m1-c05",
            "tipo": "video",
            "titulo": "Viajar en el tiempo: git checkout y git reset",
            "descripcion": "La clave para resolver el reto de la máquina del tiempo.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 3468,
                "fin": 3782,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 5
        },
        {
            "id": "m1-c06",
            "tipo": "video",
            "titulo": "El archivo .gitignore",
            "descripcion": "Qué NO debe subirse nunca a un repositorio.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 3905,
                "fin": 4145,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 4
        },
        {
            "id": "m1-c07",
            "tipo": "video",
            "titulo": "git diff: ver qué cambió",
            "descripcion": "Revisar tus cambios antes de hacer commit.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 4145,
                "fin": 4314,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 3
        },
        {
            "id": "m1-c08",
            "tipo": "video",
            "titulo": "Ramas: git branch, git switch y git merge",
            "descripcion": "Trabajar en universos paralelos y unirlos.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 5857,
                "fin": 6870,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 17
        },
        {
            "id": "m1-c09",
            "tipo": "video",
            "titulo": "Resolver conflictos",
            "descripcion": "Qué hacer cuando Git no sabe qué versión elegir.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 6870,
                "fin": 7423,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 9
        },
        {
            "id": "m1-c10",
            "tipo": "juego",
            "titulo": "Learn Git Branching",
            "enlace": "https://learngitbranching.js.org/",
            "autor": "Proyecto de código abierto",
            "duracionMin": 45,
            "descripcion": "Practica las ramas jugando: niveles de Introducción (elige español en el menú)."
        },
        {
            "id": "m1-c11",
            "tipo": "video",
            "titulo": "Local y remoto",
            "descripcion": "La diferencia entre tu computador y GitHub.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 9761,
                "fin": 10053,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 5
        },
        {
            "id": "m1-c12",
            "tipo": "video",
            "titulo": "Subir un proyecto a GitHub",
            "descripcion": "Crear el repositorio, git remote y el primer push.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 10845,
                "fin": 11492,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 11
        },
        {
            "id": "m1-c13",
            "tipo": "video",
            "titulo": "git fetch, git pull, git clone y git push",
            "descripcion": "Sincronizar tu trabajo con GitHub.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 11492,
                "fin": 12092,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 10
        },
        {
            "id": "m1-c14",
            "tipo": "video",
            "titulo": "Flujo colaborativo y Pull Requests",
            "descripcion": "Así vas a entregarle cada proyecto a tu mentor.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 12422,
                "fin": 12930,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 8
        },
        {
            "id": "m1-c15",
            "tipo": "video",
            "titulo": "GitHub Pages",
            "descripcion": "Publicar tu página web gratis desde un repositorio.",
            "video": {
                "plataforma": "youtube",
                "id": "3GymExBkKjE",
                "inicio": 18006,
                "fin": 18263,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-git"
            },
            "duracionMin": 4
        },
        {
            "id": "m1-c16",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m1-c17",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m1-c18",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m1-c19",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m1-c20",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m2": [
        {
            "id": "m2-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m2-c02",
            "tipo": "video",
            "titulo": "Curso de HTML desde cero",
            "descripcion": "La parte de HTML del curso: estructura, textos, imágenes, enlaces, listas, formularios y el head. Son unas 2 horas: repártelas en varios días.",
            "video": {
                "plataforma": "youtube",
                "id": "XqFR2lqBYPs",
                "inicio": 0,
                "fin": 7762,
                "autor": "freeCodeCamp en Español",
                "fuente": "https://www.freecodecamp.org/espanol/news/aprende-html-y-css-curso-desde-cero/"
            },
            "duracionMin": 129
        },
        {
            "id": "m2-c03",
            "tipo": "documentacion",
            "titulo": "Aprende HTML (MDN)",
            "enlace": "https://developer.mozilla.org/es/learn/html",
            "autor": "MDN Web Docs",
            "duracionMin": 30,
            "descripcion": "Tu diccionario de HTML: consúltalo cada vez que dudes de una etiqueta."
        },
        {
            "id": "m2-c04",
            "tipo": "documentacion",
            "titulo": "Validador de HTML del W3C",
            "enlace": "https://validator.w3.org/",
            "autor": "W3C",
            "duracionMin": 10,
            "descripcion": "Pasa por aquí cada página antes de entregarla."
        },
        {
            "id": "m2-c05",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m2-c06",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m2-c07",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m2-c08",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m2-c09",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m3": [
        {
            "id": "m3-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m3-c02",
            "tipo": "video",
            "titulo": "Curso de CSS desde cero",
            "descripcion": "La parte de CSS del curso: selectores, fuentes, caja, unidades, colores y variables. Son unas 3 horas: repártelas entre las dos semanas.",
            "video": {
                "plataforma": "youtube",
                "id": "XqFR2lqBYPs",
                "inicio": 7762,
                "fin": 18909,
                "autor": "freeCodeCamp en Español",
                "fuente": "https://www.freecodecamp.org/espanol/news/aprende-html-y-css-curso-desde-cero/"
            },
            "duracionMin": 186
        },
        {
            "id": "m3-c03",
            "tipo": "juego",
            "titulo": "Flexbox Froggy",
            "enlace": "https://flexboxfroggy.com/#es",
            "autor": "Codepip",
            "duracionMin": 60,
            "descripcion": "24 niveles para dominar Flexbox."
        },
        {
            "id": "m3-c04",
            "tipo": "juego",
            "titulo": "Grid Garden",
            "enlace": "https://cssgridgarden.com/#es",
            "autor": "Codepip",
            "duracionMin": 60,
            "descripcion": "28 niveles para dominar CSS Grid."
        },
        {
            "id": "m3-c05",
            "tipo": "documentacion",
            "titulo": "Aprende CSS (web.dev)",
            "enlace": "https://web.dev/learn/css?hl=es",
            "autor": "web.dev (Google)",
            "duracionMin": 30,
            "descripcion": "Consulta por temas: Flexbox, Grid, responsive…"
        },
        {
            "id": "m3-c06",
            "tipo": "juego",
            "titulo": "CSS Diner",
            "enlace": "https://cssdiner.com/",
            "autor": "Proyecto de código abierto",
            "duracionMin": 45,
            "descripcion": "Practica selectores (en inglés).",
            "opcional": true
        },
        {
            "id": "m3-c07",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m3-c08",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m3-c09",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m3-c10",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m3-c11",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m4": [
        {
            "id": "m4-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m4-c02",
            "tipo": "video",
            "titulo": "Hola mundo y buenas prácticas",
            "descripcion": "Tu primer programa y cómo escribir código ordenado.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 2311,
                "fin": 3049,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 12
        },
        {
            "id": "m4-c03",
            "tipo": "video",
            "titulo": "Variables",
            "descripcion": "let, const y por qué ya no usamos var.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 3049,
                "fin": 3599,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 9
        },
        {
            "id": "m4-c04",
            "tipo": "video",
            "titulo": "Tipos de datos",
            "descripcion": "Strings, números, booleanos, null y undefined.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 3599,
                "fin": 4733,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 19
        },
        {
            "id": "m4-c05",
            "tipo": "video",
            "titulo": "Operadores",
            "descripcion": "Aritméticos, de comparación y lógicos (=== vs ==).",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 4937,
                "fin": 6458,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 25
        },
        {
            "id": "m4-c06",
            "tipo": "video",
            "titulo": "Strings",
            "descripcion": "Trabajar con textos y template literals.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 6565,
                "fin": 7226,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 11
        },
        {
            "id": "m4-c07",
            "tipo": "video",
            "titulo": "Condicionales",
            "descripcion": "if, else y switch: tomar decisiones.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 7277,
                "fin": 8652,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 23
        },
        {
            "id": "m4-c08",
            "tipo": "video",
            "titulo": "Arrays",
            "descripcion": "Listas de datos y sus métodos básicos.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 8741,
                "fin": 9952,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 20
        },
        {
            "id": "m4-c09",
            "tipo": "video",
            "titulo": "Bucles",
            "descripcion": "for, while y for…of: repetir sin copiar y pegar.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 11575,
                "fin": 12732,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 19
        },
        {
            "id": "m4-c10",
            "tipo": "video",
            "titulo": "Funciones",
            "descripcion": "Dividir los problemas en piezas reutilizables.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 12829,
                "fin": 14146,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 22
        },
        {
            "id": "m4-c11",
            "tipo": "video",
            "titulo": "Objetos",
            "descripcion": "Agrupar datos relacionados: { nombre, ciudad, puntos }.",
            "video": {
                "plataforma": "youtube",
                "id": "1glVfFxj8a4",
                "inicio": 14229,
                "fin": 15675,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 24
        },
        {
            "id": "m4-c12",
            "tipo": "video",
            "titulo": "Funciones flecha",
            "descripcion": "La forma corta de escribir funciones (la vas a ver en todas partes).",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 782,
                "fin": 1278,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 8
        },
        {
            "id": "m4-c13",
            "tipo": "video",
            "titulo": "Métodos de arrays: map, filter y reduce",
            "descripcion": "Las herramientas para el ejercicio de los equipos.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 4411,
                "fin": 5244,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 14
        },
        {
            "id": "m4-c14",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m4-c15",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m4-c16",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m4-c17",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m4-c18",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m5": [
        {
            "id": "m5-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m5-c02",
            "tipo": "video",
            "titulo": "Qué es el DOM y cómo seleccionar elementos",
            "descripcion": "La estructura de la página y querySelector.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 18822,
                "fin": 19792,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 16
        },
        {
            "id": "m5-c03",
            "tipo": "video",
            "titulo": "Modificar elementos y atributos",
            "descripcion": "Cambiar textos, atributos y propiedades.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 19792,
                "fin": 20326,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 9
        },
        {
            "id": "m5-c04",
            "tipo": "video",
            "titulo": "Trabajar con clases CSS",
            "descripcion": "classList: la forma limpia de cambiar estilos.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 20326,
                "fin": 20787,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 8
        },
        {
            "id": "m5-c05",
            "tipo": "video",
            "titulo": "Crear y eliminar elementos",
            "descripcion": "createElement, append y remove.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 20787,
                "fin": 21377,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 10
        },
        {
            "id": "m5-c06",
            "tipo": "video",
            "titulo": "Eventos",
            "descripcion": "addEventListener: reaccionar a lo que hace el usuario.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 21377,
                "fin": 21754,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 6
        },
        {
            "id": "m5-c07",
            "tipo": "video",
            "titulo": "Ejemplo: lista de tareas",
            "descripcion": "Todo junto en un mini proyecto (muy parecido a tu ejercicio 3).",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 22342,
                "fin": 23010,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 11
        },
        {
            "id": "m5-c08",
            "tipo": "video",
            "titulo": "Promesas y async/await",
            "descripcion": "Cómo esperar algo que tarda (como una respuesta de internet).",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 13349,
                "fin": 14558,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 20
        },
        {
            "id": "m5-c09",
            "tipo": "video",
            "titulo": "Qué es una API y una API REST",
            "descripcion": "APIs, métodos HTTP y códigos de respuesta.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 14777,
                "fin": 15477,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 12
        },
        {
            "id": "m5-c10",
            "tipo": "video",
            "titulo": "Pedir datos con fetch (GET y async/await)",
            "descripcion": "Lo que necesitas para tu app del clima o tu Pokédex.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 15477,
                "fin": 16626,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 19
        },
        {
            "id": "m5-c11",
            "tipo": "video",
            "titulo": "Manejo de errores en APIs",
            "descripcion": "Qué hacer cuando internet falla.",
            "video": {
                "plataforma": "youtube",
                "id": "iJvLAZ8MJ2E",
                "inicio": 17325,
                "fin": 17619,
                "autor": "MoureDev (Brais Moure)",
                "fuente": "https://github.com/mouredev/hello-javascript"
            },
            "duracionMin": 5
        },
        {
            "id": "m5-c12",
            "tipo": "documentacion",
            "titulo": "Open-Meteo: API del clima",
            "enlace": "https://open-meteo.com/",
            "autor": "Open-Meteo",
            "duracionMin": 15,
            "descripcion": "Gratis y sin clave. Documentación para tu proyecto (en inglés)."
        },
        {
            "id": "m5-c13",
            "tipo": "documentacion",
            "titulo": "PokéAPI",
            "enlace": "https://pokeapi.co/",
            "autor": "PokéAPI",
            "duracionMin": 15,
            "descripcion": "Alternativa para tu proyecto: datos de Pokémon (en inglés).",
            "opcional": true
        },
        {
            "id": "m5-c14",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m5-c15",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m5-c16",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m5-c17",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m5-c18",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m6": [
        {
            "id": "m6-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m6-c02",
            "tipo": "lectura",
            "titulo": "¿Qué es un LLM? Cómo funciona",
            "enlace": "https://platzi.com/blog/que-es-un-llm/",
            "autor": "Platzi (blog)",
            "duracionMin": 20,
            "descripcion": "Qué hay dentro de ChatGPT, Gemini o Claude, explicado paso a paso."
        },
        {
            "id": "m6-c03",
            "tipo": "video-enlace",
            "titulo": "Canal de DotCSV",
            "enlace": "https://www.youtube.com/@DotCSV",
            "autor": "DotCSV (Carlos Santana)",
            "duracionMin": 20,
            "descripcion": "Divulgación de IA en español: busca sus videos sobre cómo funciona ChatGPT."
        },
        {
            "id": "m6-c04",
            "tipo": "lectura",
            "titulo": "Buenas prácticas para escribir prompts",
            "enlace": "https://platform.claude.com/docs/es/build-with-claude/prompt-engineering/overview",
            "autor": "Anthropic",
            "duracionMin": 30,
            "descripcion": "Lectura técnica: quédate con las ideas principales.",
            "opcional": true
        },
        {
            "id": "m6-c05",
            "tipo": "curso",
            "titulo": "Elements of AI",
            "enlace": "https://www.elementsofai.com/",
            "autor": "Universidad de Helsinki",
            "duracionMin": 60,
            "descripcion": "Curso gratuito con versión en español: capítulos 1 y 2.",
            "opcional": true
        },
        {
            "id": "m6-c06",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m6-c07",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m6-c08",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m6-c09",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m6-c10",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ],
    "m7": [
        {
            "id": "m7-c01",
            "tipo": "seccion",
            "seccion": "reto",
            "titulo": "Reto inicial",
            "descripcion": "Intenta resolverlo antes de ver los videos."
        },
        {
            "id": "m7-c02",
            "tipo": "video",
            "titulo": "¿Qué es React? Desde cero (JSX y props)",
            "descripcion": "Primera clase del curso de React: componentes, JSX y props.",
            "video": {
                "plataforma": "youtube",
                "id": "7iobxzd_2wY",
                "inicio": 0,
                "fin": null,
                "autor": "midudev (Miguel Ángel Durán)",
                "fuente": "https://cursoreact.dev/"
            }
        },
        {
            "id": "m7-c03",
            "tipo": "video",
            "titulo": "Eventos, estados y efectos",
            "descripcion": "useState, useEffect y eventos: lo que necesitas para tu proyecto final.",
            "video": {
                "plataforma": "youtube",
                "id": "qkzcjwnueLA",
                "inicio": 0,
                "fin": null,
                "autor": "midudev (Miguel Ángel Durán)",
                "fuente": "https://cursoreact.dev/"
            }
        },
        {
            "id": "m7-c04",
            "tipo": "documentacion",
            "titulo": "Inicio rápido de React",
            "enlace": "https://es.react.dev/learn",
            "autor": "React (Meta)",
            "duracionMin": 60,
            "descripcion": "La documentación oficial en español. Léela entera."
        },
        {
            "id": "m7-c05",
            "tipo": "documentacion",
            "titulo": "Pensar en React",
            "enlace": "https://es.react.dev/learn/thinking-in-react",
            "autor": "React (Meta)",
            "duracionMin": 30,
            "descripcion": "Cómo dividir una interfaz en componentes."
        },
        {
            "id": "m7-c06",
            "tipo": "documentacion",
            "titulo": "Empezar con Vite",
            "enlace": "https://vite.dev/guide/",
            "autor": "Vite",
            "duracionMin": 15,
            "descripcion": "Crear tu proyecto de React (en inglés).",
            "opcional": true
        },
        {
            "id": "m7-c07",
            "tipo": "seccion",
            "seccion": "practica",
            "titulo": "Practica",
            "descripcion": "Ejercicios de menos a más dificultad."
        },
        {
            "id": "m7-c08",
            "tipo": "seccion",
            "seccion": "construye",
            "titulo": "Proyecto del módulo",
            "descripcion": "Construye, publica y entrega por Pull Request."
        },
        {
            "id": "m7-c09",
            "tipo": "seccion",
            "seccion": "usoIA",
            "titulo": "La IA en este módulo",
            "descripcion": "Qué puedes pedirle a la IA y qué todavía no."
        },
        {
            "id": "m7-c10",
            "tipo": "seccion",
            "seccion": "reflexiona",
            "titulo": "Bitácora",
            "descripcion": "Reflexiona sobre lo que aprendiste."
        },
        {
            "id": "m7-c11",
            "tipo": "seccion",
            "seccion": "evalua",
            "titulo": "Autoevaluación",
            "descripcion": "Rúbrica del módulo y evaluación de tu mentor."
        }
    ]
};
