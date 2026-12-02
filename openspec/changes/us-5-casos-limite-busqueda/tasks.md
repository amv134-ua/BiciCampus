# Tasks

## 1. Validación de filtros

- [ ] 1.1 Esquema `zod` de la query de `GET /api/vehiculos` y respuesta 422 `{ code: 'FILTRO_INVALIDO', message }` con mensaje genérico en `apps/api/src/app.ts`; verificar con tests Supertest de `tipo=MOTO`, `bateriaMin=abc`, `bateriaMin=101`, `bateriaMin=-1` y `bateriaMin=` vacío, y que el cuerpo no contiene el valor recibido.
- [ ] 1.2 Los tests `[US-3]` existentes siguen pasando sin cambios; verificar con `npm test`.

## 2. Tests de aceptación

- [ ] 2.1 Tests `it('[US-5] CA4 …')`, `it('[US-5] CA5 …')` e `it('[US-5] CA6 …')` (422 `FILTRO_INVALIDO`); verificar que pasan.
- [ ] 2.2 Tests `it('[US-5] CA1 …')` (ST-09: 200 y lista vacía), `it('[US-5] CA2 …')` y `it('[US-5] CA3 …')` (P-001 `EN_USO` preparado en el "Dado"); verificar que pasan sin cambiar código de producción.
- [ ] 2.3 Verificación integral: hay un test `[US-5] CA1` a `CA6`, y `npm test` y `npm run build` en verde.
