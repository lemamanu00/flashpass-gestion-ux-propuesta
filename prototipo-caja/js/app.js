/**
 * Arranque. T0 Fundación. Lo cargan caja.html y cliente.html con `<body data-pantalla="caja|cliente">`
 * (también sirve `?pantalla=cliente`).
 *
 * - Cajero: arma el store y monta los módulos pin, turno, armado, stock y cobro.
 * - Cliente: solo escucha el canal. NO importa el store (R-03).
 *
 * Cada módulo exporta `montar(contenedor, ctx)`. `ctx` = { store, canal, componentes, datos, formato, contrato, pantalla, slots }.
 */
import * as datos from "./datos.js";
import * as contrato from "./contrato.js";
import { formato } from "./formato.js";
import { canal } from "./canal.js";
import { crearComponentes } from "./componentes/index.js";

const pantalla = document.body.dataset.pantalla ?? new URLSearchParams(location.search).get("pantalla") ?? "caja";

/** módulo → contenedor principal. Los demás lugares donde pintan van en `ctx.slots`. */
const MODULOS_CAJA = [
  ["pin", "modulo-pin"],
  ["turno", "modulo-turno"],
  ["armado", "col-armado"],
  ["stock", "modulo-stock"],
  ["cobro", "col-ticket"],
];

async function montarModulo(nombre, contenedor, ctx) {
  try {
    const mod = await import(`./modulos/${nombre}/index.js`);
    await mod.montar(contenedor, ctx);
  } catch (err) {
    console.error(`[módulo ${nombre}]`, err);
    contenedor.textContent = `No se pudo montar el módulo "${nombre}": ${err.message}`;
    contenedor.classList.add("error-modulo");
  }
}

async function iniciarCliente() {
  const componentes = crearComponentes({ store: null });
  const ctx = { store: null, canal, componentes, datos, formato, contrato, pantalla, slots: {} };
  Object.assign(window, { canal, ctx });
  await montarModulo("cliente", document.getElementById("cliente-raiz"), ctx);
}

async function iniciarCaja() {
  const { store } = await import("./estado.js");
  const componentes = crearComponentes({ store });
  const $ = (id) => document.getElementById(id);
  const slots = {
    catalogo: $("col-catalogo"), cobro: $("col-cobro"),
    cabEspera: $("cab-espera"), cabStock: $("cab-stock"), cabEquipos: $("cab-equipos"), cabAvisoBloqueo: $("cab-aviso-bloqueo"),
  };
  const ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots };

  // consola: store.acciones.pedido.agregarProducto("vaso-mediano"), canal.ultimo(), …
  Object.assign(window, { store, canal, ctx });

  const { montarCabecera } = await import("./componentes/cabecera.js");
  const { montarPanelSimulacion } = await import("./componentes/panelSimulacion.js");
  montarCabecera(ctx);
  montarPanelSimulacion(ctx);

  // la pantalla/panel actual queda en el <body> para que el CSS muestre u oculte columnas
  const reflejar = () => {
    const { ui } = store.get();
    document.body.dataset.ui = ui.pantalla;
    document.body.dataset.panel = ui.panel ?? "";
    const enCobro = ["cobro", "esperando", "confirmacion"].includes(ui.pantalla);
    $("col-catalogo").inert = enCobro; // el catálogo no se toca mientras se cobra
  };
  reflejar();
  store.suscribir(reflejar);

  // avisos efímeros del store (alertas de stock, facturas autorizadas en cola…)
  store.escuchar("aviso", ({ texto, nivel }) => componentes.aviso(texto, { nivel }));

  await Promise.all(MODULOS_CAJA.map(([nombre, id]) => montarModulo(nombre, $(id), ctx)));
}

(pantalla === "cliente" ? iniciarCliente : iniciarCaja)();
