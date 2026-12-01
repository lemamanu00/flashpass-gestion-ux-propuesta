/**
 * Contrato de datos y eventos de la caja (docs/caja/02-contrato.md).
 * Fuente única en el prototipo: tipos como JSDoc + constantes.
 * NO se modifica sin aprobación del coordinador (AGENTS.md).
 */

// ---------------------------------------------------------------- §1 Catálogo

/** @typedef {number} Money  Pesos enteros, sin decimales (es-AR). */
/** @typedef {string} ID */
/** @typedef {"u"|"g"|"kg"|"ml"|"l"} Unidad */

/**
 * @typedef {Object} Producto
 * @property {ID} id
 * @property {string} nombre
 * @property {ID} categoriaId
 * @property {Money} precio                 Precio base con IVA.
 * @property {ID[]} gruposModificadores     Orden = pasos del armado. Vacío = producto simple (F-04, R-10).
 * @property {ID} [insumoId]                Insumo que consume el producto en sí (ej. vaso descartable): 1 unidad por unidad vendida.
 * @property {ConsumoReceta[]} [receta]
 * @property {boolean} activo
 */

/**
 * @typedef {Object} GrupoModificadores
 * @property {ID} id
 * @property {string} nombre
 * @property {number} min                   1 = obligatorio.
 * @property {number|null} max              null = sin límite.
 * @property {boolean} permiteRepetir       Toppings dobles → true.
 * @property {Object<ID, number>} incluidos productoId → unidades que no se cobran.
 * @property {Money} precioExtra            Precio de cada unidad por encima de los incluidos.
 * @property {boolean} preseleccionarSiUnica
 * @property {Condicion} [visibleSi]
 * @property {OpcionModificador[]} opciones
 */

/** @typedef {{grupoId: ID, opcionIdEn: ID[]}} Condicion */

/**
 * @typedef {Object} OpcionModificador
 * @property {ID} id
 * @property {string} nombre
 * @property {Money} precio                 Recargo propio (0 en el piloto).
 * @property {ID} [insumoId]
 * @property {ConsumoReceta[]} [receta]
 * @property {boolean} activa               Solo las activas se muestran (sabores del mes).
 */

/**
 * @typedef {Object} ConsumoReceta
 * @property {ID} insumoId
 * @property {number} cantidad
 * @property {Unidad} unidad
 * @property {ID} [porProductoId]           Si está, solo aplica a ese producto (ej. 220 g de yogur para el mediano).
 */

/** @typedef {{id: ID, nombre: string, orden: number}} Categoria */

// ---------------------------------------------------------------- §2 Pedido

/** @typedef {"mostrador"|"para_llevar"|"delivery"|"mesa"} TipoPedido */
/** @typedef {"abierto"|"en_espera"|"cobrando"|"cobrado"|"en_preparacion"|"listo"|"entregado"|"anulado"} EstadoPedido */

/**
 * @typedef {Object} Pedido
 * @property {ID} id
 * @property {number} numero                Se reinicia por día.
 * @property {TipoPedido} tipo
 * @property {EstadoPedido} estado
 * @property {ItemPedido[]} items
 * @property {Ajuste} [descuento]           F-17
 * @property {Pago[]} pagos                 Lista: pago dividido (F-07).
 * @property {Facturacion} facturacion
 * @property {ID} tomadoPor
 * @property {Traspaso[]} traspasos
 * @property {string} creadoEn              ISO
 * @property {string} [cobradoEn]
 */

/**
 * @typedef {Object} ItemPedido
 * @property {ID} id
 * @property {ID} productoId
 * @property {number} cantidad
 * @property {ModificadorElegido[]} modificadores  En orden de elección (R-08). Puede repetir `opcionId` en entradas separadas si se sumó una unidad después de elegir otras opciones.
 * @property {string} [nota]
 * @property {boolean} cerrado              false mientras se arma ("armando…").
 * @property {VerificacionStock[]} verificaciones
 * @property {Money} precioUnitario         Calculado: base + recargos + extras.
 */

/** @typedef {{grupoId: ID, opcionId: ID, cantidad: number, unidadesExtra: number}} ModificadorElegido */
/** @typedef {{insumoId: ID, personaId: ID, en: string}} VerificacionStock */
/** @typedef {{de: ID, a: ID, en: string}} Traspaso */
/** @typedef {{tipo: "porcentaje"|"monto"|"consumo_personal", valor: number, motivo: string, pedidoPor: ID, autorizadoPor: ID}} Ajuste */

/** @typedef {"efectivo"|"qr_mp"|"debito"|"credito"|"transferencia"} MedioPago */
/** @typedef {"point_mp"|"clover"} Terminal */

/**
 * @typedef {Object} Pago
 * @property {MedioPago} medio
 * @property {Money} monto                  Parte de la venta que cubre este pago.
 * @property {Terminal} [terminal]
 * @property {Money} [recibido]             Efectivo: con cuánto pagó.
 * @property {Money} [vuelto]
 * @property {"pendiente"|"aprobado"|"rechazado"|"cancelado"} estado
 * @property {string} [motivoRechazo]
 * @property {string} [referenciaExterna]
 */

