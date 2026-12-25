/* ─────────────────────────────────────────
   SINCRONIZACIÓN CON POCKETBASE
   El localStorage sigue siendo la copia de trabajo (la app funciona sin red);
   cada día tocado queda "en espera" hasta que se sube a PocketBase.
   Colecciones: ganancia_dias (un registro por usuario y fecha)
                ganancia_ajustes (un registro por usuario con las tarifas)
   Ver pb_migrations/ para crearlas.
───────────────────────────────────────── */
const Sync = (() => {
  const DIAS = "ganancia_dias";
  const AJUSTES = "ganancia_ajustes";
  const PENDING_KEY = "pk-pending";   // {fechas: {"2026-12-14": true}, cfg: bool}
  const OWNER_KEY = "pk-owner";       // id del usuario dueño de la copia local

  const readJSON = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const remove = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const localKeys = () => { const out = []; for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); return out; };
  const localDates = () => [...new Set(localKeys().map(k => (k.match(/^pk-(?:dia|pro)-(\d{4}-\d{2}-\d{2})$/) || [])[1]).filter(Boolean))];

  let pb = null, online = false, flushing = false, timer = null, onPull = () => {}, msg = "";
  let pending = readJSON(PENDING_KEY, { fechas: {}, cfg: false });
  let ids = {}, cfgId = null;

  const els = {};
  const nPend = () => Object.keys(pending.fechas).length + (pending.cfg ? 1 : 0);
  const savePending = () => writeJSON(PENDING_KEY, pending);
  const user = () => pb && pb.authStore.isValid ? pb.authStore.record : null;

  function status(m) {
    if (m !== undefined) msg = m;
    if (!els.txt) return;
    const u = user(), n = nPend();
    els.form.hidden = !!u || !pb;
    els.user.hidden = !u;
    if (u) els.who.textContent = u.name || u.email || "";
    let txt, st;
    if (msg) { txt = msg; st = "err"; }
    else if (!pb) { txt = "Sin servidor configurado · solo en este teléfono"; st = "off"; }
    else if (!u) { txt = n ? `Inicia sesión para guardar ${n} día${n > 1 ? "s" : ""} en el servidor` : "Inicia sesión para guardar en el servidor"; st = "off"; }
    else if (!online) { txt = n ? `Sin conexión · ${n} cambio${n > 1 ? "s" : ""} en espera` : "Sin conexión · copia local"; st = "off"; }
    else if (n) { txt = "Guardando…"; st = "wait"; }
    else { txt = "Guardado en el servidor"; st = "ok"; }
    els.txt.textContent = txt;
    els.dot.dataset.st = st;
    els.mini.dataset.st = st;
    els.mini.title = txt;
  }

  /* Día local → campos del registro (null si el día quedó vacío) */
  function payload(f) {
    const d = readJSON("pk-dia-" + f, null), p = readJSON("pk-pro-" + f, null);
    const hasPick = d && ((d.pedidos && d.pedidos.length) || +d.bono || (d.modo && d.modo !== "auto"));
    const hasPro = p && p.on;
    if (!hasPick && !hasPro) return null;
    return {
      fecha: f,
      pedidos: d && d.pedidos ? d.pedidos : [],
      bono: d ? +d.bono || 0 : 0,
      modo: d && d.modo ? d.modo : "auto",
      pro: hasPro ? { on: true, monto: p.monto, bono: +p.bono || 0 } : null,
    };
  }

  /* Bono por pedido puesto en un día aún sin pedidos: existe solo en este teléfono
     (al agregar pedidos viaja dentro de ellos), así que el servidor no debe borrarlo */
  const bonoLocal = f => { const d = readJSON("pk-dia-" + f, null); return d ? +d.bp || 0 : 0; };

  /* Registro del servidor → claves locales */
  function apply(r) {
    const f = r.fecha;
    const pedidos = Array.isArray(r.pedidos) ? r.pedidos : [];
    const bp = pedidos.length ? 0 : bonoLocal(f);
    if (pedidos.length || +r.bono || bp || (r.modo && r.modo !== "auto")) writeJSON("pk-dia-" + f, { pedidos, bono: +r.bono || 0, modo: r.modo || "auto", ...(bp && { bp }) });
    else remove("pk-dia-" + f);
    if (r.pro && r.pro.on) writeJSON("pk-pro-" + f, { on: true, monto: r.pro.monto, bono: +r.pro.bono || 0 });
    else remove("pk-pro-" + f);
  }

  async function flush() {
    if (flushing || !online || !user()) return;
    flushing = true; status("");
    try {
      const uid = user().id;
      for (const f of Object.keys(pending.fechas)) {
        const data = payload(f);
        if (data) {
          if (ids[f]) await pb.collection(DIAS).update(ids[f], data);
          else ids[f] = (await pb.collection(DIAS).create({ ...data, user: uid })).id;
        } else if (ids[f]) {
          await pb.collection(DIAS).delete(ids[f]).catch(e => { if (e.status !== 404) throw e; });
          delete ids[f];
        }
        // si se volvió a tocar mientras se subía, sigue en espera
        if (JSON.stringify(payload(f)) === JSON.stringify(data)) delete pending.fechas[f];
        savePending();
      }
      if (pending.cfg) {
        const tarifas = readJSON("pk-tarifas", {});
        if (cfgId) await pb.collection(AJUSTES).update(cfgId, { tarifas });
        else cfgId = (await pb.collection(AJUSTES).create({ user: uid, tarifas })).id;
        if (JSON.stringify(readJSON("pk-tarifas", {})) === JSON.stringify(tarifas)) pending.cfg = false;
        savePending();
      }
    } catch (e) {
      flushing = false;
      if (e.status === 401 || e.status === 403) status("Sin permiso para guardar — revisa las reglas de la colección");
      else if (e.status === 404) status("No existen las colecciones en PocketBase — corre la migración");
      else if (e.status === 400) status("El servidor rechazó un día — revisa los campos de la colección");
      else { online = false; status(); }
      return;
    }
    flushing = false;
    if (nPend()) return flush();
    status();
  }

  async function pull() {
    if (!pb) { status(); return; }
    try {
      if (pb.authStore.isValid) await pb.collection("users").authRefresh().catch(e => { if (e.status === 401) pb.authStore.clear(); });
      const u = user();
      if (!u) { online = true; status(); return; }

      // la copia local es de otra persona: se descarta
      const owner = readJSON(OWNER_KEY, null);
      if (owner && owner !== u.id) {
        localKeys().filter(k => /^pk-(dia|pro)-|^pk-tarifas$/.test(k)).forEach(remove);
        pending = { fechas: {}, cfg: false };
      }
      // primera vez con esta cuenta en este teléfono: sube lo que ya había anotado
      if (owner !== u.id) {
        localDates().forEach(f => { pending.fechas[f] = true; });
        if (localStorage.getItem("pk-tarifas")) pending.cfg = true;
        writeJSON(OWNER_KEY, u.id);
        savePending();
      }

      const filter = pb.filter("user = {:u}", { u: u.id });
      const [dias, ajustes] = await Promise.all([
        pb.collection(DIAS).getFullList({ filter, sort: "fecha", batch: 500 }),
        pb.collection(AJUSTES).getList(1, 1, { filter }),
      ]);
      online = true;

      ids = {};
      const remote = new Set();
      dias.forEach(r => {
        ids[r.fecha] = r.id; remote.add(r.fecha);
        if (!pending.fechas[r.fecha]) apply(r);
      });
      // borrado desde otro dispositivo
      localDates().forEach(f => {
        if (!remote.has(f) && !pending.fechas[f]) {
          const bp = bonoLocal(f);
          if (bp) writeJSON("pk-dia-" + f, { pedidos: [], bono: 0, modo: "auto", bp }); else remove("pk-dia-" + f);
          remove("pk-pro-" + f);
        }
      });

      const cfg = ajustes.items[0];
      cfgId = cfg ? cfg.id : null;
      if (cfg && !pending.cfg && cfg.tarifas && typeof cfg.tarifas === "object") writeJSON("pk-tarifas", cfg.tarifas);

      status("");
      onPull();
      await flush();
    } catch (e) {
      online = false;
      if (e.status === 404) status("No existen las colecciones en PocketBase — corre la migración");
      else if (e.status === 403) status("Sin permiso para leer — revisa las reglas de la colección");
      else status();
    }
  }

  function schedule() {
    savePending(); status();
    clearTimeout(timer);
    timer = setTimeout(flush, 800);
  }

  function init(opts) {
    onPull = opts.onPull || onPull;
    ["form", "user", "who", "txt", "dot", "mini", "logout"].forEach(k => { els[k] = document.getElementById("sync-" + k); });

    if (typeof PocketBase !== "undefined" && typeof PB_URL !== "undefined" && PB_URL) {
      // auth propia para no mezclarse con la sesión de otras apps del mismo sitio
      pb = new PocketBase(PB_URL);
      pb.authStore.storageKey = "ganancia_auth"; // la sesión se lee de esta clave en cada uso
      pb.autoCancellation(false);
    }

    els.form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(els.form);
      status("Conectando…");
      try {
        await pb.collection("users").authWithPassword(f.get("email"), f.get("password"));
        els.form.reset();
      } catch (err) {
        status(err.status === 400 ? "Correo o contraseña incorrectos" : "No se pudo conectar al servidor");
        return;
      }
      pull();
    });
    els.logout.addEventListener("click", () => { pb.authStore.clear(); status(""); });
    els.mini.addEventListener("click", () => document.getElementById("cuenta").scrollIntoView({ behavior: "smooth" }));

    // al volver a la app trae lo anotado en otro dispositivo
    document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); });
    window.addEventListener("online", pull);

    status();
    pull();
  }

  return {
    init,
    dia(f) { pending.fechas[f] = true; schedule(); },
    cfg() { pending.cfg = true; schedule(); },
  };
})();
