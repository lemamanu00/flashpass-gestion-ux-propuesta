# AGENTS.md · Reglas para todos los agentes

Leé esto completo antes de tocar cualquier archivo. Vale para el coordinador y para cada worker.

## Qué estamos haciendo

Un **prototipo navegable de UX/UI** de la **caja de un local gastronómico** (piloto: Nube Frozen Yogurt) con **doble pantalla**: cajero táctil + cliente que solo mira. Es una **propuesta de interfaz**, no producto: no hay backend; ARCA, Mercado Pago, Clover, impresora y stock están **simulados**. Otra persona después lo conecta al backend real.

## Contexto obligatorio (en este orden)

1. [docs/caja/01-especificacion-operativa.md](docs/caja/01-especificacion-operativa.md) · qué se construye. Citá los IDs (`F-04`, `R-12`, `S-03`, `C-02`) en commits y comentarios.
2. [docs/caja/02-contrato.md](docs/caja/02-contrato.md) · modelo de datos y eventos. **No se modifica sin aprobación del coordinador.**
3. [docs/caja/03-decisiones.md](docs/caja/03-decisiones.md) · qué ya se decidió. No reabras decisiones; si algo no cierra, preguntá.
4. [docs/04-design-system.md](docs/04-design-system.md) y [docs/02-principios.md](docs/02-principios.md) · estética y reglas de la v1. **Se respeta la estética existente.**

## Stack del prototipo

- Carpeta: `prototipo-caja/`. **HTML + CSS + JavaScript con módulos ES, sin build, sin dependencias, sin frameworks.**
- Se sirve con `python3 -m http.server -d prototipo-caja 8080` (los módulos ES no cargan con `file://`).
- `caja.html` = pantalla del cajero. `cliente.html` = pantalla del cliente. Se sincronizan con `BroadcastChannel("flashpass-caja")`.
- Tokens: se importan de `prototipo/styles.css` (v1). **No se inventan colores, radios ni tamaños**: si falta un token, se pide.
- Estado: un único store en `prototipo-caja/js/estado.js` (persistido en `localStorage` para que sobreviva a recargas).

## Propiedad de archivos (para no pisarse)

| Carpeta / archivo | Dueño |
|---|---|
| `prototipo-caja/caja.html`, `cliente.html`, `index.html` | T0 Fundación |
| `prototipo-caja/js/contrato.js`, `estado.js`, `canal.js`, `datos.js`, `formato.js`, `app.js` | T0 Fundación |
| `prototipo-caja/js/componentes/**`, `prototipo-caja/css/base.css` | T0 Fundación |
| `prototipo-caja/js/modulos/pin/**`, `js/modulos/turno/**`, `css/modulos/pin.css`, `css/modulos/turno.css` | T1 PIN, fichado, caja y turno |
| `prototipo-caja/js/modulos/armado/**`, `js/modulos/stock/**`, `css/modulos/armado.css`, `css/modulos/stock.css` | T2 Catálogo, armado y stock |
| `prototipo-caja/js/modulos/cobro/**`, `css/modulos/cobro.css` | T3 Ticket, cobro e impresión |
| `prototipo-caja/js/modulos/cliente/**`, `css/modulos/cliente.css` | T4 Pantalla del cliente |
| `docs/**`, `AGENTS.md`, `orca/**`, `prototipo/**` (v1) | Solo el coordinador, con aprobación de la persona |

**Regla:** solo editás archivos de tu carpeta. Si necesitás algo de un archivo ajeno (una acción nueva en el store, un componente compartido, un token), **no lo edites**: pedilo con
`orca orchestration ask --question "..." --options "..."` y seguí con lo demás mientras llega la respuesta.

## Cómo se conectan los módulos

- Cada módulo exporta `montar(contenedor, ctx)` desde `js/modulos/<modulo>/index.js`. `ctx` trae `{ store, canal, componentes, datos, formato }`.
- El módulo **lee** el store con `store.get()` / `store.suscribir(fn)` y **cambia** el estado solo con las acciones de `store.acciones.*`. Nunca muta el estado directo.
- La pantalla del cliente **solo** escucha el canal; no lee el store (R-03).
- Componentes compartidos (en `js/componentes/`): `tecladoNumerico`, `boton`, `hoja` (panel/hoja), `aviso` (toast), `autorizarEncargado` (S-11), `conteoBilletes`. Usalos; no los dupliques.

## Reglas de UI no negociables

- Táctil: controles ≥ 48 px, acción principal 64 px. **Nada de `<select>`, `hover` como única señal, ni inputs que abran el teclado del sistema**: se usa `tecladoNumerico`.
- Un solo botón primario (violeta) por zona. El texto del botón dice el resultado (“Cobrar $ 10.900 · Efectivo”).
- Formato es-AR siempre (`$ 10.900`, `1,5 kg`) con las funciones de `formato.js`.
- Rojo solo si algo está mal y hay una acción para resolverlo. Estados siempre con texto, no solo color.
- Nada de modales que tapen el ticket durante la venta (principio 3).
- Animaciones ≤ 250 ms con `--ease`; respetar `prefers-reduced-motion`.
- Textos en español rioplatense, cortos, sin “por favor” ni signos de exclamación.

## Uso de tokens (proyecto demo: gastar lo justo)

- **Leé solo las secciones que indica tu tarea.** No releas archivos enteros que ya leíste; buscá con `grep` la parte que necesitás.
- **Verificá con texto, no con imágenes:** usá el texto de la página, el DOM o la consola. **Máximo 3 capturas de pantalla por tarea**, y solo para confirmar algo visual que no se puede verificar de otra forma.
- **Nada fuera del alcance:** no refactorices, no agregues funciones que no pide la especificación, no escribas tests automatizados ni documentación extra.
- **Primero que ande, después que brille:** una pasada de implementación y una de ajuste. No iteres sobre detalles visuales finos: eso lo revisa la persona.
- **Mensajes cortos:** preguntas de una línea con opciones; el `worker_done` en 5–10 renglones.
- Si te trabás más de dos intentos en lo mismo, **preguntá** en lugar de seguir probando.

## Cómo terminar una tarea

1. Probá tu módulo en el navegador (servidor local) recorriendo los flujos `F-xx` de tu tarea, incluidos los casos de error.
2. Commit en tu rama con mensaje `T<n>: <qué> (F-xx, R-xx)`.
3. Reportá **una sola vez** con `orca orchestration send --type worker_done ... --outcome succeeded|failed` incluyendo `--task-id` y `--dispatch-id`, qué hiciste, qué quedó pendiente y qué archivos tocaste (`--files-modified`).
4. Si algo de la especificación no se puede hacer como está escrito, **no improvises**: preguntá.
