# 03 · Propuesta, cambio por cambio

Cada cambio tiene un ID que también aparece como comentario en el código del prototipo (`prototipo/app.js`), para ir del documento al código y al revés.

**Formato de cada cambio:** problema que resuelve (con el ID de la [auditoría](01-auditoria.md)) → qué cambia → por qué así y no de otra forma → principio que aplica ([02](02-principios.md)).

Marcas: **🆕 backend** = necesita algo nuevo del lado del servidor (chico). Sin marca = solo interfaz.

---

## A. Sistema y navegación

### N-1 · Menú reorganizado por trabajo, no por módulo
**Resuelve:** N1, N2 · **Principio:** 1

| Antes | Después |
|---|---|
| Local · Stock y compras · Administración · Personas | **Mostrador** (Vender, Caja, Ventas) · **Mi negocio** (Resumen, Stock, Proveedores, Comprobantes) · **Números** (Facturación, Contabilidad) · **Personas** (Clientes, Equipo) |

- “Inicio” pasa a llamarse **Resumen** y se va de “Local” a “Mi negocio”: es una pantalla de la dueña, no del mostrador.
- Se quitan las etiquetas de producto interno (FLASHPOS, NUMIO, CRM FLASHPASS) de los encabezados. Si hace falta comunicar módulos para vender planes, va en Configuración, no en cada pantalla.

**¿Por qué no un menú por rol?** Porque los permisos ya existen (ver Equipo). El menú agrupado por trabajo funciona igual para todos los roles y el permiso decide qué ítems aparecen.

### P1 · Modo mostrador: el menú se reduce a íconos en Vender
**Resuelve:** V1, V3, N1 · **Principio:** 1, 2

En la pantalla Vender el menú lateral se colapsa a una columna de íconos (72 px) y el catálogo gana todo ese ancho. Se elimina el texto explicativo (“Cada venta baja el stock…”) y la nota de precios.

![Vender propuesto](assets/despues/01-vender-vacio.png)

**¿Por qué no ocultar el menú del todo?** El encargado usa la misma terminal para ir a Caja o Stock entre ventas. Los íconos mantienen esa salida a un toque sin robar espacio.

### P9 · Un solo indicador de conexiones
**Resuelve:** N3 · **Principio:** 6

“ARCA conectado” + “Mercado Pago” → un único chip **“Todo conectado”** con punto verde. Si algo falla, el chip cambia a ámbar y nombra el servicio caído (“ARCA sin respuesta · reintentando”). El detalle de cada conexión va en el tooltip.

### P11 · Buscador global (`Ctrl K` / `⌘ K`)
**Resuelve:** N4 · **Principio:** 2

Un buscador que encuentra pantallas (“Ir a Stock”), productos (“Vender Pote ½ kg”) y acciones (“Registrar merma”, “Cerrar caja”). Es la forma más rápida de navegar para quien ya conoce el sistema, y no le quita nada a quien no lo usa.

![Buscador](assets/despues/09-paleta.png)

---

## B. Vender (mostrador)

### P2 · Cambio de cajero con PIN
**Resuelve:** V4, N5 · **Principio:** 1 · **🆕 backend** (PIN de 4 dígitos por persona)

El `<select>` de cajero desaparece. Arriba a la derecha queda un chip con el avatar y el nombre de quien cobra. Tocándolo se abre un selector de personas y un teclado de PIN.

![PIN](assets/despues/08-pin.png)

**¿Por qué?** Equipo ya reporta diferencias de caja y anulaciones por persona. Sin verificación, esos reportes no valen. Además el avatar “VR” de la dueña dejaba de tener sentido mientras cobra Sofía.

### P3 · Catálogo completo, sin pestañas
**Resuelve:** V1, V2 · **Principio:** 2, 4

Los 9 productos se ven a la vez, agrupados en secciones con título (“Vasos”, “Potes para llevar”, “Bebidas y extras”). Tarjetas más grandes (mínimo 168 px de ancho, 112 px de alto) y cada una con su número de atajo (1–9).

**¿Y cuando haya 40 productos?** Las secciones se mantienen y se agrega el buscador (P11) más un filtro de secciones fijo arriba. Las pestañas tienen sentido recién cuando el catálogo no entra en dos pantallas.

### P4 · “Lo más pedido”: combos armados a un toque
**Resuelve:** V11 · **Principio:** 2 · **🆕 backend** (ranking de combinaciones producto + sabor + toppings del último mes)

Una fila arriba del catálogo con las 4 combinaciones más vendidas, ya armadas: “Mediano natural · Granola, banana · $ 7.900”. Un toque y entra al ticket completo.

**¿Por qué 4?** Entran en una fila en una Point sin scroll horizontal y cubren la mayor parte de la cola larga de un local de este tipo. Se recalculan cada noche; el encargado puede fijar alguno a mano.

### P5 · Configurador en panel, con contador de toppings
**Resuelve:** V6, V7 · **Principio:** 3, 4

