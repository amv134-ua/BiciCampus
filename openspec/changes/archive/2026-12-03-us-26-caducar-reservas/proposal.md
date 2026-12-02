# Proposal

## Why

Una reserva dura 10 minutos; si no se desbloquea debe caducar y dejar el vehículo libre para otros (épica E2, historia US-26, issue #24, reglas R2 y R6). Hoy la reserva expira solo a efectos del límite por usuario (R4), pero el vehículo queda `RESERVADO` para siempre y el usuario no puede desbloquear ni siquiera su propia reserva dentro de plazo.

## What Changes

- Nueva capacidad `mantenimiento`: `POST /api/mantenimiento/ejecutar` (rol `GESTOR`, sin restricción horaria) responde 200 con `{ reservasCaducadas, prestamosExcedidos }`. Marca `CADUCADA` toda reserva `ACTIVA` con `expiraEn <= ahora` y devuelve a `DISPONIBLE` su vehículo (Puerta 1 · E2, decisión 1). `prestamosExcedidos` vale 0 hasta US-30.
- Desbloquear la propia reserva dentro de plazo (R2): un vehículo `RESERVADO` por el mismo usuario con reserva vigente se desbloquea con 201; la reserva pasa a `CONSUMIDA` y el préstamo nace `EN_CURSO` en la estación del vehículo (CA2). Esa reserva no cuenta como `PRESTAMO_ACTIVO` en R4.
- `RESERVA_CADUCADA` (R6, HTTP 409): al desbloquear se devuelve si la última reserva del usuario sobre ese vehículo está caducada (por `expiraEn <= ahora` o ya `CADUCADA`) y el vehículo no ha cambiado de estado desde entonces (decisión 3). Se evalúa después de R5 (CA1 y CA3).
- Una reserva caducada no cuenta como reserva o préstamo en curso: el usuario puede reservar otro vehículo (CA4).
- Se modifica «Solo se desbloquea un vehículo disponible» (quita la remisión a US-26) y «Orden de validación al desbloquear» (añade R6 al final).
- Fuera de alcance: marcar préstamos excedidos (US-30), devolver (US-27 a US-29) y UI.

## Capabilities

### New Capabilities
- `mantenimiento`: proceso de mantenimiento que caduca reservas.

### Modified Capabilities
- `prestamos`: desbloquear la propia reserva, `RESERVA_CADUCADA`, R2 y orden con R6.
- `reservas`: la reserva caducada no cuenta como en curso.

## Impact

- Código: `apps/api/src/domain/reservas.ts` (R2 propia, R6), nuevo `domain/mantenimiento.ts`, `repositorio.ts` (caducar, consumir reserva), `app.ts` (ruta de mantenimiento y desbloqueo). Sin cambios de esquema.
- Contrato: `RESERVA_CADUCADA` ya existe en la épica; ruta nueva de la decisión 1.
- Decisiones aplicadas: Puerta 1 · E2 (1, 3, 4, 7, 11), Puerta 2 · US-22 a US-25.
