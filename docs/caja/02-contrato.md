# Caja del local · Contrato de datos y eventos

Este documento es **la fuente única** que comparten todos los que construyen la caja (agentes de Orca, desarrollador) y que el back office tiene que respetar.

- **Genérico para gastronomía, configurado para frozen yogurt.** Nada de “vaso”, “topping” ni “sorbet” está escrito en el modelo: son datos.
- **Cambiar el contrato requiere aprobación** del coordinador (ver [AGENTS.md](../../AGENTS.md)). Ningún agente lo modifica por su cuenta.
- Tipos escritos en notación TypeScript para leerlos fácil. En el prototipo (JS sin build) se implementan como JSDoc en `prototipo-caja/js/contrato.js`.

---

## 1. Catálogo

```ts
type Money = number;          // pesos enteros, sin decimales (es-AR)
type ID = string;

interface Producto {
  id: ID;
  nombre: string;              // "Vaso mediano", "Agua sin gas"
  categoriaId: ID;             // "vasos", "bebidas"
  precio: Money;               // precio base con IVA
  gruposModificadores: ID[];   // orden = orden de pasos en el armado. Vacío = producto simple (F-04, R-10)
  insumoId?: ID;               // si el producto en sí consume un insumo con stock (ej. el vaso descartable)
  receta?: ConsumoReceta[];    // lo que descuenta de stock al venderse
  imagen?: string;             // URL de la foto cuadrada (R-23)
  activo: boolean;
}

interface GrupoModificadores {
  id: ID;                      // "base", "sabor-sorbet", "toppings"
  nombre: string;              // "Base", "Sabor de sorbet", "Toppings"
  min: number;                 // 1 = obligatorio
  max: number | null;          // null = sin límite
  permiteRepetir: boolean;     // toppings dobles → true
  incluidos: IncluidosPorProducto; // cuántas unidades no se cobran
  precioExtra: Money;          // precio de cada unidad por encima de los incluidos (0 si no aplica)
  preseleccionarSiUnica: boolean;  // sabor de sorbet con 1 sabor activo → true
  visibleSi?: Condicion;       // "sabor-sorbet" visible si base ∈ {sorbet, mixto}
  opciones: OpcionModificador[];
}

type IncluidosPorProducto = Record<ID /* productoId */, number>; // { "vaso-chico": 2, "vaso-mediano": 3, "vaso-grande": 4 }

interface Condicion { grupoId: ID; opcionIdEn: ID[]; }

interface OpcionModificador {
  id: ID;                      // "yogur", "sorbet", "mixto", "mango", "granola"
  nombre: string;
  precio: Money;               // recargo propio de la opción (0 en el piloto)
  insumoId?: ID;
  receta?: ConsumoReceta[];
  imagen?: string;             // miniatura (toppings, bases) (R-23)
  activa: boolean;             // sabores de sorbet del mes: solo los activos se muestran
}

interface ConsumoReceta { insumoId: ID; cantidad: number; unidad: Unidad; porProductoId?: ID; } // ej. 220 g de yogur para el mediano
type Unidad = "u" | "g" | "kg" | "ml" | "l";

interface Categoria { id: ID; nombre: string; orden: number; imagen?: string; }
```

**Configuración del piloto (ejemplo):**

| Grupo | min | max | repetir | incluidos | extra | visibleSi |
|---|---|---|---|---|---|---|
| Base (Yogur, Sorbet, Mixto) | 1 | 1 | no | — | 0 | — |
| Sabor de sorbet (activos del mes) | 1 | 1 | no | — | 0 | base ∈ {sorbet, mixto} |
| Toppings | 0 | null | sí | chico 2 · mediano 3 · grande 4 | $ 1.200 | — |

---

## 2. Pedido

