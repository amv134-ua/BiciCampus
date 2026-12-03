# Tasks

## 1. Dominio

- [ ] 1.1 Añadir `esExcedido(minutos)` (`minutos > 240`) a `apps/api/src/domain/prestamos.ts` y hacer que `finalizarPrestamo` fije `excedido` con ella; verificar con un test de dominio en `apps/api/test/excedidos.domain.test.ts` (240 no, 241 sí).
- [ ] 1.2 Añadir `prestamosAExceder` a `apps/api/src/domain/mantenimiento.ts` (préstamos `EN_CURSO` sin marcar cuya duración con redondeo hacia arriba supera 240 minutos); verificar con tests de dominio (230, 240, 241 y 260 minutos, y uno ya finalizado).

## 2. Persistencia y ruta

- [ ] 2.1 En `apps/api/src/repositorio.ts`, guardar `excedido` en el `UPDATE` de `devolverPrestamo` y añadir `marcarExcedidos(db, ahora)` (transacción, devuelve cuántos marca); verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, hacer que `POST /api/mantenimiento/ejecutar` responda `prestamosExcedidos` con el resultado de `marcarExcedidos`; verificar con los tests de 3.1 y que los tests de US-26 siguen en verde.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/excedidos.api.test.ts` con `[US-30] CA1` (13:30 en ST-05: `FINALIZADO`, `excedido` true), `CA2` (mantenimiento a las 13:30: `EN_CURSO`, `excedido` true, `prestamosExcedidos` 1), `CA3` (13:10: `excedido` false), `CA4` (13:11: `excedido` true), `CA5` (mantenimiento a las 13:00: `excedido` false, 0) y un segundo mantenimiento que cuenta 0; verificar con `npx vitest run test/excedidos.api.test.ts`.
- [ ] 3.2 Verificación integral: existe un test `[US-30] CA1` a `CA5`, los tests de US-1 a US-29 siguen en verde y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-30-excedidos --yes`).
- US-7 (devolución libre) reutilizará `esExcedido` y `bateriaTrasViaje`.
