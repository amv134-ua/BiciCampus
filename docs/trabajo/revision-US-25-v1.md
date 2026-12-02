# Revisión US-25 · v1

**VEREDICTO: APROBADO**
Historia: US-25 · change `us-25-orden-validacion` · rama `us-25-orden-validacion` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Comprobaciones previas
- La Puerta 2 consta en `.claude/memory/decisiones.md`.
- Se comparó `ab34fc1..HEAD` (un único commit `[US-25] …`), porque `main` va por detrás.

## Tests y build
- `npm run build`: OK.
- `npm test`: 22 ficheros, 188 tests pasan / 0 fallan.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 (R1 antes que R2) | `apps/api/test/orden.api.test.ts`, `[US-25] CA1` | OK |
| CA2 (R1 antes que R3) | `orden.api.test.ts`, `[US-25] CA2` | OK |
| CA3 (R2 antes que R3) | `orden.api.test.ts`, `[US-25] CA3` | OK |
| CA4 (R2 antes que R4) | `orden.api.test.ts`, `[US-25] CA4` | OK |
| CA5 (R4 antes que R5) | `orden.api.test.ts`, `[US-25] CA5` | OK |
| Reservar, R1 antes que R2 (sin id de criterio) | `orden.api.test.ts`, «Orden de validación al reservar» | OK |
| R3 antes que R4, reservar y desbloquear (sin escenario Gherkin) | `apps/api/test/orden.domain.test.ts` | OK |

Los tests comprueban 409 y `code` esperado, vehículo sin cambios y sin préstamo ni reserva nuevos. Sin `.skip`, `.only` ni `.todo`.

## Hallazgos
- Bloqueante: ninguno.
- Mayor: ninguno.
- Menor: ninguno.

## Integridad
- El commit solo añade 2 ficheros de test y marca casillas de `tasks.md`. No toca specs, proposal, design, código de producción, dependencias, hooks ni CI. Ningún test existente se modifica.

## Informe de seguridad
Validación zod, SQL parametrizado, autorización por rol, XSS, secretos/eval, mensajes de error y dependencias: OK, sin cambios de producción en el diff (`package-lock.json` sin cambios).

## Spec desviada
Ninguna. El orden R5 antes que R6 queda pendiente para US-26, como anota el change.
