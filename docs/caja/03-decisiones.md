# Caja del local · Decisiones

Registro de lo que se decidió y por qué. Si algo de la propuesta v1 ([docs/03-propuesta.md](../03-propuesta.md)) contradice esto, **gana este documento**.

## Cambios respecto de la propuesta v1

| v1 | v2 | Por qué |
|---|---|---|
| **P2** · Cambio de cajero tocando el avatar | **PIN por pedido con bloqueo por inactividad** (F-02, F-03) | Todo el personal cobra y rota (uno cobra y se va a preparar). Hay que saber siempre quién opera, sin hacerlo engorroso. |
| **P5** · Configurador con *sabor* (Natural, Frutilla…) | **Base** (Yogur / Sorbet / Mixto) + **sabor de sorbet** condicional + toppings 2/3/4 incluidos (F-04) | Es el menú real del local. |
| **P6** · Búsqueda de cliente | **Fuera de alcance** | Fidelización y clientes los define el desarrollador. |
| **P4** · Combos *Lo más pedido* y *Repetir último* | **Se quitan** (D-21) | Pedido de la persona: la columna izquierda queda solo para categorías. |
| **P12** · Atajos de teclado como camino principal | **Secundarios** | La pantalla del cajero es táctil. Se mantienen para la compu con comandera, no se diseñan flujos alrededor de ellos. |
| **C2** · *Tendría que haber* visible mientras se cuenta | **Arqueo ciego** (F-13, R-15) | Pedido explícito: el esperado se revela después de declarar. |
| Una sola pantalla | **Dos pantallas**: cajero táctil + cliente solo muestra (§4) | Hardware del local. |

## Decisiones de la sesión de diseño (1/12/2026)

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| D-01 | Pantalla del cliente **sin interacción** | Cliente ingresa su celular | El hardware no es táctil. |
| D-02 | Armado **en línea** (columna central), no modal | Hoja deslizable sobre el catálogo | El ticket y el total siempre visibles (principio 3). |
| D-03 | Sabores de sorbet **configurables**; con 1 activo viene elegido | Fijar un solo sorbet | Hoy hay 1 por mes, mañana puede haber más. |
| D-04 | Mixto = yogur + 1 sorbet | Yogur + 2 sorbets | Así es el producto. |
| D-05 | Todos los toppings extra al mismo precio | Toppings premium | Así es el menú. El modelo admite recargo por opción si cambia. |
| D-06 | Toppings dobles con − n + en el propio botón | Mantener apretado | Mantener apretado no se descubre en táctil. |
| D-07 | Impresión física: comanda siempre + fiscal o “no válido como factura” | Ticket digital | Operación actual del local. |
| D-08 | *Facturar* como interruptor con valor inicial por regla configurable | Regla fija “efectivo = sin factura” | Lo define el contador; no se codifica una regla fiscal. |
| D-09 | Points MP y Clover **integradas**: confirmación automática | Confirmación manual | Hay capacidad de integración; siempre van a estar integradas. |
| D-10 | Sin propina | — | No se usa en mostrador. |
| D-11 | Bloqueo por inactividad con tiempos según el momento (10 s / 90 s / nunca esperando pago) | 10 s fijos | 10 s fijos cortan al cajero mientras el cliente decide. |
| D-12 | Modo *PIN en cada venta* disponible como opción | Solo inactividad | Locales que quieran control más estricto. |
| D-13 | Cierre por personal o encargado, cada uno con su PIN; diferencia fuera de tolerancia requiere encargado | Solo encargado | Todo el personal opera la caja. |
| D-14 | Fichado independiente de abrir la caja | Abrir caja = fichar | El personal entra, prepara y abre después. |
| D-15 | Se suman: anulación/devolución, historial del turno, pedido en espera, agotados, descuentos y consumo del personal, cajón sin venta, estado de equipos, modo sin internet | — | Aprobados como base de cualquier gastronómico. |
| D-16 | Stock en vivo en la caja con alertas de mínimo | Stock solo en back office | El cajero necesita saber qué hay sin salir de la venta. |
| D-17 | Cualquiera del personal declara faltantes y corrige cantidades; se aplica al instante y queda auditado | Requiere encargado | Velocidad; el control está en la auditoría. |
| D-18 | Con stock del sistema en 0 se puede vender, **verificando al agregar** | Bloquear / avisar al cobrar | Evitar devoluciones y enojo del cliente: se resuelve antes de cobrar y preparar. |
| D-19 | Prototipo de la caja v2 en **HTML + JS con módulos ES, sin build**, reutilizando los tokens de la v1 | Next.js | Continuidad con la v1 (se abre sin instalar nada) y módulos separados para que los agentes no se pisen. |
| D-20 | Columna izquierda = **categorías**; centro = productos y armado; *Vasos* elegido por defecto | Catálogo de productos a la izquierda y armado al centro | Un solo lugar de trabajo (el centro), botones más grandes, sin duplicar el paso de tamaño. Escala a cualquier gastronómico. Detectado en la revisión: con un vaso a medio armar, tocar una bebida mostraba “Elegí base” en la cabecera. |
| D-21 | Sin categoría *Lo más pedido* (ni combos ni *Repetir último*) | Mantener P4 de la v1 | Decisión de la persona en la revisión. |
| D-22 | Ítem incompleto no bloquea; se marca en el ticket y se completa antes de cobrar (R-21) | Bloquear el cambio de categoría | No frenar al cajero; el error se muestra donde está. |
| D-23 | Total $ 0 → *Registrar sin cargo* en un toque, solo comanda (R-22) | Pasar por el cobro | Detectado en la revisión: el cobro en $ 0 pedía medio y mostraba vuelto. |
| D-24 | Si opera un encargado, no se le pide su propio PIN para autorizar (R-01) | Pedir siempre | Detectado en la revisión: Lucía tenía que autorizarse a sí misma. |
| D-25 | *Cancelar* al encontrar el pedido de otro tras el PIN (F-03) y *Descartar todos* con un motivo al cerrar (F-14) | — | Detectados en la revisión. |
| D-26 | El prototipo tiene un interruptor de *tiempos de demo* (5 s / 10 s) en el panel F2 | — | Solo para presentar; no es parte del producto. |
| D-27 | **Fotos de productos** en grilla, toppings, bases y pantalla del cliente; recuadro neutro si falta (R-23) | Solo texto | Pedido de la persona: reconocer visualmente evita errores del cajero y del cliente. |
