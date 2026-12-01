/**
 * Vista previa en pantalla de lo que se imprime (F-09, D-07): comanda, ticket "No válido como factura",
 * comprobante fiscal (Factura B/A con CAE y QR de ARCA), factura pendiente y nota de crédito.
 * Solo dibuja; los datos salen del pedido y del estado.
 */
import { MEDIO_TEXTO, personaNombre } from "./util.js";

/** QR simulado y determinista (no escaneable): tres marcadores de esquina + módulos a partir del texto. */
function qrFalso(h, texto) {
  const N = 25;
  let semilla = 0;
  for (const c of texto) semilla = (semilla * 31 + c.charCodeAt(0)) >>> 0;
  const azar = () => ((semilla = (semilla * 1664525 + 1013904223) >>> 0) >> 8) & 1;
  const marcador = (x, y) => x < 8 && y < 8 ? [x, y] : x >= N - 8 && y < 8 ? [x - (N - 8), y] : x < 8 && y >= N - 8 ? [x, y - (N - 8)] : null;
  let celdas = "";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const m = marcador(x, y);
    let on;
    if (m) { const [a, b] = m; on = a < 7 && b < 7 && (a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4)); azar(); }
    else on = !!azar();
    if (on) celdas += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  const svg = h("div", { class: "pp-qr", role: "img", "aria-label": "QR de ARCA (simulado)", html: `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges">${celdas}</svg>` });
  return svg;
}

const fila = (h, izq, der, clase = "") => h("div", { class: `pp-fila ${clase}`.trim() }, h("span", {}, izq), der != null && h("span", {}, der));
const sep = (h) => h("hr", { class: "pp-sep" });

/** Comanda: para quien prepara (F-09). Un topping por renglón con casilla para tildar. */
export function comanda(ctx, e, p) {
  const { h } = ctx.componentes; const { hora } = ctx.formato;
  return h("article", { class: "papel", "aria-label": `Comanda ${p.numero}` },
    h("div", { class: "pp-titulo" }, "COMANDA"),
    h("div", { class: "pp-numero" }, `#${p.numero}`),
    fila(h, hora(p.cobradoEn ?? p.creadoEn), `Tomó: ${ctx.formato.primerNombre(personaNombre(e, p.tomadoPor))}`),
    p.sinCargo && h("div", { class: "pp-aviso" }, `Sin cargo · ${p.sinCargo.leyenda}`),
    p.sinCargo && h("div", { class: "pp-chico pp-centro" }, `Autorizó: ${ctx.formato.primerNombre(personaNombre(e, p.sinCargo.autorizadoPor))}`),
    sep(h),
    ...p.items.map((it) => {
      const v = ctx.store.sel.vistaItem(it);
      const nota = v.detalle.find((d) => d.startsWith("Nota: "));
      return h("div", { class: "pp-item" },
        h("strong", { class: "pp-item-t" }, v.titulo),
        ...v.detalle.filter((d) => d !== nota).map((d) => h("div", { class: "pp-check" },
          h("span", { class: "pp-casilla", "aria-hidden": "true" }), h("span", {}, d.replace(/\s\+\$\s[\d.]+$/, "")), /\+\$/.test(d) && h("em", { class: "pp-extra" }, "EXTRA"))),
        nota && h("div", { class: "pp-nota" }, nota.replace("Nota: ", "NOTA: ")));
    }));
}

function encabezadoLocal(ctx, h) {
  const l = ctx.datos.local;
  return [
    h("div", { class: "pp-titulo" }, l.nombre),
    h("div", { class: "pp-chico" }, l.razonSocial),
    h("div", { class: "pp-chico" }, `CUIT ${l.cuit} · ${l.domicilio}`),
  ];
}