```ts
type TipoPedido = "mostrador" | "para_llevar" | "delivery" | "mesa"; // piloto: solo "mostrador"
type EstadoPedido =
  | "abierto"        // armándose
  | "en_espera"      // F-14
  | "cobrando"       // S-03/S-04
  | "cobrado"
  | "en_preparacion" // a futuro (pantalla de cocina)
  | "listo"          // a futuro (llamador C-05)
  | "entregado"
  | "anulado";

interface Pedido {
  id: ID;
  numero: number;              // #48, se reinicia por día
  tipo: TipoPedido;
  estado: EstadoPedido;
  items: ItemPedido[];
  descuento?: Ajuste;          // F-17
  pagos: Pago[];               // lista: pago dividido (F-07)
  facturacion: Facturacion;
  tomadoPor: ID;               // personaId que lo empezó
  traspasos: Traspaso[];       // F-03 / F-14
  creadoEn: string;            // ISO
  cobradoEn?: string;
}

interface ItemPedido {
  id: ID;
  productoId: ID;
  cantidad: number;
  modificadores: ModificadorElegido[];  // en orden de elección (R-08)
  nota?: string;
  cerrado: boolean;            // false mientras se arma ("armando…")
  verificaciones: VerificacionStock[];  // F-05 "Hay, agregar"
  precioUnitario: Money;       // calculado: base + recargos + extras
}

interface ModificadorElegido {
  grupoId: ID;
  opcionId: ID;
  cantidad: number;            // Granola ×2
  unidadesExtra: number;       // cuántas de esas unidades se cobran como extra (R-08)
}

interface VerificacionStock { insumoId: ID; personaId: ID; en: string; }
interface Traspaso { de: ID; a: ID; en: string; }
interface Ajuste { tipo: "porcentaje" | "monto" | "consumo_personal"; valor: number; motivo: string; pedidoPor: ID; autorizadoPor: ID; }
```

### Pagos y facturación

```ts
type MedioPago = "efectivo" | "qr_mp" | "debito" | "credito" | "transferencia";
type Terminal = "point_mp" | "clover";

interface Pago {
  medio: MedioPago;
  monto: Money;
  terminal?: Terminal;         // débito/crédito
  recibido?: Money;            // efectivo: con cuánto pagó
  vuelto?: Money;
  estado: "pendiente" | "aprobado" | "rechazado" | "cancelado";
  motivoRechazo?: string;
  referenciaExterna?: string;  // id de MP / Clover
}

interface Facturacion {
  facturar: boolean;
  tipo?: "B" | "A";
  cuit?: string;               // Factura A
  razonSocial?: string;
  estado: "no_facturada" | "pendiente" | "autorizada" | "error";
  cae?: string;
  numeroComprobante?: string;
}

interface ReglaFacturacion { medio: MedioPago; facturarPorDefecto: boolean; } // configurable en back office
```

---

## 3. Eventos caja → pantalla del cliente

La pantalla del cliente **no tiene estado propio**: dibuja el último evento recibido (R-03). Canal en el prototipo: `BroadcastChannel("flashpass-caja")`. En producción, el que defina el desarrollador (WebSocket, IPC, etc.) con los mismos mensajes.

```ts
type EventoCliente =
  | { tipo: "espera"; promos: Promo[] }                                   // C-01
  | { tipo: "pedido"; numero: number; items: ItemVista[]; total: Money }  // C-02 (se manda en cada cambio)
  | { tipo: "pago"; total: Money; detalle: DetallePago }                   // C-03
  | { tipo: "gracias"; numero: number }                                    // C-04
  | { tipo: "listos"; numeros: number[] };                                 // C-05 (a futuro)

interface ItemVista {
  id: ID;
  titulo: string;              // "Vaso mediano · Mixto (yogur + Mango)"
  detalle: string[];           // ["Granola ×2", "Banana", "Coco +$ 1.200"]
  precio: Money;
  imagen?: string;             // miniatura en C-02 (R-23)
  sinStock?: boolean;          // tachado si se declara en vivo
  recienAgregado?: boolean;    // resaltar 1 s
}

type DetallePago =
  | { medio: "efectivo"; recibido?: Money; vuelto?: Money; falta?: Money }
  | { medio: "qr_mp"; qr: string }
  | { medio: "debito" | "credito"; terminal: Terminal }
  | { medio: "transferencia"; alias: string; cvu: string }
  | { medio: "dividido"; pagado: Money; falta: Money };

interface Promo { titulo: string; subtitulo?: string; imagen?: string; }
```

Reglas del canal:

