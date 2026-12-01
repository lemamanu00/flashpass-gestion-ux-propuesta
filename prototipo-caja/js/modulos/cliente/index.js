/**
 * Módulo T4 · Pantalla del cliente: C-01 a C-04 (C-05 previsto). docs/caja/01 §4, 02-contrato §3.
 * Solo escucha el canal (R-03): ctx.store es null y no se lee el estado de la caja.
 * Contenedor principal: #cliente-raiz en cliente.html.
 * ctx = { store: null, canal, componentes, datos, formato, contrato, pantalla, slots }
 *
 * Reglas:
 * - Dibuja el último evento recibido. No tiene estado propio más allá de la vista actual.
 * - C-01 rota las promos cada 8 s · C-04 vuelve a C-01 a los 5 s · el resalte de C-02 dura 1 s.
 * - Al abrirse pide `sync`: la caja contesta con el último evento (recarga de la ventana).
 */
import * as vistas from "./vistas.js";

const PROMO_MS = 8000;
const GRACIAS_MS = 5000;
const RESALTE_MS = 1000;

export function montar(contenedor, ctx) {
  const { canal } = ctx;
  let promosActuales = [];
  let temporizadores = []; // timeouts sueltos (resalte, gracias)
  let rotacion = null;     // setInterval de C-01

  const limpiar = () => {
    temporizadores.forEach(clearTimeout);
    temporizadores = [];
    if (rotacion) clearInterval(rotacion);
    rotacion = null;
  };

  /** Reemplaza la vista y marca el estado en el DOM (para el CSS y las pruebas). */
  const pintar = (nodo, vista) => {
    contenedor.replaceChildren(nodo);
    contenedor.dataset.vista = vista;
  };

  const pintarEspera = () => {
    const { nodo, mostrar, cantidad } = vistas.vistaEspera(ctx, { promos: promosActuales });
    pintar(nodo, "espera");
    if (cantidad > 1) {
      let i = 0;
      rotacion = setInterval(() => { i = (i + 1) % cantidad; mostrar(i); }, PROMO_MS);
    }
  };

  const pintarPedido = (ev) => {
    const { nodo, resaltado } = vistas.vistaPedido(ctx, ev);
    pintar(nodo, "pedido");
    if (resaltado) temporizadores.push(setTimeout(() => resaltado.classList.remove("resaltado"), RESALTE_MS));
  };

  const pintarGracias = (ev) => {
    pintar(vistas.vistaGracias(ctx, ev), "gracias");
    temporizadores.push(setTimeout(() => mostrar({ tipo: "espera", promos: promosActuales }), GRACIAS_MS));
  };

  /** Dibuja un evento de §3. `sync` y tipos desconocidos se ignoran. */
  function mostrar(ev) {
    limpiar();
    switch (ev?.tipo) {
      case "espera":
        promosActuales = ev.promos ?? [];
        return pintarEspera();
      case "pedido":
        if (!ev.items?.length) return mostrar({ tipo: "espera", promos: promosActuales });
        return pintarPedido(ev);
      case "pago":
        return pintar(vistas.vistaPago(ctx, ev), "pago");
      case "gracias":
        return pintarGracias(ev);
      case "listos":
        return pintar(vistas.vistaListos(ctx, ev), "listos");
      default:
        return;
    }
  }

  canal.escuchar((ev) => mostrar(ev));
  mostrar({ tipo: "espera", promos: [] }); // hasta que llegue algo, C-01 sin promos
  canal.pedirSync(); // handshake (§3): la caja contesta con el último evento
}
