/**
 * Módulo T1 · Caja y turno: S-07 abrir caja, retiros/ingresos, arqueo, cierre, estado de equipos (F-10 a F-13, F-19).
 * Contenedor principal: #modulo-turno (host de hojas; reacciona a ui.panel = "caja"). Slot extra: ctx.slots.cabEquipos (indicador de equipos de la cabecera).
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { h } = ctx.componentes;
  ctx.slots.cabEquipos.replaceChildren(h("span", { class: "chip pendiente-chip" }, h("span", { class: "dot" }), "Equipos · T1"));
  contenedor.replaceChildren(h("span", { class: "sr" }, "Pendiente: T1 · Caja y turno"));
}
