# 06 · Ejercicio para el equipo

Este documento es para que el equipo de producto **llegue a la misma idea por su cuenta**, en vez de leer la solución. La experiencia muestra que una propuesta que el equipo reconstruye se defiende y se mantiene mucho mejor que una que recibe hecha.

**Cómo usarlo**

1. **No abras** el prototipo ni los documentos 03 a 05 todavía.
2. Leé solo la [auditoría (01)](01-auditoria.md) y los [principios (02)](02-principios.md).
3. Hacé cada desafío en orden. Cada uno trae una consigna, una pista y la respuesta escondida.
4. Abrí la respuesta **recién cuando tengas la tuya**. Si llegaste a algo distinto pero que cumple los mismos principios, anotalo: puede ser mejor.

**Tiempo estimado:** 2 a 3 horas en equipo (1 persona de producto, 1 de diseño, 1 de desarrollo, idealmente alguien que haya atendido un mostrador).

**Materiales:** la demo actual abierta, papel o Figma, un cronómetro.

---

## Calentamiento · Viví la fila (15 min)

Abrí la demo actual en una tablet o en el celular, parate, y con una sola mano vendé:

1. Un vaso mediano de frutilla con granola y banana, pagado con QR.
2. Un agua mineral pagada con $ 5.000 en efectivo.
3. Un vaso chico para “Camila Álvarez”.

Cronometrá cada una y contá los toques. Anotá los números: los vas a necesitar al final.

<details>
<summary>Nuestros números</summary>

8 a 9 toques por venta con QR; 7 toques más tipear el monto en efectivo; buscar a Camila en el select lleva varios segundos de scroll. Ver [05](05-flujos-y-metricas.md).
</details>

---

## Desafío 1 · ¿Para quién es cada pantalla? (20 min)

**Consigna:** listá las 11 pantallas del menú. Para cada una, marcá quién la usa más (cajero o dueña), con qué presión de tiempo y desde qué dispositivo. Después proponé cómo agruparías el menú.

**Pista:** fijate en qué grupo está hoy “Inicio” y quién lo mira de verdad.

<details>
<summary>Respuesta</summary>

Hay dos trabajos con ritmos opuestos: **mostrador** (Vender, Caja, Ventas) y **gestión** (todo lo demás). “Inicio” está en el grupo “Local” junto a Vender, pero es la pantalla de la dueña.

Agrupación propuesta: **Mostrador** · **Mi negocio** · **Números** · **Personas**, e Inicio pasa a llamarse **Resumen** dentro de “Mi negocio”. En Vender, el menú se colapsa a íconos para darle todo el ancho al catálogo.

