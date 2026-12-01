# Caja del local · Especificación operativa (v2)

Paquete **Caja física del local**: todo lo que pasa en el mostrador, desde que el personal ficha el ingreso hasta que se cierra la caja. El back office (gestión) es un paquete aparte y se especifica después.

> **Cómo leer esto.** Cada flujo tiene un ID (`F-xx`), cada pantalla un ID (`S-xx`) y cada regla un ID (`R-xx`). Los agentes y el desarrollador los citan en código, commits y comentarios. El modelo de datos está en [02-contrato.md](02-contrato.md) y las decisiones con su porqué en [03-decisiones.md](03-decisiones.md).

---

## 0. Contexto

| | |
|---|---|
| Local piloto | Nube Frozen Yogurt (mostrador). El sistema tiene que servir después para cualquier gastronómico. |
| Hardware | **Dos pantallas.** Cajero: **táctil**. Cliente: **solo muestra** (no se toca). Impresora de tickets/comandas. Point de **Mercado Pago** y **Clover**, ambas integradas. |
| Quién opera | **Todo el personal puede cobrar.** Cada acción queda a nombre de quien la hizo, identificado por **PIN de 4 dígitos**. |
| Base visual | La de la propuesta v1 ([docs/04-design-system.md](../04-design-system.md)): tokens, componentes, modo mostrador (controles ≥ 48 px, acción principal 64 px). |
| Fuera de alcance | Fidelización, puntos y búsqueda de clientes (lo define el desarrollador). Propina. Mesas y delivery (previstos en el modelo, sin pantalla). |

### Roles

| Rol | Puede |
|---|---|
| **Personal** | Fichar, vender, cobrar, tomar pedidos de otro, poner en espera, ver stock, declarar faltantes y correcciones de stock, vender con stock del sistema en 0 (con aviso), abrir la caja, hacer arqueo y cierre **si no hay diferencia**. |
| **Encargado** | Todo lo anterior y además **autoriza**: retiros, anulaciones y devoluciones, descuentos y consumo de personal, reimpresión de factura, cierre con diferencia fuera de tolerancia, corrección de fichadas, apertura de cajón sin venta. |

**R-01 · Autorización en el lugar.** Cuando una acción requiere encargado, no se cambia de usuario: aparece *“Autorizar con PIN de encargado”* dentro del mismo flujo. Quedan registrados **quien pidió** y **quien autorizó**. Si quien opera **ya es encargado**, no se le pide PIN otra vez: queda registrado como quien pidió y autorizó.

---

## 1. Mapa de pantallas

### Pantalla del cajero (táctil)

| ID | Pantalla | Se llega desde |
|---|---|---|
| S-01 | **Inicio / PIN** (pantalla de bloqueo) | Arranque, después de cada cobro, inactividad, botón *Bloquear* |
| S-02 | **Venta**: cabecera + categorías (izquierda) + productos y armado (centro) + ticket (derecha) | PIN válido con caja abierta |
| S-03 | **Cobro** (reemplaza la columna de armado; el ticket sigue visible) | *Cobrar* en S-02 |
| S-04 | **Esperando pago** (QR / Point / transferencia) | S-03 con medio electrónico |
| S-05 | **Confirmación** (aviso corto, vuelve solo a S-01) | Pago confirmado |
| S-06 | **Stock** (panel lateral) | Ícono en cabecera de S-02 |
| S-07 | **Caja**: apertura, retiros/ingresos, arqueo, cierre | *Caja* en S-01 o menú de S-02 |
| S-08 | **Historial del turno** | Menú de S-02 |
| S-09 | **Pedidos en espera** | Cabecera de S-02 (aparece si hay alguno) |
| S-10 | **Fichar** | *Fichar* en S-01 |
| S-11 | **Autorizar con PIN de encargado** (hoja sobre cualquier pantalla) | Acciones restringidas |

### Pantalla del cliente (solo muestra)

