# Design

## Context

`apps/web` es un proyecto React 19 + Vite 8 + TypeScript estricto con un `main.tsx` de relleno y el proxy `/api` → `localhost:3001` ya configurado; no tiene tests ni más dependencias. La API de `main` ya ofrece todo lo que pide el alcance (comprobado en `apps/api/src/app.ts`):

| Pantalla | Endpoint | Respuesta |
|---|---|---|
| Lista | `GET /api/estaciones` | `[{ id, nombre, capacidad, bicisDisponibles, patinetesDisponibles, docksLibres, semaforo }]` |
| Ficha | `GET /api/estaciones/:id` | lo anterior + `vehiculos: [{ id, tipo, estado, bateria, reservable, marca }]` |
| Búsqueda | `GET /api/vehiculos?tipo&estacionId&bateriaMin&soloDisponibles` | `[{ …vehículo, estacionId, zonaId, zonaNombre }]` o 422 `FILTRO_INVALIDO` |
| Reservar | `POST /api/vehiculos/:id/reservar` | 201 `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado }` |
| Desbloquear | `POST /api/vehiculos/:id/desbloquear` | 201 `Prestamo` |
| En curso | `GET /api/prestamos/en-curso` | 200 `{ prestamo: Prestamo \| null }` |
| Devolver | `POST /api/prestamos/:id/devolver` `{ estacionId }` | 200 `Prestamo` (con `minutos`) |

Todos los errores de negocio son `{ code, message }`. Ver `proposal.md` para la motivación y `specs/interfaz-web/spec.md` para el comportamiento.

**No falta ningún endpoint.** Dos carencias menores, que no bloquean y no se resuelven en la API:
- No hay `GET /api/usuarios`: el selector usa una constante con los cinco usuarios semilla de E0 (id, nombre, rol).
- No hay `GET` de la reserva vigente: tras una recarga la interfaz no recuerda «Reservado hasta HH:MM» (el vehículo sí aparece `RESERVADO`, y su titular puede desbloquearlo). Solo se muestra la hora justo después de reservar.

## Goals / Non-Goals

**Goals:**
- Una pantalla por historia de E1 y E2, siguiendo los wireframes de las épicas, con componentes testeables sin servidor real.
- Los errores de la API siempre visibles con su `code` y un mensaje en castellano.

**Non-Goals:**
- Router, gestor de estado, librería de UI o CSS-in-JS: un solo `App` con estado local y una hoja de estilos.
- Validar reglas de negocio en el cliente (la API manda; la interfaz solo deshabilita Reservar con `reservable = false`).
- Devolución libre y zonas (CR1), mantenimiento, incidencias, bonos, panel de gestión, mapa.

## Decisions

