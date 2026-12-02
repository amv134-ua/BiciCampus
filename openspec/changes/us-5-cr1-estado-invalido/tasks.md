# Tasks

## 1. Validación del estado

- [ ] 1.1 Mover `estado` al esquema `zod` `queryVehiculos` y quitar la lectura manual en `apps/api/src/app.ts`; verificar con tests Supertest de `estado=ROTO` y `estado=` vacío (422 `FILTRO_INVALIDO`, sin eco del valor) y de los cinco estados válidos (200).
- [ ] 1.2 Los tests `[US-3]` (incluidos CA7 a CA10 de CR1) y `[US-5] CA1` a `CA6` siguen pasando sin cambios; verificar con `npm test`.

## 2. Test de aceptación

- [ ] 2.1 Test `it('[US-5] CA7 …')` (`estado=ROTO` → 422 `FILTRO_INVALIDO`); verificar que pasa.
- [ ] 2.2 Verificación integral: hay un test `[US-5] CA1` a `CA7`, y `npm test` y `npm run build` en verde.
