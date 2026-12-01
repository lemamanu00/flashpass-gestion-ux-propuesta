/**
 * T4 · Vistas de la pantalla del cliente: C-01 a C-04 (y C-05 previsto). docs/caja/01 §4, R-03, R-18.
 * Todas reciben `ctx` ({ componentes, formato, contrato }) y devuelven nodos. No leen el store.
 */

const NS_SVG = "http://www.w3.org/2000/svg";
const TAMANO_QR = 25; // módulos por lado (simulado: no es un QR decodificable)

/** Marca de la caja (misma que la cabecera del cajero). */
export function marca({ componentes: { h } }) {
  return h("div", { class: "cv-marca" },
    h("span", { class: "brand-mark" }, "F"),
    h("span", { class: "brand-name" }, "Nube"));
}

/** C-01 · En espera. Recibe las promos ya armadas por la caja (incluye el sorbet del mes). */
export function vistaEspera(ctx, { promos = [] }) {
  const { h } = ctx.componentes;
  const visibles = promos.slice(0, 3);
  const slot = h("div", { class: "cv-promo-slot" });
  const indice = h("p", { class: "cv-indice" });
  const bloque = h("div", { class: "cv-espera-centro" }, slot, indice);
  const mostrar = (i) => {
    const p = visibles[i];
    slot.replaceChildren(p
      ? h("div", { class: "cv-promo" },
          h("h2", { class: "cv-promo-titulo" }, p.titulo),
          p.subtitulo ? h("p", { class: "cv-promo-sub" }, p.subtitulo) : null)
      : h("h2", { class: "cv-bienvenida" }, "Bienvenidos"));
    indice.textContent = visibles.length > 1 ? `${i + 1} de ${visibles.length}` : "";
  };
  mostrar(0);
  return { nodo: h("section", { class: "cv cv-espera" }, marca(ctx), bloque), mostrar, cantidad: visibles.length };
}

/** C-02 · Tu pedido. `recienAgregado` devuelve el <li> para quitarle el resalte al cabo de 1 s. */
export function vistaPedido(ctx, ev) {
  const { h } = ctx.componentes;
  const { dinero } = ctx.formato;
  let resaltado = null;
  const items = ev.items.map((it) => {
    // Miniatura de 56 px (R-23) a la izquierda; sin foto, recuadro neutro con el ícono.
    const li = h("li", { class: `cv-item${it.sinStock ? " sin-stock" : ""}` },
      ctx.componentes.foto({ src: it.imagen, alt: it.titulo, icono: "vaso", tam: 56 }),
      h("div", { class: "cv-item-texto" },
        h("h2", { class: "cv-item-titulo" }, it.titulo),
        (it.detalle ?? []).length ? h("p", { class: "cv-item-detalle" }, it.detalle.join(" · ")) : null,
        it.sinStock ? h("span", { class: "cv-chip" }, "Sin stock") : null),
      h("span", { class: "cv-item-precio" }, dinero(it.precio)));
    if (it.recienAgregado) { li.classList.add("resaltado"); resaltado = li; }
    return li;
  });
  const nodo = h("section", { class: "cv cv-pedido" },
    h("header", { class: "cv-encabezado" },
      h("h1", { class: "cv-titulo" }, "Tu pedido"),
      h("span", { class: "cv-numero-chico" }, `Pedido #${ev.numero}`)),
    h("ul", { class: "cv-items" }, items),
    h("footer", { class: "cv-total" },
      h("span", { class: "cv-total-etiqueta" }, "Total"),
      h("span", { class: "cv-total-monto" }, dinero(ev.total))));
  return { nodo, resaltado };
}

/** Filas "etiqueta · monto" de C-03. */
function fila(h, dinero, etiqueta, monto, destacada = false) {
  return h("div", { class: `cv-fila${destacada ? " destacada" : ""}` },
    h("span", { class: "cv-fila-etiqueta" }, etiqueta),
    h("span", { class: "cv-fila-monto" }, dinero(monto)));
}

