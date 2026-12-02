# Proposal

## Why

El USUARIO quiere reservar un vehículo disponible durante 10 minutos para tenerlo bloqueado antes de desbloquearlo (épica E2, historia US-22, issue #20). Hoy la API solo consulta estaciones, vehículos y zonas: no existen reservas ni préstamos. US-23 (desbloquear), US-24 a US-26 y US-27 a US-30 se apoyan en las tablas y el reloj inyectable que introduce este change.

## What Changes

- Nuevo `POST /api/vehiculos/:id/reservar` → 201 con la reserva `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado }`. El vehículo pasa a `RESERVADO` y conserva su estación (Puerta 1 · E2, decisión 14); la reserva dura 10 minutos (`expiraEn = creadaEn + 10 min`, R6).
- Reglas de este change, en el orden de la tabla de E2: R2 (el vehículo debe estar `DISPONIBLE`) → `VEHICULO_NO_DISPONIBLE`; R4 (una sola reserva o préstamo en curso por usuario) → `PRESTAMO_ACTIVO`; R5 (patinete con batería ≥ 20 %) → `BATERIA_INSUFICIENTE`, también al reservar (Puerta 1 · E2, decisión 8).
- Estados HTTP según la decisión 4 de la Puerta 1 · E2: 409 para esos tres códigos. Vehículo inexistente: `VEHICULO_NO_ENCONTRADO`, 404 (decisión 6).
- Un rechazo no cambia ni el vehículo ni las reservas (decisión 7).
- Reloj inyectable: `createApp(db, { ahora })` con `ahora: () => Date` (por defecto la hora real) para que las reglas reciban `now: Date`.
- Esquema nuevo: tablas `reserva` y `prestamo` (campos del diccionario de E2), sin filas en la semilla.
- El usuario se identifica con `X-Usuario-Id` (Puerta 2 · US-6); sin cabecera o con un usuario desconocido, `ROL_NO_AUTORIZADO` (422).
- Fuera de alcance: desbloquear (US-23), horario y usuario bloqueado, R1 y R3 (US-24), orden global de validación (US-25), caducidad (US-26), `FUERA_DE_ESTACION` (US-10) y UI.

## Capabilities

### New Capabilities
- `reservas`: reservar un vehículo disponible durante 10 minutos con las reglas R2, R4 y R5.

### Modified Capabilities

(Ninguna. `vehiculos` y `estaciones` no cambian su contrato: un vehículo `RESERVADO` ya se representa en ambas.)

## Impact

- Código nuevo en `apps/api`: `src/domain/reservas.ts`, ampliación de `src/repositorio.ts`, `src/db/schema.ts`, `src/app.ts` (reloj y ruta) y tests `test/reservas.*.test.ts`.
- Contrato: endpoint `POST /api/vehiculos/:id/reservar`; códigos `VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO`, `BATERIA_INSUFICIENTE` (409), `VEHICULO_NO_ENCONTRADO` (404) y `ROL_NO_AUTORIZADO` (422).
- Decisiones aplicadas: Puerta 1 · E2 (4, 6, 7, 8, 11 y 14) y Puerta 2 · US-6.
