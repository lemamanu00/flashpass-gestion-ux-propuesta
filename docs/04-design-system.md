# 04 · Sistema de diseño

La base visual de la demo se mantiene. Lo que se agrega es **una capa de reglas**: cuándo usar cada color, qué tamaño mínimo tiene cada control según el modo, y qué componentes resuelven los patrones repetidos.

Todo está implementado en [`prototipo/styles.css`](../prototipo/styles.css) como variables CSS.

---

## 1. Tokens

### Color: superficies y texto (heredados de la demo)

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#050814` | Fondo de la app |
| `--card` | `#0e1325` | Tarjetas, panel del ticket |
| `--card-2` | `#141b35` | Hover, superficies dentro de tarjetas, pie del ticket |
| `--card-3` | `#1b2344` | Hover sobre `card-2`, pistas de barras |
| `--line` | `#ffffff14` | Bordes y divisores |
| `--line-strong` | `#b599ff4d` | Borde en hover/foco, bordes de elementos destacados |
| `--fg` | `#f1f2f8` | Texto principal |
| `--muted` | `#9aa1b8` | Texto secundario |
| `--muted-2` | `#7d84a3` (antes `#686f8d`) | Texto terciario, etiquetas de grupo. **Se aclara** porque el valor original da 3,7:1 sobre `--card` y no llega al mínimo AA (4,5:1) para texto chico |

### Color: marca

| Token | Valor | Uso |
|---|---|---|
| `--violet` | `#5200ff` | **Una sola acción primaria por zona** (Cobrar, Agregar, Armar pedido) y selección activa |
| `--violet-200` | `#b599ff` | Links, foco, barras de datos |
| `--violet-soft` | `#5200ff26` | Fondo de elementos seleccionados |
| `--magenta` | `#e0218a` | Solo marca (logo) y etiqueta VIP |

### Color: estados (nuevo: regla estricta)

| Token | Valor | Uso **permitido** | Uso **prohibido** |
|---|---|---|---|
| `--ok` | `#22c55e` | Confirmado, cuadra, vuelto, paso completo | Decorar KPIs que no subieron |
| `--warn` | `#f59e0b` | Requiere atención pronto (queda poco, extra cobrado, pendiente) | Errores |
| `--bad` | `#ef4444` | Algo está mal **y** requiere acción (falta plata, stock agotado) | Números negativos esperables (gastos al inicio de mes) |
| `--info` | `#38bdf8` | Explicaciones y contexto, esperas | Estados de error |

> **Regla:** si un número en rojo no tiene un botón al lado para resolverlo, probablemente no debería ser rojo.

### Espaciado, radios y tamaños

| Token | Valor | |
|---|---|---|
| `--s-1` … `--s-8` | 4, 8, 12, 16, 20, 24, 32 px | Escala de 4 px |
| `--r-sm` / `--r-md` / `--r-lg` / `--r-xl` | 8 / 12 / 16 / 20 px | Botones / tarjetas de producto / tarjetas / diálogos |
| `--touch` | **48 px** | Mínimo de cualquier control en modo mostrador |
| `--touch-lg` | **64 px** | Acción principal del mostrador (Cobrar, Agregar) |

### Tipografía

Geist (texto) y Geist Mono (atajos, códigos). Todos los números con `font-variant-numeric: tabular-nums` para que las columnas de plata alineen.

| Rol | Tamaño / peso |
|---|---|
| Total del ticket | 32 / 700 |
| Título de página | 28 / 600 |
| KPI | 28 / 600 (22 en celular) |
| Nombre de producto | 16 / 600 |
| Texto | 15 / 400 |
| Secundario | 13 / 400 |
| Etiqueta de sección | 13 / 600, mayúsculas, `letter-spacing .08em` |

### Formato de números (es-AR, sin excepciones)

- Plata: `$ 19.200` (espacio después del signo, punto de miles, sin decimales en el mostrador).
- Decimales: coma (`1,5 kg`). **Nunca** `1.5` en ningún lado, incluidos los inputs.
- Millones en KPIs de tendencia: `$ 14,2 M`. En montos exactos (deuda, alquiler), el número completo.
- Fechas: “Martes 1 de diciembre” en encabezados, `30/11` en tablas. Sin abreviar días en textos (“martes”, no “mar”).

---

## 2. Modos de densidad

| | Mostrador | Gestión |
|---|---|---|
| Pantallas | Vender, cobro, PIN, cierre de caja | Resumen, Stock, Proveedores, Comprobantes, Facturación, Contabilidad, Clientes, Equipo |
| Control mínimo | 48 px | 40 px |
| Acción principal | 64 px, ancho completo | 40 px |
| Menú lateral | Íconos (72 px) | Completo (232 px) |
| Texto explicativo | Ninguno | Solo en estados vacíos y notas contextuales |
| Atajos de teclado | Visibles | Solo `Ctrl K` |

