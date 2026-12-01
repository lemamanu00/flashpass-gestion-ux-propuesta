# 02 · Principios de diseño

Seis reglas. Cada cambio de la propuesta ([03](03-propuesta.md)) cita el principio que aplica. Cuando dos ideas compiten, gana la que cumple más principios; si empatan, gana la que saca algo en vez de agregar.

---

### 1. Dos modos, dos ritmos

**El mostrador y la gestión son productos distintos que comparten datos.**

- En el **mostrador** todo se mide en segundos y en toques. Nada que leer, nada que decidir que el sistema pueda decidir solo.
- En la **gestión** todo se mide en claridad. Primero lo que hay que hacer, después cómo va el negocio, al final el detalle.

*Prueba:* ¿esta pantalla la usa alguien con la fila esperando? Si sí, aplicá las reglas del mostrador aunque esté dentro de “gestión”.

### 2. Lo frecuente, a un toque

**Lo que se hace 200 veces por día no puede tener los mismos pasos que lo que se hace una vez por mes.**

- Lo más vendido va primero y armado.
- El medio de pago más usado viene elegido.
- La acción siguiente más probable se hace sola o con `Enter`.

*Prueba:* contá los toques de la venta más común. Cada toque que se pueda sacar, se saca.

### 3. Nunca perder de vista el ticket

**El cajero siempre ve qué cargó y cuánto suma.**

- Nada de modales que tapen el ticket durante la venta.
- Los cambios de precio (un topping extra) se anuncian **antes** de que pasen, no se descubren en el total.

*Prueba:* en cualquier momento de la venta, ¿se ve el total? ¿Se sabe qué va a costar el próximo toque?

### 4. Controles para dedos, no para mouse

**El sistema corre en una Point, una tablet o una compu táctil.**

- Objetivos de toque de 48 px como mínimo en el mostrador (64 px para la acción principal).
- Nada de `<select>` nativos ni inputs que obliguen a tipear cuando las opciones son predecibles (billetes, clientes frecuentes).
- Con teclado, todo tiene atajo.

*Prueba:* usalo con el pulgar, parado, con la otra mano ocupada.

### 5. Números con contexto, o no se muestran

**Un número sin comparación o sin explicación es ruido; un número mal comparado es una alarma falsa.**

- Comparar contra algo comparable (“el martes pasado”, no “el mar pasado”).
- No mostrar porcentajes sobre base cero ni deltas de 0%.
- Rojo solo para lo que está mal de verdad y requiere acción.
- Si un bloque no tiene datos todavía, decir por qué y qué mostrar en su lugar.

*Prueba:* ¿la dueña entiende el número sin preguntarle al contador?

### 6. Que el sistema muestre lo que hizo solo

**La magia del producto (factura, stock, conciliación, asiento) tiene que verse, pero sin frenar.**

- Confirmación breve y en el lugar, no un paso más.
- Un solo indicador de “todo conectado” que solo se expande cuando algo falla.
- Los problemas se convierten en tareas con botón, ordenadas por plata en juego.

*Prueba:* después de cobrar, ¿el cajero sabe que se facturó y descontó stock sin tener que cerrar nada?

---

## Lo que **no** cambiamos a propósito

- **Paleta, tipografía y tono de voz.** Ya son buenos y reconocibles. La propuesta trabaja sobre estructura e interacción, no sobre la marca.
- **El modelo de datos.** Casi todo lo que muestra el prototipo ya existe en la demo (productos, recetas, clientes, cierres, alertas, días que alcanza cada insumo). Reorganizamos lo que hay. Las únicas piezas nuevas de backend son chicas y están marcadas en [03](03-propuesta.md) con **🆕 backend**: PIN por persona, ranking de combinaciones más vendidas y proyección del mes.
- **Los textos que ya funcionan** (“Solo contás el efectivo”, “Nadie lo carga a mano”).

➡️ Siguiente: [03 · Propuesta, cambio por cambio](03-propuesta.md)
