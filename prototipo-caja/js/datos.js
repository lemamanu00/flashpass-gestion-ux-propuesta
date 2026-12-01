/**
 * Datos del piloto: Nube Frozen Yogurt (docs/caja/02-contrato.md §1 y §4).
 * Todo es dato: el modelo no sabe qué es un "vaso" ni un "topping".
 * Los PIN de prueba NO se muestran en la interfaz: están en prototipo-caja/README.md.
 */
import { hashPin } from "./calculos.js";

// ------------------------------------------------------------------ local

export const local = {
  nombre: "Nube Frozen Yogurt",
  razonSocial: "Nube Gastronomía S.R.L.",
  cuit: "30-71234567-1",
  domicilio: "Av. Corrientes 1234, CABA",
  puntoVenta: "0003",
  inicioActividades: "01/03/2024",
};

/** Alias y CVU para transferencias (F-08). */
export const alias = { alias: "nube.frozen.mp", cvu: "0000003100098765432101" };

/** Padrón simulado para Factura A (F-07): CUIT → razón social. Cualquier otro CUIT válido devuelve una razón social de prueba. */
export const padron = {
  "30-70987654-2": "Distribuidora Pampa S.A.",
  "30-69876543-3": "Estudio Contable Ríos S.R.L.",
  "20-12345678-6": "Pérez Juan Carlos",
};

// ------------------------------------------------------------------ personas (PIN en el README)

/** @type {import("./contrato.js").Persona[]} */
export const personas = [
  { id: "sofia", nombre: "Sofía Herrera", rol: "personal", pinHash: hashPin("4821"), activa: true },
  { id: "martin", nombre: "Martín Díaz", rol: "personal", pinHash: hashPin("5307"), activa: true },
  { id: "lucia", nombre: "Lucía Benítez", rol: "encargado", pinHash: hashPin("9164"), activa: true },
  { id: "tomas", nombre: "Tomás Acosta", rol: "personal", pinHash: hashPin("2648"), activa: true },
];

// ------------------------------------------------------------------ catálogo

/** @type {import("./contrato.js").Categoria[]} */
/** Convención R-23: prototipo-caja/img/productos/<id>.webp (ver img/productos/README.md). */
const img = (id) => `img/productos/${id}.webp`;

export const categorias = [
  { id: "vasos", nombre: "Vasos", imagen: img("vasos"), orden: 1 },
  { id: "bebidas", nombre: "Bebidas", imagen: img("bebidas"), orden: 2 },
];

/** @type {import("./contrato.js").Producto[]} */
export const productos = [
  { id: "vaso-chico", nombre: "Vaso chico", imagen: img("vaso-chico"), categoriaId: "vasos", precio: 5900, gruposModificadores: ["base", "sabor-sorbet", "toppings"], insumoId: "vaso-chico", activo: true },
  { id: "vaso-mediano", nombre: "Vaso mediano", imagen: img("vaso-mediano"), categoriaId: "vasos", precio: 7900, gruposModificadores: ["base", "sabor-sorbet", "toppings"], insumoId: "vaso-mediano", activo: true },
  { id: "vaso-grande", nombre: "Vaso grande", imagen: img("vaso-grande"), categoriaId: "vasos", precio: 9900, gruposModificadores: ["base", "sabor-sorbet", "toppings"], insumoId: "vaso-grande", activo: true },
  { id: "agua-sin-gas", nombre: "Agua sin gas", imagen: img("agua-sin-gas"), categoriaId: "bebidas", precio: 1800, gruposModificadores: [], insumoId: "agua-sin-gas", activo: true },
  { id: "agua-con-gas", nombre: "Agua con gas", imagen: img("agua-con-gas"), categoriaId: "bebidas", precio: 1800, gruposModificadores: [], insumoId: "agua-con-gas", activo: true },
  { id: "limonada", nombre: "Limonada", imagen: img("limonada"), categoriaId: "bebidas", precio: 3200, gruposModificadores: [], insumoId: "limonada", activo: true },
];

