# Revisión US-23 · v1

**VEREDICTO: RECHAZADO** (`revisor-independiente`, vuelta 1)

- Historia: US-23 · change `us-23-desbloquear-vehiculo` · rama `us-23-desbloquear-vehiculo` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:183`; rama correcta; árbol limpio salvo `docs/trabajo/historias-CR2.md` (ajeno, ignorado).

## Tests y build (Node 22)
- `npm run build`: OK.
- `npm test`: 14 ficheros, 136 pasan / 0 fallan. Sin `.skip`, `.only` ni `.todo`.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 desbloqueo feliz | `prestamos.api.test.ts:28` | OK |
| Datos del préstamo creado | `prestamos.api.test.ts:28` y `prestamos.domain.test.ts` | OK |
| Códigos distintos | `prestamos.api.test.ts:52` (nombrado `CA1`, el escenario más cercano) | OK |
| CA2 batería 19 % | `prestamos.api.test.ts:63` | OK |
| CA3 batería 20 % | `prestamos.api.test.ts:71` | OK |
| CA4 averiado | `prestamos.api.test.ts:77` | OK |
| CA5 reservado por otro | `prestamos.api.test.ts:85` | OK |
| CA6 préstamo en curso | `prestamos.api.test.ts:99` | OK |
| Vehículo inexistente (404) | `prestamos.api.test.ts:112` | OK |
| Usuario no identificado (422) | `prestamos.api.test.ts:131` (`it.each`) | OK |

## Hallazgos
- **H1 · MAYOR · `apps/api/src/app.ts:156-167` y `apps/api/src/repositorio.ts:101-138`.**
  - Incumple la Puerta 2, punto 5 (`decisiones.md:187`) y `design.md` («Atomicidad»): ambos exigen validar y dar de alta en una sola transacción, y dicen que así «cierra M2 de US-22».
  - Lo que hay: la ruta valida (`usuarioTieneReservaOPrestamo` y `validarDesbloqueo`) fuera de la transacción; `crearPrestamo` solo envuelve el `INSERT` y el `UPDATE` y no vuelve a comprobar R2, R4 ni R5 dentro. M2 de US-22 sigue abierto.
  - Valoración: no es explotable hoy (`better-sqlite3` es síncrono y el handler no tiene `await`; con un solo proceso no hay carrera real), pero es una desviación de la decisión aprobada, no un cumplimiento. No afecta a la spec delta, que no habla de transacciones.
  - Corrección, una de dos: (a) hacer la validación dentro de `db.transaction` (releer vehículo, R4 y reglas, y devolver el código de rechazo desde dentro); (b) que una persona enmiende la Puerta 2 y el design y lo deje como mejora pendiente.
- **M1 · MENOR · `apps/api/src/app.ts:167`.** Se llama a `nuevoPrestamo(..., '')` y se descarta el código con un destructuring; funciona, pero es un rodeo (podría usarse un tipo sin código).
- **M2 · MENOR · `apps/api/src/domain/reservas.ts:47-53`.** `validarDesbloqueo` es un alias de `validarReserva`; coherente con el design (punto único para US-24).

## Puntos pedidos
1. Tests originales: ninguno de US-1 a US-22 modificado; el diff propio solo añade 3 ficheros de test (+268 líneas, 0 borradas).
2. Atomicidad: ver H1.
3. Refactor de `app.ts`: `usuarioYVehiculo` conserva el orden de US-22 (usuario 422, vehículo 404, R2→R4→R5 409); el esquema `idVehiculo` (`/^[A-Za-z0-9-]{1,20}$/`) acepta todos los ids reales; los tests de US-22 siguen en verde; cierra M1 de US-22.
4. Código `BC-XXXX`: `crypto.randomInt` sobre A-Z0-9, reintento hasta 20 veces con `SELECT` dentro de la transacción, generador inyectable y test con choque forzado.
5. R2→R4→R5 y 409/404/422: cubiertos y coherentes con la spec y la Puerta 2.
6. `EN_USO` sin estación: `estacion_id = NULL`, comprobado en el test del repositorio; el préstamo guarda `estacionOrigenId`.
7. Sin IA ni autenticación real.

## Integridad
Sin cambios en specs, `proposal.md`, `design.md`, `.claude/settings.json`, hooks, workflows ni `package*.json`. Las casillas de `tasks.md` corresponden a lo implementado, salvo la atomicidad (ver H1). Commits con prefijo `[US-23]`, salvo «Registra la Puerta 2 de US-23» (del flujo; menor).

## Informe de seguridad
- Entrada (`zod` del `:id`, sin cuerpo), SQL parametrizado, autorización (usuario identificado; la spec no pide más), web, secretos, `eval` y mensajes de error: OK.
- Dependencias: `package-lock.json` no cambia; `npm audit` no necesario.

**Spec desviada:** ninguna.

**Siguiente paso:** devolver al `implementador` con `vuelta_revision: 2` y la ruta de este veredicto.
