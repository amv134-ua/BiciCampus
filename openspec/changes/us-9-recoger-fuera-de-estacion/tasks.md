# Tasks

## 1. Dominio

- [ ] 1.1 Crear `apps/api/src/domain/recogida.ts` con `validarRecogida` (pura) que devuelve el primer fallo en el orden `ROL_NO_AUTORIZADO`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`; verificar con `apps/api/test/recogida.domain.test.ts` (cada regla, estación inexistente como no operativa, 0 docks libres y el orden entre pares).

## 2. Persistencia y ruta

- [ ] 2.1 En `apps/api/src/repositorio.ts`, añadir `recogerVehiculo` (transacción: releer vehículo y estación, contar presentes, validar y dejar el vehículo `DISPONIBLE` en la estación con `zona_id` nulo, sin tocar la batería; sin escribir en los rechazos); verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, añadir `POST /api/vehiculos/:id/recoger` con cuerpo `{ estacionId }` validado por zod: 422 `ROL_NO_AUTORIZADO` (incluida la petición sin usuario), 422 `PETICION_INVALIDA`, 404 `VEHICULO_NO_ENCONTRADO`, 409 `VEHICULO_NO_DISPONIBLE`, `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA`, 200 con el vehículo; verificar con los tests de 3.1.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/recogida.api.test.ts` con `[US-9] CA1` (u4 recoge P-017 a ST-02: `DISPONIBLE` en ST-02, `reservable` false y marca «batería baja» en el catálogo), `CA2` (u1: `ROL_NO_AUTORIZADO`), `CA3` (ST-07 llena: `ESTACION_LLENA`, P-017 sigue fuera de estación), `CA4` (ST-09: `ESTACION_NO_OPERATIVA`), `CA5` (B-001: `VEHICULO_NO_DISPONIBLE`) y los dos escenarios de orden; en los rechazos, el vehículo no cambia; verificar con `npx vitest run test/recogida.api.test.ts`.
- [ ] 3.2 Verificación integral: existe un test `[US-9] CA1` a `CA5`, los tests anteriores siguen en verde y `npm test` y `npm run build` (en `apps/api`) están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-9-recoger-fuera-de-estacion --yes`).
- US-10 impide reservar y desbloquear un vehículo fuera de estación.
