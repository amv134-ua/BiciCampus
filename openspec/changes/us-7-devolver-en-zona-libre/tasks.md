# Tasks

## 1. Dominio

- [ ] 1.1 En `apps/api/src/domain/devoluciones.ts`, ampliar `validarDevolucion` con el destino (estación o zona) y el tipo de vehículo, añadir el código `DEVOLUCION_LIBRE_NO_PERMITIDA` (solo con zona y vehículo que no sea patinete) en el orden titular → en curso → tipo → estación → dock; verificar con `apps/api/test/devolucion-libre.domain.test.ts` (bici con zona, patinete con zona, estación sin cambios y el orden entre pares).
- [ ] 1.2 En `apps/api/src/domain/prestamos.ts`, añadir la función pura de finalización en zona (`zonaDestinoId` con valor, `estacionDestinoId` nulo, mismos `minutos` y `excedido`); verificar con tests de dominio.

## 2. Persistencia y ruta

- [ ] 2.1 En `apps/api/src/repositorio.ts`, hacer que `devolverPrestamo` acepte el destino zona: dejar el vehículo `FUERA_DE_ESTACION` con su `zona_id` y sin estación, llamar a `calcularTarifa` con `otrosRecargosCent` 100, guardar `zona_destino_id` y mantener la batería y la atomicidad; verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, aceptar `{ estacionId }` o `{ zonaId }` (exactamente uno, `PETICION_INVALIDA` en otro caso) y mapear `DEVOLUCION_LIBRE_NO_PERMITIDA` a 422; verificar con los tests de 3.1 y que los de US-27 a US-31 siguen en verde.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/devolucion-libre.api.test.ts` con `[US-7] CA1` (P-017 a Z-01: 200, `FUERA_DE_ESTACION` en Z-01, 200/100/300, `zonaDestinoId` Z-01, batería 17 %), `CA2` (B-001: `DEVOLUCION_LIBRE_NO_PERMITIDA`, sin cambios), `CA3` (u2 con BONO_PLUS a Z-03: 100/100/200), `CA4` (6,00 € ya pagados hoy: 0/100/100) y `CA5` (13:30, 260 min: 600/600/1200); verificar con `npx vitest run test/devolucion-libre.api.test.ts`.
- [ ] 3.2 Verificación integral: existe un test `[US-7] CA1` a `CA5`, los tests de US-1 a US-30 y de E3 siguen en verde y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-7-devolver-en-zona-libre --yes`).
- US-7 y US-8 se fusionan juntas; US-11 añade el límite de devoluciones libres.
