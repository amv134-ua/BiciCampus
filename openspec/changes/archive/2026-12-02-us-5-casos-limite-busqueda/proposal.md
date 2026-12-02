# Proposal

## Why

La búsqueda de vehículos debe comportarse de forma clara con estaciones inactivas, vehículos en uso y filtros erróneos, para no dar resultados confusos (épica E1, US-5; reglas R1 y R5). Hoy los valores inválidos de los filtros se ignoran en silencio.

## What Changes

- Los filtros inválidos de `GET /api/vehiculos` devuelven 422 `{ code: "FILTRO_INVALIDO", message }`: `tipo` distinto de `BICI`/`PATINETE`, `bateriaMin` no numérico o fuera de 0–100 (Puerta 1 · E1 decisión 4).
- Validación de la query con `zod` (hallazgo M1 de la revisión de US-3).
- `estacionId` de una estación inactiva (`ST-09`): 200 con lista vacía (decisión 3). Un vehículo `EN_USO` (`estacionId` null) no aparece al filtrar por estación y sí en la lista general (decisión 6). Ambos comportamientos ya existen; se fijan con tests.
- Fuera de alcance: el filtro `estado` inválido (US-5 CA7 de CR1, change posterior), UI.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vehiculos`: rechazo de filtros inválidos y casos límite de la búsqueda.

## Impact

- Código: `apps/api/src/app.ts` (validación con `zod` y respuesta 422); posible helper de errores de negocio.
- Spec: dos requisitos nuevos en `vehiculos`.
- Tests: `apps/api/test/vehiculos.api.test.ts` con `it('[US-5] CAn …')` para CA1 a CA6.
- Contrato: código de error `FILTRO_INVALIDO` (E1, Puerta 1 decisión 4).
- Decisiones aplicadas: Puerta 1 · E1 (3, 4, 6, 8) y la revisión de US-3 (M1).
