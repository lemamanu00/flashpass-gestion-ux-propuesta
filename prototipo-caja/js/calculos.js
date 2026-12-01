/**
 * Cálculos puros sobre el estado (sin efectos, sin DOM). T0 Fundación.
 *
 * - Los módulos los usan a través de `store.sel.*` (ya vienen atados al estado actual).
 * - `estado.js` los usa dentro de las acciones, sobre el borrador.
 * Reglas que viven acá: R-08 (incluidos por orden de elección), R-12 (solo el stock declarado bloquea),
 * R-03 (el cliente ve un reflejo del ticket), F-03 (tiempos de bloqueo), R-06 (PIN triviales).
 */
import { dineroConSigno, cantidad as fmtCantidad, decimal } from "./formato.js";

// ------------------------------------------------------------------ utilidades

let _contadorIds = 0;
/** Id corto único: nuevoId("ped") → "ped-lq3x9k-1". */
export function nuevoId(prefijo = "id") {
  _contadorIds += 1;
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}-${_contadorIds}`;
}

export const ahoraISO = () => new Date().toISOString();

/** "2026-12-01" en hora local (para reiniciar la numeración por día). */
export function claveDia(fecha = new Date()) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Hash de PIN para el prototipo (no es criptografía; solo evita guardar el PIN en claro). */
export function hashPin(pin) {
  let h = 2166136261;
  for (const c of `fp-caja:${pin}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** R-06: no se permiten 0000, 1234, repetidos ni consecutivos (ascendentes o descendentes). */
export function pinEsTrivial(pin) {
  if (!/^\d{4}$/.test(pin)) return true;
  const d = [...pin].map(Number);
  if (d.every((x) => x === d[0])) return true;
  const pasos = d.slice(1).map((x, i) => x - d[i]);
  return pasos.every((p) => p === 1) || pasos.every((p) => p === -1);
}

/** Valida el dígito verificador de un CUIT/CUIL (F-07, Factura A). */
export function validarCuit(valor) {
  const d = String(valor ?? "").replace(/\D/g, "");
  if (d.length !== 11) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((a, p, i) => a + p * Number(d[i]), 0);
  let dv = 11 - (suma % 11);
  if (dv === 11) dv = 0;
  if (dv === 10) return false;
  return dv === Number(d[10]);
}

/** Conversión entre unidades compatibles (g↔kg, ml↔l). Si no son compatibles devuelve la cantidad tal cual. */
export function convertir(cant, de, a) {
  if (de === a) return cant;
  if (de === "g" && a === "kg") return cant / 1000;
  if (de === "kg" && a === "g") return cant * 1000;
  if (de === "ml" && a === "l") return cant / 1000;
  if (de === "l" && a === "ml") return cant * 1000;
  return cant;
}

/** Suma de un conteo { "20000": 1, "500": 3 } → plata. */
export function totalConteo(conteo = {}) {
  return Object.entries(conteo).reduce((a, [den, n]) => a + Number(den) * (Number(n) || 0), 0);
}

const redondear = (n) => Math.round(n);

// ------------------------------------------------------------------ catálogo

export const producto = (s, id) => s.catalogo.productos.find((p) => p.id === id);
export const grupo = (s, id) => s.catalogo.grupos.find((g) => g.id === id);
export const opcion = (s, grupoId, opcionId) => grupo(s, grupoId)?.opciones.find((o) => o.id === opcionId);
export const categoria = (s, id) => s.catalogo.categorias.find((c) => c.id === id);
export const insumo = (s, id) => s.insumos.find((i) => i.id === id);
export const persona = (s, id) => s.personas.find((p) => p.id === id);
export const pedido = (s, id) => s.pedidos.find((p) => p.id === id);
export const operador = (s) => (s.operadorId ? persona(s, s.operadorId) : null);
export const pedidoActual = (s) => (s.pedidoActualId ? pedido(s, s.pedidoActualId) : null);
export const item = (s, itemId) => pedidoActual(s)?.items.find((i) => i.id === itemId);

export const saboresActivos = (s) =>
  (grupo(s, "sabor-sorbet")?.opciones ?? []).filter((o) => o.activa);

