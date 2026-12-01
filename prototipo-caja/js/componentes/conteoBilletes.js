/**
 * Conteo por billete (F-10 apertura, F-12 arqueo, F-13 cierre ciego): grilla de denominaciones con − / +
 * y el teclado numérico propio para tipear cantidades grandes. El total se suma solo.
 *
 * conteoBilletes({ denominaciones, valor, onCambio(conteo, total), etiquetaTotal })
 * Devuelve `{ el, conteo(), total(), set(conteo), limpiar(), deshabilitar(b) }`.
 * `conteo` = { "20000": 1, "500": 3 } (denominación → cantidad). Nunca muestra el "esperado" (R-15).
 */
import { h } from "./dom.js";
import { icono } from "./iconos.js";
import { dinero } from "../formato.js";
import { tecladoNumerico } from "./tecladoNumerico.js";

export function conteoBilletes({ denominaciones, valor = {}, onCambio, etiquetaTotal = "Total contado" } = {}) {
  const cuentas = Object.fromEntries(denominaciones.map((d) => [d, Number(valor[d]) || 0]));
  let seleccionada = null;
  let deshabilitado = false;

  const total = () => denominaciones.reduce((a, d) => a + d * cuentas[d], 0);
  const conteo = () => Object.fromEntries(denominaciones.filter((d) => cuentas[d] > 0).map((d) => [d, cuentas[d]]));

  const totalEl = h("strong", { class: "cb-total-monto" });
  const filas = new Map();

  const teclado = tecladoNumerico({
    modo: "cantidad", visor: false, longitud: 4,
    onCambio: (n) => { if (seleccionada != null) { cuentas[seleccionada] = n; avisar(); } },
  });

  function pintar() {
    totalEl.textContent = dinero(total());
    for (const d of denominaciones) {
      const f = filas.get(d);
      f.cantidad.textContent = cuentas[d];
      f.fila.classList.toggle("activa", d === seleccionada);
      f.fila.classList.toggle("con-valor", cuentas[d] > 0);
      f.sub.textContent = cuentas[d] > 0 ? dinero(d * cuentas[d]) : "";
      f.menos.disabled = deshabilitado || cuentas[d] <= 0;
      f.mas.disabled = deshabilitado;
    }
  }
  function avisar() { pintar(); onCambio?.(conteo(), total()); }

  function seleccionar(d) {
    seleccionada = d;
    teclado.set(cuentas[d], { reemplazar: true });
    pintar();
  }
  function ajustar(d, delta) {
    cuentas[d] = Math.max(0, cuentas[d] + delta);
    seleccionada = d;
    teclado.set(cuentas[d], { reemplazar: true });
    avisar();
  }

  for (const d of denominaciones) {
    const cantidad = h("button", { type: "button", class: "cb-cantidad", "aria-label": `Cantidad de ${dinero(d)}`, onClick: () => !deshabilitado && seleccionar(d) });
    const sub = h("span", { class: "cb-sub" });
    const menos = h("button", { type: "button", class: "cb-paso", "aria-label": `Quitar uno de ${dinero(d)}`, onClick: () => ajustar(d, -1) }, icono("minus"));
    const mas = h("button", { type: "button", class: "cb-paso", "aria-label": `Sumar uno de ${dinero(d)}`, onClick: () => ajustar(d, 1) }, icono("plus"));
    const fila = h("div", { class: "cb-fila" },
      h("div", { class: "cb-den" }, h("span", { class: "cb-den-valor" }, dinero(d)), sub),
      menos, cantidad, mas);
    filas.set(d, { fila, cantidad, sub, menos, mas });
  }

  const el = h("div", { class: "conteo" },
    h("div", { class: "cb-grilla" },
      h("div", { class: "cb-total" }, h("span", { class: "muted" }, etiquetaTotal), totalEl),
      ...[...filas.values()].map((f) => f.fila)),
    h("div", { class: "cb-teclado" },
      h("p", { class: "cb-ayuda muted" }, "Tocá la cantidad de un billete para escribirla"),
      teclado.el));
  pintar();

  return {
    el, conteo, total,
    set(nuevo = {}) { for (const d of denominaciones) cuentas[d] = Number(nuevo[d]) || 0; seleccionada = null; teclado.limpiar(); avisar(); },
    limpiar() { this.set({}); },
    deshabilitar(b) { deshabilitado = !!b; teclado.deshabilitar(b); pintar(); },
  };
}
