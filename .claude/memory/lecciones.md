# Lecciones

Lecciones aprendidas durante el hackathon: qué funcionó, qué falló y qué cambiaríamos. Alimenta `docs/evidencias/lecciones.md`.

- El revisor se bloqueó (bien) por árbol sucio y por faltar `vuelta_revision`: /ciclo debe commitear las decisiones de cada puerta y pasar siempre `vuelta_revision`.
- El implementador instaló las dependencias del stack sin pedir autorización, aunque su regla lo exige.
- Un merge de `main` en la rama de historia no lleva prefijo `[US-n]` (US-1, commit de merge `9d89d3e`): la trazabilidad debe buscar el commit de implementación, no el de merge.
- US-23: el implementador cumplió el criterio de aceptación pero no la decisión de diseño de atomicidad (validación y alta en una transacción) hasta que el revisor la señaló (H1, MAYOR en v1, resuelto en v2). Las decisiones de diseño deben pasar al checklist del implementador, no solo los criterios Gherkin.
- US-25: el orden de validación de reservar y desbloquear (R1 a R5) ya estaba implementado desde US-22 a US-24; la historia añadió solo requisitos y tests de orden, sin cambios de producción. R5 antes que R6 queda para US-26.
- US-30: el valor provisional `prestamosExcedidos = 0` del mantenimiento (US-26) se sustituyó por el cálculo real sin romper los tests de US-26; el dato diferido quedó registrado en `decisiones.md` al cerrar US-26. Las dependencias diferidas entre historias deben anotarse así en la Puerta 3 de la anterior.
- Al preparar la interfaz (2026-12-03) se creyó que la decisión 4 de la Puerta 2 de US-23 (desbloquear la propia reserva, R2) había quedado sin aplicar en US-26; era falso: está en la spec `prestamos` («Desbloquear la propia reserva») y en los tests `[US-26] CA2` y `[US-23] CA5`. Antes de abrir un change correctivo, comprobar spec y tests (y ejecutarlos), no solo las decisiones.
- /ciclo bloqueó un intento de leer `.claude/hints/` (regla 6: no leerlos) mientras se preparaba `ui-e1-e2`; se repitió la consulta sin esa ruta y no afectó al resultado: el guardarraíl funcionó (2026-12-03).
