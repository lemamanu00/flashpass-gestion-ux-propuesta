/**
 * Ticket (columna derecha, F-06) con la marca "Verificado por …" (F-05).
 * Editable en S-02; de solo lectura mientras se cobra (S-03, S-04, S-05).
 */
import { abrirDescuento } from "./paneles.js";

export function montarTicket(contenedor, ctx) {
  const { store, formato } = ctx;
  const { h, boton, icono, aviso } = ctx.componentes;
  const { dinero, primerNombre } = formato;
  const A = store.acciones;

  function conDeshacer(texto) {
    aviso(texto, { nivel: "info", accion: { texto: "Deshacer", onClick: () => A.pedido.deshacer() }, duracion: 4000 });
  }

  function borrar(itemId) {
    if (A.pedido.quitarItem(itemId).ok) conDeshacer("Ítem borrado");
  }

  /** R-21: primer ítem que no cumple un grupo obligatorio → { item, falta } (texto "Falta elegir base"). */
  function incompleto(p) {
    for (const it of p.items) {
      const r = store.sel.puedeCerrarItem(it);
      if (!r.ok) return { item: it, falta: r.motivo.startsWith("Elegí ") ? `Falta elegir ${store.sel.grupo(r.grupoId)?.nombre.toLowerCase() ?? r.motivo.slice(6)}` : r.motivo };
    }
    return null;
  }

  function cobrar() {
    const pend = incompleto(store.sel.pedidoActual());
    if (pend) { A.pedido.reabrirItem(pend.item.id); return; } // lleva al paso que falta
    const sinCargo = store.sel.totalPedido(store.sel.pedidoActual()) === 0;
    const r = A.pago.iniciarCobro();
    if (r.ok && sinCargo) { // total $ 0: la autorización ya se dio con el descuento; se completa en un toque
      const p = store.sel.pedidoActual();
      const s = A.pago.registrarSinCargo({ autorizadoPor: p.descuento?.autorizadoPor });
      if (!s.ok) aviso("No se pudo registrar", { nivel: "warn" });
      return;
    }
    if (r.ok) return;
    if (r.motivo === "item_sin_stock") aviso("Hay ítems sin stock · sacalos del pedido para cobrar", { nivel: "warn" });
    else if (r.motivo === "item_incompleto") aviso(r.texto ?? "Falta completar el ítem", { nivel: "warn" });
  }

  /** Deslizar a la izquierda borra la línea (con Deshacer). */
  function deslizable(fila, itemId) {
    let x0 = null; let dx = 0;
    fila.addEventListener("pointerdown", (ev) => { if (ev.target.closest("button")) return; x0 = ev.clientX; dx = 0; });
    fila.addEventListener("pointermove", (ev) => {
      if (x0 == null) return;
      dx = Math.min(0, ev.clientX - x0);
      if (dx < -8) { fila.setPointerCapture?.(ev.pointerId); fila.style.transform = `translateX(${dx}px)`; }
    });
    const fin = () => {
      if (x0 == null) return;
      const borra = dx < -90;
      x0 = null; fila.style.transform = "";
      if (borra) borrar(itemId);
    };
    fila.addEventListener("pointerup", fin);
    fila.addEventListener("pointercancel", () => { x0 = null; fila.style.transform = ""; });
  }

  function linea(e, it, editable) {
    const v = store.sel.vistaItem(it);
    const simple = (store.sel.producto(it.productoId)?.gruposModificadores.length ?? 0) === 0;
    const verif = it.verificaciones?.[0];
    const falta = incompleto({ items: [it] })?.falta;
    const marcas = [
      falta ? h("span", { class: "tc-marca warn" }, icono("alert"), falta) : !it.cerrado && h("span", { class: "tc-marca info" }, "armando…"),
      verif && h("span", { class: "tc-marca ok" }, icono("check"), `Verificado por ${primerNombre(store.sel.persona(verif.personaId)?.nombre)}`),
      v.sinStock && h("span", { class: "tc-marca bad" }, icono("alert"), "Sin stock · sacalo del pedido"),
    ].filter(Boolean);
    const cuerpo = h(editable && !simple ? "button" : "div", {
      class: "tc-cuerpo", type: editable && !simple ? "button" : undefined,
      "aria-label": editable && !simple ? `Editar ${v.titulo}` : undefined,
      onClick: editable && !simple ? () => A.pedido.reabrirItem(it.id) : undefined,
    },
    h("span", { class: "tc-nombre" }, v.titulo),
    ...v.detalle.map((d) => h("span", { class: `tc-det${d.includes("+$") ? " extra" : ""}${d.startsWith("Nota:") ? " nota" : ""}` }, d)),
    marcas.length > 0 && h("span", { class: "tc-marcas" }, ...marcas));
    const controles = editable && h("div", { class: "tc-qty" },
      h("button", { type: "button", class: "btn tc-paso", "aria-label": it.cantidad === 1 ? "Borrar ítem" : "Restar uno", onClick: () => (it.cantidad === 1 ? borrar(it.id) : A.pedido.setCantidad(it.id, it.cantidad - 1)) },
        icono(it.cantidad === 1 ? "trash" : "minus")),
      h("span", { class: "tc-cant", "aria-label": `${it.cantidad} unidades` }, String(it.cantidad)),
      h("button", { type: "button", class: "btn tc-paso", "aria-label": "Sumar uno", onClick: () => A.pedido.setCantidad(it.id, it.cantidad + 1) }, icono("plus")));
    const fila = h("li", { class: `tc-linea${falta ? " incompleta" : ""}${e.ui.ultimoAgregadoId === it.id ? " nueva" : ""}${v.sinStock ? " sin-stock" : ""}` },
      h("div", { class: "tc-fila" }, cuerpo, h("span", { class: "tc-precio" }, dinero(v.precio))), controles);
    if (editable) deslizable(fila, it.id);
    return fila;
  }

  function render() {
    const e = store.get();
    const p = store.sel.pedidoActual();
    if (!p) { contenedor.replaceChildren(h("div", { class: "tc-vacio" }, "Sin pedido")); return; }
    const editable = e.ui.pantalla === "venta" && p.estado === "abierto";
    const t = store.sel.totales(p);
    const cobrando = e.ui.pantalla === "cobro" || e.ui.pantalla === "esperando";
    const pagado = cobrando ? store.sel.pagado(p) : 0; // en la confirmación el ticket muestra el total y listo
    const falta = store.sel.faltante(p);
    const items = p.items;
    // efectivo: "Pagó con $ X · Vuelto $ Y" (en el cobro con lo que se tipea; después, con lo registrado)
    const cobroEf = e.ui.pantalla === "cobro" && e.cobro?.medio === "efectivo" && e.cobro.recibido >= falta && falta > 0
      ? { recibido: e.cobro.recibido, vuelto: e.cobro.recibido - falta } : null;
    const pagoEf = e.ui.pantalla === "confirmacion" ? p.pagos.find((x) => x.medio === "efectivo" && x.estado === "aprobado") : null;
    const pagoEfectivo = cobroEf ?? (pagoEf?.recibido != null ? pagoEf : null);

    const cabeza = h("header", { class: "tc-cab" },
      h("div", { class: "tc-titulo" }, h("h2", {}, `Pedido #${p.numero}`),
        h("span", { class: "muted" }, items.length ? `${items.reduce((a, i) => a + i.cantidad, 0)} ${items.reduce((a, i) => a + i.cantidad, 0) === 1 ? "ítem" : "ítems"}` : "Vacío")),
      editable && h("div", { class: "tc-acciones" },
        boton({ texto: "En espera", icono: "pause", deshabilitado: !items.length, aria: "Poner en espera", onClick: () => { const r = A.pedido.ponerEnEspera(); if (r.ok) aviso(`#${p.numero} en espera`, { nivel: "info" }); } }),
        boton({ texto: "Vaciar", icono: "trash", variante: "fantasma", deshabilitado: !items.length, onClick: () => { if (A.pedido.vaciar().ok) conDeshacer("Pedido vaciado"); } })));

    const lista = items.length
      ? h("ul", { class: "tc-lineas" }, ...items.map((it) => linea(e, it, editable)))
      : h("div", { class: "tc-vacio" }, icono("receipt"), h("span", {}, "Tocá un producto para empezar"));

    const filaTotal = (rotulo, valor, clase = "") => h("div", { class: `tc-fila-total ${clase}`.trim() }, h("span", {}, rotulo), h("span", {}, valor));
    const desc = p.descuento;
    const pendiente = editable ? incompleto(p) : null;
    const pie = h("footer", { class: "tc-pie" },
      editable && items.length > 0 && !desc && h("div", { class: "tc-extras" },
        boton({ texto: "Descuento", variante: "fantasma", onClick: () => abrirDescuento(ctx, "descuento") }),
        boton({ texto: "Consumo del personal", variante: "fantasma", onClick: () => abrirDescuento(ctx, "consumo") })),
      desc && h("div", { class: "tc-desc" },
        h("span", {}, desc.tipo === "consumo_personal" ? `Consumo del personal ${desc.valor}%` : desc.tipo === "porcentaje" ? `Descuento ${desc.valor}%` : "Descuento", h("small", { class: "muted" }, ` · ${desc.motivo}`)),
        h("span", { class: "tc-desc-monto" }, `-${dinero(t.descuento)}`),
        editable && h("button", { type: "button", class: "btn ghost tc-quitar", "aria-label": "Quitar descuento", onClick: () => A.pedido.quitarDescuento() }, icono("x"))),
      pagoEfectivo && filaTotal(`Pagó con ${dinero(pagoEfectivo.recibido)}`, `Vuelto ${dinero(pagoEfectivo.vuelto)}`, "ok"),
      pagado > 0 && filaTotal("Pagado", dinero(pagado), "ok"),
      h("div", { class: "tc-total", "aria-live": "polite" }, h("span", {}, pagado > 0 ? "Faltan" : "Total"), h("strong", {}, dinero(pagado > 0 ? falta : t.total))),
      editable && boton({ texto: !items.length ? "Tocá un producto para empezar" : pendiente ? `Completá el ${store.sel.producto(pendiente.item.productoId)?.nombre.toLowerCase() ?? "ítem"}` : t.total === 0 ? "Registrar sin cargo" : `Cobrar ${dinero(t.total)}`, variante: "primario", grande: true, deshabilitado: !items.length, onClick: cobrar }),
      e.ui.pantalla === "cobro" && pagado === 0 && boton({ texto: "Volver al pedido", icono: "left", onClick: () => A.pago.volverAlPedido() }));

    contenedor.replaceChildren(cabeza, lista, pie);
  }

  render();
  store.suscribir((nuevo, anterior) => { if (nuevo !== anterior) render(); });
}
