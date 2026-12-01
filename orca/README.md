# Construir la caja con Orca

## Estructura

```
Coordinador · Sonnet bajo (workspace UX-UI-Flashpass-Resto, rama caja/especificacion-v2)
 └─ T0 Fundación · Sonnet alto ─────► gate: aprobás la base
      ├─ T1 PIN, fichado, caja y turno · Sonnet medio  ┐
      ├─ T2 Catálogo, armado y stock   · Sonnet medio  │ en paralelo, cada uno en su
      ├─ T3 Ticket, cobro e impresión  · Sonnet medio  │ worktree y sus carpetas
      └─ T4 Pantalla del cliente       · Haiku         ┘
           └─ Revisión visual: vos  (T5 QA con Haiku, solo si lo pedís)
```

- **Contexto compartido:** [AGENTS.md](../AGENTS.md) + [docs/caja/](../docs/caja/README.md). Todos los workers arrancan de la misma rama.
- **Sin pisarse:** cada tarea tiene sus carpetas (tabla en AGENTS.md). Lo compartido lo hace T0 y los cambios pasan por el coordinador.
- **Dependencias:** T1–T4 esperan a T0 (`--deps`).
- **Comunicación:** los workers preguntan con `orca orchestration ask`; el coordinador avisa con `send --to @all`; tus decisiones llegan como gates.

## Consumo de tokens

| Palanca | Qué se hizo |
|---|---|
| Modelos | Nada en Opus. Sonnet donde hay lógica, Haiku donde es presentación. Coordinador en esfuerzo bajo. |
| Cantidad de agentes | 4 workers en lugar de 6: cada agente que arranca relee contexto y prueba en el navegador. |
| Lectura | Cada tarea dice qué secciones leer; nadie lee todo. |
| Pruebas | Verificación por texto/DOM/consola, máximo 3 capturas por tarea. |
| Alcance | Sin refactors, tests automatizados ni documentación extra. Dos intentos trabados → preguntar. |
| QA | Opcional; la revisión visual la hacés vos. |

El punto de mayor gasto es la fundación (T0): por eso va con más esfuerzo y con tu aprobación antes de lanzar el resto. Un error ahí lo pagan los cuatro workers.

## Pasos

1. En Orca: **Settings → Experimental → activar Orchestration**. Verificá con `orca status --json`.
2. El workspace **UX-UI-Flashpass-Resto** tiene que estar en `caja/especificacion-v2` con todo commiteado (los workers parten de esa rama).
3. Abrí un agente Claude con **Sonnet y esfuerzo bajo** en ese workspace y pegale [coordinador.md](coordinador.md).
4. Cuando avise que T0 terminó, mirá el prototipo (`python3 -m http.server -d prototipo-caja 8080` → <http://localhost:8080>) y respondé el gate.
5. Al final, revisalo vos y decidí correcciones.

## Archivos

| Archivo | Para qué |
|---|---|
| [coordinador.md](coordinador.md) | Prompt del coordinador, con la tabla de modelos |
| [tareas/T0-fundacion.md](tareas/T0-fundacion.md) | Base común |
| [tareas/T1-pin-fichado-y-turno.md](tareas/T1-pin-fichado-y-turno.md) | PIN, fichado, caja y turno |
| [tareas/T2-armado-y-stock.md](tareas/T2-armado-y-stock.md) | Catálogo, armado y stock |
| [tareas/T3-ticket-cobro-impresion.md](tareas/T3-ticket-cobro-impresion.md) | Ticket, cobro e impresión |
| [tareas/T4-pantalla-cliente.md](tareas/T4-pantalla-cliente.md) | Pantalla del cliente |
| [tareas/T5-qa-opcional.md](tareas/T5-qa-opcional.md) | QA, solo si lo pedís |
