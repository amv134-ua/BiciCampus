# Proposal

## Why

Al devolver un patinete, su batería debe reflejar el consumo del viaje para que la siguiente persona sepa su carga real (épica E2, historia US-29, issue #27, regla R11). Hoy la devolución deja la batería como estaba.

## What Changes

- Al devolver un patinete en una estación, su batería baja `⌊minutos / 3⌋` puntos, con mínimo 0 (CA1 a CA3). Los `minutos` son los del préstamo, ya redondeados hacia arriba.
- Una bici no cambia: su batería sigue siendo nula (CA4).
- La actualización de la batería ocurre en la misma transacción que la finalización del préstamo; un rechazo no cambia la batería (decisión 7 de E2).
- Fuera de alcance: excedidos (US-30), devolución libre (US-7, que reutilizará la misma función pura) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `devoluciones`: se añade el requisito de consumo de batería.

## Impact

- Código: función pura `bateriaTrasViaje` en `apps/api/src/domain/devoluciones.ts` y su uso en `devolverPrestamo` (`repositorio.ts`). Sin cambios de esquema ni de ruta.
- Contrato: sin códigos nuevos.
- Decisiones aplicadas: Puerta 1 · E2 (7, 12) y Puerta 2 · US-27 y US-28.
