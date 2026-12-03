# Tasks

## 1. Dominio de la cola (US-46 a US-48)

- [x] 1.1 Añadir en `apps/api/src/domain/incidencias.ts` las funciones puras `transicionValida`, `ordenarCola` (gravedad, antigüedad por instante, id) y `efectoDeResolver` (vehículo `AVERIADO` sin graves → `DISPONIBLE` con estación o `FUERA_DE_ESTACION` con zona; batería a 100 si es `BATERIA`) y su test `apps/api/test/cola.domain.test.ts` (`[US-46] CA4`, `CA5`, `CA9`, `CA11`; `[US-47] CA1` a `CA5`; `[US-48] CA1` a `CA6`, `CA8` con datos preparados); verificar con `npx vitest run apps/api/test/cola.domain.test.ts`.

## 2. API de la cola (US-46 a US-48)

- [x] 2.1 Añadir en `repositorio.ts` la consulta de la cola (con filtro opcional) y `cambiarEstadoIncidencia` (una transacción: relee, valida, actualiza estado y `resuelta_en` con el reloj inyectado, aplica el efecto sobre el vehículo y la batería) y las rutas `GET /api/incidencias` y `PATCH /api/incidencias/:id` en `app.ts` con el orden de validación de la spec (rol → incidencia → cuerpo con `zod` → transición); verificar con `apps/api/test/cola.api.test.ts` (`[US-46] CA1` a `CA7`, `CA9`, `CA10`, `CA11`; `[US-47] CA1` a `CA7`, `CA9`; que un rechazo no cambia incidencia ni vehículo).
- [x] 2.2 Test de API de los efectos de resolver (`[US-48] CA1` a `CA9`: resolver B-060, con otra grave, con una leve, leve en vehículo disponible, batería de P-018 y de P-002, fuera de estación, vehículo en uso y devolverlo, y la ficha de ST-08) en `apps/api/test/cola.api.test.ts`; verificar que el panel (`[US-51]`) y la devolución (`[US-43]`) siguen en verde.

## 3. Interfaz (US-46 a US-48)

- [x] 3.1 En `apps/web/src/api.ts` añadir el tipo `Incidencia`, `api.incidencias()` y `api.cambiarEstadoIncidencia(id, estado)`; en `errores.ts` añadir los mensajes de `TRANSICION_INVALIDA` e `INCIDENCIA_NO_ENCONTRADA`; verificar con `errores.test.tsx` (`[US-47] UI Cada código de la cola tiene mensaje propio`).
- [x] 3.2 Crear `apps/web/src/ColaOperario.tsx` con una fila por incidencia sin resolver (gravedad, vehículo, tipo en castellano, descripción, estado y botón «Tomar» o «Resolver»), «No hay incidencias abiertas», `AvisoError` y el comportamiento de los botones; verificar con `apps/web/src/ColaOperario.test.tsx` (`[US-46] UI …`, `[US-47] UI …`, `[US-48] UI …`).
- [x] 3.3 Añadir en `Cabecera.tsx` el botón «Cola del operario» (solo `OPERARIO`) y en `App.tsx` un único estado de vista (estaciones, cuenta, panel o cola) que se cierra si cambia el rol; verificar con `[US-46] UI El botón solo aparece para el operario` y que los tests `[US-38] UI` y `[US-49] UI` siguen en verde.
- [ ] 3.4 Comprobar a mano en `npm run dev` con u4: la cola con la incidencia semilla de B-060, reportar una leve con u1 y verla detrás de la grave, tomar y resolver la de B-060 (B-060 vuelve a `DISPONIBLE` en la ficha de ST-08), resolver una de batería de un patinete, el error al intentar un salto con otra pestaña, que u1, u5 no ven el botón, y la vista a 360 px sin desbordamiento. La hace una persona; el implementador no marca esta casilla y el resultado se anota en la PR.

## 4. Cierre del change

- [x] 4.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde.