El armado del vaso deja de ser un modal: se abre **en el lugar del catálogo**, y el ticket queda visible a la derecha.

- **Paso 1 · Sabor**, con Natural preseleccionado (se mantiene de la demo).
- **Paso 2 · Toppings**, con un contador **“2 de 2 incluidos”**. Cuando ya están cubiertos los incluidos, cada topping restante muestra **“+ $ 1.200”** antes de tocarlo. Si se pasa, el contador lo dice en ámbar: “3 de 2 incluidos · +1 extra ($ 1.200)”.
- El botón dice exactamente qué va a pasar: **“Agregar al ticket · $ 9.100”**.
- Cada paso completo se marca con un check verde.
- Las líneas del ticket tienen **Editar**, que reabre el configurador con lo elegido.

| Antes | Después |
|---|---|
| ![Modal antes](assets/antes/02-modal-producto.png) | ![Configurador después](assets/despues/03-configurador-extra.png) |

**¿Por qué no un modal más lindo?** Porque el problema no es estético: el modal tapa el total. Con el panel, el cajero ve en todo momento cuánto lleva cobrado.

### P6 · Cliente: búsqueda por nombre o teléfono
**Resuelve:** V5 · **Principio:** 4

El `<select>` de 48 nombres se reemplaza por un campo de búsqueda. Con 3 letras del nombre o 3 dígitos del teléfono aparecen hasta 5 resultados, con el teléfono para distinguir homónimos y la marca VIP. `Enter` elige el primero. Si no existe, la última opción es **“Crear cliente ‘…’”** ahí mismo.

Una vez elegido, se muestra como tarjeta con nombre, teléfono y puntos acumulados.

![Búsqueda de cliente](assets/despues/04-cliente-busqueda.png)

### P7 · Cobro en el mismo panel, con QR preseleccionado y billetes sugeridos
**Resuelve:** V8, V9 · **Principio:** 2, 3, 4

El modal de cobro desaparece. Los medios de pago son una fila de 5 botones dentro del ticket, **con QR Mercado Pago preseleccionado**. El botón principal dice todo: **“Cobrar $ 19.200 · Efectivo”**.

- **Efectivo:** aparecen 4 botones de monto (“Justo”, “$ 20.000”, “$ 30.000”, “$ 40.000”) calculados a partir del total. Al tocar uno, el vuelto aparece en verde. Si el monto no alcanza, aparece “Falta” en rojo y no deja cobrar.
- **Factura A:** un interruptor que, al prenderse, muestra el campo CUIT.
- **QR:** al cobrar, el ticket muestra el QR y “Esperando el pago”, y se cierra solo cuando entra la confirmación de Mercado Pago.

| Antes | Después |
|---|---|
| ![Cobro antes](assets/antes/04b-modal-cobro-efectivo.png) | ![Cobro después](assets/despues/05-ticket-efectivo.png) |

**¿Por qué QR por defecto?** Es el medio dominante en un local de Palermo y el que se concilia solo. Si los datos del local dicen otra cosa, el default es **el medio más usado de los últimos 30 días**, no un valor fijo.

**¿Por qué no un teclado numérico para el efectivo?** Porque los billetes posibles son predecibles. El teclado sigue disponible para el caso raro, pero no es el camino principal.

### P8 · Confirmación en el panel y venta siguiente sin pasos extra
**Resuelve:** V10 · **Principio:** 2, 6

Se mantiene la idea de la demo actual (mostrar todo lo que el sistema hizo solo), pero:

- Ocurre **en el panel del ticket**, no en un modal que tapa todo.
- Si es efectivo, lo primero que se ve es **“Dar de vuelto $ 10.800”** en grande.
- **Tocar cualquier producto arranca la venta siguiente.** El botón “Nueva venta” sigue (y `Enter` también), pero ya no es obligatorio.
- Imprimir y enviar por WhatsApp quedan como acciones secundarias.

| Antes | Después |
|---|---|
| ![Venta registrada antes](assets/antes/04c-venta-registrada.png) | ![Cobrado después](assets/despues/06-cobrado.png) |

![Esperando QR](assets/despues/07-qr.png)

### P10 · Celular / Point: barra fija y ticket como hoja
**Resuelve:** V13 · **Principio:** 3, 4

En pantallas angostas el catálogo ocupa todo y aparece una **barra fija abajo**: “2 ítems · Ver ticket · $ 17.800”. Al tocarla, el ticket sube como una hoja con el cobro completo. El configurador ocupa la pantalla entera con el botón “Agregar” fijo abajo.

| Catálogo | Ticket | Configurador |
|---|---|---|
| ![](assets/despues/12-mobile-catalogo.png) | ![](assets/despues/13-mobile-ticket.png) | ![](assets/despues/14-mobile-configurador.png) |

### P12 · Atajos de teclado
**Resuelve:** V12 · **Principio:** 2, 4

