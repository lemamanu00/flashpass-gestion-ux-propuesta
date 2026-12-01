/**
 * T1 · S-07 Caja (F-10 abrir, F-11 retiros e ingresos, F-12 arqueo parcial, F-13 cierre con arqueo ciego).
 * Una sola hoja con vistas internas. R-15: antes de declarar el conteo no se muestra cuánto debería haber.
 */
import { pedirPin } from "../pin/pedirPin.js";

const MEDIOS = { efectivo: "Efectivo", qr_mp: "QR Mercado Pago", debito: "Débito", credito: "Crédito", transferencia: "Transferencia" };
const ERRORES = {
  falta_motivo: "Falta el motivo", monto_invalido: "Ingresá un monto", ya_abierta: "La caja ya está abierta", caja_cerrada: "La caja está cerrada",
  falta_receptor: "Falta quien recibe", ya_declarado: "El conteo de cierre ya está declarado", fondo_excede: "El fondo no puede ser mayor a lo contado",
  requiere_encargado: "Hace falta un encargado", falta_arqueo: "Falta declarar el conteo", sin_operador: "Entrá con tu PIN para resolver los pedidos",
};

const diaDe = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function abrirPanelCaja(ctx, alCerrar) {
  const { store, datos: D, formato: F, componentes } = ctx;
  const { h, reemplazar, boton, hoja, aviso, tecladoNumerico, conteoBilletes, autorizarEncargado } = componentes;
  const A = store.acciones;
  const nombre = (id) => store.sel.persona(id)?.nombre ?? "—";
  const primer = (id) => F.primerNombre(nombre(id));
  const fallo = (r) => aviso(ERRORES[r.motivo] ?? "No se pudo completar", { nivel: "bad" });
  const cubreTicket = () => store.get().ui.pantalla === "pin";

  const cuando = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    const dias = Math.round((diaDe(new Date()) - diaDe(d)) / 86400000);
    return `${dias === 0 ? "hoy" : dias === 1 ? "ayer" : F.fechaCorta(d)} ${F.hora(d)}`;
  };
  const pedir = (titulo, detalle, extra = {}) => pedirPin({ store, componentes, titulo, detalle, cubreTicket: cubreTicket(), ...extra });

  const chips = (opciones, onSel) => {
    let sel = null;
    const botones = opciones.map((o) => h("button", {
      type: "button", class: "btn tn-chip", "aria-pressed": "false",
      onClick: () => { sel = o; botones.forEach((b) => { const on = b.dataset.v === o; b.classList.toggle("sel", on); b.setAttribute("aria-pressed", String(on)); }); onSel(o); },
      dataset: { v: o },
    }, o));
    return { el: h("div", { class: "tn-chips", role: "group" }, ...botones), valor: () => sel };
  };
  const renglon = (rotulo, valor, clase = "") => h("div", { class: `tn-renglon ${clase}`.trim() }, h("span", {}, rotulo), h("strong", {}, valor));

  // ---------------------------------------------------------------- hoja
  const pie = h("div", { class: "tn-pie" });
  const ventana = hoja({
    titulo: "Caja", ancho: "ancha", cubreTicket: cubreTicket(), cerrarConFondo: false, pie,
    onCerrar: () => alCerrar?.(),
  });
  const pieEl = pie.parentElement;

  function render(vista) {
    ventana.setTitulo(vista.titulo);
    reemplazar(ventana.cuerpo, vista.cuerpo);
    ventana.cuerpo.scrollTop = 0;
    reemplazar(pie, ...(vista.pie ?? []));
    pieEl.hidden = !vista.pie?.length;
  }
  const volver = (a = vInicio) => boton({ texto: "Volver", variante: "fantasma", onClick: () => render(a()) });

  // ---------------------------------------------------------------- inicio (S-07)
  function vInicio() {
    const e = store.get();
    const ses = e.sesionCaja;
    if (!ses) {
      const uc = e.ultimoCierre;
      return {
        titulo: "Caja",
        cuerpo: h("div", { class: "tn-estado" },
          h("strong", { class: "tn-estado-grande" }, "Caja cerrada"),
          uc && h("p", { class: "muted" }, `Último cierre ${cuando(uc.cerradaEn)} · ${primer(uc.cerradaPor)} · fondo declarado ${F.dinero(uc.fondoQueQueda)}`)),
        pie: [boton({ texto: "Abrir caja", variante: "primario", grande: true, icono: "cash", onClick: iniciarApertura })],
      };
    }
    const movs = ses.movimientos.filter((m) => m.tipo !== "apertura_cajon");
    const accion = (texto, sub, icono, onClick) => h("button", { type: "button", class: "btn tn-accion", onClick }, componentes.icono(icono), h("span", { class: "tn-accion-t" }, h("strong", {}, texto), h("small", {}, sub)));
    return {
      titulo: "Caja",
      cuerpo: h("div", { class: "tn-inicio" },
        h("div", { class: "tn-estado" },
          h("strong", { class: "tn-estado-grande" }, "Caja abierta"),
          h("p", { class: "muted" }, `Caja abierta por ${primer(ses.abiertaPor)} · ${F.hora(ses.abiertaEn)} · fondo ${F.dinero(ses.fondoDeclaradoApertura)}`),
          ses.diferenciaApertura && h("p", { class: "tn-nota-warn" }, `Apertura con diferencia de ${F.dineroConSigno(ses.diferenciaApertura.monto)} · ${ses.diferenciaApertura.motivo}`)),
        h("div", { class: "tn-acciones" },
          accion("Retiro", "Sacar efectivo · lo autoriza un encargado", "minus", () => render(vMovimiento("retiro"))),
          accion("Ingreso", "Sumar efectivo al cajón", "plus", () => render(vMovimiento("ingreso"))),
          accion("Arqueo parcial", "Contar sin cerrar · cambio de cajero", "cash", iniciarArqueoParcial),
          accion("Cerrar caja", "Conteo ciego y resumen del turno", "lock", () => iniciarCierre())),
        movs.length > 0 && h("section", { class: "tn-seccion" },
          h("h3", {}, "Movimientos del turno"),
          h("ul", { class: "tn-lista" }, ...movs.map((m) => h("li", { class: "tn-fila" },
            h("div", {}, h("strong", {}, m.tipo === "retiro" ? "Retiro" : "Ingreso"), h("span", { class: "muted" }, ` · ${m.motivo} · ${primer(m.hechoPor)} · ${F.hora(m.en)}`)),
            h("strong", {}, `${m.tipo === "retiro" ? "-" : "+"}${F.dinero(m.monto)}`)))))),
    };
  }

  // ---------------------------------------------------------------- F-10 · abrir caja
  async function iniciarApertura() {
    const quien = await pedir("PIN de quien abre la caja", "Abrir la caja no ficha a nadie");
    if (quien) render(vApertura(quien));
  }

  function vApertura(quien) {
    const esperado = store.sel.fondoUltimoCierre();
    const uc = store.get().ultimoCierre;
    let motivo = null;
    let total = 0;
    const estado = h("p", { class: "tn-conteo-estado", role: "status" });
    const motivos = h("div", { class: "tn-motivos", hidden: true }, h("p", { class: "muted" }, "Motivo de la diferencia"));
    const btn = boton({ texto: "Abrir caja", variante: "primario", grande: true, deshabilitado: true, onClick: confirmar });
    const sel = chips(D.sugerencias.motivosDiferencia, (m) => { motivo = m; actualizar(); });
    motivos.append(sel.el);
    const diff = () => (esperado == null ? 0 : total - esperado);

    function actualizar() {
      const d = diff();
      estado.className = `tn-conteo-estado${total > 0 && d !== 0 ? " warn" : ""}`;
      estado.textContent = total === 0 ? "Contá los billetes del cajón"
        : esperado == null ? "No hay un cierre anterior para comparar"
        : d === 0 ? "Cuadra con el último cierre"
        : `${d < 0 ? "Faltan" : "Sobran"} ${F.dinero(Math.abs(d))} respecto del último cierre`;
      motivos.hidden = !(total > 0 && d !== 0);
      btn.setTexto(`Abrir caja · fondo ${F.dinero(total)}`);
      btn.setDeshabilitado(total === 0 || (d !== 0 && !motivo));
    }
    const cb = conteoBilletes({ denominaciones: store.get().config.denominaciones, etiquetaTotal: "Fondo contado", onCambio: (_c, t) => { total = t; actualizar(); } });

    function confirmar() {
      const d = diff();
      const r = A.caja.abrir({ personaId: quien.id, conteo: cb.conteo(), ...(d !== 0 ? { motivoDiferencia: motivo } : {}) });
      if (!r.ok) return fallo(r);
      aviso(`Caja abierta por ${F.primerNombre(quien.nombre)} · ${F.hora(new Date())} · fondo ${F.dinero(total)}`, { nivel: "ok" });
      A.ui.cerrarPanel();
    }
    actualizar();
    return {
      titulo: "Abrir caja",
      cuerpo: h("div", { class: "tn-flujo" },
        h("p", { class: "tn-intro" }, `Abre ${quien.nombre}. Contá el fondo por billete.`),
        esperado != null && renglon("Fondo declarado en el último cierre", `${F.dinero(esperado)}${uc?.cerradaEn ? ` · ${cuando(uc.cerradaEn)}` : ""}`, "tn-ref"),
        cb.el, estado, motivos),
      pie: [volver(), btn],
    };
  }

  // ---------------------------------------------------------------- F-11 · retiros e ingresos
  function vMovimiento(tipo) {
    const retiro = tipo === "retiro";
    let monto = 0, motivo = null;
    const btn = boton({ texto: retiro ? "Retirar" : "Ingresar", variante: "primario", grande: true, deshabilitado: true, onClick: () => confirmarMovimiento(tipo, monto, motivo) });
    const actualizar = () => {
      btn.setTexto(`${retiro ? "Retirar" : "Ingresar"} ${monto ? F.dinero(monto) : ""}${motivo ? ` · ${motivo}` : ""}`.replace(/\s+/g, " ").trim());
      btn.setDeshabilitado(!(monto > 0 && motivo));
    };
    const teclado = tecladoNumerico({ modo: "monto", etiqueta: "Monto", onCambio: (v) => { monto = v; actualizar(); } });
    const sel = chips(retiro ? D.sugerencias.motivosRetiro : D.sugerencias.motivosIngreso, (m) => { motivo = m; actualizar(); });
    return {
      titulo: retiro ? "Retiro de efectivo" : "Ingreso de efectivo",
      cuerpo: h("div", { class: "tn-dos" },
        h("div", {}, teclado.el),
        h("div", { class: "tn-flujo" },
          h("h3", {}, "Motivo"), sel.el,
          h("p", { class: "muted tn-nota" }, retiro ? "Pide tu PIN. Si no sos encargado, también el PIN de un encargado. Se imprime un comprobante para el sobre." : "Pide tu PIN. Queda registrado a tu nombre."))),
      pie: [volver(), btn],
    };
  }

  async function confirmarMovimiento(tipo, monto, motivo) {
    const retiro = tipo === "retiro";
    const quien = await pedir(retiro ? "PIN de quien retira" : "PIN de quien ingresa", `${F.dinero(monto)} · ${motivo}`);
    if (!quien) return;
    let aut = null;
    if (retiro && quien.rol !== "encargado") {
      aut = await autorizarEncargado({ titulo: "Autorizar retiro", detalle: `${F.primerNombre(quien.nombre)} retira ${F.dinero(monto)} · ${motivo}` });
      if (!aut) return;
    }
    const r = A.caja.registrarMovimiento({ tipo, monto, motivo, personaId: quien.id, autorizadoPor: aut?.id });
    if (!r.ok) return fallo(r);
    if (retiro) render(vComprobante(r.movimiento));
    else { aviso(`Ingreso de ${F.dinero(monto)} registrado · ${motivo}`, { nivel: "ok" }); render(vInicio()); }
  }

  function vComprobante(m) {
    imprimirAviso("Comprobante de retiro");
    return {
      titulo: "Comprobante de retiro",
      cuerpo: h("div", { class: "tn-vista-previa" },
        h("span", { class: "pill tn-pill" }, "Vista previa"),
        papel("COMPROBANTE DE RETIRO", [
          ["Monto", F.dinero(m.monto)], ["Motivo", m.motivo], ["Hizo el retiro", nombre(m.hechoPor)],
          ["Autorizó", nombre(m.autorizadoPor ?? m.hechoPor)], ["Fecha y hora", F.fechaHora(m.en)],
        ], "Firma: ______________________")),
      pie: [boton({ texto: "Listo", variante: "primario", grande: true, onClick: () => render(vInicio()) })],
    };
  }

  // ---------------------------------------------------------------- conteo ciego (F-12, F-13, R-15)
  /** Conteo sin mostrar cuánto debería haber. `onDeclarar(conteo, total)` hace lo que corresponda. */
  function vConteo({ titulo, intro, atras, onDeclarar }) {
    const btn = boton({ texto: "Declarar conteo", variante: "primario", grande: true, deshabilitado: true, onClick: () => onDeclarar(cb.conteo(), cb.total()) });
    const cb = conteoBilletes({
      denominaciones: store.get().config.denominaciones,
      onCambio: (_c, t) => { btn.setTexto(`Declarar conteo · ${F.dinero(t)}`); btn.setDeshabilitado(t === 0); },
    });
    return {
      titulo,
      cuerpo: h("div", { class: "tn-flujo" },
        h("p", { class: "tn-intro" }, intro),
        h("p", { class: "tn-ciego" }, "Conteo ciego: el sistema no muestra cuánto tendría que haber hasta que declares."),
        cb.el),
      pie: [boton({ texto: "Volver", variante: "fantasma", onClick: atras }), btn],
    };
  }

  /** Resultado de un arqueo ya declarado: recién ahora se revela lo esperado (R-15). `f` = { arqueoId, tipo, personaId, receptorId? }. */
  function vResultado(f) {
    const ses = store.get().sesionCaja;
    const arq = ses.arqueos.find((a) => a.id === f.arqueoId);
    const necesita = store.sel.arqueoNecesitaEncargado(arq);
    const justificado = !!(arq.motivo && arq.autorizadoPor);
    const pendiente = necesita && !justificado;
    const dif = arq.diferencia;
    const veredicto = dif === 0 ? "Cuadra" : dif < 0 ? `Faltan ${F.dinero(-dif)}` : `Sobran ${F.dinero(dif)}`;
    const original = arq.correccionDe ? ses.arqueos.find((a) => a.id === arq.correccionDe) : null;
    const tolerancia = store.get().config.toleranciaDiferencia;

    let motivo = null;
    const btnJustificar = boton({
      texto: "Justificar con PIN de encargado", variante: "primario", grande: true, deshabilitado: true,
      onClick: async () => {
        const aut = arq.autorizadoPor ? { id: arq.autorizadoPor } : await autorizarEncargado({ titulo: "Autorizar diferencia", detalle: `${veredicto} · ${motivo}` });
        if (!aut) return;
        const r = A.caja.justificarArqueo(arq.id, { motivo, autorizadoPor: aut.id });
        if (!r.ok) return fallo(r);
        render(vResultado(f));
      },
    });
    const sel = chips(D.sugerencias.motivosDiferencia, (m) => { motivo = m; btnJustificar.setDeshabilitado(false); });

    const continuar = boton({
      texto: f.tipo === "cierre" ? "Seguir al resumen del turno" : "Listo",
      variante: pendiente ? "secundario" : "primario", grande: true, deshabilitado: pendiente,
      onClick: () => render(f.tipo === "cierre" ? vResumen(f) : vInicio()),
    });
    const rehacer = boton({ texto: "Rehacer conteo", subtexto: "encargado", variante: "fantasma", onClick: () => rehacerConteo(f) });

    return {
      titulo: f.tipo === "cierre" ? "Cierre de caja · conteo declarado" : "Arqueo parcial · conteo declarado",
      cuerpo: h("div", { class: "tn-flujo" },
        f.tipo === "parcial" && h("p", { class: "tn-intro" }, `Entrega ${nombre(f.personaId)} · recibe ${nombre(arq.entregaA ?? f.receptorId)}`),
        original && h("p", { class: "tn-nota-warn" }, `Conteo corregido con autorización de ${primer(arq.autorizadoPor)}. Queda registrado el primero (${F.dinero(original.declarado)}).`),
        h("div", { class: "tn-stats" },
          h("div", { class: "tn-stat" }, h("span", { class: "muted" }, "Tendría que haber"), h("strong", {}, F.dinero(arq.esperado))),
          h("div", { class: "tn-stat" }, h("span", { class: "muted" }, "Contaste"), h("strong", {}, F.dinero(arq.declarado))),
          h("div", { class: `tn-stat ${dif === 0 ? "ok" : pendiente ? "bad" : "warn"}` }, h("span", { class: "muted" }, "Resultado"), h("strong", {}, veredicto))),
        pendiente && h("section", { class: "tn-seccion tn-justificar" },
          h("p", { class: "tn-nota-bad" }, `La diferencia supera la tolerancia de ${F.dinero(tolerancia)}. Hace falta un motivo y el PIN de un encargado.`),
          sel.el, btnJustificar),
        necesita && justificado && h("p", { class: "tn-nota-warn" }, `Diferencia justificada: ${arq.motivo} · autorizó ${primer(arq.autorizadoPor)}`)),
      pie: [rehacer, continuar],
    };
  }

  /** R-15: el conteo declarado no se rehace sin PIN de encargado; quedan el primero y el corregido. */
  async function rehacerConteo(f) {
    const aut = await autorizarEncargado({ titulo: "Rehacer el conteo", detalle: "Quedan registrados el primer conteo y el corregido" });
    if (!aut) return;
    render(vConteo({
      titulo: "Rehacer conteo", intro: "Contá de nuevo todo lo que hay en el cajón.",
      atras: () => render(vResultado(f)),
      onDeclarar: (conteo) => {
        const r = A.caja.corregirArqueo(f.arqueoId, { conteo, personaId: f.personaId, autorizadoPor: aut.id });
        if (!r.ok) return fallo(r);
        render(vResultado({ ...f, arqueoId: r.arqueo.id }));
      },
    }));
  }

  // ---------------------------------------------------------------- F-12 · arqueo parcial / cambio de cajero
  async function iniciarArqueoParcial() {
    const entrega = await pedir("PIN de quien entrega la caja", "Arqueo parcial · la caja sigue abierta");
    if (!entrega) return;
    render(vConteo({
      titulo: "Arqueo parcial", intro: `Entrega ${entrega.nombre}. Contá todo lo que hay en el cajón.`,
      atras: () => render(vInicio()),
      onDeclarar: async (conteo) => {
        const recibe = await pedir("PIN de quien recibe la caja", `Recibe la caja de ${F.primerNombre(entrega.nombre)}`, { excluirId: entrega.id, textoExcluido: "Tiene que recibir otra persona" });
        if (!recibe) return;
        const r = A.caja.declararArqueo({ tipo: "parcial", conteo, personaId: entrega.id, entregaA: recibe.id });
        if (!r.ok) return fallo(r);
        render(vResultado({ arqueoId: r.arqueo.id, tipo: "parcial", personaId: entrega.id, receptorId: recibe.id }));
      },
    }));
  }

  // ---------------------------------------------------------------- F-13 · cierre de caja
  const pendientesDelCierre = () => {
    const e = store.get();
    return {
      enEspera: store.sel.pedidosEnEspera(),
      abiertos: e.pedidos.filter((p) => (p.estado === "abierto" || p.estado === "cobrando") && p.items.length),
    };
  };

  async function iniciarCierre(previoF) {
    let f = previoF?.personaId ? previoF : null;
    if (!f) {
      const resp = await pedir("PIN de quien cierra la caja", "Responsable del cierre · personal o encargado");
      if (!resp) return;
      f = { tipo: "cierre", personaId: resp.id };
    }
    const resp = store.sel.persona(f.personaId);
    const pend = pendientesDelCierre();
    if (pend.enEspera.length || pend.abiertos.length) return render(vPendientes(f));
    const previo = [...store.get().sesionCaja.arqueos].reverse().find((a) => a.tipo === "cierre");
    if (previo) return render(vResultado({ ...f, arqueoId: previo.id }));
    render(vConteo({
      titulo: "Cierre de caja", intro: `Cierra ${resp.nombre}. Contá todo lo que hay en el cajón.`,
      atras: () => render(vInicio()),
      onDeclarar: (conteo) => {
        const r = A.caja.declararArqueo({ tipo: "cierre", conteo, personaId: resp.id });
        if (!r.ok) return fallo(r);
        render(vResultado({ ...f, arqueoId: r.arqueo.id }));
      },
    }));
  }

  /** F-14: antes de cerrar hay que resolver los pedidos en espera (y los abiertos con ítems). */
  function vPendientes(f) {
    const { enEspera, abiertos } = pendientesDelCierre();
    const quien = f?.personaId; // F-13: descarta quien cierra (el store acepta personaId)
    let motivo = null;
    const botonesDescartar = [];
    const sel = chips(D.sugerencias.motivosDescarteEspera, (m) => { motivo = m; botonesDescartar.forEach((b) => b.setDeshabilitado(false)); });
    const hecho = enEspera.length === 0 && abiertos.length === 0;
    const descartar = (ids) => {
      for (const id of ids) { const r = A.pedido.descartarEnEspera(id, { motivo, personaId: quien }); if (!r.ok) return fallo(r); }
      render(vPendientes(f));
    };
    const todos = boton({ texto: `Descartar todos (${enEspera.length})`, variante: "peligro", deshabilitado: true, onClick: () => descartar(enEspera.map((p) => p.id)) });
    botonesDescartar.push(todos);
    return {
      titulo: "Antes de cerrar",
      cuerpo: h("div", { class: "tn-flujo" },
        h("p", { class: "tn-intro" }, hecho ? "No quedan pedidos por resolver." : "Hay pedidos sin resolver. Resolvelos para poder cerrar la caja."),
        enEspera.length > 0 && h("section", { class: "tn-seccion" },
          h("h3", {}, "En espera"),
          h("p", { class: "muted tn-nota" }, "Motivo para descartar (vale para todos)"), sel.el,
          h("ul", { class: "tn-lista" }, ...enEspera.map((p) => {
            const b = boton({ texto: "Descartar", variante: "peligro", deshabilitado: true, onClick: () => descartar([p.id]) });
            botonesDescartar.push(b);
            return h("li", { class: "tn-fila" },
              h("div", {}, h("strong", {}, `${F.numeroPedido(p.numero)} · ${primer(p.tomadoPor)}`), h("span", { class: "muted" }, ` · ${F.hace(p.creadoEn)} · ${F.dinero(store.sel.totalPedido(p))}`)),
              b);
          })),
          enEspera.length > 1 && todos),
        abiertos.length > 0 && h("section", { class: "tn-seccion" },
          h("h3", {}, "Abiertos"),
          h("p", { class: "muted tn-nota" }, "Cobralos o ponelos en espera desde la venta."),
          h("ul", { class: "tn-lista" }, ...abiertos.map((p) => h("li", { class: "tn-fila" },
            h("div", {}, h("strong", {}, `${F.numeroPedido(p.numero)} · ${primer(p.tomadoPor)}`), h("span", { class: "muted" }, ` · ${p.items.length} ${p.items.length === 1 ? "ítem" : "ítems"} · ${F.dinero(store.sel.totalPedido(p))}`))))))),
      pie: [volver(), boton({ texto: "Seguir con el cierre", variante: "primario", grande: true, deshabilitado: !hecho, onClick: () => iniciarCierre(f) })],
    };
  }

  function vResumen(f) {
    const r = store.sel.resumenTurno();
    const medios = Object.entries(r.porMedio);
    return {
      titulo: "Resumen del turno",
      cuerpo: h("div", { class: "tn-flujo" },
        h("section", { class: "tn-seccion" },
          h("h3", {}, "Ventas"),
          renglon(`${r.ventas} ${r.ventas === 1 ? "venta" : "ventas"}`, F.dinero(r.totalVentas), "tn-total"),
          ...medios.map(([m, monto]) => renglon(MEDIOS[m] ?? m, F.dinero(monto), m === "efectivo" ? "" : "tn-conciliado")),
          medios.some(([m]) => m !== "efectivo") && h("p", { class: "muted tn-nota" }, "Lo electrónico ya está conciliado.")),
        h("section", { class: "tn-seccion" },
          h("h3", {}, "Efectivo y ajustes"),
          renglon("Retiros", F.dinero(r.retiros)), renglon("Ingresos", F.dinero(r.ingresos)),
          renglon("Anulaciones", `${r.anulaciones.cantidad} · ${F.dinero(r.anulaciones.monto)}`),
          renglon("Descuentos", F.dinero(r.descuentos)), renglon("Consumo del personal", F.dinero(r.consumoPersonal)),
          renglon("Facturas pendientes", String(r.facturasPendientes)),
          renglon("Diferencias de stock declaradas", String(r.novedadesStock)))),
      pie: [boton({ texto: "Volver", variante: "fantasma", onClick: () => render(vResultado({ ...f, arqueoId: ultimoArqueoDeCierre().id })) }),
        boton({ texto: "Seguir: fondo y depósito", variante: "primario", grande: true, onClick: () => render(vFondo(f)) })],
    };
  }
  const ultimoArqueoDeCierre = () => [...store.get().sesionCaja.arqueos].reverse().find((a) => a.tipo === "cierre");

  function vFondo(f) {
    const ses = store.get().sesionCaja;
    const arq = ultimoArqueoDeCierre();
    const sugerido = Math.min(ses.fondoDeclaradoApertura, arq.declarado);
    let fondo = sugerido;
    const lineas = h("div", { class: "tn-fondo-lineas" });
    const btn = boton({ texto: "Cerrar caja", variante: "primario", grande: true, onClick: cerrar });
    const teclado = tecladoNumerico({ modo: "monto", etiqueta: "Fondo para mañana", onCambio: (v) => { fondo = v; actualizar(); } });
    teclado.set(fondo, { reemplazar: true });

    function actualizar() {
      const exc = fondo > arq.declarado;
      const deposito = arq.declarado - fondo;
      reemplazar(lineas,
        renglon("Contaste", F.dinero(arq.declarado)),
        renglon("Queda en la caja para mañana", F.dinero(fondo)),
        exc ? h("p", { class: "tn-nota-bad" }, `El fondo no puede ser mayor a lo contado (${F.dinero(arq.declarado)}).`)
          : renglon("A depositar", F.dinero(deposito), "tn-total"));
      btn.setTexto(deposito === 0 && !exc ? "Cerrar caja · no se deposita" : `Cerrar caja · depositar ${F.dinero(Math.max(0, deposito))}`);
      btn.setDeshabilitado(exc);
    }
    function cerrar() {
      const r = A.caja.cerrar({ personaId: f.personaId, fondoQueQueda: fondo });
      if (r.ok) return mostrarReporte(ctx, r.reporte);
      if (r.motivo === "pedidos_en_espera" || r.motivo === "pedido_abierto") return render(vPendientes(f));
      if (r.motivo === "requiere_encargado_diferencia") return render(vResultado({ ...f, arqueoId: arq.id }));
      fallo(r);
    }
    actualizar();
    return {
      titulo: "Qué queda y qué se deposita",
      cuerpo: h("div", { class: "tn-dos" },
        h("div", {}, teclado.el),
        h("div", { class: "tn-flujo" },
          h("p", { class: "tn-intro" }, "Fondo que queda en el cajón para mañana. Lo demás se deposita."),
          boton({ texto: `Usar el fondo de apertura · ${F.dinero(sugerido)}`, onClick: () => { fondo = sugerido; teclado.set(sugerido, { reemplazar: true }); actualizar(); } }),
          lineas)),
      pie: [boton({ texto: "Volver", variante: "fantasma", onClick: () => render(vResumen(f)) }), btn],
    };
  }

  // ---------------------------------------------------------------- aviso de impresión (simulada)
  function imprimirAviso(que) {
    if (store.get().sim.sinPapel) aviso(`Sin papel · ${que.toLowerCase()} sin imprimir`, { nivel: "warn" });
    else aviso(`${que} impreso`, { nivel: "ok" });
  }

  render(vInicio());
  return { cerrar: () => ventana.cerrar() };
}