const porVaso = (chico, mediano, grande, insumoId) => [
  { insumoId, cantidad: chico, unidad: "g", porProductoId: "vaso-chico" },
  { insumoId, cantidad: mediano, unidad: "g", porProductoId: "vaso-mediano" },
  { insumoId, cantidad: grande, unidad: "g", porProductoId: "vaso-grande" },
];

const topping = (id, nombre, insumoId, cantidad = 30, unidad = "g") => ({
  id, nombre, imagen: img(id), precio: 0, insumoId, receta: [{ insumoId, cantidad, unidad }], activa: true,
});

/** @type {import("./contrato.js").GrupoModificadores[]} */
export const grupos = [
  {
    id: "base", nombre: "Base", min: 1, max: 1, permiteRepetir: false, incluidos: {}, precioExtra: 0,
    preseleccionarSiUnica: false,
    opciones: [
      { id: "yogur", nombre: "Yogur", imagen: img("yogur"), precio: 0, receta: porVaso(150, 220, 300, "yogur"), activa: true },
      { id: "sorbet", nombre: "Sorbet", imagen: img("sorbet"), precio: 0, activa: true },
      // Mixto = yogur + 1 sorbet (D-04). El yogur va a medias; el sabor de sorbet descuenta su porción completa (aproximación del prototipo).
      { id: "mixto", nombre: "Mixto", imagen: img("mixto"), precio: 0, receta: porVaso(75, 110, 150, "yogur"), activa: true },
    ],
  },
  {
    id: "sabor-sorbet", nombre: "Sabor de sorbet", min: 1, max: 1, permiteRepetir: false, incluidos: {}, precioExtra: 0,
    preseleccionarSiUnica: true,
    visibleSi: { grupoId: "base", opcionIdEn: ["sorbet", "mixto"] },
    opciones: [
      { id: "mango", nombre: "Mango", imagen: img("mango"), precio: 0, receta: porVaso(150, 220, 300, "sorbet-mango"), activa: true },
      { id: "frutos-rojos", nombre: "Frutos rojos", imagen: img("frutos-rojos"), precio: 0, receta: porVaso(150, 220, 300, "sorbet-frutos-rojos"), activa: false },
      { id: "limon", nombre: "Limón", imagen: img("limon"), precio: 0, receta: porVaso(150, 220, 300, "sorbet-limon"), activa: false },
    ],
  },
  {
    id: "toppings", nombre: "Toppings", min: 0, max: null, permiteRepetir: true,
    incluidos: { "vaso-chico": 2, "vaso-mediano": 3, "vaso-grande": 4 },
    precioExtra: 1200, preseleccionarSiUnica: false,
    opciones: [
      topping("granola", "Granola", "granola"),
      topping("arandanos", "Arándanos", "arandanos"),
      topping("banana", "Banana", "banana"),
      topping("frutillas", "Frutillas", "frutillas"),
      topping("coco-rallado", "Coco rallado", "coco-rallado"),
      topping("chips-chocolate", "Chips de chocolate", "chips-chocolate"),
      topping("dulce-de-leche", "Dulce de leche", "dulce-de-leche"),
      topping("crema-avellanas", "Crema de avellanas", "crema-avellanas"),
      topping("miel", "Miel", "miel", 15, "ml"),
      topping("almendras", "Almendras", "almendras"),
    ],
  },
];

/**
 * Cómo se arma el título de un ítem a partir de la base elegida y su sabor (R-03, ejemplo del contrato:
 * "Vaso mediano · Mixto (yogur + Mango)"). `{dep}` = opciones elegidas de los grupos que dependen de la base.
 */
export const plantillasTitulo = { sorbet: "Sorbet ({dep})", mixto: "Mixto (yogur + {dep})" };

