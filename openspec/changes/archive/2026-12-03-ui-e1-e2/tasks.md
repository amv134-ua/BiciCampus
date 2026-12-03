# Tasks

## 1. Preparación de Vitest en apps/web

- [x] 1.1 Añadir a `apps/web/package.json` las devDependencies `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event` y `@testing-library/jest-dom`, el script `"test": "vitest run"`, y la sección `test` (`environment: 'jsdom'`, `setupFiles`) en `vite.config.ts` con `defineConfig` de `vitest/config`. Verificar con `npm install` y `npm test -w apps/web` ejecutando un test mínimo de render de `<h1>BiciCampus</h1>`.

## 2. Cliente de la API y errores

- [x] 2.1 Crear `apps/web/src/api.ts` (`crearApi(fetchFn, usuarioId)`, tipos de las respuestas, `ErrorApi`, `X-Usuario-Id` en cada petición, `SIN_CONEXION` si falla el `fetch`) y verificar con tests de que la cabecera viaja y de que un 4xx con `{ code, message }` lanza `ErrorApi`.
- [x] 2.2 Crear `apps/web/src/errores.ts` (catálogo de los 16 códigos del spec, fallback al `message` de la API) y el componente `AvisoError` con `role="alert"`. Verificar con `[US-22] UI Cada código de E1 y E2 tiene mensaje propio`, `[US-22] UI Código desconocido` y `[US-22] UI Servidor no disponible`.

## 3. Cabecera y lista de estaciones (US-1)

- [x] 3.1 Crear `Cabecera` con el selector «Usuario» (u1 a u5, constante de usuarios demo, u1 por defecto) y conectar `App` para recrear el cliente al cambiar de usuario. Verificar con `[US-1] UI El selector ofrece los cinco usuarios demo` y `[US-1] UI Las peticiones llevan el usuario elegido`.
- [x] 3.2 Crear `ListaEstaciones` según el wireframe de E1: nombre, bicis, patinetes, «Docks libres N», semáforo en texto y botón «Ver». Verificar con `[US-1] UI Cada estación muestra su disponibilidad` y `[US-1] UI El semáforo se distingue por texto`.

## 4. Ficha de estación y batería baja (US-2, US-4)

- [x] 4.1 Crear `FichaEstacion` y `TarjetaVehiculo` (id, tipo, estado, batería, marca «batería baja», Reservar deshabilitado si `reservable` es false) y el manejo de `ESTACION_NO_ENCONTRADA`. Verificar con `[US-2] UI La ficha lista los vehículos de la estación`, `[US-4] UI Un patinete con batería baja lleva la marca` y `[US-2] UI Estación inexistente`.

## 5. Búsqueda de vehículos (US-3, US-5)

- [x] 5.1 Crear `Busqueda` con los filtros etiquetados «Tipo», «Estación», «Batería ≥» (`type="text" inputMode="numeric"`) y «Solo disponibles», botón «Buscar», resultados con `TarjetaVehiculo`, mensaje de lista vacía y aviso `FILTRO_INVALIDO` sin borrar el resultado anterior. Verificar con `[US-3] UI Buscar patinetes con batería mínima`, `[US-3] UI Búsqueda sin resultados`, `[US-3] UI Los filtros tienen etiqueta` y `[US-5] UI Batería fuera de rango`.

## 6. Reservar y desbloquear (US-22, US-23, US-24)

- [x] 6.1 Conectar los botones «Reservar (10 min)» y «Desbloquear» de `TarjetaVehiculo` con la API: «Reservado hasta HH:MM» en `Europe/Madrid`, recarga de lo visible tras el éxito y aviso con `code` y mensaje ante el error. Verificar con `[US-22] UI Reservar un vehículo`, `[US-23] UI Desbloquear un vehículo`, `[US-23] UI Batería insuficiente al desbloquear` y `[US-24] UI Fuera de horario`.

## 7. Préstamo en curso y devolución (US-23, US-27, US-28)

- [x] 7.1 Crear `PanelPrestamo`: `GET /api/prestamos/en-curso` al cargar y al cambiar de usuario, «Tu préstamo <código>», vehículo, estación de origen, contador `HH:MM:SS` con reloj inyectable, selector «Devolver en» con las estaciones activas y botón «Devolver», mensaje «Devuelto en N minutos» y manejo de errores (`ESTACION_LLENA` mantiene el panel). Verificar con `[US-23] UI El préstamo en curso sobrevive a la recarga`, `[US-23] UI Sin préstamo no se muestra el panel`, `[US-27] UI Devolver en una estación`, `[US-23] UI Cambiar de usuario recarga el préstamo` y `[US-28] UI Estación llena al devolver`.

## 8. Estilos e integración

- [x] 8.1 Crear `estilos.css` (una columna por defecto, `@media (min-width: …)` para pantallas anchas, botones de al menos 44 px de alto, foco visible, semáforo con texto, paleta con contraste de al menos 4,5:1), cargarlo desde `main.tsx` y montar `App` con el cliente real. Verificar con `npm run build -w apps/web` y con `[US-1] UI Todos los controles tienen nombre accesible`, `[US-1] UI El contraste de la paleta cumple AA` (calcula la relación de contraste de los pares de color de la hoja de estilos) y `[US-1] UI La hoja de estilos se adapta a pantallas estrechas` (comprueba `meta viewport`, `@media` y la altura mínima de los botones).
- [ ] 8.2 Ejecutar `npm test` y `npm run build` en la raíz y verificar que ambos terminan en verde, con los tests de la API intactos; arrancar `npm run seed` y `npm run dev` y comprobar a mano el flujo u1: ver estaciones → buscar → reservar → desbloquear → recargar la página → devolver. Repetir con una ventana de 360 px de ancho y comprobar que no hay desbordamiento horizontal (escenario `[US-1] UI Sin desbordamiento horizontal en móvil`, verificación manual: jsdom no calcula el diseño).

## 9. Correcciones tras la verificación manual (enmienda de la Puerta 2)

- [x] 9.1 Llevar el aviso de error a la vista: cuando `AvisoError` aparece o cambia, hacer `scrollIntoView` y darle el foco (`tabIndex={-1}` + `focus()`), sin cambiar su texto ni su `role="alert"`. Verificar con `[US-23] UI El aviso de error queda a la vista` y `[US-23] UI Un segundo error también queda a la vista` (el test sustituye `Element.prototype.scrollIntoView` por `vi.fn()`, comprueba que se llama y que `document.activeElement` es el aviso) y con que los 33 tests anteriores siguen en verde.
- [x] 9.2 Singular correcto en los recuentos de la lista y de la ficha («1 bici», «1 patinete», «0 patinetes», «10 bicis»), con una función única de pluralización. Verificar con `[US-1] UI Singular con una sola unidad` (CPI con 1 bici y 1 patinete) y con que los tests de «Cada estación muestra su disponibilidad» siguen en verde.
- [x] 9.3 Ejecutar `npm test` y `npm run build` en la raíz y verificar que ambos terminan en verde. La tarea 8.2 NO se marca aquí: la prueba de reservar, desbloquear y devolver con la API real queda pendiente para hoy, 3-dic-2026, después de las 07:00 y antes del code freeze de las 17:30.

## Workflow follow-up

- Revisión independiente, Puerta 3, archivado del change (`openspec archive ui-e1-e2 --yes`) y PR con `Refs #1 #2 #3 #4 #5 #20 #21 #22 #23 #24 #25 #26 #27 #28`.
