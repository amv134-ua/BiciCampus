# Tasks

## 1. Esquema, semilla y dominio (US-40, US-41, US-44, US-45)

- [x] 1.1 En `apps/api/src/db/schema.ts` crear la tabla `incidencia` y añadir `CANCELADA` al `CHECK` de `reserva.estado`, reconstruyendo `reserva` en una transacción si una base existente no lo tiene; añadir `'CANCELADA'` al tipo `Reserva` de `domain/reservas.ts`; verificar con un test en `apps/api/test/seed.test.ts` que una base creada con el esquema antiguo admite una reserva `CANCELADA` tras `crearEsquema`.
- [x] 1.2 En `db/seed.ts` borrar `incidencia` antes que `vehiculo` y sembrar `INC-0001` (u2, B-060, `FRENOS`, `GRAVE`, `ABIERTA`, 29-nov-2026, «Freno trasero sin respuesta»); verificar con `npx vitest run apps/api/test/seed.test.ts` (`[US-40] CA11`, dos siembras sin duplicar) y que el resto de tests siguen en verde.
- [x] 1.3 Crear `apps/api/src/domain/incidencias.ts` (`gravedadDeTipo`, `validarDescripcion`, `validarReporte` con el orden petición → descripción → tipo aplicable → duplicada → límite, `siguienteIdIncidencia`) y su test `apps/api/test/incidencias.domain.test.ts` (`[US-40] CA1`, `CA3`, `CA10`; `[US-41] CA1` a `CA7`; `[US-44] CA1` a `CA6`; `[US-45] CA1` a `CA7` con datos preparados); verificar con `npx vitest run apps/api/test/incidencias.domain.test.ts`.

## 2. Reportar en la API (US-40 a US-45)

- [x] 2.1 Añadir en `repositorio.ts` `reportarIncidencia` (una transacción: relee el vehículo, cuenta duplicadas y las del día en `Europe/Madrid`, valida, inserta y aplica R5/R6: `GRAVE` → `AVERIADO` y reserva `ACTIVA` → `CANCELADA`) y la ruta `POST /api/vehiculos/:id/incidencias` en `app.ts` con `express.json()`, `PETICION_INVALIDA` para el cuerpo y los códigos 201/404/409/422 de la spec; verificar con `apps/api/test/incidencias.api.test.ts` (`[US-40] CA1` a `CA11`, `[US-41] CA1` a `CA7`, `[US-44] CA1` a `CA6`, `[US-45] CA1` a `CA7`, y que cada rechazo no crea ninguna incidencia).
- [x] 2.2 Test de API de estados (`[US-42] CA1` a `CA9`: grave, leve, reserva cancelada, vehículo en uso, ya averiado, ficha con el vehículo averiado y fuera de estación) en `apps/api/test/incidencias.api.test.ts`; verificar que la reserva cancelada no cuenta para `PRESTAMO_ACTIVO` y que el mantenimiento no la cambia (spec `reservas`).

## 3. Devolución con avería grave (US-43)

- [x] 3.1 Añadir en `domain/incidencias.ts` o `domain/devoluciones.ts` las funciones puras `estadoAlDevolver` (`AVERIADO` si hay una grave sin resolver) y `sinCobroPorAveria` (grave del titular sobre ese vehículo con `creadaEn >= inicio`), y el parámetro opcional `sinCobro` en `calcularTarifa`; verificar con tests de dominio `[US-43] …`.
- [x] 3.2 Usarlas en `devolverPrestamo` dentro de su transacción (estado final del vehículo e importes); verificar con `apps/api/test/averia-devolucion.api.test.ts` (`[US-43] CA1` a `CA9`, con `minutos`, `importeCent`, `recargoCent`, `totalCent`, `excedido` y estado del vehículo, y que un rechazo no cambia el vehículo) y que los tests de `devolucion.api.test.ts` y `tarifas.api.test.ts` siguen en verde.

## 4. Interfaz (US-40 a US-45)

- [x] 4.1 En `apps/web/src/api.ts` añadir `reportarIncidencia`; en `errores.ts` añadir los mensajes de `DESCRIPCION_INVALIDA`, `TIPO_NO_APLICABLE`, `INCIDENCIA_DUPLICADA` y `LIMITE_INCIDENCIAS`; verificar con `errores.test.tsx` (`[US-40] UI Cada código de reportar tiene mensaje propio`).
- [x] 4.2 En `TarjetaVehiculo.tsx` añadir el botón «Reportar incidencia» y el formulario («Tipo de incidencia», «Descripción», «Guardar incidencia»), con confirmación «Incidencia registrada: queda ABIERTA», recarga de datos y error con código y mensaje a la vista (scroll y foco); verificar con tests de componente `[US-40] UI …`, `[US-41] UI …`, `[US-44] UI …` y `[US-45] UI …` en `App.test.tsx`.
- [x] 4.3 Deshabilitar «Desbloquear» cuando el vehículo está `AVERIADO` (y mantener «Reservar» deshabilitado por `reservable`); verificar con el test `[US-42] UI Vehículo averiado` y que los tests de `[US-23] UI` siguen en verde.
- [ ] 4.4 Comprobar a mano en `npm run dev` (dentro del horario 07:00–22:00): con u1 reportar una incidencia leve y una grave sobre un vehículo de una ficha, ver el error de descripción corta y el de duplicada, comprobar que el vehículo grave aparece `AVERIADO` con los dos botones deshabilitados, y devolver un viaje con avería grave en marcha viendo 0,00 €; a 360 px sin desbordamiento. La hace una persona; el implementador no marca esta casilla y el resultado se anota en la PR.

## 4 bis. Enmienda tras la revisión v1 (Puerta 2, enmienda del 2026-12-03)

- [ ] 4.5 Extraer el formulario de reportar a un componente reutilizable y añadir «Reportar incidencia» en `PanelPrestamo.tsx`, sobre `prestamo.vehiculoId`, con confirmación, recarga y errores a la vista; verificar con los tests `[US-40] UI Reportar desde el panel Tu préstamo` y `[US-41] UI Error al reportar desde el panel Tu préstamo` (fallan antes y pasan después) y que los tests de la tarjeta siguen en verde.
- [ ] 4.6 Corregir en `FichaEstacion.tsx` el espacio entre el recuento de patinetes y «disponibles»; verificar con el test `[US-2] UI Espacio entre patinetes y disponibles` (falla antes y pasa después).
- [ ] 4.7 Repetir a mano en `npm run dev` el caso 6 de la tarea 4.4 (reportar una avería con un préstamo en curso desde «Tu préstamo», devolver y ver 0,00 € y el vehículo `AVERIADO`) y comprobar el texto de la ficha. La hace una persona; el implementador no marca 4.4 ni 4.7.

## 5. Cierre del change

- [x] 5.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde.
