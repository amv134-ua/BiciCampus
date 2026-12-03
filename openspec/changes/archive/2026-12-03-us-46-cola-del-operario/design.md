# Design

## Context

Los changes A y C de E4 están archivados y fusionados (PRs #66 y #68). Existen la tabla `incidencia` (con `resuelta_en`), el dominio `domain/incidencias.ts` (`Incidencia`, `EstadoIncidencia`, `estadoAlDevolver`, `siguienteIdIncidencia`), `incidenciasDelVehiculo` y `reportarIncidencia` en `repositorio.ts`, y la regla de devolución «AVERIADO si queda una grave sin resolver» (con el escenario `[US-43] CA9` de la spec `devoluciones`, que ya cubre «resolver la última grave con el vehículo `EN_USO`»). En la web, `Cabecera` ya gestiona el botón «Panel de flota» por rol y `App` alterna las vistas «Mi cuenta» y «Panel de flota» sin router. La comprobación de rol de las rutas del gestor y del operario sigue el patrón de `/api/mantenimiento/ejecutar` y `/api/panel` (`ROL_NO_AUTORIZADO` 422 antes de leer cuerpo o filtros). Decisiones de la Puerta 1 de E4 (1, 2, 7, 9 a 13, 16) ya incorporadas.

## Goals / Non-Goals

**Goals:** consultar la cola, avanzar el ciclo de vida y devolver el vehículo a servicio al resolver (US-46 a US-48), con reglas puras y reloj inyectable.

**Non-Goals:** asignar incidencias a un operario concreto, historial de transiciones, KPI de CR2 (tareas de rebalanceo), refresco automático.

## Decisions

1. **Rutas y HTTP (decisiones 1 y 2):** `GET /api/incidencias` (200 con un array de `Incidencia`, sin envoltorio, como `GET /api/vehiculos`) y `PATCH /api/incidencias/:id` con `{ estado }` (200 con la incidencia actualizada). Solo `OPERARIO`: sin cabecera, usuario desconocido u otro rol → `ROL_NO_AUTORIZADO` 422. `TRANSICION_INVALIDA` 409; `FILTRO_INVALIDO`, `PETICION_INVALIDA` 422; `INCIDENCIA_NO_ENCONTRADA` 404. *(La forma de las respuestas no la fija la épica: para aprobar en la Puerta 2.)*
2. **Orden de validación del PATCH:** rol → incidencia existente (un `:id` mal formado, igual que inexistente, validado con `zod` como en US-23) → cuerpo (`PETICION_INVALIDA`: `estado` ausente o fuera de los tres valores, o JSON mal formado) → transición. El rol va antes que el cuerpo (precedente de US-6). En el GET: rol → filtro.
3. **Dominio puro en `domain/incidencias.ts`:** `transicionValida(actual, nuevo)` (solo `ABIERTA→EN_REPARACION` y `EN_REPARACION→RESUELTA`; el mismo estado no es avance, decisión 11); `ordenarCola(incidencias)` (gravedad `GRAVE` primero, `creadaEn` ascendente, id ascendente; comparación de instantes con `new Date(...).getTime()`, no de cadenas); `efectoDeResolver({ vehiculo, incidenciasDelVehiculo, resuelta })` → `{ estadoVehiculo, bateria }` con la regla de R11 y el caso fuera de estación (punto 5). Ninguna usa el reloj: `resueltaEn` lo pone el repositorio con el `ahora` inyectado.
4. **Cambio atómico (`cambiarEstadoIncidencia` en `repositorio.ts`):** una transacción que relee la incidencia, valida la transición, actualiza `estado` y, al resolver, `resuelta_en`, y aplica el efecto sobre el vehículo (punto 5). Un rechazo no escribe nada (patrón de `devolverPrestamo` y `reportarIncidencia`).
5. **Efectos de resolver (R11) y los casos que la épica no cubre (para aprobar en la Puerta 2):**
   - Vehículo `AVERIADO` sin graves pendientes y con estación → `DISPONIBLE` en esa estación.
   - **Heredado del change A (design, punto 8): vehículo `AVERIADO` sin estación** (venía de `FUERA_DE_ESTACION`) y con `zona_id` → vuelve a `FUERA_DE_ESTACION` en esa zona, que es el estado que tenía y deja el camino abierto a «recoger» (US-9 de CR1); es la opción más simple porque no inventa una estación. Escenario añadido `[US-48] CA8`.
   - **Resolver la última grave con el vehículo `EN_USO`:** sin lógica nueva; el vehículo sigue `EN_USO` (solo se tocan los `AVERIADO`) y al devolverlo sale `DISPONIBLE` por `estadoAlDevolver` (ya implementado y probado en `[US-43] CA9`). Escenario añadido `[US-48] CA9` que lo comprueba de extremo a extremo.
   - Resolver cualquier incidencia sobre un vehículo no `AVERIADO` no cambia su estado (CA4 de US-48); pasar a `EN_REPARACION` no cambia el vehículo.
   - **Batería:** al resolver una de tipo `BATERIA`, `bateria = 100` del patinete en cualquier estado del vehículo (CA6 de US-48: aunque siga averiado), sin tocar nada si es una bici.
6. **Cola en la interfaz:** `ColaOperario` pide `GET /api/incidencias` sin filtro y descarta las `RESUELTA` en el cliente (la API ya devuelve el orden correcto; así una única petición sirve a «tomar» y «resolver»). Tras un `PATCH` correcto: «Tomar» actualiza la fila con la respuesta; «Resolver» vuelve a pedir la cola. Etiquetas de tipo en castellano en un mapa del componente. Mensajes nuevos en `errores.ts` para `TRANSICION_INVALIDA` e `INCIDENCIA_NO_ENCONTRADA`.
7. **Vistas excluyentes (decisión 16, «ruta distinta»):** igual que el panel, «Cola del operario» es una vista propia sin router; `App` mantiene un único estado de vista (cuenta, panel, cola o estaciones) en lugar de un booleano por vista, para que no puedan coincidir; al cambiar a un usuario cuyo rol no corresponde, se vuelve a estaciones. Esto toca el `App.tsx` y `Cabecera.tsx` del change C sin cambiar su comportamiento (los tests `[US-49] UI` deben seguir en verde).
8. **Textos que la épica no fija (para aprobar en la Puerta 2):** «No hay incidencias abiertas» con la cola vacía; gravedad escrita `GRAVE`/`LEVE` (el wireframe usa un punto de color: se acompaña de texto para no depender del color, accesibilidad de E0); la fila muestra el estado tal cual (`ABIERTA`, `EN_REPARACION`).
9. **Escenarios añadidos a los de las historias** (no cambian ningún Gherkin aprobado): `[US-46] CA10` (sin cabecera) y `CA11` (empate de gravedad y fecha, por id), `[US-47] CA9` (`PETICION_INVALIDA`), `[US-48] CA8` y `CA9` (los dos casos de la decisión 13) y los `UI` de visibilidad del botón, resueltas fuera de la cola, cola vacía, error al cargar, error al tomar y mensajes. Las historias quedan intactas en `docs/trabajo/historias-E4.md`.
10. **Datos de los tests:** las incidencias con otros estados (`EN_REPARACION`, `RESUELTA`), otras fechas (28, 29 y 30-nov) y los vehículos `FUERA_DE_ESTACION` o `EN_USO` se preparan en el «Dado» con SQL directo (decisiones 8 de E1 y 12 de E2); las transiciones reales se ejercitan con el `PATCH`.

## Risks / Trade-offs

- [Refactor de las vistas en `App.tsx`/`Cabecera.tsx`] → solo cambia la representación del estado de vista; los tests de «Mi cuenta» y «Panel de flota» (`[US-38] UI`, `[US-49] UI`) actúan como red.
- [Volver a `FUERA_DE_ESTACION` al resolver] → no es alcanzable hoy por la API (la devolución libre, US-7, aún no existe); se cubre con un test de preparación directa.
- [Resolver una `BATERIA` con el vehículo `EN_USO` o `RESERVADO` recarga la batería] → es coherente con R11 («la batería pasa a 100 %»); sin escenario que lo contradiga.
- [Dos operarios pasan la misma incidencia a la vez] → la transacción de `better-sqlite3` es síncrona; el segundo recibe `TRANSICION_INVALIDA`.
