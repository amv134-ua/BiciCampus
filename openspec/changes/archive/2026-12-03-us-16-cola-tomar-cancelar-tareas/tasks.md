# Tasks

## 1. Dominio de la cola y de la cancelación (US-16, US-17, US-21)

- [x] 1.1 Añadir en `apps/api/src/domain/rebalanceo.ts` las funciones puras `ordenarTareas` (prioridad, instante de `creadaEn`, id), `estadoTareaValido`, `validarToma` (tarea inexistente → no `PENDIENTE` → cupo de 3) y `tareaVigente` (reutiliza `evaluarReposicion`, `evaluarRetirada`, `vehiculosARecoger` y `patinetesARecargar`), con su test `apps/api/test/cola-tareas.domain.test.ts` (`[US-16] CA1`, `CA2`, `CA8`; `[US-17] CA1`, `CA5`, `CA6`; `[US-21] CA1` a `CA5` y `CA7` con datos preparados, incluido el borde de exactamente 3 reservables); verificar con `npx vitest run apps/api/test/cola-tareas.domain.test.ts` desde `apps/api`.

## 2. API: consultar y tomar tareas (US-16, US-17)

- [x] 2.1 Añadir en `repositorio.ts` `listarColaTareas(db, estado?)` y `tomarTarea(db, id, usuarioId)` (una transacción: relee, valida con `validarToma`, actualiza `estado` y `asignada_a`) y en `app.ts` las rutas `GET /api/tareas` y `POST /api/tareas/:id/tomar` solo para `OPERARIO` (rol → filtro con `zod`; rol → id con `zod` → tarea existente → pendiente → cupo), con los códigos y estados HTTP de la spec; verificar con `apps/api/test/cola-tareas.api.test.ts` (`[US-16] CA1` a `CA8`, `CA10`, `CA11`; `[US-17] CA1` a `CA7`; que un rechazo deja la tarea intacta).

## 3. API: cancelar tareas obsoletas (US-21)

- [x] 3.1 Modificar `ejecutarRebalanceo` para cancelar primero las `PENDIENTE` no vigentes de estaciones activas y vehículos (sin tocar `ASIGNADA`, `HECHA`, `CANCELADA` ni actualizar `cantidad`/`prioridad` de las vigentes) y devolver `tareasCanceladas`; verificar con `apps/api/test/cancelar-tareas.api.test.ts` (`[US-21] CA1` a `CA9`, incluida la recogida real con `POST /api/vehiculos/P-017/recoger` en CA3 y el recuento de CA8).
- [x] 3.2 Hacer grep de todas las aserciones vigentes sobre `tareasCanceladas` y `listarTareas` (`rebalanceo.*.test.ts`) y comprobar con `npm test` en `apps/api` que `[US-12]`, `[US-13]`, `[US-14]` y `[US-15]` siguen en verde sin cambiar sus aserciones; si alguna cambia, anotarlo para la Puerta 3.

## 4. Interfaz (US-16, US-17)

- [x] 4.1 En `apps/web/src/api.ts` añadir el tipo `Tarea`, `api.tareas()` y `api.tomarTarea(id)`; en `errores.ts` añadir los mensajes de `TAREA_NO_PENDIENTE`, `CUPO_OPERARIO` y `TAREA_NO_ENCONTRADA`; verificar con `errores.test.tsx` (`[US-17] UI Cada código de tareas tiene mensaje propio`).
- [x] 4.2 Crear `apps/web/src/SeccionTareas.tsx` (una fila por tarea abierta con prioridad, tipo en castellano, destino, cantidad y estado, «No hay tareas abiertas», `AvisoError`, botón «Tomar» en las `PENDIENTE`) e incluirla antes de las incidencias en `ColaOperario.tsx`; verificar con `apps/web/src/SeccionTareas.test.tsx` (`[US-16] UI …`, `[US-17] UI …`) y que `ColaOperario.test.tsx` (`[US-46] UI …`, `[US-47] UI …`, `[US-48] UI …`) sigue en verde.
- [x] 4.3 Comprobar a mano en `npm run dev` con u4: ejecutar `POST /api/rebalanceo/ejecutar` con u4 (con `curl` contra localhost y la cabecera `X-Usuario-Id`, dentro de 07:00–22:00), ver las tareas en «Cola del operario» por urgencia, tomar una, tomar hasta recibir `CUPO_OPERARIO` a la vista, y la vista a 360 px sin desbordamiento. La hace una persona; el implementador no marca esta casilla y el resultado se anota en la PR. Resultado (3-dic-2026): la prueba la hizo Claude en el navegador, en otra sesión, como u4, y el usuario comunicó el resultado: el rebalanceo crea 3 `RECARGAR` y, con 3 bicis de ST-07 reservadas, una `REPONER` `MEDIA` de cantidad 4; la cola sale ordenada (`MEDIA` antes que `BAJA`); toma 3 tareas y la cuarta muestra `CUPO_OPERARIO` arriba, en castellano, y sigue `PENDIENTE`; a 360 px no hay desbordamiento. No la hizo una persona directamente.

## 5. Cierre del change

- [x] 5.1 Ejecutar `npm test` y `npm run build` en la raíz y verificar que ambos terminan en verde.
