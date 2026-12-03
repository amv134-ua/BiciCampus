# Design

## Context

US-22 a US-26 permiten reservar, desbloquear y caducar. El préstamo nace `EN_CURSO` (`domain/prestamos.ts`, `repositorio.ts`) y no hay forma de terminarlo. E2 R10 define la transición `EN_CURSO` → `FINALIZADO` con el vehículo `DISPONIBLE` en la estación y los minutos usados. Motivación y alcance: ver `proposal.md`; requisitos en `specs/`. Decisiones aplicadas: Puerta 1 · E2 (4, 6, 7, 13) y Puerta 1 · CR1 (10).

## Goals / Non-Goals

**Goals:**
- Finalizar el préstamo en una estación con `fin`, `minutos` y `zonaDestinoId` nulo, y dejar el vehículo `DISPONIBLE` allí.

**Non-Goals:**
- `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`, `PRESTAMO_NO_EN_CURSO` (US-28), batería (US-29), excedidos (US-30), devolución libre (US-7), importes (E3).

## Decisions

- **Ruta**: `POST /api/prestamos/:id/devolver`, cuerpo `{ estacionId }` validado con zod. Sin cabecera `X-Usuario-Id` válida: 422 `ROL_NO_AUTORIZADO`; id de préstamo inexistente o mal formado: 404 `PRESTAMO_NO_ENCONTRADO`; cuerpo sin `estacionId` texto: 422 `PETICION_INVALIDA`.
- **Cálculo puro** en `domain/prestamos.ts`: `finalizarPrestamo(prestamo, estacionId, ahora)` devuelve el préstamo con `fin` ISO, `estacionDestinoId`, `zonaDestinoId` nulo y `minutos = ceil((fin − inicio) / 60 000)`, con `ahora` inyectado. Sin restricción horaria.
- **Escritura atómica** en `repositorio.ts`: en una transacción se relee el préstamo, se actualiza (`estado`, `fin`, `minutos`, `estacion_destino_id`, `zona_destino_id`) y el vehículo pasa a `DISPONIBLE` con `estacion_id` de la estación.
- **Esquema**: columna `zona_destino_id TEXT REFERENCES zona(id)` en `prestamo`; `Prestamo` y la respuesta incluyen `zonaDestinoId`. Cambio compatible con `CREATE TABLE IF NOT EXISTS` solo en BD nuevas: el seed del proyecto recrea la BD (`npm run seed`).
- **Sin comprobaciones de US-28**: el endpoint no valida titular, estación ni estado del préstamo todavía. Para no dejar una ventana insegura en `main`, US-27 y US-28 se fusionan juntas.
- **Tests**: `[US-27] CA1` a `CA3` con reloj inyectable (CA2 con segundos), más los escenarios de error, y un test de dominio de `minutos` en los límites (exacto, +1 s).

## Risks / Trade-offs

- [Endpoint sin validación hasta US-28] → Se fusionan juntas; se avisa en la PR.
- [BD existente sin columna nueva] → El seed recrea la BD; se documenta en la tarea de esquema.
