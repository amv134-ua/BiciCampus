# Proposal

## Why

Un patinete dejado fuera de estación (US-7) no está al alcance de nadie: no debe poder reservarse ni desbloquearse (CR1 C4; E2 R2; historia US-10, issue #10).

## What Changes

- El código ya responde `VEHICULO_NO_DISPONIBLE` (409) a un vehículo `FUERA_DE_ESTACION` al reservar y al desbloquear (regla R2 de `domain/reservas.ts`, ya recogida en las specs `reservas` y `prestamos`). Este change no cambia el comportamiento: añade los escenarios de aceptación de US-10 a esas specs y los tests de API que los demuestran.
- CA1: u2 reserva P-017 `FUERA_DE_ESTACION` en Z-01 → `VEHICULO_NO_DISPONIBLE`. CA2: u2 lo desbloquea → `VEHICULO_NO_DISPONIBLE`. En ambos el vehículo no cambia y no se crea reserva ni préstamo.
- Fuera de alcance: recoger el vehículo (US-9), el límite de devoluciones libres (US-11) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `reservas`: el requisito «Solo se reserva un vehículo disponible» gana el escenario de `FUERA_DE_ESTACION`.
- `prestamos`: el requisito «Solo se desbloquea un vehículo disponible» gana el escenario de `FUERA_DE_ESTACION`.

## Impact

- Código: ninguno de producción. Solo tests nuevos en `apps/api/test/`.
- Contrato: `VEHICULO_NO_DISPONIBLE` ya existe (E2, 409 por decisión 2 de CR1).
- Decisiones aplicadas: Puerta 1 · CR1 (2, 6).
