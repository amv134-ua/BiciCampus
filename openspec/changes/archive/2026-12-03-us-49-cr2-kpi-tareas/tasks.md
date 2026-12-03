# Tasks

## 1. Dominio de los indicadores (US-49 · W11)

- [x] 1.1 Añadir en `apps/api/src/domain/panel.ts` las funciones puras `contarTareasAbiertas` y `tiempoMedioResolucionMin` (ventana estrictamente posterior a ahora − 168 h, media en milisegundos con redondeo entero de la mitad hacia arriba, 0 sin tareas), con su test `apps/api/test/panel-tareas.domain.test.ts` (`[US-49] CA10` a `CA13`, `CA15` con datos preparados, incluidos 30 y 60 → 45, 30 y 45 → 38, el límite exacto de 168 h y duraciones con segundos); verificar con `npx vitest run apps/api/test/panel-tareas.domain.test.ts` desde `apps/api`.

## 2. API del panel (US-49 · W11)

- [x] 2.1 Ampliar `datosDelPanel` (`repositorio.ts`) y el tipo `DatosPanel` con `tareasAbiertas` y `tiempoMedioResolucionMin`, sin tocar los campos existentes; verificar con `apps/api/test/panel-tareas.api.test.ts` (`[US-49] CA9` a `CA13` y `CA15`, insertando las tareas del «Dado» en la tabla `tarea`) y actualizar en `apps/api/test/panel.api.test.ts` solo la lista `CAMPOS` y el `toEqual` de `[US-49] CA1` con los dos campos a 0, anotando ese cambio para la Puerta 3.
- [x] 2.2 Comprobar con `npm test` en `apps/api` que todos los demás tests del panel (`[US-49]` a `[US-52]`) siguen en verde sin cambiar sus aserciones.

## 3. Interfaz (US-49 · W11)

- [x] 3.1 Ampliar el tipo `Panel` en `apps/web/src/api.ts` y mostrar «Tareas abiertas N» y «Tiempo medio de resolución M min» en `apps/web/src/PanelFlota.tsx`; verificar con `PanelFlota.test.tsx` (`[US-49] UI Pantalla del panel con los indicadores de tareas` y `[US-49] UI Sin tareas`; se amplía `PANEL_BASE` con los dos campos) y que el resto de `[US-49] UI` a `[US-52] UI` siguen en verde.
- [x] 3.2 Comprobar a mano en `npm run dev` con u5: el panel con la semilla (Tareas abiertas 0, Tiempo medio 0 min), ejecutar el rebalanceo con u4 (`POST /api/rebalanceo/ejecutar`) y ver subir «Tareas abiertas», tomar tareas y, si la entrega de US-18 está en `main`, completar una y ver el tiempo medio, que u1 y u4 no ven el botón del panel, y la vista a 360 px sin desbordamiento. La hace una persona o la comunica el usuario; el implementador no marca esta casilla. Resultado (3-dic-2026, 16:34): hecha con `npm run dev` y todo OK, comunicada por el usuario: (1) semilla: Tareas abiertas 0 y Tiempo medio 0 min; (2) el rebalanceo con u4 crea 3 tareas `RECARGAR` y el panel pasa a Tareas abiertas 3; (3) u4 toma y completa TA-0001 en 13 s: Tareas abiertas 2 y Tiempo medio 0 min (redondeo correcto); (4) u1 y u4 no ven el botón «Panel de flota» y a 360 px no hay desbordamiento.

## 4. Cierre del change

- [x] 4.1 Ejecutar `npm test` y `npm run build` en la raíz y verificar que ambos terminan en verde.
