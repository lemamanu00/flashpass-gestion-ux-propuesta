/**
 * Foto (R-23): muestra `src` si existe; si no carga o no hay, un recuadro neutro del mismo tamaño con el ícono de la categoría.
 * foto({ src, alt, icono: "vaso", tam: 56 })  → tam en px (cuadrada). Sin `tam`, ocupa el ancho del contenedor (1:1).
 */
import { h } from "./dom.js";
import { icono as pintarIcono } from "./iconos.js";

export function foto({ src, alt = "", icono = "box", tam, clase = "" } = {}) {
  const raiz = h("div", { class: `foto ${clase}`.trim(), ...(tam ? { style: `width:${tam}px;height:${tam}px` } : {}) });
  const neutro = () => raiz.replaceChildren(h("span", { class: "foto-vacia", "aria-hidden": "true" }, pintarIcono(icono)));
  if (!src) { neutro(); return raiz; }
  const img = h("img", { src, alt, loading: "lazy", decoding: "async" });
  img.addEventListener("error", neutro, { once: true });
  raiz.append(img);
  return raiz;
}
