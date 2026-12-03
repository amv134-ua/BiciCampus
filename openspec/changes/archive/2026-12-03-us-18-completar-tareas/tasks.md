# Tasks

## 1. Dominio de completar (US-18, US-19, US-20)

- [x] 1.1 Añadir en `apps/api/src/domain/rebalanceo.ts` las funciones puras `validarCompletarTarea` (existe → `ASIGNADA` → titular) y `validarMovimiento` (ids repetidos, origen o destino igual a la estación de la tarea, lista vacía, vehículos `DISPONIBLE` en la estación de origen, docks del destino), con su test `apps/api/test/completar-tareas.domain.test.ts` (`[US-18] CA1`, `CA2`, `CA4` a `CA11`; `[US-19] CA1`, `CA2`, `CA6`; borde de docks exactos); verificar con `npx vitest run apps/api/test/completar-tareas.domain.test.ts` desde `apps/api`.

## 2. API: completar REPONER y RETIRAR (US-18, US-19)

- [x] 2.1 Añadir en `repositorio.ts` `completarTarea(db, id, usuario, cuerpo, ahora)` (una transacción: relee, valida, mueve los vehículos y marca la tarea `HECHA` con `hecha_en`) para `REPONER` y `RETIRAR`, y en `app.ts` la ruta `POST /api/tareas/:id/completar` solo para `OPERARIO` (rol → id con `zod` → tarea → `ASIGNADA` → titular → cuerpo con `zod` por tipo → vehículos → docks) con los códigos y estados HTTP de la spec; verificar con `apps/api/test/completar-reponer-retirar.api.test.ts` (`[US-18] CA1` a `CA15`, `[US-19] CA1` a `CA7`; que un rechazo deja tarea y vehículos intactos; un segundo operario creado en el «Dado»).

## 3. API: completar RECOGER y RECARGAR (US-20)

- [x] 3.1 Ampliar `completarTarea` para `RECOGER` (reutiliza `recogerVehiculo` con rol `OPERARIO`, sin duplicar `validarRecogida`) y `RECARGAR` (batería a 100 si el patinete está `DISPONIBLE` con estación); verificar con `apps/api/test/completar-recoger-recargar.api.test.ts` (`[US-20] CA1` a `CA7`, incluido el hilo de P-017 con la ficha de ST-02 mostrando `reservable` y la marca, y que `npm test` de `recogida.api.test.ts` sigue en verde).
- [x] 3.2 Comprobar con `npm test` en `apps/api` que `[US-16]`, `[US-17]` y `[US-21]` y las pruebas de recogida de CR1 siguen en verde sin cambiar sus aserciones; si alguna cambia, anotarlo para la Puerta 3.

## 4. Interfaz (US-18, US-19, US-20)

- [x] 4.1 En `apps/web/src/api.ts` añadir `api.completarTarea(id, cuerpo)`; en `errores.ts` añadir los mensajes de `TAREA_NO_ASIGNADA`, `NO_ES_TITULAR`, `VEHICULOS_INSUFICIENTES`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA` y `PETICION_INVALIDA` (los que aún no existan); verificar con `errores.test.tsx` (`[US-18] UI Cada código de completar tiene mensaje propio`).
- [x] 4.2 Crear `apps/web/src/FormularioCompletar.tsx` e integrarlo en `SeccionTareas.tsx` (botón «Completar» solo en las `ASIGNADA` al usuario elegido; formularios por tipo con etiquetas; `AvisoError`); verificar con `SeccionTareas.test.tsx` (`[US-18] UI …`, `[US-19] UI …`, `[US-20] UI …`) y que los `[US-16] UI` y `[US-17] UI` siguen en verde.
- [x] 4.3 Comprobar a mano en `npm run dev` con u4: ejecutar el rebalanceo, tomar una tarea `REPONER` y completarla con bicis de otra estación, forzar `ESTACION_LLENA` o `VEHICULO_NO_DISPONIBLE` a la vista, completar una `RECARGAR` y ver la batería al 100 % en la ficha, y la vista a 360 px sin desbordamiento. La hace una persona o la comunica el usuario; el implementador no marca esta casilla. Resultado (3-dic-2026): hecha por Andrés con `npm run dev` y pasa: completar una `REPONER` con bicis de otra estación, el error sale a la vista, una `RECARGAR` deja la batería al 100 % y a 360 px no hay desbordamiento.

## 5. Cierre del change

- [x] 5.1 Ejecutar `npm test` y `npm run build` en la raíz y verificar que ambos terminan en verde.
