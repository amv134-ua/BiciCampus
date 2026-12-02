# Tasks

## 1. Datos y dominio

- [ ] 1.1 Añadir las tablas `reserva` y `prestamo` a `apps/api/src/db/schema.ts` (campos del diccionario de E2, sin semilla); verificar con un test de esquema en `apps/api/test/reservas.repositorio.test.ts`: ambas tablas existen, vacías tras la semilla, y `prestamo.codigo` es único.
- [ ] 1.2 Crear `apps/api/src/domain/reservas.ts` con `validarReserva` (R2 → R4 → R5, devuelve el primer fallo) y `nuevaReserva` (`expiraEn` = `creadaEn` + 10 min), con tests unitarios `apps/api/test/reservas.domain.test.ts`: cada regla por separado, el orden R2 antes que R4 antes que R5, la bici sin batería no falla R5, 20 % pasa y 19 % falla, y una reserva con `ahora = expiraEn` ya no cuenta como vigente; verificar con `npx vitest run test/reservas.domain.test.ts`.
- [ ] 1.3 Añadir al repositorio `vehiculoPorId`, `usuarioTieneReservaOPrestamo(db, usuarioId, ahora)` y `crearReserva(db, reserva)` (en transacción: inserta la reserva `ACTIVA` con id `RES-NNNN` y pasa el vehículo a `RESERVADO` sin tocar su estación); verificar en `apps/api/test/reservas.repositorio.test.ts`: tras reservar P-002 el vehículo está `RESERVADO` con su estación y hay una reserva `ACTIVA`, dos altas no repiten id y un fallo no deja datos a medias.

## 2. Endpoint

- [ ] 2.1 Hacer `createApp(db, opciones?)` con `ahora` inyectable (por defecto la hora real) sin romper los tests existentes, y extraer `usuarioActual(req)` de la lectura de `X-Usuario-Id`; verificar con `npm test` (los tests de US-1 a US-6 siguen en verde).
- [ ] 2.2 Registrar `POST /api/vehiculos/:id/reservar` en `apps/api/src/app.ts` con la respuesta 201 `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado }`; verificar con Supertest `it('[US-22] CA1 …')` en `apps/api/test/reservas.api.test.ts` (reloj fijado a las 09:10 de Madrid: P-002 `RESERVADO`, reserva `ACTIVA` con `creadaEn` 09:10 y `expiraEn` 09:20).
- [ ] 2.3 Cubrir las reglas de rechazo; verificar con `it('[US-22] CA2 …')` (u1 con B-001 en curso: 409 `PRESTAMO_ACTIVO`, B-002 sigue `DISPONIBLE`), `CA3` (P-003 reservado por u1, u2: 409 `VEHICULO_NO_DISPONIBLE`), `CA4` (B-060: 409 `VEHICULO_NO_DISPONIBLE`), `CA5` (P-018: 409 `BATERIA_INSUFICIENTE`) y `CA6` (u1 con reserva `ACTIVA` sobre P-002: 409 `PRESTAMO_ACTIVO`). Los "Dado" preparan reservas y préstamos con inserciones directas en la BD de prueba.
- [ ] 2.4 Responder 404 `VEHICULO_NO_ENCONTRADO` para un vehículo inexistente y 422 `ROL_NO_AUTORIZADO` sin cabecera o con `X-Usuario-Id: u9`; verificar con tests sin id de criterio (los escenarios adicionales de la spec) y comprobar que ninguno crea reserva ni cambia vehículos.
- [ ] 2.5 Verificación integral: existe un test `[US-22] CA1` a `CA6`, y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-22-reservar-vehiculo --yes`) para consolidar `openspec/specs/reservas/spec.md`.
