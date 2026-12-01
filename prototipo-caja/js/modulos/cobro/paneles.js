/**
 * Paneles del módulo de cobro: En espera (F-14, S-09), Historial (F-15, S-08), Anulación (F-16),
 * Abrir cajón (F-18) y Descuentos / Consumo del personal (F-17). Todo lo restringido pasa por autorizarEncargado (R-01).
 * Cada `abrirX(ctx, onCerrar)` devuelve `{ cerrar(), render() }`; index.js llama `render()` en cada cambio del store.
 */
import { mediosDe, textoFactura, personaNombre, impresionesDe } from "./util.js";

const chipsMotivo = (ctx, lista, actual, onElegir) => {
  const { h } = ctx.componentes;
  return h("div", { class: "pn-chips", role: "group", "aria-label": "Motivo" },
    ...lista.map((m) => h("button", { type: "button", class: "chip", "aria-pressed": String(actual === m), onClick: () => onElegir(m) }, m)));
};

// ------------------------------------------------------------------ En espera (S-09)

export function abrirEspera(ctx, onCerrar) {
  const { store, formato, datos } = ctx;
  const { h, hoja, aviso, icono, boton } = ctx.componentes;
  const A = store.acciones;
  let descartando = null; let motivo = null;
  const v = hoja({ titulo: "Pedidos en espera", lado: "derecha", ancho: "media", onCerrar });

  function render() {
    const lista = store.sel.pedidosEnEspera();
    if (!lista.length) { queueMicrotask(() => A.ui.cerrarPanel()); return; }
    if (descartando && !lista.some((p) => p.id === descartando.id)) descartando = null;
    if (descartando) {
      const p = descartando;
      v.setTitulo(`Descartar #${p.numero}`);
      v.cuerpo.replaceChildren(h("div", { class: "pn-col" },
        h("p", { class: "muted" }, `Pedido #${p.numero} · ${formato.dinero(store.sel.totalPedido(p))}. ¿Por qué se descarta?`),
        chipsMotivo(ctx, datos.sugerencias.motivosDescarteEspera, motivo, (m) => { motivo = m; render(); }),
        h("div", { class: "pn-fila-botones" },
          boton({ texto: "Volver", onClick: () => { descartando = null; motivo = null; render(); } }),
          boton({ texto: `Descartar #${p.numero}`, variante: "peligro", deshabilitado: !motivo, onClick: () => {
            const r = A.pedido.descartarEnEspera(p.id, { motivo });
            if (r.ok) { aviso(`#${p.numero} descartado`, { nivel: "info" }); descartando = null; motivo = null; }
          } }))));
      return;
    }
    v.setTitulo("Pedidos en espera");
    v.cuerpo.replaceChildren(h("ul", { class: "pn-lista" }, ...lista.map((p) => {
      const sinStock = p.items.some((it) => store.sel.itemSinStock(it));
      return h("li", { class: "pn-espera" },
        h("button", { type: "button", class: "pn-espera-main", onClick: () => {
          const r = A.pedido.retomar(p.id);
          if (!r.ok) aviso("No se pudo retomar el pedido", { nivel: "warn" });
        } },
        h("strong", {}, `#${p.numero}`),
        h("span", { class: "pn-espera-det" }, `${personaNombre(store.get(), p.tomadoPor)} · ${formato.hace(p.creadoEn)} · ${p.items.reduce((a, i) => a + i.cantidad, 0)} ${p.items.reduce((a, i) => a + i.cantidad, 0) === 1 ? "ítem" : "ítems"}`,
          sinStock && h("em", { class: "pn-aviso-linea" }, icono("alert"), "Un ítem se quedó sin stock")),
        h("strong", { class: "pn-monto" }, formato.dinero(store.sel.totalPedido(p))),
        icono("right")),
        h("button", { type: "button", class: "btn ghost", "aria-label": `Descartar #${p.numero}`, onClick: () => { descartando = p; render(); } }, icono("trash")));
    })));
  }
  render();
  return { cerrar: v.cerrar, render };
}