| ID | Estado | Cuándo |
|---|---|---|
| C-01 | **En espera**: marca, base/sorbet del mes, promos | Sin pedido activo |
| C-02 | **Tu pedido**: ítems en vivo + total | Hay ítems en el ticket |
| C-03 | **Pago**: total grande + según medio (QR, *pasá la tarjeta*, alias, vuelto) | En S-03 / S-04 |
| C-04 | **Gracias**: número de pedido | Pago confirmado, 5 s y vuelve a C-01 |
| C-05 | **Pedidos listos** (llamador) | *A futuro*, previsto en el contrato |

**R-02 · La pantalla del cliente no se entera del bloqueo.** Si la caja se bloquea por inactividad con un pedido abierto, C-02 sigue mostrando ese pedido.

**R-03 · Lo que ve el cliente es siempre un reflejo del ticket.** Nunca muestra algo que el cajero no ve (precios distintos, ítems ocultos).

---

## 2. Cabecera de la venta (S-02)

De izquierda a derecha:

1. **Quién opera** (nombre + avatar) · número de pedido (`#48`) · tipo de pedido (*Mostrador*; los otros tipos quedan para el futuro).
2. **Pedidos en espera** (chip con cantidad, solo si hay).
3. **Stock**: ícono con número de insumos que necesitan atención (bajo mínimo + agotados).
4. **Estado de equipos**: un solo indicador verde (*Todo conectado*). Si algo falla se expande: impresora, Point MP, Point Clover, ARCA, internet.
5. **Menú**: Caja · Historial del turno · Abrir cajón · Fichar.
6. **Bloquear** (candado, un toque).

---

## 3. Flujos

### F-01 · Comienzo del día

```
Personal llega → S-01 → Fichar (S-10) → PIN → "Ingreso 08:47 · Sofía"
   … preparativos …
Encargado o personal → S-01 → Caja → Abrir caja (F-10) → S-01 listo para vender
```

- **R-04** · Se puede fichar con la caja cerrada. Abrir caja **no** ficha a nadie.
- **R-05** · Si la caja está cerrada, S-01 muestra *“Caja cerrada · Abrir caja”* y el PIN para vender no funciona.

### F-02 · Identificación (PIN)

1. S-01 muestra el teclado numérico (siempre en la misma posición y tamaño) y el estado: *Caja abierta por Lucía · 09:55 · último pedido #47*.
2. Al **cuarto dígito valida sola** (sin botón OK).
3. PIN válido → S-02 con un pedido nuevo vacío a nombre de esa persona.
4. PIN inválido → los puntos tiemblan, se limpian, *“PIN incorrecto”*. **5 intentos** fallidos → bloqueo de 60 s con cuenta regresiva.

- **R-06** · Los dígitos nunca se muestran. No se permiten PIN triviales (`0000`, `1234`, repetidos o consecutivos). PIN único por persona.
- **R-07** · Si hay **pedidos en espera** o un **pedido interrumpido** (F-03), después del PIN aparece primero la elección (ver F-03).

### F-03 · Bloqueo por inactividad

Configurable en el back office: **“PIN por inactividad”** (por defecto) o **“PIN en cada venta”**.

| Momento | Se bloquea a los (por defecto, editable) |
|---|---|
| Sin pedido abierto (recién cobrado o vacío) | **10 s** |
| Pedido abierto, armándose | **90 s** |
| Esperando pago externo (QR, Point, transferencia) | **Nunca** |
| Dentro de Caja / Stock / Historial | **90 s** |

- **Aviso previo:** en los últimos 3 s aparece una barra que se achica en la cabecera. Cualquier toque reinicia el contador.
- **Al volver con un pedido interrumpido:**
  - **Misma persona** → sigue exactamente donde estaba.
  - **Otra persona** → *“Pedido #48 de Sofía (2 ítems · $ 10.900)”* con tres opciones: **Tomar pedido** (queda registrado el traspaso), **Empezar uno nuevo** (el #48 pasa a *En espera*) o **Cancelar** (vuelve a S-01 sin cambios, para quien ingresó su PIN por error).
- En modo **“PIN en cada venta”** la caja vuelve a S-01 después de cada cobro, sin esperar.

### F-04 · Armado de un vaso (producto con modificadores)

**Disposición de la venta (S-02).**

