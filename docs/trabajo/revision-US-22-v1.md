# Revisión US-22 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-22 · change `us-22-reservar-vehiculo` · rama `us-22-reservar-vehiculo` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:162`; rama correcta; solo queda sin seguimiento `docs/trabajo/historias-CR2.md` (ajeno, ignorado).

## Tests y build (Node 22.23.5)
- `npm run build`: OK.
- `npm test`: 11 ficheros, 110 pasan / 0 fallan, sin fallos intermitentes.
- Sin `.skip`, `.only`, `.todo`, `dangerously` ni `eval(` en los tests de reservas ni en `apps/api/src`.

## Cobertura de criterios (`apps/api/test/reservas.api.test.ts`)
| Criterio | Test | Estado |
|---|---|---|
| CA1 reserva de P-002 | `[US-22] CA1`: 201, cuerpo completo con `creadaEn` 08:10Z (09:10 Madrid) y `expiraEn` 08:20Z, vehículo `RESERVADO`, estación ST-01 intacta, una sola reserva | OK |
| CA2 con préstamo en curso | `[US-22] CA2`: 409 `PRESTAMO_ACTIVO`, B-002 sigue `DISPONIBLE`, sin reservas | OK |
| CA3 reservado por otro | `[US-22] CA3`: 409 `VEHICULO_NO_DISPONIBLE`, P-003 sigue `RESERVADO` por u1 | OK |
| CA4 averiado | `[US-22] CA4`: 409 `VEHICULO_NO_DISPONIBLE`, B-060 sigue `AVERIADO` | OK |
| CA5 batería insuficiente | `[US-22] CA5`: 409 `BATERIA_INSUFICIENTE`, P-018 sigue `DISPONIBLE` | OK |
| CA6 con reserva activa | `[US-22] CA6`: 409 `PRESTAMO_ACTIVO`, B-002 `DISPONIBLE`, P-002 `RESERVADO`, una sola reserva | OK |
| Vehículo inexistente | 404 `VEHICULO_NO_ENCONTRADO` sin reserva creada | OK |
| Usuario no identificado | sin cabecera y `u9`: 422 `ROL_NO_AUTORIZADO`, B-003 `DISPONIBLE`, sin reservas | OK |

Además, tests de dominio y repositorio: R2 → R4 → R5 en orden; 20 % pasa y 19 % falla; una bici sin batería no falla R5; vigencia con `ahora == expiraEn` (no vigente); atomicidad de `crearReserva` (rollback); volver a llamar a `sembrar()` con datos existentes.

## Comprobaciones específicas
- **Tests originales intactos:** `git diff us-6-crear-zona...HEAD` solo añade 3 ficheros de test (275 líneas, ninguna borrada); no toca `seed.test.ts` ni ningún test de US-1 a US-6. (Contra `main`, `vehiculos.api.test.ts` figura modificado por el trabajo de US-5, no por este diff.)
- **`sembrar()`:** el `DELETE` de `prestamo` y `reserva` va antes del resto y respeta las claves foráneas; `seed.test.ts` pasa y hay un test específico de resembrado.
- **Orden y atomicidad:** R2 → R4 → R5 en `domain/reservas.ts`; usuario → vehículo existe → R2 → R4 → R5 como en la Puerta 2 (punto 6). `crearReserva` hace el `INSERT` y el `UPDATE` en una transacción.
- **Reloj y vigencia:** `reservaVigente` usa `ahora < expiraEn`; reloj inyectado con `createApp(db, { ahora })`; no hay `new Date()` ni `Date.now()` en `domain/`. `createApp(db)` sin segundo argumento sigue funcionando.
- **HTTP:** 201, 409, 404 y 422, todos con `{ code, message }`.
- **Integridad:** sin cambios en `openspec/specs`, `package*.json`, `.github`, `.claude/settings.json` ni `.claude/hooks`; todas las casillas de `tasks.md` respaldadas por tests. Sin IA ni autenticación real.

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **M1 · MENOR** · `apps/api/src/app.ts` (ruta `/reservar`): `:id` no se valida con `zod`. Se usa solo en una consulta parametrizada, no es explotable; mejora posible.
- **M2 · MENOR** · `apps/api/src/app.ts`: la validación R2/R4/R5 y el `INSERT` no comparten transacción. Con `better-sqlite3` síncrono y un solo proceso no hay carrera real; con varios procesos habría que unirlas.
- **M3 · MENOR** · `apps/api/src/domain/reservas.ts`: `validarReserva` recibe `_ahora` sin usarlo (reservado para US-24).

## Informe de seguridad
- Entrada: M1 (sin cuerpo ni query en este endpoint).
- SQL: OK, todo parametrizado.
- Autorización: OK. Exige usuario conocido (422) y no restringe por rol, como fija la Puerta 2 (punto 5); cada reserva se asocia al `usuarioId` de la cabecera.
- Web, secretos, `eval`, ficheros: OK. Mensajes de error fijos, sin trazas.
- Dependencias: `package-lock.json` no cambia; no se ejecutó `npm audit`.

**Spec desviada:** ninguna.
