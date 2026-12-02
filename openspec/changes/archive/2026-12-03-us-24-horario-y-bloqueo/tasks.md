# Tasks

## 1. Dominio y datos

- [x] 1.1 Crear `apps/api/src/domain/horario.ts` con `dentroDeHorario(ahora)` en `Europe/Madrid` con el intervalo `[07:00, 22:00)`; tests en `apps/api/test/horario.domain.test.ts`: 06:59 fuera, 07:00 dentro, 21:59 dentro, 22:00 fuera y 22:05 fuera, y el mismo comportamiento en horario de verano (instante UTC distinto, misma hora local); verificar con `npx vitest run test/horario.domain.test.ts`.
- [x] 1.2 Crear `apps/api/src/domain/bloqueo.ts` con `usuarioBloqueado(excesos, ahora)`; tests en `apps/api/test/bloqueo.domain.test.ts`: dos excesos del 2-nov y el 20-nov bloquean el 25-nov, un solo exceso no bloquea, dos excesos a más de 30 días no bloquean, a exactamente 30 días sí, `ahora` justo en segundo + 7 días ya no bloquea, `ahora` anterior al segundo exceso no bloquea, y el orden de la lista de entrada no importa.
- [x] 1.3 Ampliar la lista de reglas de `apps/api/src/domain/reservas.ts` a R1 → R2 → R3 → R4 → R5 (contexto con `usuarioBloqueado` y `ahora`) compartida por `validarReserva` y `validarDesbloqueo`; tests de dominio sobre `apps/api/test/reservas.domain.test.ts` y `prestamos.domain.test.ts` sin modificar los existentes (nuevos ficheros o bloques nuevos): `FUERA_DE_SERVICIO` gana a `VEHICULO_NO_DISPONIBLE`, `USUARIO_BLOQUEADO` gana a `PRESTAMO_ACTIVO` y pierde frente a `VEHICULO_NO_DISPONIBLE`; los tests de US-22 y US-23 siguen en verde.
- [x] 1.4 Añadir `instantesDeExceso(db, usuarioId)` al repositorio y usarlo en `desbloquearVehiculo` (dentro de su transacción); verificar en `apps/api/test/restricciones.repositorio.test.ts`: `fin` de un préstamo finalizado excedido, `inicio` + 4 h de uno en curso y que un préstamo no excedido no cuenta.

## 2. Endpoints

- [x] 2.1 Aplicar R1 y R3 en `POST /api/vehiculos/:id/reservar` (consulta de los excesos antes de validar) y respuesta 409 con `{ code, message }`; verificar con Supertest en `apps/api/test/restricciones.api.test.ts`: `it('[US-24] CA2 …')` (22:05, `FUERA_DE_SERVICIO`, B-003 `DISPONIBLE`), `CA3` (07:00, 201) y `CA6` (u3 con dos excesos el 25-nov, `USUARIO_BLOQUEADO`, B-001 `DISPONIBLE`).
- [x] 2.2 Aplicar R1 y R3 en `POST /api/vehiculos/:id/desbloquear`; verificar con `it('[US-24] CA1 …')` (22:05, `FUERA_DE_SERVICIO`), `CA4` (22:00, `FUERA_DE_SERVICIO`) y `CA5` (u3 bloqueada, `USUARIO_BLOQUEADO`, B-001 `DISPONIBLE`), más los escenarios adicionales de la spec sin id de criterio: un solo exceso no bloquea (201) y el bloqueo termina a los 7 días (201). Los "Dado" insertan préstamos `excedido` de u3 directamente en la BD de prueba.
- [x] 2.3 Verificación integral: existe un test `[US-24] CA1` a `CA6`, los tests de US-1 a US-23 siguen en verde (ninguno se modifica), y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-24-horario-y-bloqueo --yes`), que añade los requisitos a `openspec/specs/reservas/spec.md` y `openspec/specs/prestamos/spec.md`.
