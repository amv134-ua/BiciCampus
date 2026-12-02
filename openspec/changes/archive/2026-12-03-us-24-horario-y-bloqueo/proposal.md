# Proposal

## Why

El USUARIO quiere conocer el motivo cuando no puede reservar ni desbloquear fuera de horario o por estar bloqueado (épica E2, historia US-24, issue #22). Hoy `reservar` y `desbloquear` solo aplican R2, R4 y R5 (US-22 y US-23): se puede reservar a las 03:00 y un usuario con excesos de uso no tiene ninguna restricción. R1 (horario) y R3 (usuario bloqueado) son las dos reglas que faltan de la tabla de E2, y US-25 verificará después el orden completo R1 a R5.

## What Changes

- R1: reservar y desbloquear solo se permiten de 07:00 a 22:00, todos los días, en `Europe/Madrid`. El intervalo es `[07:00, 22:00)`: las 07:00 están dentro y las 22:00 fuera (Puerta 1 · E2, decisión 2). Fuera de horario, `FUERA_DE_SERVICIO` con HTTP 409.
- R3: un usuario bloqueado no puede reservar ni desbloquear: `USUARIO_BLOQUEADO` con HTTP 409. El bloqueo no se guarda como estado: se calcula a partir de los préstamos `excedido` del usuario (E3 R5): dos préstamos excedidos con instantes de exceso a no más de 30 días bloquean al usuario durante 7 días desde el instante del segundo exceso.
- Las reglas se aplican en el orden de la tabla de E2: R1 → R2 → R3 → R4 → R5, en `POST /api/vehiculos/:id/reservar` y `POST /api/vehiculos/:id/desbloquear`.
- Un rechazo no cambia ni el vehículo ni las reservas ni los préstamos (decisión 7).
- Fuera de alcance: la vista «Mi cuenta», el aviso de «llevas 1 exceso» y los casos límite del bloqueo con historia propia en E3 (E3 R5 y R9), el orden global de validación (US-25), la caducidad (US-26) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `reservas`: se añade el requisito de horario de servicio y el de usuario bloqueado a la reserva.
- `prestamos`: se añaden los mismos dos requisitos al desbloqueo.

## Impact

- Código nuevo en `apps/api`: `src/domain/horario.ts`, `src/domain/bloqueo.ts`; cambios en `src/domain/reservas.ts` (lista de reglas R1 → R5), `src/repositorio.ts` (instantes de exceso del usuario), `src/app.ts` y tests `test/horario.domain.test.ts`, `test/bloqueo.domain.test.ts` y `test/restricciones.api.test.ts`. Sin cambios de esquema.
- Contrato: códigos `FUERA_DE_SERVICIO` y `USUARIO_BLOQUEADO` (409, decisión 4 de la Puerta 1 · E2).
- Decisiones aplicadas: Puerta 1 · E2 (2, 4 y 7), Puerta 2 · US-22 y Puerta 2 · US-23.
