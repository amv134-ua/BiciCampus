# Design

## Context

US-22 a US-25 dejaron la reserva, el desbloqueo directo y la lista ordenada de reglas R1 a R5 en `apps/api/src/domain/reservas.ts`; `desbloquearVehiculo` valida y crea el préstamo en una transacción. Falta que la reserva caduque (R6) y que su titular pueda desbloquearla (R2 propia). Motivación y alcance: ver `proposal.md`; requisitos en `specs/`. Decisiones aplicadas: Puerta 1 · E2 (1, 3, 4, 7, 11).

## Goals / Non-Goals

**Goals:**
- Caducar reservas con el reloj inyectable mediante un endpoint de mantenimiento.
- Desbloquear la propia reserva y devolver `RESERVA_CADUCADA` en su caso.

**Non-Goals:**
- Marcar excedidos (US-30), devolver (US-27 a US-29), tarea programada ni UI.

## Decisions

- **Endpoint**: `POST /api/mantenimiento/ejecutar`, solo `GESTOR` (otro rol o sin cabecera: 422 `ROL_NO_AUTORIZADO`). Lógica pura de selección de reservas caducadas en `domain/mantenimiento.ts`; la escritura (reserva `CADUCADA`, vehículo `RESERVADO` → `DISPONIBLE`) en una transacción en `repositorio.ts`. `prestamosExcedidos` es 0 hasta US-30, que ampliará el requisito.
- **R2 propia al desbloquear**: el contexto de reglas añade la reserva del usuario sobre ese vehículo (vigente, caducada o ninguna). `validarReserva` mantiene R2 estricta (reservar sigue exigiendo `DISPONIBLE`); `validarDesbloqueo` admite `RESERVADO` si hay reserva vigente propia.
- **R4**: al desbloquear, la reserva vigente propia sobre este mismo vehículo no cuenta como ocupación; cualquier otra reserva vigente o préstamo en curso sí.
- **R6**: nueva regla al final de la lista. Se devuelve `RESERVA_CADUCADA` si la última reserva del usuario sobre el vehículo está caducada y no existe un préstamo de ese vehículo iniciado después de su `creadaEn` (el vehículo no ha cambiado de estado desde entonces, decisión 3). Con el vehículo `DISPONIBLE` (tras el mantenimiento) o `RESERVADO` con la reserva expirada del propio usuario, R2 pasa y R6 rechaza.
- **Consumir**: al desbloquear con reserva vigente propia, en la misma transacción la reserva pasa a `CONSUMIDA` y el préstamo se crea con `estacionOrigenId` de la estación del vehículo.
- **Tests**: `[US-26] CA1` a `CA4`, los escenarios adicionales, un test de dominio del par R5 antes que R6 (decisión 9) y un test de que R3 antes que R6 no se altera.

## Risks / Trade-offs

- [Reserva expirada sin mantenimiento deja el vehículo `RESERVADO` para otros] → Es el comportamiento pedido (CA3): hasta que corre el mantenimiento, otros reciben `VEHICULO_NO_DISPONIBLE`.
- [`prestamosExcedidos` fijo a 0] → Se documenta en el requisito; US-30 lo modifica.
- [US-22 M2 sigue abierto: reservar valida fuera de la transacción] → No se toca aquí.