/** Grupos del producto que hoy se muestran (respeta `visibleSi`). */
export function gruposVisibles(s, it) {
  const prod = producto(s, it.productoId);
  if (!prod) return [];
  return prod.gruposModificadores.map((id) => grupo(s, id)).filter(Boolean).filter((g) => {
    if (!g.visibleSi) return true;
    const { grupoId, opcionIdEn } = g.visibleSi;
    return it.modificadores.some((m) => m.grupoId === grupoId && opcionIdEn.includes(m.opcionId));
  });
}

/** Unidades elegidas de una opción (suma las entradas repetidas) y cuántas se cobran como extra. */
export function unidadesDe(it, grupoId, opcionId) {
  let cantidad = 0, extra = 0;
  for (const m of it.modificadores) {
    if (m.grupoId === grupoId && m.opcionId === opcionId) { cantidad += m.cantidad; extra += m.unidadesExtra; }
  }
  return { cantidad, extra };
}

export const unidadesEnGrupo = (it, grupoId) =>
  it.modificadores.filter((m) => m.grupoId === grupoId).reduce((a, m) => a + m.cantidad, 0);

/**
 * Contador de incluidos de un grupo (R-08/R-09): "3/3 incluidos · el próximo +$ 1.200".
 * @returns {{incluidos:number, usados:number, restantes:number, total:number, extras:number, precioProximo:number, texto:string}}
 */
export function incluidosInfo(s, it, grupoId) {
  const g = grupo(s, grupoId);
  const incluidos = g?.incluidos?.[it.productoId] ?? 0;
  const total = unidadesEnGrupo(it, grupoId);
  const usados = Math.min(total, incluidos);
  const restantes = incluidos - usados;
  const precioProximo = restantes > 0 ? 0 : (g?.precioExtra ?? 0);
  const texto = incluidos || g?.precioExtra
    ? `${usados}/${incluidos} incluidos · el próximo ${precioProximo ? dineroConSigno(precioProximo) : "incluido"}`
    : "";
  return { incluidos, usados, restantes, total, extras: total - usados, precioProximo, texto };
}

/**
 * Recalcula en el lugar (sobre el borrador): limpia grupos que dejaron de ser visibles, preselecciona
 * el sabor único (D-03), reparte incluidos/extras por orden de elección (R-08) y fija `precioUnitario`.
 */
export function recalcularItem(s, it) {
  const prod = producto(s, it.productoId);
  if (!prod) return it;
  // 1. grupos que dejaron de ser visibles (se repite: un grupo puede depender de otro)
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const visibles = new Set(gruposVisibles(s, it).map((g) => g.id));
    const antes = it.modificadores.length;
    it.modificadores = it.modificadores.filter((m) => visibles.has(m.grupoId));
    if (it.modificadores.length === antes) break;
  }
  // 2. preselección cuando hay una sola opción activa
  for (const g of gruposVisibles(s, it)) {
    if (g.preseleccionarSiUnica && !it.modificadores.some((m) => m.grupoId === g.id)) {
      const activas = g.opciones.filter((o) => o.activa);
      if (activas.length === 1) it.modificadores.push({ grupoId: g.id, opcionId: activas[0].id, cantidad: 1, unidadesExtra: 0 });
    }
  }
  // 3. incluidos y extras por orden de elección
  let precio = prod.precio;
  for (const g of gruposVisibles(s, it)) {
    const conIncluidos = Object.keys(g.incluidos ?? {}).length > 0;
    let restantes = conIncluidos ? (g.incluidos[it.productoId] ?? 0) : 0;
    for (const m of it.modificadores.filter((x) => x.grupoId === g.id)) {
      if (conIncluidos) {
        const usadas = Math.min(m.cantidad, restantes);
        restantes -= usadas;
        m.unidadesExtra = m.cantidad - usadas;
      } else {
        m.unidadesExtra = 0;
      }
      const op = g.opciones.find((o) => o.id === m.opcionId);
      precio += (op?.precio ?? 0) * m.cantidad + m.unidadesExtra * g.precioExtra;
    }
  }
  it.precioUnitario = precio;
  return it;
}

