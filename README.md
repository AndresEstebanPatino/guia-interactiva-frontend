# Ruta Frontend · De Git a React en 8 semanas

Guía web interactiva y 100 % estática pensada para que un estudiante colombiano de 15 años, que empieza 10.º grado en un colegio técnico con especialidad en desarrollo de software, aprenda desarrollo frontend durante sus vacaciones: **Git y GitHub, HTML semántico, CSS responsive, JavaScript, IA como copiloto e introducción a React**.

## ¿Qué hace distinta a esta guía?
- **Pedagogía activa:** cada módulo comienza con un **Reto** antes de ver los videos o la teoría.
- **Ciclo claro y repetible:** `Reto → Explora → Practica → Construye → Reflexiona → Evalúa`, con ícono y color propios para cada fase.
- **Proyectos reales en GitHub:** cada semana cierra con un proyecto entregable mediante **Pull Request** al mentor.
- **Evaluación por competencias (sin exámenes):** 8 competencias (`c1` a `c8`) evaluadas en 4 niveles (*Inicial*, *En desarrollo*, *Logrado* y *Destacado*) según evidencias reales (commits, código, despliegue y bitácora).
- **Tecnología 100 % vanilla:** solo HTML, CSS y JavaScript sin frameworks, sin `npm` y sin paso de compilación. El propio código de esta guía sirve como ejemplo legible para el estudiante (en especial `js/progreso.js` en el módulo `m5`).

---

## Cómo usarla

### Para el estudiante
1. Abre la portada (`index.html`) y revisa el **mapa de las 8 etapas** (arranca por la **Semana 0**).
2. Entra a cada módulo y haz primero el **Reto** antes de abrir los recursos de **Explora**.
3. Marca las casillas de **Visto** (recursos), **Hecho** (ejercicios) y los requisitos de **Construye**. Tu progreso se guarda automáticamente en `localStorage` bajo la clave `rutaFrontend.progreso.v1`.
4. Al cerrar cada semana:
   - Copia tu plantilla de reflexión para tu repositorio `mi-bitacora` (ver `bitacora.html`).
   - Autoevalúate en la **rúbrica** y usa el botón **"Generar resumen para mi Pull Request"** para pegarlo en GitHub.
   - Si vas a cambiar de computador o quieres compartir tu avance con tu mentor, usa **Exportar mi progreso** e **Importar progreso** en la portada.

### Para el mentor
1. Abre `mentor.html` (es un acuerdo de confianza sin contraseña): allí tienes una guía rápida de cómo revisar PRs en GitHub (*comentar una línea*, *sugerir un cambio* y *aprobar o pedir cambios*).
2. Despliega el acordeón de la semana correspondiente para ver:
   - la lista de comprobación de **qué revisar en el PR**,
   - los **errores comunes** a vigilar,
   - las **preguntas para la revisión** (para que el estudiante explique su código con sus palabras),
   - y las **soluciones de referencia (`solucionMentor`)**, guardadas en un `<details>` cerrado y nunca visibles en `modulo.html`.
3. En `plantillas/` tienes las plantillas descargables listas para copiar en los repos del estudiante (`pull_request_template.md`, `bitacora-semana.md` y `README-proyecto.md`).

---

## Cómo verla en local

Desde que la guía usa inicio de sesión con GitHub y Supabase, el login necesita una URL `http://` (no funciona abriendo `index.html` con doble clic bajo `file://`):

- **Recomendado (VS Code):** abre la carpeta del proyecto en Visual Studio Code, haz clic derecho en `index.html` y elige **Open with Live Server** (`http://127.0.0.1:5500/`).
- Si solo quieres explorar `m0` sin iniciar sesión, la guía sigue mostrando un aviso amable cuando se abre en `file://`.

---

## Backend con Supabase y contenido privado del mentor

- El esquema de base de datos con políticas RLS vive en `supabase/schema.sql`.
- Las credenciales públicas (`url` y `publishable key`) viven en `js/config.js` (nunca pongas la `secret key` ni `service_role` en el frontend).
- Las guías y soluciones de referencia del mentor viven en la tabla `contenido_mentor` de Supabase (solo lectura para el rol `mentor`).
- Para regenerar el archivo privado `supabase/seed-contenido-mentor.sql` (ignorado por `.gitignore`) desde un respaldo de `data/ruta.js` que tenga los campos `mentor` y `solucionMentor`, ejecuta:

```bash
node scripts/generar-seed-mentor.js
```

Luego pega el contenido generado en **Supabase → SQL Editor → New query → Run**.

---

## Cómo editar el contenido en `data/ruta.js`

Todo el contenido de las semanas (textos, retos, recursos, ejercicios, proyectos, rúbricas y notas del mentor) está centralizado en `data/ruta.js` dentro del objeto `window.RUTA`. No necesitas tocar el HTML ni la lógica de JavaScript para actualizar la ruta.

### Ejemplo: cómo añadir un video en la sección `explora` de un módulo
1. Abre `data/ruta.js` en VS Code y busca el módulo que quieres editar (por ejemplo, `id: "m2"`).
2. Ubica el arreglo `explora: [ ... ]`.
3. Agrega un nuevo objeto siguiendo esta estructura:

```js
{
  tipo: "video", // "video" | "curso" | "documentacion" | "lectura" | "juego"
  titulo: "Explicación visual de etiquetas semánticas en HTML5",
  autor: "Nombre del canal o autor",
  url: "PENDIENTE", // Reemplaza "PENDIENTE" por la URL real cuando la confirmes
  duracion: "18 min",
  idioma: "español",
  opcional: false,
  verificado: true // Si aún no comprobaste el enlace, usa false
}
```

4. Guarda `data/ruta.js` y recarga la página en tu navegador.
   - Si dejas `url: "PENDIENTE"`, la interfaz mostrará automáticamente la tarjeta deshabilitada con la etiqueta **"Recurso por confirmar"**.
   - Cuando pongas una URL real (`https://...`), se activará el enlace externo (`target="_blank" rel="noopener noreferrer"`) y su casilla de **"Visto"**.

---

## Cómo publicarla en GitHub Pages

Todas las rutas del proyecto son relativas (sin `/` inicial) e incluye `.nojekyll` en la raíz, así que funciona directamente en una subruta como `https://USUARIO.github.io/ruta-frontend/`:

1. Crea un repositorio público en GitHub (por ejemplo, `ruta-frontend`) y sube el contenido de esta carpeta a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Publica guía interactiva Ruta Frontend"
   git branch -M main
   git remote add origin https://github.com/USUARIO/ruta-frontend.git
   git push -u origin main
   ```
2. En GitHub, entra a **Settings → Pages** en tu repositorio.
3. En **Build and deployment → Source**, elige **Deploy from a branch**.
4. Selecciona la rama **`main`** y la carpeta **`/ (root)`**, y haz clic en **Save**.
5. Espera entre 1 y 3 minutos y abre tu enlace público: `https://USUARIO.github.io/ruta-frontend/`.

---

## Estructura de archivos

```text
.
├── .nojekyll                      # Desactiva Jekyll en GitHub Pages
├── index.html                     # Portada: mapa de 8 etapas, progreso global y exportar/importar
├── modulo.html                    # Plantilla única que renderiza ?id=m0 .. ?id=m7
├── competencias.html              # 8 competencias (c1-c8), 4 niveles y barras de promedio
├── bitacora.html                  # Guía del repo mi-bitacora, .github/ y plantillas
├── mentor.html                    # Panel del mentor con guía de PR, acordeones y solucionMentor
├── css/
│   └── estilos.css                # Cuaderno de ruta responsive (360/768/1280 px), WCAG AA y claro/oscuro
├── data/
│   └── ruta.js                    # Objeto global window.RUTA con todo el contenido
├── js/
│   ├── progreso.js                # localStorage ("rutaFrontend.progreso.v1") en try/catch + JSON
│   ├── app.js                     # Arranque, tema claro/oscuro, utilidades y vistas generales
│   └── render-modulo.js           # Render de las 9 secciones del módulo y rúbrica en tabla
├── plantillas/
│   ├── pull_request_template.md   # Plantilla para colocar en .github/ de cada repo
│   ├── bitacora-semana.md         # Plantilla semanal para el repo mi-bitacora
│   └── README-proyecto.md         # Modelo de README para los proyectos del estudiante
└── README.md
```
