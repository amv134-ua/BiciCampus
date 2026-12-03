# Tasks

## 1. Dominio

- [ ] 1.1 Crear `apps/api/src/domain/devoluciones.ts` con `validarDevolucion` (pura) que devuelve el primer fallo en el orden `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`; verificar con `apps/api/test/rechazos-devolucion.domain.test.ts` (cada regla, estación inexistente como no operativa, 0 docks libres y el orden entre pares).

## 2. Persistencia y ruta

- [ ] 2.1 En `apps/api/src/repositorio.ts`, hacer que `devolverPrestamo` relea préstamo y estación (sin filtrar por `activa`), cuente los vehículos presentes, valide con `validarDevolucion` y finalice en la misma transacción, devolviendo el rechazo sin escribir; verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, mapear `NO_ES_TITULAR` a 422 y `PRESTAMO_NO_EN_CURSO`, `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA` a 409 con `{ code, message }`; verificar con los tests de 3.1.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/rechazos-devolucion.api.test.ts` con `[US-28] CA1` (u2 devuelve el préstamo de u1: `NO_ES_TITULAR`), `CA2` (ST-07 con 12 presentes: `ESTACION_LLENA`), `CA3` (ST-09: `ESTACION_NO_OPERATIVA`), `CA4` (ST-99: `ESTACION_NO_OPERATIVA`), `CA5` (u2 en ST-09: `NO_ES_TITULAR`) y `CA6` (segunda devolución: `PRESTAMO_NO_EN_CURSO` con minutos intactos); en todos, el préstamo y el vehículo no cambian; verificar con `npx vitest run test/rechazos-devolucion.api.test.ts`.
- [ ] 3.2 Verificación integral: existe un test `[US-28] CA1` a `CA6`, los tests de US-1 a US-27 siguen en verde y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-28-rechazos-devolucion --yes`).
- US-27 y US-28 se fusionan juntas; al fusionar, cerrar #25 y #26.
