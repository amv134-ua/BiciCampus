# Proposal

## Why

Tras ver el listado (US-1), el usuario necesita abrir una estación y ver qué vehículos tiene para elegir cuál coger (épica E1, US-2). Hoy solo existe `GET /api/estaciones`.

## What Changes

- Nuevo endpoint `GET /api/estaciones/:id`: ficha de una estación activa con su disponibilidad (los mismos campos que el listado) y la lista de sus vehículos presentes (E1 R1, R2, R3, R6, R7).
- Vehículos ordenados por id; cada vehículo lleva `reservable` y la marca "batería baja" (batería < 20 %).
- Estación inactiva (`ST-09`) o inexistente: 404 `{ code: "ESTACION_NO_ENCONTRADA", message }` (Puerta 1 · E1, decisión 2).
- CR1 sobre US-2: sin cambio de requisitos; un vehículo `FUERA_DE_ESTACION` no está en ninguna ficha.
- Función pura de representación de vehículo en `apps/api/src/domain/`, reutilizable por la búsqueda (US-3/US-4; decisión 5).
- Fuera de alcance: búsqueda de vehículos (`GET /api/vehiculos`, US-3 a US-5), UI de la ficha, reservar.

## Capabilities

### New Capabilities

### Modified Capabilities
- `estaciones`: añade la consulta de la ficha de una estación con sus vehículos.

## Impact

- Código: `apps/api/src/app.ts` (ruta), `apps/api/src/domain/estaciones.ts` (ficha y vehículo), `apps/api/src/repositorio.ts` (consulta de estación por id y de sus vehículos con batería).
- Tests: `apps/api/test/` con `it('[US-2] CAn …')`.
- Contrato: forma de `Vehiculo` en respuestas (`id`, `tipo`, `estado`, `bateria`, `reservable`, `marca`).
- Decisiones aplicadas: Puerta 1 · E1 (2, 5, 6, 7, 8) y Puerta 1 · CR1 (9, último punto).