// ------------------------------------------------------------------ Abrir cajón (F-18)

export function abrirCajon(ctx, onCerrar) {
  const { store, datos } = ctx;
  const { h, hoja, aviso, boton, autorizarEncargado } = ctx.componentes;
  let motivo = null;
  const v = hoja({ titulo: "Abrir cajón sin venta", lado: "centro", ancho: "angosta", onCerrar });

  async function confirmar() {
    const aut = await autorizarEncargado({ titulo: "Abrir cajón", detalle: `Motivo: ${motivo}` });
    if (!aut) return;
    const r = store.acciones.caja.abrirCajon({ personaId: store.get().operadorId, motivo, autorizadoPor: aut.id });
    if (r.ok) { aviso("Cajón abierto · quedó registrado", { nivel: "ok" }); store.acciones.ui.cerrarPanel(); }
    else aviso(r.motivo === "caja_cerrada" ? "La caja está cerrada" : "No se pudo abrir el cajón", { nivel: "warn" });
  }

  function render() {
    v.cuerpo.replaceChildren(h("div", { class: "pn-col" },
      h("p", { class: "muted" }, "Pide PIN de encargado. Elegí el motivo."),
      chipsMotivo(ctx, datos.sugerencias.motivosCajon, motivo, (m) => { motivo = m; render(); }),
      boton({ texto: "Abrir cajón", variante: "primario", grande: true, deshabilitado: !motivo, onClick: confirmar })));
  }
  render();
  return { cerrar: v.cerrar, render: () => {} };
}

// ------------------------------------------------------------------ Descuento / Consumo del personal (F-17)

export function abrirDescuento(ctx, modo) {
  const { store, formato } = ctx;
  const { h, hoja, aviso, boton, tecladoNumerico, autorizarEncargado } = ctx.componentes;
  const consumo = modo === "consumo";
  let tipo = consumo ? "consumo_personal" : "porcentaje";
  let motivo = null;
  const motivos = consumo ? ["Comida del turno", "Prueba de producto", "Otro"] : ctx.datos.sugerencias.motivosDescuento;
  const p = store.sel.pedidoActual();
  const teclado = tecladoNumerico({ modo: "cantidad", longitud: 6, visor: true, valor: consumo ? 100 : null, onCambio: () => pintarResumen() });
  const resumen = h("div", { class: "pn-resumen" });
  const cuerpo = h("div", { class: "pn-col" });
  const v = hoja({ titulo: consumo ? "Consumo del personal" : "Descuento", lado: "centro", ancho: "media", cerrarConFondo: false, onCerrar: () => teclado.destruir(), contenido: cuerpo });

  const valor = () => Math.round(Number(teclado.valor()) || 0);
  const montoPrevio = () => store.sel.descuentoMonto({ items: p.items, descuento: { tipo, valor: valor() } });
  const valido = () => valor() > 0 && (tipo === "monto" || valor() <= 100);

  function pintarResumen() {
    const m = montoPrevio();
    resumen.replaceChildren(h("span", { class: "muted" }, "Total con descuento"), h("strong", {}, formato.dinero(store.sel.subtotalPedido(p) - m)));
    if (boton1) { boton1.setDeshabilitado(!(valido() && motivo)); boton1.setTexto(textoBoton()); }
  }
  const textoBoton = () => (consumo ? `Marcar consumo del personal · ${valor()}%` : `Aplicar descuento · -${formato.dinero(montoPrevio())}`);

  async function aplicar() {
    const aut = await autorizarEncargado({ titulo: consumo ? "Consumo del personal" : "Descuento", detalle: `${motivo} · -${formato.dinero(montoPrevio())}` });
    if (!aut) return;
    const r = store.acciones.pedido.setDescuento({ tipo, valor: valor(), motivo, autorizadoPor: aut.id });
    if (r.ok) { aviso(consumo ? "Consumo del personal aplicado" : "Descuento aplicado", { nivel: "ok" }); v.cerrar(); }
    else aviso("No se pudo aplicar", { nivel: "warn" });
  }

  let boton1 = null;
  function armar() {
    boton1 = boton({ texto: textoBoton(), variante: "primario", grande: true, deshabilitado: true, onClick: aplicar });
    cuerpo.replaceChildren(
      !consumo && h("div", { class: "pn-seg", role: "group", "aria-label": "Tipo de descuento" },
        ...[["porcentaje", "Porcentaje %"], ["monto", "Monto $"]].map(([t, rot]) =>
          h("button", { type: "button", class: "chip", "aria-pressed": String(tipo === t), onClick: () => { tipo = t; teclado.limpiar(); armar(); } }, rot))),
      h("div", { class: "pn-cols" }, h("div", { class: "pn-col" }, h("p", { class: "muted pn-etq" }, tipo === "monto" ? "Monto del descuento ($)" : "Porcentaje (%)"), teclado.el),
        h("div", { class: "pn-col" },
          tipo !== "monto" && h("div", { class: "pn-chips" }, ...(consumo ? [100, 50] : [10, 15, 20]).map((n) =>
            h("button", { type: "button", class: "chip", onClick: () => { teclado.set(n); pintarResumen(); } }, `${n}%`))),
          h("p", { class: "muted pn-etq" }, "Motivo"),
          chipsMotivo(ctx, motivos, motivo, (m) => { motivo = m; armar(); }),
          resumen)),
      boton1);
    pintarResumen();
  }
  armar();
}