1. **Estructura sin router.** `App` muestra, en una columna: cabecera, aviso de error, panel «Tu préstamo» (si lo hay), filtros + resultados de búsqueda, lista de estaciones y, al pulsar «Ver», la ficha de la estación debajo de su fila. Alternativa descartada: `react-router` (dependencia y rutas sin necesidad para dos pantallas).
2. **Cliente de la API inyectable.** `crearApi(fetchFn, usuarioId)` devuelve funciones tipadas (`estaciones()`, `ficha(id)`, `vehiculos(filtros)`, `reservar(id)`, `desbloquear(id)`, `prestamoEnCurso()`, `devolver(id, estacionId)`) que añaden `X-Usuario-Id` y lanzan `ErrorApi { code, message }` ante respuestas no 2xx con ese cuerpo, o `ErrorApi('SIN_CONEXION')` si el `fetch` falla. `App` recibe `api` y un reloj `ahora` por props (por defecto `fetch` real y `Date.now`), para que los tests no necesiten red ni temporizadores reales.
3. **Catálogo de errores propio** (`errores.ts`): `code → mensaje en castellano` para los 16 códigos del spec; para uno desconocido, el `message` de la API. Se muestra siempre `code` y mensaje en un aviso `role="alert"`. Los mensajes del servidor ya están en castellano, pero un catálogo en la interfaz los fija como contrato de la pantalla y permite textos de acción («Elige otra estación»).
4. **Filtro «Batería ≥» como `type="text" inputMode="numeric"`** y sin validación en el cliente: así el usuario puede escribir `150` o `abc` y ver el `FILTRO_INVALIDO` real de la API (US-5). Con `type="number"` el navegador descartaría el valor y la historia no sería visible.
5. **Hora de la reserva en `Europe/Madrid`** con `Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' })`. El contador del préstamo es `ahora() − inicio` en `HH:MM:SS`, actualizado cada segundo con `setInterval` limpiado al desmontar.
6. **Tras cada acción con éxito**, `App` vuelve a pedir lo visible (préstamo en curso, lista de estaciones, ficha abierta y resultados de búsqueda) para que los docks, estados y baterías no queden desactualizados. Un error no recarga nada.
7. **Selector de usuario**: al cambiar de usuario se crea otro cliente (`crearApi(fetch, id)`), se limpia el aviso de error y se vuelve a pedir el préstamo en curso.
8. **Estilos**: un único `estilos.css` con diseño en una columna que pasa a tabla ancha en pantallas grandes (`@media`), contraste AA y semáforo con color **y** texto; foco visible en controles.
9. **Pruebas de componente** con Vitest + `@testing-library/react` + `user-event` + `jest-dom`, entorno `jsdom`, `fetch` simulado con `vi.fn()`. Cada escenario del spec es un `it('[US-n] UI …')`. Configuración en `vite.config.ts` (`test`) con `defineConfig` de `vitest/config`; script `"test": "vitest run"` para que `npm test` de la raíz lo recorra.
10. **Trazabilidad de los `[US-n]`**: la cabecera y el selector se anotan en US-1 (wireframe de E1); los errores de reservar/desbloquear/devolver, en la historia que los origina (US-22, US-23, US-24, US-28).

## Risks / Trade-offs

- [Los tests con `fetch` simulado pueden divergir de la API real] → los datos de los mocks copian los ejemplos de las épicas (ST-01, P-018, B-001…) y la tarea final arranca la API y la web y comprueba a mano el flujo reservar → desbloquear → devolver.
- [Catálogo de mensajes duplicado respecto a la API] → solo se usa por código; si la API añade uno nuevo, se muestra su `message` (escenario de código desconocido).
- [El contador con `setInterval` hace los tests frágiles] → `ahora` inyectable y `vi.useFakeTimers()` solo en el test del contador.
- [Sin recuperar la reserva vigente tras recargar] → aceptado y documentado arriba; no se inventa un endpoint.
- [Reservar, desbloquear y devolver no se han probado con la API real: la verificación manual del 3-dic-2026 fue fuera del horario 07:00–22:00 y la API responde `FUERA_DE_SERVICIO`, correcto según E2 R1] → pendiente documentado: se prueba el 3-dic-2026 después de las 07:00 y antes del code freeze de las 17:30 (la tarea 8.2 sigue sin marcar hasta entonces) y debe constar en la Puerta 3 y en la PR. Los flujos con éxito solo están cubiertos por tests con `fetch` simulado.
- [Aviso de error fuera de pantalla] → se pinta en un único sitio (arriba) y se lleva a la vista con `scrollIntoView` y foco (`tabIndex={-1}` + `focus()`) cada vez que aparece o cambia; alternativa descartada: un aviso por vehículo (duplica el componente y el estado). `scrollIntoView` no existe en jsdom y el test lo sustituye por un `vi.fn()`.

## Enmienda tras la revisión v2 (2026-12-03)

Tras la verificación manual se añaden, a petición del usuario (Puerta 2, enmienda): el requisito «El aviso de error queda a la vista» y el singular correcto de los recuentos («1 bici», «1 patinete»). Los escenarios nuevos son `[US-23] UI El aviso de error queda a la vista`, `[US-23] UI Un segundo error también queda a la vista` y `[US-1] UI Singular con una sola unidad`.
