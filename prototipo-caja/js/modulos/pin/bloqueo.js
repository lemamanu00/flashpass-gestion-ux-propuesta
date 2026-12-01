/**
 * T1 · Bloqueo por inactividad (F-03, R-13). Los segundos salen de `store.sel.segundosParaBloqueo()`
 * (10 s sin pedido · 90 s armando o dentro de Caja/Stock/Historial · nunca esperando un pago externo).
 * En los últimos 3 s aparece una barra que se achica en la cabecera; cualquier toque reinicia el contador.
 * No se manda nada a la pantalla del cliente (R-02): lo garantiza `sesion.bloquear`.
 */
const AVISO_SEG = 3;
const PANEL_SIN_OPERADOR_SEG = 90; // Caja o Fichar abiertos desde S-01 (sin nadie identificado): se cierran solos

export function montarBloqueo(ctx) {
  const { store, slots, componentes: { h } } = ctx;
  const fill = h("span", { class: "bloqueo-fill" });
  const texto = h("span", { class: "bloqueo-texto" });
  const barra = h("div", { class: "bloqueo-barra", role: "status", hidden: true }, fill, texto);
  slots.cabAvisoBloqueo.replaceChildren(barra);

  let ultimoToque = Date.now();
  let contexto = "";
  const tocar = () => { ultimoToque = Date.now(); revisar(); };
  for (const ev of ["pointerdown", "keydown", "touchstart"]) document.addEventListener(ev, tocar, { capture: true, passive: true });

  /** Segundos de inactividad que corresponden ahora, o null si no hay que bloquear (R-13). */
  function limite(e) {
    if (e.ui.pantalla === "pin") return e.ui.panel === "caja" || e.ui.panel === "fichar" ? PANEL_SIN_OPERADOR_SEG : null;
    const ped = store.sel.pedidoActual();
    if (ped?.estado === "cobrando" && store.sel.pagoPendiente(ped)) return null; // esperando pago: nunca (R-13)
    return store.sel.segundosParaBloqueo();
  }

  function revisar() {
    const e = store.get();
    const seg = limite(e);
    if (seg == null) { ultimoToque = Date.now(); barra.hidden = true; return; }
    const restante = seg - (Date.now() - ultimoToque) / 1000;
    if (restante <= 0) {
      barra.hidden = true;
      if (e.ui.pantalla === "pin") store.acciones.ui.cerrarPanel();
      else store.acciones.sesion.bloquear({ motivo: "inactividad" });
      ultimoToque = Date.now();
      return;
    }
    if (restante <= AVISO_SEG) {
      barra.hidden = false;
      fill.style.transform = `scaleX(${Math.max(0, restante / AVISO_SEG)})`;
      texto.textContent = e.ui.pantalla === "pin" ? `Se cierra en ${Math.ceil(restante)} s · tocá para seguir` : `Se bloquea en ${Math.ceil(restante)} s · tocá para seguir`;
    } else barra.hidden = true;
  }

  // un cambio de contexto (otra pantalla, otro panel, pedido con o sin ítems) arranca la cuenta de nuevo
  store.suscribir((e) => {
    const ped = store.sel.pedidoActual();
    const clave = [e.ui.pantalla, e.ui.panel, e.pedidoActualId, ped?.items.length > 0, ped?.estado].join("|");
    if (clave !== contexto) { contexto = clave; ultimoToque = Date.now(); }
  });
  setInterval(revisar, 100);
}