/** ¿Se puede cerrar el ítem? (F-04) Devuelve el texto del botón *Listo* si falta algo. */
export function puedeCerrarItem(s, it) {
  for (const g of gruposVisibles(s, it)) {
    if (unidadesEnGrupo(it, g.id) < g.min) {
      const hayActivas = g.opciones.some((o) => o.activa);
      return { ok: false, grupoId: g.id, motivo: hayActivas ? `Elegí ${g.nombre.toLowerCase()}` : `Sin ${g.nombre.toLowerCase()} este mes` };
    }
  }
  return { ok: true };
}

// ------------------------------------------------------------------ totales y pagos

export const subtotalPedido = (p) => p.items.reduce((a, i) => a + i.precioUnitario * i.cantidad, 0);

export function descuentoMonto(p, subtotal = subtotalPedido(p)) {
  const d = p.descuento;
  if (!d) return 0;
  if (d.tipo === "monto") return Math.min(redondear(d.valor), subtotal);
  return Math.min(redondear((subtotal * d.valor) / 100), subtotal); // porcentaje y consumo_personal (valor = %)
}

/** @returns {{subtotal:number, descuento:number, total:number}} */
export function totales(p) {
  const subtotal = subtotalPedido(p);
  const descuento = descuentoMonto(p, subtotal);
  return { subtotal, descuento, total: subtotal - descuento };
}

export const totalPedido = (p) => totales(p).total;
export const pagado = (p) => p.pagos.filter((x) => x.estado === "aprobado").reduce((a, x) => a + x.monto, 0);
export const faltante = (p) => Math.max(0, totalPedido(p) - pagado(p));
export const pagoPendiente = (p) => p.pagos.find((x) => x.estado === "pendiente");

/** El medio que más se usó en los últimos 30 días (v1, P7). */
export function medioMasUsado(s) {
  const e = Object.entries(s.usoMedios ?? {}).sort((a, b) => b[1] - a[1])[0];
  return e ? e[0] : "efectivo";
}

export const reglaFacturacion = (s, medio) =>
  s.config.reglasFacturacion.find((r) => r.medio === medio)?.facturarPorDefecto ?? false;

/** Sin internet los medios electrónicos no se pueden usar (R-14). */
export const medioDeshabilitado = (s, medio) => medio !== "efectivo" && s.sim.sinInternet;

// ------------------------------------------------------------------ stock

export const estadoInsumo = (i) =>
  i.estadoDeclarado === "sin_stock" ? "sin_stock"
    : i.cantidad <= 0 ? "cero"
    : i.minimo != null && i.cantidad <= i.minimo ? "bajo"
    : "ok";

const PESO_ESTADO = { sin_stock: 3, cero: 2, bajo: 1, ok: 0 };

function insumoIdsDe(refRecetas, insumoId, productoId) {
  const ids = [];
  if (insumoId) ids.push(insumoId);
  for (const r of refRecetas ?? []) {
    if (!r.porProductoId || !productoId || r.porProductoId === productoId) ids.push(r.insumoId);
  }
  return ids;
}

/**
 * Disponibilidad de un producto o de una opción (R-12: solo `sin_stock` declarado bloquea).
 * @param {{productoId?: string, grupoId?: string, opcionId?: string}} ref
 * @returns {{estado: "ok"|"bajo"|"cero"|"sin_stock", insumoIds: string[], texto: string}}
 */
export function disponibilidad(s, ref) {
  let ids = [];
  if (ref.opcionId) {
    const op = opcion(s, ref.grupoId, ref.opcionId);
    if (op) ids = insumoIdsDe(op.receta, op.insumoId, ref.productoId);
  } else if (ref.productoId) {
    const p = producto(s, ref.productoId);
    if (p) ids = insumoIdsDe(p.receta, p.insumoId, p.id);
  }
  let peor = "ok";
  const problematicos = [];
  for (const id of new Set(ids)) {
    const i = insumo(s, id);
    if (!i) continue;
    const e = estadoInsumo(i);
    if (PESO_ESTADO[e] > PESO_ESTADO[peor]) peor = e;
    if (e !== "ok") problematicos.push(id);
  }
  const texto = peor === "sin_stock" ? "Sin stock" : peor === "cero" ? "Sistema: 0" : peor === "bajo" ? "Queda poco" : "";
  return { estado: peor, insumoIds: problematicos, texto };
}

