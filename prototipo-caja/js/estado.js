/**
 * Store único de la caja (T0 Fundación). Persistido en localStorage.
 *
 * Cómo se usa (AGENTS.md):
 *   store.get()                  → estado actual (inmutable: está congelado, no se puede mutar por error)
 *   store.suscribir(fn)          → fn(estado, anterior) en cada cambio; devuelve la función para desuscribirse
 *   store.sel.*                  → selectores atados al estado actual (ver calculos.js)
 *   store.acciones.<área>.<fn>() → ÚNICA forma de cambiar el estado
 *   store.escuchar(tipo, fn)     → eventos efímeros ("aviso")
 *
 * Las acciones que pueden fallar devuelven `{ ok:false, motivo, ... }` sin cambiar nada (nunca tiran);
 * las que andan devuelven `{ ok:true, ... }`.
 *
 * La pantalla del cliente NO se maneja desde los módulos: el store deriva el evento que corresponde
 * (calculos.eventoCliente) y lo manda por el canal en cada cambio (§3 del contrato, R-02, R-03).
 */
import * as C from "./calculos.js";
import * as D from "./datos.js";
import { canal } from "./canal.js";

const CLAVE = "flashpass-caja:estado";
const VERSION = 1;

// ------------------------------------------------------------------ estado inicial y persistencia

const clon = (x) => structuredClone(x);

function congelar(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) congelar(o[k]);
  }
  return o;
}

function estadoInicial() {
  const ahora = new Date();
  const ayer = new Date(ahora.getTime() - 86400000);
  ayer.setHours(21, 30, 0, 0);
  return {
    version: VERSION,
    // datos (el back office los edita; acá son semilla)
    catalogo: clon({ categorias: D.categorias, productos: D.productos, grupos: D.grupos, plantillasTitulo: D.plantillasTitulo, combos: D.combos, gruposInsumo: D.gruposInsumo }),
    insumos: clon(D.insumos),
    personas: clon(D.personas),
    config: clon(D.configCaja),
    promos: clon(D.promos),
    alias: clon(D.alias),
    usoMedios: clon(D.usoMedios),
    ultimaTerminal: D.terminalInicial,
    // sesión
    operadorId: null,
    pedidoActualId: null,
    pedidos: [],
    contadorPedidos: { fecha: C.claveDia(ahora), ultimo: 0 },
    cobro: null,        // borrador del cobro en curso (S-03): { medio, terminal, facturar, tipoFactura, cuit, razonSocial, recibido }
    deshacer: null,     // último borrado del ticket, para *Deshacer* (F-06)
    pin: { intentos: 0, bloqueadoHasta: null },
    // caja y personal
    sesionCaja: null,
    ultimoCierre: { ...D.ultimoCierreInicial, cerradaEn: ayer.toISOString() },
    reportesCierre: [],
    fichadas: [],
    correccionesPendientes: [], // R-16: egresos que faltaron
    // stock y registros
    novedadesStock: [],
    alertasStock: {},           // insumoId → true si ya se avisó que cruzó el mínimo (una sola vez)
    auditoria: [],              // R-19
    impresiones: [],            // lo que "se imprimió" (o quedó pendiente por la impresora)
    notasCredito: [],
    devoluciones: [],
    numeracionFiscal: { B: 47, A: 12, NC: 3 },
    // simulación (panel F2)
    sim: { pagoRechazado: false, arcaCaido: false, sinPapel: false, sinInternet: false, tiemposDemo: false },
    ui: { pantalla: "pin", panel: null, decision: null, itemEnArmadoId: null, ultimoAgregadoId: null, ultimaVentaId: null, simulacion: false },
  };
}

function cargar() {
  try {
    const crudo = globalThis.localStorage?.getItem(CLAVE);
    if (crudo) {
      const e = JSON.parse(crudo);
      if (e?.version === VERSION) return e;
    }
  } catch { /* storage bloqueado o corrupto: se arranca de cero */ }
  return estadoInicial();
}

function persistir() {
  try { globalThis.localStorage?.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sin storage: sigue andando en memoria */ }
}

// ------------------------------------------------------------------ núcleo: mutar / suscribir / eventos

let estado = congelar(cargar());
const suscriptores = new Set();
const oyentes = new Map();
let efectos = [];
let ultimoEmitido = null;

class Rechazo extends Error {
  constructor(resultado) { super(resultado.motivo); this.resultado = resultado; }
}
/** Corta la acción sin cambiar nada y devuelve `{ok:false, motivo, ...extra}`. */
const rechazar = (motivo, extra = {}) => { throw new Rechazo({ ok: false, motivo, ...extra }); };

/** Corre `fn` sobre una copia; si no tira, la congela, la persiste, sincroniza al cliente y avisa a los suscriptores. */
function mutar(fn) {
  const anterior = estado;
  const borrador = clon(estado);
  borrador.ui.ultimoAgregadoId = null; // el resaltado de "recién agregado" dura un solo evento
  efectos = [];
  let res;
  try {
    res = fn(borrador);
  } catch (e) {
    efectos = [];
    if (e instanceof Rechazo) return e.resultado;
    throw e;
  }
  estado = congelar(borrador);
  persistir();
  const pendientes = efectos; efectos = [];
  sincronizarCliente();
  for (const fnSub of [...suscriptores]) fnSub(estado, anterior);
  for (const ef of pendientes) ef();
  return res ?? { ok: true };
}

const efecto = (fn) => efectos.push(fn);

function emitirEvento(tipo, datos) {
  for (const fn of oyentes.get(tipo) ?? []) fn(datos);
}

const aviso = (texto, nivel = "info") => efecto(() => emitirEvento("aviso", { texto, nivel }));

/** Manda a la pantalla del cliente lo que corresponde al estado, solo si cambió (§3). */
function sincronizarCliente() {
  const ev = C.eventoCliente(estado);
  if (!ev) return; // caja bloqueada: no se manda nada (R-02)
  if (ev.tipo === "espera" && ultimoEmitido?.tipo === "gracias") return; // C-04 vuelve solo a C-01 a los 5 s (lo maneja la pantalla del cliente)
  const clave = JSON.stringify(ev);
  if (ultimoEmitido && JSON.stringify(ultimoEmitido) === clave) return;
  ultimoEmitido = ev;
  canal.emitir(ev);
}

canal.iniciarCaja(() => ultimoEmitido ?? C.eventoCliente(estado) ?? { tipo: "espera", promos: C.promosEspera(estado) });

// ------------------------------------------------------------------ helpers de acciones (trabajan sobre el borrador `d`)

const ahoraISO = C.ahoraISO;

function auditar(d, accion, { personaId, autorizadoPor, motivo, datos } = {}) {
  d.auditoria.push({
    id: C.nuevoId("aud"), en: ahoraISO(), accion,
    personaId: personaId ?? d.operadorId ?? "sistema",
    ...(autorizadoPor ? { autorizadoPor } : {}),
    ...(motivo ? { motivo } : {}),
    datos: datos ?? {},
  });
}

const requerirOperador = (d) => d.operadorId ?? rechazar("sin_operador");
const requerirPedido = (d) => {
  const p = C.pedidoActual(d);
  if (!p) rechazar("sin_pedido");
  return p;
};
const requerirPedidoAbierto = (d) => {
  const p = requerirPedido(d);
  if (p.estado !== "abierto") rechazar("pedido_no_abierto", { estado: p.estado });
  return p;
};
const requerirItem = (p, itemId) => p.items.find((i) => i.id === itemId) ?? rechazar("item_inexistente");
const requerirCajaAbierta = (d) => d.sesionCaja ?? rechazar("caja_cerrada");
/** R-01: la autorización tiene que ser de una persona activa con rol encargado. */
const requerirEncargado = (d, personaId) => {
  const p = personaId ? C.persona(d, personaId) : null;
  if (!p || !p.activa || p.rol !== "encargado") rechazar("requiere_encargado");
  return p;
};
const quitar = (arr, pred) => { const i = arr.findIndex(pred); if (i >= 0) arr.splice(i, 1); return i; };

function crearPedido(d, personaId) {
  const hoy = C.claveDia();
  if (d.contadorPedidos.fecha !== hoy) d.contadorPedidos = { fecha: hoy, ultimo: 0 };
  d.contadorPedidos.ultimo += 1;
  const p = {
    id: C.nuevoId("ped"), numero: d.contadorPedidos.ultimo, tipo: "mostrador", estado: "abierto",
    items: [], pagos: [], facturacion: { facturar: false, estado: "no_facturada" },
    tomadoPor: personaId, traspasos: [], creadoEn: ahoraISO(),
  };
  d.pedidos.push(p);
  d.pedidoActualId = p.id;
  d.cobro = null;
  d.ui.itemEnArmadoId = null;
  return p;
}

/** Si hay un ítem armándose, intenta cerrarlo (F-04: "o tocar otro producto → el ítem se cierra"). */
function cerrarArmandoPrevio(d, p) {
  const previo = p.items.find((i) => !i.cerrado);
  if (!previo) return;
  const r = C.puedeCerrarItem(d, previo);
  if (!r.ok) { d.ui.itemEnArmadoId = null; return; } // R-21: un ítem incompleto nunca bloquea; queda marcado en el ticket
  previo.cerrado = true;
  d.ui.itemEnArmadoId = null;
}

