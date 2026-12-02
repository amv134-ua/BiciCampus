# Tasks

## 1. Tests de aceptación

- [ ] 1.1 Tests `it('[US-4] CA1 …')` (P-018 en ST-07: `reservable = false` y marca "batería baja") e `it('[US-4] CA2 …')` (P-017 en ST-06: reservable y sin marca) en `apps/api/test/vehiculos.api.test.ts`; verificar que pasan sin cambiar código de producción.
- [ ] 1.2 Test `it('[US-4] CA3 …')` (P-001 en ST-01: reservable y sin marca); verificar que pasa.

## 2. Verificación

- [ ] 2.1 Si algún test falla, corregir `representarVehiculo` en `apps/api/src/domain/estaciones.ts` con el cambio mínimo y mencionarlo en el resumen; verificar que los tests `[US-2]` y `[US-3]` siguen pasando.
- [ ] 2.2 Verificación integral: hay un test `[US-4] CA1` a `CA3`, y `npm test` y `npm run build` en verde.
