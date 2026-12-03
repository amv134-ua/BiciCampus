# Proposal

## Why

La interfaz de E2 (wireframe «Tu préstamo BC-7K3Q · Devolver en [estación]») debe mostrar el préstamo en curso del usuario y permitir devolverlo. Hoy la API solo entrega el préstamo en la respuesta de `POST /api/vehiculos/:id/desbloquear`; no hay ningún `GET` de préstamos. Si el usuario recarga la página, o cambia de usuario demo y vuelve, la interfaz pierde el `id` y el código `BC-…`, no puede devolver el vehículo y la API le rechaza cualquier reserva o desbloqueo con `PRESTAMO_ACTIVO`.

Refs: US-23 (#21, desbloquear). Es una consulta nueva sobre datos que ya existen; no sustituye a E2 ni cambia ninguna regla.

## What Changes

- Nuevo endpoint `GET /api/prestamos/en-curso`: devuelve el préstamo `EN_CURSO` del usuario de la cabecera `X-Usuario-Id`.
- Formato de la respuesta (decisión para la Puerta 2): `200` con `{ "prestamo": <Préstamo> }` si lo hay y `200` con `{ "prestamo": null }` si no tiene ninguno. Sin cabecera o con usuario desconocido: `422 ROL_NO_AUTORIZADO`, como en el resto de operaciones.
- Sin cambios en reservar, desbloquear, devolver ni en el mantenimiento. Solo `apps/api`.

**Fuera de este change (comprobado):** la regla R2 de E2 («para desbloquear sirve también `RESERVADO` por el mismo usuario») **ya está aplicada y probada** en `main` (requisito «Desbloquear la propia reserva» de la spec `prestamos`; tests `[US-26] CA2` y `[US-23] CA5` «Ajeno»). Por eso este change no la toca y no se referencia #24 (US-26).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `prestamos`: se añade el requisito «Consultar el préstamo en curso» (solo ADDED; los requisitos existentes no cambian).

## Impact

- Código: `apps/api/src/app.ts` (ruta nueva), `apps/api/src/repositorio.ts` (consulta del préstamo en curso por usuario) y, si procede, `apps/api/src/domain/prestamos.ts`.
- Tests: `apps/api/test/` con prueba de API por escenario.
- Sin migración de esquema ni dependencias nuevas.
- Habilita el change posterior `ui-e1-e2` de `apps/web`.
