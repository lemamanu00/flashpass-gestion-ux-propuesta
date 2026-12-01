/**
 * Módulo T4 · Pantalla del cliente: C-01 a C-04 (C-05 previsto). Solo escucha el canal (R-03): ctx.store es null.
 * Contenedor principal: #cliente-raiz en cliente.html.
 * ctx = { store: null, canal, componentes, datos, formato, contrato, pantalla, slots }
 */
export function montar(contenedor, ctx) {
  const { h } = ctx.componentes;
  // Provisorio (T0): muestra el último evento recibido para verificar el canal. T4 lo reemplaza.
  const visor = h("pre", { class: "pendiente-evento" }, "Esperando eventos de la caja…");
  contenedor.replaceChildren(h("div", { class: "pendiente" },
    h("strong", {}, "Pendiente: T4"), h("span", {}, "Pantalla del cliente"), visor));
  ctx.canal.escuchar((evento) => { visor.textContent = JSON.stringify(evento, null, 2); });
  ctx.canal.pedirSync(); // handshake: la caja contesta con el último evento (§3)
}