// ------------------------------------------------------------------ Historial (S-08) y anulación (F-15, F-16)

export function abrirHistorial(ctx, onCerrar) {
  const { store, formato, datos } = ctx;
  const { h, hoja, aviso, icono, boton, autorizarEncargado } = ctx.componentes;
  const { dinero, hora } = formato;
  const A = store.acciones;
  let abierto = null;       // pedidoId expandido
  let anulando = null;      // { pedidoId, ids:Set, motivo }
  const v = hoja({ titulo: "Historial del turno", lado: "derecha", ancho: "ancha", onCerrar });

  const imprimir = (r, ok, mal) => {
    if (r.ok) aviso(ok, { nivel: "ok" });
    else aviso(r.motivo === "sin_papel" ? "Sin papel · cargá papel y probá de nuevo" : mal, { nivel: "warn" });
  };

  async function reimprimirComprobante(p) {
    const e = store.get();
    const imp = [...impresionesDe(e, p.id)].reverse().find((i) => ["factura", "no_valido", "factura_pendiente"].includes(i.tipo));
    if (!imp) return aviso("No hay comprobante para reimprimir", { nivel: "warn" });
    let autorizadoPor;
    if (imp.tipo === "factura" && imp.estado === "impresa") {
      const aut = await autorizarEncargado({ titulo: "Reimprimir factura", detalle: `#${p.numero} · ${p.facturacion.numeroComprobante}` });
      if (!aut) return;
      autorizadoPor = aut.id;
    }
    imprimir(A.impresion.reimprimir(imp.id, { autorizadoPor }), "Comprobante reimpreso", "No se pudo reimprimir");
  }

  function reimprimirComanda(p) {
    const imp = [...impresionesDe(store.get(), p.id)].reverse().find((i) => i.tipo === "comanda");
    if (!imp) return;
    imprimir(A.impresion.reimprimir(imp.id), "Comanda reimpresa", "No se pudo reimprimir");
  }

  function reintentarFactura(p) {
    const r = A.facturacion.reintentar(p.id);
    if (r.ok) aviso(`#${p.numero} facturada · ${r.numeroComprobante}`, { nivel: "ok" });
    else aviso("ARCA no responde · sigue en cola y se reintenta sola", { nivel: "warn" });
  }

  async function confirmarAnulacion(p, monto, parcial) {
    const { motivo, ids } = anulando;
    const aut = await autorizarEncargado({ titulo: `${parcial ? "Devolver" : "Anular"} #${p.numero}`, detalle: `${motivo} · ${dinero(monto)}` });
    if (!aut) return;
    anulando = null; abierto = null; // antes de mutar: el store redibuja el panel en el acto
    const r = A.venta.anular(p.id, { motivo, autorizadoPor: aut.id, itemIds: parcial ? [...ids] : undefined });
    if (!r.ok) return aviso("No se pudo anular", { nivel: "warn" });
    const partes = [`#${p.numero} ${r.anulada ? "anulada" : "devuelta en parte"}`];
    if (r.notaCredito) partes.push(`nota de crédito ${r.notaCredito.numero}`);
    if (r.efectivo > 0) partes.push(`salen ${dinero(r.efectivo)} del cajón`);
    aviso(partes.join(" · "), { nivel: "ok", duracion: 6000 });
  }

  function vistaAnular() {
    const e = store.get();
    const p = store.sel.pedido(anulando.pedidoId);
    const devueltos = new Set(e.devoluciones.filter((x) => x.pedidoId === p.id).flatMap((x) => x.itemIds));
    const disponibles = p.items.filter((i) => !devueltos.has(i.id));
    for (const id of [...anulando.ids]) if (devueltos.has(id)) anulando.ids.delete(id);
    const elegidos = disponibles.filter((i) => anulando.ids.has(i.id));
    const total = store.sel.totalPedido(p);
    const monto = Math.min(elegidos.reduce((a, i) => a + i.precioUnitario * i.cantidad, 0), total);
    const parcial = elegidos.length < disponibles.length || devueltos.size > 0;
    v.setTitulo(`${parcial ? "Devolver" : "Anular"} #${p.numero}`);
    v.cuerpo.replaceChildren(h("div", { class: "pn-col" },
      p.facturacion.estado === "autorizada" && h("p", { class: "muted" }, "Estaba facturada: se emite la nota de crédito y se imprime."),
      h("ul", { class: "pn-lista" }, ...disponibles.map((it) => {
        const t = store.sel.vistaItem(it);
        const on = anulando.ids.has(it.id);
        return h("li", {}, h("button", { type: "button", class: "pn-item-dev", "aria-pressed": String(on), onClick: () => { on ? anulando.ids.delete(it.id) : anulando.ids.add(it.id); vistaAnular(); } },
          h("span", { class: "pn-casilla" }, on && icono("check")), h("span", { class: "pn-item-t" }, t.titulo), h("strong", {}, dinero(t.precio))));
      })),
      h("p", { class: "muted pn-etq" }, "Motivo"),
      chipsMotivo(ctx, datos.sugerencias.motivosAnulacion, anulando.motivo, (m) => { anulando.motivo = m; vistaAnular(); }),
      h("div", { class: "pn-fila-botones" },
        boton({ texto: "Volver", onClick: () => { anulando = null; render(); } }),
        boton({ texto: `${parcial ? "Devolver" : "Anular"} · ${dinero(monto)}`, variante: "primario", deshabilitado: !anulando.motivo || !elegidos.length, onClick: () => confirmarAnulacion(p, monto, parcial) }))));
  }

  const chipFactura = (p) => {
    const f = p.facturacion.estado;
    const texto = f === "autorizada" ? "Autorizada" : f === "pendiente" ? "Pendiente" : "No facturada";
    return h("span", { class: `pn-estado ${f}` }, f === "autorizada" && icono("check"), f === "pendiente" && icono("clock"), texto);
  };

  function fila(e, p) {
    const impPend = impresionesDe(e, p.id).filter((i) => i.estado === "pendiente").length;
    const dev = e.devoluciones.some((x) => x.pedidoId === p.id);
    const anulada = p.estado === "anulado";
    const nc = e.notasCredito.find((x) => x.pedidoId === p.id);
    const sel = abierto === p.id;
    return h("li", { class: `pn-venta${sel ? " abierta" : ""}${anulada ? " anulada" : ""}` },
      h("button", { type: "button", class: "pn-venta-fila", "aria-expanded": String(sel), onClick: () => { abierto = sel ? null : p.id; render(); } },
        h("strong", { class: "pn-num" }, `#${p.numero}`),
        h("span", { class: "pn-hora" }, hora(p.cobradoEn)),
        h("span", { class: "pn-quien" }, formato.primerNombre(personaNombre(e, p.tomadoPor))),
        h("span", { class: "pn-medio" }, mediosDe(p)),
        h("strong", { class: "pn-monto" }, dinero(store.sel.totalPedido(p))),
        h("span", { class: "pn-estados" }, anulada
            ? h("span", { class: "pn-estado anulada" }, nc ? `Anulada · NC ${nc.numero}` : "Anulada")
            : [dev && h("span", { class: "pn-estado" }, "Devolución parcial"), chipFactura(p)],
          impPend > 0 && h("span", { class: "pn-estado pendiente" }, icono("printer"), "Sin imprimir"))),
      sel && h("div", { class: "pn-acciones" },
        boton({ texto: "Reimprimir comanda", icono: "printer", onClick: () => reimprimirComanda(p) }),
        boton({ texto: "Reimprimir comprobante", icono: "receipt", onClick: () => reimprimirComprobante(p) }),
        p.facturacion.estado === "pendiente" && boton({ texto: "Reintentar factura", onClick: () => reintentarFactura(p) }),
        !anulada && boton({ texto: "Anular / devolver", variante: "peligro", onClick: () => {
          const devueltos = new Set(e.devoluciones.filter((x) => x.pedidoId === p.id).flatMap((x) => x.itemIds));
          anulando = { pedidoId: p.id, ids: new Set(p.items.filter((i) => !devueltos.has(i.id)).map((i) => i.id)), motivo: null };
          render();
        } })));
  }

  function render() {
    if (anulando) { vistaAnular(); return; }
    v.setTitulo("Historial del turno");
    const e = store.get();
    const ventas = store.sel.ventasDelTurno();
    const pendFact = e.pedidos.filter((p) => p.facturacion.estado === "pendiente").length;
    const pendImp = e.impresiones.filter((i) => i.estado === "pendiente").length;
    const total = ventas.filter((p) => p.estado !== "anulado").reduce((a, p) => a + store.sel.totalPedido(p), 0);
    v.cuerpo.replaceChildren(h("div", { class: "pn-col" },
      pendFact > 0 && h("div", { class: "pn-banner warn" }, icono("clock"),
        h("span", {}, `${pendFact} ${pendFact === 1 ? "factura pendiente" : "facturas pendientes"} · se reintentan solas`),
        boton({ texto: "Reintentar ahora", onClick: () => { const r = A.facturacion.reintentarCola(); aviso(r.ok ? `${r.autorizadas} autorizadas` : "ARCA no responde · sigue en cola", { nivel: r.ok ? "ok" : "warn" }); } })),
      pendImp > 0 && h("div", { class: "pn-banner warn" }, icono("printer"),
        h("span", {}, `${pendImp} ${pendImp === 1 ? "impresión pendiente" : "impresiones pendientes"}`),
        boton({ texto: "Reimprimir", onClick: () => imprimir(A.impresion.imprimirPendientes(), "Impresiones enviadas", "No se pudo imprimir") })),
      ventas.length
        ? h("p", { class: "muted" }, (() => {
          const anuladas = ventas.filter((p) => p.estado === "anulado").length;
          const validas = ventas.length - anuladas;
          return `${validas} ${validas === 1 ? "venta" : "ventas"}${anuladas ? ` · ${anuladas} ${anuladas === 1 ? "anulada" : "anuladas"}` : ""} · ${dinero(total)}`;
        })())
        : h("p", { class: "muted pn-vacio" }, "Todavía no hay ventas en este turno"),
      h("ul", { class: "pn-lista" }, ...ventas.map((p) => fila(e, p)))));
  }
  render();
  return { cerrar: v.cerrar, render };
}
