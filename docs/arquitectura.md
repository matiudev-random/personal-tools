# Arquitectura

[← Volver al README](../README.md)

## Idea general

Cada herramienta es una página independiente en su propia carpeta. No hay framework, módulos ni compilación: el navegador carga los archivos tal como están en el repo.

```mermaid
flowchart LR
  inicio["Panel de inicio"] --> futbol["Partidos de Fútbol"]
  inicio --> gastos["Dividir Gastos"]
  inicio --> ganancia["Ganancia Picker"]
  inicio --> doomsday["Camino a Doomsday"]
  inicio --> monitor["Monitor"]
  futbol --> local[("localStorage")]
  gastos --> local
  ganancia --> local
  doomsday --> local
  monitor --> local
  ganancia --> pb[("PocketBase")]
  doomsday --> pb
  monitor --> pb
```

## Archivos compartidos

| Archivo | Para qué sirve |
| --- | --- |
| `main.js` | Registro de herramientas (`TOOLS`) y funcionamiento del panel de inicio |
| `shared.css` | Diseño base: colores, fuentes, cabecera, botones, etiquetas y paneles |
| `config.js` | `PB_URL`, la dirección del servidor PocketBase. Si cambia, se edita solo ahí |
| `icon.svg` y `apple-touch-icon.png` | Ícono de todas las páginas |

El diseño común es un "panel de instrumentos industrial": grafito, arena y rojo señal. Ganancia Picker y Dividir Gastos no usan `shared.css`: tienen sus propios estilos.

## Cómo se dividen las herramientas

- **Dividir Gastos** es un único archivo HTML con todo adentro.
- **Monitor** reparte su código en `js/`, un archivo por responsabilidad. Son scripts normales que comparten el ámbito global, así que **importa el orden de los `<script>`** en su `index.html`; `main.js` arranca todo y va al final.
- **Partidos de Fútbol** divide sus estilos en `css/`.
- **Ganancia Picker** separa la sincronización en `sync.js`.

Las tres que usan PocketBase cargan su SDK desde un CDN, después `../config.js` y al final su propio código.

## Datos del teléfono en el Monitor

La tarjeta Teléfono necesita que `server-monitor/pb_hooks/monitor.pb.js` esté instalado en `/var/lib/pocketbase/pb_hooks/` del servidor. Agrega la ruta `GET /api/monitor/device`, solo para superusuarios, que lee los datos desde `/sys` y `/proc` de Linux.

Hasta diciembre de 2026 el servidor usaba Termux y ngrok; esa versión quedó en el historial de git.

## Agregar una herramienta

1. Copia la carpeta `_template/` y cámbiale el nombre.
2. En su `index.html`, cambia el título, la categoría y la descripción.
3. Escribe sus estilos en `styles.css`; lo común ya viene de `shared.css`.
4. Crea `main.js` con la lógica.
5. Regístrala en `TOOLS`, en el `main.js` de la raíz:

   ```js
   {
     title:  "Nombre",
     desc:   "Para qué sirve",
     icon:   "tool",        // clave de ICONS en main.js
     tag:    "Categoría",
     href:   "nombre-carpeta/index.html",
     status: "active",      // o "wip" si está en construcción
     quick:  "Nombre",      // opcional: la agrega al acceso rápido
   }
   ```

6. Si guarda datos en PocketBase, carga el SDK y `../config.js` antes de su `main.js`.