| Columna | Contenido |
|---|---|
| **Izquierda · Categorías** | Vasos · Bebidas · las que se configuren. Botones grandes apilados. Columna angosta. |
| **Centro · Productos y armado** | Según la categoría: **Vasos** abre directamente el armado (tamaño → base → toppings → nota). **Bebidas** y demás productos simples muestran su grilla; cada toque suma al ticket y la grilla queda abierta. |
| **Derecha · Ticket** | Sin cambios (F-06). |

- **R-23 · Fotos de productos.** Grilla de productos: tarjeta con **foto cuadrada arriba** y nombre y precio abajo. Toppings y bases: **miniatura de 56 px** a la izquierda del nombre (la grilla no crece). Categorías: ícono o foto chica. Sin foto → recuadro neutro del mismo tamaño con el ícono de la categoría (la grilla no se desarma). La pantalla del cliente muestra la miniatura junto a cada ítem (C-02). Comanda y tickets, sin fotos.
- **Cada pedido nuevo arranca con *Vasos* elegido**: la venta más común empieza sin tocar la categoría.
- La columna central también es donde aparece el cobro (S-03).

El ticket (derecha) y la pantalla del cliente se actualizan **desde el primer toque**.

```
Tocar tamaño (Chico / Mediano / Grande)
  → el ítem aparece en el ticket como "armando…"
  → Base: Yogur · Sorbet · Mixto
      └─ Sorbet o Mixto → Sabor de sorbet (sabores activos del mes)
  → Toppings (N incluidos según tamaño)
  → Nota (opcional)
  → "Listo" o tocar otro producto → el ítem se cierra
```

| Paso | Comportamiento |
|---|---|
| **Tamaño** | Chico (2 toppings incluidos) · Mediano (3) · Grande (4). Muestra precio. Cambiar de tamaño con el ítem abierto conserva base y toppings y recalcula incluidos/extras. |
| **Base** | Botones *Yogur*, *Sorbet*, *Mixto*. Obligatorio. **Sin valor por defecto** (es una decisión real del cliente). |
| **Sabor de sorbet** | Aparece solo si la base es Sorbet o Mixto. Lista los **sabores activos** (configurables en back office). **Si hay 1 solo, viene elegido**. Si hay 2 o más, no viene ninguno y el ítem no se puede cerrar sin elegir (*Listo* dice “Elegí sabor de sorbet”). Si no hay ninguno activo, *Sorbet* y *Mixto* se ven deshabilitados con “Sin sorbet este mes”. |
| **Toppings** | Grilla. Contador en el encabezado: **“3/3 incluidos · el próximo +$ 1.200”**. Primer toque agrega ×1; un topping elegido muestra su propio **− n +** (dobles y triples permitidos). Cada unidad cuenta como un topping. Al pasar los incluidos **no se bloquea**: la unidad extra se marca con borde punteado y precio. Todos los extras valen lo mismo (precio configurable). Puede no llevar toppings. |
| **Nota** | Texto libre corto con sugerencias de un toque (“Sin cuchara”, “Para llevar aparte”). Sale en la comanda. |
| **Cierre del ítem** | *Listo · $ 9.100* o tocar otro producto. Editar un ítem cerrado: tocarlo en el ticket reabre el armado. |

- **R-08 · Orden de los incluidos.** Los toppings incluidos se asignan en el orden en que se eligieron; los siguientes son extra. Si se saca uno incluido, el primer extra pasa a incluido y el precio se recalcula en vivo.
- **R-09 · Los extras se anuncian antes de cobrarse** (principio 3 de la v1): el contador avisa el precio del próximo antes de tocarlo.
- **R-10 · Producto simple** (bebidas, etc.): un toque y entra directo al ticket. Tocar de nuevo suma cantidad.
- **R-11 · Sin combos.** *Lo más pedido* y *Repetir último* (P4 de la v1) **se quitan** (D-21).
- **R-21 · Ítem incompleto.** Cambiar de categoría o tocar otro producto **nunca se bloquea**. Si el ítem abierto no cumple un grupo obligatorio (p. ej. falta la base), queda en el ticket marcado en ámbar *“Falta elegir base”*; tocarlo lo reabre en el centro en el paso que falta. Mientras haya ítems incompletos, el botón de cobro dice **“Completá el vaso chico”** y lleva a completarlo. El aviso va en el ítem, nunca en la cabecera.

