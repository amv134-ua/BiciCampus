# Lecciones

## Mejoras pendientes (hallazgos menores aceptados)

- **US-6 · M1 (menor, no bloqueante).** El manejador de errores de `apps/api/src/app.ts` solo traduce `entity.parse.failed` a `422 PETICION_INVALIDA`. Otros errores del analizador de cuerpo (p. ej. cuerpo demasiado grande o codificación no soportada) salen con la respuesta por defecto de Express. Está fuera del alcance de la spec de `zonas`. Aceptado por una persona en la Puerta 3 de US-6 (`.claude/memory/decisiones.md`). Mejora futura: generalizar el manejador a cualquier error con `type` de body-parser. Origen: `docs/trabajo/revision-US-6-v1.md`.
