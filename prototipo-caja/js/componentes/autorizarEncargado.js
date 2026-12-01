/**
 * S-11 · Autorizar con PIN de encargado (R-01). Hoja sobre cualquier pantalla, sin cambiar de usuario.
 * El que llama guarda quién pidió (`personaId` del operador) y quién autorizó (`persona.id` de la respuesta).
 *
 * const aut = await componentes.autorizarEncargado({ titulo: "Anular #48", detalle: "Devolución de $ 10.900" });
 * if (aut) store.acciones.venta.anular(id, { motivo, autorizadoPor: aut.id });
 *
 * Devuelve `{ id, nombre }` del encargado, o `null` si se cancela.
 */
import { h } from "./dom.js";
import { hoja } from "./hoja.js";
import { boton } from "./boton.js";
import { tecladoNumerico } from "./tecladoNumerico.js";
import { cuentaRegresiva } from "../formato.js";

export function autorizarEncargado({ store, titulo = "Autorizar con PIN de encargado", detalle } = {}) {
  // Si quien opera ya es encargado, autoriza directo (queda registrado igual: R-19).
  const e = store.get();
  const op = e.operadorId && e.personas.find((x) => x.id === e.operadorId);
  if (op && op.activa && op.rol === "encargado") return Promise.resolve({ id: op.id, nombre: op.nombre });
  return new Promise((resolver) => {
    let resuelto = false;
    let timer;
    const mensaje = h("p", { class: "aut-mensaje", role: "status" }, "Ingresá el PIN de un encargado");
    const fin = (r) => { if (resuelto) return; resuelto = true; clearInterval(timer); teclado.destruir(); ventana.cerrar(); resolver(r); };

    const teclado = tecladoNumerico({
      modo: "pin",
      onCompleto: (pin) => {
        const r = store.acciones.sesion.verificarPin(pin, { rol: "encargado" });
        if (r.ok) return fin({ id: r.persona.id, nombre: r.persona.nombre });
        teclado.sacudir();
        mensaje.classList.add("error");
        if (r.motivo === "bloqueado") return bloqueo(r.hasta);
        mensaje.textContent = r.motivo === "no_es_encargado" ? "Ese PIN no es de un encargado" : "PIN incorrecto";
      },
    });

    function bloqueo(hasta) {
      teclado.deshabilitar(true);
      const tick = () => {
        const seg = (hasta - Date.now()) / 1000;
        if (seg <= 0) { clearInterval(timer); teclado.deshabilitar(false); mensaje.classList.remove("error"); mensaje.textContent = "Ingresá el PIN de un encargado"; return; }
        mensaje.textContent = `Demasiados intentos · esperá ${cuentaRegresiva(seg)}`;
      };
      tick();
      timer = setInterval(tick, 500);
    }

    const ventana = hoja({
      titulo, lado: "centro", ancho: "angosta", cerrarConFondo: false,
      onCerrar: () => fin(null),
      contenido: h("div", { class: "aut" }, detalle && h("p", { class: "aut-detalle" }, detalle), mensaje, teclado.el),
      pie: boton({ texto: "Cancelar", variante: "fantasma", onClick: () => fin(null) }),
    });

    const previo = store.get().pin.bloqueadoHasta;
    if (previo && Date.now() < previo) { mensaje.classList.add("error"); bloqueo(previo); }
  });
}
