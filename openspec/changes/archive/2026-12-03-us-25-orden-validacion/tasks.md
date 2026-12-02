# Tasks

## 1. Tests de orden

- [x] 1.1 Crear `apps/api/test/orden.api.test.ts` con los escenarios de desbloquear; verificar con `it('[US-25] CA1 …')` (22:05, u1 y B-060: 409 `FUERA_DE_SERVICIO`), `CA2` (25-nov a las 22:05, u3 con dos excesos y B-001: `FUERA_DE_SERVICIO`), `CA3` (25-nov a las 09:10, u3 bloqueada y B-060: `VEHICULO_NO_DISPONIBLE`), `CA4` (09:10, u1 con B-001 en curso y B-060: `VEHICULO_NO_DISPONIBLE`) y `CA5` (09:10, u1 con B-001 en curso y P-018: `PRESTAMO_ACTIVO`); en todos, el vehículo no cambia y no se crea préstamo. Los "Dado" preparan los préstamos con inserciones directas en la BD de prueba.
- [x] 1.2 Añadir en el mismo fichero el escenario de reservar sin id de criterio (22:05, u1 reserva B-060: `FUERA_DE_SERVICIO`, B-060 `AVERIADO`, sin reserva); verificar con `npx vitest run test/orden.api.test.ts`.
- [x] 1.3 Crear `apps/api/test/orden.domain.test.ts` con los pares sin escenario Gherkin (decisión 9): `USUARIO_BLOQUEADO` gana a `PRESTAMO_ACTIVO` en `validarReserva` y en `validarDesbloqueo`, con datos preparados en el contexto de las reglas; verificar con `npx vitest run test/orden.domain.test.ts`.
- [x] 1.4 Verificación integral: existe un test `[US-25] CA1` a `CA5`, los tests de US-1 a US-24 siguen en verde (ninguno se modifica), y `npm test` y `npm run build` están en verde. Si algún test de orden fallara por un orden distinto al de la spec, corregir `apps/api/src/domain/reservas.ts` y anotarlo en el resumen.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-25-orden-validacion --yes`), que añade el requisito de orden a `openspec/specs/prestamos/spec.md` y a `openspec/specs/reservas/spec.md`.
- US-26 deberá añadir R6 a la lista de reglas y su test de orden R5 antes que R6.
