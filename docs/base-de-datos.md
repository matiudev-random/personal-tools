# Base de datos

[← Volver al README](../README.md)

Cada herramienta guarda lo mínimo y, si puede, solo en el navegador. Las que necesitan compartir datos usan **PocketBase**, en la dirección definida en `config.js`.

| Herramienta | En el navegador | En PocketBase |
| --- | --- | --- |
| Partidos de Fútbol | Jugadores, asistencia y pagos | — |
| Dividir Gastos | Personas y gastos | — |
| Ganancia Picker | Copia de trabajo y cambios por subir | `ganancia_dias`, `ganancia_ajustes` |
| Camino a Doomsday | Última lista descargada y cambios por subir | `marvel_bloques`, `marvel_titulos` |
| Monitor | Historial de 7 días y preferencia de avisos | Solo lee datos del servidor |

El servidor es compartido con otras apps, por eso cada colección lleva el prefijo de la suya. No toques las que no sean de estas herramientas.

## Ganancia Picker

### `ganancia_dias`

Un registro por usuario y fecha.

| Campo | Contenido |
| --- | --- |
| `user` | Dueño del registro. Si se borra la cuenta, se borran sus registros |
| `fecha` | Día, como `AAAA-MM-DD` |
| `pedidos` | Lista de pedidos, cada uno con sus SKU y el precio con que se anotó |
| `bono` | Bono único del día. Es del formato antiguo: ahora el bono va en cada pedido |
| `modo` | Tarifa del día: `auto`, `sem` (semana) o `dom` (domingo) |
| `pro` | Trabajo de promotora de ese día, o vacío si no hubo |

### `ganancia_ajustes`

Un registro por usuario, con sus tarifas en el campo `tarifas`.

### Permisos

Cada usuario ve, crea, edita y borra únicamente lo suyo.

### Crear las colecciones

Hay dos formas:

- Copiar `ganancia-picker/pb_migrations/1765700000_ganancia_picker.js` a la carpeta `pb_migrations` del servidor y reiniciar PocketBase.
- Importar `ganancia-picker/pb_migrations/colecciones.json` desde **Settings → Import collections**.

> ⚠️ Al importar, deja desmarcada la opción **Delete missing collections**: borraría las colecciones de las otras apps.

### Sincronización

La app guarda primero en el navegador y deja el día en espera hasta que logra subirlo. Por eso funciona sin conexión.

## Camino a Doomsday

- **`marvel_bloques`**: las etapas de la cronología, con `orden`, `tag`, `nombre`, `nota` y `aparte` (si es un universo aparte).
- **`marvel_titulos`**: cada película, serie o especial, con `codigo`, `titulo`, `bloque`, `orden`, `ubicacion`, `estreno`, `tipo`, `prioridad`, `nota` y `vista`.

El avance es el campo `vista` del propio título, así que es **uno solo para todos**, no uno por usuario. Estas colecciones se administran desde el panel de PocketBase; el repo no guarda su definición.
