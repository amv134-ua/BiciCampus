# Proposal

## Why

Un préstamo debe poder terminar: el usuario devuelve el vehículo en una estación con un dock libre, el préstamo pasa a `FINALIZADO` con sus minutos y el vehículo queda `DISPONIBLE` allí (épica E2, historia US-27, issue #25, regla R10). Hoy solo se puede empezar un préstamo.

## What Changes

- Nueva capacidad `devoluciones`: `POST /api/prestamos/:id/devolver` con `{ estacionId }` responde 200 con el préstamo `FINALIZADO` (`fin` = reloj, `minutos` = duración redondeada hacia arriba al minuto, `estacionDestinoId` = la estación, `zonaDestinoId` nulo); el vehículo queda `DISPONIBLE` en esa estación (CA1, CA2).
- Se puede devolver pasadas las 22:00: R1 no limita devolver (CA3).
- El préstamo gana el campo `zonaDestinoId` (siempre nulo en una devolución en estación; decisión 10 de CR1), con columna nueva en el esquema. US-7 lo rellenará en la devolución libre.
- Se modifican los requisitos de `prestamos` que describen la forma del préstamo (añaden `zonaDestinoId` nulo al crearlo).
- Identificación: sin cabecera `X-Usuario-Id` o con usuario desconocido, `ROL_NO_AUTORIZADO` 422. Préstamo inexistente: `PRESTAMO_NO_ENCONTRADO` 404 (decisión 6 de E2). Cuerpo sin `estacionId` textual: `PETICION_INVALIDA` 422.
- Fuera de alcance, para US-28 (siguiente): `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA` y `PRESTAMO_NO_EN_CURSO`. Tampoco la batería (US-29), el marcado de excedidos (US-30), la devolución libre (US-7) ni la UI.
- **Aviso:** hasta que se fusione US-28, el endpoint no comprueba titular, estación ni dock. US-27 y US-28 deben fusionarse juntas.

## Capabilities

### New Capabilities
- `devoluciones`: devolver un préstamo en una estación.

### Modified Capabilities
- `prestamos`: el préstamo incluye `zonaDestinoId` (nulo al crearlo).

## Impact

- Código: `apps/api/src/db/schema.ts` y `db/seed.ts` (columna `zona_destino_id`), `domain/prestamos.ts` (tipo y función pura de finalización), `repositorio.ts` (leer préstamo y devolver en transacción), `app.ts` (ruta).
- Contrato: ruta y códigos de la épica y de las decisiones 6 de E2 y 10 de CR1.
- Decisiones aplicadas: Puerta 1 · E2 (4, 6, 7, 13), Puerta 1 · CR1 (10).
