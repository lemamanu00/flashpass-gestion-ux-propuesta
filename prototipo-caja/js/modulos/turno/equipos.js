/**
 * T1 · Estado de equipos de la cabecera (F-19, R-14): un solo indicador. Si algo falla se expande con el equipo,
 * el impacto ("Las facturas quedan en cola") y la acción (Reintentar, Probar impresora).
 * Los fallos los fuerza el panel de simulación (F2): acá solo se leen con `store.sel.equipos()`.
 */
export function montarEquipos(ctx) {
  const { store, slots, componentes: { h, boton, aviso } } = ctx;
  const A = store.acciones;
  let abierto = false;

  const chip = h("button", { type: "button", class: "chip eq-chip", "aria-haspopup": "true", "aria-expanded": "false", onClick: () => { abierto = !abierto; pintar(); } });
  const pop = h("div", { class: "eq-pop", role: "dialog", "aria-label": "Estado de equipos", hidden: true });
  const raiz = h("div", { class: "eq" }, chip, pop);
  slots.cabEquipos.replaceChildren(raiz);
  document.addEventListener("pointerdown", (e) => { if (abierto && !raiz.contains(e.target)) { abierto = false; pintar(); } });

  function reintentar(eq) {
    if (eq.id === "impresora") {
      const r = A.impresion.imprimirPendientes();
      return r.ok ? aviso(r.impresas ? `Impresora lista · se imprimieron ${r.impresas} pendientes` : "Impresora lista", { nivel: "ok" }) : aviso("Sigue sin papel · cargá papel y probá de nuevo", { nivel: "warn" });
    }
    if (eq.id === "arca") {
      const r = A.facturacion.reintentarCola();
      return r.ok ? aviso(r.autorizadas ? `ARCA respondió · ${r.autorizadas} facturas autorizadas` : "ARCA responde", { nivel: "ok" }) : aviso("ARCA no responde · las facturas siguen en cola", { nivel: "warn" });
    }
    const aun = store.sel.equipos().find((x) => x.id === eq.id && !x.ok);
    aviso(aun ? `${eq.nombre}: sigue sin conexión` : `${eq.nombre}: conectado`, { nivel: aun ? "warn" : "ok" });
  }

  function pintar() {
    const lista = store.sel.equipos();
    const mal = lista.filter((x) => !x.ok);
    chip.classList.toggle("eq-mal", mal.length > 0);
    chip.setAttribute("aria-expanded", String(abierto));
    chip.replaceChildren(
      h("span", { class: `dot${mal.length ? " warn" : ""}` }),
      mal.length === 0 ? "Todo conectado"
        : mal.length === 1 ? `${mal[0].nombre} · ${mal[0].detalle}`
        : `${mal.length} equipos con problemas`);
    pop.hidden = !abierto;
    if (!abierto) return;
    pop.replaceChildren(
      h("p", { class: "eq-titulo" }, mal.length ? "Hay equipos con problemas" : "Todo conectado"),
      h("ul", { class: "eq-lista" }, ...lista.map((eq) => h("li", { class: `eq-fila${eq.ok ? "" : " mal"}` },
        h("span", { class: `dot${eq.ok ? "" : " warn"}` }),
        h("div", { class: "eq-texto" },
          h("strong", {}, eq.nombre),
          h("span", { class: "muted" }, eq.detalle),
          !eq.ok && eq.impacto && h("span", { class: "eq-impacto" }, eq.impacto)),
        !eq.ok && eq.accion && boton({ texto: eq.accion, onClick: () => reintentar(eq) })))));
  }

  pintar();
  store.suscribir((n, a) => { if (n.sim !== a.sim || n.impresiones !== a.impresiones) pintar(); });
}