/**
 * @typedef {Object} Facturacion
 * @property {boolean} facturar
 * @property {"B"|"A"} [tipo]
 * @property {string} [cuit]
 * @property {string} [razonSocial]
 * @property {"no_facturada"|"pendiente"|"autorizada"|"error"} estado
 * @property {string} [cae]
 * @property {string} [numeroComprobante]
 */

/** @typedef {{medio: MedioPago, facturarPorDefecto: boolean}} ReglaFacturacion */

// ---------------------------------------------------------------- §3 Eventos caja → cliente

/**
 * @typedef {(
 *   {tipo: "espera", promos: Promo[]} |
 *   {tipo: "pedido", numero: number, items: ItemVista[], total: Money} |
 *   {tipo: "pago", total: Money, detalle: DetallePago} |
 *   {tipo: "gracias", numero: number} |
 *   {tipo: "listos", numeros: number[]}
 * )} EventoCliente
 */

/** @typedef {{tipo: "sync"}} EventoSync  Lo manda la pantalla del cliente al abrirse. */

/**
 * @typedef {Object} ItemVista
 * @property {ID} id
 * @property {string} titulo                "Vaso mediano · Mixto (yogur + Mango)"
 * @property {string[]} detalle             ["Granola ×2", "Banana", "Coco +$ 1.200"]
 * @property {Money} precio
 * @property {string} [imagen]              miniatura (R-23)
 * @property {boolean} [sinStock]
 * @property {boolean} [recienAgregado]
 */

/**
 * @typedef {(
 *   {medio: "efectivo", recibido?: Money, vuelto?: Money, falta?: Money} |
 *   {medio: "qr_mp", qr: string} |
 *   {medio: "debito"|"credito", terminal: Terminal} |
 *   {medio: "transferencia", alias: string, cvu: string} |
 *   {medio: "dividido", pagado: Money, falta: Money}
 * )} DetallePago
 */

/** @typedef {{titulo: string, subtitulo?: string, imagen?: string}} Promo */

// ---------------------------------------------------------------- §4 Personal, caja, stock, auditoría

/** @typedef {"personal"|"encargado"} Rol */
/** @typedef {{id: ID, nombre: string, rol: Rol, pinHash: string, activa: boolean}} Persona */

/**
 * @typedef {Object} ConfigCaja
 * @property {"inactividad"|"cada_venta"} modoPin
 * @property {number} bloqueoSinPedidoSeg
 * @property {number} bloqueoConPedidoSeg
 * @property {Money} toleranciaDiferencia
 * @property {Money[]} denominaciones
 * @property {ReglaFacturacion[]} reglasFacturacion
 */

/**
 * @typedef {Object} SesionCaja
 * @property {ID} id
 * @property {ID} abiertaPor
 * @property {string} abiertaEn
 * @property {Money} fondoDeclaradoApertura
 * @property {{monto: Money, motivo: string}} [diferenciaApertura]
 * @property {MovimientoEfectivo[]} movimientos
 * @property {Arqueo[]} arqueos
 * @property {ID} [cerradaPor]
 * @property {string} [cerradaEn]
 * @property {Money} [fondoQueQueda]
 * @property {Money} [montoADepositar]
 */

/**
 * @typedef {Object} MovimientoEfectivo
 * @property {"retiro"|"ingreso"|"apertura_cajon"} tipo
 * @property {Money} monto
 * @property {string} motivo
 * @property {ID} hechoPor
 * @property {ID} [autorizadoPor]
 * @property {string} en
 */

/**
 * @typedef {Object} Arqueo
 * @property {"parcial"|"cierre"} tipo
 * @property {Object<string, number>} conteo  denominación → cantidad
 * @property {Money} declarado
 * @property {Money} esperado               Se revela recién después de declarar (R-15).
 * @property {Money} diferencia
 * @property {string} [motivo]
 * @property {ID} hechoPor
 * @property {ID} [entregaA]
 * @property {ID} [autorizadoPor]
 * @property {string} en
 * @property {ID} [correccionDe]            Si es un reconteo autorizado.
 */

/** @typedef {{personaId: ID, tipo: "ingreso"|"egreso", en: string, corregidaPor?: ID, motivoCorreccion?: string}} Fichada */

/**
 * @typedef {Object} Insumo
 * @property {ID} id
 * @property {string} nombre
 * @property {string} grupo                 "descartables" | "bases" | "toppings" | "bebidas" | …
 * @property {Unidad} unidad
 * @property {number} cantidad              Calculada por el sistema.
 * @property {number} [minimo]
 * @property {"sin_stock"} [estadoDeclarado]  R-12: solo esto deshabilita.
 * @property {{porcion: number, etiqueta: string}} [equivalencia]  `porcion` en la unidad del insumo (0,22 kg → "vasos").
 */

