# Lecciones

Lecciones aprendidas durante el hackathon: qué funcionó, qué falló y qué cambiaríamos. Alimenta `docs/evidencias/lecciones.md`.

- El revisor se bloqueó (bien) por árbol sucio y por faltar `vuelta_revision`: /ciclo debe commitear las decisiones de cada puerta y pasar siempre `vuelta_revision`.
- El implementador instaló las dependencias del stack sin pedir autorización, aunque su regla lo exige.
- Un merge de `main` en la rama de historia no lleva prefijo `[US-n]` (US-1, commit de merge `9d89d3e`): la trazabilidad debe buscar el commit de implementación, no el de merge.
- US-23: el implementador cumplió el criterio de aceptación pero no la decisión de diseño de atomicidad (validación y alta en una transacción) hasta que el revisor la señaló (H1, MAYOR en v1, resuelto en v2). Las decisiones de diseño deben pasar al checklist del implementador, no solo los criterios Gherkin.
