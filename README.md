# 🧰 Personal Tools

> Colección de mini webs para cosas del día a día. Sin frameworks, sin complicaciones — HTML, CSS y JS puro.

---

## 📖 Descripción

Una colección de herramientas que fui armando para resolver problemas concretos del día a día. Cada una vive en su propia carpeta y se abre directo en el navegador, sin build tools ni dependencias. Si agrego algo nuevo, lo registro en el dashboard y aparece solo.

---

## ✨ Herramientas

### 🏠 Dashboard
La página de inicio. Muestra todas las herramientas disponibles en formato de tarjetas, con un reloj en vivo y accesos rápidos en la barra inferior.

### ⚽ Partidos de Fútbol (`/partidos-futbol`)
Para organizar las pichangas con los amigos. Una tabla con todos los jugadores donde marcás quién confirmó asistencia (sí/no) y cómo pagó (transferencia, efectivo o no pagado), con un resumen de confirmados y deudores. Con los confirmados se gira la ruleta y se arman dos equipos parejos: misma cantidad de jugadores, un arquero por lado si hay dos y promedios de valoración lo más cercanos posible. Jugadores, valoración, asistencia y pagos se guardan en el `localStorage` del navegador; "Nuevo partido" limpia asistencia y pagos pero conserva la lista y las valoraciones.

### 💸 Dividir Gastos (`/dividir-gastos`)
Para repartir los gastos de una juntada o un viaje. Cargás las personas y cada gasto (qué fue, cuánto, quién pagó y entre quiénes se divide) y muestra cuánto puso y cuánto le tocaba a cada uno, más la lista **más corta posible** de transferencias para quedar a mano (búsqueda exacta por subgrupos que suman cero). Se copia el resumen para WhatsApp o se comparte la juntada entera con un link (los datos viajan en el `#hash`, no pasan por ningún servidor). Es un **único archivo HTML** autocontenido; se guarda en el `localStorage`.

### 🛒 Ganancia Picker (`/ganancia-picker`)
Calculadora de ingresos para dos trabajos: **picker** de supermercado (pago por pedido normal o bipicking más un valor por SKU, distinto los domingos, y un bono por pedido opcional para fechas especiales; cada pedido guarda el precio con que se anotó, así que cambiar las tarifas no altera los registros anteriores) y **promotora** (pago fijo por día, con calendario para marcar los días trabajados). La vista del mes separa cada trabajo y suma el total, con bruto, retención del SII (15,25 %) y líquido, barras por día y un resumen para copiar. Mantiene su propio diseño (blanco y negro con menta y azul), no el de `shared.css`. Se anota primero en el `localStorage` y, con sesión iniciada (colección `users`), se sincroniza con PocketBase: cada usuario ve solo lo suyo. Las colecciones `ganancia_dias` y `ganancia_ajustes` se crean con la migración de `ganancia-picker/pb_migrations/` o pegando `colecciones.json` en *Settings → Import collections* del panel. Trae además un detalle para ella: una frase distinta cada día bajo la ganancia del día y un sobre con una nota del mes en el resumen mensual; las frases, las notas y la firma se editan en `ganancia-picker/frases.js`.

### 🛡️ Camino a Doomsday (`/doomsday-timeline`)
Orden cronológico interno de todo el UCM (pelis, series y especiales, más los universos aparte de Fox/Sony y las animaciones) para llegar a *Avengers: Doomsday* sin perderte nada. Tiene checklist con avance guardado en el navegador, filtros por prioridad (esencial / recomendado / opcional) y una cuenta regresiva en vivo al estreno.


### 📡 Monitor (`/server-monitor`)
Panel del servidor casero **PhoneBox** (Poco X3 Pro con Linux Nura + PocketBase, publicado con Cloudflare Tunnel en `https://api.matiudev.cl`). Sin login muestra si el servidor está arriba, con latencia e historial de 7 días y aviso tras fallos seguidos. Con login de superusuario muestra logs, accesos fallidos, revisión de seguridad, colecciones, backups y la tarjeta **Teléfono**: batería, temperatura de batería y CPU, RAM, disco, carga y el estado de los servicios del servidor (base de datos, notificaciones PWA y acceso externo). La sesión de admin vive solo en `sessionStorage`.

