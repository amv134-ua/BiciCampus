# Tasks

## 1. Dominio

- [ ] 1.1 Filtro `estado` y campos `zonaId` y `zonaNombre` (null si no está `FUERA_DE_ESTACION`) en `apps/api/src/domain/vehiculos.ts` y en el tipo del vehículo en `apps/api/src/domain/estaciones.ts`; verificar con tests unitarios del filtro `estado`, de su combinación con Y y de la zona nula en vehículos en estación.

## 2. Repositorio y endpoint

- [ ] 2.1 `todosLosVehiculos` con `LEFT JOIN zona` y los campos `zonaId` y `zonaNombre` en `apps/api/src/repositorio.ts`; verificar que un vehículo fuera de estación trae su zona y los demás null.
- [ ] 2.2 Lectura del parámetro `estado` (solo valores válidos) en `GET /api/vehiculos` en `apps/api/src/app.ts`; verificar con Supertest.

## 3. Tests de aceptación

- [ ] 3.1 Tests `it('[US-3] CA7 …')` y `it('[US-3] CA8 …')` con P-017 `FUERA_DE_ESTACION` en `Z-01` preparado en el "Dado"; verificar que pasan.
- [ ] 3.2 Tests `it('[US-3] CA9 …')` y `it('[US-3] CA10 …')`; verificar que pasan.
- [ ] 3.3 Verificación integral: los tests `[US-3] CA1` a `CA6` siguen pasando sin cambios, hay un test `[US-3] CA7` a `CA10`, y `npm test` y `npm run build` en verde.