- La caja manda `pedido` **en cada cambio** del ticket (agregar, quitar, cambiar topping), no al cerrar el ítem.
- Al bloquearse la caja **no** se manda nada (R-02).
- Al poner en espera o vaciar → `espera`.
- Al abrir la ventana del cliente, pide el estado con `{ tipo: "sync" }` y la caja responde con el último evento.

---

## 4. Personal, caja y auditoría

```ts
type Rol = "personal" | "encargado";
interface Persona { id: ID; nombre: string; rol: Rol; pinHash: string; activa: boolean; }

interface ConfigCaja {
  modoPin: "inactividad" | "cada_venta";
  bloqueoSinPedidoSeg: number;     // 10
  bloqueoConPedidoSeg: number;     // 90
  toleranciaDiferencia: Money;     // arqueo
  denominaciones: Money[];         // [20000, 10000, 2000, 1000, 500, 200, 100, 50]
  reglasFacturacion: ReglaFacturacion[];
}

interface SesionCaja {
  id: ID;
  abiertaPor: ID; abiertaEn: string;
  fondoDeclaradoApertura: Money;
  diferenciaApertura?: { monto: Money; motivo: string };
  movimientos: MovimientoEfectivo[];
  arqueos: Arqueo[];               // parciales y el de cierre
  cerradaPor?: ID; cerradaEn?: string;
  fondoQueQueda?: Money; montoADepositar?: Money;
}

interface MovimientoEfectivo {
  tipo: "retiro" | "ingreso" | "apertura_cajon";
  monto: Money; motivo: string;
  hechoPor: ID; autorizadoPor?: ID; en: string;
}

interface Arqueo {
  id: ID;
  tipo: "parcial" | "cierre";
  conteo: Record<Money, number>;   // denominación → cantidad
  declarado: Money;
  esperado: Money;                 // se revela recién después de declarar (R-15)
  diferencia: Money;
  motivo?: string;
  hechoPor: ID; entregaA?: ID; autorizadoPor?: ID; en: string;
  correccionDe?: ID;               // si es un reconteo autorizado
}

interface Fichada { personaId: ID; tipo: "ingreso" | "egreso"; en: string; corregidaPor?: ID; motivoCorreccion?: string; }
```

### Stock

```ts
interface Insumo {
  id: ID; nombre: string;
  grupo: "descartables" | "bases" | "toppings" | "bebidas" | string;
  unidad: Unidad;
  cantidad: number;                // calculada por el sistema
  minimo?: number;
  estadoDeclarado?: "sin_stock";   // R-12: solo esto deshabilita
  equivalencia?: { porcion: number; etiqueta: string }; // 220 g → "vasos" (≈ 52 vasos)
}

interface NovedadStock {
  id: ID; insumoId: ID;
  tipo: "sin_stock" | "correccion" | "reactivado" | "venta_con_cero";
  cantidadSistema: number;
  cantidadDeclarada?: number;
  motivo?: "consumo_mayor" | "derrame_rotura" | "vencido" | "otro";
  detalle?: string;
  personaId: ID; en: string;
  revisadaPor?: ID;                // back office (R-17)
}
```

### Auditoría (R-19)

```ts
interface RegistroAuditoria {
  id: ID; en: string;
  accion: string;                  // "pedido.traspaso", "caja.retiro", "stock.sin_stock", "venta.anulada", ...
  personaId: ID;
  autorizadoPor?: ID;
  motivo?: string;
  datos: Record<string, unknown>;
}
```

---

## 5. Lo que el back office tiene que proveer (para después)

Abm de productos, grupos de modificadores y sabores activos · reglas de facturación por medio · personas, roles y PIN · configuración de caja (tiempos, tolerancia, denominaciones) · mínimos de stock · revisión de **Novedades de stock** · corrección de fichadas y **reporte de horas** exportable · historial de cierres y auditoría.

### Formato de imágenes (R-23)

Cuadradas 1:1, mínimo 600×600 px, fondo transparente o liso oscuro, producto centrado ocupando ~80%, WebP o JPG hasta ~200 KB. El back office recorta a cuadrado y muestra la vista previa en la caja. En el prototipo, convención por nombre: `prototipo-caja/img/productos/<id>.webp`.
