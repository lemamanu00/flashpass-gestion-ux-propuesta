# Paquete · Caja física del local (v2)

Todo lo que pasa en el mostrador: identificación con PIN, venta con doble pantalla, cobro, impresión, turno y arqueo, fichado y stock en vivo. Se apoya en la propuesta v1 ([README](../../README.md)) y la actualiza donde hace falta.

| # | Documento | Para qué |
|---|---|---|
| 01 | [Especificación operativa](01-especificacion-operativa.md) | Pantallas (`S-xx`, `C-xx`), flujos (`F-xx`) y reglas (`R-xx`). Es lo que se diseña y construye. |
| 02 | [Contrato de datos y eventos](02-contrato.md) | Modelo genérico para gastronomía y mensajes entre caja y pantalla del cliente. Lo comparten los agentes, el desarrollador y el back office. |
| 03 | [Decisiones](03-decisiones.md) | Qué se decidió, qué se descartó y por qué. Qué cambia respecto de la v1. |

Construcción con agentes: ver [AGENTS.md](../../AGENTS.md) y [orca/](../../orca/README.md).

**Siguiente paquete:** back office (gestión). Se especifica aparte respetando [02-contrato.md](02-contrato.md).
