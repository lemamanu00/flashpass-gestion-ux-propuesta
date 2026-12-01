/**
 * Pantallas de la columna central durante el cobro:
 *   S-03 Cobro (F-07) · S-04 Esperando pago (F-08) · S-05 Confirmación e impresión (F-09, R-14).
 * Se redibujan en cada cambio del store; el estado local (parte a cobrar, CUIT a confirmar, vista previa abierta) vive acá.
 */
import { MEDIOS, MEDIO_TEXTO, MEDIO_CORTO, TERMINAL_TEXTO, billetesRapidos, mediosDe, personaNombre, impresionesDe } from "./util.js";
import { papelDe } from "./papel.js";

export function montarPantallas(contenedor, ctx) {
  const { store, formato } = ctx;
  const { h, boton, icono, aviso, tecladoNumerico } = ctx.componentes;
  const { dinero } = formato;
  const A = store.acciones;
  const local = { rechazoOculto: -1, dividir: false, parte: null, cuitPendiente: null, reemplazar: false, previa: false, ventaId: null };
  let teclados = [];

  const interruptor = (texto, activo, onClick, sub) =>
    h("button", { type: "button", class: "co-sw", role: "switch", "aria-checked": String(!!activo), onClick },
      h("span", { class: "co-sw-t" }, texto, sub && h("small", { class: "muted" }, sub)),
      h("span", { class: "co-sw-estado" }, activo ? "Sí" : "No"));

  function nuevoTeclado(opts) { const t = tecladoNumerico(opts); teclados.push(t); return t; }

  // ------------------------------------------------------------------ S-03 · Cobro
  function cobro(e, p) {
    const c = e.cobro; if (!c) return null;
    const total = store.sel.totalPedido(p);
    if (total === 0) return sinCargo(p);
    const pagado = store.sel.pagado(p);
    const falta = store.sel.faltante(p);
    const dividiendo = local.dividir || pagado > 0;
    const medio = c.medio;
    const efectivo = medio === "efectivo";
    const electronico = !efectivo;
    const parteActual = () => (dividiendo ? Math.min(local.parte ?? 0, falta) : falta); // se lee al tocar: el teclado de la parte no redibuja
    const parte = parteActual();
    const necesitaCuit = c.facturar && c.tipoFactura === "A" && !c.cuit;
    const ultimo = p.pagos.at(-1);
    const rechazo = ultimo?.estado === "rechazado" && ultimo.medio === medio && local.rechazoOculto !== p.pagos.length ? ultimo.motivoRechazo : null;
    const ocultarRechazo = () => { local.rechazoOculto = p.pagos.length; };

    // botón principal
    const recibido = c.recibido ?? parte;
    const faltaEfectivo = efectivo && !dividiendo && c.recibido != null && c.recibido < parte ? parte - c.recibido : 0;
    let bloqueo = null;
    if (necesitaCuit) bloqueo = "Cargá el CUIT para facturar A";
    else if (dividiendo && !(parte > 0)) bloqueo = "Ingresá el monto de esta parte";
    else if (faltaEfectivo) bloqueo = `Faltan ${dinero(faltaEfectivo)}`;
    const sufijo = medio === "debito" || medio === "credito" ? `${MEDIO_TEXTO[medio]} · ${TERMINAL_TEXTO[c.terminal]}` : MEDIO_TEXTO[medio];
    const principal = boton({
      texto: bloqueo ?? `Cobrar ${dinero(parte)} · ${sufijo}`, variante: "primario", grande: true, deshabilitado: !!bloqueo,
      onClick: () => {
        const monto = parteActual();
        local.parte = null; local.reemplazar = false; // antes de mutar: el store redibuja en el acto
        if (efectivo) {
          const r = A.pago.registrarEfectivo({ monto, recibido: dividiendo ? undefined : (c.recibido ?? undefined) });
          if (!r.ok) aviso("No se pudo registrar el cobro", { nivel: "warn" });
        } else {
          const r = A.pago.iniciarElectronico({ medio, monto, terminal: c.terminal });
          if (!r.ok) aviso(r.motivo === "sin_conexion" ? "Sin conexión · cobrá en efectivo" : "No se pudo iniciar el cobro", { nivel: "warn" });
        }
      },
    });

    // columna izquierda: medio, Point, facturación, dividir
    const medios = h("div", { class: "co-medios", role: "group", "aria-label": "Medio de pago" },
      ...MEDIOS.map((m) => {
        const off = store.sel.medioDeshabilitado(m);
        return h("button", { type: "button", class: "co-medio", "aria-pressed": String(m === medio), disabled: off, onClick: () => { local.reemplazar = false; ocultarRechazo(); A.pago.elegirMedio(m); } },
          h("span", {}, MEDIO_CORTO[m]), off && h("small", {}, "Sin conexión"));
      }));
    const point = (medio === "debito" || medio === "credito") && h("div", { class: "co-bloque" },
      h("p", { class: "co-etq" }, "Point"),
      h("div", { class: "co-medios dos", role: "group", "aria-label": "Point" },
        ...Object.entries(TERMINAL_TEXTO).map(([t, rot]) => h("button", { type: "button", class: "co-medio", "aria-pressed": String(c.terminal === t), onClick: () => A.pago.elegirTerminal(t) }, h("span", {}, rot)))));
    const facturar = h("div", { class: "co-bloque" },
      h("p", { class: "co-etq" }, "Factura"),
      interruptor("Facturar", c.facturar, () => A.pago.setFacturar(!c.facturar)),
      c.facturar && interruptor("Factura A", c.tipoFactura === "A", () => { local.cuitPendiente = null; A.pago.setFacturaA(c.tipoFactura !== "A"); }, c.cuit ? `${formato.cuit(c.cuit)} · ${c.razonSocial ?? ""}` : "Pide CUIT"));
    const dividir = pagado === 0 && interruptor("Dividir pago", local.dividir, () => { ocultarRechazo(); local.dividir = !local.dividir; local.parte = null; A.pago.setRecibido(0); render(); }, "Cobrar una parte con cada medio");

    // columna derecha
    let derecha;
    if (necesitaCuit) derecha = panelCuit();
    else if (dividiendo) derecha = panelParte(falta, () => principal.setTexto(`Cobrar ${dinero(Math.min(local.parte ?? 0, falta))} · ${sufijo}`), principal);
    else if (efectivo) derecha = panelEfectivo(c, total);
    else derecha = h("div", { class: "co-electronico" }, icono(medio === "qr_mp" ? "receipt" : "cash"),
      h("strong", {}, medio === "qr_mp" ? "El cliente ve el QR en su pantalla" : medio === "transferencia" ? "El cliente ve el alias para transferir" : "El cliente ve “Pasá tu tarjeta”"),
      h("span", { class: "muted" }, medio === "transferencia" ? "Confirmás con Recibida cuando llegue." : "Se confirma sola al recibir el pago."));

    return h("div", { class: "co" },
      h("header", { class: "co-cab" }, h("h2", {}, "Cobro"),
        h("div", { class: "co-monto", "aria-live": "polite" },
          pagado > 0 ? [h("small", { class: "muted" }, `Pagado ${dinero(pagado)} · Faltan`), h("strong", {}, dinero(falta))] : [h("small", { class: "muted" }, "Total"), h("strong", {}, dinero(total))])),
      rechazo && h("div", { class: "co-rechazo", role: "alert" }, icono("alert"), h("span", {}, `${rechazo}. Probá de nuevo o cambiá el medio.`)),
      h("div", { class: "co-cuerpo" },
        h("div", { class: "co-izq" }, h("p", { class: "co-etq" }, "Medio de pago"), medios, point, facturar, dividir),
        h("div", { class: "co-der" }, derecha)),
      h("footer", { class: "co-pie" }, principal));
  }

  /** Total $ 0 (descuento 100% o consumo del personal sin cargo): sin medio, sin factura, sin vuelto. */
  function sinCargo(p) {
    const leyenda = p.descuento?.tipo === "consumo_personal" ? "Consumo del personal" : "Descuento 100%";
    return h("div", { class: "co es" },
      h("div", { class: "es-centro" }, icono("receipt", "es-icono"),
        h("strong", { class: "es-monto" }, dinero(0)),
        h("p", { class: "es-estado" }, `Sin cargo · ${leyenda}`),
        h("p", { class: "muted" }, `Autorizó ${personaNombre(store.get(), p.descuento?.autorizadoPor)} · no se factura ni se cobra`),
        boton({ texto: "Registrar sin cargo", variante: "primario", grande: true, icono: "check", onClick: () => {
          const r = A.pago.registrarSinCargo();
          if (!r.ok) aviso("No se pudo registrar", { nivel: "warn" });
        } })));
  }

  function panelEfectivo(c, total) {
    const rapidos = billetesRapidos(total);
    const recibido = c.recibido;
    const tk = nuevoTeclado({
      modo: "monto", valor: recibido, etiqueta: "Recibido",
      onCambio: (v) => { local.reemplazar = false; A.pago.setRecibido(v); },
    });
    if (local.reemplazar && recibido) tk.set(recibido, { reemplazar: true });
    const vuelto = recibido == null ? null : recibido - total;
    return h("div", { class: "co-efectivo" },
      h("div", { class: "co-billetes", role: "group", "aria-label": "Billetes rápidos" },
        h("button", { type: "button", class: "co-billete", "aria-pressed": String(recibido == null), onClick: () => { local.reemplazar = false; A.pago.setRecibido(0); } }, "Justo"),
        ...rapidos.map((b) => h("button", { type: "button", class: "co-billete", "aria-pressed": String(recibido === b), onClick: () => { local.reemplazar = true; A.pago.setRecibido(b); } }, dinero(b)))),
      tk.el,
      h("div", { class: `co-vuelto ${vuelto == null ? "" : vuelto >= 0 ? "ok" : "falta"}`, "aria-live": "polite" },
        vuelto == null ? h("span", { class: "muted" }, "Paga justo · tocá un billete si recibís más")
          : vuelto >= 0 ? [h("small", {}, "Vuelto"), h("strong", {}, dinero(vuelto))] : [h("small", {}, "Faltan"), h("strong", {}, dinero(-vuelto))]));
  }

  function panelParte(falta, alCambiar) {
    const tk = nuevoTeclado({ modo: "monto", max: falta, valor: local.parte, etiqueta: `Monto de esta parte · faltan ${dinero(falta)}`, onCambio: (v) => { local.parte = v || null; alCambiar(); const b = contenedor.querySelector(".co-pie .btn"); if (b) b.disabled = !(v > 0); } });
    return h("div", { class: "co-efectivo" }, tk.el,
      h("div", { class: "co-billetes" }, h("button", { type: "button", class: "co-billete", onClick: () => { local.parte = Math.round(falta / 2); render(); } }, `Mitad · ${dinero(Math.round(falta / 2))}`),
        h("button", { type: "button", class: "co-billete", onClick: () => { local.parte = falta; render(); } }, `Todo · ${dinero(falta)}`)));
  }

  function panelCuit() {
    const pend = local.cuitPendiente;
    if (pend) {
      return h("div", { class: "co-cuit" },
        h("p", { class: "co-etq" }, "¿Es esta razón social?"),
        h("strong", { class: "co-razon" }, pend.razonSocial), h("span", { class: "muted" }, `CUIT ${formato.cuit(pend.cuit)}`),
        h("div", { class: "pn-fila-botones" },
          boton({ texto: "Corregir", onClick: () => { local.cuitPendiente = null; render(); } }),
          boton({ texto: "Confirmar", icono: "check", onClick: () => { const r = A.pago.setCuit(pend.cuit, pend.razonSocial); if (r.ok) { local.cuitPendiente = null; } else aviso("CUIT inválido", { nivel: "warn" }); } })));
    }
    const tk = nuevoTeclado({
      modo: "cuit", etiqueta: "CUIT del cliente",
      onCompleto: (cuit) => {
        const r = A.facturacion.consultarCuit(cuit);
        if (!r.ok) { tk.sacudir(); aviso("CUIT inválido · revisá los números", { nivel: "warn" }); return; }
        local.cuitPendiente = { cuit: r.cuit, razonSocial: r.razonSocial }; render();
      },
    });
    return h("div", { class: "co-cuit" }, tk.el, h("p", { class: "muted co-ayuda" }, "Al completar los 11 dígitos se valida y aparece la razón social."));
  }

  // ------------------------------------------------------------------ S-04 · Esperando pago
  function esperando(e, p) {
    const pend = store.sel.pagoPendiente(p);
    if (!pend) return null;
    const transf = pend.medio === "transferencia";
    const titulo = pend.medio === "qr_mp" ? "Esperando el pago del QR…" : transf ? "Esperando la transferencia…"
      : `Pasá la tarjeta en la ${TERMINAL_TEXTO[pend.terminal]}`;
    return h("div", { class: "co es" },
      h("div", { class: "es-centro" },
        icono("clock", "es-icono"),
        h("p", { class: "es-medio" }, `${MEDIO_TEXTO[pend.medio]}${pend.terminal ? ` · ${TERMINAL_TEXTO[pend.terminal]}` : ""}`),
        h("strong", { class: "es-monto" }, dinero(pend.monto)),
        h("p", { class: "es-estado", role: "status" }, titulo),
        transf && h("div", { class: "es-alias" }, h("span", { class: "muted" }, "Alias"), h("strong", {}, e.alias.alias), h("span", { class: "muted" }, `CVU ${e.alias.cvu}`)),
        !transf && h("p", { class: "muted" }, "Se confirma sola al llegar el pago (simulación: 3 a 6 s)."),
        transf && boton({ texto: `Recibida · ${dinero(pend.monto)}`, variante: "primario", grande: true, icono: "check", onClick: () => A.pago.aprobarPendiente() })),
      h("footer", { class: "co-pie es-pie" },
        boton({ texto: "Cambiar medio de pago", onClick: () => A.pago.cancelarPendiente() }),
        boton({ texto: "Cancelar cobro", variante: "fantasma", onClick: () => A.pago.cancelarPendiente() })));
  }

  // ------------------------------------------------------------------ S-05 · Confirmación e impresión
  function confirmacion(e) {
    const p = store.sel.pedido(e.ui.ultimaVentaId);
    if (!p) return null;
    const imps = impresionesDe(e, p.id);
    const sinPapel = imps.some((i) => i.estado === "pendiente");
    const comprobante = imps.find((i) => i.tipo !== "comanda");
    const efectivo = p.pagos.find((x) => x.medio === "efectivo" && x.vuelto > 0);
    const textoComprobante = p.sinCargo ? `Sin cargo · ${p.sinCargo.leyenda}` : p.facturacion.estado === "autorizada" ? `Factura ${p.facturacion.tipo} · ${p.facturacion.numeroComprobante}`
      : p.facturacion.estado === "pendiente" ? "Factura pendiente · se reintenta sola" : "Ticket “No válido como factura”";
    const estadoImp = (i) => (i?.estado === "pendiente" ? "Sin imprimir" : "Impresa");

    const vista = local.previa && h("div", { class: "cf-previa" },
      ...imps.filter((i) => ["comanda", comprobante?.tipo].includes(i.tipo) && i.tipo !== "nota_credito").slice(0, 2).map((i) => papelDe(ctx, e, p, i.tipo)));
    return h("div", { class: "co cf" },
      h("div", { class: "cf-cab" }, icono("check", "cf-check"),
        h("div", { class: "cf-tit" }, h("h2", {}, `#${p.numero} cobrado`), h("p", { class: "muted" }, [mediosDe(p), `${personaNombre(e, p.tomadoPor)}`].join(" · ")))),
      efectivo && h("div", { class: "co-vuelto ok" }, h("small", {}, "Vuelto"), h("strong", {}, dinero(efectivo.vuelto))),
      h("section", { class: "cf-imp", "aria-label": "Impresión" },
        h("div", { class: "cf-imp-fila" }, icono("printer"), h("span", {}, "Comanda"), h("strong", { class: imps.find((i) => i.tipo === "comanda")?.estado === "pendiente" ? "pend" : "" }, estadoImp(imps.find((i) => i.tipo === "comanda")))),
        !p.sinCargo && h("div", { class: "cf-imp-fila" }, icono("receipt"), h("span", {}, textoComprobante), h("strong", { class: comprobante?.estado === "pendiente" ? "pend" : "" }, p.facturacion.estado === "pendiente" ? "En cola" : estadoImp(comprobante))),
        sinPapel && h("div", { class: "co-rechazo cf-aviso", role: "alert" }, icono("alert"), h("span", {}, "La impresora no responde · la venta quedó registrada."),
          boton({ texto: "Reimprimir", onClick: () => { const r = A.impresion.imprimirPendientes(); aviso(r.ok ? "Impreso" : "Sigue sin papel · cargá papel y probá de nuevo", { nivel: r.ok ? "ok" : "warn" }); } })),
        h("button", { type: "button", class: "btn cf-ver", "aria-expanded": String(local.previa), onClick: () => { local.previa = !local.previa; render(); } },
          icono(local.previa ? "x" : "receipt"), local.previa ? "Ocultar vista previa" : "Ver lo que se imprime"),
        vista),
      h("footer", { class: "co-pie cf-pie" }, boton({ texto: "Nueva venta", variante: "primario", grande: true, clase: "cf-nueva", onClick: () => A.pago.cerrarConfirmacion() })));
  }

  // ------------------------------------------------------------------ montaje
  function render() {
    const e = store.get();
    for (const t of teclados) t.destruir();
    teclados = [];
    const p = store.sel.pedidoActual();
    let nodo = null;
    if (e.ui.pantalla === "cobro" && p) nodo = cobro(e, p);
    else if (e.ui.pantalla === "esperando" && p) nodo = esperando(e, p);
    else if (e.ui.pantalla === "confirmacion") nodo = confirmacion(e);
    else { local.dividir = false; local.parte = null; local.cuitPendiente = null; local.reemplazar = false; }
    contenedor.replaceChildren(...(nodo ? [nodo] : []));
  }
  render();
  store.suscribir((nuevo, anterior) => {
    if (nuevo === anterior) return;
    if (nuevo.ui.pantalla === "confirmacion" && anterior.ui.pantalla !== "confirmacion") local.previa = false;
    if (nuevo.ui.pantalla !== anterior.ui.pantalla || nuevo.cobro !== anterior.cobro || nuevo.pedidos !== anterior.pedidos || nuevo.impresiones !== anterior.impresiones || nuevo.sim !== anterior.sim) render();
  });
  return { alVolverAlPedido: () => { local.dividir = false; local.parte = null; } };
}
