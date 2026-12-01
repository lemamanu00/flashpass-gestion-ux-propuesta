/**
 * Módulo T2 · Catálogo y armado: columna Catálogo + columna Armado (F-04, F-05, R-08..R-12).
 * Contenedor principal: #col-armado (Armado; se oculta cuando se cobra). Slot extra: ctx.slots.catalogo = #col-catalogo.
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
export function montar(contenedor, ctx) {
  const { store, componentes, formato, datos } = ctx;
  const { h, icono, aviso, foto } = componentes;
  const { dinero, dineroConSigno, primerNombre } = formato;
  const A = store.acciones;
  const sel = store.sel;
  const colCatalogo = ctx.slots.catalogo;

  // estado local de la interfaz (no es estado del negocio)
  let categoriaId = null;        // R-23/D-20: cada pedido nuevo arranca con la primera categoría (Vasos)
  let pedidoVisto = undefined;
  const ICONO_CAT = { vasos: "vaso", bebidas: "botella" };
  const iconoCat = (id) => ICONO_CAT[id] ?? "box";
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
    // R-21: el aviso de ítem incompleto lo muestra el ticket, no un toast.
    if (r.motivo !== "item_incompleto") aviso(TEXTOS_ERROR[r.motivo] ?? "No se pudo agregar", { nivel: "warn" });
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

  /**
   * Botón de opción con etiqueta de disponibilidad (R-23).
   * `formato: "tarjeta"` = foto cuadrada arriba, nombre y precio abajo (productos);
   * por defecto = miniatura de 56 px a la izquierda (bases, sabores, toppings, tamaños).
   */
  function botonOpcion({ clave, nombre, detalle, ref, onClick, seleccionada = false, bloqueo, imagen, iconoFoto = "box", formato: fmt = "fila", cantidad = 0 }) {
    const d = dispo(ref);
    const tarjeta = tarjetaVerificacion(clave, nombre);
    if (tarjeta) return h("div", { class: "span-todo" }, tarjeta);
    const sinStock = d.estado === "sin_stock";
    const off = sinStock || !!bloqueo;
    const texto = [
      h("span", { class: "opc-nombre" }, nombre),
      detalle && h("span", { class: "opc-detalle" }, detalle),
      bloqueo ? h("span", { class: "opc-aviso" }, bloqueo)
        : d.estado !== "ok" ? h("span", { class: `opc-aviso ${d.estado === "sin_stock" ? "bad" : "warn"}` }, d.texto) : null,
    ];
    const esTarjeta = fmt === "tarjeta";
    return h("button", {
      type: "button", class: `opc${esTarjeta ? " tarjeta" : " con-foto"}${seleccionada ? " sel" : ""}${sinStock ? " agotada" : ""}`, disabled: off,
      "aria-pressed": seleccionada ? "true" : "false", onClick,
    },
      foto({ src: imagen, alt: nombre, icono: iconoFoto, ...(esTarjeta ? {} : { tam: 56 }) }),
      h("span", { class: "opc-texto" }, ...texto),
      cantidad > 0 ? h("span", { class: "opc-cuenta", "aria-label": `${cantidad} en el ticket` }, `×${cantidad}`) : null);
  }

  // ------------------------------------------------------------------ categorías (columna izquierda, D-20/D-21)

  function pintarCategorias() {
    const cats = [...store.get().catalogo.categorias].sort((a, b) => a.orden - b.orden);
    colCatalogo.replaceChildren(h("nav", { class: "categorias", "aria-label": "Categorías" },
      ...cats.map((c) => h("button", {
        type: "button", class: `cat-btn${c.id === categoriaId ? " sel" : ""}`, "aria-pressed": String(c.id === categoriaId),
        // R-21: cambiar de categoría nunca se bloquea; un ítem incompleto queda marcado en el ticket
        onClick: () => { categoriaId = c.id; pendiente = null; pintar(); },
      }, foto({ src: c.imagen, alt: "", icono: iconoCat(c.id), tam: 48 }), h("span", { class: "cat-nombre" }, c.nombre)))));
  }

  // ------------------------------------------------------------------ productos simples (centro)

  function pintarGrilla(e) {
    const prods = e.catalogo.productos.filter((p) => p.activo && p.categoriaId === categoriaId);
    const ped = sel.pedidoActual();
    const enTicket = (id) => (ped?.items ?? []).filter((i) => i.productoId === id).reduce((a, i) => a + i.cantidad, 0);
    contenedor.replaceChildren(h("div", { class: "armado" },
      h("header", { class: "armado-cab" }, h("h2", {}, e.catalogo.categorias.find((c) => c.id === categoriaId)?.nombre ?? "")),
      h("div", { class: "grilla-prod" },
        ...prods.map((p) => botonOpcion({
          clave: `prod:${p.id}`, nombre: p.nombre, detalle: dinero(p.precio), ref: { productoId: p.id }, formato: "tarjeta",
          imagen: p.imagen, iconoFoto: iconoCat(p.categoriaId), cantidad: enTicket(p.id),
          onClick: () => ejecutar(`prod:${p.id}`, (v) => A.pedido.agregarProducto(p.id, { verificado: v })),
        })))));
  }

  // ------------------------------------------------------------------ armado (columna central)

  /** Vasos sin ítem abierto: directo el paso de tamaño, con tarjetas de producto. */
  function pintarInicioArmado(e) {
    const tamanos = e.catalogo.productos.filter((p) => p.activo && p.categoriaId === categoriaId && p.gruposModificadores.length > 0);
    contenedor.replaceChildren(h("div", { class: "armado" },
      h("header", { class: "armado-cab" }, h("div", {}, h("span", { class: "armado-estado" }, "Nuevo ítem"), h("h2", {}, "Elegí el tamaño"))),
      h("div", { class: "grilla-prod tamanos" },
        ...tamanos.map((t) => botonOpcion({
          clave: `prod:${t.id}`, nombre: t.nombre, detalle: dinero(t.precio), ref: { productoId: t.id }, formato: "tarjeta",
          imagen: t.imagen, iconoFoto: iconoCat(t.categoriaId),
          onClick: () => ejecutar(`prod:${t.id}`, (v) => A.pedido.agregarProducto(t.id, { verificado: v })),
        })))));
  }

  function pintarArmado() {
    const e = store.get();
    const ped = sel.pedidoActual();
    const it = e.ui.itemEnArmadoId && ped ? ped.items.find((i) => i.id === e.ui.itemEnArmadoId && !i.cerrado) : null;
    const prodCat = it ? sel.producto(it.productoId)?.categoriaId : null;
    const catProductos = e.catalogo.productos.filter((p) => p.activo && p.categoriaId === categoriaId);
    const categoriaArmable = catProductos.some((p) => p.gruposModificadores.length > 0);
    if (!categoriaArmable) return pintarGrilla(e);
    if (!it || prodCat !== categoriaId) return pintarInicioArmado(e);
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
            imagen: t.imagen, iconoFoto: "vaso",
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
            ref: { productoId: it.productoId, grupoId: g.id, opcionId: o.id }, imagen: o.imagen, iconoFoto: "vaso",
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
              clave: `op:${g.id}:${o.id}`, nombre: o.nombre, ref: { productoId: it.productoId, grupoId: g.id, opcionId: o.id }, imagen: o.imagen,
              detalle: o.precio ? dineroConSigno(o.precio) : null,
              onClick: () => ejecutar(`op:${g.id}:${o.id}`, (v) => A.pedido.elegirOpcion(it.id, g.id, o.id, { verificado: v })),
            });
          }
          const d = dispo({ productoId: it.productoId, grupoId: g.id, opcionId: o.id });
          const completaExtra = u.extra === u.cantidad;
          return h("div", { class: `opc sel elegido con-foto${completaExtra ? " extra" : ""}` },
            foto({ src: o.imagen, alt: o.nombre, icono: "box", tam: 56 }),
            h("div", { class: "opc-texto" },
            h("span", { class: "opc-nombre" }, o.nombre),
            u.extra > 0 ? h("span", { class: "extra-marca" }, `${u.extra > 1 ? `${u.extra} extra` : "Extra"} · ${dineroConSigno(u.extra * g.precioExtra)}`) : null,
            d.estado === "sin_stock" ? h("span", { class: "opc-aviso bad" }, d.texto) : null,
            h("div", { class: "stepper" },
              h("button", { type: "button", class: "paso", "aria-label": `Sacar ${o.nombre}`, onClick: () => A.pedido.quitarUnidad(it.id, g.id, o.id) }, icono("minus")),
              h("strong", { class: "paso-n", "aria-live": "polite" }, String(u.cantidad)),
              h("button", { type: "button", class: "paso", "aria-label": `Sumar ${o.nombre}`, disabled: d.estado === "sin_stock",
                onClick: () => ejecutar(`op:${g.id}:${o.id}`, (v) => A.pedido.elegirOpcion(it.id, g.id, o.id, { verificado: v })) }, icono("plus")))));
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
    const e = store.get();
    // D-20: cada pedido nuevo arranca con la primera categoría (Vasos)
    const cats = [...e.catalogo.categorias].sort((a, b) => a.orden - b.orden);
    if (e.pedidoActualId !== pedidoVisto) { pedidoVisto = e.pedidoActualId; categoriaId = cats[0]?.id ?? null; pendiente = null; }
    if (!cats.some((c) => c.id === categoriaId)) categoriaId = cats[0]?.id ?? null;
    // conserva el scroll de la columna central al repintar
    const y1 = contenedor.scrollTop;
    pintarCategorias();
    pintarArmado();
    contenedor.scrollTop = y1;
  }

  let ultimoItem = store.get().ui.itemEnArmadoId;
  store.suscribir((nuevo) => {
    if (nuevo.ui.itemEnArmadoId !== ultimoItem) {
      ultimoItem = nuevo.ui.itemEnArmadoId; pendiente = null;
      // tocar un ítem en el ticket lo reabre en el centro: se muestra su categoría (R-21)
      const it = ultimoItem && sel.pedidoActual()?.items.find((i) => i.id === ultimoItem);
      const cat = it && sel.producto(it.productoId)?.categoriaId;
      if (cat) categoriaId = cat;
    }
    pintar();
  });
  pintar();
}