/** "Lo más pedido" (R-11): entran al ticket armados en un toque. */
export const combos = [
  {
    id: "combo-mediano-yogur", titulo: "Mediano · Yogur", subtitulo: "Granola, Banana, Arándanos",
    productoId: "vaso-mediano",
    modificadores: [
      { grupoId: "base", opcionId: "yogur", cantidad: 1 },
      { grupoId: "toppings", opcionId: "granola", cantidad: 1 },
      { grupoId: "toppings", opcionId: "banana", cantidad: 1 },
      { grupoId: "toppings", opcionId: "arandanos", cantidad: 1 },
    ],
  },
  {
    id: "combo-chico-sorbet", titulo: "Chico · Sorbet de mango", subtitulo: "Coco rallado, Miel",
    productoId: "vaso-chico",
    modificadores: [
      { grupoId: "base", opcionId: "sorbet", cantidad: 1 },
      { grupoId: "sabor-sorbet", opcionId: "mango", cantidad: 1 },
      { grupoId: "toppings", opcionId: "coco-rallado", cantidad: 1 },
      { grupoId: "toppings", opcionId: "miel", cantidad: 1 },
    ],
  },
  {
    id: "combo-grande-mixto", titulo: "Grande · Mixto", subtitulo: "Granola ×2, Dulce de leche, Chips",
    productoId: "vaso-grande",
    modificadores: [
      { grupoId: "base", opcionId: "mixto", cantidad: 1 },
      { grupoId: "sabor-sorbet", opcionId: "mango", cantidad: 1 },
      { grupoId: "toppings", opcionId: "granola", cantidad: 2 },
      { grupoId: "toppings", opcionId: "dulce-de-leche", cantidad: 1 },
      { grupoId: "toppings", opcionId: "chips-chocolate", cantidad: 1 },
    ],
  },
];

// ------------------------------------------------------------------ insumos (stock)

