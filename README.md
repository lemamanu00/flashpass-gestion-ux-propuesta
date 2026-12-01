# FlashPass Gestión · Propuesta UX/UI

Propuesta de mejora de experiencia e interfaz para el **sistema de gestión de FlashPass para locales gastronómicos**, partiendo de la demo pública:

> Demo actual: https://flashpass-team.github.io/flashpass-gestion-demo/vender/

El repo tiene dos cosas:

1. **Un prototipo navegable** (HTML + CSS + JS, sin build ni dependencias) con el rediseño de las tres pantallas que más se usan: **Vender**, **Inicio** y **Caja**.
2. **La documentación del razonamiento**: qué observamos, qué principios seguimos, qué cambiamos y por qué. Está escrita para que el equipo de producto pueda **reconstruir la misma solución por su cuenta**, no solo copiarla.

![Mostrador propuesto](docs/assets/despues/05-ticket-efectivo.png)

---

## Cómo ver el prototipo

```bash
# Opción 1: abrir el archivo directamente
open prototipo/index.html

# Opción 2: servirlo (recomendado, así funcionan bien las fuentes)
npx serve prototipo         # o: python3 -m http.server -d prototipo 8080
```

Rutas: `#/vender` (por defecto), `#/inicio`, `#/caja`. Las demás pantallas del menú muestran un aviso y un link a la demo actual.

**Cosas para probar en Vender**

| Probá | Qué muestra |
|---|---|
| Tocá un combo de **Lo más pedido** | Un vaso armado entra al ticket en 1 toque |
| Tocá **Vaso mediano** y elegí 3 toppings | El configurador cuenta los incluidos y avisa el extra antes de cobrarlo |
| Escribí `cami` o `6183` en **Cliente** | Búsqueda por nombre o teléfono en lugar de un select de 48 nombres |
| Elegí **Efectivo** y un billete | El vuelto se calcula solo |
| **Cobrar** con QR | Pantalla de espera del pago y confirmación con todo lo que el sistema hizo solo |
| Teclas `1`–`9`, `Enter`, `Esc`, `/` | Venta completa sin mouse (compu + comandera) |
| `Ctrl K` / `⌘ K` | Buscador global: pantallas, productos y acciones |
| Tocá tu avatar arriba a la derecha | Cambio de cajero con PIN |
| Achicá la ventana a celular | Barra fija con el total y ticket como hoja deslizable |

---

## Documentación

Leela en orden. Cada documento se apoya en el anterior.

| # | Documento | Para qué sirve |
|---|---|---|
| 01 | [Auditoría de la demo actual](docs/01-auditoria.md) | Qué funciona bien y qué fricciones encontramos, pantalla por pantalla, con capturas |
| 02 | [Principios de diseño](docs/02-principios.md) | Las 6 reglas que guiaron cada decisión. Si dos soluciones compiten, gana la que cumple más principios |
| 03 | [Propuesta, cambio por cambio](docs/03-propuesta.md) | Cada cambio con ID (P1, H2, C1…), el problema que resuelve, el antes/después y el principio que aplica |
| 04 | [Sistema de diseño](docs/04-design-system.md) | Tokens, componentes y reglas de uso para extender la propuesta al resto de las pantallas |
| 05 | [Flujos y métricas](docs/05-flujos-y-metricas.md) | Toques por venta antes y después, y cómo medir si la propuesta funciona |
| 06 | [Ejercicio para el equipo](docs/06-ejercicio-para-el-equipo.md) | Guía para que producto llegue a la solución por su cuenta, con las respuestas escondidas |

## Paquete v2 · Caja física del local (doble pantalla)

Especificación operativa, contrato de datos y decisiones de la caja con pantalla del cliente, PIN por pedido, arqueo ciego, fichado y stock en vivo: **[docs/caja/](docs/caja/README.md)**. Se construye con agentes de Orca siguiendo [AGENTS.md](AGENTS.md) y [orca/](orca/README.md). Donde contradice a la v1, gana la v2.

## Resumen en 30 segundos

El producto ya resuelve lo difícil: la venta baja stock por receta, factura en ARCA, concilia Mercado Pago y genera el asiento contable sin que nadie cargue nada. **La interfaz no lo aprovecha**: el mostrador se ve y se usa como una pantalla de administración.

La propuesta separa los dos trabajos que hoy comparten la misma interfaz:

- **El mostrador** (cajero, con gente en la fila): menos pasos, todo a un toque, nada que leer, feedback inmediato.
- **La gestión** (dueño o encargado, con tiempo): primero lo que hay que resolver, ordenado por plata en juego, con números que se entienden sin interpretar.

| | Demo actual | Propuesta |
|---|---|---|
| Toques para vender el combo más pedido con QR | 8 | **2** |
| Toques para vender un vaso armado (otro sabor, 2 toppings) con QR | 9 | **6** |
| Elegir un cliente | Scroll en un select de 48 nombres | Escribir 3 letras o 3 números |
| Vuelto en efectivo | Hay que tipear con cuánto paga | Se toca el billete y aparece el vuelto |
| Inicio el día 1 del mes | Resultado del mes **-$ 1.650.000** en rojo | Explica que es el alquiler y cuánto falta vender para cubrirlo |

## Estructura del repo

```
.
├── README.md
├── docs/
│   ├── 01-auditoria.md
│   ├── 02-principios.md
│   ├── 03-propuesta.md
│   ├── 04-design-system.md
│   ├── 05-flujos-y-metricas.md
│   ├── 06-ejercicio-para-el-equipo.md
│   └── assets/
│       ├── antes/      # capturas de la demo actual
│       └── despues/    # capturas del prototipo
└── prototipo/
    ├── index.html
    ├── styles.css      # tokens + componentes (ver docs/04)
    └── app.js          # datos, render y eventos. Los comentarios P1…P12 enlazan con docs/03
```

## Alcance y límites

- Es una **propuesta visual y de interacción**, no código de producción. El prototipo no tiene backend: ARCA, Mercado Pago, la Point y el stock están simulados, igual que en la demo original.
- Se rediseñaron **Vender, Inicio y Caja** en profundidad. Para Stock, Proveedores, Comprobantes, Facturación, Contabilidad, Clientes y Equipo, la auditoría lista los problemas y el sistema de diseño define cómo aplicarles los mismos patrones.
- Los datos (local, productos, precios, clientes, equipo, cierres) son los mismos de la demo pública para que la comparación sea directa. Algunos valores que la demo no tiene son **ilustrativos** y están para mostrar el patrón: cierre de noviembre, proyección del mes, monto del pedido sugerido, monto de las 2 ventas sin factura y porcentajes de lo más vendido.
