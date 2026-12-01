/**
 * Botón táctil (R-20: ≥ 48 px; acción principal 64 px). Un solo primario por zona (AGENTS.md).
 * El texto dice el resultado: "Cobrar $ 10.900 · Efectivo".
 *
 * boton({ texto, variante: "primario"|"secundario"|"fantasma"|"peligro", grande, icono, subtexto, onClick, deshabilitado, aria })
 * Devuelve el <button> con `.setTexto(t)` y `.setDeshabilitado(b)`.
 */
import { h } from "./dom.js";
import { icono as crearIcono } from "./iconos.js";

const CLASES = { primario: "primary", secundario: "", fantasma: "ghost", peligro: "danger" };

export function boton({ texto, variante = "secundario", grande = false, icono, subtexto, onClick, deshabilitado = false, aria, tipo = "button", clase = "" } = {}) {
  const t = h("span", { class: "btn-t" }, texto);
  const el = h("button", {
    type: tipo,
    class: ["btn", CLASES[variante], grande && "lg", clase].filter(Boolean).join(" "),
    "aria-label": aria,
    disabled: deshabilitado,
    onClick: (e) => { if (!el.disabled) onClick?.(e); },
  }, icono && crearIcono(icono), t, subtexto && h("small", { class: "btn-sub" }, subtexto));
  el.setTexto = (nuevo) => { t.textContent = nuevo; };
  el.setDeshabilitado = (b) => { el.disabled = !!b; };
  return el;
}
