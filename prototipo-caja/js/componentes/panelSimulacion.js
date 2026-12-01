/**
 * Panel de simulación (oculto): tecla F2 o 5 toques en el logo. Fuerza fallas para probar R-14 y flujos de error,
 * activa sabores de sorbet (D-03) y da atajos para arrancar a probar. No es parte de la interfaz de producción.
 */
import { FLAGS_SIMULACION } from "../contrato.js";

export function montarPanelSimulacion({ store, componentes }) {
  const { h, icono } = componentes;
  const raiz = h("aside", { id: "panel-simulacion", class: "panel-sim", "aria-label": "Simulación", hidden: true });
  document.body.append(raiz);

  const interruptor = (texto, activo, onClick) =>
    h("button", { type: "button", class: `sim-sw${activo ? " on" : ""}`, role: "switch", "aria-checked": String(activo), onClick },
      h("span", {}, texto), h("strong", {}, activo ? "Activado" : "Apagado"));

  function pintar() {
    const e = store.get();
    raiz.hidden = !e.ui.simulacion;
    if (!e.ui.simulacion) return;
    const A = store.acciones;
    raiz.replaceChildren(
      h("header", { class: "sim-cab" }, h("h2", {}, "Simulación"),
        h("button", { type: "button", class: "btn ghost", "aria-label": "Cerrar simulación", onClick: () => A.ui.alternarSimulacion(false) }, icono("x"))),
      h("p", { class: "muted sim-nota" }, `Pantalla: ${e.ui.pantalla}${e.ui.panel ? ` · panel: ${e.ui.panel}` : ""}`),
      h("h3", {}, "Forzar fallas"),
      ...Object.entries(FLAGS_SIMULACION).map(([flag, texto]) => interruptor(texto, e.sim[flag], () => A.sim.set(flag, !e.sim[flag]))),
      h("h3", {}, "Sabores de sorbet del mes"),
      ...store.sel.grupo("sabor-sorbet").opciones.map((o) => interruptor(o.nombre, o.activa, () => A.sim.setOpcionActiva("sabor-sorbet", o.id, !o.activa))),
      h("h3", {}, "Atajos"),
      h("div", { class: "sim-atajos" },
        ...e.personas.map((p) => h("button", { type: "button", class: "btn", onClick: () => { A.demo.abrirCajaYEntrar(p.id); } }, `Entrar: ${p.nombre.split(" ")[0]}`))),
      h("button", { type: "button", class: "btn", onClick: () => A.sim.reiniciar() }, "Reiniciar datos del piloto"));
  }

  store.suscribir((nuevo, anterior) => { if (nuevo !== anterior && (nuevo.ui.simulacion || anterior.ui.simulacion)) pintar(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "F2") { ev.preventDefault(); store.acciones.ui.alternarSimulacion(); } });
  pintar();
}
