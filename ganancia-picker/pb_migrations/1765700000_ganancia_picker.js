/// <reference path="../pb_data/types.d.ts" />

/*
  Colecciones de GANANCIA PICKER (PocketBase v0.23 o superior).
  Copia este archivo a la carpeta pb_migrations (al lado de pb_data) y reinicia PocketBase:
  se aplica solo una vez. Cada usuario ve y edita únicamente sus propios registros.

  ganancia_dias     → un registro por usuario y fecha
                      pedidos: [{t:"n"|"b", k:SKUs, v, s, d, x}] con el precio
                      congelado: v pedido, s/d SKU semana/domingo, x bono por pedido
                      (un bipicking lo suma dos veces);
                      bono (único del día, antiguo), modo (auto/sem/dom),
                      pro: {on, monto, bono} o null si no trabajó de promotora
  ganancia_ajustes  → un registro por usuario con las tarifas {n,b,s,d,p,r}
*/
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");

  const own = "user = @request.auth.id";
  const create = '@request.auth.id != "" && @request.body.user = @request.auth.id';
  const update = own + " && (@request.body.user:isset = false || @request.body.user = @request.auth.id)";
  const userField = { name: "user", type: "relation", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true };
  const dates = [
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
  ];

  app.save(new Collection({
    type: "base",
    name: "ganancia_dias",
    listRule: own, viewRule: own, createRule: create, updateRule: update, deleteRule: own,
    fields: [
      userField,
      { name: "fecha", type: "text", required: true, min: 10, max: 10, pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      { name: "pedidos", type: "json" },
      { name: "bono", type: "number" },
      { name: "modo", type: "select", maxSelect: 1, values: ["auto", "sem", "dom"] },
      { name: "pro", type: "json" },
      ...dates,
    ],
    indexes: ["CREATE UNIQUE INDEX idx_ganancia_dias_user_fecha ON ganancia_dias (user, fecha)"],
  }));

  app.save(new Collection({
    type: "base",
    name: "ganancia_ajustes",
    listRule: own, viewRule: own, createRule: create, updateRule: update, deleteRule: own,
    fields: [
      userField,
      { name: "tarifas", type: "json" },
      ...dates,
    ],
    indexes: ["CREATE UNIQUE INDEX idx_ganancia_ajustes_user ON ganancia_ajustes (user)"],
  }));
}, (app) => {
  for (const name of ["ganancia_dias", "ganancia_ajustes"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
