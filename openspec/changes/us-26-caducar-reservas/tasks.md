# Tasks

## 1. Dominio

- [x] 1.1 Añadir `RESERVA_CADUCADA` a los códigos de rechazo y la regla R6 al final de `REGLAS` en `apps/api/src/domain/reservas.ts`, con la reserva propia en el contexto; R2 admite `RESERVADO` con reserva vigente propia solo al desbloquear; verificar con `it('[US-26] …')` de dominio (R5 antes que R6, reservar sigue exigiendo `DISPONIBLE`) y `npx vitest run test/orden.domain.test.ts`.
- [x] 1.2 Crear `apps/api/src/domain/mantenimiento.ts` con la función pura que selecciona reservas `ACTIVA` con `expiraEn <= ahora`; verificar con un test de dominio con límites (09:19, 09:20, 09:21).

## 2. Persistencia y rutas

- [x] 2.1 En `apps/api/src/repositorio.ts`, añadir la lectura de la última reserva del usuario sobre el vehículo, la caducidad transaccional (reserva `CADUCADA`, vehículo `RESERVADO` → `DISPONIBLE`) y el consumo de la reserva en `desbloquearVehiculo`, excluyendo la reserva propia de R4; verificar con los tests de 3.1.
- [x] 2.2 En `apps/api/src/app.ts`, añadir `POST /api/mantenimiento/ejecutar` (solo `GESTOR`, 422 `ROL_NO_AUTORIZADO` en otro caso, 200 `{ reservasCaducadas, prestamosExcedidos: 0 }`) y mapear `RESERVA_CADUCADA` a 409 con su mensaje; verificar con los tests de 3.1.

## 3. Tests de API

- [x] 3.1 Crear `apps/api/test/caducidad.api.test.ts` con `[US-26] CA1` (mantenimiento a las 09:21, P-002 `DISPONIBLE`, reserva `CADUCADA`, después u1 recibe `RESERVA_CADUCADA`), `CA2` (09:15, 201, reserva `CONSUMIDA`, préstamo `EN_CURSO` en ST-01), `CA3` (09:21 sin mantenimiento: `RESERVA_CADUCADA`, sin préstamo), `CA4` (09:22, u1 reserva B-001: 201), el escenario de reserva vigente que no caduca y el de rol no autorizado; verificar con `npx vitest run test/caducidad.api.test.ts`.
- [x] 3.2 Verificación integral: `[US-26] CA1` a `CA4` existen, los tests de US-1 a US-25 siguen en verde y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-26-caducar-reservas --yes`).
- US-30 ampliará `prestamosExcedidos` del mantenimiento.
