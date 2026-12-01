/**
 * Módulo T1 · Caja y turno: S-07 abrir caja, retiros/ingresos, arqueo, cierre, estado de equipos (F-10 a F-13, F-19).
 * Contenedor principal: #modulo-turno (host de hojas; reacciona a ui.panel = "caja"). Slot extra: ctx.slots.cabEquipos (indicador de equipos de la cabecera).
 * ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }  (ver README del prototipo).
 * Solo se cambia el estado con store.acciones.*; solo se edita esta carpeta.
 */
import { montarEquipos } from "./equipos.js";
import { abrirPanelCaja } from "./caja.js";

export function montar(contenedor, ctx) {
  const { store } = ctx;
  montarEquipos(ctx);

  let abierta = null;
  function sincronizar() {
    const quiere = store.get().ui.panel === "caja";
    if (quiere && !abierta) {
      abierta = abrirPanelCaja(ctx, () => {
        abierta = null;
        if (store.get().ui.panel === "caja") store.acciones.ui.cerrarPanel();
      });
    } else if (!quiere && abierta) {
      const a = abierta;
      abierta = null;
      a.cerrar();
    }
  }
  sincronizar();
  store.suscribir(sincronizar);
}
