/**
 * Hoja / panel sobre la pantalla (S-06 stock, S-11 autorizar, caja, historial…).
 * Por defecto NO tapa el ticket (principio 3): se acomoda sobre catálogo + armado/cobro.
 * Con `cubreTicket: true` ocupa toda la pantalla.
 *
 * hoja({ titulo, contenido, lado: "centro"|"derecha"|"izquierda", ancho: "angosta"|"media"|"ancha"|"completa",
 *        cubreTicket, cerrarConFondo, pie, onCerrar })
 * Devuelve `{ el, cuerpo, cerrar(), setTitulo(t) }`.
 */
import { h, reemplazar } from "./dom.js";
import { icono } from "./iconos.js";

function capa() {
  let el = document.getElementById("capa-hojas");
  if (!el) { el = h("div", { id: "capa-hojas", class: "capa-hojas" }); document.body.append(el); }
  return el;
}

export function hoja({ titulo = "", contenido, lado = "centro", ancho = "media", cubreTicket = false, cerrarConFondo = true, pie, onCerrar } = {}) {
  const previo = document.activeElement;
  const tituloEl = h("h2", { class: "hoja-titulo" }, titulo);
  const cuerpo = h("div", { class: "hoja-cuerpo" });
  if (contenido) reemplazar(cuerpo, contenido);
  let cerrada = false;
  const cerrar = () => {
    if (cerrada) return;
    cerrada = true;
    document.removeEventListener("keydown", tecla);
    fondo.classList.add("saliendo");
    setTimeout(() => { fondo.remove(); previo?.focus?.(); }, 200);
    onCerrar?.();
  };
  const tecla = (e) => { if (e.key === "Escape" && fondo === [...capa().children].at(-1)) cerrar(); };
  const panel = h("section", { class: `hoja hoja-${lado} hoja-${ancho}`, role: "dialog", "aria-modal": "true", "aria-label": titulo },
    h("header", { class: "hoja-cab" }, tituloEl,
      h("button", { type: "button", class: "btn ghost hoja-cerrar", "aria-label": "Cerrar", onClick: cerrar }, icono("x"))),
    cuerpo,
    pie && h("footer", { class: "hoja-pie" }, pie));
  const fondo = h("div", {
    class: `hoja-fondo${cubreTicket ? " cubre-ticket" : ""}`,
    onClick: (e) => { if (e.target === fondo && cerrarConFondo) cerrar(); },
  }, panel);
  capa().append(fondo);
  document.addEventListener("keydown", tecla);
  return { el: panel, cuerpo, cerrar, setTitulo: (t) => { tituloEl.textContent = t; panel.setAttribute("aria-label", t); } };
}
