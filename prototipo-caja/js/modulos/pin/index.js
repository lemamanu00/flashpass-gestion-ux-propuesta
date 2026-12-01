/**
 * Módulo T1 · PIN y fichado: S-01 (inicio/PIN, caja cerrada), S-10 fichar, bloqueo por inactividad (F-01, F-02, F-03, F-20).
 * Contenedor principal: #modulo-pin (pantalla completa, visible cuando ui.pantalla = "pin"). Slot extra: ctx.slots.cabAvisoBloqueo (barra de aviso de 3 s). Panel "fichar" = store.get().ui.panel.
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
import { montarBloqueo } from "./bloqueo.js";
import { entradaPin } from "./pedirPin.js";

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function montar(contenedor, ctx) {
  const { store, componentes, formato: F } = ctx;
  const { h, boton, hoja, icono } = componentes;
  const A = store.acciones;
  let entrada = null;

  // ---------------------------------------------------------------- S-01 · inicio / PIN (F-01, F-02, R-05)
  function vistaPin(e) {
    const ses = e.sesionCaja;
    const abierta = !!ses;
    const cobradas = e.pedidos.filter((p) => p.cobradoEn);
    const ultimo = cobradas.length ? Math.max(...cobradas.map((p) => p.numero)) : null;
    const uc = e.ultimoCierre;
    const persona = (id) => store.sel.persona(id)?.nombre;

    entrada = entradaPin({
      store, componentes, teclaFisica: true,
      ayuda: abierta ? "Ingresá tu PIN" : "Caja cerrada · abrí la caja para vender",
      onValido: (p) => {
        if (!store.sel.cajaAbierta()) return entrada.rechazar("Caja cerrada · abrí la caja para vender"); // R-05
        A.sesion.entrar(p.id);
      },
    });

    const estado = abierta
      ? h("div", { class: "pin-estado" },
        h("strong", { class: "pin-titulo" }, "Caja abierta"),
        h("span", { class: "muted" }, `por ${F.primerNombre(persona(ses.abiertaPor))} · ${F.hora(ses.abiertaEn)} · ${ultimo ? `último pedido ${F.numeroPedido(ultimo)}` : "sin ventas todavía"}`))
      : h("div", { class: "pin-estado" },
        h("strong", { class: "pin-titulo" }, "Caja cerrada"),
        uc && h("span", { class: "muted" }, `Último cierre ${uc.cerradaEn ? `${F.fechaCorta(uc.cerradaEn)} ${F.hora(uc.cerradaEn)}` : ""} · ${F.primerNombre(persona(uc.cerradaPor))} · fondo ${F.dinero(uc.fondoQueQueda)}`));

    const acciones = h("div", { class: "pin-acciones" },
      !abierta && boton({ texto: "Abrir caja", variante: "primario", grande: true, icono: "cash", onClick: () => A.ui.abrirPanel("caja") }),
      boton({ texto: "Fichar", icono: "clock", onClick: () => A.ui.abrirPanel("fichar") }),
      abierta && boton({ texto: "Caja", icono: "cash", onClick: () => A.ui.abrirPanel("caja") }));

    return h("div", { class: "pin-pantalla" },
      h("div", { class: "pin-cols" },
        h("div", { class: "pin-izq" },
          h("div", { class: "pin-marca" }, h("span", { class: "brand-mark" }, "F"), h("span", {}, "Nube Frozen Yogurt")),
          estado, acciones),
        h("div", { class: "pin-der" }, entrada.el)));
  }

  // ---------------------------------------------------------------- pedido interrumpido / en espera (F-03, R-07)
  function vistaDecision(e) {
    const dec = e.ui.decision;
    const op = store.sel.operador();
    const nombre = (id) => F.primerNombre(store.sel.persona(id)?.nombre);
    const interrumpido = dec.interrumpidoId ? store.sel.pedido(dec.interrumpidoId) : null;
    const espera = dec.enEsperaIds.map((id) => store.sel.pedido(id)).filter((p) => p?.estado === "en_espera");

    const bloqueInterrumpido = interrumpido && h("section", { class: "pin-tarjeta" },
      h("p", { class: "pin-tarjeta-titulo" },
        `Pedido ${F.numeroPedido(interrumpido.numero)} de ${nombre(interrumpido.tomadoPor)}`,
        h("span", { class: "muted" }, ` (${plural(interrumpido.items.length, "ítem", "ítems")} · ${F.dinero(store.sel.totalPedido(interrumpido))})`)),
      h("div", { class: "pin-botones" },
        boton({ texto: `Tomar pedido ${F.numeroPedido(interrumpido.numero)}`, variante: "primario", grande: true, onClick: () => A.sesion.tomarPedido(interrumpido.id) }),
        boton({ texto: "Empezar uno nuevo", subtexto: `${F.numeroPedido(interrumpido.numero)} pasa a En espera`, onClick: () => A.sesion.empezarNuevo() })));

    const bloqueEspera = espera.length > 0 && h("section", { class: "pin-tarjeta" },
      h("p", { class: "pin-tarjeta-titulo" }, plural(espera.length, "pedido en espera", "pedidos en espera")),
      h("ul", { class: "pin-lista" }, ...espera.map((p) => h("li", { class: "pin-fila" },
        h("div", { class: "pin-fila-texto" },
          h("strong", {}, `${F.numeroPedido(p.numero)} · ${nombre(p.tomadoPor)}`),
          h("span", { class: "muted" }, `${F.hace(p.creadoEn)} · ${plural(p.items.length, "ítem", "ítems")} · ${F.dinero(store.sel.totalPedido(p))}`)),
        boton({ texto: "Retomar", onClick: () => A.sesion.tomarPedido(p.id) })))),
      !interrumpido && boton({ texto: "Empezar uno nuevo", variante: "primario", grande: true, onClick: () => A.sesion.empezarNuevo() }));

    return h("div", { class: "pin-pantalla" },
      h("div", { class: "pin-decision" },
        h("div", { class: "pin-marca" }, h("span", { class: "brand-mark" }, "F"), h("span", {}, `Hola, ${F.primerNombre(op?.nombre)}`)),
        bloqueInterrumpido, bloqueEspera,
        interrumpido && espera.length > 0 && h("p", { class: "muted pin-nota" }, "Si empezás uno nuevo, retomás los otros desde En espera."),
        boton({ texto: "Cancelar", variante: "fantasma", onClick: () => A.sesion.cancelarDecision() })));
  }

  // ---------------------------------------------------------------- repintado sólo cuando cambia algo que se ve
  let firma = "";
  function pintar() {
    const e = store.get();
    const nueva = JSON.stringify([e.ui.pantalla, e.ui.decision, e.sesionCaja?.id ?? null, e.pedidos.filter((p) => p.cobradoEn).length]);
    if (nueva === firma) return;
    firma = nueva;
    if (e.ui.pantalla !== "pin") return;
    entrada?.destruir();
    entrada = null;
    contenedor.replaceChildren(e.ui.decision ? vistaDecision(e) : vistaPin(e));
  }

  // ---------------------------------------------------------------- S-10 · fichar (F-20, R-16)
  let fichar = null;
  const dia = (iso) => { const d = new Date(iso); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

  function abrirFichar() {
    let ent = null, timer = null;
    const cuerpo = h("div", { class: "fi" });
    const v = hoja({
      titulo: "Fichar", ancho: "angosta", cubreTicket: store.get().ui.pantalla === "pin", contenido: cuerpo,
      onCerrar: () => {
        ent?.destruir(); clearTimeout(timer); fichar = null;
        if (store.get().ui.panel === "fichar") A.ui.cerrarPanel();
      },
    });

    function pedir() {
      ent = entradaPin({ store, componentes, ayuda: "Ingresá tu PIN para fichar", teclaFisica: true, onValido: (p) => { ent.destruir(); ent = null; confirmar(p, A.fichada.fichar(p.id)); } });
      cuerpo.replaceChildren(ent.el);
    }

    function confirmar(persona, r, invertido = false) {
      clearTimeout(timer);
      if (!r.ok) return pedir();
      const ingreso = r.tipo === "ingreso";
      const nombre = F.primerNombre(persona.nombre);
      let faltante = null;
      if (r.egresoFaltante) {
        const dias = Math.round((dia(Date.now()) - dia(r.egresoFaltante.ingresoEn)) / 86400000);
        faltante = h("div", { class: "fi-faltante", role: "status" },
          icono("alert"),
          h("div", {},
            h("strong", {}, `${dias === 1 ? "Ayer" : `El ${F.fechaCorta(r.egresoFaltante.ingresoEn)}`} no fichaste el egreso`),
            h("span", { class: "muted" }, "Queda pendiente de corrección para el encargado.")));
      }
      cuerpo.replaceChildren(h("div", { class: "fi-ok" },
        h("span", { class: "fi-check" }, icono("check")),
        h("strong", { class: "fi-linea" }, ingreso ? `Ingreso ${F.hora(r.en)} · ${nombre}` : `Egreso ${F.hora(r.en)} · ${F.duracion(r.minutosHoy)} hoy`),
        !ingreso && h("span", { class: "muted" }, persona.nombre),
        faltante,
        !invertido && boton({
          texto: ingreso ? "No, quiero fichar egreso" : "No, quiero fichar ingreso", variante: "fantasma",
          onClick: () => confirmar(persona, A.fichada.invertirUltima(persona.id), true),
        }),
        boton({ texto: "Listo", variante: "primario", grande: true, onClick: () => v.cerrar() })));
      timer = setTimeout(() => v.cerrar(), 10000);
    }

    pedir();
    return { cerrar: () => v.cerrar() };
  }

  function sincronizarFichar() {
    const quiere = store.get().ui.panel === "fichar";
    if (quiere && !fichar) fichar = abrirFichar();
    else if (!quiere && fichar) { const f = fichar; fichar = null; f.cerrar(); }
  }

  montarBloqueo(ctx);
  pintar();
  sincronizarFichar();
  store.suscribir(() => { pintar(); sincronizarFichar(); });
}
