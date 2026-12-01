/**
 * Módulo T2 · Stock en la caja: S-06 panel lateral y contador de la cabecera (F-21, R-12, R-17).
 * Contenedor principal: #modulo-stock (host de la hoja; reacciona a ui.panel = "stock"). Slot extra: ctx.slots.cabStock (ícono con contador).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
const MOTIVOS = [
  { id: "consumo_mayor", texto: "Consumo mayor al calculado" },
  { id: "derrame_rotura", texto: "Derrame / rotura" },
  { id: "vencido", texto: "Vencido" },
  { id: "otro", texto: "Otro" },
];
const TEXTO_MOTIVO = Object.fromEntries(MOTIVOS.map((m) => [m.id, m.texto]));

export function montar(contenedor, ctx) {
  const { store, componentes, formato } = ctx;
  const { h, icono, hoja, boton, tecladoNumerico, aviso } = componentes;
  const { cantidad: fmtCantidad, hace, primerNombre, decimal } = formato;
  const A = store.acciones;
  const sel = store.sel;

  // ------------------------------------------------------------------ cabecera: ícono con contador

  const btnCab = h("button", { type: "button", class: "btn cab-btn stock-cab", "aria-label": "Stock", onClick: () => A.ui.abrirPanel("stock") });
  ctx.slots.cabStock.replaceChildren(btnCab);

  function pintarCabecera() {
    const lista = sel.insumosAtencion();
    const rojo = lista.some((x) => x.estado === "sin_stock");
    const n = lista.length;
    btnCab.className = `btn cab-btn stock-cab${n ? (rojo ? " bad" : " warn") : ""}`;
    btnCab.setAttribute("aria-label", n ? `Stock: ${n} ${n === 1 ? "insumo necesita" : "insumos necesitan"} atención` : "Stock: todo en orden");
    btnCab.replaceChildren(icono("box"), h("span", {}, "Stock"), n ? h("span", { class: "stock-n" }, String(n)) : null);
  }

  // ------------------------------------------------------------------ panel lateral (S-06)

  let panel = null;                // { cerrar, cuerpo, setTitulo }
  let vista = { tipo: "lista" };   // lista | detalle(insumoId) | se_termino | corregir
  let paso = null;                 // estado del flujo "corregir": { cantidad, motivo }

  const unidadCorta = (i) => (i.unidad === "u" ? "" : ` ${i.unidad}`);
  const estadoDe = (i) => sel.estadoInsumo(i);

  function etiquetaEstado(x) {
    const { insumo: i, estado, novedad } = x;
    if (estado === "sin_stock") {
      const quien = novedad ? primerNombre(sel.persona(novedad.personaId)?.nombre ?? "") : "";
      return h("span", { class: "est bad" }, "Sin stock", novedad ? ` · ${quien}, ${hace(novedad.en)}` : "");
    }
    if (estado === "cero") return h("span", { class: "est warn" }, "El sistema marca 0");
    return h("span", { class: "est warn" }, `Bajo mínimo (${fmtCantidad(i.minimo, i.unidad)})`);
  }

  function fila(i, x) {
    return h("button", { type: "button", class: `ins-fila${x ? ` ${x.estado === "sin_stock" ? "bad" : "warn"}` : ""}`, onClick: () => { vista = { tipo: "detalle", id: i.id }; pintarPanel(); } },
      h("span", { class: "ins-nombre" }, i.nombre, x ? etiquetaEstado(x) : null),
      h("span", { class: "ins-cant" }, sel.textoStock(i)),
      icono("right"));
  }

  function vistaLista() {
    const e = store.get();
    const atencion = sel.insumosAtencion();
    const enAtencion = new Set(atencion.map((x) => x.insumo.id));
    return h("div", { class: "stock" },
      h("section", { class: "stock-grupo" },
        h("h3", { class: "stock-titulo" }, "Necesitan atención", atencion.length ? h("span", { class: "stock-cuenta" }, String(atencion.length)) : null),
        atencion.length
          ? h("div", { class: "ins-lista" }, ...atencion.map((x) => fila(x.insumo, x)))
          : h("p", { class: "stock-ok" }, icono("check"), "Todo en orden. Nada bajo el mínimo.")),
      ...e.catalogo.gruposInsumo.map((g) => {
        const items = e.insumos.filter((i) => i.grupo === g.id && !enAtencion.has(i.id));
        if (!items.length) return null;
        return h("section", { class: "stock-grupo" },
          h("h3", { class: "stock-titulo" }, g.nombre),
          h("div", { class: "ins-lista" }, ...items.map((i) => fila(i, null))));
      }),
      h("p", { class: "muted stock-nota" }, "Las cantidades se descuentan solas con cada venta. Si no coinciden con lo que ves, declará el faltante."));
  }

  function historial(i) {
    const e = store.get();
    const nov = e.novedadesStock.filter((n) => n.insumoId === i.id).slice(-3).reverse();
    if (!nov.length) return null;
    const TEXTO = { sin_stock: "Se terminó", correccion: "Corrigió la cantidad", reactivado: "Volvió a haber", venta_con_cero: "Vendió con sistema en 0" };
    return h("section", { class: "stock-grupo" },
      h("h3", { class: "stock-titulo" }, "Últimas novedades"),
      h("ul", { class: "novedades" },
        ...nov.map((n) => h("li", {},
          h("strong", {}, TEXTO[n.tipo] ?? n.tipo),
          ` · ${primerNombre(sel.persona(n.personaId)?.nombre ?? "")}, ${hace(n.en)}`,
          n.cantidadDeclarada != null ? ` · declaró ${fmtCantidad(n.cantidadDeclarada, i.unidad)}` : "",
          n.motivo ? ` · ${TEXTO_MOTIVO[n.motivo]}` : ""))));
  }

  const volver = (a = { tipo: "lista" }) => boton({ texto: "Volver", variante: "fantasma", icono: "left", onClick: () => { vista = a; paso = null; pintarPanel(); } });

  function vistaDetalle(i) {
    const sin = i.estadoDeclarado === "sin_stock";
    const op = sel.operador();
    return h("div", { class: "stock" },
      volver(),
      h("div", { class: "det-cab" },
        h("h3", {}, i.nombre),
        h("p", { class: "det-cant" }, sel.textoStock(i)),
        i.minimo != null ? h("p", { class: "muted" }, `Mínimo: ${fmtCantidad(i.minimo, i.unidad)}`) : null,
        sin ? h("span", { class: "est bad" }, "Sin stock · tachado y deshabilitado en la caja") : null),
      h("section", { class: "stock-grupo" },
        h("h3", { class: "stock-titulo" }, "Declarar faltante"),
        h("div", { class: "det-acciones" },
          sin
            ? boton({ texto: "Volvió a haber", variante: "primario", grande: true, onClick: () => {
              const r = A.stock.reactivar(i.id);
              if (r.ok) { aviso(`${i.nombre}: vuelve a estar disponible`, { nivel: "ok" }); vista = { tipo: "lista" }; pintarPanel(); }
            } })
            : boton({ texto: "Se terminó", variante: "peligro", grande: true, onClick: () => { vista = { tipo: "se_termino", id: i.id }; pintarPanel(); } }),
          boton({ texto: "Queda menos / más de lo que marca", grande: true, onClick: () => { paso = { cantidad: null, motivo: null }; vista = { tipo: "corregir", id: i.id }; pintarPanel(); } })),
        op ? h("p", { class: "muted stock-nota" }, `Queda registrado a nombre de ${primerNombre(op.nombre)}, con fecha y hora.`) : null),
      historial(i));
  }

  function chipsMotivo(actual, onElegir) {
    return h("div", { class: "motivos", role: "group", "aria-label": "Motivo" },
      ...MOTIVOS.map((m) => h("button", { type: "button", class: `chip-motivo${actual === m.id ? " sel" : ""}`, "aria-pressed": String(actual === m.id), onClick: () => onElegir(m.id) }, m.texto)));
  }

  function vistaSeTermino(i) {
    return h("div", { class: "stock" },
      volver({ tipo: "detalle", id: i.id }),
      h("div", { class: "det-cab" }, h("h3", {}, `${i.nombre}: se terminó`),
        h("p", { class: "muted" }, `El sistema marca ${sel.textoStock(i)}. Elegí el motivo para dejarlo sin stock.`)),
      chipsMotivo(null, (motivo) => {
        const r = A.stock.declararSinStock(i.id, { motivo });
        if (r.ok) { aviso(`${i.nombre}: sin stock`, { nivel: "warn" }); vista = { tipo: "lista" }; pintarPanel(); }
      }));
  }

  function vistaCorregir(i) {
    const hijo = h("div", { class: "stock" });
    const btn = boton({ texto: "", variante: "primario", grande: true, onClick: () => {
      const r = A.stock.corregir(i.id, paso.cantidad, { motivo: paso.motivo });
      if (r.ok) { aviso(`${i.nombre}: ahora ${fmtCantidad(paso.cantidad, i.unidad)}`, { nivel: "ok" }); vista = { tipo: "lista" }; paso = null; pintarPanel(); }
    } });
    const actualizarBoton = () => {
      const listo = paso.cantidad != null && paso.motivo;
      btn.setDeshabilitado(!listo);
      btn.setTexto(paso.cantidad == null ? "Ingresá la cantidad" : !paso.motivo ? "Elegí un motivo" : `Guardar · ${fmtCantidad(paso.cantidad, i.unidad)}`);
    };
    const motivosEl = h("div", {});
    const pintarMotivos = () => motivosEl.replaceChildren(chipsMotivo(paso.motivo, (m) => { paso.motivo = m; pintarMotivos(); actualizarBoton(); }));
    pintarMotivos();
    const teclado = tecladoNumerico({
      modo: i.unidad === "u" ? "cantidad" : "decimal", etiqueta: `Cantidad real (${i.unidad === "u" ? "unidades" : i.unidad})`,
      onCambio: (valor, texto) => { paso.cantidad = texto === "" ? null : valor; actualizarBoton(); },
    });
    hijo.append(
      volver({ tipo: "detalle", id: i.id }),
      h("div", { class: "det-cab" }, h("h3", {}, `${i.nombre}: queda menos / más`), h("p", { class: "muted" }, `El sistema marca ${sel.textoStock(i)}. Cargá lo que hay de verdad.`)),
      teclado.el, motivosEl, btn);
    actualizarBoton();
    return hijo;
  }

  function pintarPanel() {
    if (!panel) return;
    const i = vista.id ? sel.insumo(vista.id) : null;
    if (vista.id && !i) vista = { tipo: "lista" };
    const y = panel.cuerpo.scrollTop;
    const contenido = vista.tipo === "detalle" ? vistaDetalle(i)
      : vista.tipo === "se_termino" ? vistaSeTermino(i)
      : vista.tipo === "corregir" ? vistaCorregir(i)
      : vistaLista();
    panel.cuerpo.replaceChildren(contenido);
    panel.cuerpo.scrollTop = y;
  }

  function abrir() {
    if (panel) return;
    vista = { tipo: "lista" }; paso = null;
    const p = hoja({
      titulo: "Stock", lado: "derecha", ancho: "media", cerrarConFondo: true,
      onCerrar: () => { panel = null; if (store.get().ui.panel === "stock") A.ui.cerrarPanel(); },
    });
    panel = p;
    pintarPanel();
  }

  function sincronizarPanel(nuevo) {
    const debeEstar = nuevo.ui.panel === "stock" && nuevo.ui.pantalla !== "pin";
    if (debeEstar && !panel) abrir();
    else if (!debeEstar && panel) panel.cerrar();
    else if (panel && vista.tipo !== "corregir") pintarPanel(); // en vivo con cada venta; no pisa el teclado mientras se tipea
  }

  store.suscribir((nuevo) => { pintarCabecera(); sincronizarPanel(nuevo); });
  pintarCabecera();
  sincronizarPanel(store.get());
}
