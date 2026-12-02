# Revisión US-24 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-24 · change `us-24-horario-y-bloqueo` · rama `us-24-horario-y-bloqueo` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:198` con el change exacto; rama correcta; árbol limpio salvo `docs/trabajo/historias-CR2.md` (ajeno, ignorado).

## Tests y build (Node 22.23.5)
- `npm run build`: OK (API y web).
- `npm test`: 20 ficheros, 180 pasan / 0 fallan. Sin `.skip`, `.only` ni `.todo` en los tests de US-24.
- Tests originales intactos: `git diff us-23-desbloquear-vehiculo...HEAD --name-status` solo muestra 5 ficheros de test nuevos (A) y ninguno modificado; contra `main`, los tests solo tienen inserciones. US-1 a US-23 intactos.

## Cobertura de criterios (`apps/api/test/restricciones.api.test.ts`)
| Criterio | Test | Estado |
|---|---|---|
| CA1 desbloquear a las 22:05 | línea 74: 409 `FUERA_DE_SERVICIO`, B-003 `DISPONIBLE`, 0 préstamos | OK |
| CA2 reservar a las 22:05 | línea 46: 409, `DISPONIBLE`, 0 reservas | OK |
| CA3 reservar a las 07:00 | línea 56: 201 | OK |
| CA4 desbloquear a las 22:00 | línea 83: 409 `FUERA_DE_SERVICIO` | OK |
| CA5 bloqueado desbloquea | línea 90: 409 `USUARIO_BLOQUEADO`, B-001 `DISPONIBLE`, sin préstamo nuevo | OK |
| CA6 bloqueado reserva | línea 62: 409 `USUARIO_BLOQUEADO`, `DISPONIBLE`, 0 reservas | OK |
| Un solo exceso no bloquea | línea 101: 201 | OK |
| El bloqueo termina a los 7 días | línea 108: 201 | OK |

Cálculo del bloqueo y orden de reglas, además en dominio:
- `bloqueo.domain.test.ts`: 30 días exactos sí bloquean, más de 30 no, segundo + 7 días ya no bloquea, `ahora` anterior no bloquea, el orden de entrada no importa.
- `horario.domain.test.ts`: 06:59, 07:00, 21:59, 22:00 y 22:05, en invierno y en verano (UTC+2).
- `restricciones.domain.test.ts`: orden R1, R2, R3, R4, R5.
- `restricciones.repositorio.test.ts`: `fin`, `inicio` + 4 h, préstamo no excedido, otro usuario.

## Puntos pedidos
1. Tests originales: sin alterar.
2. Horario: `Intl.DateTimeFormat` con `Europe/Madrid`, `hourCycle: 'h23'` y `hora >= 7 && hora < 22` (`horario.ts:1-16`); cambio de hora de verano cubierto por tests.
3. Bloqueo: `bloqueo.ts:11-19` aplica la diferencia entre pares consecutivos ordenados (`> 30 días` se descarta) y bloquea en `[t[i], t[i] + 7 d)`; `instantesDeExceso` (`repositorio.ts:85-96`) usa `fin` o `inicio` + 4 h. Coincide con la Puerta 2, punto 3.
4. Orden R1, R2, R3, R4, R5 en `reservas.ts:34-44`, compartido por `validarReserva` y `validarDesbloqueo`; 409 con `{ code, message }` (`app.ts:114-122` y `152-155`).
5. `usuarioBloqueado?` es opcional y `undefined` equivale a no bloqueado, así que los tests anteriores siguen en verde.
6. `desbloquearVehiculo` consulta `instantesDeExceso` dentro de `db.transaction` (`repositorio.ts:170-180`).
7. No hay `new Date()` ni `Date.now()` en `apps/api/src/domain/`; los `new Date(...)` con argumento están en `repositorio.ts`, que no es dominio.
8. Sin IA ni autenticación real.

## Integridad
No se tocan specs, `proposal.md` ni `design.md`; las casillas de `tasks.md` corresponden a trabajo hecho. Sin cambios en settings, hooks, workflows, épicas, `seed` ni `package*.json`. Commits con prefijo `[US-24]`.

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **M1 · MENOR** · `apps/api/src/domain/reservas.ts:6`: el `import { dentroDeHorario }` está en mitad del fichero, tras las constantes. No incumple ninguna norma; moverlo arriba si se retoca.

## Informe de seguridad
- Entrada: OK (`usuarioYVehiculo` valida el `:id` con `zod`, 422/404 previos; no hay entrada nueva).
- SQL: OK, `instantesDeExceso` usa `?`.
- Autorización: OK; usuario por `X-Usuario-Id` y el bloqueo se calcula por el propio usuario.
- Web, secretos, `.env*`, `eval`, comandos, mensajes de error sin trazas: OK.
- Dependencias: `package-lock.json` no cambia; no se ejecutó `npm audit`.

**Spec desviada:** ninguna.
