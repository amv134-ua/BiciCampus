# Tasks

## 1. Tests de API

- [ ] 1.1 Crear `apps/api/test/fuera-de-estacion.api.test.ts` con `[US-10] CA1` (u2 reserva P-017 `FUERA_DE_ESTACION` en Z-01: 409 `VEHICULO_NO_DISPONIBLE`, P-017 sin cambios y ninguna reserva creada) y `[US-10] CA2` (u2 desbloquea P-017: 409 `VEHICULO_NO_DISPONIBLE`, P-017 sin cambios y ningún préstamo); verificar con `npx vitest run test/fuera-de-estacion.api.test.ts`.
- [ ] 1.2 Verificación integral: existen `[US-10] CA1` y `CA2`, los tests anteriores siguen en verde y `npm test` y `npm run build` (en `apps/api`) están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-10-impedir-reservar-fuera-de-estacion --yes`).