| Tecla | Acción |
|---|---|
| `1`–`9` | Agrega el producto con ese número (o abre su configurador) |
| `Enter` | En el configurador: agregar. En el ticket: cobrar. Después de cobrar: nueva venta |
| `Esc` | Cierra el configurador |
| `/` | Va al buscador de clientes |
| `Ctrl K` | Buscador global |

Los atajos se muestran como pequeñas etiquetas (`kbd`) en escritorio y se ocultan en pantallas táctiles.

---

## C. Resumen (ex Inicio)

![Resumen propuesto](assets/despues/10-inicio.png)

### H1 · “Para resolver hoy” primero, ordenado por plata en juego
**Resuelve:** H2 · **Principio:** 5, 6

Las alertas suben al primer lugar, en una sola tarjeta, **ordenadas por impacto**. Cada fila dice:

1. **Qué pasa**, en lenguaje de negocio: “4 insumos no llegan al fin de semana” (en vez de “4 insumos por debajo del mínimo”). Usa el dato “Alcanza X días” que Stock ya calcula.
2. **Por qué importa**: “Maracuyá y frutillas se terminan el jueves si no pedís hoy”.
3. **Cuánta plata hay en juego**: “$ 113.988 de IVA crédito”, “$ 13.800 a facturar”.
4. **Un botón**, y solo el primero es primario (violeta).

### H2 · KPIs con contexto entendible
**Resuelve:** H3, H6 · **Principio:** 5

- “▲ 0% vs. el mar pasado” → línea punteada con **el martes pasado completo** de fondo y el texto “el martes pasado, que cerró en $ 352.000”.
- “Resultado del mes” sale del primer nivel. En su lugar: **“Noviembre cerró en $ 13.912.400 · ▲ 8,4% vs. octubre”**. Un mes cerrado es un dato estable; uno de un día, no.
- “Deuda con proveedores” sube como KPI con **cuándo vence lo próximo**.

### H3 · Sin alarmas falsas al comienzo del mes
**Resuelve:** H1, H4 · **Principio:** 5 · **🆕 backend** (proyección del mes)

El bloque “Resultado del mes” se convierte en **“Diciembre, recién empieza · Día 1 de 31”**, con una nota informativa (azul, no roja):

> El alquiler de diciembre ($ 1.650.000) ya está cargado. Para cubrirlo necesitás vender unos **$ 2.320.000** con tu margen actual: **5 días** de un mes normal.

Transforma un número que asusta en una meta que se entiende. La misma regla aplica a Contabilidad: nada de “0%” sobre base cero.

### H4 · Estados vacíos y datos del período anterior
**Resuelve:** H4, H5 · **Principio:** 5

- “Lo más vendido” y “Sabores” muestran **noviembre** mientras diciembre no tenga datos suficientes, con la etiqueta del período visible.
- “Cobros de hoy” vacío dice qué va a aparecer y lleva al mostrador.
- En el gráfico de 14 días, **hoy se dibuja en violeta** y los días cerrados en gris, con leyenda. Un día en curso no se confunde con una caída.

---

## D. Caja

![Caja propuesta](assets/despues/11-caja.png)

### C1 · Conteo por billete
**Resuelve:** C1 · **Principio:** 4

En vez de un solo campo “Contado”, una grilla con cada denominación ($ 20.000 a $ 50) y botones − / +. El total se suma solo. Nadie suma de cabeza.

### C2 · Diferencia en vivo y en lenguaje claro
**Resuelve:** C1, C2 · **Principio:** 5

Tres números grandes que se actualizan mientras se cuenta: **Tendría que haber · Contaste · Cuadra / Faltan / Sobran**. El botón cambia: “Cerrar caja” si cuadra, “Cerrar con diferencia” si no.

El historial de cierres arranca con un resumen (“2 diferencias en 14 días · $ 1.300”) y destaca solo las filas con diferencia.

---

## E. Cómo extender esto al resto de las pantallas

Para Stock, Proveedores, Comprobantes, Facturación, Contabilidad, Clientes y Equipo, aplicar estos patrones (detalle en [04](04-design-system.md)):

| Patrón | Dónde se aplica |
|---|---|
| Bandeja “Para resolver” arriba, ordenada por impacto | Ventas (sin factura), Comprobantes (faltan en libros), Proveedores (vencido), Stock (pedido sugerido) |
| Sin texto explicativo permanente; ayuda en un “?” | Todas |
| Consultar ≠ editar: las tablas son de lectura, editar abre un panel lateral | Stock (mínimos), Recetas (precios), Equipo (permisos) |
| Formato numérico es-AR en todo (coma decimal, punto de miles) | Stock (mínimos con “1.5”), Contabilidad |
| Columnas que solo aparecen si tienen datos | Proveedores (antigüedad), Ventas |
| Nada de % sobre base cero; período anterior cuando el actual está vacío | Contabilidad, Clientes |

➡️ Siguiente: [04 · Sistema de diseño](04-design-system.md)
