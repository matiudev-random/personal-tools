<p align="center">
  <img src="./icon.svg" alt="Ícono de Personal Tools" width="96" />
</p>

<h1 align="center">Personal Tools</h1>

<p align="center">Mini webs para resolver cosas del día a día, reunidas en un solo panel.</p>

<p align="center">
  <a href="https://tools.matiudev.cl/">Abrir la web</a> ·
  <a href="#-herramientas">Herramientas</a> ·
  <a href="#-correrlo-en-local">Correrlo en local</a> ·
  <a href="#-documentación">Documentación</a>
</p>

---

## 📖 Descripción

**Personal Tools** es una colección de herramientas que fui armando para problemas concretos. Cada una vive en su carpeta y se abre directo en el navegador, sin compilar nada. La página de inicio las muestra todas, con un reloj en vivo y accesos rápidos.

**Estado:** en uso.

## ✨ Herramientas

- **Partidos de Fútbol**: asistencia, pagos y equipos parejos para la pichanga.
- **Dividir Gastos**: quién le paga a quién después de una juntada, con la menor cantidad de transferencias.
- **Ganancia Picker**: ingresos del día y del mes como picker y promotora, con la retención del SII.
- **Camino a Doomsday**: el UCM en orden cronológico, con avance y cuenta regresiva al estreno.
- **Monitor**: estado y seguridad de mi servidor casero.

El detalle de cada una está en [Características](./docs/caracteristicas.md).

## 🛠️ Hecho con

| Parte | Tecnología |
| --- | --- |
| Webs | HTML, CSS y JavaScript, sin frameworks |
| Datos | `localStorage` y PocketBase, según la herramienta |
| Publicación | Netlify |

## 💻 Correrlo en local

No hay nada que instalar. Clona el repo y sírvelo con cualquier servidor estático; este necesita **Node.js**:

```bash
git clone https://github.com/matiudev-random/personal-tools.git
cd personal-tools
npx http-server -p 5173 -c-1
```

Abre http://localhost:5173.

> Doomsday, Ganancia Picker y Monitor se conectan al servidor real definido en `config.js`. Si inicias sesión en local, los cambios se guardan de verdad.

## 🚢 Publicar

Netlify publica cada cambio que llega a `main` en [tools.matiudev.cl](https://tools.matiudev.cl/).

## 📁 Estructura

```
personal-tools/
├── _template/           # Punto de partida para una herramienta nueva
├── partidos-futbol/
├── dividir-gastos/
├── ganancia-picker/
├── doomsday-timeline/
├── server-monitor/
└── docs/                # Documentación
```

En la raíz están el panel de inicio y lo que comparten las herramientas: estilos, íconos y la dirección del servidor.

## 📚 Documentación

- [Características](./docs/caracteristicas.md): qué hace cada herramienta.
- [Arquitectura](./docs/arquitectura.md): cómo está organizado y cómo agregar una herramienta nueva.
- [Base de datos](./docs/base-de-datos.md): qué se guarda, dónde y quién puede verlo.

---

<p align="center">
  Hecho con ❤️ por <a href="https://matiudev.cl/">matiudev</a> · <a href="https://github.com/matiudev">GitHub</a>
</p>