/** Lo que consume un ítem al venderse: [{insumoId, cantidad}] en la unidad de cada insumo. */
export function consumoItem(s, it) {
  const prod = producto(s, it.productoId);
  const acum = new Map();
  const sumar = (insumoId, cant, unidad) => {
    const ins = insumo(s, insumoId);
    if (!ins) return;
    acum.set(insumoId, (acum.get(insumoId) ?? 0) + convertir(cant, unidad ?? ins.unidad, ins.unidad));
  };
  if (!prod) return [];
  if (prod.insumoId) sumar(prod.insumoId, it.cantidad, "u");
  for (const r of prod.receta ?? []) if (!r.porProductoId || r.porProductoId === prod.id) sumar(r.insumoId, r.cantidad * it.cantidad, r.unidad);
  for (const m of it.modificadores) {
    const op = opcion(s, m.grupoId, m.opcionId);
    if (!op) continue;
    const recetas = (op.receta ?? []).filter((r) => !r.porProductoId || r.porProductoId === prod.id);
    if (recetas.length) for (const r of recetas) sumar(r.insumoId, r.cantidad * m.cantidad * it.cantidad, r.unidad);
    else if (op.insumoId) sumar(op.insumoId, m.cantidad * it.cantidad, "u");
  }
  return [...acum].map(([insumoId, cantidad]) => ({ insumoId, cantidad }));
}

export const itemSinStock = (s, it) =>
  consumoItem(s, it).some(({ insumoId }) => insumo(s, insumoId)?.estadoDeclarado === "sin_stock");

/** F-21: lo que necesita atención, lo más urgente primero. */
export function insumosAtencion(s) {
  return s.insumos
    .map((i) => ({ insumo: i, estado: estadoInsumo(i) }))
    .filter((x) => x.estado !== "ok")
    .sort((a, b) => PESO_ESTADO[b.estado] - PESO_ESTADO[a.estado] || a.insumo.nombre.localeCompare(b.insumo.nombre, "es"))
    .map((x) => ({
      ...x,
      novedad: x.estado === "sin_stock"
        ? [...s.novedadesStock].reverse().find((n) => n.insumoId === x.insumo.id && n.tipo === "sin_stock")
        : undefined,
    }));
}

/** "11,4 kg · ≈ 52 vasos" (F-21). */
export function textoStock(i) {
  const base = fmtCantidad(i.cantidad, i.unidad);
  if (!i.equivalencia) return base;
  const n = Math.max(0, Math.floor(i.cantidad / i.equivalencia.porcion));
  return `${base} · ≈ ${decimal(n, 0)} ${i.equivalencia.etiqueta}`;
}

// ------------------------------------------------------------------ vista del ticket (ticket y pantalla del cliente)

/** Entradas de modificadores agrupadas por opción, en orden de primera elección. */
function agregados(it, grupoId) {
  const orden = [];
  const mapa = new Map();
  for (const m of it.modificadores.filter((x) => x.grupoId === grupoId)) {
    if (!mapa.has(m.opcionId)) { mapa.set(m.opcionId, { opcionId: m.opcionId, cantidad: 0, extra: 0 }); orden.push(m.opcionId); }
    const a = mapa.get(m.opcionId);
    a.cantidad += m.cantidad;
    a.extra += m.unidadesExtra;
  }
  return orden.map((id) => mapa.get(id));
}

/**
 * Texto de un ítem tal como lo ven el ticket y la pantalla del cliente (R-03).
 * @returns {{titulo: string, detalle: string[], precio: number, sinStock: boolean}}
 */