/**
 * @typedef {Object} NovedadStock
 * @property {ID} id
 * @property {ID} insumoId
 * @property {"sin_stock"|"correccion"|"reactivado"|"venta_con_cero"} tipo
 * @property {number} cantidadSistema
 * @property {number} [cantidadDeclarada]
 * @property {"consumo_mayor"|"derrame_rotura"|"vencido"|"otro"} [motivo]
 * @property {string} [detalle]
 * @property {ID} personaId
 * @property {string} en
 * @property {ID} [revisadaPor]
 */

/**
 * @typedef {Object} RegistroAuditoria
 * @property {ID} id
 * @property {string} en
 * @property {string} accion                "pedido.traspaso", "caja.retiro", "stock.sin_stock", "venta.anulada", …
 * @property {ID} personaId
 * @property {ID} [autorizadoPor]
 * @property {string} [motivo]
 * @property {Object<string, unknown>} datos
 */

// ---------------------------------------------------------------- Constantes

export const NOMBRE_CANAL = "flashpass-caja";

export const ESTADOS_PEDIDO = Object.freeze({
  ABIERTO: "abierto", EN_ESPERA: "en_espera", COBRANDO: "cobrando", COBRADO: "cobrado",
  EN_PREPARACION: "en_preparacion", LISTO: "listo", ENTREGADO: "entregado", ANULADO: "anulado",
});

export const TIPOS_PEDIDO = Object.freeze({ MOSTRADOR: "mostrador", PARA_LLEVAR: "para_llevar", DELIVERY: "delivery", MESA: "mesa" });
export const ROLES = Object.freeze({ PERSONAL: "personal", ENCARGADO: "encargado" });

export const MEDIOS_PAGO = Object.freeze({
  EFECTIVO: "efectivo", QR_MP: "qr_mp", DEBITO: "debito", CREDITO: "credito", TRANSFERENCIA: "transferencia",
});
/** Etiquetas para mostrar (es-AR). */
export const ETIQUETA_MEDIO = Object.freeze({
  efectivo: "Efectivo", qr_mp: "QR Mercado Pago", debito: "Débito", credito: "Crédito", transferencia: "Transferencia",
});
export const MEDIOS_ELECTRONICOS = Object.freeze(["qr_mp", "debito", "credito", "transferencia"]);

export const TERMINALES = Object.freeze({ POINT_MP: "point_mp", CLOVER: "clover" });
export const ETIQUETA_TERMINAL = Object.freeze({ point_mp: "Point Mercado Pago", clover: "Clover" });

export const ESTADOS_PAGO = Object.freeze({ PENDIENTE: "pendiente", APROBADO: "aprobado", RECHAZADO: "rechazado", CANCELADO: "cancelado" });
export const ESTADOS_FACTURACION = Object.freeze({ NO_FACTURADA: "no_facturada", PENDIENTE: "pendiente", AUTORIZADA: "autorizada", ERROR: "error" });

export const TIPOS_EVENTO_CLIENTE = Object.freeze({
  ESPERA: "espera", PEDIDO: "pedido", PAGO: "pago", GRACIAS: "gracias", LISTOS: "listos", SYNC: "sync",
});

export const TIPOS_MOVIMIENTO = Object.freeze({ RETIRO: "retiro", INGRESO: "ingreso", APERTURA_CAJON: "apertura_cajon" });
export const TIPOS_ARQUEO = Object.freeze({ PARCIAL: "parcial", CIERRE: "cierre" });
export const TIPOS_FICHADA = Object.freeze({ INGRESO: "ingreso", EGRESO: "egreso" });
export const TIPOS_NOVEDAD_STOCK = Object.freeze({
  SIN_STOCK: "sin_stock", CORRECCION: "correccion", REACTIVADO: "reactivado", VENTA_CON_CERO: "venta_con_cero",
});
export const MOTIVOS_STOCK = Object.freeze({
  consumo_mayor: "Consumo mayor al calculado", derrame_rotura: "Derrame / rotura", vencido: "Vencido", otro: "Otro",
});
export const UNIDADES = Object.freeze(["u", "g", "kg", "ml", "l"]);

/** Pantallas del cajero (`store.get().ui.pantalla`). */
export const PANTALLAS = Object.freeze({
  PIN: "pin",                   // S-01
  VENTA: "venta",               // S-02
  COBRO: "cobro",               // S-03
  ESPERANDO: "esperando",       // S-04
  CONFIRMACION: "confirmacion", // S-05
});

/** Paneles/hojas que se abren desde el menú (`store.get().ui.panel`). Cada módulo escucha los suyos. */
export const PANELES = Object.freeze({
  CAJA: "caja",            // S-07 (T1)
  FICHAR: "fichar",        // S-10 (T1)
  STOCK: "stock",          // S-06 (T2)
  HISTORIAL: "historial",  // S-08 (T3)
  ESPERA: "espera",        // S-09 (T3)
  CAJON: "cajon",          // F-18 (T3)
});

/** Interruptores del panel de simulación (`store.get().sim`). */
export const FLAGS_SIMULACION = Object.freeze({
  pagoRechazado: "Pago rechazado",
  arcaCaido: "ARCA no responde",
  sinPapel: "Impresora sin papel",
  sinInternet: "Sin internet",
  tiemposDemo: "Tiempos de demo (bloqueo 5 s / 10 s)",
});
