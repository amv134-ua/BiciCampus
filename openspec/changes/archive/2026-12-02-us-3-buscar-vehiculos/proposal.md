# Proposal

## Why

El usuario necesita encontrar el vehículo que le conviene sin abrir estación por estación: por tipo, estación, disponibilidad o batería mínima (épica E1, US-3). Tras US-1 (listado) y US-2 (ficha) falta la búsqueda.

## What Changes

- Nuevo endpoint `GET /api/vehiculos` con los filtros `tipo`, `estacionId`, `soloDisponibles` y `bateriaMin`, combinables con Y (E1 R5).
- `bateriaMin` solo devuelve patinetes con batería mayor o igual; las bicis quedan fuera aunque no se indique `tipo`.
- Resultado ordenado por id (E1 R7); cada vehículo usa la misma representación que la ficha (`representarVehiculo` de US-2, Puerta 1 · E1 decisión 5) más `estacionId`.
- Sin filtros: todos los vehículos, incluidos los `EN_USO` (Puerta 1 · E1 decisión 6). Con `estacionId`, solo los presentes en esa estación.
- Función pura de filtrado en `apps/api/src/domain/`.
- Fuera de alcance: filtros inválidos y casos límite (`FILTRO_INVALIDO`, US-5), la marca de batería baja como historia propia (US-4; aquí solo se reutiliza), la UI de búsqueda y, del CR1, el filtro `estado` y los campos `zonaId`/`zonaNombre` (CA7 a CA10 de US-3), que serán un change posterior sobre esta spec.

## Capabilities

### New Capabilities
- `vehiculos`: búsqueda de vehículos con filtros combinables y representación común del vehículo.

### Modified Capabilities

## Impact

- Código: `apps/api/src/app.ts` (ruta), `apps/api/src/domain/` (filtrado), `apps/api/src/repositorio.ts` (consulta de todos los vehículos con batería).
- Tests: `apps/api/test/` con `it('[US-3] CAn …')` para CA1 a CA6.
- Contrato: `GET /api/vehiculos` y forma de la respuesta.
- Decisiones aplicadas: Puerta 1 · E1 (3, 5, 6, 7, 8).