/** Contenido de C-03 según el medio (contrato §3, DetallePago). */
function panelPago(ctx, d) {
  const { h } = ctx.componentes;
  const { dinero } = ctx.formato;
  const { ETIQUETA_TERMINAL } = ctx.contrato;
  switch (d.medio) {
    case "efectivo":
      if (d.recibido == null) return h("div", { class: "cv-panel" }, h("p", { class: "cv-llamada" }, "Pagás en efectivo en caja"));
      return h("div", { class: "cv-panel" },
        fila(h, dinero, "Pagás con", d.recibido),
        d.falta != null ? fila(h, dinero, "Falta", d.falta, true) : null,
        d.vuelto != null ? fila(h, dinero, "Tu vuelto", d.vuelto, true) : null);
    case "qr_mp":
      return h("div", { class: "cv-panel cv-panel-qr" },
        h("div", { class: "cv-qr" }, qrSimulado(d.qr)),
        h("p", { class: "cv-llamada" }, "Escaneá el código para pagar"),
        h("p", { class: "cv-secundario cv-mono" }, d.qr));
    case "debito":
    case "credito":
      return h("div", { class: "cv-panel" },
        h("p", { class: "cv-llamada" }, "Pasá tu tarjeta"),
        h("p", { class: "cv-secundario" }, ETIQUETA_TERMINAL[d.terminal] ?? "Terminal"));
    case "transferencia":
      return h("div", { class: "cv-panel" },
        h("p", { class: "cv-secundario" }, "Transferí a"),
        h("p", { class: "cv-alias cv-mono" }, d.alias),
        h("p", { class: "cv-secundario cv-mono" }, `CVU ${d.cvu}`));
    case "dividido":
      return h("div", { class: "cv-panel" },
        fila(h, dinero, "Pagado", d.pagado),
        fila(h, dinero, "Falta", d.falta, true));
    default:
      return h("div", { class: "cv-panel" });
  }
}

/** C-03 · Pago. */
export function vistaPago(ctx, ev) {
  const { h } = ctx.componentes;
  const { dinero } = ctx.formato;
  const { ETIQUETA_MEDIO } = ctx.contrato;
  const medio = ev.detalle?.medio;
  const etiqueta = medio === "dividido" ? "Pago dividido" : (ETIQUETA_MEDIO[medio] ?? "Pago");
  return h("section", { class: "cv cv-pago" },
    h("header", { class: "cv-encabezado" },
      marca(ctx),
      h("span", { class: "cv-chip cv-chip-medio" }, etiqueta)),
    h("div", { class: "cv-pago-cuerpo" },
      h("div", { class: "cv-total" },
        h("span", { class: "cv-total-etiqueta" }, "Total a pagar"),
        h("span", { class: "cv-total-monto" }, dinero(ev.total))),
      panelPago(ctx, ev.detalle ?? { medio: "efectivo" })));
}

/** C-04 · Gracias. El timer de 5 s que vuelve a C-01 lo maneja index.js. */
export function vistaGracias(ctx, { numero }) {
  const { h } = ctx.componentes;
  return h("section", { class: "cv cv-gracias" },
    h("p", { class: "cv-gracias-titulo" }, "Gracias"),
    h("p", { class: "cv-gracias-etiqueta" }, "Tu número de pedido"),
    h("p", { class: "cv-gracias-numero" }, `#${numero}`));
}

/** C-05 · Pedidos listos (llamador). Previsto, no se activa todavía. */
export function vistaListos(ctx, { numeros = [] }) {
  const { h } = ctx.componentes;
  return h("section", { class: "cv cv-listos" },
    h("h1", { class: "cv-titulo" }, "Pedidos listos"),
    h("ul", { class: "cv-listos-lista" }, numeros.map((n) => h("li", { class: "cv-listo-num" }, `#${n}`))));
}

// ------------------------------------------------------------------ QR simulado

/**
 * Dibuja un código con aspecto de QR a partir del texto (sin librerías).
 * Es un DIBUJO SIMULADO: no se puede escanear. El back office lo reemplaza por el QR real de Mercado Pago.
 */
export function qrSimulado(texto = "") {
  let semilla = 2166136261;
  for (const c of String(texto)) semilla = Math.imul(semilla ^ c.charCodeAt(0), 16777619) >>> 0;
  const bit = () => {
    semilla ^= semilla << 13; semilla ^= semilla >>> 17; semilla ^= semilla << 5;
    return (semilla >>> 0) & 1;
  };
  const N = TAMANO_QR;
  const esquinas = [[0, 0], [N - 7, 0], [0, N - 7]];
  const oscuro = (x, y) => {
    for (const [ox, oy] of esquinas) {
      if (x >= ox - 1 && x <= ox + 7 && y >= oy - 1 && y <= oy + 7) {
        const lx = x - ox, ly = y - oy;
        if (lx < 0 || ly < 0 || lx > 6 || ly > 6) return false; // separador claro
        return lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);
      }
    }
    return bit() === 1;
  };
  let d = "";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (oscuro(x, y)) d += `M${x} ${y}h1v1h-1z`;
  const svg = document.createElementNS(NS_SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${N} ${N}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Código QR (simulado)");
  svg.setAttribute("shape-rendering", "crispEdges");
  const path = document.createElementNS(NS_SVG, "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", "currentColor");
  svg.append(path);
  return svg;
}
