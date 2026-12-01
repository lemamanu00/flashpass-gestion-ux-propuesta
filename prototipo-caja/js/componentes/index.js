/** Componentes compartidos (AGENTS.md): se pasan a los módulos en `ctx.componentes`. No los dupliques. */
import { h, reemplazar } from "./dom.js";
import { icono } from "./iconos.js";
import { boton } from "./boton.js";
import { hoja } from "./hoja.js";
import { aviso } from "./aviso.js";
import { tecladoNumerico } from "./tecladoNumerico.js";
import { conteoBilletes } from "./conteoBilletes.js";
import { foto } from "./foto.js";
import { autorizarEncargado } from "./autorizarEncargado.js";

/** `store` es `null` en la pantalla del cliente (R-03): ahí no hay autorizarEncargado. */
export function crearComponentes({ store = null } = {}) {
  return {
    h, reemplazar, icono,
    boton, hoja, aviso, foto, tecladoNumerico, conteoBilletes,
    autorizarEncargado: store ? (opts) => autorizarEncargado({ ...opts, store }) : undefined,
  };
}
