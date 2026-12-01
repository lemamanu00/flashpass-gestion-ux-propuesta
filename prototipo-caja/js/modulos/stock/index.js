/**
 * Módulo T2 · Stock en la caja: S-06 panel lateral y contador de la cabecera (F-21, R-12, R-17).
 * Contenedor principal: #modulo-stock (host de la hoja; reacciona a ui.panel = "stock"). Slot extra: ctx.slots.cabStock (ícono con contador).
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { h } = ctx.componentes;
  ctx.slots.cabStock.replaceChildren(h("span", { class: "chip pendiente-chip" }, "Stock · T2"));
  contenedor.replaceChildren(h("span", { class: "sr" }, "Pendiente: T2 · Stock"));
}
