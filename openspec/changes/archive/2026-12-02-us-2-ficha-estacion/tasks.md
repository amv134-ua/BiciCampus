# Tasks

## 1. Dominio

- [x] 1.1 `representarVehiculo` en `apps/api/src/domain/estaciones.ts` (`bateria` null en bicis, `reservable`, `marca`); verificar con tests unitarios: P-018 (19) no reservable con marca, P-017 (20) reservable sin marca, bici reservable, vehículo `AVERIADO` no reservable.
- [x] 1.2 `fichaEstacion(estacion, vehiculos)`: disponibilidad + vehículos presentes ordenados por id; verificar con test unitario de orden y de exclusión de `EN_USO` y `FUERA_DE_ESTACION`.

## 2. Repositorio y endpoint

- [x] 2.1 `estacionActivaPorId` y `vehiculosDeEstacion` (con batería) en `apps/api/src/repositorio.ts`; verificar que ST-09 y un id inexistente no devuelven estación.
- [x] 2.2 `GET /api/estaciones/:id` en `apps/api/src/app.ts` con 200 y 404 `ESTACION_NO_ENCONTRADA` `{ code, message }`; verificar con Supertest.

## 3. Tests de aceptación

- [x] 3.1 Tests `it('[US-2] CA1 …')` (ST-08: 4 bicis, 2 patinetes, 9 docks libres) e `it('[US-2] CA2 …')` (ST-09 → 404 `ESTACION_NO_ENCONTRADA`); verificar que pasan.
- [x] 3.2 Tests `it('[US-2] CA3 …')` (orden B-056 … P-020) e `it('[US-2] CA4 …')` (P-018 `reservable = false` y marca "batería baja" en ST-07); verificar que pasan.
- [x] 3.3 Verificación integral: hay un test `[US-2] CA1` a `CA4`, y `npm test` y `npm run build` en verde.
