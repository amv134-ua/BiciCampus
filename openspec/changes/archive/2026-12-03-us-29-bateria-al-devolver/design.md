# Design

## Context

`devolverPrestamo` (US-27 y US-28) valida y finaliza el préstamo en una transacción y deja el vehículo `DISPONIBLE` en la estación, sin tocar la batería. E2 R11 fija el consumo `⌊minutos / 3⌋` para patinetes. Motivación y alcance: ver `proposal.md`; requisito en `specs/devoluciones/spec.md`. Decisiones aplicadas: Puerta 1 · E2 (7, 12).

## Goals / Non-Goals

**Goals:**
- Reflejar el consumo de batería al devolver un patinete, con mínimo 0, sin tocar las bicis.

**Non-Goals:**
- Excedidos (US-30), devolución libre (US-7), importes (E3) y UI.

## Decisions

- **Función pura** `bateriaTrasViaje(tipo, bateria, minutos)` en `apps/api/src/domain/devoluciones.ts`: para `PATINETE` devuelve `max(0, bateria − ⌊minutos/3⌋)`; para `BICI` devuelve la batería tal cual (nula). Sin reloj: usa los minutos del préstamo ya calculados.
- **Escritura**: en `devolverPrestamo`, tras validar y finalizar, se lee el vehículo con `vehiculoPorId` y, si es patinete con batería, se actualiza `vehiculo.bateria` en la misma transacción. Un rechazo retorna antes de escribir.
- **Verificación**: los tests leen la batería con `GET /api/vehiculos` o con la fila del vehículo; la respuesta del préstamo no cambia.
- **Datos**: P-017 (20 %) en ST-06 y P-001 (100 %) en ST-01 del estado semilla; los «Dado» solo desbloquean con el reloj inyectado.
- **Tests**: `[US-29] CA1` a `CA4` y un test de dominio de `bateriaTrasViaje` en los límites (0, 2, 3 minutos; batería que llega justo a 0).

## Risks / Trade-offs

- [P-017 a 20 % es el mínimo para desbloquear] → Es el dato semilla de los criterios; no se altera.
- [US-7 reutilizará la función] → Se deja en `domain/` para que la devolución libre no la duplique.
