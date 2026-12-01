/**
 * Módulo T3 · Ticket, cobro, confirmación e impresión, en espera, historial, anulación, descuentos, cajón (F-06 a F-09, F-14 a F-18).
 * Contenedor principal: #col-ticket (Ticket). Slots extra: ctx.slots.cobro = #col-cobro (S-03/S-04/S-05, reemplaza al Armado), ctx.slots.cabEspera (chip *En espera*). Paneles: "espera", "historial", "cajon".
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { h } = ctx.componentes;
  ctx.slots.cobro.replaceChildren(h("div", { class: "pendiente" }, h("strong", {}, "Pendiente: T3"), h("span", {}, "Cobro (S-03, S-04, S-05)")));
  contenedor.replaceChildren(h("div", { class: "pendiente" }, h("strong", {}, "Pendiente: T3"), h("span", {}, "Ticket")));
}
