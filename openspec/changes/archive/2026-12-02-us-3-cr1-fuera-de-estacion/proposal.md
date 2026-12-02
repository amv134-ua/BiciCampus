# Proposal

## Why

El CR1 (`docs/epicas/CR1.md`) introduce el estado `FUERA_DE_ESTACION` y las zonas de devolución. El catálogo de vehículos (US-3) debe poder mostrarlos y filtrarlos por estado, con la zona en la que están (CR1 C4 y C8; E1 R5).

## What Changes

- Nuevo filtro `estado` en `GET /api/vehiculos`, combinable con Y con los de E1 R5. Valores válidos: `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO`, `FUERA_DE_ESTACION` (Puerta 1 · CR1 decisión 8).
- Cada vehículo del catálogo gana `zonaId` y `zonaNombre`, nulos si no está `FUERA_DE_ESTACION` (decisión 9).
- `soloDisponibles` sigue dejando solo los `DISPONIBLE`, por lo que excluye al `FUERA_DE_ESTACION` (C4); no requiere código nuevo, solo test.
- Nuevos criterios CA7 a CA10 de US-3; CA1 a CA6 no cambian.
- Fuera de alcance: error `FILTRO_INVALIDO` para un `estado` inválido (US-5 CA7 de CR1), crear zonas (US-6), devolver y recoger (US-7 a US-10), UI.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vehiculos`: el filtro `estado` y los campos `zonaId` y `zonaNombre` del catálogo.

## Impact

- Código: `apps/api/src/domain/vehiculos.ts` (filtro `estado`, campos de zona), `apps/api/src/domain/estaciones.ts` (tipo del vehículo con zona), `apps/api/src/repositorio.ts` (JOIN con `zona`), `apps/api/src/app.ts` (lectura del parámetro `estado`).
- Datos: sin cambios de esquema; la tabla `zona` y `vehiculo.zona_id` ya existen (US-1).
- Tests: `apps/api/test/` con `it('[US-3] CA7 …')` a `CA10`.
- Contrato: forma de la respuesta de `GET /api/vehiculos`. La ficha de estación no cambia (un `FUERA_DE_ESTACION` no aparece en ninguna).
- Decisiones aplicadas: Puerta 1 · CR1 (8, 9), Puerta 1 · E1 (8), Puerta 2 · US-3.
