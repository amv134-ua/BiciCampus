# Tasks

## 1. Dominio

- [ ] 1.1 Crear `bateriaTrasViaje(tipo, bateria, minutos)` en `apps/api/src/domain/devoluciones.ts` (patinete: `max(0, bateria − ⌊minutos/3⌋)`; bici: sin cambio); verificar con `apps/api/test/bateria.domain.test.ts` (2, 3 y 10 minutos; 63 minutos sobre 20 % da 0; bici con batería nula).

## 2. Persistencia

- [ ] 2.1 En `devolverPrestamo` de `apps/api/src/repositorio.ts`, actualizar la batería del patinete en la misma transacción tras finalizar, sin escribir en los rechazos; verificar con los tests de 3.1.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/bateria.api.test.ts` con `[US-29] CA1` (P-017, 09:40 → 09:50 en ST-06: 17 %), `CA2` (09:10 → 10:13: 0 %), `CA3` (P-001, 09:10 → 09:21 en ST-01: 97 %) y `CA4` (B-001: batería nula); verificar con `npx vitest run test/bateria.api.test.ts`.
- [ ] 3.2 Verificación integral: existe un test `[US-29] CA1` a `CA4`, los tests de US-1 a US-28 siguen en verde y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-29-bateria-al-devolver --yes`).
- US-7 (devolución libre) reutilizará `bateriaTrasViaje`.
