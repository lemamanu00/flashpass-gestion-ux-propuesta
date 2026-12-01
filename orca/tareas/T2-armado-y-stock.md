# T2 · Catálogo, armado y stock

**Depende de:** T0 · **Modelo:** Sonnet, esfuerzo medio · **Carpetas:** `js/modulos/armado/`, `js/modulos/stock/`, `css/modulos/armado.css`, `css/modulos/stock.css`

Leé de la especificación solo §0, §1, §2 y los flujos F-04, F-05, F-21. Del contrato, §1 y la parte de stock de §4.

## Parte A · Catálogo y armado

Implementá la columna **Catálogo** (categorías, productos, combos *Lo más pedido* y *Repetir último*, R-11) y la columna central **Armado** (**F-04** completo): tamaño, base, sabor de sorbet condicional (probá con 1 sabor activo y con varios activando inactivos desde el panel de simulación), toppings con contador “n/N incluidos · el próximo +$ 1.200”, `− n +` en toppings elegidos, extras con borde punteado (R-08, R-09), nota con sugerencias, *Listo*, reabrir un ítem desde el ticket. Productos simples al toque (R-10).

Incluí **F-05**: insumo con stock del sistema en 0 → aviso en el botón, *Hay, agregar* / *No hay* (este último usa la acción de declarar sin stock del store). Insumos declarados sin stock se ven tachados y deshabilitados (R-12).

## Hecho cuando
- Se puede armar cualquier combinación del menú del piloto y el ticket y la pantalla del cliente se actualizan desde el primer toque.
- Cambiar de tamaño con el ítem abierto recalcula incluidos y extras.


## Parte B · Stock en la caja

Implementá **S-06 / F-21**: ícono con contador en la cabecera, panel lateral con *Necesitan atención* primero y grupos después, cantidades con equivalencia (“≈ 52 vasos”), actualización en vivo con cada venta, alerta de mínimo una sola vez, **Declarar faltante** (*Se terminó*, *Queda menos/más*, *Volvió a haber*) con motivos de un toque y registro de quién y cuándo (R-17).

## Hecho cuando
- Vender baja las cantidades según receta y el contador de la cabecera reacciona.
- Declarar *Se terminó* deshabilita la opción en el armado y la tacha en la pantalla del cliente (a través del store, sin tocar otros módulos).