→ [N-1 y P1 en 03](03-propuesta.md#a-sistema-y-navegación)
</details>

---

## Desafío 2 · Sacale toques a la venta (30 min)

**Consigna:** dibujá la venta del caso 1 del calentamiento en una tira de pasos. Tachá cada paso que el sistema podría hacer solo o que se podría juntar con otro. Objetivo: **6 toques o menos** para un vaso armado, y **2** para el pedido más común.

**Pistas:**
- ¿Cuántos modales hay en el camino? ¿Qué tapa cada uno?
- ¿Qué medio de pago usa la mayoría? ¿Por qué hay que elegirlo cada vez?
- ¿Para qué sirve “Nueva venta”? ¿Qué pasa si el cajero simplemente toca el próximo producto?
- Con 9 productos, ¿para qué están las pestañas?

<details>
<summary>Respuesta</summary>

- **Sin pestañas:** los 9 productos a la vista, en secciones.
- **“Lo más pedido”:** 4 combos armados arriba del catálogo, a un toque.
- **Armado en panel, no modal:** el ticket sigue visible.
- **Cobro en el mismo panel del ticket**, con QR preseleccionado. El botón dice “Cobrar $ 7.900 · QR”.
- **Sin “Nueva venta” obligatoria:** tocar un producto empieza la venta siguiente.

Resultado: 8 → 2 toques para el combo; 9 → 6 para un vaso armado.

→ [P3, P4, P5, P7, P8 en 03](03-propuesta.md#b-vender-mostrador)
</details>

---

## Desafío 3 · El topping que nadie vio venir (15 min)

**Consigna:** el cliente pide un vaso mediano con 3 toppings y se sorprende cuando le cobran $ 9.100 en vez de $ 7.900. Rediseñá el selector de toppings para que eso no pase nunca, sin agregar pasos.

**Pista:** ¿en qué momento exacto el cajero podría avisarle al cliente? ¿Qué información necesita ver para hacerlo?

<details>
<summary>Respuesta</summary>

Un contador visible: **“2 de 2 incluidos”**. Cuando los incluidos están cubiertos, cada topping que queda muestra **“+ $ 1.200”** antes de tocarlo. Si se pasa, el contador lo dice en ámbar: “3 de 2 incluidos · +1 extra ($ 1.200)”. El botón muestra el precio final: “Agregar al ticket · $ 9.100”.

→ [P5 en 03](03-propuesta.md#p5--configurador-en-panel-con-contador-de-toppings)
</details>

---

## Desafío 4 · Controles para la mano de un cajero (20 min)

**Consigna:** en la pantalla de Vender hay dos `<select>` y un input numérico. Para cada uno, proponé un control que funcione con el pulgar, parado, con la fila esperando.

**Pistas:**
- Cajero: ¿quién debería poder cambiarlo? ¿Qué pasa con los reportes por persona en Equipo si cualquiera lo cambia?
- Cliente: ¿qué dato recuerda un cliente de sí mismo además del nombre?
- “Paga con”: ¿cuántos montos distintos son realmente probables para un total de $ 19.200?

<details>
<summary>Respuesta</summary>

- **Cajero →** chip con avatar + **PIN de 4 dígitos**. Protege la trazabilidad.
- **Cliente →** **búsqueda por nombre o teléfono** con sugerencias (muestra el teléfono para distinguir homónimos) y “Crear cliente” al final.
- **Paga con →** 4 botones: **Justo · $ 20.000 · $ 30.000 · $ 40.000**, calculados con el total. El vuelto aparece al tocar.

→ [P2, P6, P7 en 03](03-propuesta.md#b-vender-mostrador)
</details>

---

## Desafío 5 · El rojo que asusta (20 min)

**Consigna:** es 1 de diciembre a las 10 de la mañana. La dueña abre Inicio y lo primero que ve es **“Resultado del mes: -$ 1.650.000”** en rojo. Reescribí ese bloque para que diga la verdad sin asustar, y reordená la pantalla para que lo primero sea lo que tiene que hacer hoy.

**Pistas:**
- ¿Qué es ese número en realidad?
- ¿Qué número estable podría ocupar su lugar en el primer nivel?
- De las 3 alertas, ¿cuál tiene más plata en juego? ¿Lo dice la pantalla?

<details>
<summary>Respuesta</summary>

- El -$ 1.650.000 es el **alquiler** contra ventas en cero. Se reemplaza por **“Diciembre, recién empieza · Día 1 de 31”** con una nota azul: cuánto hay que vender para cubrirlo y cuántos días de un mes normal son.
- En el primer nivel va **“Noviembre cerró en $ X · ▲ 8,4% vs. octubre”**: un mes cerrado es un dato estable.
- Las alertas suben al principio, como **“Para resolver hoy”**, ordenadas por impacto y con la plata en juego en cada fila.
- “vs. el mar pasado” pasa a “el martes pasado” y los bloques vacíos muestran noviembre o explican qué va a aparecer.

→ [H1 a H4 en 03](03-propuesta.md#c-resumen-ex-inicio)
</details>

---

## Desafío 6 · Cerrar la caja sin sumar de cabeza (15 min)

**Consigna:** el historial de cierres tiene diferencias de $ 600 y $ 700. Proponé un cierre que haga muy difícil equivocarse al contar.

**Pista:** ¿qué hace un cajero con experiencia antes de escribir el total?

<details>
<summary>Respuesta</summary>

**Conteo por billete** (cantidad de cada denominación con − / +), suma automática y tres números en vivo: **Tendría que haber · Contaste · Cuadra / Faltan / Sobran**. El botón cambia a “Cerrar con diferencia” si no cuadra.

→ [C1 y C2 en 03](03-propuesta.md#d-caja)
</details>

---

## Cierre · Compará (30 min)

1. Abrí el prototipo (`prototipo/index.html`) y repetí las 3 ventas del calentamiento. Cronometrá.
2. Poné lado a lado tu solución y la del prototipo, desafío por desafío. Para cada diferencia, preguntá: **¿cuál cumple más principios de [02](02-principios.md)?**
3. Anotá las diferencias donde tu idea gana. Esas son las mejores candidatas para la versión final.

### Plantilla de comparación

| Desafío | Nuestra solución | Prototipo | Principios que cumple cada una | Nos quedamos con |
|---|---|---|---|---|
| 1 · Menú | | N-1, P1 | | |
| 2 · Toques | | P3, P4, P5, P7, P8 | | |
| 3 · Toppings | | P5 | | |
| 4 · Controles | | P2, P6, P7 | | |
| 5 · Inicio | | H1–H4 | | |
| 6 · Caja | | C1, C2 | | |
