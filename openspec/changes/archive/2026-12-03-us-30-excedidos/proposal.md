# Proposal

## Why

Un préstamo de más de 4 horas debe marcarse como excedido para que el recargo y la penalización de E3 y el bloqueo de usuario (R3) tengan dato real (épica E2, historia US-30, issue #28, regla R12). Hoy `excedido` nace en `false` y nunca cambia, salvo en datos preparados.

## What Changes

- Al devolver, el préstamo queda `excedido = true` si `minutos > 240` (decisión 10 de E2: «supera las 4 h» con `minutos` redondeados hacia arriba); 240 minutos exactos no es excedido (CA1, CA3, CA4).
- El proceso de mantenimiento marca `excedido = true` todo préstamo `EN_CURSO` cuya duración supera 240 minutos, aunque siga en curso, y lo cuenta en `prestamosExcedidos` (CA2). Uno de menos de 240 minutos no se marca (CA5).
- Se modifica el requisito «Proceso de mantenimiento»: `prestamosExcedidos` deja de valer siempre 0.
- Fuera de alcance: recargo y penalización (E3), devolución libre (US-7 reutilizará la misma función pura) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `devoluciones`: se añade el requisito del marcado al devolver.
- `mantenimiento`: se añade el marcado de excedidos y se modifica el requisito del proceso.

## Impact

- Código: función pura `esExcedido(minutos)` y `prestamosAExceder` en `apps/api/src/domain/` (`prestamos.ts`, `mantenimiento.ts`); `finalizarPrestamo` fija `excedido`; `repositorio.ts` guarda `excedido` al devolver y añade `marcarExcedidos(db, ahora)`; `app.ts` usa su resultado en el mantenimiento. Sin cambios de esquema.
- Contrato: sin códigos nuevos.
- Decisiones aplicadas: Puerta 1 · E2 (1, 10), Puerta 1 · CR1 (11) y Puerta 2 · US-26 y US-27.
