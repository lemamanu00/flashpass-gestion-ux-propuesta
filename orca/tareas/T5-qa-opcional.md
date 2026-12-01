# T5 · Control de calidad (opcional)

**Depende de:** T1–T4 integrados · **Modelo:** Haiku · **No edita código**: reporta.

Se lanza **solo si la persona lo pide**. Por defecto la revisión visual la hace ella.

1. Levantá el prototipo integrado.
2. Recorré los flujos F-01 a F-21 y los errores simulados **verificando con el texto de la página y la consola, no con capturas**. Como máximo 5 capturas en total, solo para hallazgos ❌.
3. Contá los toques de los casos de §6 de la especificación.
4. Verificá las reglas de UI de AGENTS.md con chequeos del DOM (tamaños mínimos, ausencia de `<select>`, un primario por zona).
5. Reportá en el cuerpo del `worker_done` una tabla corta: flujo · ✅/⚠️/❌ · módulo responsable · cómo reproducir. Sin prosa.
