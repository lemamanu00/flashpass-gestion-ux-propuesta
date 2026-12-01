# FlashPass · Caja del local · Manual de prueba

Prototipo navegable de la **caja de mostrador con doble pantalla** (piloto: Nube Frozen Yogurt). Es una **propuesta de UX/UI**: no tiene backend. ARCA, Mercado Pago, Clover, la impresora y el stock están **simulados**.

## Links

| Qué | Link |
|---|---|
| Portada | https://lemamanu00.github.io/flashpass-gestion-ux-propuesta/ |
| Caja (dos pantallas) | https://lemamanu00.github.io/flashpass-gestion-ux-propuesta/prototipo-caja/ |
| Pantalla del cajero | https://lemamanu00.github.io/flashpass-gestion-ux-propuesta/prototipo-caja/caja.html |
| Pantalla del cliente | https://lemamanu00.github.io/flashpass-gestion-ux-propuesta/prototipo-caja/cliente.html |
| Código (rama) | https://github.com/lemamanu00/flashpass-gestion-ux-propuesta/tree/caja/especificacion-v2 |

**Para ver la sincronización entre las dos pantallas**, abrí el cajero y el cliente en **dos ventanas del mismo navegador**. Si podés, poné cada una en un monitor. Las dos se hablan por `BroadcastChannel`, así que tienen que estar en el mismo navegador y en la misma compu.

## Usuarios de prueba

Se entra con un PIN de 4 dígitos, como en una estación de servicio.

| Persona | Rol | PIN |
|---|---|---|
| Sofía Herrera | Personal | `4821` |
| Martín Díaz | Personal | `5307` |
| Tomás Acosta | Personal | `2648` |
| Lucía Benítez | **Encargada**: autoriza anulaciones, descuentos, retiros y diferencias de arqueo | `9164` |

Si la caja está cerrada, el primero que entra la abre contando el fondo con el conteo de billetes.

## Panel de simulación

En la pantalla del cajero, apretá **F2** (en Mac: `fn + F2`) o tocá **5 veces el logo**.

- **Forzar fallas:** pago rechazado, ARCA no responde, impresora sin papel, sin internet.
- **Tiempos de demo:** el bloqueo por inactividad baja a 5 s / 10 s para verlo rápido. Normalmente es 10 s sin pedido y 90 s con pedido.
- **Sabores de sorbet del mes:** activá más de uno para ver cómo cambia el armado.
- **Atajos:** *Entrar: Sofía / Martín / Lucía / Tomás* (abre la caja y entra sin PIN) y **Reiniciar datos del piloto**.

El estado se guarda en el `localStorage` del navegador. Para empezar de cero: **Reiniciar datos del piloto**.

## Recorrido sugerido (10 minutos)

1. **Venta simple:** entrá como Sofía. *Vasos* aparece elegido → tamaño → base → toppings. Mirá cómo la pantalla del cliente se actualiza con cada toque. Cobrá en efectivo con más plata de la necesaria y fijate el vuelto, el ticket con "Pagó con / Vuelto" y "Ver lo que se imprime".
2. **Ítem incompleto:** elegí un vaso sin base y pasá a *Bebidas*. La venta no se frena: el vaso queda en ámbar en el ticket y el botón dice "Completá el vaso chico".
3. **Toppings extra y dobles:** pasá los incluidos (2, 3 o 4 según el tamaño) y usá − n + en un mismo topping.
4. **Pagos electrónicos:** QR de Mercado Pago, débito o crédito (Point o Clover) y transferencia. Activá *Pago rechazado* en F2 para ver el error.
5. **Factura:** encendé *Facturar*, pedí una Factura A con un CUIT y activá *ARCA no responde*.
6. **Rotación de cajeros:** dejá la caja quieta hasta que se bloquee y entrá como Martín. Si había un pedido de Sofía, te pregunta si lo tomás, si empezás uno nuevo o si cancelás.
7. **Encargada:** como Sofía, pedí un descuento o un retiro y autorizalo con el PIN de Lucía. Como Lucía, no se le pide su propio PIN.
8. **Stock:** el botón *Stock* de la cabecera muestra los insumos en vivo. Declará un faltante: queda auditado y se marca en el armado.
9. **Pedido en espera y $ 0:** poné un pedido en espera y retomalo. Hacé un consumo del personal al 100 % y vas a ver *Registrar sin cargo*.
10. **Cierre:** Menú → Caja → arqueo ciego (el monto esperado se muestra recién después de declarar), retiros y cierre del turno. Desde ahí también se ve el fichado.

## Documentación para el desarrollo

- [Especificación operativa](01-especificacion-operativa.md): pantallas `S-xx` y `C-xx`, flujos `F-xx` y reglas `R-xx`.
- [Contrato de datos y eventos](02-contrato.md): el modelo (genérico para gastronomía) y los eventos de la caja hacia la pantalla del cliente. **Es lo más importante para conectar el backend.**
- [Decisiones](03-decisiones.md): qué se decidió y por qué.

**Notas técnicas:** HTML + CSS + JS con módulos ES, sin build ni dependencias. Para correrlo local: `python3 -m http.server -d prototipo-caja 8080`. Todo el estado pasa por un único store (`prototipo-caja/js/estado.js`). Las integraciones simuladas (pagos, ARCA, impresión) viven en las acciones del store (`store.acciones.*`): ahí se conectan las llamadas reales. Las fotos de productos van en `prototipo-caja/img/productos/<id>.webp`; si falta una, se muestra un recuadro con el ícono de la categoría.
