/**
 * Módulo T3 · Ticket, cobro, confirmación e impresión, en espera, historial, anulación, descuentos, cajón (F-06 a F-09, F-14 a F-18).
 * Contenedor principal: #col-ticket (Ticket). Slots extra: ctx.slots.cobro = #col-cobro (S-03/S-04/S-05, reemplaza al Armado), ctx.slots.cabEspera (chip *En espera*). Paneles: "espera", "historial", "cajon".
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
import { montarTicket } from "./ticket.js";
import { montarPantallas } from "./pantallas.js";
import { abrirEspera, abrirHistorial, abrirCajon } from "./paneles.js";

const TIEMPO_PAGO_MIN_MS = 3000; // QR y Point se confirman solos entre 3 y 6 s (D-09)
const TIEMPO_PAGO_MAX_MS = 6000;
const TIEMPO_VUELTA_MS = 5000;        // como C-04: la caja vuelve sola (F-09)

export function montar(contenedor, ctx) {
  const { store, formato } = ctx;
  const { h, aviso, icono } = ctx.componentes;
  const A = store.acciones;

  montarTicket(contenedor, ctx);
  montarPantallas(ctx.slots.cobro, ctx);

  // ---- chip "En espera (n)" en la cabecera (F-14)
  const slotEspera = ctx.slots.cabEspera;
  function pintarChip() {
    const n = store.sel.pedidosEnEspera().length;
    slotEspera.replaceChildren(...(n ? [h("button", { type: "button", class: "chip co-chip-espera", onClick: () => A.ui.abrirPanel("espera") }, icono("pause"), `En espera (${n})`)] : []));
  }
  pintarChip();

  // ---- paneles (hojas) según ui.panel
  const FABRICAS = { espera: abrirEspera, historial: abrirHistorial, cajon: abrirCajon };
  const abiertos = {};
  function sincronizarPaneles(e) {
    for (const [nombre, abrir] of Object.entries(FABRICAS)) {
      const debeEstar = e.ui.panel === nombre && e.ui.pantalla !== "pin";
      if (debeEstar && !abiertos[nombre]) {
        abiertos[nombre] = abrir(ctx, () => {
          if (!abiertos[nombre]) return; // cierre programático
          delete abiertos[nombre];
          if (store.get().ui.panel === nombre) A.ui.cerrarPanel();
        });
      } else if (!debeEstar && abiertos[nombre]) {
        const hoja = abiertos[nombre]; delete abiertos[nombre]; hoja.cerrar();
      }
    }
  }

  // ---- confirmación del pago externo y regreso automático
  let timerPago = null; let clavePago = null;
  let timerVuelta = null; let ventaAvisada = null;

  function vigilarPago(e) {
    const p = store.sel.pedidoActual();
    const pend = e.ui.pantalla === "esperando" && p ? store.sel.pagoPendiente(p) : null;
    const clave = pend ? `${p.id}:${p.pagos.indexOf(pend)}` : null;
    if (clave === clavePago) return;
    clearTimeout(timerPago); clavePago = clave;
    if (!pend || pend.medio === "transferencia") return; // transferencia: manual (*Recibida*)
    timerPago = setTimeout(() => {
      const r = A.pago.aprobarPendiente();
      if (!r.ok && r.motivo === "rechazado") aviso(`${r.texto} · elegí otro medio o probá de nuevo`, { nivel: "bad", duracion: 6000 });
    }, TIEMPO_PAGO_MIN_MS + Math.random() * (TIEMPO_PAGO_MAX_MS - TIEMPO_PAGO_MIN_MS));
  }

  function textoAviso(e, p) {
    const partes = [`#${p.numero} cobrado`];
    const vuelto = p.pagos.find((x) => x.medio === "efectivo" && x.vuelto > 0)?.vuelto;
    if (vuelto) partes.push(`vuelto ${formato.dinero(vuelto)}`);
    if (p.facturacion.estado === "autorizada") partes.push(`Factura ${p.facturacion.tipo}`);
    else if (p.facturacion.estado === "pendiente") partes.push("Factura pendiente");
    return partes.join(" · ");
  }

  function vigilarConfirmacion(e) {
    const enConfirmacion = e.ui.pantalla === "confirmacion" && e.ui.ultimaVentaId;
    if (!enConfirmacion) { clearTimeout(timerVuelta); timerVuelta = null; ventaAvisada = null; return; }
    const p = store.sel.pedido(e.ui.ultimaVentaId);
    if (ventaAvisada !== p.id) {
      ventaAvisada = p.id;
      const sinPapel = e.impresiones.some((i) => i.pedidoId === p.id && i.estado === "pendiente");
      aviso(textoAviso(e, p), { nivel: "ok", duracion: 4000 });
      if (sinPapel) {
        aviso(`Impresora sin papel · #${p.numero} quedó registrado`, {
          nivel: "warn", duracion: 9000,
          accion: { texto: "Reimprimir", onClick: () => { const r = A.impresion.imprimirPendientes(); aviso(r.ok ? "Impreso" : "Sigue sin papel · cargá papel y probá de nuevo", { nivel: r.ok ? "ok" : "warn" }); } },
        });
      }
      if (p.facturacion.estado === "pendiente") aviso("ARCA no responde · la factura se reintenta sola", { nivel: "info", duracion: 5000 });
    }
    clearTimeout(timerVuelta);
    timerVuelta = setTimeout(() => {
      // con la vista previa abierta no se vuelve sola: la persona la está leyendo
      if (ctx.slots.cobro.querySelector(".cf-previa")) return;
      if (store.get().ui.pantalla === "confirmacion") A.pago.cerrarConfirmacion();
    }, TIEMPO_VUELTA_MS);
  }
  // si se abre la vista previa, se cancela el regreso; al cerrarla vuelve a correr
  ctx.slots.cobro.addEventListener("click", (ev) => {
    if (!ev.target.closest(".cf-ver")) return;
    if (ctx.slots.cobro.querySelector(".cf-previa")) { clearTimeout(timerVuelta); timerVuelta = null; }
    else vigilarConfirmacion(store.get());
  });

  function alCambiar(nuevo) {
    pintarChip();
    sincronizarPaneles(nuevo);
    for (const hoja of Object.values(abiertos)) hoja.render();
    vigilarPago(nuevo);
    vigilarConfirmacion(nuevo);
  }
  store.suscribir((nuevo, anterior) => { if (nuevo !== anterior) alCambiar(nuevo); });
  alCambiar(store.get());
}