---

## 3. Componentes

Cada componente tiene una clase en `styles.css`.

| Componente | Clase | Cuándo usarlo | Reglas |
|---|---|---|---|
| **Botón** | `.btn`, `.btn.primary`, `.btn.ghost`, `.btn.lg` | Acciones | Un solo `.primary` visible por zona. El texto dice el resultado (“Cobrar $ 19.200 · Efectivo”), no la mecánica (“Confirmar”). |
| **Tarjeta de producto** | `.tile` | Catálogo del mostrador | Nombre, detalle, precio. Atajo arriba a la derecha. Mínimo 168×112. |
| **Combo rápido** | `.quick-item` | Ítems armados de un toque | Borde punteado para distinguirlos de productos “base”. Máximo 4. |
| **Opción seleccionable** | `.opt` + `aria-pressed` | Sabores, toppings | Check violeta arriba a la derecha cuando está activa. Etiquetas de estado (“Queda poco”, “+ $ 1.200”) debajo del nombre. |
| **Encabezado de paso** | `.step-h` | Configuradores de varios pasos | Número → check verde al completar. Contador alineado a la derecha. |
| **Línea de ticket** | `.line` | Ítems del ticket | Nombre + sabor, detalle de toppings, precio. Cantidad con − / +; con 1 unidad el − es un tacho. |
| **Selector de pago** | `.pay` + `role="radiogroup"` | Medios de pago | Siempre uno preseleccionado. |
| **Vuelto** | `.change`, `.change.short` | Efectivo | Verde si hay vuelto, rojo si falta. |
| **Interruptor** | `.toggle` + `.switch` | Opciones sí/no (Factura A) | Reemplaza checkboxes en el mostrador. |
| **Búsqueda con sugerencias** | `.combo` + `.suggest` | Elegir entre muchos (clientes, proveedores) | Reemplaza `<select>` con más de 7 opciones. Muestra un dato distintivo (teléfono, CUIT). Última opción: crear. |
| **Chip** | `.chip`, `.dot` | Estado global, persona activa, caja | En la barra superior. |
| **KPI** | `.kpi` | Números clave | Etiqueta, valor, **siempre** una línea de contexto. |
| **Fila de bandeja** | `.inbox-row` + `.ic.{bad,warn,info}` | Tareas pendientes | Ícono de severidad, qué pasa + por qué, impacto en plata, un botón. |
| **Nota** | `.note` | Explicar un número que puede malinterpretarse | Azul (`--info`), nunca rojo. |
| **Barras horizontales** | `.meter` | Rankings (lo más vendido, sabores, cobros por medio) | Porcentaje alineado a la derecha. |
| **Confirmación** | `.done`, `.checks` | Después de una acción con efectos automáticos | Lista corta de lo que pasó, cada ítem con check. |
| **Paleta de comandos** | `.palette` | Navegación global | `Ctrl K`. Flechas + `Enter`. |
| **Teclado de PIN** | `.pin`, `.keypad` | Identificación | 4 dígitos, sin botón de confirmar (se valida solo al cuarto). |
| **Toast** | `.toast` | Confirmaciones livianas (“Agua mineral agregado”) | 2 segundos, `role="status"`, nunca para errores. |

---

## 4. Accesibilidad (mínimos)

- Contraste AA (≥ 4,5:1) para todo texto. Medido: `--fg` sobre `--card-3` 13,7:1 · `--muted` sobre `--card` 7,2:1 · `--muted-2` corregido sobre `--card` 5,0:1 · blanco sobre `--violet` 7,5:1 · `--warn` sobre `--card` 8,6:1 · `--bad` sobre `--card` 4,9:1.
- Toda selección usa `aria-pressed` o `aria-checked`, no solo color. Los seleccionados además tienen check.
- Foco visible con `--violet-200` en todos los controles (`:focus-visible`).
- Los estados de color siempre tienen texto (“Cuadra”, “Faltan $ 600”, “Queda poco”).
- `prefers-reduced-motion` desactiva animaciones.
- La confirmación de venta usa `aria-live="polite"`; los toasts `role="status"`.

## 5. Movimiento

- Una sola curva: `cubic-bezier(.2, .8, .2, 1)`.
- 150 ms para hover y presión (`transform: scale(.98)` al tocar).
- 200–250 ms para paneles que entran (configurador, hoja del ticket, confirmación).
- Nada de animaciones que demoren la siguiente acción del cajero.

➡️ Siguiente: [05 · Flujos y métricas](05-flujos-y-metricas.md)
