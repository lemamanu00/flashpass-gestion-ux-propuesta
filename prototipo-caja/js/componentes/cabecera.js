/**
 * Cabecera de la venta (§2 de la especificación). T0 pinta: logo (5 toques abren la simulación),
 * quién opera · número de pedido · tipo, el menú y el botón Bloquear.
 * Los slots `#cab-espera` (T3), `#cab-stock` (T2), `#cab-equipos` (T1) y `#cab-aviso-bloqueo` (T1) los llenan sus módulos.
 */
import { iniciales, primerNombre } from "../formato.js";

const ITEMS_MENU = [
  { panel: "caja", texto: "Caja", icono: "cash" },
  { panel: "historial", texto: "Historial del turno", icono: "receipt" },
  { panel: "cajon", texto: "Abrir cajón", icono: "box" },
  { panel: "fichar", texto: "Fichar", icono: "clock" },
];

export function montarCabecera({ store, componentes }) {
  const { h, icono } = componentes;
  const $ = (id) => document.getElementById(id);

  // logo: 5 toques en 3 s abren el panel de simulación (F2 también)
  let toques = [];
  const logo = $("cab-logo");
  logo.replaceChildren(h("span", { class: "brand-mark" }, "F"), h("span", { class: "brand-name" }, "Nube"));
  logo.addEventListener("click", () => {
    const ahora = Date.now();
    toques = [...toques.filter((t) => ahora - t < 3000), ahora];
    if (toques.length >= 5) { toques = []; store.acciones.ui.alternarSimulacion(); }
  });

  // menú
  const pop = h("div", { class: "menu-pop", role: "menu", hidden: true },
    ...ITEMS_MENU.map((it) => h("button", {
      type: "button", class: "menu-item", role: "menuitem",
      onClick: () => { cerrarMenu(); store.acciones.ui.abrirPanel(it.panel); },
    }, icono(it.icono), it.texto)));
  const btnMenu = h("button", { type: "button", class: "btn cab-btn", "aria-haspopup": "menu", "aria-expanded": "false", "aria-label": "Menú", onClick: () => (pop.hidden ? abrirMenu() : cerrarMenu()) },
    icono("menu"), h("span", {}, "Menú"));
  function abrirMenu() { pop.hidden = false; btnMenu.setAttribute("aria-expanded", "true"); }
  function cerrarMenu() { pop.hidden = true; btnMenu.setAttribute("aria-expanded", "false"); }
  document.addEventListener("pointerdown", (e) => { if (!pop.hidden && !$("cab-menu").contains(e.target)) cerrarMenu(); });
  $("cab-menu").replaceChildren(btnMenu, pop);

  // bloquear
  $("cab-bloquear").replaceChildren(h("button", {
    type: "button", class: "btn cab-btn", "aria-label": "Bloquear",
    onClick: () => store.acciones.sesion.bloquear({ motivo: "manual" }),
  }, icono("lock"), h("span", {}, "Bloquear")));

  // quién opera · pedido · tipo
  function pintarOperador() {
    const op = store.sel.operador();
    const ped = store.sel.pedidoActual();
    $("cab-operador").replaceChildren(op
      ? h("div", { class: "cab-op" },
        h("span", { class: "avatar" }, iniciales(op.nombre)),
        h("div", { class: "cab-op-texto" },
          h("strong", {}, primerNombre(op.nombre)),
          h("span", { class: "muted" }, `${ped ? `#${ped.numero} · ` : ""}Mostrador`)))
      : h("span", { class: "muted" }, "Caja bloqueada"));
  }
  pintarOperador();
  store.suscribir((nuevo, anterior) => {
    if (nuevo.operadorId !== anterior.operadorId || nuevo.pedidoActualId !== anterior.pedidoActualId || nuevo.pedidos !== anterior.pedidos) pintarOperador();
    if (nuevo.ui.pantalla === "pin") cerrarMenu();
  });
}