export function vistaItem(s, it) {
  const prod = producto(s, it.productoId);
  if (!prod) return { titulo: "—", detalle: [], precio: 0, sinStock: false, imagen: undefined };
  const grupos = gruposVisibles(s, it);
  const principales = grupos.filter((g) => g.min >= 1 && g.max === 1);
  let titulo = prod.nombre;
  if (principales.length) {
    const [raiz, ...deps] = principales;
    const eleccion = agregados(it, raiz.id)[0];
    if (eleccion) {
      const nombreRaiz = opcion(s, raiz.id, eleccion.opcionId)?.nombre ?? "";
      const nombresDeps = deps.flatMap((g) => {
        const a = agregados(it, g.id)[0];
        return a ? [opcion(s, g.id, a.opcionId)?.nombre].filter(Boolean) : [];
      });
      const plantilla = s.catalogo.plantillasTitulo?.[eleccion.opcionId];
      const etiqueta = nombresDeps.length
        ? (plantilla ? plantilla.replace("{dep}", nombresDeps.join(" + ")) : `${nombreRaiz} (${nombresDeps.join(" + ")})`)
        : nombreRaiz;
      titulo += ` · ${etiqueta}`;
    }
  }
  if (it.cantidad > 1) titulo += ` ×${it.cantidad}`;
  const detalle = [];
  for (const g of grupos.filter((x) => !principales.includes(x))) {
    for (const a of agregados(it, g.id)) {
      const nombre = opcion(s, g.id, a.opcionId)?.nombre ?? a.opcionId;
      detalle.push(`${nombre}${a.cantidad > 1 ? ` ×${a.cantidad}` : ""}${a.extra > 0 ? ` ${dineroConSigno(a.extra * g.precioExtra)}` : ""}`);
    }
  }
  if (it.nota) detalle.push(`Nota: ${it.nota}`);
  return { titulo, detalle, precio: it.precioUnitario * it.cantidad, sinStock: itemSinStock(s, it), imagen: prod.imagen };
}

// ------------------------------------------------------------------ eventos hacia la pantalla del cliente (§3 del contrato)

/** Promos de C-01: el sorbet del mes (según sabores activos) + las promos configuradas. */
export function promosEspera(s) {
  const sabores = saboresActivos(s).map((o) => o.nombre);
  const delMes = sabores.length ? [{ titulo: sabores.length > 1 ? "Sorbets del mes" : "Sorbet del mes", subtitulo: sabores.join(" · ") }] : [];
  return [...delMes, ...s.promos].slice(0, 4);
}

const QR_BASE = "https://mpago.la/flashpass-caja";

/** Detalle de pago para C-03 según el pedido y el cobro en curso. */
export function detallePago(s, p) {
  const total = totalPedido(p);
  const pag = pagado(p);
  const falta = Math.max(0, total - pag);
  const pend = pagoPendiente(p);
  if (!pend && pag > 0 && falta > 0) return { medio: "dividido", pagado: pag, falta };
  const medio = pend?.medio ?? s.cobro?.medio ?? "efectivo";
  if (medio === "qr_mp") return { medio, qr: `${QR_BASE}/${p.numero}/${pend?.monto ?? falta}` };
  if (medio === "debito" || medio === "credito") return { medio, terminal: pend?.terminal ?? s.cobro?.terminal ?? s.ultimaTerminal };
  if (medio === "transferencia") return { medio, alias: s.alias.alias, cvu: s.alias.cvu };
  const recibido = s.cobro?.recibido;
  if (!recibido) return { medio: "efectivo" };
  return recibido >= falta
    ? { medio: "efectivo", recibido, vuelto: recibido - falta }
    : { medio: "efectivo", recibido, falta: falta - recibido };
}

/**
 * El evento que la pantalla del cliente debería estar mostrando según el estado (R-03).
 * Devuelve `null` cuando no hay que mandar nada: la caja bloqueada no avisa (R-02).
 */
export function eventoCliente(s) {
  if (s.ui.pantalla === "pin") return null;
  const p = pedidoActual(s);
  if (s.ui.pantalla === "confirmacion" && s.ui.ultimaVentaId) {
    const v = pedido(s, s.ui.ultimaVentaId);
    if (v) return { tipo: "gracias", numero: v.numero };
  }
  if (!p || p.items.length === 0 || p.estado === "en_espera") return { tipo: "espera", promos: promosEspera(s) };
  if (p.estado === "cobrando") return { tipo: "pago", total: totalPedido(p), detalle: detallePago(s, p) };
  return {
    tipo: "pedido",
    numero: p.numero,
    items: p.items.map((it) => {
      const v = vistaItem(s, it);
      return {
        id: it.id, titulo: v.titulo, detalle: v.detalle, precio: v.precio,
        ...(v.imagen ? { imagen: v.imagen } : {}),
        ...(v.sinStock ? { sinStock: true } : {}),
        ...(s.ui.ultimoAgregadoId === it.id ? { recienAgregado: true } : {}),
      };
    }),
    total: totalPedido(p),
  };
}

