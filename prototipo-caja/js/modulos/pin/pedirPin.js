/**
 * T1 · Entrada de PIN reutilizable (F-02, F-20, F-10 a F-13).
 *  - entradaPin(): teclado de 4 dígitos que valida solo al cuarto, con 5 intentos y bloqueo de 60 s (R-06).
 *  - pedirPin(): lo mismo dentro de una hoja; devuelve la persona o `null` si se cancela. Sirve para cualquier
 *    persona (para pedir encargado está `componentes.autorizarEncargado`, S-11).
 */
import { cuentaRegresiva } from "../../formato.js";

export function entradaPin({ store, componentes, ayuda = "Ingresá tu PIN", rol, teclaFisica = false, onValido }) {
  const { h, tecladoNumerico } = componentes;
  let timer = null;
  let enBloqueo = false;
  const mensaje = h("p", { class: "pin-mensaje", role: "status" }, ayuda);

  const normal = () => { mensaje.classList.remove("error"); mensaje.textContent = ayuda; };
  const error = (t) => { mensaje.classList.add("error"); mensaje.textContent = t; };

  const teclado = tecladoNumerico({
    modo: "pin",
    onCambio: (_v, t) => { if (t.length === 1 && !enBloqueo) normal(); },
    onCompleto: validar,
  });

  function bloqueo(hasta) {
    enBloqueo = true;
    teclado.deshabilitar(true);
    clearInterval(timer);
    const tick = () => {
      const seg = (hasta - Date.now()) / 1000;
      if (seg <= 0) { clearInterval(timer); enBloqueo = false; teclado.deshabilitar(false); normal(); return; }
      error(`Demasiados intentos · esperá ${cuentaRegresiva(seg)}`);
    };
    tick();
    timer = setInterval(tick, 500);
  }

  function validar(pin) {
    const r = store.acciones.sesion.verificarPin(pin, { rol });
    if (r.ok) { teclado.limpiar(); onValido(r.persona); return; }
    teclado.sacudir();
    if (r.motivo === "bloqueado") return bloqueo(r.hasta);
    if (r.motivo === "no_es_encargado") return error("Ese PIN no es de un encargado");
    const n = r.intentosRestantes;
    error(n <= 2 ? `PIN incorrecto · te ${n === 1 ? "queda 1 intento" : `quedan ${n} intentos`}` : "PIN incorrecto");
  }

  // Teclado físico (compu con comandera): solo escucha la entrada que está arriba de todo, para que no tipee en dos a la vez.
  const fisica = (e) => {
    if (!teclaFisica || !teclado.el.isConnected || e.metaKey || e.ctrlKey || e.altKey) return;
    const arriba = [...document.querySelectorAll(".hoja-fondo:not(.saliendo)")].at(-1);
    if (arriba ? !arriba.contains(teclado.el) : teclado.el.closest(".hoja-fondo")) return;
    const aria = /^\d$/.test(e.key) ? e.key : e.key === "Backspace" ? "Borrar" : null;
    teclado.el.querySelector(`[aria-label="${aria}"]`)?.click();
  };
  if (teclaFisica) document.addEventListener("keydown", fisica);

  const previo = store.get().pin.bloqueadoHasta;
  if (previo && Date.now() < previo) bloqueo(previo);

  return {
    el: h("div", { class: "pin-entrada" }, mensaje, teclado.el),
    /** PIN válido pero no sirve para este paso (ej.: la misma persona dos veces). */
    rechazar(texto) { teclado.sacudir(); error(texto); },
    destruir() { clearInterval(timer); document.removeEventListener("keydown", fisica); teclado.destruir(); },
  };
}

/** Hoja con el teclado de PIN. `excluirId`: persona que no puede ser (ej.: quien recibe ≠ quien entrega). */
export function pedirPin({ store, componentes, titulo = "Ingresá tu PIN", detalle, ayuda, excluirId, textoExcluido, cubreTicket = false }) {
  const { h, hoja, boton } = componentes;
  return new Promise((resolver) => {
    let resuelto = false;
    const fin = (persona) => { if (resuelto) return; resuelto = true; entrada.destruir(); ventana.cerrar(); resolver(persona); };
    const entrada = entradaPin({
      store, componentes, ayuda, teclaFisica: true,
      onValido: (persona) => {
        if (excluirId && persona.id === excluirId) return entrada.rechazar(textoExcluido ?? "Tiene que ser otra persona");
        fin(persona);
      },
    });
    const ventana = hoja({
      titulo, lado: "centro", ancho: "angosta", cerrarConFondo: false, cubreTicket,
      onCerrar: () => fin(null),
      contenido: h("div", { class: "pin-hoja" }, detalle && h("p", { class: "pin-detalle" }, detalle), entrada.el),
      pie: boton({ texto: "Cancelar", variante: "fantasma", onClick: () => fin(null) }),
    });
  });
}
