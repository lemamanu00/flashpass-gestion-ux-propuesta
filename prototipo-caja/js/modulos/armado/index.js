/**
 * Módulo T2 · Catálogo y armado: columna Catálogo + columna Armado (F-04, F-05, R-10, R-11).
 * Contenedor principal: #col-armado (Armado; se oculta cuando se cobra). Slot extra: ctx.slots.catalogo = #col-catalogo.
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { h } = ctx.componentes;
  ctx.slots.catalogo.replaceChildren(h("div", { class: "pendiente" }, h("strong", {}, "Pendiente: T2"), h("span", {}, "Catálogo")));
  contenedor.replaceChildren(h("div", { class: "pendiente" }, h("strong", {}, "Pendiente: T2"), h("span", {}, "Armado")));
}