// ------------------------------------------------------------------ equipos (F-19)

/** Estado de los equipos para la cabecera. */
export function equipos(s) {
  const { sinInternet, arcaCaido, sinPapel } = s.sim;
  return [
    { id: "impresora", nombre: "Impresora", ok: !sinPapel, detalle: sinPapel ? "Sin papel" : "Lista", impacto: sinPapel ? "Las ventas se registran igual · reimprimí desde Historial" : "", accion: sinPapel ? "Probar impresora" : "" },
    { id: "point_mp", nombre: "Point Mercado Pago", ok: !sinInternet, detalle: sinInternet ? "Sin conexión" : "Conectada", impacto: sinInternet ? "Cobrá en efectivo o con la otra Point" : "", accion: sinInternet ? "Reintentar" : "" },
    { id: "clover", nombre: "Point Clover", ok: !sinInternet, detalle: sinInternet ? "Sin conexión" : "Conectada", impacto: sinInternet ? "Cobrá en efectivo" : "", accion: sinInternet ? "Reintentar" : "" },
    { id: "arca", nombre: "ARCA", ok: !(arcaCaido || sinInternet), detalle: arcaCaido || sinInternet ? "No responde" : "Disponible", impacto: arcaCaido || sinInternet ? "Las facturas quedan en cola" : "", accion: arcaCaido || sinInternet ? "Reintentar" : "" },
    { id: "internet", nombre: "Internet", ok: !sinInternet, detalle: sinInternet ? "Sin conexión" : "Conectado", impacto: sinInternet ? "Solo efectivo · la facturación queda en cola" : "", accion: sinInternet ? "Reintentar" : "" },
  ];
}

// ------------------------------------------------------------------ sesión, bloqueo y fichadas

/**
 * Segundos de inactividad tras los cuales se bloquea la caja (F-03), o `null` si no debe bloquearse
 * (ya bloqueada, esperando un pago externo → R-13, o mostrando la confirmación).
 */
export function segundosParaBloqueo(s) {
  const ui = s.ui;
  if (ui.pantalla === "pin" || ui.pantalla === "confirmacion") return null;
  const p = pedidoActual(s);
  if (p && p.pagos.some((x) => x.estado === "pendiente")) return null;       // R-13
  if (ui.pantalla === "esperando") return null;                                // R-13
  const conPedido = s.sim?.tiemposDemo ? 10 : s.config.bloqueoConPedidoSeg;
  const sinPedido = s.sim?.tiemposDemo ? 5 : s.config.bloqueoSinPedidoSeg;
  if (ui.panel === "caja" || ui.panel === "stock" || ui.panel === "historial") return conPedido;
  return p && p.items.length ? conPedido : sinPedido;
}

export const ultimaFichada = (s, personaId) => [...s.fichadas].reverse().find((f) => f.personaId === personaId);

/** Minutos trabajados hoy por una persona según sus fichadas (para "Egreso 17:02 · 8 h 15 min hoy"). */
export function minutosHoy(s, personaId, hasta = new Date()) {
  const hoy = claveDia(hasta);
  let total = 0, inicio = null;
  for (const f of s.fichadas.filter((x) => x.personaId === personaId && claveDia(x.en) === hoy)) {
    if (f.tipo === "ingreso") inicio = new Date(f.en);
    else if (inicio) { total += (new Date(f.en) - inicio) / 60000; inicio = null; }
  }
  if (inicio) total += (hasta - inicio) / 60000;
  return Math.round(total);
}

// ------------------------------------------------------------------ caja

export const cajaAbierta = (s) => !!s.sesionCaja;
export const fondoUltimoCierre = (s) => s.ultimoCierre?.fondoQueQueda ?? null;

const enSesion = (s, iso) => !!s.sesionCaja && iso >= s.sesionCaja.abiertaEn;

/**
 * Efectivo que tendría que haber en el cajón. **R-15: no mostrar antes de que se declare el conteo.**
 * Lo usan `caja.declararArqueo` y el resumen de cierre.
 */