/** F-05: revisa el stock de lo que se va a agregar. Devuelve los insumos con sistema en 0 que hay que verificar. */
function revisarStock(d, refs, verificado) {
  const ceros = new Set();
  for (const ref of refs) {
    const disp = C.disponibilidad(d, ref);
    if (disp.estado === "sin_stock") rechazar("sin_stock", { insumoIds: disp.insumoIds });
    if (disp.estado === "cero") for (const id of disp.insumoIds) if (C.estadoInsumo(C.insumo(d, id)) === "cero") ceros.add(id);
  }
  if (ceros.size && !verificado) rechazar("requiere_verificacion", { insumoIds: [...ceros] });
  return [...ceros];
}

/** "Hay, agregar": queda la marca *Verificado por …* en el ítem y una diferencia de stock (F-05). */
function registrarVerificaciones(d, it, insumoIds) {
  for (const id of insumoIds) {
    if (it.verificaciones.some((v) => v.insumoId === id)) continue;
    it.verificaciones.push({ insumoId: id, personaId: d.operadorId, en: ahoraISO() });
    d.novedadesStock.push({
      id: C.nuevoId("nov"), insumoId: id, tipo: "venta_con_cero", cantidadSistema: C.insumo(d, id).cantidad,
      personaId: d.operadorId, en: ahoraISO(),
    });
    auditar(d, "stock.venta_con_cero", { datos: { insumoId: id, itemId: it.id } });
  }
}

function nuevoItem(d, productoId, cerrado) {
  const it = { id: C.nuevoId("it"), productoId, cantidad: 1, modificadores: [], cerrado, verificaciones: [], precioUnitario: 0 };
  C.recalcularItem(d, it);
  return it;
}

/** Avisa una sola vez cuando un insumo cruza el mínimo (F-21) y rearma la alerta si se repone. */
function revisarMinimo(d, ins, cantidadAntes) {
  if (ins.minimo == null) return;
  if (ins.cantidad > ins.minimo) { delete d.alertasStock[ins.id]; return; }
  if (cantidadAntes > ins.minimo && !d.alertasStock[ins.id]) {
    d.alertasStock[ins.id] = true;
    aviso(ins.cantidad <= 0 ? `${ins.nombre}: se agotó según el sistema` : `${ins.nombre}: bajo el mínimo`, "warn");
  }
}

/** Autoriza la factura (simulado): número de comprobante y CAE. */
function autorizarFactura(d, p) {
  const tipo = p.facturacion.tipo ?? "B";
  d.numeracionFiscal[tipo] += 1;
  const n = d.numeracionFiscal[tipo];
  p.facturacion.estado = "autorizada";
  p.facturacion.numeroComprobante = `${D.local.puntoVenta}-${String(n).padStart(8, "0")}`;
  p.facturacion.cae = String(70000000000000 + n * 7919 + Math.floor(Math.random() * 1000)).slice(0, 14);
}

function procesarColaFacturas(d) {
  if (d.sim.arcaCaido || d.sim.sinInternet) return 0;
  let n = 0;
  for (const p of d.pedidos) {
    if (p.facturacion.estado !== "pendiente") continue;
    autorizarFactura(d, p);
    d.impresiones.push({ id: C.nuevoId("imp"), pedidoId: p.id, tipo: "factura", estado: d.sim.sinPapel ? "pendiente" : "impresa", motivo: d.sim.sinPapel ? "sin_papel" : undefined, en: ahoraISO() });
    auditar(d, "factura.autorizada_en_cola", { personaId: "sistema", datos: { pedidoId: p.id, numero: p.facturacion.numeroComprobante } });
    n += 1;
  }
  return n;
}

function crearImpresiones(d, p) {
  const ok = !d.sim.sinPapel;
  const base = { pedidoId: p.id, estado: ok ? "impresa" : "pendiente", ...(ok ? {} : { motivo: "sin_papel" }), en: ahoraISO() };
  d.impresiones.push({ id: C.nuevoId("imp"), tipo: "comanda", ...base });
  if (p.sinCargo) return; // total $ 0: solo comanda
  const tipo = p.facturacion.estado === "autorizada" ? "factura" : p.facturacion.estado === "pendiente" ? "factura_pendiente" : "no_valido";
  d.impresiones.push({ id: C.nuevoId("imp"), tipo, ...base });
}

/** Cierra la venta cuando los pagos cubren el total (F-09). */
function finalizarVenta(d, p) {
  const cobro = d.cobro ?? {};
  p.estado = "cobrado";
  p.cobradoEn = ahoraISO();
  // facturación (simulada, D-08)
  const facturar = !p.sinCargo && !!cobro.facturar;
  p.facturacion = { facturar, estado: "no_facturada" };
  if (facturar) {
    p.facturacion.tipo = cobro.tipoFactura === "A" ? "A" : "B";
    if (p.facturacion.tipo === "A") { p.facturacion.cuit = cobro.cuit; p.facturacion.razonSocial = cobro.razonSocial; }
    if (d.sim.arcaCaido || d.sim.sinInternet) p.facturacion.estado = "pendiente"; // R-14: la fila no se frena
    else autorizarFactura(d, p);
  }
  // stock según receta
  for (const it of p.items) {
    for (const { insumoId, cantidad } of C.consumoItem(d, it)) {
      const ins = C.insumo(d, insumoId);
      const antes = ins.cantidad;
      ins.cantidad = Math.max(0, Math.round((ins.cantidad - cantidad) * 1000) / 1000);
      revisarMinimo(d, ins, antes);
    }
  }
  // estadística para elegir el medio inicial (v1 P7)
  for (const medio of new Set(p.pagos.filter((x) => x.estado === "aprobado").map((x) => x.medio))) d.usoMedios[medio] = (d.usoMedios[medio] ?? 0) + 1;
  crearImpresiones(d, p);
  d.ui.ultimaVentaId = p.id;
  d.ui.pantalla = "confirmacion";
  d.ui.itemEnArmadoId = null;
  auditar(d, "venta.cobrada", { personaId: p.tomadoPor, datos: { pedidoId: p.id, numero: p.numero, total: C.totalPedido(p), medios: p.pagos.filter((x) => x.estado === "aprobado").map((x) => x.medio) } });
}

function reglaInicialCobro(d, medio) {
  return { medio, terminal: d.ultimaTerminal, facturar: C.reglaFacturacion(d, medio), tipoFactura: "B", cuit: null, razonSocial: null, recibido: null };
}

/** Cuando el pedido en curso es el vacío y se lo reemplaza por otro, se descarta para no dejar números huecos. */
function descartarVacio(d, id) {
  const p = C.pedido(d, id);
  if (p && p.items.length === 0 && p.estado === "abierto") quitar(d.pedidos, (x) => x.id === id);
}

const nuevaNovedad = (d, ins, extra) => {
  const n = { id: C.nuevoId("nov"), insumoId: ins.id, cantidadSistema: ins.cantidad, personaId: d.operadorId, en: ahoraISO(), ...extra };
  d.novedadesStock.push(n);
  return n;
};

// ------------------------------------------------------------------ acciones

