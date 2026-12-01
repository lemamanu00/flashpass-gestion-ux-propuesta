# 01 · Auditoría de la demo actual

> Demo analizada: https://flashpass-team.github.io/flashpass-gestion-demo/ (relevada el 01/12/2026, escritorio 1440×900 y celular 390×844).
> Las capturas están en [`assets/antes/`](assets/antes/).

## Cómo se hizo

1. Recorrimos las 11 pantallas del menú y extrajimos su contenido.
2. Hicimos ventas completas de punta a punta (vaso con sabor y toppings, cobro con QR y con efectivo) contando cada toque.
3. Miramos cada pantalla desde dos personas distintas (ver abajo), porque **el mismo producto lo usan dos personas con trabajos opuestos**.
4. Clasificamos cada hallazgo por severidad:
   - 🔴 **Alta**: hace perder ventas, tiempo en la fila o genera errores de plata.
   - 🟠 **Media**: confunde o obliga a pensar de más, pero se termina la tarea.
   - 🟡 **Baja**: pulido visual o de consistencia.

## Las dos personas

| | **Sofía, cajera** | **Valentina, dueña** |
|---|---|---|
| Dónde usa el sistema | Point de Mercado Pago o compu con comandera, parada en el mostrador | Celular o notebook, fuera del horario pico |
| Con qué presión | Fila de clientes, sábado a la tarde, manos ocupadas | Tiempo para revisar, pero poca paciencia para interpretar números |
| Qué necesita | Cobrar rápido y sin equivocarse | Saber qué tiene que resolver hoy y cómo va el negocio |
| Qué NO necesita | Explicaciones de cómo funciona el sistema, menús de administración | Ver todos los datos con el mismo peso |

**La observación central:** hoy las dos personas usan la misma interfaz, con la misma densidad, el mismo menú y el mismo tono. La pantalla de Vender se ve como una pantalla de administración.

---

## Lo que ya funciona bien (y se mantiene)

Esto no es una lista de cortesía: son decisiones que la propuesta conserva explícitamente.

- ✅ **La promesa del producto es excelente**: una venta baja stock por receta, factura en ARCA, concilia Mercado Pago y genera el asiento. Nadie carga nada dos veces.
- ✅ **Identidad visual sólida**: fondo azul noche, violeta de marca, tipografía Geist. Se ve moderno y confiable. Los tokens se reutilizan tal cual.
- ✅ **Alertas accionables en Inicio**: cada problema trae su botón (“Armar pedido”, “Revisar”, “Reintentar”). Es el patrón correcto; solo falta jerarquía.
- ✅ **Caja: “Solo contás el efectivo”**: separar lo digital (ya conciliado) de lo físico es un acierto enorme de producto.
- ✅ **Confirmación post-venta**: el modal “Venta registrada” muestra el ticket y todo lo que el sistema hizo solo (cobro, factura con CAE, stock descontado, asiento). Comunica el valor del producto en cada venta.
- ✅ **Campo “Paga con / Vuelto”** en efectivo.
- ✅ **Sabor Natural preseleccionado** en los vasos (es el 41% de las ventas).
- ✅ **Aviso “queda poco”** en toppings con stock bajo, dentro del flujo de venta.
- ✅ **Lenguaje rioplatense y claro** (“Tocá un producto para empezar”, “Nadie lo carga a mano”).

---

## Hallazgos por pantalla

### Vender (punto de venta)

![Vender, demo actual](assets/antes/01-vender.png)

