# Revisión US-28 · v1

**VEREDICTO: APROBADO**
Historia: US-28 · change `us-28-rechazos-devolucion` · rama `us-28-rechazos-devolucion` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test`: 28 ficheros, 226 tests pasan / 0 fallan.
- La Puerta 2 consta en `.claude/memory/decisiones.md`. Base de comparación: 713db02.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 `NO_ES_TITULAR` (422) | `apps/api/test/rechazos-devolucion.api.test.ts`, `[US-28] CA1` | OK |
| CA2 `ESTACION_LLENA` (ST-07 con 12 presentes, 409) | `[US-28] CA2` | OK |
| CA3 `ESTACION_NO_OPERATIVA` (ST-09, 409) | `[US-28] CA3` | OK |
| CA4 `ESTACION_NO_OPERATIVA` (ST-99, 409) | `[US-28] CA4` | OK |
| CA5 titular antes que estación (422) | `[US-28] CA5` | OK |
| CA6 `PRESTAMO_NO_EN_CURSO` (409, minutos y vehículo intactos) | `[US-28] CA6` | OK |
| Dominio: cada regla y el orden entre pares | `rechazos-devolucion.domain.test.ts` | OK |

Todos los tests de rechazo comparan préstamo y vehículo antes y después. Sin `.skip`, `.only` ni `.todo`.

## Comprobaciones pedidas
- Orden: `domain/devoluciones.ts` aplica titular, en curso, estación operativa y dock libre (Puerta 2).
- Atomicidad: `repositorio.ts` relee préstamo y estación, valida y finaliza en la misma `db.transaction`; un rechazo retorna antes de escribir.
- Códigos y HTTP: `app.ts` responde 422 para `NO_ES_TITULAR` y 409 para el resto, con `{ code, message }`.
- M1 de US-27: la estación se busca sin filtrar por `activa`; una inexistente da `ESTACION_NO_OPERATIVA` 409 y no llega a la clave foránea (sin 500).
- Tests originales: el diff solo añade dos ficheros de test nuevos; ninguno previo se toca.
- Integridad: sin cambios en specs, proposal, design, settings, hooks, workflows ni dependencias.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `app.ts:205`: el 404 de préstamo inexistente se evalúa antes que `PETICION_INVALIDA`. Herencia de US-27; no incumple la spec; sin acción.

## Informe de seguridad
Validación (regex del id y zod del cuerpo), SQL parametrizado, autorización (usuario válido y titular), web, secretos/eval, mensajes de error: OK. `npm audit` no verificado porque `package-lock.json` no cambia.

## Spec desviada
Ninguna. US-27 y US-28 se fusionan juntas.
