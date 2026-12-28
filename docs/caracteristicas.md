# Características

[← Volver al README](../README.md)

## Panel de inicio

Muestra todas las herramientas en tarjetas, con un reloj en vivo, la semana del año y una barra de acceso rápido.

## Partidos de Fútbol

Carpeta: `partidos-futbol/`

- **Lista de jugadores** con posición y valoración del 1 al 10.
- **Asistencia y pago**: quién confirmó y si pagó por transferencia, en efectivo o todavía no. Arriba se ve el resumen de confirmados y deudores.
- **Ruleta de equipos**: arma dos equipos con los confirmados, con la misma cantidad de jugadores, un arquero por lado si hay dos y promedios de valoración lo más cercanos posible.
- **Nuevo partido** limpia asistencia y pagos, pero conserva la lista y las valoraciones.

## Dividir Gastos

Carpeta: `dividir-gastos/`

- Agregas las personas y cada gasto: qué fue, cuánto, quién pagó y entre quiénes se divide.
- Muestra cuánto puso y cuánto le tocaba a cada uno, y la lista **más corta posible** de transferencias para quedar a mano.
- El resumen se copia para WhatsApp, o se comparte la juntada entera con un enlace. Los datos viajan en el propio enlace, sin pasar por ningún servidor.

## Ganancia Picker

Carpeta: `ganancia-picker/`

Calcula los ingresos de dos trabajos:

- **Picker de supermercado**: pago por pedido normal o bipicking, más un valor por SKU que cambia los domingos y un bono opcional por pedido.
- **Promotora**: pago fijo por día, con un calendario para marcar los días trabajados.

El mes separa cada trabajo y suma el total: bruto, retención del SII (15,25 %) y líquido, con barras por día y un resumen para copiar.

Cada pedido guarda el precio con que se anotó: cambiar las tarifas no altera los registros anteriores.

Funciona sin conexión y, con la sesión iniciada, se sincroniza entre dispositivos. También trae una frase distinta cada día y una nota mensual, que se editan en `ganancia-picker/frases.js`.

## Camino a Doomsday

Carpeta: `doomsday-timeline/`

- Orden cronológico interno del UCM: películas, series y especiales, más los universos aparte de Fox y Sony y las animaciones.
- Marca lo que ya viste. Para guardar el avance en el servidor hay que iniciar sesión.
- Filtros por prioridad: esencial, recomendado y opcional.
- Cuenta regresiva en vivo al estreno de *Avengers: Doomsday*.

## Monitor

Carpeta: `server-monitor/`

Panel de **PhoneBox**, mi servidor casero: un Poco X3 Pro con Linux y PocketBase.

- **Sin iniciar sesión**: si el servidor está arriba, su latencia, el historial de 7 días y un aviso después de dos fallos seguidos. Revisa cada 30 segundos.
- **Como superusuario**: logs, accesos fallidos, revisión de seguridad, colecciones y respaldos.
- **Tarjeta Teléfono** (también solo superusuario): batería, temperaturas, RAM, disco, carga y estado de los servicios.

La sesión de administrador se borra al cerrar la pestaña.