| # | Sev. | Hallazgo | Por qué importa |
|---|---|---|---|
| V1 | 🔴 | **El catálogo ocupa ~40% del ancho** y queda un gran espacio vacío. El área tocable de cada producto es chica para lo que la pantalla permite. | En una Point o pantalla táctil, el objetivo de toque grande es velocidad y menos errores. |
| V2 | 🔴 | **Pestañas Vasos / Potes / Extras / Bebidas.** Con 9 productos en total, las pestañas esconden 2/3 del catálogo y suman un toque cada vez que el pedido mezcla categorías (vaso + agua). | Toque extra en un porcentaje alto de tickets. Las pestañas tienen sentido con 50+ productos, no con 9. |
| V3 | 🟠 | **Texto explicativo de marketing** arriba del POS (“Cada venta baja el stock según la receta, se factura en ARCA…”) y nota de precios abajo. | El cajero lo lee una vez y después es ruido permanente. Empuja el contenido útil hacia abajo, sobre todo en celular. |
| V4 | 🔴 | **Cajero como `<select>` editable.** Cualquiera puede cambiar a nombre de quién quedan las ventas, sin verificación. | Rompe la trazabilidad de diferencias de caja y anulaciones, que el sistema después reporta por persona en Equipo. |
| V5 | 🔴 | **Cliente como `<select>` nativo con 48 nombres** (y creciendo), con nombres repetidos (“Joaquín Flores” ×2, “Julieta Flores” ×2). | Imposible de usar con la fila esperando: el cajero no lo va a usar, y la fidelización (28% de ventas identificadas) no crece. |
| V6 | 🟠 | **El armado del vaso es un modal** que tapa el ticket. | Se pierde de vista el total y lo que ya se cargó. |
| V7 | 🟠 | **El contador de toppings no es visible**: el encabezado dice “2 incluidos, cada extra $ 1.200”, pero no cuántos llevás elegidos ni cuándo el próximo empieza a cobrarse. El extra se descubre en el total. | Genera discusiones con el cliente al cobrar (“¿por qué $ 9.100?”). |
| V8 | 🔴 | **Cobrar es un segundo modal** con 5 medios sin preselección, y el botón cambia de texto según el medio (“Mostrar QR”, “Confirmar cobro”). | Un toque extra en cada venta, más una decisión que casi siempre es la misma (QR). |
| V9 | 🟠 | **Vuelto con teclado numérico**: hay que tipear el monto con el que paga. | En una pantalla táctil tipear es lento. Los billetes posibles son predecibles. |
| V10 | 🟠 | **“Nueva venta” es un paso obligatorio** después de cada cobro. | Un toque más por venta, en el momento de más presión (el siguiente cliente ya está pidiendo). |
| V11 | 🟠 | **Sin atajos para lo frecuente**: no hay combos, favoritos ni “repetir”. Cada vaso se arma desde cero. | El top 4 de combinaciones cubre gran parte de las ventas. |
| V12 | 🟡 | **Sin atajos de teclado** pese a que se ofrece “en una compu con comandera”. | Con teclado, un cajero entrenado vende sin mouse. |
| V13 | 🟠 | **En celular**, el ticket y el botón Cobrar quedan debajo de todo el catálogo. | Hay que scrollear para ver el total y cobrar. |

![Modal de producto](assets/antes/02-modal-producto.png)
![Modal de cobro](assets/antes/04-modal-cobro.png)
![Celular](assets/antes/07-mobile-vender.png)

### Inicio

![Inicio, demo actual](assets/antes/05-inicio.png)

| # | Sev. | Hallazgo | Por qué importa |
|---|---|---|---|
| H1 | 🔴 | **“Resultado del mes: -$ 1.650.000” en rojo grande** el día 1 del mes. Es el alquiler cargado contra ventas en cero. | Alarma falsa en el lugar más visible. Erosiona la confianza en los números. |
| H2 | 🟠 | **Las 3 alertas tienen el mismo peso visual** y no dicen cuánta plata hay en juego. | La dueña no sabe por dónde empezar. |
| H3 | 🟠 | **“▲ 0% vs. el mar pasado a esta hora”**: “mar” es ambiguo (¿martes? ¿mar?) y un 0% en verde con flecha para arriba no informa nada. | Abreviaturas y deltas sin sentido le quitan credibilidad al dato. |
| H4 | 🟠 | **Bloques vacíos sin estado vacío**: “Lo más vendido del mes” muestra solo encabezados; “Sabores del mes” muestra 0% en todo; “Cobros de hoy” cinco $ 0. | Un dashboard vacío parece roto. Cuando el mes recién empieza conviene mostrar el mes anterior. |
| H5 | 🟡 | **El gráfico de 14 días no tiene eje ni valores**, y el día de hoy (en curso) se dibuja igual que los días cerrados. | Se ve “una caída” que en realidad es un día que recién empieza. |
| H6 | 🟡 | **Información repetida**: el resultado del mes aparece en un KPI arriba y en un bloque completo abajo. | Ocupa espacio que podría ir a lo accionable. |

### Caja

![Caja, demo actual](assets/antes/06-caja.png)

| # | Sev. | Hallazgo | Por qué importa |
|---|---|---|---|
| C1 | 🟠 | **El cierre pide un monto total contado.** El cajero suma de cabeza billetes de varias denominaciones. | Fuente directa de las diferencias de caja que después se ven en el historial (“Faltan $ 600”). |
| C2 | 🟡 | **Historial de 14 cierres con el mismo peso visual**, aunque 12 cuadran. | Lo relevante (las 2 diferencias) se pierde. |
| C3 | 🟡 | **Tabla de cobros por medio de pago con 5 filas en $ 0** al abrir. | Ruido. |