### F-05 · Insumo con stock del sistema en 0 (venta con verificación)

Ocurre **al agregar**, no al cobrar, para resolverlo antes de que el cliente pague o se empiece a preparar.

1. El botón del insumo/tamaño muestra *“Sistema: 0”* (ámbar). Al tocarlo, el botón se expande: **“El sistema marca 0 · revisá antes de agregar”**.
2. Dos opciones:
   - **Hay, agregar** → se agrega; queda registrada una **diferencia de stock** (quién, cuándo, qué). El ítem lleva la marca *“Verificado por Sofía”*.
   - **No hay** → en el mismo toque queda **declarado sin stock** (F-21) y el insumo pasa a tachado en caja y en la pantalla del cliente.
- **R-12 · El cálculo del sistema nunca bloquea una venta.** Solo el estado **declarado** *sin stock* por una persona deshabilita la opción.
- Si un insumo se agota mientras hay un pedido **en espera** que lo usa, al retomarlo ese ítem aparece marcado antes de cobrar.

### F-06 · Ticket

- Cada línea: nombre + base/sabor, detalle de toppings (`Granola ×2, Banana, Coco +$ 1.200`), nota, precio.
- Cantidad con **− / +**; con 1 unidad el − es un tacho. **Deslizar** la línea a la izquierda también la borra (con *Deshacer* 4 s).
- Acciones del ticket: **Poner en espera** · **Vaciar** (con *Deshacer*).
- Total siempre visible, 32 px. Botón **Cobrar $ X** (64 px, ancho completo).

### F-07 · Cobro

S-03 reemplaza la columna central. El ticket sigue visible a la derecha con *← Volver al pedido*.

| Elemento | Comportamiento |
|---|---|
| **Medio de pago** | Efectivo · QR MP · Débito · Crédito · Transferencia. Viene elegido **el más usado de los últimos 30 días** (v1, P7). |
| **Point** | Para débito/crédito, si hay más de una Point conectada, elegir **MP** o **Clover** (la última usada viene elegida). |
| **Facturar** | Interruptor. Valor inicial según **regla configurable por medio de pago** en el back office (la define el contador del local). |
| **Factura A** | Dentro de *Facturar*: interruptor *Factura A* → pide **CUIT** con el teclado numérico; valida dígito verificador y muestra la razón social para confirmar. |
| **Dividir pago** | Se cobra una parte con un medio; el panel muestra **“Faltan $ X”** y se elige el siguiente. Cada parte con su medio queda en la venta. |
| **Botón** | Dice el resultado: **“Cobrar $ 10.900 · Efectivo”**. |

**Efectivo**

- **Billetes rápidos** calculados sobre el total: *Justo* y los siguientes redondeos posibles (p. ej. $ 11.000 · $ 15.000 · $ 20.000).
- Teclado numérico (con `00`) para montos raros.
- **Vuelto** grande en verde (o *Faltan $ X* en rojo) en las **dos** pantallas.

**Electrónicos** → F-08.

### F-08 · Esperando pago (S-04)

| Medio | Cajero ve | Cliente ve (C-03) | Confirmación |
|---|---|---|---|
| QR MP | “Esperando pago…” + monto | **El QR** grande + monto | **Automática** al recibir el aviso de MP |
| Débito / Crédito | “Pasá la tarjeta en la Point MP / Clover” | “Pasá tu tarjeta en el posnet” + monto | **Automática** (Point integrada) |
| Transferencia | Alias/CVU + monto + botón **Recibida** | Alias/CVU grande + monto | **Manual** (*Recibida*) |

- Siempre visibles: **Cambiar medio de pago** y **Cancelar cobro** (vuelve a S-03 sin perder el pedido).
- Pago **rechazado** → mensaje claro con motivo si la Point lo da (*“Tarjeta rechazada · fondos insuficientes”*) y vuelve a S-03 con el mismo medio elegido.
- **R-13** · Mientras se espera un pago externo, la caja **no** se bloquea (F-03).

