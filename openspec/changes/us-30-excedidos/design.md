# Design

## Context

`finalizarPrestamo` fija `minutos` pero deja `excedido` como estaba; el mantenimiento (US-26) devuelve `prestamosExcedidos: 0`. El bloqueo de usuario (R3, US-24) ya lee préstamos `excedido` y trata un préstamo en curso excedido con instante `inicio + 4 h` (`domain/bloqueo.ts`). Motivación y alcance: ver `proposal.md`; requisitos en `specs/`. Decisiones aplicadas: Puerta 1 · E2 (1, 10) y Puerta 1 · CR1 (11).

## Goals / Non-Goals

**Goals:**
- Marcar `excedido` al devolver y desde el mantenimiento con la misma regla `minutos > 240`.

**Non-Goals:**
- Recargo y penalización (E3), devolución libre (US-7), UI.

## Decisions

- **Regla pura única**: `esExcedido(minutos)` (`minutos > 240`) en `apps/api/src/domain/prestamos.ts`, usada por `finalizarPrestamo` (devolver) y por `prestamosAExceder` de `domain/mantenimiento.ts`. Los minutos de un préstamo en curso se calculan con el mismo redondeo hacia arriba que al devolver, con `ahora` inyectado.
- **Devolver**: `finalizarPrestamo` devuelve el préstamo con `excedido`; `devolverPrestamo` lo guarda en el mismo `UPDATE` de la transacción existente. La respuesta ya incluye `excedido`.
- **Mantenimiento**: `marcarExcedidos(db, ahora)` en `repositorio.ts`, en transacción propia: lee los préstamos `EN_CURSO` con `excedido = 0`, marca los que `prestamosAExceder` selecciona y devuelve cuántos. La ruta de mantenimiento responde `prestamosExcedidos` con ese valor. Ejecutarlo dos veces no cuenta dos veces el mismo préstamo.
- **Coherencia con el bloqueo**: el instante de exceso de un préstamo en curso sigue siendo `inicio + 4 h` (US-24); este change solo aporta el marcado.
- **Tests**: `[US-30] CA1` a `CA5` con reloj inyectable, un test de idempotencia del mantenimiento y tests de dominio de `esExcedido` (240, 241) y `prestamosAExceder`.

## Risks / Trade-offs

- [Dos transacciones en el mantenimiento: caducar y marcar] → Cada una es atómica por sí sola y no se afectan entre sí; la respuesta suma los resultados.
- [Un préstamo marcado por el mantenimiento y luego devuelto] → La devolución recalcula `excedido` con sus minutos finales, que siguen superando 240.