/** @type {import("./contrato.js").Insumo[]} */
export const insumos = [
  // Vasos y descartables (el vaso grande queda bajo el mínimo)
  { id: "vaso-chico", nombre: "Vaso chico", grupo: "descartables", unidad: "u", cantidad: 120, minimo: 30 },
  { id: "vaso-mediano", nombre: "Vaso mediano", grupo: "descartables", unidad: "u", cantidad: 95, minimo: 30 },
  { id: "vaso-grande", nombre: "Vaso grande", grupo: "descartables", unidad: "u", cantidad: 18, minimo: 20 },
  // Bases y sorbets (equivalencia: porción del vaso mediano, 0,22 kg)
  { id: "yogur", nombre: "Yogur", grupo: "bases", unidad: "kg", cantidad: 11.5, minimo: 3, equivalencia: { porcion: 0.22, etiqueta: "vasos" } },
  { id: "sorbet-mango", nombre: "Sorbet de mango", grupo: "bases", unidad: "kg", cantidad: 4.2, minimo: 1.5, equivalencia: { porcion: 0.22, etiqueta: "vasos" } },
  { id: "sorbet-frutos-rojos", nombre: "Sorbet de frutos rojos", grupo: "bases", unidad: "kg", cantidad: 3, minimo: 1.5, equivalencia: { porcion: 0.22, etiqueta: "vasos" } },
  { id: "sorbet-limon", nombre: "Sorbet de limón", grupo: "bases", unidad: "kg", cantidad: 2.5, minimo: 1.5, equivalencia: { porcion: 0.22, etiqueta: "vasos" } },
  // Toppings (Frutillas en 0 · Arándanos bajo el mínimo)
  { id: "granola", nombre: "Granola", grupo: "toppings", unidad: "kg", cantidad: 1.8, minimo: 0.5, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "arandanos", nombre: "Arándanos", grupo: "toppings", unidad: "kg", cantidad: 0.35, minimo: 0.5, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "banana", nombre: "Banana", grupo: "toppings", unidad: "kg", cantidad: 3.2, minimo: 1, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "frutillas", nombre: "Frutillas", grupo: "toppings", unidad: "kg", cantidad: 0, minimo: 0.8, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "coco-rallado", nombre: "Coco rallado", grupo: "toppings", unidad: "kg", cantidad: 1.2, minimo: 0.4, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "chips-chocolate", nombre: "Chips de chocolate", grupo: "toppings", unidad: "kg", cantidad: 1.6, minimo: 0.5, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "dulce-de-leche", nombre: "Dulce de leche", grupo: "toppings", unidad: "kg", cantidad: 2.4, minimo: 0.6, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "crema-avellanas", nombre: "Crema de avellanas", grupo: "toppings", unidad: "kg", cantidad: 0.9, minimo: 0.3, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  { id: "miel", nombre: "Miel", grupo: "toppings", unidad: "l", cantidad: 0.8, minimo: 0.3, equivalencia: { porcion: 0.015, etiqueta: "porciones" } },
  { id: "almendras", nombre: "Almendras", grupo: "toppings", unidad: "kg", cantidad: 0.7, minimo: 0.3, equivalencia: { porcion: 0.03, etiqueta: "porciones" } },
  // Bebidas (el agua con gas queda bajo el mínimo)
  { id: "agua-sin-gas", nombre: "Agua sin gas", grupo: "bebidas", unidad: "u", cantidad: 24, minimo: 12 },
  { id: "agua-con-gas", nombre: "Agua con gas", grupo: "bebidas", unidad: "u", cantidad: 9, minimo: 12 },
  { id: "limonada", nombre: "Limonada", grupo: "bebidas", unidad: "u", cantidad: 15, minimo: 6 },
];

/** Orden y nombre de los grupos de insumos para el panel de stock (F-21). */
export const gruposInsumo = [
  { id: "descartables", nombre: "Vasos y descartables" },
  { id: "bases", nombre: "Bases y sorbets" },
  { id: "toppings", nombre: "Toppings" },
  { id: "bebidas", nombre: "Bebidas" },
];

// ------------------------------------------------------------------ configuración, promos, uso

/** @type {import("./contrato.js").ConfigCaja} */
export const configCaja = {
  modoPin: "inactividad",
  bloqueoSinPedidoSeg: 10,
  bloqueoConPedidoSeg: 90,
  toleranciaDiferencia: 500,
  denominaciones: [20000, 10000, 2000, 1000, 500, 200, 100, 50],
  // D-08: valor inicial del interruptor *Facturar*; lo define el contador, no se codifica una regla fiscal.
  reglasFacturacion: [
    { medio: "efectivo", facturarPorDefecto: false },
    { medio: "qr_mp", facturarPorDefecto: true },
    { medio: "debito", facturarPorDefecto: true },
    { medio: "credito", facturarPorDefecto: true },
    { medio: "transferencia", facturarPorDefecto: true },
  ],
};

/** Promos para C-01 (además del sorbet del mes, que sale de los sabores activos). */
export const promos = [
  { titulo: "Mediano + agua sin gas", subtitulo: "$ 9.200 en vez de $ 9.700" },
  { titulo: "Probá la crema de avellanas", subtitulo: "Nuevo topping" },
  { titulo: "3 toppings en el mediano", subtitulo: "Ya vienen incluidos" },
];

/** Cuántas ventas hubo con cada medio en los últimos 30 días (para elegir el medio inicial, v1 P7). */
export const usoMedios = { efectivo: 112, qr_mp: 187, debito: 64, credito: 41, transferencia: 12 };
export const terminalInicial = "point_mp";

/** El último cierre registrado (para comparar el fondo al abrir la caja, F-10). */
export const ultimoCierreInicial = { fondoQueQueda: 30200, cerradaPor: "lucia", cerradaEn: null /* se completa con "ayer 21:30" al crear el estado */ };

// ------------------------------------------------------------------ sugerencias de un toque

export const sugerencias = {
  notas: ["Sin cuchara", "Para llevar aparte", "Poco topping", "Sin banana"],
  motivosRetiro: ["Depósito", "Pago a proveedor", "Cambio", "Otro"],
  motivosIngreso: ["Cambio", "Aporte", "Otro"],
  motivosDescuento: ["Cliente frecuente", "Error en el pedido", "Promoción", "Otro"],
  motivosAnulacion: ["Error de carga", "El cliente se arrepintió", "Producto en mal estado", "Otro"],
  motivosCajon: ["Dar cambio", "Control", "Otro"],
  motivosDiferencia: ["Cambio dejado en el cajón", "Error de conteo", "Faltante sin identificar", "Otro"],
  motivosDescarteEspera: ["El cliente se fue", "Pedido duplicado", "Otro"],
};
