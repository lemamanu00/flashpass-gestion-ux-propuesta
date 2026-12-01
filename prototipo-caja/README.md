# Prototipo de la caja (v2)

Prototipo navegable de la **caja de un local gastronómico** (piloto: Nube Frozen Yogurt) con **doble pantalla**: cajero táctil + cliente que solo mira. HTML + CSS + JavaScript con módulos ES, **sin build ni dependencias**. ARCA, Mercado Pago, Clover, impresora y stock están **simulados**.

Especificación: [`docs/caja/`](../docs/caja/README.md) · Reglas para agentes: [`AGENTS.md`](../AGENTS.md).

## Cómo levantarlo

```sh
python3 -m http.server -d prototipo-caja 8080
```

Abrí <http://localhost:8080/> y usá los dos botones (cada pantalla en una ventana nueva), o directo:

- Cajero: <http://localhost:8080/caja.html>
- Cliente: <http://localhost:8080/cliente.html>

Las dos ventanas tienen que ser **del mismo navegador** (se hablan por `BroadcastChannel("flashpass-caja")`). Para dos monitores: arrastrá la del cliente al segundo monitor y `F11`.

> Los módulos ES no cargan con `file://`: hace falta el servidor.
> `css/v1-styles.css` es un **enlace simbólico** a `../../prototipo/styles.css` (tokens de la v1, sin duplicarlos). Python lo sigue; si copiás la carpeta a otro lado, copiá también esa carpeta `prototipo/`.

## PIN de prueba

| Persona | Rol | PIN |
|---|---|---|
| Sofía Herrera | personal | `4821` |
| Martín Díaz | personal | `5307` |
| Lucía Benítez | **encargada** | `9164` |
| Tomás Acosta | personal | `2648` |

Los PIN no se muestran en la interfaz. Con la caja cerrada (estado inicial) el PIN para vender no funciona (R-05): abrí la caja primero (fondo del último cierre: **$ 30.200**) o usá el atajo de abajo.

## Cómo forzar errores y arrancar rápido (panel de simulación)

`F2` o **5 toques seguidos en el logo** abren el panel. Ahí:

- **Pago rechazado** · **ARCA no responde** · **Impresora sin papel** · **Sin internet** (R-14, F-08).
- **Sabores de sorbet del mes**: activar *Frutos rojos* / *Limón* para probar 1 sabor (viene elegido) vs. varios.
- **Entrar: Sofía / Martín / Lucía / Tomás**: abre la caja (si está cerrada), ficha a todos y entra a vender.
- **Reiniciar datos del piloto**: borra el `localStorage` y vuelve al estado inicial.

El estado se guarda en `localStorage` (clave `flashpass-caja:estado`) y sobrevive a recargas.

Datos de stock sembrados: **Frutillas en 0** (probar F-05), **Arándanos**, **Agua con gas** y **Vaso grande** bajo el mínimo.

## Probar desde la consola

En `caja.html` quedan `store`, `canal` y `ctx` en `window`:

```js
store.acciones.demo.abrirCajaYEntrar("sofia");
const { itemId } = store.acciones.pedido.agregarProducto("vaso-mediano");
store.acciones.pedido.elegirOpcion(itemId, "base", "mixto");          // sabor de sorbet: viene elegido si hay uno solo activo
store.acciones.pedido.elegirOpcion(itemId, "toppings", "granola");
store.acciones.pedido.cerrarItem(itemId);
store.acciones.pago.iniciarCobro();
store.acciones.pago.registrarEfectivo({ recibido: 10000 });
canal.ultimo();                                                        // último evento mandado al cliente
```

La ventana del cliente recibe los eventos de §3 del contrato **solos**: el store deriva el evento que corresponde en cada cambio (`espera`, `pedido`, `pago`, `gracias`) y **no manda nada al bloquearse** (R-02).

## Estructura

```
prototipo-caja/
├── index.html · caja.html · cliente.html
├── css/
│   ├── base.css            tokens v1 + layout + componentes compartidos (T0)
│   ├── v1-styles.css       → ../../prototipo/styles.css (enlace simbólico)
│   └── modulos/            un css por módulo (cada dueño toca el suyo)
└── js/
    ├── app.js              arranque: monta cabecera, simulación y módulos
    ├── contrato.js         tipos (JSDoc) y constantes del contrato
    ├── datos.js            datos del piloto (catálogo, insumos, personas, config, promos)
    ├── calculos.js         cálculos puros (R-08, disponibilidad, vistas, eventos al cliente, F-03)
    ├── estado.js           store único + acciones
    ├── canal.js            BroadcastChannel + handshake sync
    ├── formato.js          es-AR: plata, decimales, fechas, horas
    ├── componentes/        tecladoNumerico, boton, hoja, aviso, autorizarEncargado, conteoBilletes (+ dom, iconos)
    └── modulos/<pin|turno|armado|stock|cobro|cliente>/index.js
```

## Cómo se conectan los módulos

Cada módulo exporta `montar(contenedor, ctx)`. `ctx = { store, canal, componentes, datos, formato, contrato, pantalla, slots }` (en la pantalla del cliente `store` es `null`: solo escucha el canal, R-03).

