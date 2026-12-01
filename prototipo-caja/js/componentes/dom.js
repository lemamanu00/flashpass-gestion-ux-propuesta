/**
 * Mini helper para armar DOM sin frameworks. T0 Fundación.
 *   h("button", { class: "btn", onClick: fn, "aria-label": "Cerrar" }, "Texto", otroNodo)
 * Atributos: `class`, `dataset: {…}`, `style: {…}`, `html` (innerHTML, solo contenido propio), `onXxx` (listeners), booleanos.
 */
export function h(tag, attrs, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  agregar(el, hijos);
  return el;
}

function agregar(el, hijos) {
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo == null || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
}

/** Reemplaza el contenido de `el` por `hijos`. */
export function reemplazar(el, ...hijos) {
  el.replaceChildren();
  agregar(el, hijos);
  return el;
}