// ------------------------------------------------------------------ papel (vista previa de impresión)

function papel(titulo, filas, pie) {
  const el = document.createElement("div");
  el.className = "tn-papel";
  const add = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; n.textContent = texto; el.append(n); return n; };
  add("div", "tn-papel-marca", "NUBE FROZEN YOGURT");
  add("div", "tn-papel-titulo", titulo);
  for (const f of filas) {
    if (f === "---") { add("hr", "", ""); continue; }
    if (f.length === 1) { add("div", "tn-papel-sec", f[0]); continue; }
    const r = document.createElement("div");
    r.className = "tn-papel-fila";
    const a = document.createElement("span"); a.textContent = f[0];
    const b = document.createElement("strong"); b.textContent = f[1];
    r.append(a, b); el.append(r);
  }
  if (pie) add("div", "tn-papel-pie", pie);
  return el;
}

/** Reporte de cierre: vista previa de lo que sale por la impresora (F-13 paso 7). Se abre después de cerrar la caja. */
export function mostrarReporte(ctx, reporte) {
  const { store, formato: F, componentes: { h, boton, hoja, aviso } } = ctx;
  const { sesion, resumen: r, arqueoId } = reporte;
  const arq = sesion.arqueos.find((a) => a.id === arqueoId);
  const n = (id) => store.sel.persona(id)?.nombre ?? "—";
  const dif = arq.diferencia;
  const parciales = sesion.arqueos.filter((a) => a.tipo === "parcial" && !sesion.arqueos.some((b) => b.correccionDe === a.id)).length;
  const filas = [
    ["Fecha", F.fechaHora(sesion.cerradaEn)], ["Abrió", `${n(sesion.abiertaPor)} · ${F.hora(sesion.abiertaEn)}`], ["Cerró", `${n(sesion.cerradaPor)} · ${F.hora(sesion.cerradaEn)}`],
    ["Fondo de apertura", F.dinero(sesion.fondoDeclaradoApertura)],
    ...(sesion.diferenciaApertura ? [["Dif. de apertura", `${F.dineroConSigno(sesion.diferenciaApertura.monto)} · ${sesion.diferenciaApertura.motivo}`]] : []),
    "---", ["VENTAS"], [`${r.ventas} ${r.ventas === 1 ? "venta" : "ventas"}`, F.dinero(r.totalVentas)],
    ...Object.entries(r.porMedio).map(([m, monto]) => [MEDIOS[m] ?? m, F.dinero(monto)]),
    "---", ["EFECTIVO Y AJUSTES"],
    ["Retiros", F.dinero(r.retiros)], ["Ingresos", F.dinero(r.ingresos)], ["Anulaciones", `${r.anulaciones.cantidad} · ${F.dinero(r.anulaciones.monto)}`],
    ["Descuentos", F.dinero(r.descuentos)], ["Consumo del personal", F.dinero(r.consumoPersonal)],
    ["Facturas pendientes", String(r.facturasPendientes)], ["Dif. de stock declaradas", String(r.novedadesStock)],
    "---", ["ARQUEO DE CIERRE"],
    ["Tendría que haber", F.dinero(arq.esperado)], ["Contado", F.dinero(arq.declarado)],
    ["Resultado", dif === 0 ? "Cuadra" : dif < 0 ? `Faltan ${F.dinero(-dif)}` : `Sobran ${F.dinero(dif)}`],
    ...(arq.motivo ? [["Motivo", arq.motivo], ["Autorizó", n(arq.autorizadoPor)]] : []),
    ...(parciales ? [["Arqueos parciales", String(parciales)]] : []),
    "---", ["Queda en la caja", F.dinero(sesion.fondoQueQueda)], ["A depositar", F.dinero(sesion.montoADepositar)],
  ];
  const sinPapel = store.get().sim.sinPapel;
  aviso(sinPapel ? "Sin papel · el reporte de cierre quedó sin imprimir" : "Reporte de cierre impreso", { nivel: sinPapel ? "warn" : "ok" });
  const v = hoja({
    titulo: "Reporte de cierre", ancho: "angosta", cubreTicket: true, cerrarConFondo: false,
    contenido: h("div", { class: "tn-vista-previa" }, h("span", { class: "pill tn-pill" }, "Vista previa"), papel("REPORTE DE CIERRE", filas)),
    pie: boton({ texto: "Listo", variante: "primario", grande: true, onClick: () => v.cerrar() }),
  });
  return v;
}