### F-09 · Confirmación e impresión

1. Pago confirmado → **se imprime** (ver tabla) → **aviso corto** arriba: *“#48 cobrado · vuelto $ 9.100”* (efectivo) o *“#48 cobrado · Factura B”*.
2. La pantalla del cliente pasa a **C-04** (*Gracias · tu pedido es el #48*).
3. La caja vuelve sola a **S-01** (o a S-02 vacío si el modo de inactividad lo permite, ver F-03).

| Venta | Se imprime |
|---|---|
| **Facturada** | **Comanda** + **comprobante fiscal** (Factura B o A, con CAE y QR de ARCA) |
| **No facturada** | **Comanda** + **ticket “No válido como factura”** |

**Comanda** (para quien prepara): número de pedido **grande**, hora, quién tomó el pedido, y por ítem: tamaño, base/sabor, **un topping por renglón con casilla para tildar** (dobles como `Granola ×2`), extras marcados, nota destacada.

**Comprobante / ticket del cliente**: datos del local, ítems con precio, total, medio de pago (en efectivo: *Pagó con $ X · Vuelto $ Y*), **número de pedido** (para retirar).

- **R-14 · La fila no se frena nunca.**
  - **ARCA no responde** → la comanda se imprime igual, el comprobante sale como *“Factura pendiente · se reintenta sola”* y queda en la cola de reintentos (indicador en la cabecera y en Historial).
  - **Impresora sin papel / desconectada** → aviso con **Reimprimir** y la venta queda registrada igual. Las impresiones pendientes se pueden reimprimir desde Historial.
  - **Sin internet** → se sigue vendiendo en efectivo; la facturación queda en cola. Los medios electrónicos se muestran deshabilitados con *“Sin conexión”*.

### F-10 · Abrir la caja

1. *Caja → Abrir caja* → PIN de quien abre.
2. **Conteo del fondo por billete** (grilla de denominaciones con − / + y teclado; el total se suma solo).
3. Se compara con el **fondo declarado en el último cierre**:
   - Igual → *Abrir caja*.
   - Distinto → se muestra la diferencia, se pide **motivo** y queda registrada a nombre de quien abre.
4. Caja abierta: *“Caja abierta por Lucía · 09:55 · fondo $ 30.200”*.

### F-11 · Retiros e ingresos de efectivo

- *Caja → Retiro* / *Ingreso*: monto (teclado), **motivo** (sugerencias: *Depósito*, *Pago a proveedor*, *Cambio*, *Otro*) y PIN de quien lo hace.
- **Retiro** → requiere **PIN de encargado** si quien lo hace no lo es (R-01).
- Imprime un **comprobante corto de retiro** (para el sobre) con monto, motivo, quién, quién autorizó, hora.

### F-12 · Arqueo parcial / cambio de cajero

Sin cerrar la caja: *Caja → Arqueo*. Mismo conteo ciego que el cierre (F-13). Registra **quién entrega**, **quién recibe** (dos PIN) y el resultado. Sirve para cambios de turno entre personas.

### F-13 · Cierre de caja (arqueo ciego)

1. *Caja → Cerrar caja* → PIN del responsable del cierre (personal o encargado).
2. **Conteo ciego**: grilla por billete. **No se muestra** cuánto debería haber.
3. *Declarar conteo* → recién ahora el sistema muestra: **Tendría que haber · Contaste · Cuadra / Faltan / Sobran**.
4. Si la diferencia supera la **tolerancia** (configurable) → **motivo** + **PIN de encargado**.
5. **Resumen del turno**: ventas por medio de pago (lo electrónico ya conciliado), retiros/ingresos, anulaciones, descuentos, facturas pendientes, diferencias de stock declaradas.
6. **Qué queda y qué se deposita**: fondo para mañana (sugerido = fondo de apertura) y monto a depositar.
7. *Cerrar caja* → imprime **reporte de cierre**. S-01 pasa a *“Caja cerrada”*.

- **R-15 · Conteo ciego estricto.** Una vez declarado, el conteo no se puede rehacer sin PIN de encargado (queda el primer conteo y el corregido).

### F-14 · Pedido en espera

- *Poner en espera* desde el ticket (p. ej. “fue a buscar plata”). El pedido queda con número y nombre de quien lo tomó; la venta arranca vacía para el siguiente.
- Chip *En espera (n)* en la cabecera → S-09: lista con número, hace cuánto, total. Tocar → retoma (si es de otra persona, queda registrado el traspaso).
- La pantalla del cliente vuelve a C-01 al poner en espera.
- Al cerrar la caja con pedidos en espera, se pide resolverlos: retomar o **descartar todos con un solo motivo**, a nombre de quien cierra.

### F-15 · Historial del turno (S-08)

- Lista de ventas del turno: número, hora, quién, total, medio, estado de factura (*Autorizada* / *Pendiente* / *No facturada*).
- Por venta: **Reimprimir comanda** (cualquiera) · **Reimprimir comprobante** (no fiscal: cualquiera; **factura: encargado**) · **Anular / devolver** (encargado, F-16) · **Reintentar factura** (si está pendiente).

### F-16 · Anulación o devolución

- Desde Historial → *Anular* → motivo → **PIN de encargado**.
- Si la venta estaba **facturada**, el sistema emite la **nota de crédito** y la imprime.
- Devolución parcial: elegir ítems.
- Medio de devolución: el mismo del pago por defecto (efectivo: sale del cajón y suma como movimiento).

### F-17 · Descuentos y consumo del personal

- En el ticket: *Descuento* (porcentaje o monto) o *Consumo del personal* (marca la venta como tal, se puede configurar precio especial).
- Siempre con **motivo** y **PIN de encargado** (R-01: si opera un encargado, no se le pide). Se ve en el resumen de cierre separado de las ventas.
- **R-22 · Pedido sin cargo.** Si el total queda en **$ 0** (descuento 100% o consumo del personal sin precio), el botón de la venta dice **“Registrar sin cargo”** y completa en **un toque**: no pasa por el cobro, no hay medio de pago, no se factura ni hay vuelto. Se imprime **solo la comanda** con la leyenda *“Sin cargo · Consumo del personal”* (o *Descuento 100%*) y quién autorizó. Si el consumo del personal tiene precio mayor a $ 0, se cobra normal.

### F-18 · Abrir cajón sin venta

Menú → *Abrir cajón* → motivo → PIN de encargado. Queda registrado.

### F-19 · Estado de equipos

Indicador único en la cabecera (v1, P9). Si algo falla, se expande con el equipo afectado, el impacto (*“Las facturas quedan en cola”*) y la acción (*Reintentar*, *Probar impresora*).

### F-20 · Fichar (S-10)

1. S-01 → *Fichar* → PIN.
2. El sistema **detecta ingreso o egreso** según el último registro de esa persona y confirma en grande: **“Ingreso 08:47 · Sofía”** (o *Egreso 17:02 · 8 h 15 min hoy*).
3. Si quiere hacer lo contrario a lo detectado (raro), *“No, quiero fichar ingreso”*.

- **R-16** · Egreso faltante (se olvidó de fichar): al día siguiente, al fichar ingreso, se avisa *“Ayer no fichaste el egreso”* y queda como **pendiente de corrección** para el encargado (back office).
- Corrección de fichadas: solo encargado, con motivo, auditada. El reporte para liquidación de sueldos está en el back office.

### F-21 · Stock en caja (S-06)

Panel lateral desde la cabecera.

- **Arriba, lo que necesita atención**: *Sin stock* (rojo, con quién y cuándo lo declaró) y *Bajo mínimo* (ámbar).
- Después, por grupo: **Vasos y descartables** · **Bases y sorbets** · **Toppings** · **Bebidas**.
- Cantidades **en unidades que el cajero entiende**: unidades tal cual; insumos a granel con su equivalencia por receta (*“11,4 kg · ≈ 52 vasos”*).
- Se actualiza con cada venta. Sin costos ni datos de gestión.

**Alertas**: al cruzar el mínimo configurado → aviso discreto **una sola vez** + suma al número del ícono. Nunca bloquea.

**Declarar faltante / corregir** (cualquiera del personal):

| Acción | Efecto inmediato | Registro |
|---|---|---|
| **Se terminó** | El insumo pasa a *Sin stock*: tachado y deshabilitado en caja y en la pantalla del cliente. Si es un tamaño de vaso, ese tamaño se deshabilita. | Quién, hora, insumo, cantidad que marcaba el sistema, motivo |
| **Queda menos / más de lo que marca** | Se corrige la cantidad con el teclado | Ídem + cantidad declarada |
| **Volvió a haber** | Se reactiva | Quién, hora |

Motivos de un toque: *Consumo mayor al calculado* · *Derrame / rotura* · *Vencido* · *Otro*.

- **R-17** · Las correcciones del personal se aplican **al instante** en la caja y quedan en **Novedades de stock** del back office para revisión del encargado (auditoría, no aprobación previa).

---

## 4. Pantalla del cliente: detalle

| Estado | Contenido | Transición |
|---|---|---|
| **C-01 En espera** | Logo, base y sorbet del mes, hasta 3 promos rotando cada 8 s | → C-02 al primer ítem |
| **C-02 Tu pedido** | Lista de ítems (el último agregado se resalta 1 s), detalle de toppings, extras con precio, **total**. Ítems sin stock tachados si se declaran en vivo. | → C-03 al entrar al cobro · → C-01 si se vacía o se pone en espera |
| **C-03 Pago** | **Total** grande. Efectivo: *Pagás con / Tu vuelto*. QR: el código. Point: *Pasá tu tarjeta*. Transferencia: alias + monto. Dividido: *Pagado $ X · Falta $ Y*. | → C-04 al confirmar · → C-02 si se vuelve al pedido |
| **C-04 Gracias** | *Gracias* + **número de pedido** grande | → C-01 a los 5 s |

- Tipografía grande para leer a 1,5 m. Sin controles. Mismos tokens que la caja.
- **R-18** · Se sincroniza con la caja por eventos ([02-contrato.md §3](02-contrato.md)). En el prototipo: dos ventanas del navegador con `BroadcastChannel`.

---

## 5. Reglas transversales (resumen)

| ID | Regla |
|---|---|
| R-01 | Autorización de encargado dentro del flujo, sin cambiar de usuario. Se registran los dos. |
| R-02 | La pantalla del cliente no refleja el bloqueo de la caja. |
| R-03 | El cliente ve siempre un reflejo exacto del ticket. |
| R-06 | PIN de 4 dígitos, único, sin triviales, oculto, 5 intentos. |
| R-08/09 | Incluidos por orden de elección; extras anunciados antes. |
| R-12 | El stock calculado nunca bloquea; solo el declarado. |
| R-13 | No se bloquea esperando un pago externo. |
| R-14 | La fila no se frena: ARCA, impresora o internet caídos no impiden vender. |
| R-15 | Arqueo ciego estricto. |
| R-17 | Correcciones de stock inmediatas y auditadas. |
| R-19 | **Todo queda auditado**: cada acción guarda quién (PIN), cuándo y, si corresponde, quién autorizó y por qué. |
| R-20 | Controles ≥ 48 px, acción principal 64 px, sin `<select>` nativos ni teclado del sistema: teclados propios en pantalla. |
| R-21 | Un ítem incompleto nunca bloquea: se marca en el ticket y se completa antes de cobrar. |
| R-22 | Total $ 0: “Registrar sin cargo” en un toque, sin cobro ni factura. |

---

## 6. Medición de éxito

| Caso | v1 (prototipo previo) | Objetivo v2 |
|---|---|---|
| Vaso mediano yogur, 3 toppings, QR | 6 toques | **PIN (4) + 6** si la caja estaba bloqueada; **6** si no |
| Agua mineral, efectivo con billete | 4 | **5** (se suma tocar *Bebidas*; los vasos, la venta más común, no pagan ese toque) |
| Cierre de caja ciego | — | < 2 min con 10 denominaciones |

Los 4 dígitos del PIN no se cuentan como fricción de diseño sino como **control**: el objetivo es que se tipeen en < 2 s (teclado fijo, validación al cuarto dígito).