export function efectivoEsperado(s) {
  const ses = s.sesionCaja;
  if (!ses) return 0;
  const ventas = s.pedidos
    .filter((p) => p.cobradoEn && enSesion(s, p.cobradoEn))
    .flatMap((p) => p.pagos)
    .filter((x) => x.medio === "efectivo" && x.estado === "aprobado")
    .reduce((a, x) => a + x.monto, 0);
  const movs = ses.movimientos.reduce((a, m) => a + (m.tipo === "ingreso" ? m.monto : m.tipo === "retiro" ? -m.monto : 0), 0);
  return ses.fondoDeclaradoApertura + ventas + movs;
}

/** ¿La diferencia de este arqueo supera la tolerancia (y necesita encargado)? */
export const arqueoNecesitaEncargado = (s, arqueo) => Math.abs(arqueo.diferencia) > s.config.toleranciaDiferencia;

/** Resumen del turno para el cierre (F-13 paso 5) y para el reporte. */
export function resumenTurno(s) {
  const ses = s.sesionCaja;
  const vacio = { ventas: 0, totalVentas: 0, porMedio: {}, retiros: 0, ingresos: 0, anulaciones: { cantidad: 0, monto: 0 }, descuentos: 0, consumoPersonal: 0, facturasPendientes: 0, novedadesStock: 0 };
  if (!ses) return vacio;
  const delTurno = s.pedidos.filter((p) => p.cobradoEn && enSesion(s, p.cobradoEn));
  const r = { ...vacio, porMedio: {}, anulaciones: { cantidad: 0, monto: 0 } };
  for (const p of delTurno) {
    if (p.estado === "anulado") { r.anulaciones.cantidad += 1; r.anulaciones.monto += totalPedido(p); continue; }
    r.ventas += 1;
    r.totalVentas += totalPedido(p);
    for (const x of p.pagos.filter((y) => y.estado === "aprobado")) r.porMedio[x.medio] = (r.porMedio[x.medio] ?? 0) + x.monto;
    const d = descuentoMonto(p);
    if (p.descuento?.tipo === "consumo_personal") r.consumoPersonal += d; else r.descuentos += d;
    if (p.facturacion.estado === "pendiente") r.facturasPendientes += 1;
  }
  for (const m of ses.movimientos) { if (m.tipo === "retiro") r.retiros += m.monto; if (m.tipo === "ingreso") r.ingresos += m.monto; }
  r.novedadesStock = s.novedadesStock.filter((n) => n.en >= ses.abiertaEn).length;
  return r;
}

/** Pedidos del turno actual (para Historial S-08), el más nuevo primero. */
export function ventasDelTurno(s) {
  return s.pedidos.filter((p) => p.cobradoEn && enSesion(s, p.cobradoEn)).sort((a, b) => (a.cobradoEn < b.cobradoEn ? 1 : -1));
}

export const pedidosEnEspera = (s) => s.pedidos.filter((p) => p.estado === "en_espera").sort((a, b) => a.numero - b.numero);

/** Selectores que reciben el estado como primer argumento (`store.sel` los ata al estado actual). */
export const selectores = {
  persona, operador, pedido, pedidoActual, item, producto, grupo, opcion, categoria, insumo,
  saboresActivos, gruposVisibles, incluidosInfo, puedeCerrarItem,
  medioMasUsado, reglaFacturacion, medioDeshabilitado,
  disponibilidad, consumoItem, itemSinStock, insumosAtencion,
  vistaItem, promosEspera, detallePago, eventoCliente, equipos,
  segundosParaBloqueo, ultimaFichada, minutosHoy,
  cajaAbierta, fondoUltimoCierre, efectivoEsperado, arqueoNecesitaEncargado, resumenTurno, ventasDelTurno, pedidosEnEspera,
};

/** Cálculos que NO reciben el estado (reciben un pedido, un ítem o un insumo). Quedan tal cual en `store.sel`. */
export const calculosPuros = {
  subtotalPedido, descuentoMonto, totales, totalPedido, pagado, faltante, pagoPendiente,
  unidadesDe, unidadesEnGrupo, estadoInsumo, textoStock,
};
