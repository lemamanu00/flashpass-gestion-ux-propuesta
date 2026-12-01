/**
 * Módulo T1 · PIN y fichado: S-01 (inicio/PIN, caja cerrada), S-10 fichar, bloqueo por inactividad (F-01, F-02, F-03, F-20).
 * Contenedor principal: #modulo-pin (pantalla completa, visible cuando ui.pantalla = "pin"). Slot extra: ctx.slots.cabAvisoBloqueo (barra de aviso de 3 s). Panel "fichar" = store.get().ui.panel.
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { h } = ctx.componentes;
  contenedor.replaceChildren(h("div", { class: "pendiente" },
    h("strong", {}, "Pendiente: T1"), h("span", {}, "PIN, fichado y bloqueo (S-01, S-10)"),
    h("small", { class: "muted" }, "F2 abre la simulación · ahí hay un atajo para entrar como cualquier persona")));
}
