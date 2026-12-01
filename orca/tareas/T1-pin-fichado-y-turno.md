# T1 · PIN, fichado, caja y turno

**Depende de:** T0 · **Modelo:** Sonnet, esfuerzo medio · **Carpetas:** `js/modulos/pin/`, `js/modulos/turno/`, `css/modulos/pin.css`, `css/modulos/turno.css`

Leé de la especificación solo §0, §1, §2 y los flujos F-01, F-02, F-03, F-10 a F-13, F-18 a F-20. Del contrato, §4.

## Parte A · PIN y fichado

Implementá: **S-01** (pantalla de inicio/PIN y estados “Caja cerrada”), **F-01**, **F-02** (validación al 4.º dígito, 5 intentos, R-06), **F-03** (tiempos según el momento, barra de aviso de 3 s, pedido interrumpido: *Tomar pedido* / *Empezar uno nuevo*, modo *PIN en cada venta*), botón **Bloquear** de la cabecera, **S-10 / F-20** fichado con detección ingreso/egreso y aviso de egreso faltante (R-16).

## Hecho cuando
- Con los 4 PIN de prueba se puede: fichar, entrar a vender, dejar que se bloquee con y sin pedido, y que otra persona tome el pedido.
- El bloqueo nunca ocurre esperando un pago (R-13): coordiná con el estado `cobrando` del store.
- La pantalla del cliente no cambia al bloquear (R-02).


## Parte B · Caja y turno

Implementá **S-07**: **F-10** abrir caja con conteo por billete y diferencia contra el último cierre, **F-11** retiros e ingresos con comprobante de retiro (vista previa), **F-12** arqueo parcial con entrega/recepción, **F-13** cierre con **arqueo ciego** estricto (R-15), tolerancia y encargado, resumen del turno, fondo que queda / a depositar y reporte de cierre (vista previa). Indicador de **estado de equipos** de la cabecera (**F-19**).

## Hecho cuando
- Un día completo se puede recorrer: abrir → ventas (con datos simulados si T3 no está) → retiro → arqueo parcial → cierre con y sin diferencia.
- En ningún momento antes de declarar se ve cuánto debería haber.
