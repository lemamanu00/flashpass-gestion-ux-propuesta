# T4 · Pantalla del cliente

**Depende de:** T0 · **Modelo:** Haiku (es presentación pura con especificación cerrada) · **Carpeta:** `js/modulos/cliente/`, `css/modulos/cliente.css`

Leé de la especificación solo §4 y del contrato solo §3.

Implementá `cliente.html` con los estados **C-01 a C-04** (§4 de la especificación) escuchando **solo** el canal (§3 del contrato). Legible a 1,5 m: total y número de pedido muy grandes. Promos rotando en C-01, resaltado del último ítem, tachado de ítems sin stock, QR / Point / alias / vuelto / pago dividido en C-03, C-04 por 5 s. Preparado para C-05 (llamador) aunque no se active.

Mientras T2/T3 no estén integrados, probá emitiendo eventos a mano desde la consola de `caja.html` con `canal.emitir(...)`. Dejá en `js/modulos/cliente/demo.js` una secuencia que recorra todos los estados (para presentar).

## Hecho cuando
- Con dos ventanas abiertas, todos los estados se ven bien en 1920×1080 y 1280×800.
- Recargar la ventana del cliente recupera el estado con `sync`.
