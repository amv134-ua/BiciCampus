# Tasks

## 1. Datos y dominio

- [ ] 1.1 Añadir la tabla `usuario(id, nombre, rol)` a `apps/api/src/db/schema.ts` y sembrar u1 a u5 en `apps/api/src/db/seed.ts` (u1 Laia Ferrer `USUARIO`, u2 Marc Soler `USUARIO`, u3 Nerea Climent `USUARIO`, u4 Pau Gisbert `OPERARIO`, u5 Joan Martí `GESTOR`); verificar con un test de la semilla (5 usuarios, u5 `GESTOR`) en `apps/api/test/zonas.repositorio.test.ts`.
- [ ] 1.2 Crear `apps/api/src/domain/usuarios.ts` (`puedeCrearZona(rol)`) y `apps/api/src/domain/zonas.ts` (validación del alta y representación de zona) con tests unitarios `apps/api/test/zonas.domain.test.ts`: solo `GESTOR` puede crear; nombre vacío o con solo espacios y tipo fuera de `LIBRE`/`PROHIBIDA` se rechazan; verificar con `npx vitest run test/zonas.domain.test.ts`.
- [ ] 1.3 Añadir al repositorio `todasLasZonas`, `crearZona` (id `Z-` + siguiente número con dos cifras, en transacción) y `usuarioPorId`; verificar en `apps/api/test/zonas.repositorio.test.ts`: 3 zonas semilla ordenadas por id, la zona creada recibe un id con patrón `^Z-\d{2,}$` distinto de los existentes, y dos altas seguidas no repiten id.

## 2. Endpoints

- [ ] 2.1 Registrar `GET /api/zonas` en `apps/api/src/app.ts`; verificar con Supertest `it('[US-6] CA1 …')` en `apps/api/test/zonas.api.test.ts` (200 y Z-01, Z-02, Z-03 con nombre y tipo).
- [ ] 2.2 Registrar `POST /api/zonas` con la cabecera `X-Usuario-Id`, el rol comprobado antes del cuerpo, esquema `zod` y respuesta 201 `{ id, nombre, tipo }`; verificar con `it('[US-6] CA2 …')` (u5 crea "Zona de prueba" `LIBRE`: 201, id con patrón, tipo `LIBRE`) y `it('[US-6] CA3 …')` (u1 y u4: 422 `ROL_NO_AUTORIZADO` y la lista sigue con 3 zonas).
- [ ] 2.3 Cubrir `it('[US-6] CA4 …')` (tras el alta de u5, `GET /api/zonas` devuelve 4 zonas: las tres semilla y "Zona de prueba" `LIBRE`).
- [ ] 2.4 Responder 422 con `{ code: "PETICION_INVALIDA", message }` ante cuerpo inválido y `ROL_NO_AUTORIZADO` sin cabecera o con usuario desconocido; verificar con tests sin id de criterio para `nombre` vacío, `tipo=OTRA`, cuerpo sin `tipo`, petición sin `X-Usuario-Id` y `X-Usuario-Id: u9`, y que ninguna crea zona.
- [ ] 2.5 Verificación integral: existe un test `[US-6] CA1` a `CA4`, y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-6-crear-zona --yes`) para consolidar `openspec/specs/zonas/spec.md`.
