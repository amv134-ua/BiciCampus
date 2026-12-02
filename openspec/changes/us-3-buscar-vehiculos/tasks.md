# Tasks

## 1. Dominio

- [x] 1.1 `buscarVehiculos(vehiculos, filtros)` en `apps/api/src/domain/vehiculos.ts` (filtros con Y, `bateriaMin` solo patinetes, orden por id, representación común + `estacionId`); verificar con tests unitarios de cada filtro, de su combinación y de que un `EN_USO` no sale al filtrar por estación.

## 2. Repositorio y endpoint

- [x] 2.1 `todosLosVehiculos(db)` con batería y sin los vehículos de estaciones inactivas, en `apps/api/src/repositorio.ts`; verificar que devuelve los 80 vehículos de la semilla.
- [x] 2.2 `GET /api/vehiculos` en `apps/api/src/app.ts`: lee `tipo`, `estacionId`, `soloDisponibles` y `bateriaMin` y responde 200; verificar con Supertest.

## 3. Tests de aceptación

- [x] 3.1 Tests `it('[US-3] CA1 …')` y `it('[US-3] CA2 …')` (batería mínima en patinetes y en bicis); verificar que pasan.
- [x] 3.2 Tests `it('[US-3] CA3 …')`, `it('[US-3] CA4 …')` y `it('[US-3] CA5 …')` (solo disponibles, estación combinada, batería sin tipo); verificar que pasan.
- [x] 3.3 Test `it('[US-3] CA6 …')` (orden B-051 … P-018 en ST-07); verificar que pasa.
- [x] 3.4 Verificación integral: hay un test `[US-3] CA1` a `CA6`, y `npm test` y `npm run build` en verde.
