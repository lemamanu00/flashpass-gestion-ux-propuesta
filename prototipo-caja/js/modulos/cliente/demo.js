/**
 * T4 · Secuencia de demo para presentar la pantalla del cliente (C-01 a C-05).
 * Se corre desde la consola de caja.html (la ventana del cajero), con la ventana del cliente abierta:
 *
 *   const { correrDemo } = await import("./js/modulos/cliente/demo.js");
 *   const cancelar = correrDemo(canal);   // cancelar() la corta
 *
 * Emite los eventos de 02-contrato §3 con canal.emitir. No toca el store: es solo presentación.
 */
import { promos } from "../../datos.js";

const item = (id, titulo, detalle, precio, extra = {}) => ({ id, titulo, detalle, precio, ...extra });

const ITEMS = {
  mediano: item("i1", "Vaso mediano · Mixto (yogur + Mango)", ["Granola ×2", "Banana", "Coco +$ 1.200"], 9700),
  chico: item("i2", "Vaso chico · Sorbet (Dulce de leche)", ["Cono de galleta"], 6200),
  frutilla: item("i3", "Vaso mediano · Mixto (yogur + Frutilla)", ["Granola ×2"], 8900, { sinStock: true }),
};

const TOTAL = 9700 + 6200 + 8900; // 24.800

/** Pasos de la demo: qué evento emitir y cuánto esperar después. */
function guion() {
  // El último ítem agregado es el que se resalta (C-02).
  const pedido = (items, total) => ({
    tipo: "pedido", numero: 42, total,
    items: items.map((it, i) => (i === items.length - 1 ? { ...it, recienAgregado: true } : it)),
  });
  return [
    { ev: { tipo: "espera", promos }, esperaMs: 9000 },                       // C-01 · promos rotando
    { ev: pedido([ITEMS.mediano], 9700), esperaMs: 3000 },                    // C-02 · primer ítem
    { ev: pedido([ITEMS.mediano, ITEMS.chico], 15900), esperaMs: 3000 },      // C-02 · se suma otro
    { ev: pedido([ITEMS.mediano, ITEMS.chico, ITEMS.frutilla], TOTAL), esperaMs: 4000 }, // C-02 · uno sin stock
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "efectivo" } }, esperaMs: 3000 },           // C-03 · efectivo sin importe
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "efectivo", recibido: 10000, falta: 14800 } }, esperaMs: 3000 },
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "efectivo", recibido: 30000, vuelto: 5200 } }, esperaMs: 3000 },
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "qr_mp", qr: "https://mpago.la/flashpass-caja/42/24800" } }, esperaMs: 4000 },
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "debito", terminal: "point_mp" } }, esperaMs: 3000 },
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "transferencia", alias: "nube.frozen.mp", cvu: "0000003100098765432101" } }, esperaMs: 4000 },
    { ev: { tipo: "pago", total: TOTAL, detalle: { medio: "dividido", pagado: 10000, falta: 14800 } }, esperaMs: 3000 },
    { ev: { tipo: "gracias", numero: 42 }, esperaMs: 6000 },                    // C-04 · vuelve solo a C-01 a los 5 s
    { ev: { tipo: "listos", numeros: [40, 41, 42] }, esperaMs: 5000 },         // C-05 · previsto
    { ev: { tipo: "espera", promos }, esperaMs: 0 },
  ];
}

/**
 * Emite la secuencia con `canal.emitir`. Devuelve una función para cancelarla.
 * `escala` acorta o alarga las pausas (1 = tiempos de presentación).
 */
export function correrDemo(canal, { escala = 1 } = {}) {
  const pasos = guion();
  let i = 0;
  let timer = null;
  const correr = () => {
    const paso = pasos[i++];
    if (!paso) return;
    canal.emitir(paso.ev);
    if (i < pasos.length) timer = setTimeout(correr, paso.esperaMs * escala);
  };
  correr();
  return () => clearTimeout(timer);
}