La tarjeta Teléfono necesita el hook `server-monitor/pb_hooks/monitor.pb.js` instalado en `/var/lib/pocketbase/pb_hooks/` del servidor (lee `/sys` y `/proc` de Linux; la ruta es `GET /api/monitor/device`, solo superusuarios). Hasta diciembre de 2026 el servidor era Termux + ngrok y el hook usaba Termux:API; esa versión quedó en el historial de git.

---

## 🗂️ Estructura

```
personal-tools/
├── index.html          # Dashboard principal
├── main.js             # Registro de herramientas
├── styles.css          # Estilos del dashboard
├── config.js           # URL del servidor PocketBase (única fuente)
├── shared.css          # Diseño base: tokens, cabecera y componentes comunes
├── _template/          # Punto de partida para nuevas apps
│   ├── index.html
│   └── styles.css
├── partidos-futbol/    # + css/ (estilos por sección)
├── dividir-gastos/     # un solo index.html autocontenido
├── ganancia-picker/    # diseño propio + sync.js + pb_migrations/
├── doomsday-timeline/
└── server-monitor/     # + js/
```

### Apps con varios archivos

Monitor está partido en varios archivos de ~20–180 líneas dentro de `js/`, uno por responsabilidad (cálculos, render, eventos, sincronización, etc.). Partidos divide sus estilos en `css/`. No usan módulos ni build: son scripts normales que comparten el scope global, así que **el orden de los `<script>` en el `index.html` importa**. `main.js` solo contiene el arranque y se carga al final.

### `config.js`

Define `PB_URL`, la dirección del servidor PocketBase que usan Doomsday, Ganancia Picker y Monitor: `https://api.matiudev.cl`. Si cambia, se edita solo ahí. Las apps que lo usan lo cargan con `<script src="../config.js">` antes de su `main.js`.

### `shared.css`

El dashboard y todas las apps comparten el diseño **panel de instrumentos industrial** (grafito + arena + rojo señal). `shared.css` tiene los tokens (colores, fuentes, radios), el reset, la cabecera oscura con franja de peligro (`.site-header`) y los componentes comunes: `.panel`, `.btn`, `.tag`, `.status` + `.led`, `.eyebrow`, `.callout`, `.toast` y `.app-footer`. Cada app solo define sus estilos propios en su `styles.css`.

---

## 🛠️ Stack

Todo vanilla: HTML, CSS y JS, sin build tools. Única dependencia externa: el SDK de PocketBase (CDN) en las apps con datos remotos. Las fuentes son de Google Fonts (Barlow Condensed, Barlow y JetBrains Mono).

---

## ➕ Agregar una herramienta nueva

1. **Copiar la carpeta `_template/`** y renombrarla
2. **Editar el `index.html`** — cambiar título, categoría y descripción en el header
3. **Escribir los estilos** en `styles.css` (tokens, cabecera y componentes ya vienen de `shared.css`)
4. **Crear `main.js`** con la lógica de la app
5. **Registrarla** en el array `TOOLS` del `main.js` raíz (con `quick: "Nombre"` aparece también en el acceso rápido; si necesita un ícono nuevo, se agrega su SVG a `ICONS`)
6. Si guarda datos en PocketBase, cargar el SDK y `../config.js` antes de su `main.js`

```js
{
  title:  "Nombre",
  desc:   "Para qué sirve",
  icon:   "tool",        // clave de ICONS en main.js
  tag:    "Categoría",
  href:   "nombre-carpeta/index.html",
  status: "active"
}
```

---

*Hecho con ❤️ por [matiudev](https://github.com/matiudev)*
