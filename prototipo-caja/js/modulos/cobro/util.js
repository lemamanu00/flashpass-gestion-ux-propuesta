/** Helpers del módulo de cobro (T3). Solo lectura del estado; nada de mutaciones. */

export const MEDIOS = ["efectivo", "qr_mp", "debito", "credito", "transferencia"];
export const MEDIO_TEXTO = { efectivo: "Efectivo", qr_mp: "QR Mercado Pago", debito: "Débito", credito: "Crédito", transferencia: "Transferencia" };
export const MEDIO_CORTO = { efectivo: "Efectivo", qr_mp: "QR MP", debito: "Débito", credito: "Crédito", transferencia: "Transferencia" };
export const TERMINAL_TEXTO = { point_mp: "Point Mercado Pago", clover: "Point Clover" };

/** Billetes rápidos (F-07): los próximos redondeos por encima del total. 10.900 → 11.000 · 15.000 · 20.000. */
export function billetesRapidos(total, cuantos = 3) {
  const pasos = [100, 500, 1000, 5000, 10000, 20000];
  const salida = [];
  for (const paso of pasos) {
    const v = Math.ceil(total / paso) * paso;
    if (v > total && !salida.includes(v)) salida.push(v);
  }
  return salida.sort((a, b) => a - b).slice(0, cuantos);
}

/** Texto de los medios con los que se pagó una venta: "Efectivo" · "Débito + Efectivo". */
export function mediosDe(p) {
  const medios = [...new Set(p.pagos.filter((x) => x.estado === "aprobado").map((x) => x.medio))];
  return medios.map((m) => MEDIO_TEXTO[m]).join(" + ") || (p.sinCargo ? "Sin cargo" : "—");
}

export function textoFactura(p) {
  const f = p.facturacion;
  if (f.estado === "autorizada") return `Factura ${f.tipo ?? "B"}`;
  if (f.estado === "pendiente") return "Factura pendiente";
  return "No facturada";
}

export const personaNombre = (e, id) => e.personas.find((x) => x.id === id)?.nombre ?? "—";

/** Impresiones de una venta, en el orden en que se generaron. */
export const impresionesDe = (e, pedidoId) => e.impresiones.filter((i) => i.pedidoId === pedidoId);

export const MOTIVOS_RECHAZO_AVISO = { sin_papel: "Sin papel" };
