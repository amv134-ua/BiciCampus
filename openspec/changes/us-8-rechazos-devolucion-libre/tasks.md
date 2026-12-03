# Tasks

## 1. Dominio

- [ ] 1.1 En `apps/api/src/domain/devoluciones.ts`, añadir `zona` a `EntradaDevolucion`, los códigos `ZONA_NO_ENCONTRADA` y `ZONA_PROHIBIDA` en el orden titular → en curso → tipo → zona inexistente → zona prohibida → (estación) y hacer obligatorios `destino` y `tipoVehiculo` (menor M1 de US-7), actualizando los llamadores de los tests existentes solo con esos campos; verificar con `apps/api/test/rechazos-devolucion-libre.domain.test.ts` (cada regla y el orden entre pares) y que los tests de dominio previos siguen en verde.

## 2. Persistencia y ruta

- [ ] 2.1 En `apps/api/src/repositorio.ts`, hacer que `devolverPrestamo` lea la zona cuando el destino es zona y la estación solo cuando es estación (menor M2 de US-7), pasándolas a `validarDevolucion` y sin escribir en los rechazos; verificar con los tests de 3.1.
- [ ] 2.2 En `apps/api/src/app.ts`, mapear `ZONA_NO_ENCONTRADA` a 404 y `ZONA_PROHIBIDA` a 422 con `{ code, message }`, con una tabla de estado y mensaje por código; verificar con los tests de 3.1 y que los de US-27 a US-30 y US-7 siguen en verde.

## 3. Tests de API

- [ ] 3.1 Crear `apps/api/test/rechazos-devolucion-libre.api.test.ts` con `[US-8] CA1` (Z-02: `ZONA_PROHIBIDA`, P-017 `EN_USO`, destinos nulos), `CA4` (B-001 en Z-02: `DEVOLUCION_LIBRE_NO_PERMITIDA`), `CA6` (u2 en Z-02: `NO_ES_TITULAR`), `CA7` (Z-99: `ZONA_NO_ENCONTRADA` 404), `CA8` (estación y zona a la vez: `PETICION_INVALIDA`) y `CA9` (ni una ni otra: `PETICION_INVALIDA`); en todos, el préstamo y el vehículo no cambian; verificar con `npx vitest run test/rechazos-devolucion-libre.api.test.ts`.
- [ ] 3.2 Verificación integral: existen tests `[US-8] CA1`, `CA4`, `CA6`, `CA7`, `CA8` y `CA9`, los tests de US-1 a US-30, E3, E4 y US-7 siguen en verde (sin modificar aserciones) y `npm test` y `npm run build -w apps/api` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-8-rechazos-devolucion-libre --yes`).
- US-7 y US-8 se fusionan juntas; US-11 añade `DEVOLUCION_LIBRE_BLOQUEADA` tras `ZONA_PROHIBIDA`.