const acciones = {
  // ---------------------------------------------------------------- sesión: PIN, bloqueo, traspaso (F-02, F-03)
  sesion: {
    /**
     * Valida un PIN (R-06): 5 intentos fallidos → bloqueo de 60 s. `{rol:"encargado"}` para S-11.
     * @returns {{ok:true, persona:object} | {ok:false, motivo:"incorrecto"|"bloqueado"|"no_es_encargado", intentosRestantes?:number, hasta?:number}}
     */
    verificarPin(pin, { rol } = {}) {
      const ahora = Date.now();
      if (estado.pin.bloqueadoHasta && ahora < estado.pin.bloqueadoHasta) return { ok: false, motivo: "bloqueado", hasta: estado.pin.bloqueadoHasta };
      return mutar((d) => {
        if (d.pin.bloqueadoHasta && ahora >= d.pin.bloqueadoHasta) d.pin = { intentos: 0, bloqueadoHasta: null };
        const hash = C.hashPin(pin);
        const p = d.personas.find((x) => x.activa && x.pinHash === hash);
        if (p && (!rol || p.rol === rol)) { d.pin.intentos = 0; return { ok: true, persona: p }; }
        d.pin.intentos += 1;
        auditar(d, "pin.fallido", { personaId: "sistema", datos: { intentos: d.pin.intentos, rolPedido: rol ?? null } });
        if (d.pin.intentos >= 5) {
          d.pin = { intentos: 0, bloqueadoHasta: ahora + 60000 };
          return { ok: false, motivo: "bloqueado", hasta: d.pin.bloqueadoHasta, intentosRestantes: 0 };
        }
        return { ok: false, motivo: p ? "no_es_encargado" : "incorrecto", intentosRestantes: 5 - d.pin.intentos };
      });
    },

    /**
     * PIN válido → a vender (R-05: con la caja cerrada no se puede). Si hay pedido interrumpido de otra persona o
     * pedidos en espera (R-07), no entra directo: deja `ui.decision` y devuelve `{decision:true}`.
     * @returns {{ok:true, retoma?:boolean, decision?:boolean}}
     */
    entrar(personaId) {
      return mutar((d) => {
        requerirCajaAbierta(d);
        if (!C.persona(d, personaId)) rechazar("persona_inexistente");
        d.operadorId = personaId;
        d.ui.panel = null;
        d.ui.decision = null;
        const enEsperaIds = C.pedidosEnEspera(d).map((p) => p.id);
        const actual = C.pedidoActual(d);
        const interrumpido = actual && actual.items.length > 0 && (actual.estado === "abierto" || actual.estado === "cobrando");
        auditar(d, "sesion.ingreso", { personaId });
        if (interrumpido) {
          if (actual.tomadoPor === personaId) { // misma persona: sigue donde estaba
            d.ui.pantalla = actual.estado === "cobrando" ? (C.pagoPendiente(actual) ? "esperando" : "cobro") : "venta";
            return { ok: true, retoma: true };
          }
          d.ui.decision = { interrumpidoId: actual.id, enEsperaIds };
          return { ok: true, decision: true };
        }
        if (actual && actual.estado === "abierto") actual.tomadoPor = personaId; // vacío: se reutiliza
        else crearPedido(d, personaId);
        if (enEsperaIds.length) { d.ui.decision = { interrumpidoId: null, enEsperaIds }; return { ok: true, decision: true }; }
        d.ui.pantalla = "venta";
        return { ok: true };
      });
    },

    /** *Tomar pedido* (interrumpido o en espera): queda el traspaso registrado (F-03, F-14). */
    tomarPedido(pedidoId) {
      return mutar((d) => {
        const op = requerirOperador(d);
        const p = C.pedido(d, pedidoId) ?? rechazar("pedido_inexistente");
        if (p.estado !== "abierto" && p.estado !== "en_espera" && p.estado !== "cobrando") rechazar("pedido_no_disponible");
        const actual = C.pedidoActual(d);
        if (actual && actual.id !== p.id) {
          if (actual.items.length) actual.estado = "en_espera";
          else descartarVacio(d, actual.id);
        }
        if (p.tomadoPor !== op) {
          p.traspasos.push({ de: p.tomadoPor, a: op, en: ahoraISO() });
          auditar(d, "pedido.traspaso", { personaId: op, datos: { pedidoId: p.id, numero: p.numero, de: p.tomadoPor } });
          p.tomadoPor = op;
        }
        if (p.estado === "en_espera") p.estado = "abierto";
        d.pedidoActualId = p.id;
        d.ui.decision = null;
        d.ui.pantalla = p.estado === "cobrando" ? (C.pagoPendiente(p) ? "esperando" : "cobro") : "venta";
        return { ok: true, pedidoId: p.id };
      });
    },

    /** *Cancelar* en la decisión Tomar/Empezar nuevo: limpia `ui.decision` y vuelve a S-01 sin cambios (F-03). */
    cancelarDecision() {
      return mutar((d) => { d.ui.decision = null; d.ui.pantalla = "pin"; return { ok: true }; });
    },

    /** *Empezar uno nuevo*: el pedido interrumpido pasa a *En espera* (F-03). */
    empezarNuevo() {
      return mutar((d) => {
        const op = requerirOperador(d);
        const interrumpidoId = d.ui.decision?.interrumpidoId;
        if (interrumpidoId) {
          const viejo = C.pedido(d, interrumpidoId);
          if (viejo) { viejo.estado = "en_espera"; auditar(d, "pedido.espera", { personaId: op, datos: { pedidoId: viejo.id, numero: viejo.numero, motivo: "interrumpido" } }); }
          crearPedido(d, op);
        }
        d.ui.decision = null;
        d.ui.pantalla = "venta";
        return { ok: true };
      });
    },

    /** Botón *Bloquear* o inactividad. No avisa a la pantalla del cliente (R-02). */
    bloquear({ motivo = "manual" } = {}) {
      return mutar((d) => {
        if (d.ui.pantalla === "pin") return { ok: true };
        auditar(d, "sesion.bloqueo", { datos: { motivo } });
        d.operadorId = null;
        d.ui.pantalla = "pin";
        d.ui.panel = null;
        d.ui.decision = null;
        return { ok: true };
      });
    },
  },

  // ---------------------------------------------------------------- navegación
  ui: {
    irA(pantalla) { return mutar((d) => { d.ui.pantalla = pantalla; return { ok: true }; }); },
    abrirPanel(panel) { return mutar((d) => { d.ui.panel = panel; return { ok: true }; }); },
    cerrarPanel() { return mutar((d) => { d.ui.panel = null; return { ok: true }; }); },
    alternarSimulacion(visible) { return mutar((d) => { d.ui.simulacion = visible ?? !d.ui.simulacion; return { ok: true }; }); },
  },

  // ---------------------------------------------------------------- pedido y armado (F-04, F-05, F-06, F-14, F-17)
  pedido: {
    /** Pedido nuevo vacío a nombre del operador. */
    nuevo() { return mutar((d) => ({ ok: true, pedidoId: crearPedido(d, requerirOperador(d)).id })); },

    /**
     * Toca un producto. Simple (R-10): entra directo; tocar de nuevo suma cantidad. Con modificadores: abre el ítem
     * como "armando…" (`ui.itemEnArmadoId`). Si el insumo marca 0, devuelve `requiere_verificacion` hasta que se
     * llame con `{verificado:true}` (*Hay, agregar*, F-05).
     * @returns {{ok:true, itemId:string, armando:boolean} | {ok:false, motivo:"sin_stock"|"requiere_verificacion"|"item_incompleto"|"producto_inactivo", insumoIds?:string[], texto?:string}}
     */
    agregarProducto(productoId, { verificado = false } = {}) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const prod = C.producto(d, productoId);
        if (!prod || !prod.activo) rechazar("producto_inactivo");
        const ceros = revisarStock(d, [{ productoId }], verificado);
        cerrarArmandoPrevio(d, p);
        if (prod.gruposModificadores.length === 0) {
          const existente = p.items.find((i) => i.productoId === productoId && i.cerrado && !i.nota);
          if (existente) {
            existente.cantidad += 1;
            registrarVerificaciones(d, existente, ceros);
            d.ui.ultimoAgregadoId = existente.id;
            return { ok: true, itemId: existente.id, armando: false };
          }
          const it = nuevoItem(d, productoId, true);
          registrarVerificaciones(d, it, ceros);
          p.items.push(it);
          d.ui.ultimoAgregadoId = it.id;
          return { ok: true, itemId: it.id, armando: false };
        }
        const it = nuevoItem(d, productoId, false);
        registrarVerificaciones(d, it, ceros);
        p.items.push(it);
        d.ui.itemEnArmadoId = it.id;
        d.ui.ultimoAgregadoId = it.id;
        return { ok: true, itemId: it.id, armando: true };
      });
    },

    /**
     * Agrega un ítem ya armado y cerrado (combos *Lo más pedido* y *Repetir último*, R-11).
     * @param {{grupoId:string, opcionId:string, cantidad?:number}[]} modificadores
     */
    agregarArmado(productoId, modificadores, { nota, verificado = false } = {}) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const prod = C.producto(d, productoId);
        if (!prod || !prod.activo) rechazar("producto_inactivo");
        const refs = [{ productoId }, ...modificadores.map((m) => ({ productoId, grupoId: m.grupoId, opcionId: m.opcionId }))];
        const ceros = revisarStock(d, refs, verificado);
        cerrarArmandoPrevio(d, p);
        const it = nuevoItem(d, productoId, true);
        for (const m of modificadores) {
          const g = C.grupo(d, m.grupoId);
          const op = g?.opciones.find((o) => o.id === m.opcionId);
          if (!g || !op || !op.activa) rechazar("opcion_inactiva", { grupoId: m.grupoId, opcionId: m.opcionId });
          if (!it.modificadores.some((x) => x.grupoId === m.grupoId && x.opcionId === m.opcionId)) {
            it.modificadores.push({ grupoId: m.grupoId, opcionId: m.opcionId, cantidad: m.cantidad ?? 1, unidadesExtra: 0 });
          }
        }
        if (nota) it.nota = String(nota).slice(0, 80);
        C.recalcularItem(d, it);
        const r = C.puedeCerrarItem(d, it);
        if (!r.ok) rechazar("item_incompleto", { texto: r.motivo, grupoId: r.grupoId });
        registrarVerificaciones(d, it, ceros);
        p.items.push(it);
        d.ui.ultimoAgregadoId = it.id;
        return { ok: true, itemId: it.id };
      });
    },

    /** *Repetir último* (R-11): copia los ítems de la última venta cobrada del operador. */
    repetirUltimo({ verificado = false } = {}) {
      return mutar((d) => {
        const op = requerirOperador(d);
        const p = requerirPedidoAbierto(d);
        const ultimo = [...d.pedidos].reverse().find((x) => x.estado === "cobrado" && x.tomadoPor === op && x.items.length);
        if (!ultimo) rechazar("sin_ultimo");
        cerrarArmandoPrevio(d, p);
        const todos = ultimo.items.flatMap((it) => [{ productoId: it.productoId }, ...it.modificadores.map((m) => ({ productoId: it.productoId, grupoId: m.grupoId, opcionId: m.opcionId }))]);
        const ceros = revisarStock(d, todos, verificado);
        for (const orig of ultimo.items) {
          const it = nuevoItem(d, orig.productoId, true);
          it.cantidad = orig.cantidad;
          it.modificadores = clon(orig.modificadores);
          if (orig.nota) it.nota = orig.nota;
          C.recalcularItem(d, it);
          registrarVerificaciones(d, it, ceros.filter((id) => C.consumoItem(d, it).some((c) => c.insumoId === id)));
          p.items.push(it);
          d.ui.ultimoAgregadoId = it.id;
        }
        return { ok: true, items: ultimo.items.length };
      });
    },

    /**
     * Elige una opción de un grupo del ítem que se está armando (F-04). Grupo de elección única → reemplaza (o
     * des-elige si es opcional y ya estaba). Grupo múltiple → suma una unidad (si permite repetir) o alterna.
     * Los incluidos y extras se recalculan por orden de elección (R-08).
     * @returns {{ok:true} | {ok:false, motivo:"grupo_no_visible"|"opcion_inactiva"|"sin_stock"|"requiere_verificacion"|"maximo"|"item_cerrado", insumoIds?:string[]}}
     */
    elegirOpcion(itemId, grupoId, opcionId, { verificado = false } = {}) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const it = requerirItem(p, itemId);
        if (it.cerrado) rechazar("item_cerrado");
        const g = C.gruposVisibles(d, it).find((x) => x.id === grupoId) ?? rechazar("grupo_no_visible");
        const op = g.opciones.find((o) => o.id === opcionId);
        if (!op || !op.activa) rechazar("opcion_inactiva");
        const yaElegida = it.modificadores.some((m) => m.grupoId === grupoId && m.opcionId === opcionId);
        const quitarElegida = yaElegida && (g.max === 1 ? g.min === 0 : !g.permiteRepetir);
        if (quitarElegida) {
          it.modificadores = it.modificadores.filter((m) => !(m.grupoId === grupoId && m.opcionId === opcionId));
          C.recalcularItem(d, it);
          return { ok: true, quitada: true };
        }
        if (yaElegida && g.max === 1) return { ok: true };
        const ceros = revisarStock(d, [{ productoId: it.productoId, grupoId, opcionId }], verificado);
        if (g.max === 1) {
          it.modificadores = it.modificadores.filter((m) => m.grupoId !== grupoId);
          it.modificadores.push({ grupoId, opcionId, cantidad: 1, unidadesExtra: 0 });
        } else {
          if (g.max !== null && C.unidadesEnGrupo(it, grupoId) >= g.max) rechazar("maximo");
          const ultima = [...it.modificadores].reverse().find((m) => m.grupoId === grupoId);
          if (ultima && ultima.opcionId === opcionId) ultima.cantidad += 1;
          else it.modificadores.push({ grupoId, opcionId, cantidad: 1, unidadesExtra: 0 });
        }
        registrarVerificaciones(d, it, ceros);
        C.recalcularItem(d, it);
        return { ok: true };
      });
    },

    /** El **−** de un topping elegido: saca una unidad (la última elegida). Si era incluido, el primer extra pasa a incluido (R-08). */
    quitarUnidad(itemId, grupoId, opcionId) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const it = requerirItem(p, itemId);
        const idx = it.modificadores.map((m) => m.grupoId === grupoId && m.opcionId === opcionId).lastIndexOf(true);
        if (idx < 0) rechazar("no_elegida");
        const m = it.modificadores[idx];
        m.cantidad -= 1;
        if (m.cantidad <= 0) it.modificadores.splice(idx, 1);
        C.recalcularItem(d, it);
        return { ok: true };
      });
    },

    /** Cambiar de tamaño con el ítem abierto: conserva base y toppings y recalcula incluidos/extras (F-04). */
    cambiarProducto(itemId, nuevoProductoId, { verificado = false } = {}) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const it = requerirItem(p, itemId);
        const prod = C.producto(d, nuevoProductoId);
        if (!prod || !prod.activo) rechazar("producto_inactivo");
        const ceros = revisarStock(d, [{ productoId: nuevoProductoId }], verificado);
        it.productoId = nuevoProductoId;
        registrarVerificaciones(d, it, ceros);
        C.recalcularItem(d, it);
        return { ok: true };
      });
    },

    setNota(itemId, nota) {
      return mutar((d) => {
        const it = requerirItem(requerirPedidoAbierto(d), itemId);
        const t = String(nota ?? "").trim().slice(0, 80);
        if (t) it.nota = t; else delete it.nota;
        return { ok: true };
      });
    },

    /** *Listo*: cierra el ítem si está completo. Si no, `{ok:false, motivo:"item_incompleto", texto:"Elegí sabor de sorbet"}`. */
    cerrarItem(itemId) {
      return mutar((d) => {
        const it = requerirItem(requerirPedidoAbierto(d), itemId);
        const r = C.puedeCerrarItem(d, it);
        if (!r.ok) rechazar("item_incompleto", { texto: r.motivo, grupoId: r.grupoId });
        it.cerrado = true;
        if (d.ui.itemEnArmadoId === itemId) d.ui.itemEnArmadoId = null;
        return { ok: true };
      });
    },

    /** Tocar un ítem cerrado del ticket reabre el armado (F-04). */
    reabrirItem(itemId) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const it = requerirItem(p, itemId);
        if (it.id !== d.ui.itemEnArmadoId) cerrarArmandoPrevio(d, p);
        if (C.producto(d, it.productoId)?.gruposModificadores.length === 0) rechazar("producto_simple");
        it.cerrado = false;
        d.ui.itemEnArmadoId = it.id;
        return { ok: true };
      });
    },

    /** − / + del ticket. Con 0 se borra (con *Deshacer*). */
    setCantidad(itemId, cantidad) {
      if (cantidad <= 0) return acciones.pedido.quitarItem(itemId);
      return mutar((d) => { requerirItem(requerirPedidoAbierto(d), itemId).cantidad = Math.round(cantidad); return { ok: true }; });
    },

    /** Tacho / deslizar para borrar. Queda guardado para `deshacer()` (4 s en la interfaz). */
    quitarItem(itemId) {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        const indice = p.items.findIndex((i) => i.id === itemId);
        if (indice < 0) rechazar("item_inexistente");
        const [it] = p.items.splice(indice, 1);
        d.deshacer = { tipo: "item", pedidoId: p.id, items: [{ item: it, indice }], en: Date.now() };
        if (d.ui.itemEnArmadoId === itemId) d.ui.itemEnArmadoId = null;
        return { ok: true };
      });
    },

    /** *Vaciar*: borra todo el ticket (con *Deshacer*). */
    vaciar() {
      return mutar((d) => {
        const p = requerirPedidoAbierto(d);
        if (!p.items.length) return { ok: true };
        d.deshacer = { tipo: "vaciar", pedidoId: p.id, items: p.items.map((item, indice) => ({ item, indice })), descuento: p.descuento ?? null, en: Date.now() };
        p.items = [];
        delete p.descuento;
        d.ui.itemEnArmadoId = null;
        return { ok: true };
      });
    },

    /** *Deshacer* el último borrado o vaciado. */
    deshacer() {
      return mutar((d) => {
        const u = d.deshacer ?? rechazar("nada_que_deshacer");
        const p = C.pedido(d, u.pedidoId);
        if (!p || p.estado !== "abierto") { d.deshacer = null; rechazar("nada_que_deshacer"); }
        for (const { item, indice } of u.items) p.items.splice(Math.min(indice, p.items.length), 0, item);
        if (u.descuento) p.descuento = u.descuento;
        d.deshacer = null;
        return { ok: true };
      });
    },

    /** *Poner en espera* (F-14): el pedido queda con su número y la venta arranca vacía para el siguiente. */
    ponerEnEspera() {
      return mutar((d) => {
        const op = requerirOperador(d);
        const p = requerirPedidoAbierto(d);
        if (!p.items.length) rechazar("pedido_vacio");
        cerrarArmandoPrevio(d, p);
        p.estado = "en_espera";
        auditar(d, "pedido.espera", { personaId: op, datos: { pedidoId: p.id, numero: p.numero } });
        crearPedido(d, op);
        return { ok: true, pedidoId: p.id };
      });
    },

    /** Retoma un pedido en espera (S-09). Si es de otra persona queda registrado el traspaso. */
    retomar(pedidoId) {
      return mutar((d) => {
        const op = requerirOperador(d);
        const p = C.pedido(d, pedidoId);
        if (!p || p.estado !== "en_espera") rechazar("pedido_no_disponible");
        const actual = C.pedidoActual(d);
        if (actual) {
          if (actual.items.length) { actual.estado = "en_espera"; auditar(d, "pedido.espera", { personaId: op, datos: { pedidoId: actual.id, numero: actual.numero } }); }
          else descartarVacio(d, actual.id);
        }
        if (p.tomadoPor !== op) {
          p.traspasos.push({ de: p.tomadoPor, a: op, en: ahoraISO() });
          auditar(d, "pedido.traspaso", { personaId: op, datos: { pedidoId: p.id, numero: p.numero, de: p.tomadoPor } });
          p.tomadoPor = op;
        }
        p.estado = "abierto";
        d.pedidoActualId = p.id;
        d.ui.pantalla = "venta";
        d.ui.panel = null;
        return { ok: true };
      });
    },

    /** Descartar un pedido en espera (obligatorio resolverlos al cerrar la caja, F-14). */
    descartarEnEspera(pedidoId, { motivo, personaId } = {}) {
      return mutar((d) => {
        const op = personaId ?? requerirOperador(d); // F-13: desde el cierre puede ser quien cierra
        const p = C.pedido(d, pedidoId);
        if (!p || p.estado !== "en_espera") rechazar("pedido_no_disponible");
        if (!motivo) rechazar("falta_motivo");
        p.estado = "anulado";
        auditar(d, "pedido.descartado", { personaId: op, motivo, datos: { pedidoId: p.id, numero: p.numero } });
        return { ok: true };
      });
    },

    /** Descuento o consumo del personal (F-17). Siempre con motivo y PIN de encargado. `valor` = % (porcentaje / consumo_personal) o $ (monto). */
    setDescuento({ tipo, valor, motivo, autorizadoPor }) {
      return mutar((d) => {
        const op = requerirOperador(d);
        const p = requerirPedidoAbierto(d);
        if (!p.items.length) rechazar("pedido_vacio");
        if (!motivo) rechazar("falta_motivo");
        if (!(valor > 0)) rechazar("valor_invalido");
        requerirEncargado(d, autorizadoPor);
        p.descuento = { tipo, valor, motivo, pedidoPor: op, autorizadoPor };
        auditar(d, tipo === "consumo_personal" ? "venta.consumo_personal" : "venta.descuento", { personaId: op, autorizadoPor, motivo, datos: { pedidoId: p.id, tipo, valor } });
        return { ok: true };
      });
    },

    quitarDescuento() {
      return mutar((d) => { const p = requerirPedidoAbierto(d); delete p.descuento; return { ok: true }; });
    },
  },

  // ---------------------------------------------------------------- cobro y pagos (F-07, F-08, F-09)
  pago: {
    /** *Cobrar* en el ticket → S-03. Viene elegido el medio más usado y *Facturar* según la regla de ese medio. */
    iniciarCobro() {
      return mutar((d) => {
        requerirOperador(d);
        const p = requerirPedidoAbierto(d);
        if (!p.items.length) rechazar("pedido_vacio");
        cerrarArmandoPrevio(d, p);
        const sinStock = p.items.filter((i) => C.itemSinStock(d, i)).map((i) => i.id);
        if (sinStock.length) rechazar("item_sin_stock", { itemIds: sinStock });
        let medio = C.medioMasUsado(d);
        if (C.medioDeshabilitado(d, medio)) medio = "efectivo";
        p.estado = "cobrando";
        d.cobro = reglaInicialCobro(d, medio);
        d.ui.pantalla = "cobro";
        return { ok: true };
      });
    },

    /** *← Volver al pedido*. No se puede con pagos ya aprobados (hay que terminar de cobrar). */
    volverAlPedido() {
      return mutar((d) => {
        const p = requerirPedido(d);
        if (p.estado !== "cobrando") rechazar("no_esta_cobrando");
        if (p.pagos.some((x) => x.estado === "aprobado")) rechazar("hay_pagos_aprobados");
        for (const x of p.pagos) if (x.estado === "pendiente") x.estado = "cancelado";
        p.estado = "abierto";
        d.cobro = null;
        d.ui.pantalla = "venta";
        return { ok: true };
      });
    },

    elegirMedio(medio) {
      return mutar((d) => {
        const p = requerirPedido(d);
        if (p.estado !== "cobrando") rechazar("no_esta_cobrando");
        if (C.medioDeshabilitado(d, medio)) rechazar("sin_conexion");
        d.cobro = { ...reglaInicialCobro(d, medio), terminal: d.cobro?.terminal ?? d.ultimaTerminal };
        return { ok: true };
      });
    },

    elegirTerminal(terminal) {
      return mutar((d) => { if (!d.cobro) rechazar("no_esta_cobrando"); d.cobro.terminal = terminal; return { ok: true }; });
    },

    setFacturar(facturar) {
      return mutar((d) => {
        if (!d.cobro) rechazar("no_esta_cobrando");
        d.cobro.facturar = !!facturar;
        if (!facturar) { d.cobro.tipoFactura = "B"; d.cobro.cuit = null; d.cobro.razonSocial = null; }
        return { ok: true };
      });
    },

    /** Interruptor *Factura A*. Al activarlo hay que cargar el CUIT con `setCuit`. */
    setFacturaA(activa) {
      return mutar((d) => {
        if (!d.cobro) rechazar("no_esta_cobrando");
        d.cobro.facturar = d.cobro.facturar || !!activa;
        d.cobro.tipoFactura = activa ? "A" : "B";
        if (!activa) { d.cobro.cuit = null; d.cobro.razonSocial = null; }
        return { ok: true };
      });
    },

    /** Confirma el CUIT y la razón social mostrada (valida el dígito verificador). */
    setCuit(cuit, razonSocial) {
      return mutar((d) => {
        if (!d.cobro) rechazar("no_esta_cobrando");
        if (!C.validarCuit(cuit)) rechazar("cuit_invalido");
        d.cobro.tipoFactura = "A";
        d.cobro.facturar = true;
        d.cobro.cuit = String(cuit).replace(/\D/g, "");
        d.cobro.razonSocial = razonSocial ?? null;
        return { ok: true };
      });
    },

    /** Efectivo: lo que dice que recibió (para mostrar vuelto o *Faltan $ X* en las dos pantallas). */
    setRecibido(monto) {
      return mutar((d) => { if (!d.cobro) rechazar("no_esta_cobrando"); d.cobro.recibido = monto > 0 ? Math.round(monto) : null; return { ok: true }; });
    },

    /**
     * Cobra en efectivo. `monto` = parte de la venta que cubre (por defecto lo que falta; menos si se divide el pago).
     * `recibido` = con cuánto pagó (por defecto justo). Si cubre todo, cierra la venta (F-09).
     */
    /** Total $ 0 (descuento 100% o consumo del personal sin cargo): cierra sin pagos ni factura; solo imprime la comanda. */
    registrarSinCargo({ autorizadoPor } = {}) {
      return mutar((d) => {
        const p = requerirPedido(d);
        if (p.estado !== "cobrando") rechazar("no_esta_cobrando");
        if (C.totalPedido(p) !== 0) rechazar("total_no_es_cero");
        requerirEncargado(d, autorizadoPor ?? p.descuento?.autorizadoPor);
        p.sinCargo = { leyenda: p.descuento?.tipo === "consumo_personal" ? "Consumo del personal" : "Descuento 100%", autorizadoPor: autorizadoPor ?? p.descuento?.autorizadoPor };
        finalizarVenta(d, p);
        return { ok: true };
      });
    },

    registrarEfectivo({ monto, recibido } = {}) {
      return mutar((d) => {
        const p = requerirPedido(d);
        if (p.estado !== "cobrando") rechazar("no_esta_cobrando");
        if (C.pagoPendiente(p)) rechazar("ya_hay_pendiente");
        const falta = C.faltante(p);
        const m = Math.min(Math.round(monto ?? falta), falta);
        if (!(m > 0)) rechazar("monto_invalido");
        const rec = Math.round(recibido ?? m);
        if (rec < m) rechazar("recibido_insuficiente", { falta: m - rec });
        p.pagos.push({ medio: "efectivo", monto: m, recibido: rec, vuelto: rec - m, estado: "aprobado" });
        if (d.cobro) d.cobro.recibido = null;
        if (C.faltante(p) === 0) finalizarVenta(d, p);
        return { ok: true, vuelto: rec - m, completo: p.estado === "cobrado" };
      });
    },

    /** QR / Débito / Crédito / Transferencia → S-04 (esperando). Sin internet no se puede (R-14). */
    iniciarElectronico({ medio, monto, terminal } = {}) {
      return mutar((d) => {
        const p = requerirPedido(d);
        if (p.estado !== "cobrando") rechazar("no_esta_cobrando");
        if (medio === "efectivo") rechazar("medio_invalido");
        if (C.medioDeshabilitado(d, medio)) rechazar("sin_conexion");
        if (C.pagoPendiente(p)) rechazar("ya_hay_pendiente");
        const falta = C.faltante(p);
        const m = Math.min(Math.round(monto ?? falta), falta);
        if (!(m > 0)) rechazar("monto_invalido");
        const pago = { medio, monto: m, estado: "pendiente", referenciaExterna: `${medio === "qr_mp" ? "MP" : medio === "transferencia" ? "TR" : "PT"}-${Math.floor(100000 + Math.random() * 900000)}` };
        if (medio === "debito" || medio === "credito") {
          pago.terminal = terminal ?? d.cobro?.terminal ?? d.ultimaTerminal;
          d.ultimaTerminal = pago.terminal;
          if (d.cobro) d.cobro.terminal = pago.terminal;
        }
        p.pagos.push(pago);
        d.ui.pantalla = "esperando";
        return { ok: true };
      });
    },

    /**
     * Confirmación del pago pendiente: la manda la integración (QR/Point, automática) o el cajero (*Recibida*, transferencia).
     * Con "Pago rechazado" activo en la simulación, QR/Point se rechazan y se vuelve a S-03 con el mismo medio (F-08).
     * @returns {{ok:true, completo:boolean} | {ok:false, motivo:"rechazado", texto:string}}
     */
    aprobarPendiente() {
      return mutar((d) => {
        const p = requerirPedido(d);
        const pend = C.pagoPendiente(p) ?? rechazar("sin_pendiente");
        if (d.sim.pagoRechazado && pend.medio !== "transferencia") {
          pend.estado = "rechazado";
          pend.motivoRechazo = pend.medio === "qr_mp" ? "No se recibió el pago" : "Tarjeta rechazada · fondos insuficientes";
          d.ui.pantalla = "cobro";
          if (d.cobro) d.cobro.medio = pend.medio;
          auditar(d, "pago.rechazado", { personaId: p.tomadoPor, datos: { pedidoId: p.id, medio: pend.medio, motivo: pend.motivoRechazo } });
          return { ok: false, motivo: "rechazado", texto: pend.motivoRechazo };
        }
        pend.estado = "aprobado";
        if (C.faltante(p) === 0) { finalizarVenta(d, p); return { ok: true, completo: true }; }
        d.ui.pantalla = "cobro";
        return { ok: true, completo: false };
      });
    },

    /** *Cancelar cobro* / *Cambiar medio de pago*: vuelve a S-03 sin perder el pedido. */
    cancelarPendiente() {
      return mutar((d) => {
        const p = requerirPedido(d);
        const pend = C.pagoPendiente(p) ?? rechazar("sin_pendiente");
        pend.estado = "cancelado";
        d.ui.pantalla = "cobro";
        return { ok: true };
      });
    },

    /** Después del aviso de confirmación (S-05): vuelve a S-01 (modo *PIN en cada venta*) o a una venta vacía (F-03, F-09). */
    cerrarConfirmacion() {
      return mutar((d) => {
        d.cobro = null;
        d.ui.panel = null;
        const op = d.operadorId;
        if (d.config.modoPin === "cada_venta" || !op) {
          d.operadorId = null;
          d.ui.pantalla = "pin";
        } else {
          crearPedido(d, op);
          d.ui.pantalla = "venta";
        }
        d.ui.ultimaVentaId = null;
        return { ok: true };
      });
    },
  },

  // ---------------------------------------------------------------- facturación (F-09, R-14), impresión y ventas ya cobradas (F-15, F-16)
  facturacion: {
    /** Padrón simulado para Factura A: valida el dígito verificador y devuelve la razón social a confirmar. */
    consultarCuit(cuit) {
      if (!C.validarCuit(cuit)) return { ok: false, motivo: "cuit_invalido" };
      const sinGuiones = String(cuit).replace(/\D/g, "");
      const formateado = `${sinGuiones.slice(0, 2)}-${sinGuiones.slice(2, 10)}-${sinGuiones[10]}`;
      return { ok: true, cuit: sinGuiones, razonSocial: D.padron[formateado] ?? "Razón social de prueba S.A." };
    },

    /** *Reintentar factura* de una venta pendiente. Si ARCA sigue caído, queda en cola. */
    reintentar(pedidoId) {
      return mutar((d) => {
        const p = C.pedido(d, pedidoId) ?? rechazar("pedido_inexistente");
        if (p.facturacion.estado !== "pendiente") rechazar("no_esta_pendiente");
        if (d.sim.arcaCaido || d.sim.sinInternet) rechazar("arca_no_responde");
        autorizarFactura(d, p);
        d.impresiones.push({ id: C.nuevoId("imp"), pedidoId: p.id, tipo: "factura", estado: d.sim.sinPapel ? "pendiente" : "impresa", ...(d.sim.sinPapel ? { motivo: "sin_papel" } : {}), en: ahoraISO() });
        auditar(d, "factura.reintento", { datos: { pedidoId: p.id, numero: p.facturacion.numeroComprobante } });
        return { ok: true, numeroComprobante: p.facturacion.numeroComprobante };
      });
    },

    /** Reintenta toda la cola (botón *Reintentar* de ARCA en la cabecera). */
    reintentarCola() {
      return mutar((d) => {
        if (d.sim.arcaCaido || d.sim.sinInternet) rechazar("arca_no_responde");
        return { ok: true, autorizadas: procesarColaFacturas(d) };
      });
    },
  },

  impresion: {
    /** Reimprime. Comanda y no fiscal: cualquiera. **Factura: encargado** (`autorizadoPor`, F-15). */
    reimprimir(impresionId, { autorizadoPor } = {}) {
      return mutar((d) => {
        const imp = d.impresiones.find((x) => x.id === impresionId) ?? rechazar("impresion_inexistente");
        if (imp.tipo === "factura" && imp.estado === "impresa") requerirEncargado(d, autorizadoPor);
        if (d.sim.sinPapel) rechazar("sin_papel");
        if (imp.estado === "pendiente") { imp.estado = "impresa"; delete imp.motivo; }
        else d.impresiones.push({ ...imp, id: C.nuevoId("imp"), estado: "impresa", copia: true, en: ahoraISO() });
        auditar(d, "impresion.reimpresion", { ...(autorizadoPor ? { autorizadoPor } : {}), datos: { impresionId, tipo: imp.tipo, pedidoId: imp.pedidoId } });
        return { ok: true };
      });
    },

    /** *Probar impresora* / *Reimprimir* pendientes: imprime lo que quedó esperando papel. */
    imprimirPendientes() {
      return mutar((d) => {
        if (d.sim.sinPapel) rechazar("sin_papel");
        let n = 0;
        for (const imp of d.impresiones) if (imp.estado === "pendiente") { imp.estado = "impresa"; delete imp.motivo; n += 1; }
        return { ok: true, impresas: n };
      });
    },
  },

  venta: {
    /**
     * Anular o devolver una venta cobrada (F-16). Con `itemIds` es devolución parcial. Siempre con motivo y encargado.
     * Si estaba facturada emite nota de crédito; el efectivo devuelto sale del cajón como retiro.
     */
    anular(pedidoId, { motivo, autorizadoPor, itemIds } = {}) {
      return mutar((d) => {
        const op = requerirOperador(d);
        const p = C.pedido(d, pedidoId);
        if (!p || p.estado !== "cobrado") rechazar("pedido_no_cobrado");
        if (!motivo) rechazar("falta_motivo");
        requerirEncargado(d, autorizadoPor);
        const yaDevueltos = new Set(d.devoluciones.filter((x) => x.pedidoId === p.id).flatMap((x) => x.itemIds));
        const ids = (itemIds?.length ? itemIds : p.items.map((i) => i.id)).filter((id) => !yaDevueltos.has(id));
        if (!ids.length) rechazar("nada_que_devolver");
        const monto = Math.min(
          p.items.filter((i) => ids.includes(i.id)).reduce((a, i) => a + i.precioUnitario * i.cantidad, 0),
          C.totalPedido(p),
        );
        const total = yaDevueltos.size + ids.length === p.items.length;
        const efectivoPagado = p.pagos.filter((x) => x.medio === "efectivo" && x.estado === "aprobado").reduce((a, x) => a + x.monto, 0);
        const efectivoYaDevuelto = d.devoluciones.filter((x) => x.pedidoId === p.id).reduce((a, x) => a + x.efectivo, 0);
        const efectivo = Math.max(0, Math.min(monto, efectivoPagado - efectivoYaDevuelto));
        d.devoluciones.push({ id: C.nuevoId("dev"), pedidoId: p.id, itemIds: ids, monto, efectivo, motivo, pedidoPor: op, autorizadoPor, en: ahoraISO() });
        if (efectivo > 0 && d.sesionCaja) {
          d.sesionCaja.movimientos.push({ tipo: "retiro", monto: efectivo, motivo: `Devolución #${p.numero}`, hechoPor: op, autorizadoPor, en: ahoraISO() });
        }
        let notaCredito;
        if (p.facturacion.estado === "autorizada") {
          d.numeracionFiscal.NC += 1;
          notaCredito = { id: C.nuevoId("nc"), pedidoId: p.id, numero: `${D.local.puntoVenta}-${String(d.numeracionFiscal.NC).padStart(8, "0")}`, monto, cae: String(70000000000000 + d.numeracionFiscal.NC * 6007).slice(0, 14), en: ahoraISO() };
          d.notasCredito.push(notaCredito);
          d.impresiones.push({ id: C.nuevoId("imp"), pedidoId: p.id, tipo: "nota_credito", estado: d.sim.sinPapel ? "pendiente" : "impresa", ...(d.sim.sinPapel ? { motivo: "sin_papel" } : {}), en: ahoraISO() });
        }
        if (total) p.estado = "anulado";
        auditar(d, total ? "venta.anulada" : "venta.devolucion_parcial", { personaId: op, autorizadoPor, motivo, datos: { pedidoId: p.id, numero: p.numero, monto, efectivo, itemIds: ids } });
        return { ok: true, monto, efectivo, notaCredito: notaCredito ?? null, anulada: total };
      });
    },
  },

  // ---------------------------------------------------------------- caja y turno (F-10 a F-13, F-18)
  caja: {
    /**
     * F-10: abre la caja con el conteo por billete (`conteo`: denominación → cantidad). Compara con el fondo del último
     * cierre; si difiere pide `motivoDiferencia`. Abrir la caja NO ficha a nadie (R-04).
     * @returns {{ok:true, diferencia:number} | {ok:false, motivo:"ya_abierta"|"falta_motivo", diferencia?:number}}
     */
    abrir({ personaId, conteo, motivoDiferencia } = {}) {
      return mutar((d) => {
        if (d.sesionCaja) rechazar("ya_abierta");
        if (!C.persona(d, personaId)) rechazar("persona_inexistente");
        const declarado = C.totalConteo(conteo);
        const esperado = C.fondoUltimoCierre(d);
        const diferencia = esperado == null ? 0 : declarado - esperado;
        if (diferencia !== 0 && !motivoDiferencia) rechazar("falta_motivo", { diferencia });
        d.sesionCaja = {
          id: C.nuevoId("caja"), abiertaPor: personaId, abiertaEn: ahoraISO(), fondoDeclaradoApertura: declarado,
          ...(diferencia !== 0 ? { diferenciaApertura: { monto: diferencia, motivo: motivoDiferencia } } : {}),
          movimientos: [], arqueos: [],
        };
        auditar(d, "caja.apertura", { personaId, ...(motivoDiferencia ? { motivo: motivoDiferencia } : {}), datos: { declarado, esperado, diferencia } });
        return { ok: true, diferencia };
      });
    },

    /**
     * F-11: retiro o ingreso. El retiro de alguien que no es encargado necesita `autorizadoPor` (R-01).
     * Devuelve el movimiento para la vista previa del comprobante de retiro.
     */
    registrarMovimiento({ tipo, monto, motivo, personaId, autorizadoPor } = {}) {
      return mutar((d) => {
        requerirCajaAbierta(d);
        const quien = C.persona(d, personaId) ?? rechazar("persona_inexistente");
        if (tipo !== "retiro" && tipo !== "ingreso") rechazar("tipo_invalido");
        if (!(monto > 0)) rechazar("monto_invalido");
        if (!motivo) rechazar("falta_motivo");
        if (tipo === "retiro" && quien.rol !== "encargado") requerirEncargado(d, autorizadoPor);
        const mov = { tipo, monto: Math.round(monto), motivo, hechoPor: personaId, ...(autorizadoPor ? { autorizadoPor } : {}), en: ahoraISO() };
        d.sesionCaja.movimientos.push(mov);
        auditar(d, `caja.${tipo}`, { personaId, autorizadoPor, motivo, datos: { monto: mov.monto } });
        return { ok: true, movimiento: mov };
      });
    },

    /** F-18: abrir cajón sin venta. Motivo + PIN de encargado. */
    abrirCajon({ personaId, motivo, autorizadoPor } = {}) {
      return mutar((d) => {
        requerirCajaAbierta(d);
        if (!C.persona(d, personaId)) rechazar("persona_inexistente");
        if (!motivo) rechazar("falta_motivo");
        requerirEncargado(d, autorizadoPor);
        d.sesionCaja.movimientos.push({ tipo: "apertura_cajon", monto: 0, motivo, hechoPor: personaId, autorizadoPor, en: ahoraISO() });
        auditar(d, "caja.apertura_cajon", { personaId, autorizadoPor, motivo });
        return { ok: true };
      });
    },

    /**
     * F-12 / F-13: declara el conteo (arqueo ciego, R-15). Recién acá se revela lo que *tendría que haber*.
     * El cierre se declara una sola vez; para rehacerlo hay que usar `corregirArqueo` con encargado.
     * @returns {{ok:true, arqueo:object, necesitaEncargado:boolean}}
     */
    declararArqueo({ tipo, conteo, personaId, entregaA } = {}) {
      return mutar((d) => {
        const ses = requerirCajaAbierta(d);
        if (tipo !== "parcial" && tipo !== "cierre") rechazar("tipo_invalido");
        if (!C.persona(d, personaId)) rechazar("persona_inexistente");
        if (tipo === "parcial") {
          if (!entregaA || !C.persona(d, entregaA)) rechazar("falta_receptor");
        } else {
          const previo = [...ses.arqueos].reverse().find((a) => a.tipo === "cierre");
          if (previo) rechazar("ya_declarado", { arqueoId: previo.id });
        }
        const declarado = C.totalConteo(conteo);
        const esperado = C.efectivoEsperado(d);
        const arqueo = {
          id: C.nuevoId("arq"), tipo, conteo: clon(conteo ?? {}), declarado, esperado, diferencia: declarado - esperado,
          hechoPor: personaId, ...(entregaA ? { entregaA } : {}), en: ahoraISO(),
        };
        ses.arqueos.push(arqueo);
        auditar(d, `caja.arqueo_${tipo}`, { personaId, datos: { arqueoId: arqueo.id, declarado, esperado, diferencia: arqueo.diferencia } });
        return { ok: true, arqueo, necesitaEncargado: C.arqueoNecesitaEncargado(d, arqueo) };
      });
    },

    /** Motivo (y PIN de encargado si la diferencia supera la tolerancia) de un arqueo ya declarado. */
    justificarArqueo(arqueoId, { motivo, autorizadoPor } = {}) {
      return mutar((d) => {
        const ses = requerirCajaAbierta(d);
        const a = ses.arqueos.find((x) => x.id === arqueoId) ?? rechazar("arqueo_inexistente");
        if (!motivo) rechazar("falta_motivo");
        if (C.arqueoNecesitaEncargado(d, a)) requerirEncargado(d, autorizadoPor);
        a.motivo = motivo;
        if (autorizadoPor) a.autorizadoPor = autorizadoPor;
        auditar(d, "caja.arqueo_justificado", { autorizadoPor, motivo, datos: { arqueoId } });
        return { ok: true };
      });
    },

    /** R-15: reconteo. Solo con encargado; quedan el primer conteo y el corregido. */
    corregirArqueo(arqueoId, { conteo, personaId, autorizadoPor } = {}) {
      return mutar((d) => {
        const ses = requerirCajaAbierta(d);
        const orig = ses.arqueos.find((x) => x.id === arqueoId) ?? rechazar("arqueo_inexistente");
        requerirEncargado(d, autorizadoPor);
        const declarado = C.totalConteo(conteo);
        const esperado = C.efectivoEsperado(d);
        const arqueo = {
          id: C.nuevoId("arq"), tipo: orig.tipo, conteo: clon(conteo ?? {}), declarado, esperado, diferencia: declarado - esperado,
          hechoPor: personaId, ...(orig.entregaA ? { entregaA: orig.entregaA } : {}), autorizadoPor, correccionDe: orig.id, en: ahoraISO(),
        };
        ses.arqueos.push(arqueo);
        auditar(d, "caja.arqueo_corregido", { personaId, autorizadoPor, datos: { arqueoId: arqueo.id, correccionDe: orig.id, declarado, esperado } });
        return { ok: true, arqueo, necesitaEncargado: C.arqueoNecesitaEncargado(d, arqueo) };
      });
    },

    /**
     * F-13 pasos 6-7: cierra la caja con el último arqueo de cierre. Requiere resolver los pedidos en espera y, si la
     * diferencia superó la tolerancia, motivo + encargado en el arqueo. `fondoQueQueda` por defecto = fondo de apertura.
     */
    cerrar({ personaId, fondoQueQueda } = {}) {
      return mutar((d) => {
        const ses = requerirCajaAbierta(d);
        if (!C.persona(d, personaId)) rechazar("persona_inexistente");
        const arqueo = [...ses.arqueos].reverse().find((a) => a.tipo === "cierre") ?? rechazar("falta_arqueo");
        if (C.arqueoNecesitaEncargado(d, arqueo) && !(arqueo.autorizadoPor && arqueo.motivo)) rechazar("requiere_encargado_diferencia", { arqueoId: arqueo.id });
        const enEspera = C.pedidosEnEspera(d).map((p) => p.id);
        if (enEspera.length) rechazar("pedidos_en_espera", { pedidoIds: enEspera });
        const conItems = d.pedidos.filter((p) => (p.estado === "abierto" || p.estado === "cobrando") && p.items.length).map((p) => p.id);
        if (conItems.length) rechazar("pedido_abierto", { pedidoIds: conItems });
        const fondo = fondoQueQueda ?? ses.fondoDeclaradoApertura;
        if (fondo > arqueo.declarado) rechazar("fondo_excede");
        const resumen = C.resumenTurno(d);
        ses.cerradaPor = personaId;
        ses.cerradaEn = ahoraISO();
        ses.fondoQueQueda = fondo;
        ses.montoADepositar = arqueo.declarado - fondo;
        d.reportesCierre.push({ sesion: clon(ses), resumen, arqueoId: arqueo.id });
        d.ultimoCierre = { fondoQueQueda: fondo, cerradaPor: personaId, cerradaEn: ses.cerradaEn };
        auditar(d, "caja.cierre", { personaId, datos: { declarado: arqueo.declarado, fondoQueQueda: fondo, montoADepositar: ses.montoADepositar, diferencia: arqueo.diferencia } });
        const vacio = C.pedidoActual(d);
        if (vacio && !vacio.items.length) descartarVacio(d, vacio.id);
        d.pedidoActualId = null;
        d.sesionCaja = null;
        d.operadorId = null;
        d.ui.pantalla = "pin";
        d.ui.panel = null;
        return { ok: true, reporte: d.reportesCierre[d.reportesCierre.length - 1], montoADepositar: ses.montoADepositar };
      });
    },
  },

  // ---------------------------------------------------------------- fichadas (F-20)
  fichada: {
    /**
     * Detecta ingreso o egreso según el último registro de la persona (F-20). Si el último ingreso es de otro día,
     * ficha ingreso y avisa que faltó el egreso (R-16).
     * @returns {{ok:true, tipo:"ingreso"|"egreso", en:string, minutosHoy:number, egresoFaltante?:{ingresoEn:string}}}
     */
    fichar(personaId) {
      return mutar((d) => {
        const p = C.persona(d, personaId) ?? rechazar("persona_inexistente");
        const ultima = C.ultimaFichada(d, personaId);
        let tipo = "ingreso", egresoFaltante;
        if (ultima?.tipo === "ingreso") {
          if (C.claveDia(ultima.en) === C.claveDia()) tipo = "egreso";
          else { egresoFaltante = { ingresoEn: ultima.en }; d.correccionesPendientes.push({ personaId, ingresoEn: ultima.en, detectadoEn: ahoraISO() }); }
        }
        const en = ahoraISO();
        d.fichadas.push({ personaId, tipo, en });
        auditar(d, `fichada.${tipo}`, { personaId, datos: { nombre: p.nombre, ...(egresoFaltante ? { egresoFaltante: true } : {}) } });
        return { ok: true, tipo, en, minutosHoy: C.minutosHoy(d, personaId), ...(egresoFaltante ? { egresoFaltante } : {}) };
      });
    },

    /** *"No, quiero fichar ingreso"*: invierte la fichada recién hecha (queda auditado). */
    invertirUltima(personaId) {
      return mutar((d) => {
        const i = d.fichadas.map((f) => f.personaId).lastIndexOf(personaId);
        if (i < 0) rechazar("sin_fichadas");
        const f = d.fichadas[i];
        f.tipo = f.tipo === "ingreso" ? "egreso" : "ingreso";
        auditar(d, "fichada.invertida", { personaId, datos: { nuevoTipo: f.tipo } });
        return { ok: true, tipo: f.tipo, en: f.en, minutosHoy: C.minutosHoy(d, personaId) };
      });
    },

    /** Corrección de una fichada: solo encargado, con motivo (back office, pero la acción vive acá). */
    corregir(indice, { en, tipo, motivo, autorizadoPor } = {}) {
      return mutar((d) => {
        const f = d.fichadas[indice] ?? rechazar("fichada_inexistente");
        requerirEncargado(d, autorizadoPor);
        if (!motivo) rechazar("falta_motivo");
        if (en) f.en = en;
        if (tipo) f.tipo = tipo;
        f.corregidaPor = autorizadoPor;
        f.motivoCorreccion = motivo;
        d.correccionesPendientes = d.correccionesPendientes.filter((c) => !(c.personaId === f.personaId && C.claveDia(c.ingresoEn) === C.claveDia(f.en)));
        auditar(d, "fichada.correccion", { personaId: f.personaId, autorizadoPor, motivo, datos: { indice } });
        return { ok: true };
      });
    },
  },

  // ---------------------------------------------------------------- stock (F-21, R-12, R-17)
  stock: {
    /** *Se terminó* / *No hay* (F-05): queda declarado sin stock; se tacha en caja y en la pantalla del cliente. */
    declararSinStock(insumoId, { motivo, detalle } = {}) {
      return mutar((d) => {
        requerirOperador(d);
        const ins = C.insumo(d, insumoId) ?? rechazar("insumo_inexistente");
        if (ins.estadoDeclarado === "sin_stock") return { ok: true };
        ins.estadoDeclarado = "sin_stock";
        nuevaNovedad(d, ins, { tipo: "sin_stock", ...(motivo ? { motivo } : {}), ...(detalle ? { detalle } : {}) });
        auditar(d, "stock.sin_stock", { ...(motivo ? { motivo } : {}), datos: { insumoId, cantidadSistema: ins.cantidad } });
        return { ok: true };
      });
    },

    /** *Queda menos / más de lo que marca*: corrige la cantidad (en la unidad del insumo). Se aplica al instante (R-17). */
    corregir(insumoId, cantidadDeclarada, { motivo, detalle } = {}) {
      return mutar((d) => {
        requerirOperador(d);
        const ins = C.insumo(d, insumoId) ?? rechazar("insumo_inexistente");
        if (!(cantidadDeclarada >= 0)) rechazar("cantidad_invalida");
        const antes = ins.cantidad;
        nuevaNovedad(d, ins, { tipo: "correccion", cantidadDeclarada, ...(motivo ? { motivo } : {}), ...(detalle ? { detalle } : {}) });
        ins.cantidad = cantidadDeclarada;
        revisarMinimo(d, ins, antes);
        auditar(d, "stock.correccion", { ...(motivo ? { motivo } : {}), datos: { insumoId, antes, despues: cantidadDeclarada } });
        return { ok: true };
      });
    },

    /** *Volvió a haber*: reactiva un insumo declarado sin stock. */
    reactivar(insumoId) {
      return mutar((d) => {
        requerirOperador(d);
        const ins = C.insumo(d, insumoId) ?? rechazar("insumo_inexistente");
        if (ins.estadoDeclarado !== "sin_stock") return { ok: true };
        delete ins.estadoDeclarado;
        nuevaNovedad(d, ins, { tipo: "reactivado" });
        auditar(d, "stock.reactivado", { datos: { insumoId } });
        return { ok: true };
      });
    },
  },

  // ---------------------------------------------------------------- auditoría (R-19)
  auditoria: {
    /** Para acciones que no pasan por el store (p. ej. una autorización en una hoja). */
    registrar({ accion, personaId, autorizadoPor, motivo, datos } = {}) {
      return mutar((d) => { auditar(d, accion, { personaId, autorizadoPor, motivo, datos }); return { ok: true }; });
    },
  },

  // ---------------------------------------------------------------- simulación y demo (panel F2)
  sim: {
    /** Fuerza una falla: "pagoRechazado" | "arcaCaido" | "sinPapel" | "sinInternet". */
    set(flag, valor) {
      return mutar((d) => {
        if (!(flag in d.sim)) rechazar("flag_inexistente");
        d.sim[flag] = !!valor;
        auditar(d, "sim.flag", { personaId: "sistema", datos: { flag, valor: !!valor } });
        if ((flag === "arcaCaido" || flag === "sinInternet") && !valor && !d.sim.arcaCaido && !d.sim.sinInternet) {
          const n = procesarColaFacturas(d); // "se reintenta sola" (R-14)
          if (n) aviso(n === 1 ? "1 factura pendiente autorizada" : `${n} facturas pendientes autorizadas`, "ok");
        }
        return { ok: true };
      });
    },

    /** Activa o desactiva una opción del catálogo (p. ej. sabores de sorbet del mes, D-03). */
    setOpcionActiva(grupoId, opcionId, activa) {
      return mutar((d) => {
        const op = C.opcion(d, grupoId, opcionId) ?? rechazar("opcion_inexistente");
        op.activa = !!activa;
        const p = C.pedidoActual(d);
        for (const it of p?.items.filter((i) => !i.cerrado) ?? []) C.recalcularItem(d, it);
        return { ok: true };
      });
    },

    /** Borra todo y vuelve a los datos del piloto. */
    reiniciar() {
      try { globalThis.localStorage?.removeItem(CLAVE); } catch { /* nada */ }
      const anterior = estado;
      const nuevo = estadoInicial();
      nuevo.ui.simulacion = anterior.ui.simulacion; // el panel de simulación queda abierto
      estado = congelar(nuevo);
      persistir();
      ultimoEmitido = { tipo: "espera", promos: C.promosEspera(estado) };
      canal.emitir(ultimoEmitido);
      for (const fn of [...suscriptores]) fn(estado, anterior);
      return { ok: true };
    },
  },

  demo: {
    /** Atajo para probar: abre la caja (fondo = último cierre, a nombre de Lucía), ficha a todos y entra como `personaId`. */
    abrirCajaYEntrar(personaId = "sofia") {
      if (!C.cajaAbierta(estado)) {
        const conteo = { 20000: 1, 2000: 4, 500: 4, 200: 1 }; // 30.200 = fondo del último cierre
        acciones.caja.abrir({ personaId: "lucia", conteo });
        for (const p of estado.personas) acciones.fichada.fichar(p.id);
      }
      return acciones.sesion.entrar(personaId);
    },
  },
};

// ------------------------------------------------------------------ API pública

function atar(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, fn]) => [k, (...a) => fn(estado, ...a)]));
}

export const store = {
  /** Estado actual (inmutable). */
  get: () => estado,
  /** `fn(estado, anterior)` en cada cambio. Devuelve la función para desuscribirse. */
  suscribir(fn) { suscriptores.add(fn); return () => suscriptores.delete(fn); },
  /** Eventos efímeros: "aviso" → `{texto, nivel}` (alertas de stock, facturas autorizadas en cola…). */
  escuchar(tipo, fn) {
    if (!oyentes.has(tipo)) oyentes.set(tipo, new Set());
    oyentes.get(tipo).add(fn);
    return () => oyentes.get(tipo).delete(fn);
  },
  /** Selectores atados al estado actual: `store.sel.totales(pedido)`, `store.sel.vistaItem(item)`, … */
  sel: { ...atar(C.selectores), ...C.calculosPuros },
  acciones,
};

// al cargar, la pantalla del cliente se pone al día con lo que corresponda
sincronizarCliente();

export default store;
