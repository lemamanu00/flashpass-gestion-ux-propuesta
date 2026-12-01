/**
 * Módulo T2 · Catálogo y armado: columna Catálogo + columna Armado (F-04, F-05, R-08..R-12).
 * Contenedor principal: #col-armado (Armado; se oculta cuando se cobra). Slot extra: ctx.slots.catalogo = #col-catalogo.
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { store, componentes, formato, datos } = ctx;
  const { h, icono, aviso } = componentes;
  const { dinero, dineroConSigno, primerNombre } = formato;
  const A = store.acciones;
  const sel = store.sel;
  const colCatalogo = ctx.slots.catalogo;

  // estado local de la interfaz (no es estado del negocio)
  let categoriaId = null;
  /** F-05: tocar algo con "Sistema: 0" expande ese botón. `clave` identifica el botón. */
  let pendiente = null; // { clave, insumoIds, reintentar() }

  const TEXTOS_ERROR = {
    sin_stock: "Sin stock: no se puede agregar",
    opcion_inactiva: "Esa opción no está activa este mes",
    maximo: "Llegaste al máximo de este grupo",
    producto_inactivo: "Producto no disponible",
    sin_ultimo: "Todavía no hay una venta para repetir",
    pedido_no_abierto: "El pedido ya no se puede editar",
  };

  /**
   * Corre una acción del store. Maneja F-05 (requiere_verificacion), pedido inexistente y errores con texto.
   * `fn(verificado)` llama a la acción del store.
   */
  function ejecutar(clave, fn) {
    let r = fn(false);
    if (!r.ok && r.motivo === "sin_pedido") { A.pedido.nuevo(); r = fn(false); }
    if (r.ok) { pendiente = null; return r; }
    if (r.motivo === "requiere_verificacion") {
      pendiente = { clave, insumoIds: r.insumoIds ?? [], reintentar: () => ejecutar(clave, (_v) => fn(true)) };
      pintar();
      return r;
    }
    pendiente = null;
    aviso(r.texto ?? TEXTOS_ERROR[r.motivo] ?? "No se pudo agregar", { nivel: "warn" });
    pintar();
    return r;
  }

  // ------------------------------------------------------------------ piezas

  /** Estado de un botón por disponibilidad (R-12): sin_stock deshabilita; cero y bajo solo avisan. */
  const dispo = (ref) => sel.disponibilidad(ref);

  /** Si el botón con esta clave está expandido por F-05, devuelve la tarjeta de verificación. */
  function tarjetaVerificacion(clave, nombre) {
    if (pendiente?.clave !== clave) return null;
    const ids = pendiente.insumoIds;
    const nombres = ids.map((id) => sel.insumo(id)?.nombre ?? id).join(", ");
    return h("div", { class: "verif", role: "group", "aria-label": `Verificar ${nombre}` },
      h("p", { class: "verif-texto" }, h("strong", {}, "El sistema marca 0"), ` · revisá antes de agregar${ids.length ? ` (${nombres})` : ""}`),
      h("div", { class: "verif-acciones" },
        h("button", { type: "button", class: "btn", onClick: () => { for (const id of ids) A.stock.declararSinStock(id); pendiente = null; pintar(); } }, "No hay"),
        h("button", { type: "button", class: "btn primary", onClick: () => pendiente.reintentar() }, "Hay, agregar")));
  }

  /** Botón de catálogo/opción con etiqueta de disponibilidad. */
  function botonOpcion({ clave, nombre, detalle, ref, onClick, seleccionada = false, extra = [], bloqueo }) {
    const d = dispo(ref);
    const tarjeta = tarjetaVerificacion(clave, nombre);
    if (tarjeta) return h("div", { class: "span-todo" }, tarjeta);
    const sinStock = d.estado === "sin_stock";
    const off = sinStock || !!bloqueo;
    return h("button", {
      type: "button", class: `opc${seleccionada ? " sel" : ""}${sinStock ? " agotada" : ""}`, disabled: off,
      "aria-pressed": seleccionada ? "true" : "false", onClick,
    },
      h("span", { class: "opc-nombre" }, nombre),
      detalle && h("span", { class: "opc-detalle" }, detalle),
      bloqueo ? h("span", { class: "opc-aviso" }, bloqueo)
        : d.estado !== "ok" ? h("span", { class: `opc-aviso ${d.estado === "sin_stock" ? "bad" : "warn"}` }, d.texto) : null,
      ...extra);
  }

  // ------------------------------------------------------------------ catálogo (columna izquierda)

  function pintarCatalogo() {
    const e = store.get();
    const cat = e.catalogo;
    const cats = [...cat.categorias].sort((a, b) => a.orden - b.orden);
    if (!cats.some((c) => c.id === categoriaId)) categoriaId = cats[0]?.id ?? null;
    const productos = cat.productos.filter((p) => p.activo && p.categoriaId === categoriaId);
    const hayUltimo = !!e.operadorId && e.pedidos.some((p) => p.estado === "cobrado" && p.tomadoPor === e.operadorId && p.items.length);

    const combos = h("section", { class: "cat-bloque", "aria-label": "Lo más pedido" },
      h("h2", { class: "cat-titulo" }, "Lo más pedido"),
      h("div", { class: "cat-lista" },
        ...cat.combos.map((c) => {
          const clave = `combo:${c.id}`;
          const tarjeta = tarjetaVerificacion(clave, c.titulo);
          if (tarjeta) return tarjeta;
          const sinStock = [{ productoId: c.productoId }, ...c.modificadores.map((m) => ({ productoId: c.productoId, grupoId: m.grupoId, opcionId: m.opcionId }))]
            .some((r) => dispo(r).estado === "sin_stock");
          const total = comboPrecio(e, c);
          return h("button", {
            type: "button", class: `combo${sinStock ? " agotada" : ""}`, disabled: sinStock,
            onClick: () => ejecutar(clave, (v) => A.pedido.agregarArmado(c.productoId, c.modificadores, { verificado: v })),
          },
            h("span", { class: "combo-cab" }, h("strong", {}, c.titulo), h("span", { class: "combo-precio" }, dinero(total))),
            h("span", { class: "opc-detalle" }, sinStock ? "Sin stock de algún insumo" : c.subtitulo));
        }),
        (() => {
          const clave = "repetir";
          const tarjeta = tarjetaVerificacion(clave, "Repetir último");
          if (tarjeta) return tarjeta;
          return h("button", {
            type: "button", class: "combo repetir", disabled: !hayUltimo,
            onClick: () => ejecutar(clave, (v) => A.pedido.repetirUltimo({ verificado: v })),
          }, h("strong", {}, "Repetir último"), h("span", { class: "opc-detalle" }, hayUltimo ? "Tu última venta, en un toque" : "Todavía no hay una venta tuya"));
        })()));

    const tabs = h("div", { class: "cat-tabs", role: "tablist" },
      ...cats.map((c) => h("button", {
        type: "button", role: "tab", class: `cat-tab${c.id === categoriaId ? " sel" : ""}`, "aria-selected": String(c.id === categoriaId),
        onClick: () => { categoriaId = c.id; pendiente = null; pintar(); },
      }, c.nombre)));

    const itemAbierto = e.ui.itemEnArmadoId;
    const lista = h("div", { class: "cat-grilla" },
      ...productos.map((p) => botonOpcion({
        clave: `prod:${p.id}`, nombre: p.nombre, detalle: dinero(p.precio), ref: { productoId: p.id },
        seleccionada: !!itemAbierto && sel.item(itemAbierto)?.productoId === p.id,
        onClick: () => ejecutar(`prod:${p.id}`, (v) => A.pedido.agregarProducto(p.id, { verificado: v })),
      })));

    colCatalogo.replaceChildren(h("div", { class: "catalogo" }, combos, h("section", { class: "cat-bloque" }, tabs, lista)));
  }

  /** Precio del combo con las reglas del store (se calcula sobre un ítem de prueba). */
  function comboPrecio(e, c) {
    const prod = sel.producto(c.productoId);
    if (!prod) return 0;
    const it = { productoId: c.productoId, modificadores: c.modificadores.map((m) => ({ ...m, cantidad: m.cantidad ?? 1, unidadesExtra: 0 })) };
    // mismo reparto de incluidos que R-08: el tope de incluidos del producto
    let precio = prod.precio;
    for (const g of e.catalogo.grupos.filter((x) => prod.gruposModificadores.includes(x.id))) {
      let restantes = Object.keys(g.incluidos ?? {}).length ? (g.incluidos[prod.id] ?? 0) : 0;
      for (const m of it.modificadores.filter((x) => x.grupoId === g.id)) {
        const usadas = Math.min(m.cantidad, restantes);
        restantes -= usadas;
        precio += (g.opciones.find((o) => o.id === m.opcionId)?.precio ?? 0) * m.cantidad + (m.cantidad - usadas) * g.precioExtra;
      }
    }
    return precio;
  }

  // ------------------------------------------------------------------ armado (columna central)

  function pintarArmado() {
    const e = store.get();
    const ped = sel.pedidoActual();
    const it = e.ui.itemEnArmadoId && ped ? ped.items.find((i) => i.id === e.ui.itemEnArmadoId && !i.cerrado) : null;
    if (!it) {
      contenedor.replaceChildren(h("div", { class: "armado-vacio" },
        h("strong", {}, "Elegí un producto"),
        h("span", { class: "muted" }, "Tocá un vaso para armarlo o una bebida para sumarla. El ticket se arma desde el primer toque.")));
      return;
    }
    const prod = sel.producto(it.productoId);
    const grupos = sel.gruposVisibles(it);
    const verificadoPor = [...new Set(it.verificaciones.map((v) => primerNombre(sel.persona(v.personaId)?.nombre ?? "")))].filter(Boolean);
    const cierre = sel.puedeCerrarItem(it);

    const tamanos = e.catalogo.productos.filter((p) => p.activo && p.categoriaId === prod.categoriaId && p.gruposModificadores.length > 0);

    const bloques = [
      h("header", { class: "armado-cab" },
        h("div", {}, h("span", { class: "armado-estado" }, "Armando…"), h("h2", {}, prod.nombre)),
        h("strong", { class: "armado-precio" }, dinero(it.precioUnitario))),
      verificadoPor.length ? h("p", { class: "verificado" }, icono("check"), `Verificado por ${verificadoPor.join(", ")}`) : null,
      // Tamaño
      h("section", { class: "grupo" },
        h("h3", { class: "grupo-titulo" }, "Tamaño"),
        h("div", { class: "grilla g3" },
          ...tamanos.map((t) => botonOpcion({
            clave: `tam:${t.id}`, nombre: t.nombre.replace(/^Vaso /, "").replace(/^./, (c) => c.toUpperCase()), detalle: dinero(t.precio), ref: { productoId: t.id },
            seleccionada: t.id === it.productoId,
            onClick: () => { if (t.id !== it.productoId) ejecutar(`tam:${t.id}`, (v) => A.pedido.cambiarProducto(it.id, t.id, { verificado: v })); },
          })))),
      ...grupos.map((g) => (g.max === 1 ? grupoUnico(e, it, g) : grupoMultiple(e, it, g))),
      notaBloque(it),
      h("div", { class: "armado-pie" },
        h("button", {
          type: "button", class: "btn primary lg", disabled: !cierre.ok,
          onClick: () => {
            const r = A.pedido.cerrarItem(it.id);
            if (!r.ok) aviso(r.texto ?? "Falta completar el armado", { nivel: "warn" });
          },
        }, cierre.ok ? `Listo · ${dinero(it.precioUnitario)}` : cierre.motivo)),
    ];
    contenedor.replaceChildren(h("div", { class: "armado" }, ...bloques));
  }

  /** ¿Alguna opción de otro grupo depende de esta y no tiene opciones activas? ("Sin sorbet este mes") */
  function bloqueoPorDependencia(e, g, opcionId) {
    for (const otro of e.catalogo.grupos) {
      if (otro.visibleSi?.grupoId === g.id && otro.visibleSi.opcionIdEn.includes(opcionId) && !otro.opciones.some((o) => o.activa)) {
        return `Sin ${otro.nombre.toLowerCase().replace(/^sabor de /, "")} este mes`;
      }
    }
    return null;
  }

  function grupoUnico(e, it, g) {
    const elegida = it.modificadores.find((m) => m.grupoId === g.id)?.opcionId;
    const opciones = g.opciones.filter((o) => o.activa || o.id === elegida);
    const hayActivas = g.opciones.some((o) => o.activa);
    return h("section", { class: "grupo" },
      h("h3", { class: "grupo-titulo" }, g.nombre, g.min >= 1 && !elegida ? h("span", { class: "grupo-req" }, "Obligatorio") : null),
      hayActivas
        ? h("div", { class: `grilla g${Math.min(Math.max(opciones.length, 2), 3)}` },
          ...opciones.map((o) => botonOpcion({
            clave: `op:${g.id}:${o.id}`, nombre: o.nombre, detalle: o.precio ? dineroConSigno(o.precio) : null,
            ref: { productoId: it.productoId, grupoId: g.id, opcionId: o.id },
            seleccionada: elegida === o.id, bloqueo: bloqueoPorDependencia(e, g, o.id),
            onClick: () => ejecutar(`op:${g.id}:${o.id}`, (v) => A.pedido.elegirOpcion(it.id, g.id, o.id, { verificado: v })),
          })))
        : h("p", { class: "grupo-vacio" }, `Sin ${g.nombre.toLowerCase().replace(/^sabor de /, "")} este mes`));
  }

  function grupoMultiple(e, it, g) {
    const info = sel.incluidosInfo(it, g.id);
    const opciones = g.opciones.filter((o) => o.activa);
    return h("section", { class: "grupo" },
      h("div", { class: "grupo-cab" },
        h("h3", { class: "grupo-titulo" }, g.nombre),
        info.texto ? h("span", { class: `contador${info.restantes === 0 ? " completo" : ""}` }, info.texto) : null),
      h("div", { class: "grilla g3" },
        ...opciones.map((o) => {
          const u = sel.unidadesDe(it, g.id, o.id);
          if (u.cantidad === 0) {
            return botonOpcion({
              clave: `op:${g.id}:${o.id}`, nombre: o.nombre, ref: { productoId: it.productoId, grupoId: g.id, opcionId: o.id },
              detalle: o.precio ? dineroConSigno(o.precio) : null,
              onClick: () => ejecutar(`op:${g.id}:${o.id}`, (v) => A.pedido.elegirOpcion(it.id, g.id, o.id, { verificado: v })),
            });
          }
          const d = dispo({ productoId: it.productoId, grupoId: g.id, opcionId: o.id });
          const completaExtra = u.extra === u.cantidad;
          return h("div", { class: `opc sel elegido${completaExtra ? " extra" : ""}` },
            h("span", { class: "opc-nombre" }, o.nombre),
            u.extra > 0 ? h("span", { class: "extra-marca" }, `${u.extra > 1 ? `${u.extra} extra` : "Extra"} · ${dineroConSigno(u.extra * g.precioExtra)}`) : null,
            d.estado === "sin_stock" ? h("span", { class: "opc-aviso bad" }, d.texto) : null,
            h("div", { class: "stepper" },
              h("button", { type: "button", class: "paso", "aria-label": `Sacar ${o.nombre}`, onClick: () => A.pedido.quitarUnidad(it.id, g.id, o.id) }, icono("minus")),
              h("strong", { class: "paso-n", "aria-live": "polite" }, String(u.cantidad)),
              h("button", { type: "button", class: "paso", "aria-label": `Sumar ${o.nombre}`, disabled: d.estado === "sin_stock",
                onClick: () => ejecutar(`op:${g.id}:${o.id}`, (v) => A.pedido.elegirOpcion(it.id, g.id, o.id, { verificado: v })) }, icono("plus"))));
        })));
  }

  function notaBloque(it) {
    const actuales = it.nota ? it.nota.split(" · ") : [];
    const alternar = (txt) => {
      const nuevas = actuales.includes(txt) ? actuales.filter((x) => x !== txt) : [...actuales, txt];
      A.pedido.setNota(it.id, nuevas.join(" · "));
    };
    return h("section", { class: "grupo" },
      h("h3", { class: "grupo-titulo" }, "Nota", h("span", { class: "grupo-req neutro" }, "Opcional")),
      h("div", { class: "notas" },
        ...datos.sugerencias.notas.map((n) => h("button", {
          type: "button", class: `chip-nota${actuales.includes(n) ? " sel" : ""}`, "aria-pressed": String(actuales.includes(n)), onClick: () => alternar(n),
        }, n))));
  }

  // ------------------------------------------------------------------ ciclo

  function pintar() {
    // conserva el scroll de las columnas al repintar
    const y1 = contenedor.scrollTop, y2 = colCatalogo.scrollTop;
    pintarCatalogo();
    pintarArmado();
    contenedor.scrollTop = y1; colCatalogo.scrollTop = y2;
  }

  let ultimoItem = store.get().ui.itemEnArmadoId;
  store.suscribir((nuevo) => {
    if (nuevo.ui.itemEnArmadoId !== ultimoItem) { ultimoItem = nuevo.ui.itemEnArmadoId; pendiente = null; }
    pintar();
  });
  pintar();
}
