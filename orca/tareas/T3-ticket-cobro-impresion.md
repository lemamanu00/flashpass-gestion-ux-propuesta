# T3 · Ticket, cobro, confirmación e impresión

**Depende de:** T0 · **Modelo:** Sonnet, esfuerzo medio · **Carpeta:** `js/modulos/cobro/`, `css/modulos/cobro.css`

Leé de la especificación solo §0–§2 y F-05 a F-09, F-14 a F-18. Del contrato, §2 y §3.

Implementá:
- **Ticket** (columna derecha, **F-06**): líneas con detalle, − / + / tacho, deslizar para borrar con *Deshacer*, *Poner en espera*, *Vaciar*, total, *Cobrar*. Marca *Verificado por …* (F-05).
- **Cobro S-03 / F-07**: reemplaza la columna central; medios, elección de Point MP/Clover, billetes rápidos, teclado, vuelto, *Facturar* con valor inicial por regla, Factura A con CUIT, *Dividir pago*.
- **Esperando pago S-04 / F-08**: QR, Point, transferencia con *Recibida*; rechazo; *Cambiar medio* y *Cancelar cobro*.
- **Confirmación e impresión F-09**: aviso corto y regreso automático; **vista previa en pantalla de lo que se imprimiría** (comanda + fiscal o “No válido como factura”) en un panel desplegable del aviso, con el formato de §F-09; R-14 con los errores simulados.
- **En espera F-14 / S-09**, **Historial S-08 / F-15**, **Anulación F-16**, **Descuentos y consumo del personal F-17**, **Abrir cajón F-18** (usan `autorizarEncargado`).

## Hecho cuando
- Las tres ventas de §6 de la especificación se pueden hacer de punta a punta con la cantidad de toques objetivo.
- Con ARCA caído o la impresora sin papel, se sigue vendiendo (R-14).
