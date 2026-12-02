# Tasks

## 1. Esquema y dominio

- [ ] 1.1 Añadir la columna `zona_destino_id` a `prestamo` en `apps/api/src/db/schema.ts` y el campo `zonaDestinoId` (nulo al crear) a `Prestamo` y `nuevoPrestamo` en `apps/api/src/domain/prestamos.ts`, y reflejarlo en la lectura y la respuesta del repositorio; verificar que los tests de US-23 siguen en verde con `zonaDestinoId` nulo.
- [ ] 1.2 Crear en `apps/api/src/domain/prestamos.ts` la función pura `finalizarPrestamo(prestamo, estacionId, ahora)` con `minutos = ceil((fin − inicio)/60 000)`; verificar con un test de dominio en `apps/api/test/devolucion.domain.test.ts` (40 min exactos, 30 min 01 s → 31, 35 min).

## 2. Persistencia y ruta

- [ ] 2.1 En `apps/api/src/repositorio.ts`, añadir `prestamoPorId` y `devolverPrestamo` (transacción: préstamo `FINALIZADO` con `fin`, `minutos`, `estacion_destino_id`; vehículo `DISPONIBLE` en esa estación); verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, añadir `POST /api/prestamos/:id/devolver` con cuerpo validado por zod: 422 `ROL_NO_AUTORIZADO`, 404 `PRESTAMO_NO_ENCONTRADO`, 422 `PETICION_INVALIDA`, 200 con el préstamo; verificar con los tests de 3.1.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/devolucion.api.test.ts` con `[US-27] CA1` (09:10 → 09:50, B-001 a ST-05: 200, `minutos` 40, B-001 `DISPONIBLE` en ST-05, origen ST-01, `zonaDestinoId` nulo, `fin` 09:50), `CA2` (09:10:00 → 09:40:01, `minutos` 31), `CA3` (21:30 → 22:05 en ST-01, 35 min), préstamo inexistente, usuario no identificado y cuerpo sin estación; verificar con `npx vitest run test/devolucion.api.test.ts`.
- [ ] 3.2 Verificación integral: existe un test `[US-27] CA1` a `CA3`, los tests de US-1 a US-26 siguen en verde y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-27-devolver-en-estacion --yes`).
- US-28 añade los rechazos (R7, R8, R9, `PRESTAMO_NO_EN_CURSO`); US-27 y US-28 se fusionan juntas.