### Resto de las pantallas (no rediseñadas en el prototipo)

| Pantalla | Sev. | Hallazgo principal | Patrón que aplica (ver docs/03) |
|---|---|---|---|
| Ventas | 🟠 | Filtros de período y medio de pago como dos filas de botones; el banner de “2 ventas sin factura” compite con los KPIs. | Bandeja “Para resolver” + filtros en una sola barra |
| Stock | 🟠 | El “Mínimo” de cada insumo es un input numérico con flechitas dentro de la tabla de consulta: se puede cambiar sin querer al scrollear o tocar. Además usa punto decimal (“1.5”, “0.8”) mientras el resto de la tabla usa coma (“1,5 kg”). “Merma” se repite como texto en las 23 filas. Las pestañas mezclan consulta (Insumos, Movimientos) con tareas (Pedido sugerido, Conteo). | Separar *consultar* de *editar*; formato numérico es-AR único; acciones por fila como ícono con tooltip |
| Stock → Recetas | 🟡 | Los precios se editan inline en la tabla, sin confirmación, y “se usan en la próxima venta”. | Cambios de precio con confirmación y registro de quién lo cambió |
| Proveedores | 🟡 | Antigüedad de saldos con 4 columnas casi siempre en “—”. | Mostrar columnas solo si tienen datos; resumen arriba |
| Comprobantes | 🟡 | Muy buen flujo (foto + IA). El texto introductorio es largo. | Quitar texto explicativo permanente (como V3) |
| Facturación | 🟡 | Botón “PDF” en cada fila como texto suelto. | Acciones por fila consistentes |
| Contabilidad | 🟠 | Estado de resultados con “0%” en la columna “% ventas” para todos los gastos (división por cero el día 1). | Igual que H1: no mostrar porcentajes sobre base cero |
| Clientes | 🟡 | “Vinieron en 30 días: 48” igual al total de clientes: el KPI no discrimina. | KPIs que cambian con el comportamiento |
| Equipo | 🟡 | Matriz de permisos con íconos sin texto alternativo en la lectura. | Accesibilidad (ver docs/04) |

### Navegación y sistema

| # | Sev. | Hallazgo |
|---|---|---|
| N1 | 🟠 | **11 ítems de menú en 4 grupos** (“Local”, “Stock y compras”, “Administración”, “Personas”) siempre visibles, también en el POS. El grupo “Local” mezcla Inicio (gestión) con Vender/Caja/Ventas (mostrador). |
| N2 | 🟠 | **Etiquetas de producto interno** en cada pantalla (“FLASHPOS”, “NUMIO”, “CRM FLASHPASS”, “FLASHPASS FACTURACIÓN”). Para el usuario es un solo producto; las marcas internas agregan ruido. |
| N3 | 🟡 | **Dos indicadores de conexión** (“ARCA conectado”, “Mercado Pago”) siempre visibles cuando todo está bien. |
| N4 | 🟡 | **Sin buscador global.** Para ir a una pantalla o hacer una acción hay que conocer el menú. |
| N5 | 🟡 | **Avatar “VR”** (Valentina, la dueña) arriba a la derecha mientras cobra Sofía. ¿Quién está usando el sistema? |

---

## Síntesis: los 4 problemas de fondo

Todos los hallazgos de arriba se agrupan en cuatro causas. Si el equipo resuelve estas cuatro, los detalles salen solos.

1. **Una sola interfaz para dos trabajos distintos.** El mostrador necesita velocidad; la gestión necesita jerarquía. Hoy los dos tienen el mismo menú, la misma densidad y el mismo texto explicativo. → V1, V3, V4, N1, N5
2. **Demasiados pasos y modales para la tarea más frecuente.** Vender es lo que más se hace en el día y pasa por dos modales y una confirmación. → V2, V6, V8, V10, V11
3. **Controles de escritorio en un contexto táctil y apurado.** Selects nativos, inputs numéricos y objetivos chicos en una Point. → V5, V9, V13, C1
4. **Números sin contexto.** Datos correctos que se leen mal: rojos falsos, deltas vacíos, porcentajes sobre cero, bloques vacíos. → H1, H3, H4, H5

➡️ Siguiente: [02 · Principios de diseño](02-principios.md)
