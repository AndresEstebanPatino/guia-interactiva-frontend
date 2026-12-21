# Ruta Frontend · De Git a React en 8 semanas

[![Tests](https://github.com/AndresEstebanPatino/guia-interactiva-frontend/actions/workflows/tests.yml/badge.svg)](https://github.com/AndresEstebanPatino/guia-interactiva-frontend/actions/workflows/tests.yml)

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
1. Inicia sesión con tu cuenta de GitHub con rol `mentor` y abre `mentor.html` (solo accesible para mentores; el resto de usuarios ve una pantalla de acceso restringido).
2. En el panel tienes:
   - la cola de entregas pendientes de revisar (de la más antigua a la más reciente),
   - la lista de cuentas pendientes por aprobar y el avance global de cada estudiante,
   - y por cada módulo (`m0` a `m7`), la **Guía del mentor** plegable (qué revisar, errores comunes, preguntas y soluciones de referencia leídas desde la tabla privada `contenido_mentor` de Supabase).
3. En `plantillas/` tienes las plantillas descargables listas para copiar en los repos del estudiante (`pull_request_template.md`, `bitacora-semana.md` y `README-proyecto.md`).

---

## Cómo verla en local

Desde que la guía usa inicio de sesión con GitHub y Supabase, el login necesita una URL `http://` (no funciona abriendo `index.html` con doble clic bajo `file://`):

- **Recomendado (VS Code):** abre la carpeta del proyecto en Visual Studio Code, haz clic derecho en `index.html` y elige **Open with Live Server** (`http://127.0.0.1:5500/`).
- Si solo quieres explorar `m0` sin iniciar sesión, la guía sigue mostrando un aviso amable cuando se abre en `file://`.

### Probar sin otra cuenta de GitHub
Para probar el flujo completo de estudiante (progreso, entregas, chat y evaluación) sin crear una segunda cuenta de GitHub, la guía incluye un acceso de prueba por correo y contraseña que **solo aparece en desarrollo local (`127.0.0.1` o `localhost`)** y nunca existe en GitHub Pages:

1. En **Supabase → Authentication → Providers → Email**, asegúrate de que el proveedor Email esté activado.
2. En **Supabase → Authentication → Users → Add user → Create new user**, crea un usuario de prueba (por ejemplo `salomon.prueba@ejemplo.co`) marcando **Auto Confirm User**.
3. Al crearse el usuario, el trigger genera su fila en `public.perfiles` con rol `'pendiente'`. Puedes probar la pantalla de cuenta pendiente y aprobarlo desde tu panel de mentor, o pasar su rol a `'estudiante'` en el SQL Editor (y opcionalmente ponerle `nombre = 'salomon.prueba@ejemplo.co'` para identificarlo fácilmente).
4. Abre la guía con Live Server (`http://127.0.0.1:5500/`), haz clic en **🧪 Entrar con usuario de prueba** debajo de **Entrar con GitHub** e inicia sesión con ese correo y contraseña. *(La contraseña nunca se guarda en `localStorage` ni se escribe en la consola).*

---

## Backend con Supabase y contenido privado del mentor

- El esquema de base de datos con políticas RLS vive en `supabase/schema.sql`.
- Las credenciales públicas (`url` y `publishable key`) viven en `js/config.js` (nunca pongas la `secret key` ni `service_role` en el frontend).
- Las guías y soluciones de referencia del mentor viven y se mantienen directamente en la tabla `contenido_mentor` de Supabase (solo lectura para el rol `mentor`).
- Todos los archivos privados `supabase/seed-*.sql` están ignorados por `.gitignore` para no subir soluciones al repositorio público.
- El script histórico `scripts/generar-seed-mentor.js` se conserva como referencia, pero ya no se usa para regenerar soluciones porque `data/ruta.js` ya no contiene los campos `mentor` ni `solucionMentor`.

---

## Tests automatizados y pruebas RLS

### Tests unitarios (Node.js, cero dependencias)
La guía sigue sin paso de compilación y el sitio web no carga nada de `tests/`. Para verificar datos, cálculo de progreso, sincronización offline, control de acceso, entregas, seguridad XSS y el generador del seed SQL, ejecuta:

```bash
npm test
```

Los tests corren con `node --test` y `node:assert/strict` sobre un cliente falso de Supabase (`tests/helpers/supabase-falso.js`), así que nunca tocan la base de datos real. En cada `push` y `pull_request` hacia `main`, GitHub Actions ejecuta automáticamente `.github/workflows/tests.yml`.

### Tests de seguridad de base de datos (SQL en Supabase)
Las políticas Row Level Security (RLS) y los triggers de entregas se verifican manualmente en Supabase con los archivos en `supabase/tests/`:
1. **`supabase/tests/rls.sql`**: abre **Supabase → SQL Editor → New query**, pega su contenido, haz clic en **Run** y comprueba que las **16 filas** salgan con `ok = true`.
2. **`supabase/tests/entregas.sql`**: pega su contenido en el SQL Editor, haz clic en **Run** y comprueba que las **13 filas** de la migración 002 (entregas, chat, validaciones y lecturas) salgan con `ok = true`.

*(Los archivos `.sql` no se ejecutan con `npm test` ni se automatizan contra la base de datos real).*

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
├── mentor.html                    # Panel privado del mentor (aprobaciones, revisiones y soluciones desde Supabase)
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