function lineasItems(ctx, p, h) {
  const { dinero } = ctx.formato;
  const { sel } = ctx.store;
  const t = sel.totales(p);
  return [
    ...p.items.map((it) => {
      const v = sel.vistaItem(it);
      return h("div", { class: "pp-item" },
        fila(h, v.titulo, dinero(v.precio), "pp-fuerte"),
        ...v.detalle.map((d) => h("div", { class: "pp-chico pp-sangria" }, d)));
    }),
    sep(h),
    t.descuento > 0 && fila(h, p.descuento?.tipo === "consumo_personal" ? "Consumo del personal" : "Descuento", `-${dinero(t.descuento)}`),
    fila(h, "TOTAL", dinero(t.total), "pp-total"),
    ...p.pagos.filter((x) => x.estado === "aprobado").flatMap((x) => [
      fila(h, MEDIO_TEXTO[x.medio], dinero(x.monto), "pp-chico"),
      x.medio === "efectivo" && x.recibido != null && fila(h, `Pagó con ${dinero(x.recibido)}`, `Vuelto ${dinero(x.vuelto ?? 0)}`, "pp-chico"),
    ]),
  ];
}

/** Ticket del cliente cuando no se facturó. */
export function noValido(ctx, e, p) {
  const { h } = ctx.componentes; const { fechaHora } = ctx.formato;
  return h("article", { class: "papel", "aria-label": "Ticket no válido como factura" },
    ...encabezadoLocal(ctx, h), sep(h),
    fila(h, fechaHora(p.cobradoEn ?? p.creadoEn), `Pedido #${p.numero}`, "pp-chico"),
    ...lineasItems(ctx, p, h), sep(h),
    h("div", { class: "pp-aviso" }, "NO VÁLIDO COMO FACTURA"),
    h("div", { class: "pp-chico pp-centro" }, "Tu pedido es el"),
    h("div", { class: "pp-numero" }, `#${p.numero}`));
}

/** Comprobante fiscal: Factura B o A con CAE y QR de ARCA. */
export function fiscal(ctx, e, p) {
  const { h } = ctx.componentes; const { fechaHora, cuit } = ctx.formato;
  const f = p.facturacion; const tipo = f.tipo ?? "B";
  const cobradoEn = new Date(p.cobradoEn ?? p.creadoEn);
  const vence = new Date(cobradoEn.getTime() + 10 * 86400000);
  return h("article", { class: "papel", "aria-label": `Factura ${tipo}` },
    ...encabezadoLocal(ctx, h),
    h("div", { class: "pp-factura" }, h("b", { class: "pp-letra" }, tipo), h("span", {}, `FACTURA ${tipo}`)),
    fila(h, `Comp. Nro ${f.numeroComprobante}`, null, "pp-chico"),
    fila(h, fechaHora(cobradoEn), `Pedido #${p.numero}`, "pp-chico"),
    f.tipo === "A"
      ? h("div", { class: "pp-chico" }, `${f.razonSocial ?? "—"} · CUIT ${cuit(f.cuit)}`)
      : h("div", { class: "pp-chico" }, "Consumidor final"),
    sep(h), ...lineasItems(ctx, p, h), sep(h),
    h("div", { class: "pp-cae" }, qrFalso(h, f.cae ?? ""),
      h("div", {}, h("div", { class: "pp-chico" }, `CAE ${f.cae}`), h("div", { class: "pp-chico" }, `Vto. CAE ${ctx.formato.fechaCorta(vence)}/${vence.getFullYear()}`))));
}

/** Factura que todavía no se pudo autorizar (R-14). */
export function facturaPendiente(ctx, e, p) {
  const { h } = ctx.componentes; const { fechaHora } = ctx.formato;
  return h("article", { class: "papel", "aria-label": "Factura pendiente" },
    ...encabezadoLocal(ctx, h), sep(h),
    fila(h, fechaHora(p.cobradoEn ?? p.creadoEn), `Pedido #${p.numero}`, "pp-chico"),
    ...lineasItems(ctx, p, h), sep(h),
    h("div", { class: "pp-aviso" }, "FACTURA PENDIENTE"),
    h("div", { class: "pp-chico pp-centro" }, "Se reintenta sola · el comprobante se reimprime desde Historial"),
    h("div", { class: "pp-numero" }, `#${p.numero}`));
}

/** Pieza de papel según el tipo de impresión guardado en el store. */
export function papelDe(ctx, e, p, tipo) {
  if (tipo === "comanda") return comanda(ctx, e, p);
  if (tipo === "factura") return fiscal(ctx, e, p);
  if (tipo === "factura_pendiente") return facturaPendiente(ctx, e, p);
  if (tipo === "nota_credito") return null;
  return noValido(ctx, e, p);
}
