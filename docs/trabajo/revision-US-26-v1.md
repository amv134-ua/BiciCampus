# Revisión US-26 · v1

**VEREDICTO: APROBADO**
Historia: US-26 · change `us-26-caducar-reservas` · rama `us-26-caducar-reservas` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Comprobaciones previas
- La Puerta 2 consta en `.claude/memory/decisiones.md`. Un solo commit `[US-26]` tras ella.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test`: 24 ficheros, 201 tests pasan / 0 fallan.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| Mantenimiento CA1 (reserva que caduca) | `apps/api/test/caducidad.api.test.ts`, `[US-26] CA1` | OK |
| Reserva vigente no caduca | `caducidad.api.test.ts` | OK |
| Solo GESTOR (422 `ROL_NO_AUTORIZADO`) | `caducidad.api.test.ts` | OK |
| Desbloquear la propia reserva (CA2) | `[US-26] CA2` | OK |
| Reserva expirada antes del mantenimiento (CA3) | `[US-26] CA3` | OK |
| Desbloquear tras el mantenimiento | dentro de CA1 | OK |
| Reservar tras caducar (CA4) | `[US-26] CA4` | OK |
| R5 antes que R6, R3 antes que R6, reservar exige `DISPONIBLE`, sin R6 si hubo préstamo posterior | `orden.domain.test.ts` | OK |
| Orden CA1–CA5 y requisitos modificados (R2) | tests de US-22, US-23, US-25 en verde | OK |

Sin `.skip`, `.only` ni `.todo`. Ningún test original modificado.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `caducidad.api.test.ts`: tres tests no llevan `CAk` en el nombre (no incumple norma).
- M2 · MENOR · `repositorio.ts` (`caducarReservas`): `prepare` dentro del bucle; correcto y atómico, solo ineficiente.

## Atomicidad y reglas
- `caducarReservas` va en `db.transaction`; el vehículo pasa a `DISPONIBLE` solo si sigue `RESERVADO`.
- `desbloquearVehiculo` valida todo (incluida R6) antes de consumir la reserva, dentro de la transacción: un rechazo no cambia estado.
- R4 excluye la reserva propia vigente; la caducada no cuenta. R6 va al final del orden. Dominio puro con `ahora` inyectado.

## Informe de seguridad
Autorización por rol (GESTOR), validación zod, SQL parametrizado, web, secretos/eval, mensajes de error y dependencias: OK. Sin cambios en specs, proposal, design, hooks, workflows, épicas ni semilla.

## Spec desviada
Ninguna.
