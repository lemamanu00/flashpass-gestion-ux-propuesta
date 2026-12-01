/**
 * Canal caja ⇄ pantalla del cliente (docs/caja/02-contrato.md §3, R-18).
 * En el prototipo es `BroadcastChannel("flashpass-caja")`; en producción lo reemplaza el desarrollador
 * (WebSocket, IPC…) con los mismos mensajes.
 *
 * - Caja:    `canal.emitir(evento)` ... y `canal.iniciarCaja(() => ultimoEvento)` para contestar los `sync`.
 * - Cliente: `canal.escuchar(fn)` y `canal.pedirSync()` al abrirse. No tiene estado propio (R-03).
 */
import { NOMBRE_CANAL } from "./contrato.js";

const hayBC = typeof BroadcastChannel !== "undefined";
const bc = hayBC ? new BroadcastChannel(NOMBRE_CANAL) : null;
const oyentes = new Set();
let ultimo = null;
let proveedorUltimo = null;

if (bc) {
  bc.onmessage = (e) => {
    const evento = e.data;
    if (evento?.tipo === "sync" && proveedorUltimo) {
      // handshake (§3): la caja responde con el último evento (o "espera" si todavía no mandó nada)
      const respuesta = proveedorUltimo();
      if (respuesta) bc.postMessage(respuesta);
    }
    for (const fn of oyentes) fn(evento);
  };
}

export const canal = {
  /** Manda un evento a la otra ventana. Guarda el último para contestar `sync`. */
  emitir(evento) {
    if (evento.tipo !== "sync") ultimo = evento;
    bc?.postMessage(evento);
    return evento;
  },

  /** Escucha todo lo que llega de la otra ventana. Devuelve la función para dejar de escuchar. */
  escuchar(fn) {
    oyentes.add(fn);
    return () => oyentes.delete(fn);
  },

  /** El cliente pide el estado al abrirse o recargarse. */
  pedirSync() {
    bc?.postMessage({ tipo: "sync" });
  },

  /** La caja se pone a contestar los `sync`. `proveedor()` devuelve el evento que corresponde ahora. */
  iniciarCaja(proveedor) {
    proveedorUltimo = proveedor;
  },

  /** Último evento emitido desde esta ventana. */
  ultimo: () => ultimo,

  disponible: hayBC,
};

export default canal;
