# Design

## Context

La regla R2 de `validarReserva` (`apps/api/src/domain/reservas.ts`) solo acepta `DISPONIBLE` (o `RESERVADO` por el propio usuario al desbloquear), así que un vehículo `FUERA_DE_ESTACION` ya recibe `VEHICULO_NO_DISPONIBLE` (409) al reservar y al desbloquear; hay tests de dominio de esa regla. Faltan los tests de API con el escenario de US-10. Motivación: `proposal.md`; requisitos: `specs/reservas` y `specs/prestamos`. Decisiones: Puerta 1 · CR1 (2, 6).

## Goals / Non-Goals

**Goals:**
- Dejar demostrado por tests de API que un vehículo fuera de estación no se reserva ni se desbloquea, y reflejarlo en las specs.

**Non-Goals:**
- Cambiar código de producción, recoger el vehículo (US-9), límite de devoluciones libres (US-11) y UI.

## Decisions

- **Sin código de producción**: el comportamiento ya existe. Si un test de US-10 fallase, se corrige la spec o se avisa; el implementador no inventa requisitos.
- **Preparación de los tests**: en la BD de prueba se deja P-017 `FUERA_DE_ESTACION` con `zona_id` Z-01 y sin estación (el estado que deja US-7), con el reloj en el martes 1-dic-2026 09:55.
- **Tests**: `[US-10] CA1` (reservar) y `[US-10] CA2` (desbloquear) en `apps/api/test/fuera-de-estacion.api.test.ts`; comprueban 409, el código, que el vehículo no cambia y que no se crea reserva ni préstamo.

## Risks / Trade-offs

- [Los tests nacen en verde y no demuestran que antes fallaran] → Aceptado: el objetivo es fijar el contrato de C4 frente a regresiones.