| Módulo | Contenedor | Otros lugares (`ctx.slots`) | Paneles que escucha (`store.get().ui.panel`) |
|---|---|---|---|
| `pin` (T1) | `#modulo-pin` (pantalla completa con `ui.pantalla = "pin"`) | `cabAvisoBloqueo` | `fichar` |
| `turno` (T1) | `#modulo-turno` | `cabEquipos` | `caja` |
| `armado` (T2) | `#col-armado` | `catalogo` (`#col-catalogo`) | — |
| `stock` (T2) | `#modulo-stock` | `cabStock` | `stock` |
| `cobro` (T3) | `#col-ticket` | `cobro` (`#col-cobro`, S-03/S-04/S-05), `cabEspera` | `espera`, `historial`, `cajon` |

- `body[data-ui]` refleja `ui.pantalla` (`pin`, `venta`, `cobro`, `esperando`, `confirmacion`): el CSS muestra `#col-armado` en `venta` y `#col-cobro` al cobrar. El catálogo queda `inert` mientras se cobra.
- La cabecera (operador, #pedido, menú, bloquear) la pinta T0. El menú abre paneles con `store.acciones.ui.abrirPanel("caja" | "historial" | "cajon" | "fichar")`; `ui.abrirPanel("stock" | "espera")` lo usan los chips de la cabecera.
- Si un módulo falla al montar, `app.js` lo informa en su contenedor y los demás siguen andando.

## API del store

`store.get()` (estado congelado) · `store.suscribir(fn(estado, anterior))` · `store.escuchar("aviso", fn)` · `store.sel.*` (selectores: `pedidoActual`, `totales`, `vistaItem`, `incluidosInfo`, `puedeCerrarItem`, `disponibilidad`, `insumosAtencion`, `equipos`, `segundosParaBloqueo`, `efectivoEsperado`, `resumenTurno`…, ver `calculos.js`).

Las acciones devuelven `{ ok:true, … }` o `{ ok:false, motivo, … }` y **no cambian nada** si fallan.

| Área | Acciones |
|---|---|
| `sesion` | `verificarPin(pin, {rol})` · `entrar(personaId)` · `tomarPedido(id)` · `empezarNuevo()` · `bloquear()` |
| `ui` | `irA(pantalla)` · `abrirPanel(p)` · `cerrarPanel()` · `alternarSimulacion()` |
| `pedido` | `nuevo` · `agregarProducto(id, {verificado})` · `agregarArmado(id, mods)` · `repetirUltimo` · `elegirOpcion` · `quitarUnidad` · `cambiarProducto` · `setNota` · `cerrarItem` · `reabrirItem` · `setCantidad` · `quitarItem` · `vaciar` · `deshacer` · `ponerEnEspera` · `retomar` · `descartarEnEspera` · `setDescuento` · `quitarDescuento` |
| `pago` | `iniciarCobro` · `volverAlPedido` · `elegirMedio` · `elegirTerminal` · `setFacturar` · `setFacturaA` · `setCuit` · `setRecibido` · `registrarEfectivo` · `iniciarElectronico` · `aprobarPendiente` · `cancelarPendiente` · `cerrarConfirmacion` |
| `facturacion` | `consultarCuit` · `reintentar(pedidoId)` · `reintentarCola` |
| `impresion` | `reimprimir(id, {autorizadoPor})` · `imprimirPendientes` |
| `venta` | `anular(pedidoId, {motivo, autorizadoPor, itemIds})` |
| `caja` | `abrir` · `registrarMovimiento` · `abrirCajon` · `declararArqueo` · `justificarArqueo` · `corregirArqueo` · `cerrar` |
| `fichada` | `fichar` · `invertirUltima` · `corregir` |
| `stock` | `declararSinStock` · `corregir` · `reactivar` |
| `auditoria` | `registrar` |
| `sim` / `demo` | `set(flag, valor)` · `setOpcionActiva` · `reiniciar` · `abrirCajaYEntrar(personaId)` |

Notas de comportamiento:

- **R-08**: los incluidos se reparten por orden de elección; las unidades pueden repetir `opcionId` en entradas separadas del ítem (sumar un topping ya elegido después de otro). Usá `sel.unidadesDe(item, grupoId, opcionId)` para el `− n +`.
- **F-05**: `agregarProducto` / `elegirOpcion` devuelven `requiere_verificacion` (con `insumoIds`) si el sistema marca 0; repetir con `{verificado:true}` = *Hay, agregar*. *No hay* = `stock.declararSinStock(insumoId)`.
- **F-03 / R-13**: `sel.segundosParaBloqueo()` devuelve los segundos de inactividad que corresponden **o `null`** (bloqueada, esperando pago externo, confirmación).
- **R-15**: `sel.efectivoEsperado()` existe pero **no se muestra antes de declarar**; `caja.declararArqueo` lo revela en el `arqueo` que devuelve.
- **R-01**: las acciones restringidas piden `autorizadoPor` y verifican que sea encargado. Pedí el PIN con `componentes.autorizarEncargado({ titulo, detalle })` (devuelve `{id, nombre}` o `null`).
- Todo queda en `estado.auditoria` (R-19).
