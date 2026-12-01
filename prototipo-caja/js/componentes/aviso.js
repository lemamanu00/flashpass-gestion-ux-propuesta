/**
 * Aviso corto (toast) arriba de la pantalla. Estados siempre con texto, no solo color.
 * aviso("#48 cobrado · vuelto $ 9.100", { nivel: "ok", accion: { texto: "Deshacer", onClick }, duracion: 4000 })
 * Devuelve `{ cerrar() }`. Si hay `accion` y no se pasa duración, dura 4 s (como *Deshacer*, F-06).
 */
import { h } from "./dom.js";
import { icono } from "./iconos.js";

const ICONO = { ok: "check", warn: "alert", bad: "alert", info: "clock" };

function capa() {
  let el = document.getElementById("capa-avisos");
  if (!el) { el = h("div", { id: "capa-avisos", class: "capa-avisos", "aria-live": "polite" }); document.body.append(el); }
  return el;
}

export function aviso(texto, { nivel = "info", accion, duracion = 4000, persistente = false } = {}) {
  let timer;
  const cerrar = () => {
    clearTimeout(timer);
    el.classList.add("saliendo");
    setTimeout(() => el.remove(), 200);
  };
  const el = h("div", { class: `aviso aviso-${nivel}`, role: "status" },
    icono(ICONO[nivel] ?? "clock"),
    h("span", { class: "aviso-texto" }, texto),
    accion && h("button", { type: "button", class: "btn ghost aviso-accion", onClick: () => { accion.onClick?.(); cerrar(); } }, accion.texto));
  capa().append(el);
  if (!persistente) timer = setTimeout(cerrar, duracion);
  return { cerrar };
}
