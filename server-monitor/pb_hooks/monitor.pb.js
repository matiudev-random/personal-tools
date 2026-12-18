/// <reference path="../pb_data/types.d.ts" />

/*
  monitor.pb.js — datos del teléfono para el Monitor de personal-tools
  (tools.matiudev.cl → Monitor → tarjeta «Teléfono»).
  Va en /var/lib/pocketbase/pb_hooks/ del servidor PhoneBox (Linux Nura).

  GET /api/monitor/device  (solo superusuarios)
  → batería, temperatura, encendido, RAM, disco, carga y estado de los servicios.

  Lee /sys y /proc de Linux; reemplaza al hook viejo que usaba comandos de Termux.
*/
routerAdd("GET", "/api/monitor/device", (e) => {
  // Los handlers de PocketBase no ven variables de fuera: todo va aquí dentro.
  const read = (path) => {
    try { return toString($os.readFile(path)).trim(); } catch (_) { return ""; }
  };
  const run = (...args) => {
    try { return toString($os.cmd(...args).output()).trim(); } catch (_) { return ""; }
  };
  const num = (s) => { const n = Number(s); return isNaN(n) ? null : n; };

  const out = {};

  // Batería (cargador y batería del Poco: pm8150b-charger y qcom-battery)
  const bat = "/sys/class/power_supply/qcom-battery";
  const capacity = num(read(bat + "/capacity"));
  if (capacity != null) {
    const online = read("/sys/class/power_supply/pm8150b-charger/online") === "1";
    const t = num(read(bat + "/temp"));
    const mv = num(read(bat + "/voltage_now"));
    out.battery = {
      percent: capacity,
      status: read(bat + "/status").toUpperCase(),   // CHARGING, FULL, DISCHARGING, NOT CHARGING
      plugged: online ? "AC" : "UNPLUGGED",
      temp: t != null ? t / 10 : null,                // décimas de °C
      voltage: mv != null ? Math.round(mv / 1000) / 1000 : null, // V
    };
  }

  // Temperatura de la CPU: la más alta de las zonas cpu*
  let cpuMax = null;
  for (let i = 0; i < 40; i++) {
    const type = read(`/sys/class/thermal/thermal_zone${i}/type`);
    if (!type) continue;
    if (type.indexOf("cpu") === 0) {
      const v = num(read(`/sys/class/thermal/thermal_zone${i}/temp`));
      if (v != null && (cpuMax == null || v > cpuMax)) cpuMax = v;
    }
  }
  if (cpuMax != null) out.cpuTemp = cpuMax / 1000;

  // Encendido, RAM y carga
  const up = num(read("/proc/uptime").split(" ")[0]);
  if (up != null) out.uptimeSec = Math.floor(up);

  const mem = {};
  read("/proc/meminfo").split("\n").forEach((l) => {
    const m = l.match(/^(\w+):\s+(\d+)/);
    if (m) mem[m[1]] = Number(m[2]);
  });
  if (mem.MemTotal) {
    out.memTotalMB = Math.round(mem.MemTotal / 1024);
    out.memAvailMB = Math.round((mem.MemAvailable || 0) / 1024);
  }

  const load = read("/proc/loadavg").split(" ").slice(0, 3).map(Number);
  if (load.length === 3 && !load.some(isNaN)) out.load = load;

  // Disco (raíz)
  const df = run("df", "-k", "/").split("\n")[1];
  if (df) {
    const p = df.split(/\s+/);
    out.diskTotalMB = Math.round(Number(p[1]) / 1024);
    out.diskFreeMB = Math.round(Number(p[3]) / 1024);
  }

  // Servicios del servidor (uno por función)
  out.services = [
    ["pocketbase", "Base de datos"],
    ["nova-push", "Notificaciones PWA"],
    ["cloudflared", "Acceso externo"],
  ].map(([name, label]) => ({
    name, label,
    // "|| true": is-active sale con error si el servicio no está activo, pero igual imprime el estado.
    state: run("sh", "-c", "systemctl is-active " + name + " || true") || "unknown",
  }));

  return e.json(200, out);
}, $apis.requireSuperuserAuth());
