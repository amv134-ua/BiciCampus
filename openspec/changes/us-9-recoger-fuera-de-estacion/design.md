# Design

## Context

US-7 deja un patinete `FUERA_DE_ESTACION` con `zona_id` y sin estación. Nada permite sacarlo de ahí. El catálogo ya calcula `reservable` y la marca «batería baja» a partir del estado y la batería (`domain/estaciones.ts`), y la devolución ya valida estación y dock con `docksLibres` y `vehiculosPresentes`. Motivación y alcance: ver `proposal.md`; requisitos en `specs/recogida/spec.md`. Decisiones aplicadas: Puerta 1 · CR1 (2, 6, 7) y Puerta 1 · E2 (6).

## Goals / Non-Goals

**Goals:**
- Permitir que el operario recoja un vehículo fuera de estación y lo deje `DISPONIBLE` en una estación operativa con dock libre.

**Non-Goals:**
- Cola de incidencias y reparaciones (E4), reservar fuera de estación (US-10), límite de devoluciones libres (US-11) y UI.

## Decisions

- **Regla pura**: `validarRecogida` en `apps/api/src/domain/recogida.ts` recibe el rol, el vehículo, la estación (o `undefined`) y el número de presentes, y devuelve el primer fallo en el orden `ROL_NO_AUTORIZADO` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA`. Sin reloj: no depende de la hora.
- **Ruta**: `POST /api/vehiculos/:id/recoger` con cuerpo `{ estacionId }` validado con zod (estricto). Orden en la ruta: usuario y rol (`ROL_NO_AUTORIZADO` 422, también sin cabecera) → cuerpo (`PETICION_INVALIDA` 422) → vehículo (`VEHICULO_NO_ENCONTRADO` 404) → reglas puras (409).
- **Escritura atómica**: `recogerVehiculo(db, vehiculoId, estacionId)` en `repositorio.ts` relee vehículo y estación, cuenta los presentes, valida y, solo si todo va bien, deja `estado = 'DISPONIBLE'`, `estacion_id = estacionId` y `zona_id = NULL`, todo en una `db.transaction`. La batería no se toca.
- **Catálogo**: no se modifica; `reservable` y la marca dependen del estado y la batería, así que P-017 (17 %) queda `reservable` false con «batería baja» (CA1).
- **Tests**: `[US-9] CA1` a `CA5` (CA1 comprueba también el catálogo; CA3 prepara ST-07 con 12 presentes en la BD de prueba), los dos escenarios de orden y tests de dominio de `validarRecogida`.

## Risks / Trade-offs

- [El operario no tiene aún pantalla propia] → Fuera de alcance; el endpoint se prueba por la API.
- [Una estación sin docks tras una devolución concurrente] → La validación y la escritura van en la misma transacción síncrona de better-sqlite3, así que no hay carrera.
